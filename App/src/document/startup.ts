import { NEW_SCREEN, createState } from "./useDocument";
import type { DocumentState } from "./useDocument";

/** 閉じる瞬間の控えに、自動保存済みのファイルの参照を補う */
export function mergeSnapshot(
  draft: DocumentState | null,
  snapshot: Omit<DocumentState, "fileRef">,
): DocumentState {
  const sameFile = draft !== null && draft.name === snapshot.name;
  return { ...snapshot, fileRef: sameFile ? draft.fileRef : null };
}

/** 起動時に表示する内容を決める。recoverable は、復元するか確認する内容 */
export function decideStartup(options: {
  draft: DocumentState | null;
  startup: "restore" | "new";
  /** 自動保存を担当するタブか */
  primary: boolean;
  sample: string;
}): { initial: DocumentState; recoverable: DocumentState | null } {
  const { draft, startup, primary, sample } = options;
  const blank = createState(NEW_SCREEN);
  if (!primary) return { initial: blank, recoverable: null };
  if (!draft) return { initial: createState(sample), recoverable: null };
  if (startup === "restore") return { initial: draft, recoverable: null };
  return { initial: blank, recoverable: draft.code === draft.savedCode ? null : draft };
}
