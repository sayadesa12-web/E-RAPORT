import type { PersistedAppData } from '../types/erapor';

const DB_NAME = 'erapor_smk_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'primary_state_v2';
const LEGACY_LOCAL_KEY = 'erapor_smk_full_state_v2';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadPersistedState(): Promise<Partial<PersistedAppData> | null> {
  try {
    const db = await openDB();
    const idbData = await new Promise<Partial<PersistedAppData> | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(STATE_KEY);
      getReq.onsuccess = () => resolve((getReq.result as Partial<PersistedAppData>) ?? null);
      getReq.onerror = () => reject(getReq.error);
    });
    if (idbData) return idbData;
  } catch {
    // Fallback to localStorage below
  }

  try {
    const raw = localStorage.getItem(LEGACY_LOCAL_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<PersistedAppData>;
  } catch {
    return null;
  }
}

export async function savePersistedState(data: PersistedAppData): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const putReq = store.put(data, STATE_KEY);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    });
    return;
  } catch {
    // Fallback to localStorage if IndexedDB fails (e.g. strict private browsing)
  }

  try {
    localStorage.setItem(LEGACY_LOCAL_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota exceeded gracefully
  }
}
