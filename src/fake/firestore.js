/* ─────────────────────────────────────────────────────────────
   fake/firestore.js — a tiny stand-in for the Firebase Firestore SDK,
   backed by the app's local database.

   This is aliased to `firebase/firestore` in vite.config.js so that
   the data-layer files copied verbatim from ministry-hub
   (userStore, _firestoreShim, songService, studioProjectService,
   sharedStudioProjectService, studioShareService, and the Multitrack
   page) run unchanged — they just talk to a local store instead of a
   real Firestore project. No backend, no credentials, fully offline.

   Storage backend:
     - Desktop (Electron): `window.localDB`, an on-disk file database
       (one JSON file per document — see electron/fileDB.cjs). No size
       quota, survives across app restarts, lives in your user-data dir.
     - Browser (plain `npm run dev`): falls back to localStorage so the
       app still runs in a tab for quick development.

   It implements only the subset of the SDK those files use:
     collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
     addDoc, query, where, onSnapshot, serverTimestamp.

   Document path model (both backends):
     "users/local-musician/studio-projects/sp_abc", etc.
   ───────────────────────────────────────────────────────────── */

const PREFIX = 'ffs:'; // localStorage key prefix (browser fallback only)
const keyFor = (path) => PREFIX + path;

/** The on-disk database bridge when running in Electron, else null. */
function ldb() {
  return (typeof window !== 'undefined' && window.localDB) ? window.localDB : null;
}

/* ── in-page change bus (drives onSnapshot) ─────────────────── */
const listeners = new Set();
function notify() {
  listeners.forEach((fn) => {
    try { fn(); } catch { /* listener errors shouldn't break writes */ }
  });
}
// Browser fallback: another tab writing localStorage fires a storage event.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (!e.key || e.key.startsWith(PREFIX)) notify();
  });
}

/* ── backend-agnostic raw primitives ────────────────────────── */
function rawGet(path) {
  const d = ldb();
  return d ? d.get(path) : localStorage.getItem(keyFor(path));
}
function rawSet(path, str) {
  const d = ldb();
  if (d) d.set(path, str);
  else localStorage.setItem(keyFor(path), str);
}
function rawDelete(path) {
  const d = ldb();
  if (d) d.delete(path);
  else localStorage.removeItem(keyFor(path));
}
/** Every stored document path. */
function rawPaths() {
  const d = ldb();
  if (d) return d.list();
  const out = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(PREFIX)) out.push(k.slice(PREFIX.length));
  }
  return out;
}

