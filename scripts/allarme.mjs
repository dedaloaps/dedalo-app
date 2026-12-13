// Dedalo · controllo allarmi spedizioni (eseguito da GitHub Actions ogni 5 minuti)
// - fa scattare gli allarmi scaduti anche se nessuno ha l'app aperta
// - invia le notifiche push a tutti i soci che le hanno attivate
// Richiede il segreto FIREBASE_SERVICE_ACCOUNT (chiave JSON dell'account di servizio Firebase).
import admin from "firebase-admin";
import webpush from "web-push";

if (!process.env.FIREBASE_SERVICE_ACCOUNT) { console.log("Segreto FIREBASE_SERVICE_ACCOUNT non impostato: controllo saltato."); process.exit(0); }
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = admin.firestore();
const now = Date.now();
const fmt = ms => new Date(ms).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

// Chiavi VAPID: create la prima volta e conservate in un documento leggibile solo dal server
const vref = db.doc("secret/vapid");
let v = (await vref.get()).data();
if (!v) { v = webpush.generateVAPIDKeys(); await vref.set(v); console.log("Chiavi VAPID create."); }
const pub = await db.doc("info/push").get();
if (!pub.exists || pub.data().publicKey !== v.publicKey) await db.doc("info/push").set({ publicKey: v.publicKey, since: now });
webpush.setVapidDetails("mailto:info@dedaloaps.com", v.publicKey, v.privateKey);

const subs = (await db.collection("push_subs").get()).docs;
async function push(payload, onlyUid) {
  let ok = 0;
  for (const s of subs) {
    if (onlyUid && s.id !== onlyUid) continue;
    try { await webpush.sendNotification(s.data().sub, JSON.stringify(payload), { TTL: 3600, urgency: "high" }); ok++; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await s.ref.delete(); else console.log("push non riuscita", s.id, e.statusCode || e.message); }
  }
  return ok;
}

// Avvisi ai soci: il Presidente li scrive nell'app (info/annuncio), qui parte la notifica a tutti i telefoni iscritti
const anRef = db.doc("info/annuncio"), an = (await anRef.get()).data();
if (an && an.title && !an.sent) {
  const mine = await db.runTransaction(async t => { const s = await t.get(anRef); if (!s.exists || s.data().sent) return false; t.update(anRef, { sent: true, sentAt: now }); return true; });
  if (mine) {
    const body = String(an.body || "");
    const n = await push({ title: "Dedalo · " + an.title, body: body.length > 170 ? body.slice(0, 167) + "…" : body, tag: "avviso-" + (an.id || now), url: an.open ? "./#" + an.open : "./#chat", open: an.open || "chat" });
    await anRef.update({ sentCount: n });
    console.log("avviso", an.id, "inviato a", n, "telefoni");
  }
}

const exps = (await db.collection("expeditions").where("alarm.state", "in", ["armed", "triggered"]).get()).docs;
for (const d of exps) {
  const x = d.data(), a = x.alarm || {}, left = a.deadline - now;
  if (a.state === "armed" && left <= 0) {
    const won = await db.runTransaction(async t => { const s = await t.get(d.ref); if (s.data().alarm.state !== "armed") return false; t.update(d.ref, { "alarm.state": "triggered", "alarm.triggeredAt": now, "alarm.triggeredBy": "server" }); return true; });
    if (won) {
      const p = a.lastPos || x.entry || {};
      await db.collection("chat").add({ by: "server", name: "🚨 ALLARME DEDALO", ts: now, kind: "msg",
        text: "🚨 ALLARME: «" + x.title + "» — " + (a.armedName || "") + " non ha disattivato l'allarme entro le " + fmt(a.deadline) + "." + (p.lat ? " Ultima posizione: https://maps.google.com/?q=" + p.lat + "," + p.lng : "") + (x.groundTel ? " Riferimento a terra: " + x.groundTel : "") + " Aprite Campo › Spedizioni." });
      a.state = "triggered";
    }
  }
  if (a.state === "armed" && left > 0 && left <= 12 * 60000 && !a.warned) {
    await push({ title: "Dedalo · allarme tra " + Math.ceil(left / 60000) + " min", body: "«" + x.title + "»: disattivalo se siete fuori, oppure proroga.", tag: "warn-" + d.id, url: "./" }, a.armedBy);
    await d.ref.update({ "alarm.warned": true });
  }
  if (a.state === "triggered") {
    const n = a.pushes || 0, last = a.lastPush || 0;
    if (n < 12 && now - last >= 9 * 60000) {
      const p = a.lastPos || x.entry || {};
      const sent = await push({ title: "🚨 ALLARME DEDALO", body: "«" + x.title + "»: " + (a.armedName || "un socio") + " non ha disattivato l'allarme (scadenza " + fmt(a.deadline) + ")." + (p.lat ? " Ultima posizione " + p.lat + ", " + p.lng + "." : "") + " Tocca per aprire.", tag: "alarm-" + d.id, url: "./" });
      await d.ref.update({ "alarm.pushes": n + 1, "alarm.lastPush": now });
      console.log("allarme", d.id, "notifiche inviate:", sent);
    }
  }
}
console.log("Controllo completato:", exps.length, "spedizioni con allarme attivo,", subs.length, "telefoni iscritti.");
