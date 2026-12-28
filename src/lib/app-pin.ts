import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/browser-client";

export const PIN_LENGTH = 4;
export const PIN_MAX_ATTEMPTS = 5;
export const PIN_LOCKOUT_MS = 30_000;
const PBKDF2_ITERATIONS = 100_000;
const HASH_PREFIX = "pbkdf2-v1";

export const PIN_LOCK_EVENT = "deeph1x:pin-lock";
export const PIN_CHANGED_EVENT = "deeph1x:pin-changed";

export interface LocalPinRecord {
  enabled: boolean;
  hash: string | null;
  updatedAt: string | null;
  syncedAt: string | null;
  failedAttempts: number;
  lockedUntil: number | null;
}

const DEFAULT_RECORD: LocalPinRecord = {
  enabled: false,
  hash: null,
  updatedAt: null,
  syncedAt: null,
  failedAttempts: 0,
  lockedUntil: null,
};

function storageKey(userId: string): string {
  return `deeph1x-pin:${userId}`;
}

function sessionKey(userId: string): string {
  return `deeph1x-pin-unlocked:${userId}`;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex: string): Uint8Array | null {
  if (hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function isValidPinFormat(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

async function derivePbkdf2Hex(
  pin: string,
  salt: Uint8Array,
  iterations: number
): Promise<string> {
  if (typeof globalThis === "undefined" || !globalThis.crypto?.subtle) {
    throw new Error("Secure cryptography is unavailable in this browser.");
  }
  const encoder = new TextEncoder();
  const baseKey = await globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const saltBuffer = salt.buffer.slice(salt.byteOffset, salt.byteOffset + salt.byteLength) as ArrayBuffer;
  const bits = await globalThis.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBuffer, iterations, hash: "SHA-256" },
    baseKey,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

export async function hashPin(pin: string): Promise<string> {
  if (!isValidPinFormat(pin)) {
    throw new Error("PIN must be exactly 4 digits.");
  }
  if (typeof globalThis === "undefined" || !globalThis.crypto?.getRandomValues) {
    throw new Error("Secure random generator is unavailable in this browser.");
  }
  const salt = new Uint8Array(16);
  globalThis.crypto.getRandomValues(salt);
  const derivedHex = await derivePbkdf2Hex(pin, salt, PBKDF2_ITERATIONS);
  return `${HASH_PREFIX}:${PBKDF2_ITERATIONS}:${bytesToHex(salt)}:${derivedHex}`;
}

export async function verifyPinHash(pin: string, storedHash: string | null): Promise<boolean> {
  if (!storedHash || !isValidPinFormat(pin)) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 4 || parts[0] !== HASH_PREFIX) return false;
  const iterations = Number.parseInt(parts[1], 10);
  if (!Number.isFinite(iterations) || iterations < 10_000 || iterations > 500_000) return false;
  const salt = hexToBytes(parts[2]);
  if (!salt || salt.length < 8) return false;
  const derivedHex = await derivePbkdf2Hex(pin, salt, iterations);
  return constantTimeEqualHex(derivedHex, parts[3]);
}

export function readLocalPin(userId: string): LocalPinRecord {
  if (typeof window === "undefined" || !userId) return { ...DEFAULT_RECORD };
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return { ...DEFAULT_RECORD };
    const parsed = JSON.parse(raw) as Partial<LocalPinRecord>;
    return {
      enabled: Boolean(parsed.enabled && parsed.hash),
      hash: typeof parsed.hash === "string" ? parsed.hash : null,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
      syncedAt: typeof parsed.syncedAt === "string" ? parsed.syncedAt : null,
      failedAttempts: typeof parsed.failedAttempts === "number" ? parsed.failedAttempts : 0,
      lockedUntil: typeof parsed.lockedUntil === "number" ? parsed.lockedUntil : null,
    };
  } catch {
    return { ...DEFAULT_RECORD };
  }
}

export function writeLocalPin(userId: string, record: LocalPinRecord): void {
  if (typeof window === "undefined" || !userId) return;
  window.localStorage.setItem(storageKey(userId), JSON.stringify(record));
  window.dispatchEvent(new CustomEvent(PIN_CHANGED_EVENT, { detail: { userId } }));
}

export function clearLocalPin(userId: string): void {
  if (typeof window === "undefined" || !userId) return;
  window.localStorage.removeItem(storageKey(userId));
  window.sessionStorage.removeItem(sessionKey(userId));
  window.dispatchEvent(new CustomEvent(PIN_CHANGED_EVENT, { detail: { userId } }));
}

export function isPinSessionUnlocked(userId: string): boolean {
  if (typeof window === "undefined" || !userId) return false;
  return window.sessionStorage.getItem(sessionKey(userId)) === "1";
}

export function markPinSessionUnlocked(userId: string): void {
  if (typeof window === "undefined" || !userId) return;
  window.sessionStorage.setItem(sessionKey(userId), "1");
}

export function lockPinSession(userId: string): void {
  if (typeof window === "undefined" || !userId) return;
  window.sessionStorage.removeItem(sessionKey(userId));
  window.dispatchEvent(new CustomEvent(PIN_LOCK_EVENT, { detail: { userId } }));
}

export function recordFailedPinAttempt(userId: string): LocalPinRecord {
  const current = readLocalPin(userId);
  const failedAttempts = current.failedAttempts + 1;
  const lockedUntil =
    failedAttempts >= PIN_MAX_ATTEMPTS ? Date.now() + PIN_LOCKOUT_MS : current.lockedUntil;
  const next: LocalPinRecord = {
    ...current,
    failedAttempts: failedAttempts >= PIN_MAX_ATTEMPTS ? 0 : failedAttempts,
    lockedUntil,
  };
  writeLocalPin(userId, next);
  return next;
}

export function clearPinFailures(userId: string): LocalPinRecord {
  const current = readLocalPin(userId);
  const next: LocalPinRecord = { ...current, failedAttempts: 0, lockedUntil: null };
  writeLocalPin(userId, next);
  return next;
}

export async function loadPinPrefFromCloudOnce(userId: string): Promise<LocalPinRecord> {
  const local = readLocalPin(userId);
  if (local.syncedAt || !isSupabaseConfigured() || !userId) {
    return local;
  }
  try {
    const client = getSupabaseBrowserClient();
    const { data, error } = await client
      .from("user_security_prefs")
      .select("pin_hash, pin_enabled, pin_updated_at")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) return local;
    const nowIso = new Date().toISOString();
    const next: LocalPinRecord = {
      enabled: Boolean(data?.pin_enabled && data?.pin_hash),
      hash: typeof data?.pin_hash === "string" ? data.pin_hash : null,
      updatedAt: typeof data?.pin_updated_at === "string" ? data.pin_updated_at : null,
      syncedAt: nowIso,
      failedAttempts: 0,
      lockedUntil: null,
    };
    writeLocalPin(userId, next);
    return next;
  } catch {
    return local;
  }
}