/* ── low-level read/write ───────────────────────────────────── */
function readDoc(path) {
  try {
    const raw = rawGet(path);
    return raw == null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}
function writeDoc(path, data) {
  try {
    rawSet(path, JSON.stringify(data));
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[local-db] write failed:', err);
    throw err;
  }
  notify();
}
function removeDoc(path) {
  rawDelete(path);
  notify();
}
/** All doc paths that sit directly under `collPath` (one extra segment). */
function listCollection(collPath) {
  const base = collPath + '/';
  const out = [];
  for (const path of rawPaths()) {
    if (!path.startsWith(base)) continue;
    const rest = path.slice(base.length);
    if (rest.includes('/')) continue; // deeper subcollection doc — skip
    out.push({ id: rest, path });
  }
  return out;
}

/* ── refs ───────────────────────────────────────────────────── */
const isColl = (x) => x && x.__t === 'col';
const isDoc  = (x) => x && x.__t === 'doc';

export function doc(parent, ...segs) {
  let path;
  if (isColl(parent)) {
    const id = segs[0] || randomId();
    path = parent.path + '/' + id;
  } else {
    // parent is the db handle; segments form the full path
    path = segs.join('/');
  }
  const id = path.slice(path.lastIndexOf('/') + 1);
  return { __t: 'doc', path, id };
}

export function collection(parent, ...segs) {
  const path = isDoc(parent) ? parent.path + '/' + segs.join('/') : segs.join('/');
  return { __t: 'col', path };
}

/* ── snapshots ──────────────────────────────────────────────── */
function docSnapshot(ref) {
  const data = readDoc(ref.path);
  const exists = data != null;
  return {
    id: ref.id,
    exists: () => exists,
    data: () => (exists ? data : undefined),
  };
}
function querySnapshot(refs) {
  const docs = refs.map((r) => ({
    id: r.id,
    exists: () => true,
    data: () => readDoc(r.path),
  }));
  return {
    docs,
    size: docs.length,
    empty: docs.length === 0,
    forEach: (cb) => docs.forEach(cb),
  };
}

/* ── reads ──────────────────────────────────────────────────── */
export async function getDoc(ref) {
  return docSnapshot(ref);
}
export async function getDocs(target) {
  return querySnapshot(resolveQueryRefs(target));
}

/* ── writes ─────────────────────────────────────────────────── */
export async function setDoc(ref, data, opts = {}) {
  const value = serialize(data);
  if (opts && opts.merge) {
    const cur = readDoc(ref.path) || {};
    writeDoc(ref.path, { ...cur, ...value });
  } else {
    writeDoc(ref.path, value);
  }
}
export async function updateDoc(ref, patch) {
  const cur = readDoc(ref.path);
  if (cur == null) {
    const err = new Error('No document to update: ' + ref.path);
    err.code = 'not-found';
    throw err;
  }
  writeDoc(ref.path, { ...cur, ...serialize(patch) });
}
export async function deleteDoc(ref) {
  removeDoc(ref.path);
}
export async function addDoc(collRef, data) {
  const ref = doc(collRef, randomId());
  await setDoc(ref, data);
  return ref;
}

/* ── queries ────────────────────────────────────────────────── */
export function query(collRef, ...constraints) {
  return { __t: 'query', path: collRef.path, constraints: constraints.filter(Boolean) };
}
export function where(field, op, value) {
  return { __t: 'where', field, op, value };
}

function resolveQueryRefs(target) {
  if (isColl(target)) return listCollection(target.path);
  if (target && target.__t === 'query') {
    let refs = listCollection(target.path);
    for (const c of target.constraints) {
      if (c.__t !== 'where') continue;
      refs = refs.filter((r) => {
        const d = readDoc(r.path) || {};
        const v = d[c.field];
        if (c.op === 'array-contains') return Array.isArray(v) && v.includes(c.value);
        if (c.op === '==') return v === c.value;
        if (c.op === 'in') return Array.isArray(c.value) && c.value.includes(v);
        if (c.op === 'array-contains-any') {
          return Array.isArray(v) && Array.isArray(c.value) && v.some((x) => c.value.includes(x));
        }
        return true;
      });
    }
    return refs;
  }
  return [];
}

/* ── onSnapshot ─────────────────────────────────────────────── */
export function onSnapshot(target, onNext, onError) {
  // The SDK allows (ref, observer) or (ref, onNext, onError).
  const next = typeof onNext === 'function' ? onNext : onNext?.next;
  const err  = typeof onError === 'function' ? onError : onNext?.error;

  const emit = () => {
    try {
      if (isDoc(target)) next(docSnapshot(target));
      else next(querySnapshot(resolveQueryRefs(target)));
    } catch (e) {
      if (err) err(e);
    }
  };

  emit();                 // fire immediately, like Firestore's local cache
  listeners.add(emit);
  return () => listeners.delete(emit);
}

/* ── misc ───────────────────────────────────────────────────── */
export function serverTimestamp() {
  // Real Firestore returns a sentinel resolved server-side; the verbatim
  // code only ever stores this and reads other fields, so an ISO string
  // is a safe, serializable stand-in.
  return new Date().toISOString();
}

function randomId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

/** Deep-clone through JSON so we never persist live references and any
 *  stray sentinels are dropped. */
function serialize(data) {
  return JSON.parse(JSON.stringify(data ?? {}));
}

// A few extra exports some code paths reference; harmless no-ops/aliases.
export const getFirestore = () => ({ __fakeDb: true });
export default {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
  addDoc, query, where, onSnapshot, serverTimestamp, getFirestore,
};
