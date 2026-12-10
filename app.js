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
let me = null, canEdit = false, docs = [], info = {}, cat = "", editing = null, chatMsgs = [], callUrl = "", members = [], enti = [], entiCat = "", entiEdit = null, unsubs = [], presenceTimer = null, presence = [];

A.onAuthStateChanged(auth, u => {
  unsubs.forEach(f => { try { f(); } catch (_) {} }); unsubs = []; clearInterval(presenceTimer);
  if (!u) { me = null; mode = "login"; gate([loginForm()]); return; }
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
  $("#addBtn").hidden = $("#editInfo").hidden = $("#tabSoci").hidden = $("#addEnte").hidden = !canEdit;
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
  }, () => { $("#msgs").textContent = ""; $("#msgs").append(el("div", "day", "Chat non disponibile in questo momento.")); }));
  unsubs.push(F.onSnapshot(F.collection(db, "presence"), s => { presence = s.docs.map(x => Object.assign({ id: x.id }, x.data())); renderOnline(); }, () => {}));
  unsubs.push(F.onSnapshot(F.collection(db, "enti"), s => { enti = s.docs.map(x => Object.assign({ id: x.id }, x.data())); renderEnti(); },
    e => { enti = []; renderEnti(errMsg(e)); }));
  if (canEdit) unsubs.push(F.onSnapshot(F.collection(db, "members"), s => { members = s.docs.map(x => Object.assign({ id: x.id }, x.data())); renderMembers(); }, () => {}));
  beat(); presenceTimer = setInterval(() => { beat(); renderOnline(); }, 30000);
}
function beat(typing) {
  if (!me || document.hidden) return;
  F.setDoc(F.doc(db, "presence", me.id), { name: me.name, seen: Date.now(), typing: typing || null }).catch(() => {});
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) beat(); });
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
}));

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


/* ---------- rubrica enti ---------- */
const ENTI_CATS = [["locali", "Enti locali"], ["regione", "Soprintendenze e Regione"], ["stato", "Ministeri e organi dello Stato"], ["difesa", "Forze armate e Difesa"],
  ["archivi", "Archivi e istituti italiani"], ["musei", "Musei"], ["esteri", "Archivi esteri"], ["partner", "Associazioni e partner"]];
