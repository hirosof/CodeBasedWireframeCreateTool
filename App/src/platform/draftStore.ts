import { mergeSnapshot } from "../document/startup";
import type { DocumentState } from "../document/useDocument";

const DB_NAME = "wireframe-editor";
const STORE = "drafts";
const KEY = "current";
const SNAPSHOT_KEY = "wireframe-snapshot";

function request<T>(target: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    target.onsuccess = () => resolve(target.result);
    target.onerror = () => reject(target.error);
  });
}

let database: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
  const opening = indexedDB.open(DB_NAME, 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore(STORE);
  return request(opening);
}

async function getStore(mode: IDBTransactionMode) {
  database ??= openDatabase();
  return (await database).transaction(STORE, mode).objectStore(STORE);
}

export async function loadDraft(): Promise<DocumentState | null> {
  const store = await getStore("readonly");
  const draft = (await request<DocumentState | undefined>(store.get(KEY))) ?? null;
  const snapshot = localStorage.getItem(SNAPSHOT_KEY);
  if (snapshot === null) return draft;
  const merged = mergeSnapshot(draft, JSON.parse(snapshot));
  await saveDraft(merged);
  return merged;
}

export async function saveDraft(state: DocumentState): Promise<void> {
  await request((await getStore("readwrite")).put(state, KEY));
  localStorage.removeItem(SNAPSHOT_KEY);
}

/**
 * ページが閉じる瞬間の控え。IndexedDB への書き込みは完了を待てないため、
 * その場で書ける localStorage を使う。ファイルハンドルは保存できない。
 */
export function saveSnapshot(state: DocumentState) {
  const { fileRef: _, ...rest } = state;
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(rest));
  } catch {
    // 容量を超えたときは、直前の自動保存が残る
  }
}

/**
 * 自動保存を担当するタブになる。ほかのタブが担当していれば false。
 * 再読み込みの直後は、前のページが手放すまで少し待つ。
 */
export function acquireAutosave(): Promise<boolean> {
  // https と localhost 以外では使えない。ほかのタブを調べられないため、自動保存を優先する
  if (!navigator.locks) return Promise.resolve(true);
  return new Promise((resolve) => {
    navigator.locks
      .request("wireframe-autosave", { signal: AbortSignal.timeout(500) }, () => {
        resolve(true);
        // 閉じるまで担当を手放さない
        return new Promise(() => {});
      })
      .catch(() => resolve(false));
  });
}
