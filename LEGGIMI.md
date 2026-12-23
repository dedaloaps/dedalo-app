# Dedalo · Archivio riservato — app installabile

App (PWA) che si installa sulla schermata Home dell'iPhone e di Android: icona col sigillo, schermo intero, funziona anche senza rete. Contiene Archivio, Chat del gruppo con videochiamata Jitsi, scheda Associazione, Media e, per gli amministratori, la gestione dei Soci autorizzati.

Il database è **Firebase** (Google), piano gratuito **Spark**: accesso con email e password, dati in tempo reale, copia offline sul telefono. I file restano su **Google Drive** e l'app li collega.

## Contenuto della cartella

| File | A cosa serve |
|---|---|
| index.html, app.js | l'app |
| config.js | **da compilare**: dati del progetto Firebase |
| manifest.webmanifest, sw.js, icone .png | installazione sul telefono e funzionamento offline |
| firestore.rules | regole di sicurezza da incollare in Firebase |
| storage.rules | regole per i file caricati (chat e archivio, piano Blaze) |
| seed.json | i 9 documenti e i dati dell'ente esportati dall'archivio su Claude il 5/12/2026 |

## 1 · Crea il progetto Firebase (10 minuti, anche da iPhone)

1. Apri https://console.firebase.google.com con l'account Google di Dedalo → **Crea un progetto** → nome `dedalo-archivio` → Google Analytics: disattiva.
2. **Build › Authentication › Inizia** → scheda *Metodo di accesso* → **Email/password** → Attiva → Salva.
   In *Templates* puoi mettere la lingua italiana alle email di verifica.
3. **Build › Firestore Database › Crea database** → posizione **europe-west8 (Milano)** → *Modalità produzione* → Crea.
4. Nella scheda **Regole** di Firestore cancella tutto, incolla il contenuto di `firestore.rules`, **Pubblica**.
   L'email del Presidente (`dario-trainer@tiscali.it`) è scritta nelle regole e in `config.js`: se la cambi, cambiala in tutti e due.
5. Ingranaggio **Impostazioni progetto** → *Le tue app* → icona **</>** (Web) → nome `Dedalo` → **Registra app** (non serve Firebase Hosting).
   Copia i 6 valori di `firebaseConfig` (apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId) in `config.js` al posto di `INCOLLA_QUI`.

> L'apiKey di Firebase non è un segreto: la protezione dei dati sta nelle regole del punto 4, che fanno entrare solo le email autorizzate e verificate.

## 2 · Pubblica l'app (scegli una strada)

**A · GitHub Pages (gratis, si fa dal telefono)**
1. Crea un account su https://github.com → **New repository** → nome `dedalo-app` → Public → Create.
2. *Add file › Upload files* → carica tutti i file (le icone sono già nella stessa cartella) (dall'app File dell'iPhone, decompresso lo zip) → Commit.
3. *Settings › Pages* → Source: **Deploy from a branch** → branch `main`, cartella `/ (root)` → Save.
4. Dopo 1–2 minuti l'app è su `https://<tuo-utente>.github.io/dedalo-app/`.
   Facoltativo: in *Custom domain* metti `app.dedaloaps.com` e su Aruba (Gestione DNS) aggiungi un record CNAME `app` → `<tuo-utente>.github.io`.

**B · Spazio web Aruba di dedaloaps.com** (solo se il dominio ha un piano hosting): File Manager → crea la cartella `app` → carica tutti i file → l'app è su `https://dedaloaps.com/app/` (serve HTTPS attivo).

## 3 · Primo accesso e installazione

1. Apri l'indirizzo in **Safari** sull'iPhone → **Primo accesso? Crea account** con `dario-trainer@tiscali.it` → apri il link di verifica arrivato per email → torna e tocca **Ho verificato**.
2. Sei amministratore. Nell'Archivio compare **Importa**: carica i 9 documenti e i dati dell'ente.
   Dopo l'importazione **cancella `seed.json`** dal repository (contiene i link Drive).
3. Installa: **Condividi → Aggiungi alla schermata Home**. Da qui in poi apri Dedalo dall'icona.
   Nell'app installata l'accesso va rifatto una volta (iOS tiene separati Safari e app).
4. Scheda **Soci → Autorizza socio**: inserisci email, nome e ruolo di ciascun fondatore. Ognuno poi crea il proprio account con quella email e installa l'app allo stesso modo. Su Android: Chrome → menu ⋮ → **Installa app**.

## Da completare dopo l'importazione

- *Regolamento interno (bozza v5)* e *Reel 9:16*: nell'archivio su Claude erano file caricati senza link Drive. Caricali su Drive e aggiungi il link con **Modifica**.
- Gli altri PDF caricati su Claude hanno già il link Drive.
- La chat non viene trasferita: riparte vuota.