ENTI_CATS.forEach(([k, l]) => { const o = el("option", null, l); o.value = k; $("#enteCat").append(o); });
const telHref = t => "tel:" + String(t).split("/")[0].split("(")[0].replace(/[^\d+]/g, "");
function enteLine(k, v, href, cls) {
  const r = el("div", "ln"); r.append(el("span", "k" + (cls ? " " + cls : ""), k));
  if (href) { const a = el("a", null, v); a.href = href; if (href.startsWith("http")) { a.target = "_blank"; a.rel = "noopener"; } r.append(a); } else r.append(el("span", null, v));
  return r;
}
function enteCard(x) {
  const c = el("div", "card ente");
  c.append(el("div", "t", x.name || "(senza nome)"));
  if (x.office) c.append(el("div", "o", x.office));
  if (x.address) c.append(enteLine("Indirizzo", x.address, "https://maps.google.com/?q=" + encodeURIComponent(x.address)));
  if (x.phone) c.append(enteLine("Tel.", x.phone, telHref(x.phone)));
  if (x.pec) c.append(enteLine("PEC", x.pec, "mailto:" + x.pec, "pec"));
  if (x.email) c.append(enteLine("Email", x.email, "mailto:" + x.email));
  const w = safeHttps(x.web); if (w) c.append(enteLine("Sito", w.replace(/^https:\/\/(www\.)?/i, "").replace(/\/$/, ""), w));
  if (x.contact) c.append(enteLine("Referente", x.contact));
  if (x.note) c.append(el("div", "nt", x.note));
  c.append(x.verified ? el("div", "vf", "Verificato il " + fmtDate(x.verified) + (x.source ? " · fonte: " + x.source : "")) : el("div", "vf no", "Contatti non ancora verificati"));
  const act = el("div", "act");
  const cp = x.pec || x.email;
  if (cp) { const b = el("button", "btn sm", "Copia " + (x.pec ? "PEC" : "email")); b.onclick = async () => { try { await navigator.clipboard.writeText(cp); b.textContent = "Copiata ✓"; } catch (_) { b.textContent = cp; } setTimeout(() => b.textContent = "Copia " + (x.pec ? "PEC" : "email"), 2000); }; act.append(b); }
  if (canEdit) { const e = el("button", "btn sm", "Modifica"); e.onclick = () => openEnte(x); act.append(e); }
  if (act.children.length) c.append(act);
  return c;
}
function renderEnti(err) {
  const nb = $("#entiNote"); nb.textContent = "";
  if (err) nb.append(el("div", "note-box", "Rubrica non disponibile (" + err + "). Se sei amministratore, controlla che le regole Firestore includano la raccolta «enti»."));
  if (canEdit && !err) {
    const n = el("div", "note-box"); n.style.marginBottom = "14px";
    n.append(document.createTextNode(enti.length ? "Puoi aggiungere le voci verificate mancanti dall'elenco ufficiale Dedalo (le schede già presenti non vengono toccate). " : "Rubrica vuota. Importa gli enti verificati finora (contatti controllati sui siti istituzionali, dicembre 2026). "));
    const b = el("button", "btn sm pri", enti.length ? "Importa voci mancanti" : "Importa rubrica"); b.onclick = () => importEnti(b); n.append(b);
    nb.append(n);
  }
  const chips = $("#entiChips"); chips.textContent = "";
  const counts = {}; enti.forEach(x => counts[x.cat] = (counts[x.cat] || 0) + 1);
  const mk = (k, l) => { const b = el("button", "chip", l); b.append(el("span", "n", String(k ? counts[k] || 0 : enti.length))); b.setAttribute("aria-pressed", entiCat === k ? "true" : "false"); b.onclick = () => { entiCat = k; renderEnti(err); }; chips.append(b); };
  mk("", "Tutti"); ENTI_CATS.forEach(([k, l]) => { if (counts[k]) mk(k, l); });
  const box = $("#entiList"); box.textContent = "";
  const q = lower($("#qEnti").value);
  const f = enti.filter(x => (!entiCat || x.cat === entiCat) && (!q || ["name", "office", "address", "phone", "pec", "email", "contact", "note"].some(k => lower(x[k]).includes(q))));
  if (!enti.length) { box.append(el("div", "empty", "La rubrica è vuota.")); return; }
  if (!f.length) { box.append(el("div", "empty", "Nessun ente corrisponde alla ricerca.")); return; }
  ENTI_CATS.forEach(([k, l]) => {
    const g = f.filter(x => (x.cat || "partner") === k); if (!g.length) return;
    g.sort((a, b) => String(a.name).localeCompare(String(b.name), "it"));
    const h = el("div", "cat-h"); h.append(el("h2", null, l), el("small", null, g.length + (g.length === 1 ? " ente" : " enti")));
    const list = el("div", "enti"); g.forEach(x => list.append(enteCard(x))); box.append(h, list);
  });
}
$("#qEnti").addEventListener("input", () => renderEnti());
async function importEnti(btn) {
  btn.disabled = true;
  try {
    const seed = await (await fetch("enti.json", { cache: "no-store" })).json();
    const have = new Set(enti.map(x => x.id)), batch = F.writeBatch(db); let n = 0;
    Object.entries(seed.enti).forEach(([id, d]) => { if (!have.has(id)) { batch.set(F.doc(db, "enti", id), Object.assign({}, d, { updated: new Date().toISOString(), by: me.email })); n++; } });
    if (n) await batch.commit();
    btn.textContent = n ? n + " enti importati ✓" : "Nessuna voce mancante";
  } catch (e) { $("#entiNote").append(el("div", "msg err", "Importazione non riuscita: " + errMsg(e))); btn.disabled = false; }
}
const ENTE_KEYS = ["name", "cat", "office", "address", "phone", "contact", "pec", "email", "web", "note", "verified", "source"];
function openEnte(x) {
  entiEdit = x || null; const f = $("#enteForm"); f.reset();
  $("#dEnteT").textContent = x ? "Modifica ente" : "Nuovo ente"; $("#enteMsg").textContent = ""; $("#enteMsg").className = "msg";
  if (x) ENTE_KEYS.forEach(k => { f.elements[k].value = x[k] || ""; });
  else { f.elements.cat.value = entiCat || "locali"; f.elements.verified.value = today(); }
  $("#enteDel").hidden = !x;
  openDlg("#dEnte");
}
$("#addEnte").onclick = () => openEnte(null);
$("#enteForm").onsubmit = async e => {
  e.preventDefault(); const f = e.target, d = {};
  ENTE_KEYS.forEach(k => d[k] = f.elements[k].value.trim());
  d.pec = lower(d.pec); d.email = d.email.trim();
  if (d.web && !safeHttps(d.web)) { $("#enteMsg").textContent = "Il sito deve iniziare con https://"; $("#enteMsg").className = "msg err"; return; }
  d.updated = new Date().toISOString(); d.by = me.email;
  const id = entiEdit ? entiEdit.id : (lower(d.name).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "ente") + "-" + Date.now().toString(36);
  try { await F.setDoc(F.doc(db, "enti", id), d); closeDlg($("#dEnte")); }
  catch (err) { $("#enteMsg").textContent = errMsg(err); $("#enteMsg").className = "msg err"; }
};
$("#enteDel").onclick = () => { const x = entiEdit; if (!x) return; closeDlg($("#dEnte")); confirmBox("Eliminare l'ente?", "«" + (x.name || "") + "» verrà tolto dalla rubrica per tutti.", () => F.deleteDoc(F.doc(db, "enti", x.id))); };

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
    b.append(document.createTextNode(String(m.text || "")));
    const tm = el("div", "tm", (m.pending ? "in invio · " : "") + timeFmt.format(new Date(ts)));
    if (mine || canEdit) { const d = el("button", "del", "elimina"); d.onclick = () => F.deleteDoc(F.doc(db, "chat", m.id)).catch(() => chatNote("Non è stato possibile eliminare il messaggio.")); tm.append(d); }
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
