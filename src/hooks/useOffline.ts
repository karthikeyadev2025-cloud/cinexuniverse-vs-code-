/**
 * CINEX Universe — Offline Mode + IndexedDB Cache
 * Caches project data locally so the app works on set with no internet
 */
import { useEffect, useState, useCallback } from 'react';

const DB_NAME = 'cinex_offline';
const DB_VERSION = 1;
const STORES = ['scripts', 'storyboard_frames', 'stripboard_scenes', 'call_sheets', 'budgets', 'pending_writes'];

let db: IDBDatabase | null = null;

async function getDB(): Promise<IDBDatabase> {
  if (db) return db;
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const d = (e.target as IDBOpenDBRequest).result;
      STORES.forEach(store => {
        if (!d.objectStoreNames.contains(store)) {
          d.createObjectStore(store, { keyPath: 'id' });
        }
      });
    };
    req.onsuccess = () => { db = req.result; resolve(db); };
    req.onerror = () => reject(req.error);
  });
}

export async function cacheToLocal(store: string, data: unknown[]): Promise<void> {
  try {
    const d = await getDB();
    const tx = d.transaction(store, 'readwrite');
    const s = tx.objectStore(store);
    (data as { id: string }[]).forEach(item => s.put(item));
  } catch (e) {
    console.warn('Offline cache write failed:', e);
  }
}

export async function readFromLocal(store: string): Promise<unknown[]> {
  try {
    const d = await getDB();
    return new Promise((resolve, reject) => {
      const tx = d.transaction(store, 'readonly');
      const req = tx.objectStore(store).getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function queueWrite(table: string, operation: 'insert' | 'update' | 'delete', data: unknown): Promise<void> {
  try {
    const d = await getDB();
    const tx = d.transaction('pending_writes', 'readwrite');
    tx.objectStore('pending_writes').put({
      id: `${Date.now()}_${Math.random()}`,
      table, operation, data,
      queued_at: new Date().toISOString(),
    });
  } catch (e) {
    console.warn('Queue write failed:', e);
  }
}

// Service Worker registration for offline support
export async function registerServiceWorker(): Promise<void> {
  if ('serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register('/sw.js');
      console.log('CINEX offline worker registered');
    } catch (e) {
      console.warn('SW registration failed:', e);
    }
  }
}

// Hook
export function useOffline() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  const checkPending = useCallback(async () => {
    const pending = await readFromLocal('pending_writes');
    setPendingCount(pending.length);
  }, []);

  useEffect(() => { checkPending(); }, [isOnline, checkPending]);

  return { isOnline, pendingCount, checkPending };
}
