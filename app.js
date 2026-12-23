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
let me = null, canEdit = false, docs = [], info = {}, cat = "", editing = null, chatMsgs = [], callUrl = "", members = [], fieldOp = false, enti = [], entiCat = "", entiEdit = null, unsubs = [], presenceTimer = null, presence = [];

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
  me = { id: u.uid, email, name: mem.name || email.split("@")[0], role: owner ? "admin" : (mem.role || "socio"), field: !!mem.field };
  canEdit = me.role === "admin"; fieldOp = canEdit || me.field;
  $("#gate").hidden = true; $("#app").hidden = false;
  $("#role").textContent = canEdit ? "Amministratore" : "Socio"; $("#role").classList.toggle("ed", canEdit);
  $("#addBtn").hidden = $("#impBtn").hidden = $("#addVid").hidden = $("#editInfo").hidden = $("#tabSoci").hidden = $("#addEnte").hidden = !canEdit;
  $("#fileLab").hidden = !STORAGE_ENABLED;
  document.querySelectorAll(".fo").forEach(b => b.hidden = !fieldOp);
  listen();
}

/* ---------- ascolto dati in tempo reale ---------- */
function listen() {
  const timer = setTimeout(() => note("L'archivio non risponde ancora: controlla la connessione. I dati compariranno appena disponibili."), 10000);
  unsubs.push(F.onSnapshot(F.collection(db, "docs"), { includeMetadataChanges: true }, s => {
    docs = s.docs.map(x => Object.assign({ id: x.id }, x.data()));
    if (!s.metadata.fromCache) { clearTimeout(timer); note(""); }
    renderChips(); renderList(); renderMedia(); renderPostCost(); renderNewDocs();
  }, e => { clearTimeout(timer); note("Impossibile leggere l'archivio (" + errMsg(e) + ")."); }));
  unsubs.push(F.onSnapshot(F.doc(db, "info", "assoc"), s => { info = s.exists() ? s.data() : {}; renderInfo(); renderPostCost(); }, () => {}));
  unsubs.push(F.onSnapshot(F.doc(db, "info", "call"), s => { callUrl = s.exists() ? String(s.data().url || "") : ""; }, () => {}));
  unsubs.push(F.onSnapshot(F.query(F.collection(db, "chat"), F.orderBy("ts", "desc"), F.limit(300)), { includeMetadataChanges: true }, s => {
    chatMsgs = s.docs.map(x => Object.assign({ id: x.id, pending: x.metadata.hasPendingWrites }, x.data())).reverse(); renderChat();
    if (!s.metadata.fromCache) notifyNew(); updateUnread();
  }, () => { $("#msgs").textContent = ""; $("#msgs").append(el("div", "day", "Chat non disponibile in questo momento.")); }));
  unsubs.push(F.onSnapshot(F.collection(db, "presence"), s => { presence = s.docs.map(x => Object.assign({ id: x.id }, x.data())); renderOnline(); }, () => {}));
  listenCampo();
  listenLav();
  unsubs.push(F.onSnapshot(F.collection(db, "enti"), s => { enti = s.docs.map(x => Object.assign({ id: x.id }, x.data())); renderEnti(); },
    e => { enti = []; renderEnti(errMsg(e)); }));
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
  if (b.dataset.tab === "campo" && sub === "pts") drawMap();
  updateUnread();
}));
const tabOn = t => document.querySelector('nav.tabs button[data-tab="' + t + '"]').getAttribute("aria-selected") === "true";
const openTab = t => { const b = document.querySelector('nav.tabs button[data-tab="' + t + '"]'); if (b && !tabOn(t)) b.click(); };
if (location.hash === "#chat") openTab("chat");
if (location.hash === "#lavori") setTimeout(() => openLavori("prog"), 0);
if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", e => { if (e.data && e.data.open === "chat") openTab("chat"); if (e.data && e.data.open === "lavori") openLavori("prog"); });