## Aggiornare l'app

Sostituisci i file sul repository (o su Aruba). Per forzare l'aggiornamento sui telefoni cambia il numero in `sw.js` (`dedalo-v1.0.0` → `dedalo-v1.0.1`).

## Importare un file di aggiornamento

*Archivio › Importa aggiornamento* (solo amministratori) apre un file `.json` di tipo `dedalo-aggiornamento`: aggiunge i documenti, segna come superate le versioni precedenti e aggiunge voci alla Cronologia. I PDF indicati nel file, se scelti insieme al `.json`, vengono caricati nell'app. Prima di salvare mostra l'elenco delle modifiche. Il file contiene titoli e link: **non va caricato nel repository**, che è pubblico.

## Notifiche e numero sull'icona

- Nella Chat tocca la **campanella** e consenti le notifiche. Da quel momento l'icona di Dedalo sulla Home mostra il **numero dei messaggi non letti** (anche la scheda *Chat* ha il contatore) e arriva una notifica quando qualcuno scrive mentre l'app è aperta in secondo piano.
- iPhone: serve iOS 16.4 o successivo e l'app **installata sulla Home** (in Safari le notifiche non ci sono). Se le hai rifiutate: *Impostazioni › Notifiche › Dedalo*.
- Il numero si azzera aprendo la Chat.
- Limite: con l'app **chiusa del tutto** il numero si aggiorna alla riapertura. Per ricevere notifiche e numero anche ad app chiusa servono le notifiche push (Firebase Cloud Messaging + una Cloud Function, piano Blaze): è il passo successivo.

## Inviare file nella chat (foto, video, PDF, documenti, archivi…)

Nella Chat la **graffetta** a sinistra del messaggio allega uno o più file di qualsiasi tipo, fino a **2 GB** ciascuno. Sul computer si possono anche trascinare nella chat o incollare.

- I file vengono caricati **originali, byte per byte**: nessuna riduzione di qualità o risoluzione. Per le foto l'app crea in più una piccola anteprima (1280 px) solo per mostrarla nella chat; toccando la foto o «Originale» si apre il file intero.
- Il caricamento riprende da solo se la rete si interrompe un momento; tieni l'app aperta finché la barra arriva al 100% (su iPhone, se l'app va in background il caricamento si ferma).
- Chi ha inviato il file (o un amministratore) può eliminarlo: viene cancellato anche dallo spazio di archiviazione.

**Per attivarlo** (una volta sola) serve Cloud Storage, che dal 2024 richiede il piano **Blaze** (carta collegata, quota gratuita inclusa):
1. Console Firebase › **Aggiorna a Blaze**; poi in console Google Cloud › Fatturazione › *Budget e avvisi* metti un avviso a 1–5 €.
2. **Build › Storage › Inizia** (posizione: se possibile `us-central1`, che ha 5 GB gratuiti; le altre regioni si pagano a GB, pochi centesimi al mese).
3. Scheda **Regole** di Storage: incolla `storage.rules` → **Pubblica**. La prima volta Firebase chiede di consentire a Storage di leggere Firestore (serve per riconoscere i soci): **Consenti**.
4. In `config.js` metti `STORAGE_ENABLED = true` e carica il file aggiornato.
5. Regole di Firestore: se la regola della raccolta `chat` controlla i campi, aggiungi il tipo `file` con i campi `fileName, size, ctype, fileUrl, filePath, thumbUrl, thumbPath, w, h` oltre a `by, name, ts, kind`.

Finché non è attivo, la graffetta avvisa che l'invio file non è ancora abilitato.

## Caricare video e file nell'Archivio e nei Media

Gli amministratori caricano i video dalla scheda **Media › + Aggiungi video** (o da *Archivio › Aggiungi documento*, categoria «Comunicazione e immagine»). Si accetta qualsiasi file fino a **2 GB**, caricato **originale**: tieni l'app aperta finché la percentuale arriva al 100%.
Su iPhone, per non far ridurre il video, sceglilo da **Sfoglia/File**; se lo prendi dalla Libreria foto tocca **Opzioni** e scegli **Attuale** (non «Più compatibile»), quando l'opzione compare.

## Limiti attuali

- Niente notifiche push ad app chiusa (si possono aggiungere con Firebase Cloud Messaging: iOS le consente alle app installate sulla Home).
- Non è un'app dell'App Store: per pubblicarla lì servono un Mac con Xcode e l'account Apple Developer (99 €/anno); questa stessa app può essere impacchettata in seguito con Capacitor.
