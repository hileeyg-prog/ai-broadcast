"use client";
// 작가 기기 안(IndexedDB)에 임시 저장. 서버로 보내기 전까지 밖으로 나가지 않는다.
import type { InputItem } from "./types";
const DB = "ai-broadcast", STORE = "draft";
function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
export async function saveDraft(d: { memo: string; items: InputItem[] }) {
  const db = await open();
  await new Promise<void>((res, rej) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put({ ...d, savedAt: Date.now() }, "current");
    tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
  });
}
export async function loadDraft(): Promise<{ memo: string; items: InputItem[]; savedAt: number } | null> {
  const db = await open();
  return new Promise((res, rej) => {
    const r = db.transaction(STORE).objectStore(STORE).get("current");
    r.onsuccess = () => res(r.result ?? null); r.onerror = () => rej(r.error);
  });
}
export async function clearDraft() {
  const db = await open();
  db.transaction(STORE, "readwrite").objectStore(STORE).delete("current");
}