/* ---------- dialoghi ---------- */
const openDlg = id => $(id).classList.add("on");
function closeDlg(bg) { bg.classList.remove("on"); if (bg.id === "dVid") { const v = $("#vidEl"); v.pause(); v.removeAttribute("src"); v.load(); } }
document.querySelectorAll(".dlg-bg").forEach(bg => bg.addEventListener("click", e => { if (e.target === bg || e.target.hasAttribute("data-close")) closeDlg(bg); }));
document.addEventListener("keydown", e => { if (e.key === "Escape") document.querySelectorAll(".dlg-bg.on").forEach(closeDlg); });
let confirmFn = null;
function confirmBox(title, txt, fn, okLabel) { $("#confOk").textContent = okLabel || "Elimina"; $("#confOk").classList.toggle("danger", !okLabel); $("#confOk").classList.toggle("pri", !!okLabel); $("#confT").textContent = title; $("#confTxt").textContent = txt; $("#confMsg").textContent = ""; confirmFn = fn; openDlg("#dConf"); }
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
function openDoc(d, preset) {
  editing = d || null; const f = $("#docForm"); f.reset();
  $("#dDocT").textContent = d ? "Modifica documento" : preset === "media" ? "Nuovo video" : "Nuovo documento"; $("#docMsg").textContent = ""; $("#docMsg").className = "msg";
  if (d) ["title", "code", "version", "cat", "status", "date", "drive", "note"].forEach(k => { if (f.elements[k]) f.elements[k].value = d[k] || ""; });
  else { f.elements.cat.value = preset || cat || "fond"; f.elements.status.value = preset === "media" ? "definitivo" : "bozza"; f.elements.date.value = today(); }
  $("#fileNow").textContent = d && d.fileUrl ? "File caricato: " + (d.fileName || typeLabel(d)) + (STORAGE_ENABLED ? " — scegline uno nuovo solo per sostituirlo." : "") : "";
  openDlg("#dDoc");
}
$("#addBtn").onclick = () => openDoc(null);
$("#addVid").onclick = () => openDoc(null, "media");
$("#docForm").addEventListener("submit", async e => {
  e.preventDefault(); const f = e.target, msg = $("#docMsg"), btn = $("#docSave");
  const drive = f.elements.drive.value.trim();
  if (drive && !/^https:\/\//i.test(drive)) { msg.textContent = "Il link deve iniziare con https://"; msg.className = "msg err"; return; }
  const file = STORAGE_ENABLED ? f.elements.file.files[0] : null;
  if (file && file.size > MAX_FILE) { msg.textContent = "Il file supera i 2 GB: caricalo su Drive e incolla il link."; msg.className = "msg err"; return; }
  btn.disabled = true; msg.className = "msg";
  const data = { title: f.elements.title.value.trim(), code: f.elements.code.value.trim(), version: f.elements.version.value.trim(), cat: f.elements.cat.value, status: f.elements.status.value, date: f.elements.date.value, drive, note: f.elements.note.value.trim(), updated: new Date().toISOString(), by: me.email };
  if (editing) ["fileUrl", "filePath", "ctype", "fileName", "order"].forEach(k => { if (editing[k] != null) data[k] = editing[k]; });
  try {
    const ref = editing ? F.doc(db, "docs", editing.id) : F.doc(F.collection(db, "docs"));
    if (file) {
      const st = await getStorage(); msg.textContent = "Caricamento del file… 0%";
      const path = "archivio/" + ref.id + "/" + Date.now() + "-" + file.name.replace(/[^\w.\-]+/g, "_");
      const task = storageMod.uploadBytesResumable(storageMod.ref(st, path), file, { contentType: file.type || "application/octet-stream" });
      await new Promise((ok, ko) => task.on("state_changed", s => { msg.textContent = "Caricamento del file… " + Math.floor(s.bytesTransferred / s.totalBytes * 100) + "% di " + fmtSize(s.totalBytes) + " · tieni l'app aperta"; }, ko, ok));
      data.fileUrl = await storageMod.getDownloadURL(task.snapshot.ref); data.filePath = path; data.ctype = file.type || "application/octet-stream"; data.fileName = file.name; data.size = file.size;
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
  // reel ufficiale da 90" con la colonna sonora: è dentro l'app, quindi c'è sempre
  const REEL = new URL("reel-9x16.mp4", location.href).href;
  const isReel = d => d.code === "DED-COM-01" || /^reel/i.test(d.title || "");
  if (!items.some(isReel)) items.unshift({ cat: "media", code: "DED-COM-01", title: "Reel di presentazione 9:16 · 90\"", version: "v11 con musica", note: "Video ufficiale di presentazione di Dedalo, con la colonna sonora originale." });
  items.forEach(d => {
    const w = el("div", "reel card");
    const local = isReel(d) && !safeHttps(d.fileUrl);
    const fu = local ? REEL : safeHttps(d.fileUrl);
    if (fu && (local || isVideo(d))) { const v = document.createElement("video"); v.controls = true; v.playsInline = true; v.preload = "metadata"; v.src = fu + "#t=0.1"; w.append(v); }
    const t = el("div"); t.append(el("div", "eyebrow", CATMAP[d.cat] || ""), el("h2", null, d.title));
    const m = el("p", null, [d.version, fmtDate(d.date)].filter(Boolean).join(" · ")); m.style.color = "var(--muted)"; t.append(m);
    if (d.note) t.append(el("p", null, d.note));
    const dr = safeHttps(d.drive) || (local ? "" : fu);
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
    const r = el("div", "mem"); const t = el("div"); t.append(el("b", null, m.name || m.id), el("small", null, m.id + " · " + (m.role === "admin" ? "Amministratore" : "Socio") + (m.field ? " · Operatore di campo" : "")));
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
  f.elements.name.value = m ? m.name || "" : ""; f.elements.role.value = m ? m.role || "socio" : "socio"; f.elements.field.checked = !!(m && m.field);
  openDlg("#dMem");
}
$("#addMem").onclick = () => openMem(null);
$("#memForm").onsubmit = async e => {
  e.preventDefault(); const f = e.target, email = lower(f.elements.email.value);
  try { await F.setDoc(F.doc(db, "members", email), { email, name: f.elements.name.value.trim(), role: f.elements.role.value, field: f.elements.field.checked, added: new Date().toISOString(), by: me.email }); closeDlg($("#dMem")); }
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

/* ---------- campo: spedizioni, allarme, punti GPS, foto ---------- */
const PROJECTS = [["sotterranea", "Trapani Sotterranea"], ["thalassa", "Thalassa (relitti)"], ["icaro", "Icaro (drone)"], ["iapige", "Iapige (opere)"],
  ["militari", "Strutture militari"], ["torri", "Torri e tonnare"], ["altro", "Altro"]];
const PT_TYPES = { ingresso: ["Ingresso", "#E07A6A"], riferimento: ["Riferimento", "#6FA8DC"], struttura: ["Reperto / struttura", "#C9963A"], accesso: ["Accesso mare / decollo", "#5FB48B"], stimato: ["Stimato", "#A8B3BC"] };
const PT_STATUS = { da_validare: "Da validare", validato: "Validato", scartato: "Scartato" };
const EXP_STATUS = [["pianificata", "Pianificata"], ["approvata", "Approvata"], ["in_corso", "In corso"], ["rientrata", "Rientrata"], ["chiusa", "Relazione chiusa"]];
const KIND_L = { ipogeo: "Ipogeo / cavità", edificio: "Edificio o struttura militare", immersione: "Immersione / apnea", drone: "Volo drone", altro: "Sopralluogo" };
const COMMON = ["Persona di riferimento a terra avvisata, con orario di rientro", "Allarme Dedalo attivato all'ingresso nel sito", "Telefoni carichi e power bank", "Kit di primo soccorso e telo termico"];
const CHECK = {
  ipogeo: [...COMMON, "Previsioni meteo controllate (pioggia: rischio di allagamento)", "Mai da soli: almeno 2 persone dentro e 1 all'esterno", "Controllo dell'aria (rilevatore O2/CO/H2S) prima e durante", "Casco con luce frontale e 2 luci di riserva a testa", "Corde, ancoraggi e imbraghi controllati", "Autorizzazione del proprietario o dell'ente"],
  edificio: [...COMMON, "Valutazione a vista di solai, scale e coperture", "Rischio amianto: mascherina FFP3, nessun materiale rimosso", "Ordigni o residuati bellici: non toccare, allontanarsi, chiamare il 112", "Casco, guanti e scarpe antinfortunistiche", "Autorizzazione del proprietario o dell'ente"],
  immersione: [...COMMON, "Coppia definita, nessuno si immerge da solo", "Boa segna-sub", "Bollettino meteo-mare controllato", "Brevetti e certificati medici in corso di validità", "Assistenza in superficie (barca o da terra)", "Piano d'immersione condiviso (profondità, tempi)", "Ordinanze della Capitaneria verificate", "Ossigeno per il primo soccorso"],
  drone: [...COMMON, "Zona verificata su D-Flight (restrizioni, NOTAM)", "Attestato pilota e registrazione operatore validi", "Assicurazione RC del drone", "Meteo e vento entro i limiti del mezzo", "Batterie cariche e controllate", "Osservatore presente", "Area di decollo sicura e delimitata"],
  altro: [...COMMON, "Autorizzazione del proprietario o dell'ente", "Dispositivi di protezione adatti al luogo"]
};
const EQUIP = {
  ipogeo: ["Casco con luce frontale", "Luci di riserva e batterie", "Imbrago, corde, moschettoni", "Rilevatore gas", "Guanti e mascherina FFP3", "GPS / telefono con app Dedalo", "Distanziometro e bussola", "Fotocamera", "Radio"],
  edificio: ["Casco", "Guanti e scarpe antinfortunistiche", "Mascherina FFP3", "Torcia", "GPS / telefono con app Dedalo", "Distanziometro e metro", "Fotocamera"],
  immersione: ["Attrezzatura da immersione/apnea controllata", "Boa segna-sub", "Computer subacqueo", "Fotocamera subacquea", "Ossigeno", "Muta adeguata", "Bandiera alfa"],
  drone: ["Drone e radiocomando", "Batterie cariche", "Eliche di ricambio", "Tablet/telefono con app di volo", "Attestato e documenti", "Gilet ad alta visibilità", "Delimitazione area di decollo"],
  altro: ["GPS / telefono con app Dedalo", "Fotocamera", "Torcia", "Acqua"]
};
let exps = [], pts = [], phs = [], pushKey = "", sub = "exp", fPrj = "", fPst = "", viewExp = null, ptEdit = null, armExp = null, armPos = null, map = null, mapLayer = null, alarmTimer = null, warned = {}, sounding = null, myAck = {}, trying = {};
const prjName = k => (PROJECTS.find(p => p[0] === k) || [k, k || "—"])[1];
const n6 = x => Number(x).toFixed(6);
const osm = (lat, lng) => "https://www.openstreetmap.org/?mlat=" + lat + "&mlon=" + lng + "#map=18/" + lat + "/" + lng;
const gmaps = (lat, lng) => "https://maps.google.com/?q=" + lat + "," + lng;
const dt = ms => new Date(ms).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const mmss = ms => { const t = Math.max(0, Math.round(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s).padStart(2, "0"); };
function utm(lat, lng) { // WGS84 → UTM
  const a = 6378137, f = 1 / 298.257223563, k0 = 0.9996, e2 = f * (2 - f), ep2 = e2 / (1 - e2);
  const zone = Math.floor((lng + 180) / 6) + 1, l0 = ((zone - 1) * 6 - 180 + 3) * Math.PI / 180, p = lat * Math.PI / 180, l = lng * Math.PI / 180;
  const N = a / Math.sqrt(1 - e2 * Math.sin(p) ** 2), T = Math.tan(p) ** 2, C = ep2 * Math.cos(p) ** 2, A = Math.cos(p) * (l - l0);
  const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * p) - (35 * e2 ** 3 / 3072) * Math.sin(6 * p));
  const E = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T ** 2 + 72 * C - 58 * ep2) * A ** 5 / 120) + 500000;
  let Nn = k0 * (M + N * Math.tan(p) * (A ** 2 / 2 + (5 - T + 9 * C + 4 * C ** 2) * A ** 4 / 24 + (61 - 58 * T + T ** 2 + 600 * C - 330 * ep2) * A ** 6 / 720)); if (lat < 0) Nn += 10000000;
  return zone + (lat >= 0 ? "N" : "S") + " " + Math.round(E) + " E · " + Math.round(Nn) + " N";
}
function getPos() {
  return new Promise((ok, ko) => {
    if (!navigator.geolocation) return ko(new Error("Questo dispositivo non fornisce la posizione."));
    navigator.geolocation.getCurrentPosition(p => ok({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), acc: Math.round(p.coords.accuracy), alt: p.coords.altitude == null ? null : Math.round(p.coords.altitude), ts: Date.now() }),
      e => ko(new Error(e.code === 1 ? "Permesso di posizione negato: abilitalo nelle impostazioni del telefono (Safari › Posizione)." : "Posizione non disponibile: riprova all'aperto.")),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  });
}
const accTxt = p => "±" + p.acc + " m" + (p.acc > 15 ? " — precisione bassa, se puoi riprova all'aperto" : "");
document.querySelectorAll(".prjSel").forEach(s => PROJECTS.forEach(([k, l]) => { const o = el("option", null, l); o.value = k; s.append(o); }));
PROJECTS.forEach(([k, l]) => { const o = el("option", null, l); o.value = k; $("#fPrj").append(o); });
document.querySelectorAll("#p-campo .seg button").forEach(b => b.onclick = () => {
  sub = b.dataset.sub; document.querySelectorAll("#p-campo .seg button").forEach(x => x.setAttribute("aria-selected", x === b));
  document.querySelectorAll("#p-campo .sub").forEach(x => x.classList.toggle("on", x.id === "s-" + sub));
  if (sub === "pts") drawMap();
  if (sub === "r3d") renderR3d();
});
$("#fPrj").onchange = e => { fPrj = e.target.value; renderPts(); };
$("#fPst").onchange = e => { fPst = e.target.value; renderPts(); };

function listenCampo() {
  const sn = (c, fn) => unsubs.push(F.onSnapshot(F.collection(db, c), s => fn(s.docs.map(x => Object.assign({ id: x.id }, x.data()))), e => console.warn(c, e.code)));
  sn("expeditions", a => { exps = a; renderExps(); fillSel(); checkAlarms(); if (viewExp) { const x = exps.find(e => e.id === viewExp); if (x && $("#dExpV").classList.contains("on")) renderExpView(x); } });
  sn("points", a => { pts = a; renderPts(); fillSel(); });
  sn("photos", a => { phs = a; renderPhs(); });
  unsubs.push(F.onSnapshot(F.doc(db, "info", "push"), s => { pushKey = s.exists() ? String(s.data().publicKey || "") : ""; renderPush(); }, () => {}));
  clearInterval(alarmTimer); alarmTimer = setInterval(checkAlarms, 1000);
  renderPush();
}
function fillSel() {
  document.querySelectorAll(".expSel").forEach(s => { const v = s.value; s.textContent = ""; s.append(el("option", null, "—")); s.options[0].value = "";
    exps.slice().sort((a, b) => (b.date || "").localeCompare(a.date || "")).forEach(x => { const o = el("option", null, (x.date ? fmtDate(x.date) + " · " : "") + x.title); o.value = x.id; s.append(o); }); s.value = v; });
  document.querySelectorAll(".ptSel").forEach(s => { const v = s.value; s.textContent = ""; s.append(el("option", null, "—")); s.options[0].value = "";
    pts.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), "it")).forEach(x => { const o = el("option", null, x.name); o.value = x.id; s.append(o); }); s.value = v; });
}

/* --- notifiche push --- */
function urlB64(b) { const p = "=".repeat((4 - b.length % 4) % 4), r = atob((b + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from([...r].map(c => c.charCodeAt(0))); }
async function renderPush() {
  const box = $("#pushBox"); if (!box) return; box.textContent = "";
  const ok = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const n = el("div", "note-box"); n.style.marginBottom = "14px";
  if (!ok) { n.append(document.createTextNode(/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone ? "Per ricevere gli allarmi su iPhone installa l'app: Safari › Condividi › Aggiungi alla schermata Home, poi aprila dall'icona e torna qui." : "Questo browser non riceve notifiche: gli allarmi compariranno solo con l'app aperta.")); box.append(n); return; }
  let subd = false; try { const r = await navigator.serviceWorker.ready; subd = !!(await r.pushManager.getSubscription()) && Notification.permission === "granted"; } catch (_) {}
  if (subd) { n.append(document.createTextNode("🔔 Notifiche di allarme attive su questo telefono. ")); const t = el("button", "btn sm", "Prova"); t.onclick = () => navigator.serviceWorker.ready.then(r => r.showNotification("Dedalo · prova", { body: "Le notifiche di allarme funzionano.", icon: "sigillo-192.png", vibrate: [300, 100, 300] })); n.append(t); box.append(n); return; }
  if (Notification.permission === "denied") { n.append(document.createTextNode("Notifiche bloccate: abilitale nelle impostazioni del telefono (Notifiche › Dedalo) per ricevere gli allarmi.")); box.append(n); return; }
  if (!pushKey) { n.append(document.createTextNode("Notifiche di allarme: il servizio si attiva al primo avvio del controllo automatico (GitHub). Poi qui comparirà il pulsante «Attiva».")); box.append(n); return; }
  n.append(document.createTextNode("Attiva le notifiche: se un socio in spedizione non disattiva l'allarme, il telefono ti avvisa anche con l'app chiusa. "));
  const b = el("button", "btn sm pri", "🔔 Attiva notifiche"); b.onclick = () => subscribePush(b); n.append(b); box.append(n);
}
async function subscribePush(b) {
  b.disabled = true;
  try {
    if (await Notification.requestPermission() !== "granted") throw new Error("permesso non concesso");
    const r = await navigator.serviceWorker.ready;
    let s = await r.pushManager.getSubscription();
    if (!s) s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(pushKey) });
    await F.setDoc(F.doc(db, "push_subs", me.id), { sub: JSON.parse(JSON.stringify(s)), email: me.email, name: me.name, ua: navigator.userAgent.slice(0, 160), ts: Date.now() });
    renderPush();
  } catch (e) { b.disabled = false; b.textContent = "Non riuscito: " + (e.message || errMsg(e)); }
}

/* --- spedizioni --- */
function alarmBadge(a) {
  if (!a || !a.state || a.state === "off" || a.state === "cleared") return null;
  if (a.state === "triggered") return el("span", "badge trig", "Allarme scattato");
  return el("span", "badge armed", "Allarme attivo · " + mmss(a.deadline - Date.now()));
}
function renderExps() {
  const box = $("#expList"); box.textContent = "";
  if (!exps.length) { box.append(el("div", "empty", fieldOp ? "Nessuna spedizione. Creane una con «+ Nuova spedizione»." : "Nessuna spedizione registrata.")); return; }
  const list = el("div", "docs");
  exps.slice().sort((a, b) => ((b.alarm || {}).state === "triggered") - ((a.alarm || {}).state === "triggered") || (b.date || "").localeCompare(a.date || "")).forEach(x => {
    const r = el("div", "doc xp"); r.onclick = () => openExpView(x.id);
    r.append(el("div", "ic", (KIND_L[x.kind] || "").slice(0, 3).toUpperCase()));
    const mid = el("div"); mid.append(el("div", "t", x.title));
    const m = el("div", "m"); if (x.date) m.append(el("span", null, fmtDate(x.date) + (x.time ? " · " + x.time : "")));
    m.append(el("span", "pill", (EXP_STATUS.find(s => s[0] === x.status) || ["", x.status])[1]), el("span", null, prjName(x.project)));
    const ab = alarmBadge(x.alarm); if (ab) { ab.dataset.alarm = x.id; m.append(ab); }
    mid.append(m); if (x.leader) mid.append(el("div", "note", "Capospedizione: " + x.leader)); r.append(mid); list.append(r);
  });
  box.append(list);
}
$("#addExp").onclick = () => openExp(null);
function openExp(x) {
  const f = $("#expForm"); f.reset(); f.dataset.id = x ? x.id : ""; $("#expMsg").textContent = "";
  $("#dExpT").textContent = x ? "Modifica spedizione" : "Nuova spedizione"; $("#expHint").hidden = !!x;
  ["title", "project", "kind", "date", "time", "objective", "meet", "leader", "back", "people", "ground", "groundTel", "auth", "drive", "note"].forEach(k => { if (x) f.elements[k].value = x[k] || ""; });
  if (!x) { f.elements.date.value = today(); f.elements.leader.value = me.name; f.elements.project.value = "militari"; }
  f.elements.kind.disabled = !!x;
  openDlg("#dExp");
}
$("#expForm").onsubmit = async e => {
  e.preventDefault(); const f = e.target, d = {};
  ["title", "project", "kind", "date", "time", "objective", "meet", "leader", "back", "people", "ground", "groundTel", "auth", "drive", "note"].forEach(k => d[k] = f.elements[k].value.trim());
  if (d.drive && !safeHttps(d.drive)) { $("#expMsg").textContent = "Il link Drive deve iniziare con https://"; $("#expMsg").className = "msg err"; return; }
  d.updated = Date.now();
  try {
    if (f.dataset.id) { delete d.kind; await F.updateDoc(F.doc(db, "expeditions", f.dataset.id), d); }
    else {
      Object.assign(d, { status: "pianificata", by: me.id, byName: me.name, created: Date.now(), alarm: { state: "off" }, report: "",
        checklist: (CHECK[d.kind] || CHECK.altro).map(t => ({ t, done: false })), equip: (EQUIP[d.kind] || EQUIP.altro).map(t => ({ t, who: "", done: false })) });
      await F.addDoc(F.collection(db, "expeditions"), d);
    }
    closeDlg($("#dExp"));
  } catch (err) { $("#expMsg").textContent = errMsg(err); $("#expMsg").className = "msg err"; }
};
const upd = (id, d) => F.updateDoc(F.doc(db, "expeditions", id), d).catch(e => alert("Modifica non salvata: " + errMsg(e)));
function openExpView(id) { viewExp = id; const x = exps.find(e => e.id === id); if (!x) return; renderExpView(x); openDlg("#dExpV"); }
function kv(k, v, href) { if (!v) return null; const r = el("div", "ln"); r.style.cssText = "display:flex;gap:8px;font-size:14px;padding:2px 0;overflow-wrap:anywhere"; r.append(el("span", null, k)); r.firstChild.style.cssText = "flex:none;min-width:120px;color:var(--faint);font-size:12.5px";
  if (href) { const a = el("a", null, v); a.href = href; if (/^https/.test(href)) { a.target = "_blank"; a.rel = "noopener"; } r.append(a); } else r.append(el("span", null, v)); return r; }
function renderExpView(x) {
  const box = $("#xv"), st = box.scrollTop; box.textContent = "";
  const h = el("h2", null, x.title); h.id = "xvT"; box.append(h);
  const m = el("div", "m"); m.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;align-items:center;color:var(--muted);font-size:13px";
  m.append(el("span", "pill", (EXP_STATUS.find(s => s[0] === x.status) || ["", x.status])[1]), el("span", null, KIND_L[x.kind] || ""), el("span", null, prjName(x.project)));
  box.append(m);
  // allarme
  const a = x.alarm || {}, active = a.state === "armed" || a.state === "triggered";
  const ab = el("div", "armbox sec" + (a.state === "armed" ? " on" : a.state === "triggered" ? " trig" : "")); ab.style.borderTop = "";
  ab.append(el("h3", null, "Ingresso nel sito e allarme"));
  if (active) {
    ab.append(el("div", null, (a.state === "triggered" ? "⚠️ ALLARME SCATTATO alle " + dt(a.triggeredAt || a.deadline) : "Allarme attivo · scatta alle " + dt(a.deadline)) + " · attivato da " + (a.armedName || "")));
    if (a.state === "armed") { const c = el("div", "cd", mmss(a.deadline - Date.now())); c.dataset.cd = x.id; ab.append(c); }
    const p = a.lastPos || (x.entry || {});
    if (p.lat) { const l = el("p", null); l.style.margin = "6px 0"; l.append(document.createTextNode("Ultima posizione (" + dt(p.ts) + ", ±" + p.acc + " m): ")); const g = el("a", null, n6(p.lat) + ", " + n6(p.lng)); g.href = gmaps(p.lat, p.lng); g.target = "_blank"; l.append(g); ab.append(l); }
    if (a.acks && Object.keys(a.acks).length) ab.append(el("div", "msg", "Presa in carico da: " + Object.values(a.acks).join(", ")));
    const act = el("div", "emerg"); act.style.marginTop = "8px";
    if (fieldOp || a.armedBy === me.id) {
      const off = el("button", "btn pri", "✅ Siamo fuori — disattiva"); off.onclick = () => disarm(x); act.append(off);
      if (a.state === "armed") [15, 30, 60].forEach(mn => { const b = el("button", "btn sm", "+" + mn + " min"); b.onclick = () => upd(x.id, { "alarm.deadline": a.deadline + mn * 60000, "alarm.warned": false }); act.append(b); });
      const up = el("button", "btn sm", "📍 Aggiorna posizione"); up.onclick = async () => { up.disabled = true; try { const p2 = await getPos(); await upd(x.id, { "alarm.lastPos": p2 }); up.textContent = "Posizione aggiornata ✓"; } catch (e) { up.textContent = e.message; } }; act.append(up);
    }
    if (a.state === "triggered" && !(a.acks || {})[me.id]) { const k = el("button", "btn", "Ho visto, mi attivo"); k.onclick = () => ackAlarm(x); act.append(k); }
    ab.append(act);
  } else {
    if (a.state === "cleared") ab.append(el("div", "msg", "Ultimo allarme disattivato da " + (a.clearedName || "") + " alle " + dt(a.clearedAt) + (a.wasTriggered ? " (dopo che era scattato)" : "")));
    if (x.entry && x.entry.lat) ab.append(kv("Ingresso registrato", n6(x.entry.lat) + ", " + n6(x.entry.lng) + " · " + dt(x.entry.ts), gmaps(x.entry.lat, x.entry.lng)));
    if (fieldOp) { const b = el("button", "btn pri", "📍 Ingresso nel sito · attiva allarme"); b.style.marginTop = "8px"; b.onclick = () => openArm(x); ab.append(b); }
    else ab.append(el("div", "msg", "L'allarme lo attiva un operatore di campo all'ingresso."));
  }
  box.append(ab);
  // emergenza
  const em = el("div", "sec"); em.append(el("h3", null, "Numeri di emergenza"));
  const ee = el("div", "emerg");
  [["112 · Emergenza", "tel:112"], ["1530 · Guardia Costiera", "tel:1530"]].forEach(([t, u]) => { const q = el("a", "btn sm", t); q.href = u; ee.append(q); });
  if (x.groundTel) { const q = el("a", "btn sm", "Riferimento a terra: " + (x.ground || x.groundTel)); q.href = "tel:" + x.groundTel.replace(/[^\d+]/g, ""); ee.append(q); }
  em.append(ee, el("div", "msg", "Soccorso speleologico e alpino (CNSAS): si attiva tramite il 112.")); box.append(em);
  // dati
  const da = el("div", "sec"); da.append(el("h3", null, "Dati"));
  [["Data", (x.date ? fmtDate(x.date) : "") + (x.time ? " · ritrovo " + x.time : "")], ["Rientro previsto", x.back], ["Obiettivo", x.objective], ["Ritrovo", x.meet], ["Capospedizione", x.leader], ["Riferimento a terra", [x.ground, x.groundTel].filter(Boolean).join(" · ")]].forEach(([k, v]) => { const r = kv(k, v); if (r) da.append(r); });
  if (x.people) { da.append(el("div", "msg", "Partecipanti")); da.append(el("div", "note", x.people)); da.lastChild.style.whiteSpace = "pre-wrap"; }
  if (x.auth) { da.append(el("div", "msg", "Autorizzazioni")); da.append(el("div", "note", x.auth)); da.lastChild.style.whiteSpace = "pre-wrap"; }
  const dr = safeHttps(x.drive); if (dr) da.append(kv("Cartella Drive", "Apri", dr));
  if (x.note) { da.append(el("div", "note", x.note)); da.lastChild.style.whiteSpace = "pre-wrap"; }
  box.append(da);
  // liste
  const list = (key, title, withWho) => {
    const sec = el("div", "sec"), arr = (x[key] || []).slice(), done = arr.filter(i => i.done).length;
    sec.append(el("h3", null, title + " · " + done + "/" + arr.length));
    arr.forEach((it, i) => {
      const r = el("label", "ck" + (it.done ? " done" : "")); const c = el("input"); c.type = "checkbox"; c.checked = !!it.done; c.disabled = !fieldOp;
      c.onchange = () => { arr[i] = Object.assign({}, it, { done: c.checked, by: me.name }); upd(x.id, { [key]: arr }); };
      r.append(c, el("span", null, it.t));
      if (withWho) { const w = el("span", "who", it.who || (fieldOp ? "chi lo porta?" : "")); if (fieldOp) { w.style.cursor = "pointer"; w.onclick = ev => { ev.preventDefault(); const v = prompt("Chi porta «" + it.t + "»?", it.who || ""); if (v != null) { arr[i] = Object.assign({}, it, { who: v.trim() }); upd(x.id, { [key]: arr }); } }; } r.append(w); }
      if (fieldOp) { const d = el("button", "btn sm", "✕"); d.style.cssText = "min-height:28px;padding:2px 8px;margin-left:" + (withWho ? "6px" : "auto"); d.onclick = ev => { ev.preventDefault(); arr.splice(i, 1); upd(x.id, { [key]: arr }); }; r.append(d); }
      sec.append(r);
    });
    if (fieldOp) { const ad = el("div", "addline"), inp = el("input"); inp.placeholder = "Aggiungi voce"; const b = el("button", "btn sm", "Aggiungi");
      b.onclick = () => { const t = inp.value.trim(); if (!t) return; arr.push(withWho ? { t, who: "", done: false } : { t, done: false }); upd(x.id, { [key]: arr }); }; ad.append(inp, b); sec.append(ad); }
    box.append(sec);
  };
  list("checklist", "Protocollo di sicurezza", false);
  list("equip", "Attrezzatura", true);
  // punti e foto collegati
  const lp = pts.filter(p => p.exp === x.id), lf = phs.filter(p => p.exp === x.id);
  const pf = el("div", "sec"); pf.append(el("h3", null, "Punti GPS e foto della spedizione"));
  if (!lp.length && !lf.length) pf.append(el("div", "msg", "Ancora nessun punto o foto collegati."));
  lp.forEach(p => pf.append(kv(PT_TYPES[p.type] ? PT_TYPES[p.type][0] : "Punto", p.name + " · " + n6(p.lat) + ", " + n6(p.lng), gmaps(p.lat, p.lng))));
  if (lf.length) { const g = el("div", "phgrid"); lf.forEach(p => g.append(phThumb(p))); pf.append(g); }
  if (fieldOp) { const r = el("div", "emerg"); r.style.marginTop = "8px"; const b1 = el("button", "btn sm", "📍 Registra punto"); b1.onclick = () => { closeDlg($("#dExpV")); openPt(null, x.id); }; const b2 = el("button", "btn sm", "📷 Aggiungi foto"); b2.onclick = () => { closeDlg($("#dExpV")); openPho(x.id); }; r.append(b1, b2); pf.append(r); }
  box.append(pf);
  // relazione
  const rl = el("div", "sec"); rl.append(el("h3", null, "Relazione di rientro"));
  if (fieldOp) { const t = el("textarea"); t.value = x.report || ""; t.maxLength = 4000; t.placeholder = "Esito, incidenti o quasi-incidenti, materiale da riparare…"; t.style.cssText = "width:100%;min-height:90px;padding:10px;border-radius:8px;border:1px solid var(--line-strong);background:var(--card)";
    const b = el("button", "btn sm", "Salva relazione"); b.style.marginTop = "6px"; b.onclick = () => upd(x.id, { report: t.value.trim() }).then(() => b.textContent = "Salvata ✓"); rl.append(t, b); }
  else rl.append(el("div", "note", x.report || "—"));
  box.append(rl);
  // stato e gestione
  if (fieldOp) {
    const sg = el("div", "sec"); sg.append(el("h3", null, "Stato della spedizione"));
    const r = el("div", "emerg");
    EXP_STATUS.forEach(([k, l]) => { if (k === "approvata" && !canEdit) return; const b = el("button", "btn sm" + (x.status === k ? " pri" : ""), l); b.onclick = () => upd(x.id, { status: k }); r.append(b); });
    sg.append(r);
    const r2 = el("div", "emerg"); r2.style.marginTop = "10px";
    const e = el("button", "btn sm", "Modifica dati"); e.onclick = () => { closeDlg($("#dExpV")); openExp(x); }; r2.append(e);
    if (canEdit) { const d = el("button", "btn sm danger", "Elimina spedizione"); d.onclick = () => { closeDlg($("#dExpV")); confirmBox("Eliminare la spedizione?", "«" + x.title + "» verrà cancellata per tutti. Punti e foto restano.", () => F.deleteDoc(F.doc(db, "expeditions", x.id))); }; r2.append(d); }
    sg.append(r2); box.append(sg);
  }
  box.scrollTop = st;
}

/* --- ingresso e allarme --- */
function openArm(x) {
  armExp = x; armPos = null; $("#armMsg").textContent = ""; $("#armGo").disabled = true; $("#armPos").textContent = "Rilevo la posizione…";
  const ch = $("#armChips"); ch.textContent = "";
  [30, 60, 90, 120, 180, 240].forEach(m => { const b = el("button", "chip", m < 60 ? m + " min" : (m / 60) + " h"); b.onclick = () => { $("#armMin").value = m; ch.querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", c === b)); }; ch.append(b); });
  $("#armMin").value = "";
  openDlg("#dArm");
  getPos().then(p => { armPos = p; $("#armPos").textContent = "Posizione: " + n6(p.lat) + ", " + n6(p.lng) + " (" + accTxt(p) + ")"; $("#armGo").disabled = false; })
    .catch(e => { $("#armPos").textContent = e.message + " Puoi attivare l'allarme anche senza posizione."; $("#armGo").disabled = false; });
}
$("#armGo").onclick = async () => {
  const min = parseInt($("#armMin").value, 10);
  if (!(min >= 5 && min <= 1440)) { $("#armMsg").textContent = "Scegli la durata (da 5 minuti a 24 ore)."; $("#armMsg").className = "msg err"; return; }
  const x = armExp, now = Date.now(); $("#armGo").disabled = true;
  try {
    await F.updateDoc(F.doc(db, "expeditions", x.id), {
      status: "in_corso", entry: armPos ? Object.assign({ by: me.name }, armPos) : { ts: now, by: me.name },
      alarm: { state: "armed", deadline: now + min * 60000, minutes: min, armedAt: now, armedBy: me.id, armedName: me.name, lastPos: armPos || null, acks: {}, warned: false, pushes: 0 }
    });
    if (armPos && fieldOp) F.addDoc(F.collection(db, "points"), { name: "Ingresso · " + (x.objective || x.title), type: "ingresso", project: x.project || "altro", code: "", lat: armPos.lat, lng: armPos.lng, acc: armPos.acc, alt: armPos.alt, source: "GPS all'ingresso (spedizione)", note: "", riserv: "soci", exp: x.id, status: "da_validare", by: me.id, byName: me.name, ts: now }).catch(() => {});
    F.addDoc(F.collection(db, "chat"), { by: me.id, name: me.name, ts: now, kind: "msg", text: "📍 Ingresso nel sito — «" + x.title + "». Allarme attivo: scatta alle " + dt(now + min * 60000) + " se non lo disattivo." + (armPos ? " Posizione: " + gmaps(armPos.lat, armPos.lng) : "") }).catch(() => {});
    closeDlg($("#dArm"));
  } catch (e) { $("#armMsg").textContent = errMsg(e); $("#armMsg").className = "msg err"; $("#armGo").disabled = false; }
};
async function disarm(x) {
  const a = x.alarm || {}, now = Date.now(); let pos = null; try { pos = await getPos(); } catch (_) {}
  await upd(x.id, { "alarm.state": "cleared", "alarm.clearedAt": now, "alarm.clearedBy": me.id, "alarm.clearedName": me.name, "alarm.wasTriggered": a.state === "triggered", "alarm.exitPos": pos, status: x.status === "in_corso" ? "rientrata" : x.status });
  F.addDoc(F.collection(db, "chat"), { by: me.id, name: me.name, ts: now, kind: "msg", text: (a.state === "triggered" ? "✅ FALSO ALLARME / RIENTRATI — " : "✅ Usciti dal sito — ") + "«" + x.title + "». Allarme disattivato." }).catch(() => {});
  stopSound();
}
function ackAlarm(x) { myAck[x.id] = true; upd(x.id, { ["alarm.acks." + me.id]: me.name }); F.addDoc(F.collection(db, "chat"), { by: me.id, name: me.name, ts: Date.now(), kind: "msg", text: "🆘 Ho visto l'allarme di «" + x.title + "» e mi sto attivando." }).catch(() => {}); stopSound(); $("#aOv").hidden = true; }
function beep() {
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const ctx = sounding && sounding.ctx || new C();
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "square"; o.frequency.value = 880; g.gain.value = .15; o.connect(g); g.connect(ctx.destination); o.start(); o.frequency.setValueAtTime(660, ctx.currentTime + .25); o.stop(ctx.currentTime + .5);
    if (!sounding) sounding = { ctx };
  } catch (_) {}
  if (navigator.vibrate) navigator.vibrate([400, 150, 400]);
}
function stopSound() { if (sounding && sounding.iv) clearInterval(sounding.iv); if (sounding) sounding.iv = null; }
function localNotify(title, body, tag) { if ("Notification" in window && Notification.permission === "granted") navigator.serviceWorker.ready.then(r => r.showNotification(title, { body, tag, renotify: true, requireInteraction: true, icon: "sigillo-192.png", vibrate: [500, 200, 500, 200, 500] })).catch(() => {}); }
async function trigger(x) {
  try {
    const won = await F.runTransaction(db, async t => { const s = await t.get(F.doc(db, "expeditions", x.id)); const a = s.exists() ? s.data().alarm || {} : {};
      if (a.state !== "armed" || a.deadline > Date.now()) return false; t.update(F.doc(db, "expeditions", x.id), { "alarm.state": "triggered", "alarm.triggeredAt": Date.now(), "alarm.triggeredBy": "app:" + me.name }); return true; });
    if (won) { const p = x.alarm.lastPos; F.addDoc(F.collection(db, "chat"), { by: me.id, name: "🚨 ALLARME DEDALO", ts: Date.now(), kind: "msg", text: "🚨 ALLARME: «" + x.title + "» — " + (x.alarm.armedName || "") + " non ha disattivato l'allarme entro le " + dt(x.alarm.deadline) + "." + (p && p.lat ? " Ultima posizione: " + gmaps(p.lat, p.lng) : "") + (x.groundTel ? " Riferimento a terra: " + x.groundTel : "") + " Aprite Campo › Spedizioni." }).catch(() => {}); }
  } catch (_) {}
}
function checkAlarms() {
  if (!me) return;
  const now = Date.now(), act = exps.filter(x => x.alarm && (x.alarm.state === "armed" || x.alarm.state === "triggered"));
  document.querySelectorAll("[data-cd]").forEach(c => { const x = exps.find(e => e.id === c.dataset.cd); if (x && x.alarm) c.textContent = mmss(x.alarm.deadline - now); });
  document.querySelectorAll("[data-alarm]").forEach(c => { const x = exps.find(e => e.id === c.dataset.alarm); if (x && x.alarm && x.alarm.state === "armed") c.textContent = "Allarme attivo · " + mmss(x.alarm.deadline - now); });
  const bar = $("#aBar");
  const setH = () => document.documentElement.style.setProperty("--abh", bar.hidden ? "0px" : bar.offsetHeight + "px");
  if (!act.length) { bar.hidden = true; setH(); $("#aOv").hidden = true; stopSound(); return; }
  act.forEach(x => { if (x.alarm.state === "armed" && now > x.alarm.deadline && !(trying[x.id] > now - 15000)) { trying[x.id] = now; trigger(x); } });
  const trig = act.filter(x => x.alarm.state === "triggered" || now > x.alarm.deadline);
  bar.hidden = false; bar.className = "abar" + (trig.length ? " trig" : "");
  if (trig.length) bar.textContent = "🚨 ALLARME — " + trig.map(x => x.title).join(", ") + " · tocca per i dettagli";
  else { const x = act.slice().sort((a, b) => a.alarm.deadline - b.alarm.deadline)[0]; bar.textContent = "⏱ Spedizione in corso «" + x.title + "» · allarme tra " + mmss(x.alarm.deadline - now); }
  bar.onclick = () => openExpView((trig[0] || act[0]).id);
  setH();
  // preavviso a chi l'ha attivato
  act.forEach(x => { const a = x.alarm, left = a.deadline - now;
    if (a.state === "armed" && a.armedBy === me.id && left < 600000 && left > 0 && !warned[x.id + a.deadline]) { warned[x.id + a.deadline] = 1; beep(); localNotify("Dedalo · allarme tra " + Math.ceil(left / 60000) + " min", "«" + x.title + "»: disattivalo se siete fuori, oppure proroga.", "warn-" + x.id); } });
  // allarme a tutti
  const t0 = trig.find(x => !myAck[x.id] && !((x.alarm.acks || {})[me.id]));
  if (t0) {
    if ($("#aOv").hidden) { renderOverlay(t0); $("#aOv").hidden = false; localNotify("🚨 ALLARME DEDALO", "«" + t0.title + "»: " + (t0.alarm.armedName || "") + " non ha disattivato l'allarme.", "alarm-" + t0.id); }
    if (!sounding || !sounding.iv) { beep(); sounding = sounding || {}; sounding.iv = setInterval(beep, 2000); }
  } else { $("#aOv").hidden = true; stopSound(); }
}
function renderOverlay(x) {
  const a = x.alarm, p = a.lastPos || x.entry || {}, b = $("#aOvBody"); b.textContent = "";
  b.append(el("p", null, "«" + x.title + "»"), el("p", null, (a.armedName || "Un socio") + " non ha disattivato l'allarme entro le " + dt(a.deadline) + "."));
  if (x.objective) b.append(el("p", null, "Sito: " + x.objective));
  if (p.lat) { const l = el("p"); const g = el("a", null, "Ultima posizione: " + n6(p.lat) + ", " + n6(p.lng) + " (" + dt(p.ts) + ")"); g.href = gmaps(p.lat, p.lng); g.target = "_blank"; l.append(g); b.append(l); }
  if (x.people) b.append(el("p", null, "Partecipanti: " + x.people.replace(/\n/g, " · ")));
  const act = $("#aOvAct"); act.textContent = "";
  const ack = el("button", "btn pri", "Ho visto, mi attivo"); ack.onclick = () => ackAlarm(x); act.append(ack);
  if (x.groundTel) { const c = el("a", "btn", "📞 Chiama il riferimento a terra"); c.href = "tel:" + x.groundTel.replace(/[^\d+]/g, ""); act.append(c); }
  const c112 = el("a", "btn", "📞 Chiama il 112"); c112.href = "tel:112"; act.append(c112);
  const d = el("button", "btn", "Apri la spedizione"); d.onclick = () => { $("#aOv").hidden = true; myAck[x.id] = true; stopSound(); openExpView(x.id); }; act.append(d);
}

/* --- punti GPS --- */
$("#addPt").onclick = () => openPt(null, "");
function openPt(p, expId) {
  ptEdit = p || null; const f = $("#ptForm"); f.reset(); $("#ptMsg").textContent = ""; $("#ptGpsMsg").textContent = ""; $("#ptUtm").textContent = "";
  $("#dPtT").textContent = p ? "Modifica punto" : "Nuovo punto GPS"; fillSel();
  if (p) ["lat", "lng", "acc", "alt", "name", "type", "project", "code", "exp", "riserv", "status", "source", "note"].forEach(k => f.elements[k].value = p[k] == null ? "" : p[k]);
  else { f.elements.exp.value = expId || ""; const x = exps.find(e => e.id === expId); if (x) f.elements.project.value = x.project || "altro"; f.elements.status.value = "da_validare"; }
  $("#ptStLab").hidden = !canEdit; $("#ptDel").hidden = !(p && (canEdit || (p.by === me.id && p.status === "da_validare")));
  showUtm(); openDlg("#dPt");
}
function showUtm() { const f = $("#ptForm"), la = parseFloat(String(f.elements.lat.value).replace(",", ".")), lo = parseFloat(String(f.elements.lng.value).replace(",", ".")); $("#ptUtm").textContent = isFinite(la) && isFinite(lo) && Math.abs(la) <= 84 ? "UTM WGS84: " + utm(la, lo) : ""; }
$("#ptForm").elements.lat.oninput = showUtm; $("#ptForm").elements.lng.oninput = showUtm;
$("#ptGps").onclick = async () => {
  const f = $("#ptForm"), m = $("#ptGpsMsg"); m.textContent = "Rilevo…"; m.className = "msg";
  try { const p = await getPos(); f.elements.lat.value = p.lat; f.elements.lng.value = p.lng; f.elements.acc.value = p.acc; f.elements.alt.value = p.alt == null ? "" : p.alt; if (!f.elements.source.value) f.elements.source.value = "GPS del telefono sul posto"; m.textContent = "Posizione rilevata " + accTxt(p); m.className = p.acc > 15 ? "msg err" : "msg"; showUtm(); }
  catch (e) { m.textContent = e.message; m.className = "msg err"; }
};
$("#ptForm").onsubmit = async e => {
  e.preventDefault(); const f = e.target, num = k => { const v = parseFloat(String(f.elements[k].value).replace(",", ".")); return isFinite(v) ? v : null; };
  const d = { name: f.elements.name.value.trim(), type: f.elements.type.value, project: f.elements.project.value, code: f.elements.code.value.trim(), exp: f.elements.exp.value, riserv: f.elements.riserv.value, source: f.elements.source.value.trim(), note: f.elements.note.value.trim(),
    lat: num("lat"), lng: num("lng"), acc: num("acc"), alt: num("alt") };
  if (d.lat == null || d.lng == null || Math.abs(d.lat) > 90 || Math.abs(d.lng) > 180) { $("#ptMsg").textContent = "Coordinate non valide (gradi decimali, es. 38.0176 e 12.5372)."; $("#ptMsg").className = "msg err"; return; }
  try {
    if (ptEdit) { if (canEdit) d.status = f.elements.status.value; d.edited = Date.now(); await F.updateDoc(F.doc(db, "points", ptEdit.id), d); }
    else { Object.assign(d, { status: canEdit ? f.elements.status.value : "da_validare", by: me.id, byName: me.name, ts: Date.now() }); if (!canEdit) d.status = "da_validare"; await F.addDoc(F.collection(db, "points"), d); }
    closeDlg($("#dPt"));
  } catch (err) { $("#ptMsg").textContent = errMsg(err); $("#ptMsg").className = "msg err"; }
};
$("#ptDel").onclick = () => { const p = ptEdit; closeDlg($("#dPt")); confirmBox("Eliminare il punto?", "«" + p.name + "» verrà tolto per tutti.", () => F.deleteDoc(F.doc(db, "points", p.id))); };
const ptFilt = () => pts.filter(p => (!fPrj || p.project === fPrj) && (!fPst || p.status === fPst));
function renderPts() {
  const box = $("#ptList"); box.textContent = ""; const f = ptFilt();
  $("#ptCount").textContent = f.length + (f.length === 1 ? " punto" : " punti") + (pts.length !== f.length ? " su " + pts.length : "");
  if (!f.length) box.append(el("div", "empty", pts.length ? "Nessun punto con questi filtri." : "Nessun punto registrato."));
  f.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0)).forEach(p => {
    const r = el("div", "doc"), t = PT_TYPES[p.type] || ["Punto", "#aaa"];
    const ic = el("div", "ic", "GPS"); ic.style.color = t[1]; r.append(ic);
    const mid = el("div"); mid.append(el("div", "t", p.name));
    const m = el("div", "m"); m.append(el("span", null, t[0]), el("span", "pill", PT_STATUS[p.status] || p.status), el("span", null, prjName(p.project)));
    if (p.code) m.append(el("span", "code", p.code)); if (p.riserv === "direttivo") m.append(el("span", "pill", "Solo Direttivo"));
    mid.append(m, el("div", "note", n6(p.lat) + ", " + n6(p.lng) + (p.acc ? " · ±" + p.acc + " m" : "") + (p.alt != null ? " · " + p.alt + " m slm" : "") + " · UTM " + utm(p.lat, p.lng) + (p.byName ? " · " + p.byName + ", " + dt(p.ts) : "")));
    if (p.note) mid.append(el("div", "note", p.note)); r.append(mid);
    const act = el("div", "act"); const g = el("a", "btn sm pri", "Mappa"); g.href = gmaps(p.lat, p.lng); g.target = "_blank"; g.rel = "noopener"; act.append(g);
    const o = el("a", "btn sm", "OSM"); o.href = osm(p.lat, p.lng); o.target = "_blank"; o.rel = "noopener"; act.append(o);
    if (canEdit || (p.by === me.id && p.status === "da_validare")) { const e = el("button", "btn sm", "Modifica"); e.onclick = () => openPt(p); act.append(e); }
    if (canEdit && p.status === "da_validare") { const v = el("button", "btn sm", "Valida ✓"); v.onclick = () => F.updateDoc(F.doc(db, "points", p.id), { status: "validato", validatedBy: me.name, validatedAt: Date.now() }); act.append(v); }
    r.append(act); box.append(r);
  });
  if (sub === "pts") drawMap();
}
let leafletP = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve(); if (leafletP) return leafletP;
  const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css"; document.head.append(css);
  leafletP = new Promise((ok, ko) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"; s.onload = ok; s.onerror = () => { leafletP = null; ko(); }; document.head.append(s); });
  return leafletP;
}
function drawMap() {
  loadLeaflet().then(() => {
    const L = window.L;
    if (!map) { map = L.map("map", { zoomControl: true }).setView([38.0, 12.6], 10); L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map); mapLayer = L.layerGroup().addTo(map); }
    setTimeout(() => map.invalidateSize(), 50);
    mapLayer.clearLayers(); const f = ptFilt(), b = [];
    f.forEach(p => { const t = PT_TYPES[p.type] || ["Punto", "#aaa"]; const m = L.circleMarker([p.lat, p.lng], { radius: 7, color: "#04101B", weight: 1.5, fillColor: t[1], fillOpacity: p.status === "scartato" ? .3 : .95 });
      const pop = document.createElement("div"); pop.append(el("b", null, p.name), document.createElement("br"), document.createTextNode(t[0] + " · " + (PT_STATUS[p.status] || ""))); m.bindPopup(pop); m.addTo(mapLayer); b.push([p.lat, p.lng]); });
    if (b.length) map.fitBounds(b, { padding: [30, 30], maxZoom: 16 });
  }).catch(() => { $("#map").textContent = "Mappa non disponibile senza rete."; });
}
const xmlEsc = s => String(s == null ? "" : s).replace(/[<>&"]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]));
function download(name, type, text) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
document.querySelectorAll("[data-exp]").forEach(b => b.onclick = () => {
  const f = ptFilt(), d = today(), k = b.dataset.exp;
  if (k === "csv") { const cols = ["name", "type", "project", "code", "lat", "lng", "acc", "alt", "status", "riserv", "source", "note", "byName"], q = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
    download("dedalo-punti-" + d + ".csv", "text/csv", "﻿" + [cols.concat("utm").join(";")].concat(f.map(p => cols.map(c => q(p[c])).concat(q(utm(p.lat, p.lng))).join(";"))).join("\n")); }
  if (k === "kml") download("dedalo-punti-" + d + ".kml", "application/vnd.google-earth.kml+xml", '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Dedalo · punti GPS ' + d + "</name>" +
    f.map(p => "<Placemark><name>" + xmlEsc(p.name) + "</name><description>" + xmlEsc([(PT_TYPES[p.type] || [""])[0], prjName(p.project), PT_STATUS[p.status], p.code, p.note].filter(Boolean).join(" · ")) + "</description><Point><coordinates>" + p.lng + "," + p.lat + (p.alt != null ? "," + p.alt : "") + "</coordinates></Point></Placemark>").join("") + "</Document></kml>");
  if (k === "geojson") download("dedalo-punti-" + d + ".geojson", "application/geo+json", JSON.stringify({ type: "FeatureCollection", features: f.map(p => ({ type: "Feature", geometry: { type: "Point", coordinates: p.alt != null ? [p.lng, p.lat, p.alt] : [p.lng, p.lat] }, properties: { name: p.name, type: p.type, project: p.project, code: p.code, status: p.status, acc: p.acc, source: p.source, note: p.note } })) }, null, 1));
});


/* --- rilievi 3D --- */
let r3d = null, mvP = null;
const loadMV = () => mvP || (mvP = new Promise((ok, ko) => { const s = document.createElement("script"); s.type = "module"; s.src = "https://cdn.jsdelivr.net/npm/@google/model-viewer@3.5.0/dist/model-viewer.min.js"; s.onload = ok; s.onerror = () => { mvP = null; ko(); }; document.head.append(s); }));
async function renderR3d() {
  const box = $("#r3dList"); if (!box) return;
  if (!r3d) { try { r3d = (await (await fetch("rilievi.json", { cache: "no-cache" })).json()).rilievi; } catch (_) { box.textContent = ""; box.append(el("div", "empty", "Elenco dei rilievi non disponibile senza rete.")); return; } }
  box.textContent = ""; const g = el("div", "r3d");
  r3d.forEach(r => { const b = el("button"); const i = el("img"); i.src = r.poster; i.alt = ""; i.loading = "lazy"; const t = el("div", "tx"); t.append(el("b", null, r.title), el("small", null, r.place + " · " + r.depth)); b.append(i, t); b.onclick = () => openR3d(r); g.append(b); });
  box.append(g);
}
function openR3d(r) {
  const box = $("#r3dBox"); box.textContent = "";
  const h = el("h2", null, r.title); h.id = "r3dT"; box.append(h, el("div", "msg", r.place + " · " + r.depth + " · " + prjName(r.project)));
  const mv = el("div", "mvbox"); const b = el("button", "btn pri", "Apri il modello 3D · " + r.size); mv.style.background = "url('" + r.poster + "')";
  b.onclick = () => { b.textContent = "Caricamento…"; loadMV().then(() => { const m = document.createElement("model-viewer"); m.setAttribute("src", r.glb); m.setAttribute("poster", r.poster); m.setAttribute("alt", r.title); ["camera-controls", "auto-rotate", "ar"].forEach(a => m.setAttribute(a, "")); m.setAttribute("touch-action", "pan-y"); m.setAttribute("exposure", "1.15"); mv.textContent = ""; mv.append(m); }).catch(() => { b.textContent = "Serve la connessione: riprova"; }); };
  mv.append(b); box.append(mv);
  r.paras.forEach(t => box.append(el("p", null, t)));
  if (r.ref) { const p = el("p"); const a = el("a", null, "📍 " + r.ref.what + ": " + r.ref.lat + ", " + r.ref.lng); a.href = gmaps(r.ref.lat, r.ref.lng); a.target = "_blank"; a.rel = "noopener"; p.append(a); box.append(p); }
  box.append(el("div", "note-box", r.rules));
  const s = el("div", "sec"); s.append(el("h3", null, "Fonti"));
  r.sources.forEach(([t, u]) => { const p = el("div"); p.style.fontSize = "13.5px"; const a = el("a", null, t); a.href = u; a.target = "_blank"; a.rel = "noopener"; p.append(a); s.append(p); });
  s.append(el("div", "msg", "Rilievo: " + r.author + ", " + r.date)); box.append(s);
  openDlg("#dR3d");
}
/* --- foto --- */
$("#addPho").onclick = () => openPho("");
function openPho(expId) { const f = $("#phoForm"); f.reset(); fillSel(); f.elements.exp.value = expId || ""; $("#phoPrev").hidden = true; $("#phoMsg").className = "msg"; $("#phoSave").disabled = false; openDlg("#dPho"); }
$("#phoForm").elements.file.onchange = e => { const fl = e.target.files[0]; if (fl) { $("#phoPrev").src = URL.createObjectURL(fl); $("#phoPrev").hidden = false; } };
async function shrink(file, side, maxLen) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => createImageBitmap(file));
  const k = Math.min(1, side / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  let q = .8, u = c.toDataURL("image/jpeg", q); while (u.length > maxLen && q > .35) { q -= .1; u = c.toDataURL("image/jpeg", q); }
  return { url: u, w: c.width, h: c.height };
}
$("#phoForm").onsubmit = async e => {
  e.preventDefault(); const f = e.target, fl = f.elements.file.files[0], m = $("#phoMsg"); if (!fl) return;
  $("#phoSave").disabled = true; m.textContent = "Preparo la foto…"; m.className = "msg";
  try {
    const big = await shrink(fl, 1600, 900000), th = await shrink(fl, 360, 40000);
    if (big.url.length > 950000) throw new Error("foto troppo pesante anche dopo la riduzione");
    let pos = null; if (f.elements.gps.checked) { m.textContent = "Rilevo la posizione…"; try { pos = await getPos(); } catch (_) {} }
    m.textContent = "Carico…";
    const ref = F.doc(F.collection(db, "photos"));
    await F.setDoc(F.doc(db, "photo_full", ref.id), { img: big.url, by: me.id });
    await F.setDoc(ref, { thumb: th.url, w: big.w, h: big.h, caption: f.elements.caption.value.trim(), pt: f.elements.pt.value, exp: f.elements.exp.value, lat: pos ? pos.lat : null, lng: pos ? pos.lng : null, acc: pos ? pos.acc : null, by: me.id, byName: me.name, ts: Date.now(), fileName: fl.name || "" });
    closeDlg($("#dPho"));
  } catch (err) { m.textContent = "Caricamento non riuscito: " + (err.code ? errMsg(err) : err.message); m.className = "msg err"; $("#phoSave").disabled = false; }
};
function phThumb(p) { const b = el("button"); const i = el("img"); i.src = p.thumb; i.alt = p.caption || "Foto"; i.loading = "lazy"; b.append(i); if (p.caption) b.append(el("span", null, p.caption)); b.onclick = () => openPhoView(p); return b; }
function renderPhs() { const box = $("#phoList"); box.textContent = ""; if (!phs.length) { box.append(el("div", "empty", "Nessuna foto.")); return; } phs.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0)).forEach(p => box.append(phThumb(p))); }
async function openPhoView(p) {
  $("#pvImg").src = p.thumb; $("#pvCap").textContent = p.caption || "";
  const x = exps.find(e => e.id === p.exp), q = pts.find(e => e.id === p.pt);
  $("#pvMeta").textContent = [p.byName, p.ts ? dt(p.ts) : "", q ? "Punto: " + q.name : "", x ? "Spedizione: " + x.title : "", p.lat ? n6(p.lat) + ", " + n6(p.lng) + " ±" + p.acc + " m" : ""].filter(Boolean).join(" · ");
  $("#pvDel").hidden = !(canEdit || p.by === me.id);
  $("#pvDel").onclick = () => { closeDlg($("#dPhoV")); confirmBox("Eliminare la foto?", "La foto verrà tolta per tutti.", async () => { await F.deleteDoc(F.doc(db, "photo_full", p.id)).catch(() => {}); await F.deleteDoc(F.doc(db, "photos", p.id)); }); };
  openDlg("#dPhoV");
  try { const s = await F.getDoc(F.doc(db, "photo_full", p.id)); if (s.exists()) $("#pvImg").src = s.data().img; } catch (_) {}
}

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
function newRoomUrl() { const a = new Uint8Array(9); crypto.getRandomValues(a); return "https://meet.jit.si/Dedalo-" + Array.from(a, b => b.toString(36).padStart(2, "0")).join(""); }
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
  const opt = { body, tag: "dedalo-chat", renotify: true, icon: "sigillo-192.png", badge: "sigillo-96.png", data: { open: "chat", url: "./#chat" } };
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


