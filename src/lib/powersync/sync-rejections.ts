// Persists writes the server rejected during sync, so a dropped register entry is
// never silent. Kept in localStorage so it survives reloads until acknowledged.
export const REJECTIONS_KEY = "deeph1x-sync-rejections";

export type SyncRejection = {
  table: string;
  op: string;
  id: string;
  code: string;
  at: string; // ISO timestamp
};

type Listener = () => void;
const listeners = new Set<Listener>();

// useSyncExternalStore requires getSnapshot to return the SAME reference while the
// data is unchanged. Parsing JSON on every call returns a new array each time and
// causes an infinite render loop (React #185). Cache by the raw string instead.
let cachedRaw: string | null | undefined = undefined;
let cachedList: SyncRejection[] = [];
const EMPTY_LIST: SyncRejection[] = [];

export function readRejections(): SyncRejection[] {
  if (typeof window === "undefined") return EMPTY_LIST;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(REJECTIONS_KEY);
  } catch {
    return EMPTY_LIST;
  }
  if (raw === cachedRaw) return cachedList;
  cachedRaw = raw;
  try {
    cachedList = raw ? (JSON.parse(raw) as SyncRejection[]) : EMPTY_LIST;
  } catch {
    cachedList = EMPTY_LIST;
  }
  return cachedList;
}

function write(list: SyncRejection[]) {
  window.localStorage.setItem(REJECTIONS_KEY, JSON.stringify(list));
  listeners.forEach((l) => l());
}

export function addRejection(r: Omit<SyncRejection, "at">) {
  write([...readRejections(), { ...r, at: new Date().toISOString() }]);
}

export function clearRejections() {
  write([]);
}

export function subscribeRejections(listener: Listener): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === REJECTIONS_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
