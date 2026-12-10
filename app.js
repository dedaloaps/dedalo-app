// Dedalo · Archivio riservato — app (Firebase)
import { FIREBASE_CONFIG, OWNER_EMAIL, STORAGE_ENABLED } from "./config.js";
const SDK = "https://www.gstatic.com/firebasejs/10.14.1/";
const { initializeApp } = await import(SDK + "firebase-app.js");
const A = await import(SDK + "firebase-auth.js");
const F = await import(SDK + "firebase-firestore.js");

/* ---------- utilità ---------- */
const $ = s => document.querySelector(s);
const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
const safeHttps = u => (typeof u === "string" && /^https:\/\//i.test(u)) ? u : "";
const lower = s => String(s || "").trim().toLowerCase();
const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
function fmtDate(d) { if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return d || ""; const [y, m, g] = d.split("-"); return g + "/" + m + "/" + y; }
const CATS = [["fond", "Atti fondativi"], ["reg", "Regolamenti e protocolli"], ["verb", "Verbali e delibere"], ["amm", "Amministrazione e fisco"], ["enti", "Comunicazioni con enti"], ["prog", "Progetti e comparti"], ["media", "Comunicazione e immagine"], ["bandi", "Bandi e finanziamenti"]];
const CATMAP = Object.fromEntries(CATS);
const INFO_FIELDS = [["denominazione", "Denominazione"], ["forma", "Forma giuridica"], ["sede", "Sede legale"], ["costituzione", "Data di costituzione"], ["luogo", "Luogo dell'atto"], ["cf", "Codice fiscale"], ["piva", "Partita IVA"], ["runts", "Iscrizione RUNTS"], ["ateco", "Codice ATECO"], ["quota", "Quota associativa"], ["fondo", "Fondo iniziale"], ["esercizio", "Primo esercizio"], ["email", "Email / PEC"], ["presidente", "Presidente"], ["vice", "Vicepresidente"], ["tesoriere", "Tesoriere"], ["consiglieri", "Consiglieri"], ["fondatori", "Soci fondatori"]];
const ERR = {
  "auth/invalid-credential": "Email o password non corrette.", "auth/wrong-password": "Password non corretta.", "auth/user-not-found": "Nessun account con questa email.",
  "auth/email-already-in-use": "Esiste già un account con questa email: usa «Accedi».", "auth/weak-password": "La password deve avere almeno 6 caratteri.",
  "auth/invalid-email": "Email non valida.", "auth/too-many-requests": "Troppi tentativi: riprova tra qualche minuto.", "auth/network-request-failed": "Nessuna connessione.",
  "permission-denied": "Permesso negato."
};
const errMsg = e => ERR[e && e.code] || ("Errore" + (e && e.code ? " (" + e.code + ")" : "") + ". Riprova.");

/* ---------- configurazione mancante ---------- */
if (!FIREBASE_CONFIG.apiKey || FIREBASE_CONFIG.apiKey === "INCOLLA_QUI") {
  $("#gateBox").textContent = "";
  $("#gateBox").append(el("div", "msg err", "App non ancora collegata al database: incolla la configurazione Firebase nel file config.js (vedi LEGGIMI)."));
  throw new Error("config mancante");
}

/* ---------- Firebase ---------- */
const fb = initializeApp(FIREBASE_CONFIG);
const auth = A.getAuth(fb);
auth.languageCode = "it";
let db;
try { db = F.initializeFirestore(fb, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
catch (_) { db = F.getFirestore(fb); }
let storageMod = null, storage = null;
async function getStorage() {
  if (!STORAGE_ENABLED) return null;
  if (!storage) { storageMod = await import(SDK + "firebase-storage.js"); storage = storageMod.getStorage(fb); }
  return storage;
}

/* ---------- service worker + installazione ---------- */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const iOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let hideInstall = false; try { hideInstall = localStorage.getItem("dedalo-install-x") === "1"; } catch (_) {}
if (iOS && !standalone && !hideInstall) $("#install").hidden = false;
$("#installX").onclick = () => { $("#install").hidden = true; try { localStorage.setItem("dedalo-install-x", "1"); } catch (_) {} };
const setNet = () => { $("#net").hidden = navigator.onLine; };
addEventListener("online", setNet); addEventListener("offline", setNet); setNet();

/* ---------- accesso ---------- */
let mode = "login";
function gate(nodes) { const b = $("#gateBox"); b.textContent = ""; nodes.forEach(n => b.append(n)); $("#gate").hidden = false; $("#app").hidden = true; }
function loginForm() {
  const f = el("form", "f");
  const h = el("h2", null, mode === "login" ? "Accedi" : mode === "signup" ? "Crea il tuo account" : "Recupera password"); h.style.fontSize = "19px";
  f.append(h);
  const le = el("label", null, "Email"); const ie = el("input"); ie.type = "email"; ie.name = "email"; ie.required = true; ie.autocomplete = "username"; le.append(ie); f.append(le);
  let ip = null;
  if (mode !== "reset") { const lp = el("label", null, "Password"); ip = el("input"); ip.type = "password"; ip.required = true; ip.minLength = 6; ip.autocomplete = mode === "signup" ? "new-password" : "current-password"; lp.append(ip); f.append(lp); }
  const msg = el("div", "msg"); f.append(msg);
  const go = el("button", "btn pri", mode === "login" ? "Accedi" : mode === "signup" ? "Crea account" : "Invia email di recupero"); go.type = "submit"; f.append(go);
  const links = el("div"); links.style.cssText = "display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px";
  const mk = (t, m) => { const b = el("button", "btn link", t); b.type = "button"; b.onclick = () => { mode = m; gate([loginForm()]); }; return b; };
  if (mode === "login") links.append(mk("Primo accesso? Crea account", "signup"), mk("Password dimenticata", "reset"));
  else links.append(mk("← Torna all'accesso", "login"));
  f.append(links);
  if (mode === "signup") f.append(el("div", "msg", "Usa la stessa email che hai comunicato al Presidente: solo le email autorizzate possono entrare."));
  f.onsubmit = async e => {
    e.preventDefault(); go.disabled = true; msg.className = "msg"; msg.textContent = "Attendi…";
    const email = ie.value.trim();
    try {
      if (mode === "login") await A.signInWithEmailAndPassword(auth, email, ip.value);
      else if (mode === "signup") { const c = await A.createUserWithEmailAndPassword(auth, email, ip.value); await A.sendEmailVerification(c.user); }
      else { await A.sendPasswordResetEmail(auth, email); msg.textContent = "Email inviata: controlla anche lo spam."; mode = "login"; }
    } catch (err) { msg.textContent = errMsg(err); msg.className = "msg err"; }
    go.disabled = false;
  };
  return f;
}
function verifyScreen(u) {
  const box = el("div", "f");
  box.append(el("h2", null, "Verifica la tua email"));
  box.append(el("p", null, "Abbiamo inviato un link a " + u.email + ". Aprilo (controlla anche lo spam), poi torna qui e tocca «Ho verificato»."));
  const msg = el("div", "msg");
  const ok = el("button", "btn pri", "Ho verificato");
  ok.onclick = async () => { await u.reload(); if (auth.currentUser.emailVerified) { await auth.currentUser.getIdToken(true); start(auth.currentUser); } else { msg.textContent = "Non risulta ancora verificata."; msg.className = "msg err"; } };
  const again = el("button", "btn", "Invia di nuovo");
  again.onclick = async () => { try { await A.sendEmailVerification(u); msg.textContent = "Inviata."; msg.className = "msg"; } catch (e) { msg.textContent = errMsg(e); msg.className = "msg err"; } };
  const out = el("button", "btn link", "Esci"); out.onclick = () => A.signOut(auth);
  box.append(msg, ok, again, out);
  return box;
}
function deniedScreen(u) {
  const box = el("div", "f");
  box.append(el("h2", null, "Account non ancora autorizzato"));
  box.append(el("p", null, "L'email " + u.email + " non è nell'elenco dei soci. Chiedi al Presidente di aggiungerla dalla sezione «Soci», poi tocca «Riprova»."));
  const r = el("button", "btn pri", "Riprova"); r.onclick = () => start(u);
  const out = el("button", "btn link", "Esci con un altro account"); out.onclick = () => A.signOut(auth);
  box.append(r, out);
  return box;
}

/* ---------- stato ---------- */
let me = null, canEdit = false, docs = [], info = {}, cat = "", editing = null, chatMsgs = [], callUrl = "", members = [], unsubs = [], presenceTimer = null, presence = [];

A.onAuthStateChanged(auth, u => {
  unsubs.forEach(f => { try { f(); } catch (_) {} }); unsubs = []; clearInterval(presenceTimer);
  if (!u) { me = null; mode = "login"; try { if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); } catch (_) {} gate([loginForm()]); return; }
  if (!u.emailVerified) { gate([verifyScreen(u)]); return; }
  start(u);
});

async function start(u) {
  gate([el("div", "msg", "Controllo autorizzazione…")]);
  const email = lower(u.email), owner = email === lower(OWNER_EMAIL);
  let mem = null;
  try { const s = await F.getDoc(F.doc(db, "members", email)); mem = s.exists() ? s.data() : null; }
  catch (e) { if (!owner) { gate([el("div", "msg err", errMsg(e)), deniedScreen(u)]); return; } }
  if (!mem && owner) { // primo accesso del Presidente
    mem = { name: u.displayName || "Giuseppe Dario Caparotta", role: "admin", email };
    try { await F.setDoc(F.doc(db, "members", email), mem); } catch (_) {}
  }
  if (!mem) { gate([deniedScreen(u)]); return; }
  me = { id: u.uid, email, name: mem.name || email.split("@")[0], role: owner ? "admin" : (mem.role || "socio") };
  canEdit = me.role === "admin";
  $("#gate").hidden = true; $("#app").hidden = false;
  $("#role").textContent = canEdit ? "Amministratore" : "Socio"; $("#role").classList.toggle("ed", canEdit);
  $("#addBtn").hidden = $("#editInfo").hidden = $("#tabSoci").hidden = !canEdit;
  $("#fileLab").hidden = !STORAGE_ENABLED;
  listen();
}

/* ---------- ascolto dati in tempo reale ---------- */
function listen() {
  const timer = setTimeout(() => note("L'archivio non risponde ancora: controlla la connessione. I dati compariranno appena disponibili."), 10000);
  unsubs.push(F.onSnapshot(F.collection(db, "docs"), { includeMetadataChanges: true }, s => {
    docs = s.docs.map(x => Object.assign({ id: x.id }, x.data()));
    if (!s.metadata.fromCache) { clearTimeout(timer); note(""); }
    renderChips(); renderList(); renderMedia();
  }, e => { clearTimeout(timer); note("Impossibile leggere l'archivio (" + errMsg(e) + ")."); }));
  unsubs.push(F.onSnapshot(F.doc(db, "info", "assoc"), s => { info = s.exists() ? s.data() : {}; renderInfo(); }, () => {}));
  unsubs.push(F.onSnapshot(F.doc(db, "info", "call"), s => { callUrl = s.exists() ? String(s.data().url || "") : ""; }, () => {}));
  unsubs.push(F.onSnapshot(F.query(F.collection(db, "chat"), F.orderBy("ts", "desc"), F.limit(300)), { includeMetadataChanges: true }, s => {
    chatMsgs = s.docs.map(x => Object.assign({ id: x.id, pending: x.metadata.hasPendingWrites }, x.data())).reverse(); renderChat();
    if (!s.metadata.fromCache) notifyNew(); updateUnread();
  }, () => { $("#msgs").textContent = ""; $("#msgs").append(el("div", "day", "Chat non disponibile in questo momento.")); }));
  unsubs.push(F.onSnapshot(F.collection(db, "presence"), s => { presence = s.docs.map(x => Object.assign({ id: x.id }, x.data())); renderOnline(); }, () => {}));
  if (canEdit) unsubs.push(F.onSnapshot(F.collection(db, "members"), s => { members = s.docs.map(x => Object.assign({ id: x.id }, x.data())); renderMembers(); }, () => {}));
  beat(); presenceTimer = setInterval(() => { beat(); renderOnline(); }, 30000);
}
function beat(typing) {
  if (!me || document.hidden) return;
  F.setDoc(F.doc(db, "presence", me.id), { name: me.name, seen: Date.now(), typing: typing || null }).catch(() => {});
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) beat(); updateUnread(); });
function note(t) {
  const b = $("#loadNote"); b.textContent = "";
  if (t) b.append(el("div", "note-box", t));
  if (canEdit && !docs.length && !t) {
    const n = el("div", "note-box"); n.append(document.createTextNode("Archivio vuoto. Vuoi importare i documenti e i dati dell'associazione dall'archivio su Claude (esportati il 5/12/2026)? "));
    const b2 = el("button", "btn sm pri", "Importa"); b2.onclick = importSeed; n.append(b2); b.append(n);
  }
}
async function importSeed() {
  try {
    const seed = await (await fetch("seed.json", { cache: "no-store" })).json();
    const batch = F.writeBatch(db);
    Object.entries(seed.docs).forEach(([id, d]) => batch.set(F.doc(db, "docs", id), Object.assign({}, d, { updated: new Date().toISOString() })));
    batch.set(F.doc(db, "info", "assoc"), seed.info);
    if (seed.call && seed.call.url) batch.set(F.doc(db, "info", "call"), seed.call);
    await batch.commit(); note("");
  } catch (e) { note("Importazione non riuscita: " + errMsg(e)); }
}