/* ---------- aggiornamento dei dati dopo la costituzione (3 dicembre 2026) ---------- */
// Corregge, una volta sola, i testi rimasti fermi a prima della firma dell'atto.
// Tocca solo i campi che contengono ancora le diciture di allora: le modifiche fatte a mano restano.
const has = (v, re) => re.test(String(v || ""));
const POST_COST = [
  { id: "atto-costitutivo", find: d => d.code === "DED-COST-01" || /^atto costitutivo/i.test(d.title || ""), label: "Atto costitutivo → Firmato il 3/12/2026",
    when: d => has(d.version, /da firmare/i) || has(d.note, /^Firma il 3 dicembre/i) || d.status !== "firmato",
    patch: d => ({ status: "firmato", date: "2026-12-03", version: "firmato il 3/12/2026 · " + (String(d.version || "").replace(/da firmare\s*·?\s*/i, "").trim() || "v5"),
      note: "Firmato il 3 dicembre 2026 in Erice (TP), presso IB Consulting S.r.l. (via Cosenza 111); registrato all'Agenzia delle Entrate – U.T. Trapani il 4/12/2026, serie 3, n. 824. Consiglio Direttivo di 5: Caparotta Presidente, Barbano Vicepresidente, Marzano Tesoriere, Grammatico e Mazzeo Consiglieri." + (d.fileUrl ? "" : " Caricare la scansione dell'atto firmato con «Modifica».") }) },
  { id: "statuto", find: d => d.status !== "superato" && (d.code === "DED-COST-02" || /^statuto/i.test(d.title || "")), label: "Statuto → Firmato con l'atto",
    when: d => has(d.note, /da sottoscrivere/i) || d.status !== "firmato",
    patch: d => ({ status: "firmato", date: "2026-12-03", version: "sottoscritto il 3/12/2026 · v3",
      note: "Allegato A all'atto costitutivo, sottoscritto il 3 dicembre 2026 e registrato con l'atto (U.T. Trapani, 4/12/2026, serie 3, n. 824). Art. 13: Vicepresidente e Tesoriere eletti dal Direttivo; Segretario facoltativo." }) },
  { id: "pacchetto-stampa", find: d => d.code === "DED-COST-04" || /pacchetto di costituzione/i.test(d.title || ""), label: "Pacchetto di costituzione → usato per la firma",
    when: d => !has(d.note, /firma del 3 dicembre/i),
    patch: () => ({ note: "Atto + Statuto + Allegato B in un unico PDF, stampato per la firma del 3 dicembre 2026. Contiene documenti d'identità: solo su Drive." }) },
  { id: "pratica-ade", find: d => d.code === "DED-ADM-003" || /agenzia delle entrate/i.test(d.title || ""), label: "Pratica Agenzia delle Entrate → completata",
    when: d => has(d.note, /Promemoria per il 4\/12/i),
    patch: () => ({ version: "completata", note: "Pratica completata il 4/12/2026 all'U.T. di Trapani: codice fiscale 93095750811 attribuito e partita IVA aperta (AA7/10); atto e statuto registrati (serie 3, n. 824) con Modello 69 e F24 codice 1550 da 200 €." }) },
  { id: "tessere-2026", find: d => d.code === "DED-SOC-01" || /tessere/i.test(d.title || ""), label: "Tessere dei fondatori → consegnate",
    when: d => !has(d.note, /consegnate/i),
    patch: d => ({ note: "Stampate e consegnate ai 7 soci fondatori. " + String(d.note || "") }) },
  { id: "reel-9x16", find: d => d.code === "DED-COM-01" || /^reel/i.test(d.title || ""), label: "Reel di presentazione → pubblicato",
    when: d => has(d.note, /Da pubblicare dopo la firma/i),
    patch: d => ({ note: String(d.note || "").replace(/Da pubblicare dopo la firma dell'atto\.?/i, "Pubblicato dopo la firma dell'atto.")
      .replace(/Manca il link Drive al video: aggiungerlo con «Modifica»\.?/i, d.fileUrl || d.drive ? "" : "Manca il video: caricalo con «Modifica» oppure incolla il link Drive.").trim() }) }
];
// Denominazione abbreviata dello statuto (art. 1) e decreto di iscrizione della Regione Siciliana.
const UFF = { denominazione: "Dedalo Esplorazione e Ricerca Storica APS ETS",
  runts: "Rep. n. 186926, sezione Associazioni di promozione sociale (D.R.S. n. 4797 del 23/12/2026)" };
function postCostInfo() {
  const p = {};
  if (info.denominazione !== UFF.denominazione) p.denominazione = UFF.denominazione;
  if (!info.costituzione) p.costituzione = "3 dicembre 2026";
  if (!info.luogo) p.luogo = "Erice (TP), presso IB Consulting S.r.l.";
  if (!info.cf) p.cf = "93095750811";
  if (!info.piva || has(info.piva, /da inserire/i)) p.piva = "02984120812 (attribuita il 4/12/2026, U.T. Trapani)";
  if (!info.email) p.email = "info@dedaloaps.com · PEC info@pec.dedaloaps.com";
  if (!has(info.runts, /186926/)) p.runts = UFF.runts;
  return p;
}
function postCostTodo() {
  const list = POST_COST.map(x => ({ x, d: docs.find(d => d.id === x.id) || docs.find(x.find) })).filter(o => o.d && o.x.when(o.d));
  const ip = postCostInfo();
  return { list, ip };
}
function renderPostCost() {
  const box = $("#postCost"); if (!box) return; box.textContent = "";
  if (!canEdit || !docs.length) return;
  const { list, ip } = postCostTodo();
  if (!list.length && !Object.keys(ip).length) return;
  const n = el("div", "note-box");
  n.append(document.createTextNode((list.length + (Object.keys(ip).length ? 1 : 0)) + (list.length + (Object.keys(ip).length ? 1 : 0) === 1 ? " scheda da aggiornare: " : " schede da aggiornare: ") + (Object.keys(ip).length ? "nome ufficiale, iscrizione al RUNTS e dati dell'associazione. " : "documenti della costituzione. ")));
  const b = el("button", "btn sm pri", "Aggiorna ora");
  b.onclick = () => {
    const righe = list.map(o => "• " + o.x.label);
    if (Object.keys(ip).length) righe.push("• Scheda Associazione: " + Object.keys(ip).map(k => (INFO_FIELDS.find(f => f[0] === k) || [k, k])[1]).join(", "));
    confirmBox("Aggiornare i dati dell'associazione?", righe.join("\n"), async () => {
      const batch = F.writeBatch(db), now = new Date().toISOString();
      list.forEach(o => batch.set(F.doc(db, "docs", o.d.id), Object.assign(o.x.patch(o.d), { updated: now, by: me.email }), { merge: true }));
      if (Object.keys(ip).length) batch.set(F.doc(db, "info", "assoc"), ip, { merge: true });
      await batch.commit();
      note("Dati aggiornati.");
    }, "Aggiorna");
  };
  n.append(b); box.append(n);
}

/* ---------- documenti nuovi da aggiungere all'archivio ---------- */
// L'elenco sta in lavori.json (cifrato, campo docsNuovi): nel codice pubblico non ci sono titoli né link.
// Il Presidente li aggiunge con un tocco; le versioni precedenti trovate in archivio passano a «Superato».
function newDocsTodo() {
  if (!canEdit || !lav || !Array.isArray(lav.docsNuovi)) return { add: [], old: [] };
  const add = lav.docsNuovi.filter(n => !docs.some(d => d.id === n.id));
  const ids = lav.docsNuovi.map(n => n.id), old = [];
  lav.docsNuovi.forEach(n => { if (!n.supera) return; const re = new RegExp(n.supera, "i");
    docs.forEach(d => { if (!ids.includes(d.id) && d.status !== "superato" && re.test((d.title || "") + " " + (d.code || "")) && !old.includes(d)) old.push(d); }); });
  return { add, old };
}
function renderNewDocs() {
  const box = $("#newDocs"); if (!box) return; box.textContent = "";
  const { add, old } = newDocsTodo(); if (!add.length && !old.length) return;
  const n = el("div", "note-box");
  n.append(document.createTextNode(add.length ? add.length + (add.length === 1 ? " documento nuovo da aggiungere all'archivio. " : " documenti nuovi da aggiungere all'archivio. ") : old.length + " versioni precedenti da segnare come superate. "));
  const b = el("button", "btn sm pri", add.length ? "Aggiungi" : "Aggiorna");
  b.onclick = () => {
    const righe = add.map(x => "• " + x.title + (x.version ? " (" + x.version + ")" : "")).concat(old.map(d => "• Superato: " + d.title + (d.version ? " (" + d.version + ")" : "")));
    confirmBox("Aggiornare l'archivio?", righe.join("\n"), async () => {
      const batch = F.writeBatch(db), now = new Date().toISOString();
      add.forEach(x => { const d = Object.assign({}, x); delete d.id; delete d.supera; batch.set(F.doc(db, "docs", x.id), Object.assign(d, { updated: now, by: me.email })); });
      old.forEach(d => batch.set(F.doc(db, "docs", d.id), { status: "superato", updated: now, by: me.email }, { merge: true }));
      await batch.commit(); note("Archivio aggiornato.");
    }, "Aggiorna");
  };
  n.append(b); box.append(n);
}

/* ---------- file di aggiornamento (solo amministratori) ---------- */
// Il Presidente apre dal telefono un file .json preparato con Claude: aggiunge i documenti all'archivio,
// segna come superate le versioni precedenti e aggiunge le voci alla cronologia. Il file non sta nel repository pubblico.
const AGG_DOC = ["title", "code", "version", "cat", "status", "date", "drive", "note", "order"];
function readAgg(txt) {
  let j; try { j = JSON.parse(txt); } catch (_) { throw new Error("Il file non è leggibile: scegli il file .json di aggiornamento."); }
  if (!j || j.tipo !== "dedalo-aggiornamento" || j.v !== 1) throw new Error("Questo non è un file di aggiornamento di Dedalo.");
  const STATI = ["bozza", "definitivo", "firmato", "superato"];
  const dd = (Array.isArray(j.docs) ? j.docs : []).map(x => {
    if (!x || !/^[a-z0-9-]{3,80}$/.test(x.id || "") || typeof x.title !== "string" || !x.title.trim() || !CATMAP[x.cat] || !STATI.includes(x.status) || (x.drive && !safeHttps(x.drive))) throw new Error("Una scheda del file non è valida: " + String((x && (x.title || x.id)) || "senza titolo") + ".");
    const d = {}; AGG_DOC.forEach(k => { if (x[k] != null) d[k] = x[k]; });
    return { id: x.id, d, file: typeof x.file === "string" ? x.file : "", supera: Array.isArray(x.supera) ? x.supera.filter(t => typeof t === "string" && t.length > 4) : [] };
  });
  const ev = (Array.isArray(j.eventi) ? j.eventi : []).filter(e => Array.isArray(e) && /^\d{4}-\d{2}(-\d{2})?$/.test(e[0]) && (LT[e[1]] || e[1] === "K") && typeof e[2] === "string").map(e => [e[0], e[1], e[2], typeof e[3] === "string" ? e[3] : ""]);
  if (!dd.length && !ev.length) throw new Error("Il file non contiene novità.");
  return { data: /^\d{4}-\d{2}-\d{2}$/.test(j.data) ? j.data : today(), docs: dd, eventi: ev };
}
function aggOld(a) {
  const ids = a.docs.map(x => x.id), pre = a.docs.flatMap(x => x.supera).map(lower);
  return docs.filter(d => !ids.includes(d.id) && d.status !== "superato" && pre.some(p => lower(d.title).startsWith(p)));
}
$("#impBtn").onclick = () => { $("#impFile").value = ""; $("#impFile").click(); };
$("#impFile").onchange = async () => {
  const sel = [...$("#impFile").files], f = sel.find(x => /\.json$/i.test(x.name)); if (!sel.length || !canEdit) return;
  if (!f) { note("Tra i file scelti manca quello di aggiornamento (.json)."); return; }
  let a; try { if (f.size > 500000) throw new Error("Il file è troppo grande."); a = readAgg(await f.text()); } catch (e) { note(e.message); return; }
  const old = aggOld(a);
  // i PDF scelti insieme al .json vengono caricati nell'app, così li aprono tutti i soci (il link Drive può essere privato)
  const pdf = x => STORAGE_ENABLED && x.file ? sel.find(s => s.name === x.file && s.size <= MAX_FILE) : null;
  const righe = a.docs.map(x => (docs.some(d => d.id === x.id) ? "• Aggiorna: " : "• Nuovo: ") + x.d.title + (x.file ? (pdf(x) ? " · con il file" : " · solo link, file non scelto") : "")).concat(old.map(d => "• Superato: " + d.title + (d.version ? " (" + d.version + ")" : "")));
  if (a.eventi.length) righe.push("• Cronologia: " + a.eventi.length + (a.eventi.length === 1 ? " voce" : " voci"));
  confirmBox("Importare l'aggiornamento del " + fmtDate(a.data) + "?", righe.join("\n"), async () => {
    const cm = $("#confMsg"); cm.className = "msg";
    for (const x of a.docs) {
      const p = pdf(x); if (!p) continue;
      cm.textContent = "Caricamento di «" + x.d.title + "»… tieni l'app aperta";
      const st = await getStorage(), path = "archivio/" + x.id + "/" + Date.now() + "-" + p.name.replace(/[^\w.\-]+/g, "_");
      const task = await storageMod.uploadBytesResumable(storageMod.ref(st, path), p, { contentType: p.type || "application/pdf" });
      Object.assign(x.d, { fileUrl: await storageMod.getDownloadURL(task.ref), filePath: path, ctype: p.type || "application/pdf", fileName: p.name, size: p.size });
    }
    cm.textContent = "Salvataggio…";
    const batch = F.writeBatch(db), now = new Date().toISOString();
    a.docs.forEach(x => batch.set(F.doc(db, "docs", x.id), Object.assign({}, x.d, { updated: now, by: me.email }), { merge: true }));
    old.forEach(d => batch.set(F.doc(db, "docs", d.id), { status: "superato", updated: now, by: me.email }, { merge: true }));
    // Firestore non accetta liste dentro liste: ogni voce diventa un oggetto
    if (a.eventi.length) batch.set(F.doc(db, "info", "lavori_agg"), { data: a.data, eventi: mergeEv((lavAgg && lavAgg.eventi || []).map(evArr), a.eventi).map(e => ({ d: e[0], t: e[1], h: e[2], n: e[3] || "" })), updated: now, by: me.email });
    await batch.commit(); note("Aggiornamento importato.");
  }, "Importa");
};

/* ---------- progetti, cronologia e avvisi ai soci ---------- */
// I contenuti stanno in lavori.json, cifrato (il repository è pubblico).
// La chiave è in Firestore, info/lavori_key: la leggono solo i soci autorizzati.
// Voci di cronologia aggiunte dai file di aggiornamento (Firestore, info/lavori_agg): si sommano a quelle di lavori.json.
let lavBase = null, lavAgg = null;
const evArr = e => [e.d, e.t, e.h, e.n || ""];
function mergeEv(base, add) { const k = e => e[0] + "|" + e[2], ks = add.map(k); return base.filter(e => !ks.includes(k(e))).concat(add); }
function conAgg(b) {
  lavBase = b; if (!b || !lavAgg) return b;
  return Object.assign({}, b, { eventi: mergeEv(b.eventi || [], (lavAgg.eventi || []).map(evArr)) });
}
let lav = null, lavKey = "", lavErr = "", lavBusy = false, annuncio = null, asub = "ente";
const LT = { L: "Fatti", I: "Mail inviate", R: "Risposte", F: "Scadenze", M: "Da inviare", X: "In ritardo" };
let lavOn = { L: 1, I: 1, R: 1, F: 1, M: 1, X: 1 };
try { const s = JSON.parse(localStorage.getItem("dedalo-lav-f") || "null"); if (s) lavOn = Object.assign(lavOn, s); } catch (_) {}
const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const GG = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];

