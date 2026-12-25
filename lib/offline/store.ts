"use client";

export type OfflineDraftType =
  | "manufacturing_request_draft"
  | "support_ticket_draft"
  | "order_note_draft";

export type OfflineDraftStatus =
  | "saved_local"
  | "waiting"
  | "syncing"
  | "synced"
  | "failed"
  | "needs_review";

export type OfflineDraftItem = {
  id: string;
  idempotencyKey: string;
  userId: string;
  type: OfflineDraftType;
  title: string;
  payload: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  status: OfflineDraftStatus;
  attempts: number;
  lastError?: string;
  serverRef?: string;
};

export type NetworkQuality = "online" | "weak" | "offline";

const DB_NAME = "madar-offline-db";
const DB_VERSION = 1;
const STORE_NAME = "drafts";
const FALLBACK_QUEUE_KEY = "madar-offline-drafts-v1";
const DATA_SAVER_KEY = "madar-data-saver";
const EVENT_NAME = "madar:offline-change";

type NetworkInformationLike = {
  effectiveType?: string;
  saveData?: boolean;
  downlink?: number;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
};

export function getNetworkConnection(): NetworkInformationLike | null {
  if (typeof navigator === "undefined") return null;
  const nav = navigator as Navigator & {
    connection?: NetworkInformationLike;
    mozConnection?: NetworkInformationLike;
    webkitConnection?: NetworkInformationLike;
  };
  return nav.connection ?? nav.mozConnection ?? nav.webkitConnection ?? null;
}

export function detectNetworkQuality(): NetworkQuality {
  if (typeof navigator === "undefined") return "online";
  if (!navigator.onLine) return "offline";
  const conn = getNetworkConnection();
  if (!conn) return "online";
  if (
    conn.saveData ||
    conn.effectiveType === "slow-2g" ||
    conn.effectiveType === "2g" ||
    conn.effectiveType === "3g" ||
    (typeof conn.downlink === "number" && conn.downlink > 0 && conn.downlink < 1.5)
  ) {
    return "weak";
  }
  return "online";
}

export function getDataSaverEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const saved = window.localStorage.getItem(DATA_SAVER_KEY);
    if (saved === "1") return true;
    if (saved === "0") return false;
  } catch {
    // Storage unavailable; fall back to browser hint.
  }
  const conn = getNetworkConnection();
  return Boolean(conn?.saveData);
}

export function applyDataSaverAttribute(enabled: boolean): void {
  if (typeof document === "undefined") return;
  if (enabled) {
    document.documentElement.dataset.dataSaver = "true";
  } else {
    delete document.documentElement.dataset.dataSaver;
  }
}

export function setDataSaverEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DATA_SAVER_KEY, enabled ? "1" : "0");
  } catch {
    // Ignore storage quota/privacy mode errors.
  }
  applyDataSaverAttribute(enabled);
  emitOfflineChange();
}