/* ---------- schede ---------- */
document.querySelectorAll("nav.tabs button").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll("nav.tabs button").forEach(x => x.setAttribute("aria-selected", x === b ? "true" : "false"));
  document.querySelectorAll(".panel").forEach(p => p.classList.toggle("on", p.id === "p-" + b.dataset.tab));
  scrollTo({ top: 0 });
  if (b.dataset.tab === "chat") { const m = $("#msgs"); m.scrollTop = m.scrollHeight; }
  updateUnread();
}));
const tabOn = t => document.querySelector('nav.tabs button[data-tab="' + t + '"]').getAttribute("aria-selected") === "true";
const openTab = t => { const b = document.querySelector('nav.tabs button[data-tab="' + t + '"]'); if (b && !tabOn(t)) b.click(); };
if (location.hash === "#chat") openTab("chat");
if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", e => { if (e.data && e.data.open === "chat") openTab("chat"); });

/* ---------- dialoghi ---------- */
const openDlg = id => $(id).classList.add("on");
function closeDlg(bg) { bg.classList.remove("on"); if (bg.id === "dVid") { const v = $("#vidEl"); v.pause(); v.removeAttribute("src"); v.load(); } }
document.querySelectorAll(".dlg-bg").forEach(bg => bg.addEventListener("click", e => { if (e.target === bg || e.target.hasAttribute("data-close")) closeDlg(bg); }));
document.addEventListener("keydown", e => { if (e.key === "Escape") document.querySelectorAll(".dlg-bg.on").forEach(closeDlg); });
let confirmFn = null;
function confirmBox(title, txt, fn) { $("#confT").textContent = title; $("#confTxt").textContent = txt; $("#confMsg").textContent = ""; confirmFn = fn; openDlg("#dConf"); }
$("#confOk").onclick = async () => { const b = $("#confOk"); b.disabled = true; try { await confirmFn(); closeDlg($("#dConf")); } catch (e) { $("#confMsg").textContent = errMsg(e); $("#confMsg").className = "msg err"; } b.disabled = false; };
$("#role").onclick = () => { $("#meTxt").textContent = me ? me.name + " · " + me.email + " · " + (canEdit ? "Amministratore" : "Socio") : ""; openDlg("#dMe"); };
$("#logout").onclick = async () => { closeDlg($("#dMe")); if (me) await F.deleteDoc(F.doc(db, "presence", me.id)).catch(() => {}); A.signOut(auth); };