function showAsub(s) {
  asub = s;
  document.querySelectorAll("#p-assoc .seg button").forEach(x => x.setAttribute("aria-selected", x.dataset.asub === s ? "true" : "false"));
  ["ente", "prog", "bandi", "cron"].forEach(k => $("#a-" + k).classList.toggle("on", k === s));
  if (s !== "ente") loadLav();
}
document.querySelectorAll("#p-assoc .seg button").forEach(b => b.onclick = () => showAsub(b.dataset.asub));
function openLavori(s) { openTab("assoc"); showAsub(s || "prog"); }

function listenLav() {
  unsubs.push(F.onSnapshot(F.doc(db, "info", "lavori_key"), s => {
    const k = s.exists() ? String(s.data().k || "") : "";
    if (k !== lavKey) { lavKey = k; lav = null; }
    if (asub !== "ente" || canEdit) loadLav(); else renderLav();
  }, () => {}));
  unsubs.push(F.onSnapshot(F.doc(db, "info", "lavori_agg"), s => { lavAgg = s.exists() ? s.data() : null; if (lav && lavBase) lav = conAgg(lavBase); renderLav(); }, () => {}));
  unsubs.push(F.onSnapshot(F.doc(db, "info", "annuncio"), s => { annuncio = s.exists() ? s.data() : null; renderNews(); renderLav(); }, () => {}));
}

