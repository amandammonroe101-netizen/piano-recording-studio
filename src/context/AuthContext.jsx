/* ─────────────────────────────────────────────────────────────
   AuthContext — local stand-in for the original Firebase Auth wrapper.

   This standalone app has no sign-in. We expose the same context shape
   the rest of the app expects, but with a single, always-signed-in
   local user. All data is scoped to this user's id in localStorage.
   ───────────────────────────────────────────────────────────── */

import { createContext, useContext, useMemo } from 'react';
import { LOCAL_UID } from '../lib/firebase';

const AuthContext = createContext(null);

const LOCAL_USER = {
  uid: LOCAL_UID,
  email: 'local@studio.app',
  displayName: 'Local Musician',
  photoURL: null,
};

export function AuthProvider({ children }) {
  const value = useMemo(
    () => ({
      user: LOCAL_USER,
      loading: false,
      configured: true,
      login: async () => LOCAL_USER,
      register: async () => LOCAL_USER,
      logout: async () => {},
    }),
    []
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
