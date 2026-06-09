import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'url';

/* The data-layer files were copied verbatim from ministry-hub and import
   from 'firebase/firestore'. We alias that import to a tiny stand-in
   (src/fake/firestore.js) backed by the app's local on-disk database
   (Electron) — or localStorage when run in a plain browser tab. No
   Firebase project or credentials, fully offline.

   `base: './'` makes built asset paths relative so Electron can load the
   app from a file:// URL. */
export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      'firebase/firestore': fileURLToPath(new URL('./src/fake/firestore.js', import.meta.url)),
    },
  },
  server: {
    host: '127.0.0.1', // bind IPv4 so `wait-on tcp:127.0.0.1:5174` resolves
    port: 5174,
    strictPort: true,
  },
});