const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function decryptLav(pass) {
  const r = await fetch("lavori.json", { cache: "no-cache" });
  if (!r.ok) throw new Error("file non trovato");
  const j = await r.json();
  const km = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64d(j.salt), iterations: j.iter, hash: "SHA-256" }, km, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64d(j.iv) }, key, b64d(j.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}
async function loadLav(force) {
  if (lavBusy || (lav && !force) || !lavKey) { renderLav(); return; }
  lavBusy = true; renderLav();
  try { lav = conAgg(await decryptLav(lavKey)); lavErr = ""; renderNewDocs(); }
  catch (e) { lav = null; lavErr = e && e.name === "OperationError" ? "La chiave salvata non apre il file dei contenuti." : "Contenuti non disponibili (" + ((e && e.message) || e) + ")."; }
  lavBusy = false; renderLav();
}

function keyBox(box) {
  const n = el("div", "note-box");
  if (lavBusy) { n.textContent = "Caricamento…"; box.append(n); return; }
  if (!canEdit) { n.textContent = lavBusy ? "Caricamento…" : (lavErr || "Questa sezione non è ancora stata attivata dal Presidente."); box.append(n); return; }
  n.append(el("div", null, lavErr || "Per attivare Progetti e Cronologia incolla la chiave che ti ha dato Claude. Si inserisce una volta sola: poi la sezione si apre per tutti i soci."));
  const row = el("div", "toolbar"); row.style.marginTop = "10px";
  const inp = el("input"); inp.type = "password"; inp.id = box.id + "Key"; inp.placeholder = "Chiave"; inp.autocomplete = "off"; inp.style.cssText = "flex:1 1 200px;min-height:44px;padding:8px 12px;border-radius:8px;border:1px solid var(--line-strong);background:rgba(0,0,0,.25)";
  const b = el("button", "btn pri", "Attiva");
  const m = el("div", "msg");
  b.onclick = async () => {
    const k = inp.value.trim(); if (!k) return; b.disabled = true; m.textContent = "Verifica…"; m.className = "msg";
    try { lav = conAgg(await decryptLav(k)); await F.setDoc(F.doc(db, "info", "lavori_key"), { k, by: me.email, ts: Date.now() }); lavKey = k; lavErr = ""; renderLav(); }
    catch (e) { m.textContent = e && e.name === "OperationError" ? "Chiave non valida." : errMsg(e); m.className = "msg err"; b.disabled = false; }
  };
  inp.onkeydown = e => { if (e.key === "Enter") b.click(); };
  row.append(inp, b); n.append(row, m); box.append(n);
}

