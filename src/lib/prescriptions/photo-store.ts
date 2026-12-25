/**
 * Durable local staging for prescription photos.
 *
 * Why: an image can be captured while the pharmacy has no internet (common in
 * small towns), or the upload can time out. In both cases the metadata row is
 * saved immediately, but the bytes must survive a page reload / browser restart
 * so the photo can still reach Supabase Storage later.
 *
 * IndexedDB is used on purpose — it is the only browser store that reliably
 * holds multi-MB blobs (localStorage is ~5 MB and string-only).
 */

const DB_NAME = "deeph1x-photos";
const DB_VERSION = 1;
const STORE = "pending";

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: "id" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  return openDb().then(
    (db) =>
      new Promise<T | null>((resolve) => {
        if (!db) return resolve(null);
        try {
          const transaction = db.transaction(STORE, mode);
          const request = run(transaction.objectStore(STORE));
          request.onsuccess = () => resolve(request.result ?? null);
          request.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      })
  );
}

export interface PendingPhotoRecord {
  id: string;
  blob: Blob;
  file_name: string;
  mime_type: string;
  pharmacy_id: string;
  queued_at: string;
}

/** Stage the photo bytes locally. Returns false when IndexedDB is unavailable. */
export async function putPendingPhoto(record: PendingPhotoRecord): Promise<boolean> {
  const result = await tx("readwrite", (store) => store.put(record) as IDBRequest<IDBValidKey>);
  return result !== null;
}

export async function getPendingPhoto(id: string): Promise<PendingPhotoRecord | null> {
  const rows = await tx<PendingPhotoRecord>("readonly", (store) => store.get(id) as IDBRequest<PendingPhotoRecord>);
  return rows ?? null;
}

export async function deletePendingPhoto(id: string): Promise<void> {
  await tx("readwrite", (store) => store.delete(id) as IDBRequest<undefined>);
}

export async function listPendingPhotoIds(): Promise<string[]> {
  const keys = await tx<IDBValidKey[]>("readonly", (store) => store.getAllKeys() as IDBRequest<IDBValidKey[]>);
  return (keys ?? []).map(String);
}

/** Approximate bytes held locally — used by the pending-upload banner. */
export async function pendingPhotoBytes(): Promise<number> {
  const all = await tx<PendingPhotoRecord[]>("readonly", (store) => store.getAll() as IDBRequest<PendingPhotoRecord[]>);
  return (all ?? []).reduce((sum, r) => sum + (r.blob?.size ?? 0), 0);
}
