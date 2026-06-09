/* ─────────────────────────────────────────────────────────────
   firebase.js — local stand-in for the original Firebase bootstrap.

   This standalone app has no backend. Instead of initializing real
   Firebase, we export:
     - `db`   : an opaque handle the fake `firebase/firestore` accepts
     - `auth` : an object with a fixed local `currentUser`, so the
                verbatim service shims (which read auth.currentUser.uid)
                keep working
     - `storage` / `firebaseConfigured` : kept for API parity

   Everything persists to the browser's localStorage. See
   src/fake/firestore.js (aliased to `firebase/firestore` in
   vite.config.js).
   ───────────────────────────────────────────────────────────── */

export const LOCAL_UID = 'local-musician';

export const db = { __fakeDb: true };

export const auth = {
  currentUser: { uid: LOCAL_UID, displayName: 'Local Musician', email: 'local@studio.app' },
};

// No Firebase Storage in standalone mode — userStorage.js inlines audio
// as data URLs instead, so nothing here needs to be truthy.
export const storage = null;

// Signals "ready" to any code that gates on configuration.
export const firebaseConfigured = true;

export const app = null;