// avviso pronto nel file e non ancora mandato: il Presidente lo invia con un tocco
function pendingBox(box) {
  if (!canEdit || !lav || !lav.annuncio) return;
  const a = lav.annuncio;
  if (annuncio && annuncio.id === a.id) {
    const n = el("div", "note-box"); n.style.marginBottom = "14px";
    n.textContent = annuncio.sent ? "Avviso «" + a.title + "» inviato: notifica arrivata a " + (annuncio.sentCount || 0) + " telefoni con le notifiche attive, e messaggio in chat per tutti." : "Avviso «" + a.title + "» pubblicato in chat; la notifica sui telefoni parte entro pochi minuti.";
    box.append(n); return;
  }
  const n = el("div", "note-box"); n.style.marginBottom = "14px";
  n.append(el("b", null, "Avviso pronto per i soci: " + a.title), el("p", null, a.body));
  n.lastChild.style.cssText = "margin:6px 0 10px;white-space:pre-line";
  const b = el("button", "btn sm pri", "Invia a tutti i soci"); b.onclick = () => sendAvviso(a, b); n.append(b); box.append(n);
}
async function sendAvviso(a, b) {
  if (b) b.disabled = true;
  const ts = Date.now(), id = a.id || ("avviso-" + ts);
  try {
    await F.setDoc(F.doc(db, "info", "annuncio"), { id, title: a.title, body: a.body, open: a.open || "", ts, by: me.name, sent: false });
    await F.addDoc(F.collection(db, "chat"), { by: me.id, name: me.name, ts, kind: "msg", text: ("📌 " + a.title + "\n\n" + a.body + (a.open === "lavori" ? "\n\nLi trovate in Associazione › Progetti e Cronologia." : "")).slice(0, 2000) });
    note("Avviso inviato.");
  } catch (e) { if (b) { b.disabled = false; b.textContent = "Non riuscito: " + errMsg(e); } }
}
function avvisoForm(box) {
  if (!canEdit) return;
  const d = el("details"); d.style.marginTop = "22px";
  const s = el("summary", null, "Nuovo avviso a tutti i soci"); s.style.cssText = "cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center";
  const t = el("input"); t.id = "avvT"; t.placeholder = "Titolo"; t.maxLength = 80;
  const x = el("textarea"); x.id = "avvB"; x.rows = 4; x.placeholder = "Testo (arriva in chat e come notifica)"; x.maxLength = 1500;
  [t, x].forEach(i => i.style.cssText = "width:100%;margin-top:8px;padding:10px 12px;border-radius:8px;border:1px solid var(--line-strong);background:rgba(0,0,0,.25)");
  const b = el("button", "btn pri", "Invia"); b.style.marginTop = "10px";
  b.onclick = () => { if (!t.value.trim() || !x.value.trim()) return; confirmBox("Inviare l'avviso a tutti i soci?", t.value.trim(), async () => { await sendAvviso({ title: t.value.trim(), body: x.value.trim() }); t.value = x.value = ""; }, "Invia"); };
  d.append(s, t, x, b); box.append(d);
}

