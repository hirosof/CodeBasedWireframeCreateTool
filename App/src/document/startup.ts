import { newFileCode } from "../core/newFile";
import { createSession, isUnsaved } from "./useDocument";
import type { DocumentState, Session } from "./useDocument";

/** 1.6.0 までの、起動したときの最小の画面 */
export const OLD_BLANK = newFileCode({
  project: null,
  screen: { name: "無題", size: { device: "desktop" }, frame: null },
});

type Snapshot = Omit<DocumentState, "fileRef">;

/** 閉じる瞬間の控え。自動保存した後に変わったファイルだけが、内容を持つ */
export interface SessionSnapshot {
  /** 並び順のままの、すべてのファイルの番号 */
  order: number[];
  active: number;
  changed: { id: number; state: Snapshot }[];
}

/** 閉じる瞬間の控えに、自動保存済みのファイルの参照を補う */
function mergeState(draft: DocumentState | null, snapshot: Snapshot): DocumentState {
  const sameFile = draft !== null && draft.name === snapshot.name;
  return { ...snapshot, fileRef: sameFile ? draft.fileRef : null };
}

/** 自動保存の内容に、閉じる瞬間の控えを合わせる。ファイルをすべて閉じていれば null */
function mergeSession(saved: Session | null, { order, active, changed }: SessionSnapshot): Session | null {
  const states = new Map(saved?.files.map(({ id, state }) => [id, state]));
  for (const { id, state } of changed) states.set(id, mergeState(states.get(id) ?? null, state));
  const files = order.flatMap((id) => {
    const state = states.get(id);
    return state ? [{ id, state }] : [];
  });
  return files.length > 0 ? { files, active } : null;
}

/**
 * 残っている記録から、前回の続きを組み立てる。なければ null。
 * 1.6.0 までは、1つのファイルだけを draft に、その控えを番号のない形で残していた。
 * 新しい形の後に古い版を使うと両方が残るため、どちらも失わないよう、別のファイルとして加える。
 */
export function restoreSession(stored: {
  session: Session | null;
  draft: DocumentState | null;
  snapshot: SessionSnapshot | Snapshot | null;
}): Session | null {
  const { snapshot } = stored;
  let { session, draft } = stored;
  if (snapshot && "order" in snapshot) session = mergeSession(session, snapshot);
  else if (snapshot) draft = mergeState(draft, snapshot);
  // 何も書いていない最小の画面は、引き継いでも意味がない
  const blank = draft?.name === null && draft.code === OLD_BLANK && !isUnsaved(draft);
  if (!draft || blank) return session;
  if (!session) return createSession(draft);
  const id = Math.max(...session.files.map((file) => file.id)) + 1;
  return { files: [...session.files, { id, state: draft }], active: id };
}

/** 起動時に表示する内容を決める。recoverable は、復元するか確認する内容 */
export function decideStartup(options: {
  stored: Session | null;
  startup: "restore" | "new";
  /** 自動保存を担当するタブか */
  primary: boolean;
}): { initial: Session; recoverable: Session | null } {
  const { stored, startup, primary } = options;
  const empty: Session = { files: [], active: 0 };
  if (!primary || !stored) return { initial: empty, recoverable: null };
  if (startup === "restore") return { initial: stored, recoverable: null };
  const files = stored.files.filter(({ state }) => isUnsaved(state));
  return { initial: empty, recoverable: files.length > 0 ? { ...stored, files } : null };
}
