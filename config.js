// ============================================================
//  DEDALO · Archivio riservato — configurazione
//  Incolla qui i dati del tuo progetto Firebase
//  (Console Firebase › Impostazioni progetto › Le tue app › App web › Config)
// ============================================================
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCC7qdyEHTa8ehvqmMHeYlopIftD7WoSYU",
  authDomain: "dedalo-archivio.firebaseapp.com",
  projectId: "dedalo-archivio",
  storageBucket: "dedalo-archivio.firebasestorage.app",
  messagingSenderId: "266027277205",
  appId: "1:266027277205:web:11dcca3aff7c35c3a2749c"
};

// Email del Presidente: è sempre amministratore.
// DEVE essere identica a quella scritta in firestore.rules e storage.rules.
export const OWNER_EMAIL = "dario-trainer@tiscali.it";

// false = i file si collegano da Google Drive (gratis, piano Spark).
// true  = si possono anche caricare file nell'app (richiede piano Blaze + Storage attivato).
export const STORAGE_ENABLED = false;