function renderNews() {
  const box = $("#news"); if (!box) return; box.textContent = "";
  if (!annuncio || !annuncio.id) return;
  let seen = ""; try { seen = localStorage.getItem("dedalo-news-" + (me ? me.id : "")) || ""; } catch (_) {}
  if (seen === annuncio.id || Date.now() - (annuncio.ts || 0) > 21 * 864e5) return;
  const mark = () => { try { localStorage.setItem("dedalo-news-" + (me ? me.id : ""), annuncio.id); } catch (_) {} box.textContent = ""; };
  const n = el("div", "note-box news");
  const tx = el("div", "tx"); tx.append(el("b", null, "📌 " + annuncio.title), el("div", null, annuncio.body)); tx.lastChild.style.cssText = "font-size:13.5px;color:var(--muted);margin-top:2px;white-space:pre-line";
  n.append(tx);
  if (annuncio.open === "lavori") { const o = el("button", "btn sm pri", "Apri"); o.onclick = () => { mark(); openLavori("prog"); }; n.append(o); }
  const c = el("button", "btn sm", "Chiudi"); c.onclick = mark; n.append(c);
  box.append(n);
}

function renderLav() {
  const pb = $("#progBox"), cb = $("#cronBox"), bb = $("#bandiBox"); if (!pb || !cb || !bb) return;
  pb.textContent = ""; cb.textContent = ""; bb.textContent = "";
  if (!lav) { keyBox(pb); keyBox(bb); keyBox(cb); return; }
  renderBandi(bb);
  pendingBox(pb);
  // progetti
  const up = el("p", null, "Sintesi aggiornata al " + fmtDate(lav.updated) + ". Le coordinate dei siti non sono qui: stanno nei punti GPS del Campo."); up.style.cssText = "margin:0 0 14px;color:var(--muted);font-size:13.5px";
  pb.append(up);
  const g = el("div", "grid g2");
  (lav.progetti || []).forEach(p => {
    const c = el("div", "card prj");
    c.append(el("h3", null, p.nome));
    const m = el("div", "meta"); m.append(el("span", "st" + (p.stato === "in corso" ? " ok" : ""), p.stato), el("span", null, p.comparto)); c.append(m);
    c.append(el("p", null, p.sintesi));
    if (p.prossimo) { const nx = el("div", "nx"); nx.append(el("b", null, "Prossimo passo: "), document.createTextNode(p.prossimo)); c.append(nx); }
    g.append(c);
  });
  pb.append(g);
  avvisoForm(pb);
  renderCron(cb);
}

