import { restoreSession } from "../document/startup";
import type { SessionSnapshot } from "../document/startup";
import type { DocumentState, Session } from "../document/useDocument";

const DB_NAME = "wireframe-editor";
const STORE = "drafts";
/** 1.6.0 までの、1つだけのファイル */
const OLD_KEY = "current";
/** ファイルの並びと、表示していたもの。中身は、書き直す量を減らすため、番号ごとに分けて保存する */
const SESSION_KEY = "session";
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

/** 保存済みの内容。変わっていないファイルを書き直さないために覚える */
let written = new Map<number, DocumentState>();

interface SessionRecord {
  order: number[];
  active: number;
}

/** 前回開いていたファイル。なければ null */
export async function loadSession(): Promise<Session | null> {
  const store = await getStore("readonly");
  const read = <T>(key: IDBValidKey) => request<T | undefined>(store.get(key));
  const [record, draft] = await Promise.all([read<SessionRecord>(SESSION_KEY), read<DocumentState>(OLD_KEY)]);
  const files = [];
  for (const id of record?.order ?? []) {
    const state = await read<DocumentState>(id);
    if (state) files.push({ id, state });
  }
  const snapshot = localStorage.getItem(SNAPSHOT_KEY);
  const session = restoreSession({
    session: record && files.length > 0 ? { files, active: record.active } : null,
    draft: draft ?? null,
    snapshot: snapshot === null ? null : JSON.parse(snapshot),
  });
  // 控えと古い形の記録は、新しい形で保存し終えてから消す
  if (session && (draft || snapshot !== null)) await saveSession(session);
  return session;
}

/** 開いているすべてのファイルを、まとめて保存する。途中で失敗したら、どれも変えない */
export async function saveSession({ files, active }: Session): Promise<void> {
  const store = await getStore("readwrite");
  const finished = new Promise<void>((resolve, reject) => {
    store.transaction.oncomplete = () => resolve();
    store.transaction.onabort = () => reject(store.transaction.error);
  });
  for (const { id, state } of files) if (written.get(id) !== state) store.put(state, id);
  const order = files.map(({ id }) => id);
  store.put({ order, active } satisfies SessionRecord, SESSION_KEY);
  store.delete(OLD_KEY);
  const keys = store.getAllKeys();
  keys.onsuccess = () => {
    for (const key of keys.result) if (typeof key === "number" && !order.includes(key)) store.delete(key);
  };
  await finished;
  written = new Map(files.map(({ id, state }) => [id, state]));
  localStorage.removeItem(SNAPSHOT_KEY);
}

/**
 * ページが閉じる瞬間の控え。IndexedDB への書き込みは完了を待てないため、
 * その場で書ける localStorage を使う。ファイルハンドルは保存できない。
 */
export function saveSnapshot({ files, active }: Session) {
  const changed = files
    .filter(({ id, state }) => written.get(id) !== state)
    .map(({ id, state: { fileRef: _, ...state } }) => ({ id, state }));
  const snapshot: SessionSnapshot = { order: files.map(({ id }) => id), active, changed };
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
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
