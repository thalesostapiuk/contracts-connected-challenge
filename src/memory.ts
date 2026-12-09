// What is remembered between visits: the last contracts used, and how each standard contract was set up.
// It lives in this browser on this computer only. There is no server and no account behind it, and signing
// out clears all of it. Storage that fails (a private window) must never stop the work, so every call is guarded.
import type { Sent } from './engine/checks';
import type { BlankKind } from './engine/types';

const DB = 'first-contract';
const FILES = 'files';
/** Everything kept in local storage starts with this, so signing out can find all of it. */
const OURS = 'first-contract.';
const STANDARD = `${OURS}standard.`;
const PARTIES = `${OURS}parties`;
const SENT = `${OURS}sent`;
/** How many contracts are kept. The upload step lists the newest three that are not already added. */
const KEEP = 6;

export interface SavedStandard {
  savedOn: string;
  /** Renames and reclassifications, by catalog code (or by the engine's label when a blank has no code). */
  edits: Record<string, { label?: string; kind?: BlankKind }>;
  review: { email: string; askedOn: string } | null;
  approval: { by: string; on: string } | null;
}

export function loadStandard(key: string): SavedStandard | null {
  try {
    return JSON.parse(localStorage.getItem(STANDARD + key) ?? 'null');
  } catch {
    return null;
  }
}
export function saveStandard(key: string, standard: SavedStandard) {
  try {
    localStorage.setItem(STANDARD + key, JSON.stringify(standard));
  } catch {
    /* not remembered, nothing else changes */
  }
}

export interface RecentFile {
  name: string;
  usedOn: number;
  /** Who the contract is with and on which project, to tell the files apart in the list. */
  about: string;
  bytes: Uint8Array;
}

const done = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
function open(): Promise<IDBDatabase> {
  const request = indexedDB.open(DB, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(FILES, { keyPath: 'name' });
  return done(request);
}

/** The contracts used most recently, newest first. */
export async function recentFiles(): Promise<RecentFile[]> {
  try {
    const all: RecentFile[] = await done((await open()).transaction(FILES).objectStore(FILES).getAll());
    return all.sort((a, b) => b.usedOn - a.usedOn);
  } catch {
    return [];
  }
}

export async function rememberFile(name: string, bytes: Uint8Array, about: string, usedOn = Date.now()) {
  try {
    const store = (await open()).transaction(FILES, 'readwrite').objectStore(FILES);
    await done(store.put({ name, bytes, about, usedOn }));
    for (const old of (await recentFiles()).slice(KEEP)) (await open()).transaction(FILES, 'readwrite').objectStore(FILES).delete(old.name);
  } catch {
    /* not remembered, nothing else changes */
  }
}

/** The subcontractors of the contracts sent from here, newest first: their details by catalog code. */
export function loadParties(): Record<string, string>[] {
  try {
    return JSON.parse(localStorage.getItem(PARTIES) ?? '[]');
  } catch {
    return [];
  }
}
export function rememberParty(party: Record<string, string>, nameKey: string) {
  try {
    const others = loadParties().filter((p) => p[nameKey] !== party[nameKey]);
    localStorage.setItem(PARTIES, JSON.stringify([party, ...others].slice(0, 10)));
  } catch {
    /* not remembered, nothing else changes */
  }
}

/** The contracts sent from here, newest first: each one's number, its project's number and who it went to. */
export function loadSent(): Sent[] {
  try {
    return JSON.parse(localStorage.getItem(SENT) ?? '[]');
  } catch {
    return [];
  }
}
export function rememberSent(contract: Sent) {
  try {
    localStorage.setItem(SENT, JSON.stringify([contract, ...loadSent().filter((s) => s.number !== contract.number)].slice(0, 50)));
  } catch {
    /* not remembered, nothing else changes */
  }
}

/** Signing out: nothing of the session stays in this browser. The light or dark choice is not personal and stays. */
export async function forgetAll() {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(OURS)) localStorage.removeItem(key);
    await done(indexedDB.deleteDatabase(DB));
  } catch {
    /* nothing to clear */
  }
}