function renderCron(box) {
  const pd = s => { const a = s.split("-").map(Number); return new Date(a[0], a[1] - 1, a[2] || 15); };
  const k = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const now = new Date(); now.setHours(0, 0, 0, 0); const tk = k(now), tm = tk.slice(0, 7);
  const kp = el("div", "kp");
  const t0 = new Date(2026, 11, 3), days = Math.round((now - t0) / 864e5);
  [[String(days), "giorni dall'atto costitutivo"]].concat((lav.kpi || []).map(x => [x[1], x[0]])).forEach(([v, l]) => { const d = el("div"); d.append(el("b", null, v), el("span", null, l)); kp.append(d); });
  box.append(kp);
  const fc = el("div", "fch");
  Object.keys(LT).forEach(t => { const b = el("button"); b.setAttribute("aria-pressed", lavOn[t] ? "true" : "false"); b.append(el("span", "dt d" + t), document.createTextNode(LT[t]));
    b.onclick = () => { lavOn[t] = lavOn[t] ? 0 : 1; try { localStorage.setItem("dedalo-lav-f", JSON.stringify(lavOn)); } catch (_) {} renderLav(); }; fc.append(b); });
  const go = el("button", null, "Vai a oggi"); go.onclick = () => { const o = $("#lavOggi"); if (o) o.scrollIntoView({ behavior: "smooth", block: "center" }); }; fc.append(go);
  box.append(fc);
  const ev = (lav.eventi || []).map((e, i) => ({ d: e[0], t: e[1], h: e[2], n: e[3], i, date: pd(e[0]), day: e[0].length > 7 }))
    .filter(e => lavOn[e.t === "K" ? "L" : e.t]).sort((a, b) => a.date - b.date || (b.day - a.day) || a.i - b.i);
  const months = {}; ev.forEach(e => (months[e.d.slice(0, 7)] = months[e.d.slice(0, 7)] || []).push(e));
  if (!months[tm]) months[tm] = [];
  let placed = false;
  Object.keys(months).sort().forEach(mk => {
    const [y, m] = mk.split("-").map(Number), it = months[mk];
    const sec = el("section", "mo"); sec.id = "mo-" + mk;
    const left = el("div"); left.append(el("h2", null, MESI[m - 1][0].toUpperCase() + MESI[m - 1].slice(1) + " " + y));
    const cal = el("div", "mcal"); ["L", "M", "M", "G", "V", "S", "D"].forEach(x => cal.append(el("span", "h", x)));
    const off = (new Date(y, m - 1, 1).getDay() + 6) % 7, nd = new Date(y, m, 0).getDate(), by = {};
    it.filter(e => e.day).forEach(e => (by[e.date.getDate()] = by[e.date.getDate()] || []).push(e.t));
    for (let i = 0; i < off; i++) cal.append(el("span"));
    for (let d = 1; d <= nd; d++) {
      const dk = k(new Date(y, m - 1, d)), ts = by[d];
      const c = el(ts ? "button" : "span", dk === tk ? "td" : null, String(d));
      if (ts) { const dots = el("i"); [...new Set(ts)].slice(0, 3).forEach(t => dots.append(el("em", "dt d" + t))); c.append(dots); c.setAttribute("aria-label", d + " " + MESI[m - 1] + ": " + ts.length + " voci"); c.onclick = () => { const t = box.querySelector('[data-k="' + dk + '"]'); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); }; }
      cal.append(c);
    }
    left.append(cal);
    const list = el("div");
    const oggi = () => { const o = el("div", "oggi", "Oggi, " + now.getDate() + " " + MESI[now.getMonth()]); o.id = "lavOggi"; return o; };
    it.forEach(e => {
      if (!placed && mk === tm && e.day && k(e.date) > tk) { list.append(oggi()); placed = true; }
      const a = el("article", "ev" + (e.t === "K" ? " key" : "")); if (e.day) a.dataset.k = e.d;
      const w = el("div", "w", e.day ? e.date.getDate() + " " + MESI[e.date.getMonth()].slice(0, 3) : MESI[e.date.getMonth()].slice(0, 3));
      w.append(el("small", null, e.day ? GG[e.date.getDay()] : "nel mese"));
      const body = el("div"); const h = el("h3"); h.append(el("span", "dt d" + e.t), document.createTextNode(e.h)); body.append(h);
      if (e.n) body.append(el("p", null, e.n));
      a.append(w, body); list.append(a);
    });
    if (!placed && mk === tm) { list.append(oggi()); placed = true; }
    if (!it.length) list.append(el("div", "empty", "Nessuna voce con i filtri scelti."));
    sec.append(left, list); box.append(sec);
  });
  if ((lav.dopoRunts || []).length) {
    const h = el("h2", null, "Dopo l'iscrizione al RUNTS"); h.style.cssText = "font-size:19px;margin:26px 0 6px";
    const p = el("p", null, "Lettere in italiano già pronte, che partono a firma Dedalo quando l'associazione sarà iscritta."); p.style.cssText = "margin:0 0 12px;color:var(--muted);font-size:13.5px";
    const g = el("div", "grid g2");
    lav.dopoRunts.forEach(([t, xs]) => { const c = el("div", "card"); c.append(el("h3", null, t)); c.firstChild.style.cssText = "font-size:16px;margin-bottom:8px"; const ul = el("ul", "rl"); xs.forEach(x => ul.append(el("li", null, x))); c.append(ul); g.append(c); });
    box.append(h, p, g);
  }
  if ((lav.attesa || []).length) {
    const c = el("div", "card"); c.style.marginTop = "14px"; c.append(el("h3", null, "In attesa di risposta")); c.firstChild.style.cssText = "font-size:16px;margin-bottom:8px";
    const ul = el("ul", "rl"); lav.attesa.forEach(x => ul.append(el("li", null, x))); c.append(ul); box.append(c);
  }
}
renderLav();

function renderBandi(box) {
  const bs = lav.bandi || [];
  if (!bs.length) { box.append(el("div", "empty", "Nessun bando in elenco.")); return; }
  if (lav.bandiNota) { const p = el("p", null, lav.bandiNota); p.style.cssText = "margin:0 0 14px;color:var(--muted);font-size:13.5px"; box.append(p); }
  const ord = { "previsto": 0, "da decidere": 1, "da monitorare": 2 };
  const g = el("div", "grid g2");
  bs.slice().sort((a, b) => (ord[a.stato] ?? 3) - (ord[b.stato] ?? 3)).forEach(x => {
    const c = el("div", "card prj bnd");
    c.append(el("h3", null, x.nome));
    const m = el("div", "meta"); m.append(el("span", "st" + (x.stato === "previsto" ? " ok" : /non accessibile/.test(x.stato) ? " no" : ""), x.stato)); c.append(m);
    [["Scadenza", x.scad], ["Ruolo di Dedalo", x.ruolo], ["Importo", x.importo]].forEach(([k, v]) => { if (!v) return; const r = el("div", "meta"); r.append(el("span", null, k + ":"), el("b", null, v)); c.append(r); });
    if (x.note) c.append(el("div", "nx", x.note));
    g.append(c);
  });
  box.append(g);
}