export function emitOfflineChange(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

export function onOfflineChange(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `mdr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      resolve(null);
      return;
    }
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readFallback(): OfflineDraftItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(FALLBACK_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineDraftItem[]) : [];
  } catch {
    return [];
  }
}

function writeFallback(items: OfflineDraftItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FALLBACK_QUEUE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors safely.
  }
}

export async function listOfflineDrafts(
  userId?: string,
): Promise<OfflineDraftItem[]> {
  const db = await openDb();
  let items: OfflineDraftItem[] = [];

  if (db) {
    items = await new Promise<OfflineDraftItem[]>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readonly");
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () =>
          resolve(Array.isArray(req.result) ? (req.result as OfflineDraftItem[]) : []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
    db.close();
  } else {
    items = readFallback();
  }

  const filtered = userId ? items.filter((item) => item.userId === userId) : items;
  return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function putDraft(item: OfflineDraftItem): Promise<void> {
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    db.close();
  } else {
    const items = readFallback().filter((entry) => entry.id !== item.id);
    items.unshift(item);
    writeFallback(items);
  }
  emitOfflineChange();
}

export async function deleteOfflineDraft(id: string): Promise<void> {
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    db.close();
  } else {
    writeFallback(readFallback().filter((entry) => entry.id !== id));
  }
  emitOfflineChange();
}

/**
 * Queues ONLY low-risk draft records locally.
 * Critical financial, payment, approval, or admin mutations MUST NOT use this queue.
 */
export async function queueOfflineDraft(input: {
  userId: string;
  type: OfflineDraftType;
  title: string;
  payload: Record<string, unknown>;
}): Promise<OfflineDraftItem> {
  const now = new Date().toISOString();
  const id = generateId();
  const online = typeof navigator !== "undefined" ? navigator.onLine : false;
  const item: OfflineDraftItem = {
    id,
    idempotencyKey: `draft-${id}`,
    userId: input.userId,
    type: input.type,
    title: input.title.trim().slice(0, 120),
    payload: input.payload,
    createdAt: now,
    updatedAt: now,
    status: online ? "waiting" : "saved_local",
    attempts: 0,
  };
  await putDraft(item);
  return item;
}

type SyncApiResult = {
  id: string;
  status: "synced" | "needs_review" | "failed";
  serverRef?: string;
  error?: string;
};

export async function syncOfflineDrafts(): Promise<{
  synced: number;
  failed: number;
  needsReview: number;
  requiresAuth: boolean;
}> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { synced: 0, failed: 0, needsReview: 0, requiresAuth: false };
  }

  const all = await listOfflineDrafts();
  const pending = all.filter(
    (item) =>
      item.status === "saved_local" ||
      item.status === "waiting" ||
      item.status === "failed",
  );

  if (pending.length === 0) {
    return { synced: 0, failed: 0, needsReview: 0, requiresAuth: false };
  }

  for (const item of pending) {
    await putDraft({
      ...item,
      status: "syncing",
      updatedAt: new Date().toISOString(),
    });
  }

  try {
    const res = await fetch("/api/offline/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: pending.slice(0, 20).map((item) => ({
          id: item.id,
          idempotencyKey: item.idempotencyKey,
          type: item.type,
          payload: item.payload,
        })),
      }),
    });

    if (res.status === 401) {
      for (const item of pending) {
        await putDraft({
          ...item,
          status: "waiting",
          lastError: "يرجى تسجيل الدخول لإتمام المزامنة",
          updatedAt: new Date().toISOString(),
        });
      }
      return { synced: 0, failed: 0, needsReview: 0, requiresAuth: true };
    }

    if (!res.ok) {
      for (const item of pending) {
        await putDraft({
          ...item,
          status: "failed",
          attempts: item.attempts + 1,
          lastError: `HTTP ${res.status}`,
          updatedAt: new Date().toISOString(),
        });
      }
      return {
        synced: 0,
        failed: pending.length,
        needsReview: 0,
        requiresAuth: false,
      };
    }

    const data = (await res.json()) as { results?: SyncApiResult[] };
    const resultMap = new Map(
      (data.results ?? []).map((result) => [result.id, result]),
    );

    let synced = 0;
    let failed = 0;
    let needsReview = 0;

    for (const item of pending) {
      const outcome = resultMap.get(item.id);
      if (!outcome) {
        await putDraft({
          ...item,
          status: "waiting",
          updatedAt: new Date().toISOString(),
        });
        continue;
      }

      if (outcome.status === "synced") synced += 1;
      else if (outcome.status === "needs_review") needsReview += 1;
      else failed += 1;

      await putDraft({
        ...item,
        status: outcome.status,
        attempts: item.attempts + 1,
        serverRef: outcome.serverRef,
        lastError: outcome.error,
        updatedAt: new Date().toISOString(),
      });
    }

    return { synced, failed, needsReview, requiresAuth: false };
  } catch {
    for (const item of pending) {
      await putDraft({
        ...item,
        status: "failed",
        attempts: item.attempts + 1,
        lastError: "تعذر الوصول إلى الخادم",
        updatedAt: new Date().toISOString(),
      });
    }
    return {
      synced: 0,
      failed: pending.length,
      needsReview: 0,
      requiresAuth: false,
    };
  }
}

/**
 * Clears all locally persisted private offline drafts and notifies the Service Worker
 * to purge any non-static runtime caches. Always invoke on logout.
 */
export async function clearPrivateOfflineData(): Promise<void> {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(FALLBACK_QUEUE_KEY);
  } catch {
    // ignore
  }

  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    db.close();
  }

  try {
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: "CLEAR_USER_CACHE",
      });
    }
  } catch {
    // ignore
  }

  emitOfflineChange();
}
