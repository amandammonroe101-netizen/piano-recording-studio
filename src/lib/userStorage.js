/* ─────────────────────────────────────────────────────────────
   userStorage.js — local stand-in for the original Firebase Storage
   blob helper.

   The original uploaded audio blobs to Firebase Storage and returned
   a download URL. With no backend, we keep audio inline as `data:`
   URLs (exactly the fallback path the original used when Storage was
   unreachable). Recordings still play back fine — <audio src> and
   fetch() both handle data URLs natively.

   Same public surface as the original so the verbatim services
   (songService, studioProjectService, stemsLibrary, …) import it
   unchanged.
   ───────────────────────────────────────────────────────────── */

export const INLINE_BLOB_MAX = 700 * 1024;

/** "data:audio/webm;base64,XXXX" → Blob (or null if not a data URL). */
export function dataUrlToBlob(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null;
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return null;
  const meta = dataUrl.slice(5, commaIdx);
  const data = dataUrl.slice(commaIdx + 1);
  const isBase64 = meta.endsWith(';base64');
  const contentType = (isBase64 ? meta.slice(0, -7) : meta) || 'application/octet-stream';
  if (isBase64) {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: contentType });
  }
  return new Blob([decodeURIComponent(data)], { type: contentType });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error || new Error('Failed to read blob.'));
    r.readAsDataURL(blob);
  });
}

const estimateBytes = (dataUrl) => {
  const comma = (dataUrl || '').indexOf(',');
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : '';
  return Math.round(b64.length * 0.75);
};

/** Keep the blob inline as a data URL. Mirrors the original return shape;
 *  `path` is empty because there's no Storage object to reference. */
export async function uploadBlob(uid, collection, blob, opts = {}) {
  if (!blob) throw new Error('Cannot upload: empty blob.');
  const contentType = opts.contentType || blob.type || 'application/octet-stream';
  const url = await blobToDataUrl(blob);
  return { url, path: '', size: blob.size, contentType, inline: true };
}

export async function uploadDataUrl(uid, collection, dataUrl, opts = {}) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    throw new Error('Input is not a valid data URL.');
  }
  return { url: dataUrl, path: '', size: estimateBytes(dataUrl), contentType: '', inline: true };
}

/** No Storage object to delete in standalone mode. */
export async function deleteBlobAtPath(_path) {
  /* no-op */
}

/** Data URLs are self-contained, so the "path" is already the URL. */
export async function getDownloadUrlFromPath(path) {
  return path || null;
}