/* ---------- archivio ---------- */
const isVideo = d => (d.ctype || "").startsWith("video");
function typeLabel(d) { const t = (d.ctype || "").toLowerCase(); if (t.includes("pdf")) return "PDF"; if (t.startsWith("video")) return "VIDEO"; if (t.startsWith("image")) return "IMG"; if (d.fileUrl) return "FILE"; if (d.drive) return "DRIVE"; return "DOC"; }
function renderChips() {
  const box = $("#chips"); box.textContent = "";
  const counts = {}; docs.forEach(d => counts[d.cat] = (counts[d.cat] || 0) + 1);
  const mk = (k, l) => { const b = el("button", "chip", l); b.append(el("span", "n", String(k ? counts[k] || 0 : docs.length))); b.setAttribute("aria-pressed", cat === k ? "true" : "false"); b.onclick = () => { cat = k; renderChips(); renderList(); }; box.append(b); };
  mk("", "Tutto"); CATS.forEach(([k, l]) => mk(k, l));
}
function docRow(d) {
  const r = el("div", "doc" + (d.status === "superato" ? " superato" : ""));
  r.append(el("div", "ic", typeLabel(d)));
  const mid = el("div"); mid.append(el("div", "t", d.title || "(senza titolo)"));
  const m = el("div", "m");
  if (d.code) m.append(el("span", "code", d.code));
  if (d.version) m.append(el("span", null, d.version));
  if (d.date) m.append(el("span", null, fmtDate(d.date)));
  if (d.status) m.append(el("span", "pill s-" + d.status, d.status));
  mid.append(m); if (d.note) mid.append(el("div", "note", d.note)); r.append(mid);
  const act = el("div", "act");
  const fu = safeHttps(d.fileUrl);
  if (fu) { if (isVideo(d)) { const b = el("button", "btn sm pri", "Guarda"); b.onclick = () => playVideo(d); act.append(b); } else { const a = el("a", "btn sm pri", "Apri"); a.href = fu; a.target = "_blank"; a.rel = "noopener"; act.append(a); } }
  const dr = safeHttps(d.drive);
  if (dr) { const a = el("a", "btn sm" + (fu ? "" : " pri"), fu ? "Drive" : "Apri su Drive"); a.href = dr; a.target = "_blank"; a.rel = "noopener"; act.append(a); }
  if (canEdit) {
    const e = el("button", "btn sm", "Modifica"); e.onclick = () => openDoc(d); act.append(e);
    const x = el("button", "btn sm danger", "Elimina"); x.onclick = () => confirmBox("Eliminare il documento?", "«" + (d.title || "") + "» verrà tolto dall'archivio per tutti.", () => delDoc(d)); act.append(x);
  }
  r.append(act); return r;
}
function renderList() {
  const box = $("#list"); box.textContent = "";
  const q = lower($("#q").value), st = $("#fStato").value;
  const f = docs.filter(d => (!cat || d.cat === cat) && (!st || d.status === st) && (!q || [d.title, d.code, d.note, d.version].some(v => lower(v).includes(q))));
  if (!docs.length) { box.append(el("div", "empty", canEdit ? "L'archivio è vuoto." : "L'archivio è ancora vuoto.")); if (!$("#loadNote").textContent) note(""); return; }
  if (!f.length) { box.append(el("div", "empty", "Nessun documento corrisponde ai filtri.")); return; }
  CATS.forEach(([k, l]) => {
    const g = f.filter(d => d.cat === k); if (!g.length) return;
    g.sort((a, b) => (a.status === "superato") - (b.status === "superato") || (a.order ?? 99) - (b.order ?? 99) || (b.date || "").localeCompare(a.date || ""));
    const h = el("div", "cat-h"); h.append(el("h2", null, l), el("small", null, g.length + (g.length === 1 ? " documento" : " documenti")));
    const list = el("div", "docs"); g.forEach(d => list.append(docRow(d))); box.append(h, list);
  });
}
$("#q").addEventListener("input", renderList); $("#fStato").addEventListener("change", renderList);
CATS.forEach(([k, l]) => { const o = el("option", null, l); o.value = k; $("#catSel").append(o); });
function openDoc(d) {
  editing = d || null; const f = $("#docForm"); f.reset();
  $("#dDocT").textContent = d ? "Modifica documento" : "Nuovo documento"; $("#docMsg").textContent = ""; $("#docMsg").className = "msg";
  if (d) ["title", "code", "version", "cat", "status", "date", "drive", "note"].forEach(k => { if (f.elements[k]) f.elements[k].value = d[k] || ""; });
  else { f.elements.cat.value = cat || "fond"; f.elements.status.value = "bozza"; f.elements.date.value = today(); }
  $("#fileNow").textContent = d && d.fileUrl ? "File caricato: " + (d.fileName || typeLabel(d)) + (STORAGE_ENABLED ? " — scegline uno nuovo solo per sostituirlo." : "") : "";
  openDlg("#dDoc");
}
$("#addBtn").onclick = () => openDoc(null);
$("#docForm").addEventListener("submit", async e => {
  e.preventDefault(); const f = e.target, msg = $("#docMsg"), btn = $("#docSave");
  const drive = f.elements.drive.value.trim();
  if (drive && !/^https:\/\//i.test(drive)) { msg.textContent = "Il link deve iniziare con https://"; msg.className = "msg err"; return; }
  const file = STORAGE_ENABLED ? f.elements.file.files[0] : null;
  if (file && file.size > 20 * 1024 * 1024) { msg.textContent = "Il file supera i 20 MB: caricalo su Drive e incolla il link."; msg.className = "msg err"; return; }
  btn.disabled = true; msg.className = "msg";
  const data = { title: f.elements.title.value.trim(), code: f.elements.code.value.trim(), version: f.elements.version.value.trim(), cat: f.elements.cat.value, status: f.elements.status.value, date: f.elements.date.value, drive, note: f.elements.note.value.trim(), updated: new Date().toISOString(), by: me.email };
  if (editing) ["fileUrl", "filePath", "ctype", "fileName", "order"].forEach(k => { if (editing[k] != null) data[k] = editing[k]; });
  try {
    const ref = editing ? F.doc(db, "docs", editing.id) : F.doc(F.collection(db, "docs"));
    if (file) {
      const st = await getStorage(); msg.textContent = "Caricamento del file… 0%";
      const path = "archivio/" + ref.id + "/" + Date.now() + "-" + file.name.replace(/[^\w.\-]+/g, "_");
      const task = storageMod.uploadBytesResumable(storageMod.ref(st, path), file, { contentType: file.type });
      await new Promise((ok, ko) => task.on("state_changed", s => { msg.textContent = "Caricamento del file… " + Math.round(s.bytesTransferred / s.totalBytes * 100) + "%"; }, ko, ok));
      data.fileUrl = await storageMod.getDownloadURL(task.snapshot.ref); data.filePath = path; data.ctype = file.type; data.fileName = file.name;
      if (editing && editing.filePath) storageMod.deleteObject(storageMod.ref(st, editing.filePath)).catch(() => {});
    }
    msg.textContent = "Salvataggio…";
    await F.setDoc(ref, data);
    closeDlg($("#dDoc"));
  } catch (err) { msg.textContent = "Non salvato: " + errMsg(err); msg.className = "msg err"; }
  btn.disabled = false;
});
async function delDoc(d) {
  await F.deleteDoc(F.doc(db, "docs", d.id));
  if (d.filePath && STORAGE_ENABLED) { const st = await getStorage(); storageMod.deleteObject(storageMod.ref(st, d.filePath)).catch(() => {}); }
}

/* ---------- media ---------- */
function renderMedia() {
  const box = $("#mediaList"); box.textContent = "";
  const items = docs.filter(d => d.cat === "media" && d.status !== "superato");
  if (!items.length) { box.append(el("div", "empty", "Nessun materiale caricato.")); return; }
  items.forEach(d => {
    const w = el("div", "reel card");
    const fu = safeHttps(d.fileUrl);
    if (fu && isVideo(d)) { const v = document.createElement("video"); v.controls = true; v.playsInline = true; v.preload = "metadata"; v.src = fu; w.append(v); }
    const t = el("div"); t.append(el("div", "eyebrow", CATMAP[d.cat] || ""), el("h2", null, d.title));
    const m = el("p", null, [d.version, fmtDate(d.date)].filter(Boolean).join(" · ")); m.style.color = "var(--muted)"; t.append(m);
    if (d.note) t.append(el("p", null, d.note));
    const dr = safeHttps(d.drive) || fu;
    if (dr) { const a = el("a", "btn sm", fu && !d.drive ? "Apri a schermo intero" : "Apri su Drive"); a.href = dr; a.target = "_blank"; a.rel = "noopener"; t.append(a); }
    w.append(t); box.append(w);
  });
}
function playVideo(d) { $("#vidT").textContent = d.title; $("#vidEl").src = safeHttps(d.fileUrl); openDlg("#dVid"); }

/* ---------- associazione ---------- */
function renderInfo() {
  const kv = $("#kv"); kv.textContent = "";
  ["denominazione", "forma", "sede", "costituzione", "luogo", "cf", "piva", "runts", "ateco", "quota", "fondo", "esercizio", "email"].forEach(k => {
    kv.append(el("dt", null, INFO_FIELDS.find(f => f[0] === k)[1]), el("dd", null, info[k] || "—"));
  });
  const tb = $("#cdBody"); tb.textContent = "";
  [["Presidente", info.presidente], ["Vicepresidente", info.vice], ["Tesoriere", info.tesoriere], ["Consiglieri", info.consiglieri]].forEach(([c, n]) => { const tr = el("tr"); tr.append(el("td", null, c), el("td", null, n || "—")); tb.append(tr); });
  $("#fondatori").textContent = info.fondatori ? "Soci fondatori: " + info.fondatori : "";
}
$("#editInfo").onclick = () => {
  const f = $("#infoForm"); f.textContent = "";
  INFO_FIELDS.forEach(([k, l]) => { const lab = el("label", null, l); const i = document.createElement(k === "fondatori" ? "textarea" : "input"); i.name = k; i.value = info[k] || ""; i.maxLength = 400; lab.append(i); f.append(lab); });
  const msg = el("div", "msg"); f.append(msg);
  const foot = el("div", "foot"); const c = el("button", "btn", "Annulla"); c.type = "button"; c.setAttribute("data-close", ""); const s = el("button", "btn pri", "Salva"); s.type = "submit"; foot.append(c, s); f.append(foot);
  f.onsubmit = async e => { e.preventDefault(); const data = {}; INFO_FIELDS.forEach(([k]) => data[k] = f.elements[k].value.trim()); s.disabled = true;
    try { await F.setDoc(F.doc(db, "info", "assoc"), data); closeDlg($("#dInfo")); } catch (err) { msg.textContent = errMsg(err); msg.className = "msg err"; } s.disabled = false; };
  openDlg("#dInfo");
};

/* ---------- soci ---------- */
function renderMembers() {
  const box = $("#memList"); box.textContent = "";
  members.sort((a, b) => (a.role === "admin" ? 0 : 1) - (b.role === "admin" ? 0 : 1) || String(a.name).localeCompare(String(b.name)));
  if (!members.length) { box.append(el("div", "empty", "Nessun socio autorizzato.")); return; }
  members.forEach(m => {
    const r = el("div", "mem"); const t = el("div"); t.append(el("b", null, m.name || m.id), el("small", null, m.id + " · " + (m.role === "admin" ? "Amministratore" : "Socio")));
    const act = el("div", "act"); act.style.cssText = "display:flex;gap:6px;flex-wrap:wrap";
    const e = el("button", "btn sm", "Modifica"); e.onclick = () => openMem(m); act.append(e);
    if (m.id !== lower(OWNER_EMAIL)) { const x = el("button", "btn sm danger", "Revoca"); x.onclick = () => confirmBox("Revocare l'accesso?", (m.name || m.id) + " non potrà più entrare nell'app.", () => F.deleteDoc(F.doc(db, "members", m.id))); act.append(x); }
    r.append(t, act); box.append(r);
  });
}
function openMem(m) {
  const f = $("#memForm"); f.reset(); $("#memMsg").textContent = "";
  $("#dMemT").textContent = m ? "Modifica socio" : "Autorizza socio";
  f.elements.email.value = m ? m.id : ""; f.elements.email.readOnly = !!m;
  f.elements.name.value = m ? m.name || "" : ""; f.elements.role.value = m ? m.role || "socio" : "socio";
  openDlg("#dMem");
}
$("#addMem").onclick = () => openMem(null);
$("#memForm").onsubmit = async e => {
  e.preventDefault(); const f = e.target, email = lower(f.elements.email.value);
  try { await F.setDoc(F.doc(db, "members", email), { email, name: f.elements.name.value.trim(), role: f.elements.role.value, added: new Date().toISOString(), by: me.email }); closeDlg($("#dMem")); }
  catch (err) { $("#memMsg").textContent = errMsg(err); $("#memMsg").className = "msg err"; }
};

/* ---------- chat ---------- */
const COLORS = ["#E0812E", "#5FB48B", "#6FA8DC", "#C9963A", "#D36D8C", "#8C7AE6", "#3FB6B2", "#E06A5A"];
const colorFor = id => { let h = 0; for (const ch of String(id || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return COLORS[h % COLORS.length]; };
const dayFmt = new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long" });
const timeFmt = new Intl.DateTimeFormat("it-IT", { hour: "2-digit", minute: "2-digit" });
function dayLabel(ts) { const d = new Date(ts), t = new Date(), y = new Date(); y.setDate(t.getDate() - 1); if (d.toDateString() === t.toDateString()) return "Oggi"; if (d.toDateString() === y.toDateString()) return "Ieri"; return dayFmt.format(d); }
let lastRendered = "";
function renderChat() {
  const box = $("#msgs");
  const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  box.textContent = "";
  if (!chatMsgs.length) { box.append(el("div", "day", "Nessun messaggio. Scrivi il primo!")); return; }
  let lastDay = "", lastBy = "", lastTs = 0;
  chatMsgs.forEach(m => {
    const ts = typeof m.ts === "number" ? m.ts : 0, dl = dayLabel(ts);
    if (dl !== lastDay) { box.append(el("div", "day", dl)); lastDay = dl; lastBy = ""; }
    const mine = me && m.by === me.id, name = m.name || "Socio";
    if (m.kind === "call") {
      const b = el("div", "bub call"); b.append(el("div", null, (mine ? "Hai" : name + " ha") + " avviato una videochiamata"));
      const u = safeHttps(m.url); if (u) { const a = el("a", "btn sm pri", "Partecipa"); a.href = u; a.target = "_blank"; a.rel = "noopener"; a.style.marginTop = "6px"; b.append(a); }
      b.append(el("div", "tm", timeFmt.format(new Date(ts)))); box.append(b); lastBy = ""; return;
    }
    const cont = lastBy === m.by && ts - lastTs < 300000;
    const b = el("div", "bub" + (mine ? " me" : "") + (m.pending ? " pend" : ""));
    if (cont) b.style.marginTop = "-1px";
    if (!mine && !cont) { const w = el("div", "who", name); w.style.color = colorFor(m.by); b.append(w); }
    if (m.kind === "file") { b.classList.add("file"); b.append(fileBody(m)); if (m.text) b.append(el("div", "cap", String(m.text))); }
    else b.append(document.createTextNode(String(m.text || "")));
    const tm = el("div", "tm", (m.pending ? "in invio · " : "") + timeFmt.format(new Date(ts)));
    if (mine || canEdit) { const d = el("button", "del", "elimina"); d.onclick = () => (m.kind === "file" ? confirmBox("Eliminare il file?", "«" + (m.fileName || "file") + "» verrà tolto dalla chat per tutti.", () => delChatFile(m)) : F.deleteDoc(F.doc(db, "chat", m.id)).catch(() => chatNote("Non è stato possibile eliminare il messaggio."))); tm.append(d); }
    b.append(tm); box.append(b); lastBy = m.by; lastTs = ts;
  });
  const lastId = (chatMsgs.at(-1) || {}).id;
  if (atBottom || lastRendered !== lastId) box.scrollTop = box.scrollHeight;
  lastRendered = lastId;
}
function chatNote(t) { const n = $("#chatNote"); n.textContent = t; n.hidden = !t; }
const msgIn = $("#msgIn"); let typingSent = 0;
msgIn.addEventListener("input", () => {
  msgIn.style.height = "auto"; msgIn.style.height = Math.min(msgIn.scrollHeight, 120) + "px";
  $("#sendBtn").disabled = !msgIn.value.trim() || !me;
  if (msgIn.value.trim() && Date.now() - typingSent > 5000) { typingSent = Date.now(); beat(Date.now()); }
});
msgIn.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(pointer:fine)").matches) { e.preventDefault(); $("#composer").requestSubmit(); } });
$("#composer").addEventListener("submit", e => {
  e.preventDefault(); const text = msgIn.value.trim(); if (!text || !me) return;
  // con la cache offline il messaggio parte appena torna la rete
  F.addDoc(F.collection(db, "chat"), { by: me.id, name: me.name, text, ts: Date.now(), kind: "msg" }).catch(err => chatNote("Messaggio non inviato: " + errMsg(err)));
  msgIn.value = ""; msgIn.style.height = "auto"; $("#sendBtn").disabled = true; chatNote(""); typingSent = 0; beat(null);
});
function renderOnline() {
  const now = Date.now();
  const on = presence.filter(p => now - (p.seen || 0) < 75000);
  const typing = on.filter(p => p.id !== (me && me.id) && p.typing && now - p.typing < 8000);
  $("#chatSub").textContent = typing.length ? (typing[0].name || "Qualcuno") + " sta scrivendo…" :
    on.length ? "In linea: " + on.map(p => (p.name || "Socio") + (me && p.id === me.id ? " (tu)" : "")).join(", ") : "Chat riservata del gruppo";
}
function newRoomUrl() { const a = new Uint8Array(9); crypto.getRandomValues(a); return "https://meet.jit.si/Dedalo-APS-" + Array.from(a, b => b.toString(36).padStart(2, "0")).join(""); }
$("#callBtn").onclick = () => {
  const url = safeHttps(callUrl) || (canEdit ? newRoomUrl() : "");
  $("#callEdit").hidden = !canEdit; $("#callUrlIn").value = url; $("#callMsg").textContent = url ? "" : "Stanza non ancora configurata: chiedi a un amministratore.";
  $("#callGo").href = url || "#"; openDlg("#dCall");
};
$("#callUrlIn").addEventListener("input", e => { $("#callGo").href = safeHttps(e.target.value.trim()) || "#"; });
$("#callGo").addEventListener("click", e => {
  const url = safeHttps($("#callGo").getAttribute("href"));
  if (!url) { e.preventDefault(); $("#callMsg").textContent = "Inserisci un link valido (https://…)."; return; }
  closeDlg($("#dCall"));
  if (canEdit && url !== callUrl) F.setDoc(F.doc(db, "info", "call"), { url }).catch(() => {});
  if (me) F.addDoc(F.collection(db, "chat"), { by: me.id, name: me.name, ts: Date.now(), kind: "call", url }).catch(() => {});
});


/* ---------- file nella chat (originali, nessuna compressione) ---------- */
const MAX_FILE = 2 * 1024 * 1024 * 1024; // 2 GB, uguale a storage.rules
function fmtSize(n) { n = Number(n) || 0; const u = ["byte", "KB", "MB", "GB"]; let i = 0; while (n >= 1024 && i < 3) { n /= 1024; i++; } return (i ? n.toLocaleString("it-IT", { maximumFractionDigits: n < 10 ? 1 : 0 }) : n) + " " + u[i]; }
function extOf(name) { const m = /\.([a-z0-9]{1,5})$/i.exec(name || ""); return m ? m[1].toUpperCase() : "FILE"; }
function fileBody(m) {
  const w = el("div"), url = safeHttps(m.fileUrl), t = String(m.ctype || "").toLowerCase();
  if (!url) { w.append(el("div", "fcard", "File non disponibile")); return w; }
  const links = el("div", "flinks");
  const lk = (txt, dl) => { const a = el("a", null, txt); a.href = url; a.target = "_blank"; a.rel = "noopener"; if (dl) a.download = m.fileName || ""; return a; };
  if (t.startsWith("image/")) {
    const a = el("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; a.title = "Apri l'originale";
    const img = el("img", "pic"); img.loading = "lazy"; img.alt = m.fileName || "immagine"; img.src = safeHttps(m.thumbUrl) || url;
    if (m.w && m.h) img.style.aspectRatio = m.w + " / " + m.h;
    a.append(img); w.append(a);
    links.append(lk("Originale · " + fmtSize(m.size)), lk("Scarica", true)); w.append(links);
  } else if (t.startsWith("video/")) {
    const v = document.createElement("video"); v.controls = true; v.playsInline = true; v.preload = "metadata"; v.src = url; w.append(v);
    links.append(el("span", null, (m.fileName || "video") + " · " + fmtSize(m.size)), lk("Scarica", true)); w.append(links);
  } else if (t.startsWith("audio/")) {
    const au = document.createElement("audio"); au.controls = true; au.preload = "metadata"; au.src = url; w.append(au);
    links.append(el("span", null, fmtSize(m.size)), lk("Scarica", true)); w.append(links);
  } else {
    const a = el("a", "fcard"); a.href = url; a.target = "_blank"; a.rel = "noopener";
    a.append(el("div", "fi", extOf(m.fileName)));
    const tx = el("div"); tx.append(el("div", "fn", m.fileName || "file"), el("small", null, fmtSize(m.size) + " · tocca per aprire")); a.append(tx);
    w.append(a);
  }
  return w;
}
async function delChatFile(m) {
  await F.deleteDoc(F.doc(db, "chat", m.id));
  const st = await getStorage();
  if (st) [m.filePath, m.thumbPath].filter(Boolean).forEach(p => storageMod.deleteObject(storageMod.ref(st, p)).catch(() => {}));
}
// Anteprima leggera solo per mostrare la foto in chat: l'ORIGINALE viene caricato intatto, byte per byte.
async function makeThumb(file) {
  if (!/^image\/(jpeg|png|webp|heic|heif|avif|bmp)$/i.test(file.type) || file.size < 400 * 1024) return null;
  try {
    let src, w, h;
    if (window.createImageBitmap) { src = await createImageBitmap(file, { imageOrientation: "from-image" }); w = src.width; h = src.height; }
    else { src = new Image(); const u = URL.createObjectURL(file); src.src = u; await src.decode(); URL.revokeObjectURL(u); w = src.naturalWidth; h = src.naturalHeight; }
    const k = Math.min(1, 1280 / Math.max(w, h)), c = document.createElement("canvas");
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext("2d").drawImage(src, 0, 0, c.width, c.height); if (src.close) src.close();
    const blob = await new Promise(ok => c.toBlob(ok, "image/jpeg", 0.85));
    return blob ? { blob, w, h } : null;
  } catch (_) { return null; }
}
const active = new Set();
addEventListener("beforeunload", e => { if (active.size) { e.preventDefault(); e.returnValue = ""; } });
function upRow(file) {
  const box = $("#uploads"); box.hidden = false;
  const r = el("div", "up"), n = el("div", "n", file.name), right = el("div"), s = el("span", "s", "in coda"), x = el("button", null, "annulla"), bar = el("div", "bar"), i = el("i");
  x.type = "button"; right.append(s, x); bar.append(i); r.append(n, right, bar); box.append(r);
  const done = () => { r.remove(); box.hidden = !box.children.length; };
  return { r, s, x, i, done };
}
async function sendFile(file) {
  const ui = upRow(file);
  if (!STORAGE_ENABLED) { ui.r.classList.add("err"); ui.s.textContent = "invio file non attivo (vedi LEGGIMI)"; ui.x.textContent = "chiudi"; ui.x.onclick = ui.done; return; }
  if (file.size > MAX_FILE) { ui.r.classList.add("err"); ui.s.textContent = "oltre 2 GB: usa Drive"; ui.x.textContent = "chiudi"; ui.x.onclick = ui.done; return; }
  let task = null, cancelled = false;
  ui.x.onclick = () => { cancelled = true; if (task) task.cancel(); ui.done(); };
  active.add(ui);
  try {
    const st = await getStorage(), ref = F.doc(F.collection(db, "chat"));
    const base = "chat/" + me.id + "/" + ref.id + "/";
    const safe = file.name.replace(/[^\w.\-]+/g, "_").slice(-120) || "file";
    const ctype = file.type || "application/octet-stream";
    const data = { by: me.id, name: me.name, kind: "file", fileName: file.name, size: file.size, ctype };
    ui.s.textContent = "preparazione…";
    const th = await makeThumb(file);
    if (cancelled) return;
    if (th) {
      const tp = base + "anteprima.jpg";
      await storageMod.uploadBytes(storageMod.ref(st, tp), th.blob, { contentType: "image/jpeg" });
      data.thumbUrl = await storageMod.getDownloadURL(storageMod.ref(st, tp)); data.thumbPath = tp; data.w = th.w; data.h = th.h;
    }
    if (cancelled) return;
    const path = base + safe;
    task = storageMod.uploadBytesResumable(storageMod.ref(st, path), file, {
      contentType: ctype, contentDisposition: "inline; filename*=UTF-8''" + encodeURIComponent(file.name)
    });
    await new Promise((ok, ko) => task.on("state_changed", s => {
      const p = s.totalBytes ? s.bytesTransferred / s.totalBytes : 0;
      ui.i.style.width = (p * 100).toFixed(1) + "%";
      ui.s.textContent = Math.floor(p * 100) + "% di " + fmtSize(s.totalBytes) + (s.state === "paused" ? " · in pausa" : "");
    }, ko, ok));
    data.fileUrl = await storageMod.getDownloadURL(task.snapshot.ref); data.filePath = path; data.ts = Date.now();
    ui.s.textContent = "invio…";
    await F.setDoc(ref, data);
    ui.done();
  } catch (err) {
    if (cancelled || (err && err.code === "storage/canceled")) return;
    ui.r.classList.add("err");
    ui.s.textContent = err && err.code === "storage/unauthorized" ? "non autorizzato (regole Storage)" : err && err.code === "storage/quota-exceeded" ? "spazio esaurito" : "non inviato: " + errMsg(err);
    ui.x.textContent = "riprova"; ui.x.onclick = () => { ui.done(); sendFile(file); };
  } finally { active.delete(ui); }
}
function sendFiles(list) { if (!me) return; Array.from(list || []).forEach(f => sendFile(f)); }
$("#attBtn").onclick = () => $("#attIn").click();
$("#attIn").addEventListener("change", e => { sendFiles(e.target.files); e.target.value = ""; });
const cw = $(".chatwrap");
cw.addEventListener("dragover", e => { if (e.dataTransfer && [...e.dataTransfer.types].includes("Files")) { e.preventDefault(); cw.classList.add("drop"); } });
cw.addEventListener("dragleave", e => { if (e.target === cw || !cw.contains(e.relatedTarget)) cw.classList.remove("drop"); });
cw.addEventListener("drop", e => { e.preventDefault(); cw.classList.remove("drop"); sendFiles(e.dataTransfer.files); });
msgIn.addEventListener("paste", e => { const f = e.clipboardData && e.clipboardData.files; if (f && f.length) { e.preventDefault(); sendFiles(f); } });

/* ---------- messaggi non letti: badge sull'icona dell'app e notifiche ---------- */
const readKey = () => "dedalo-lastread-" + (me ? me.id : "");
let lastRead = 0, notifiedUpTo = Date.now();
function getRead() { try { return Number(localStorage.getItem(readKey())) || 0; } catch (_) { return lastRead; } }
function setRead(ts) { lastRead = ts; try { localStorage.setItem(readKey(), String(ts)); } catch (_) {} }
function updateUnread() {
  if (!me) return;
  const latest = chatMsgs.reduce((a, m) => Math.max(a, Number(m.ts) || 0), 0);
  let read = getRead();
  if (!read && latest) { setRead(latest); read = latest; } // primo avvio: non segnare tutto lo storico come nuovo
  if (!document.hidden && tabOn("chat") && latest > read) { setRead(latest); read = latest; }
  const n = chatMsgs.filter(m => m.by !== me.id && (Number(m.ts) || 0) > read).length;
  const c = $("#chatCnt"); c.textContent = n > 99 ? "99+" : String(n); c.hidden = !n;
  document.title = (n ? "(" + n + ") " : "") + "Dedalo · Archivio riservato";
  try { if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch (_) {}
  if (!n && navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(r => r.getNotifications({ tag: "dedalo-chat" })).then(l => l.forEach(x => x.close())).catch(() => {});
}
const canNotify = () => "Notification" in window && Notification.permission === "granted";
function notifyNew() {
  if (!me) return;
  const fresh = chatMsgs.filter(m => m.by !== me.id && !m.pending && (Number(m.ts) || 0) > notifiedUpTo);
  if (!fresh.length) return;
  notifiedUpTo = Math.max(...fresh.map(m => Number(m.ts) || 0));
  if (!canNotify() || (!document.hidden && tabOn("chat"))) return;
  const m = fresh.at(-1), unread = chatMsgs.filter(x => x.by !== me.id && (Number(x.ts) || 0) > getRead()).length;
  const body = m.kind === "file" ? "📎 " + (m.fileName || "File") : m.kind === "call" ? "Ha avviato una videochiamata" : String(m.text || "").slice(0, 180);
  const title = (m.name || "Socio") + (unread > 1 ? " · " + unread + " messaggi nuovi" : "");
  const opt = { body, tag: "dedalo-chat", renotify: true, icon: "icon-192.png", badge: "seal-96.png", data: { open: "chat" } };
  if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(r => r.showNotification(title, opt)).catch(() => {});
  else try { const nt = new Notification(title, opt); nt.onclick = () => { focus(); openTab("chat"); nt.close(); }; } catch (_) {}
}
function bellState() {
  const b = $("#bellBtn"), ok = canNotify();
  b.classList.toggle("on", ok); b.title = ok ? "Notifiche attive" : "Attiva le notifiche";
  b.hidden = !("Notification" in window) && !(iOS && !standalone);
}
$("#bellBtn").onclick = async () => {
  if (!("Notification" in window)) { chatNote(iOS && !standalone ? "Su iPhone le notifiche e il numero sull'icona funzionano solo nell'app installata: Condividi → Aggiungi alla schermata Home." : "Questo browser non supporta le notifiche."); return; }
  if (Notification.permission === "denied") { chatNote("Le notifiche sono bloccate: riattivale da Impostazioni → Notifiche → Dedalo (iPhone) o dalle impostazioni del sito (Android/computer)."); return; }
  if (canNotify()) { chatNote("Notifiche attive: vedrai il numero dei messaggi non letti sull'icona di Dedalo."); return; }
  const p = await Notification.requestPermission().catch(() => "default");
  bellState(); updateUnread();
  chatNote(p === "granted" ? "Notifiche attivate." : "Notifiche non attivate.");
};
bellState();