export async function savePinToCloudAndLocal(
  userId: string,
  pin: string
): Promise<{ cloudSynced: boolean; record: LocalPinRecord }> {
  const hash = await hashPin(pin);
  const nowIso = new Date().toISOString();
  let cloudSynced = false;

  if (isSupabaseConfigured()) {
    try {
      const client = getSupabaseBrowserClient();
      const { error } = await client.from("user_security_prefs").upsert(
        {
          user_id: userId,
          pin_hash: hash,
          pin_enabled: true,
          pin_updated_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: "user_id" }
      );
      if (!error) cloudSynced = true;
    } catch {
      /* keep local PIN working even offline */
    }
  }

  const record: LocalPinRecord = {
    enabled: true,
    hash,
    updatedAt: nowIso,
    syncedAt: cloudSynced ? nowIso : null,
    failedAttempts: 0,
    lockedUntil: null,
  };
  writeLocalPin(userId, record);
  markPinSessionUnlocked(userId);
  return { cloudSynced, record };
}

export async function disablePinCloudAndLocal(userId: string): Promise<{ cloudSynced: boolean }> {
  const nowIso = new Date().toISOString();
  let cloudSynced = false;

  if (isSupabaseConfigured()) {
    try {
      const client = getSupabaseBrowserClient();
      const { error } = await client.from("user_security_prefs").upsert(
        {
          user_id: userId,
          pin_hash: null,
          pin_enabled: false,
          pin_updated_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: "user_id" }
      );
      if (!error) cloudSynced = true;
    } catch {
      /* disable locally regardless */
    }
  }

  const record: LocalPinRecord = {
    enabled: false,
    hash: null,
    updatedAt: nowIso,
    syncedAt: cloudSynced ? nowIso : null,
    failedAttempts: 0,
    lockedUntil: null,
  };
  writeLocalPin(userId, record);
  markPinSessionUnlocked(userId);
  return { cloudSynced };
}
