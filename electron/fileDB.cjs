/* ─────────────────────────────────────────────────────────────
   fileDB.cjs — the app's local, on-disk database.

   Each "document" is stored as its own JSON file inside a single
   database directory (under Electron's userData path). The document's
   logical path (e.g. "users/local-musician/studio-projects/sp_abc")
   is URL-encoded into a flat, safe filename.

   Writes are atomic (write to a temp file, then rename) so a crash
   mid-write can't corrupt an existing document. No native modules,
   no server, no Firebase — just files on the user's disk.
   ───────────────────────────────────────────────────────────── */

const fs = require('fs');
const path = require('path');

let baseDir = null;

function init(dir) {
  baseDir = dir;
  fs.mkdirSync(baseDir, { recursive: true });
  return baseDir;
}

function fileFor(docPath) {
  return path.join(baseDir, encodeURIComponent(docPath) + '.json');
}

/** Read a document's raw JSON string, or null if it doesn't exist. */
function get(docPath) {
  try {
    return fs.readFileSync(fileFor(docPath), 'utf8');
  } catch {
    return null;
  }
}

/** Atomically write a document's raw JSON string. */
function set(docPath, data) {
  const file = fileFor(docPath);
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
  return true;
}

function del(docPath) {
  try { fs.unlinkSync(fileFor(docPath)); } catch { /* already gone */ }
  return true;
}

/** Every stored document's logical path. */
function listAll() {
  try {
    return fs.readdirSync(baseDir)
      .filter((n) => n.endsWith('.json'))
      .map((n) => decodeURIComponent(n.slice(0, -5)));
  } catch {
    return [];
  }
}

function dir() {
  return baseDir;
}

module.exports = { init, get, set, del, listAll, dir };
