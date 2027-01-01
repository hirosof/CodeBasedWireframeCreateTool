import { expect, it } from "vitest";
import { OLD_BLANK, decideStartup, restoreSession } from "./startup";
import { createSession, createState } from "./useDocument";
import type { DocumentState, Session } from "./useDocument";

const saved = createState("保存済み");
const unsaved = { ...createState("前"), code: "未保存" };
const sessionOf = (...states: DocumentState[]): Session => ({
  files: states.map((state, id) => ({ id, state })),
  active: states.length - 1,
});
const codesOf = (session: Session | null) => session && session.files.map(({ state }) => state.code);

it.each([
  ["初回は「新規作成」だけ", null, "restore", true, [], null],
  ["続きを開く", sessionOf(saved, unsaved), "restore", true, ["保存済み", "未保存"], null],
  ["新規で始める", sessionOf(saved), "new", true, [], null],
  ["新規でも、未保存のものだけは確認する", sessionOf(saved, unsaved), "new", true, [], ["未保存"]],
  ["2つ目のタブは続きを開かない", sessionOf(unsaved), "restore", false, [], null],
] as const)("%s", (_, stored, startup, primary, codes, asks) => {
  const result = decideStartup({ stored, startup, primary });
  expect(codesOf(result.initial)).toEqual(codes);
  expect(codesOf(result.recoverable)).toEqual(asks);
});

/** 控えには、ファイルの参照を入れられない */
const withoutRef = ({ fileRef: _, ...state }: DocumentState) => state;
const named = (name: string, code: string) => ({ ...createState(code), name, fileRef: `${name}の参照` });

it("1.6.0 までの記録を、1つ目のファイルとして引き継ぐ", () => {
  const draft = named("a.wfdata", "前");
  const latest = { ...draft, code: "最新" };
  const restore = (old: DocumentState | null, snapshot: DocumentState | null) =>
    restoreSession({ session: null, draft: old, snapshot: snapshot && withoutRef(snapshot) });

  expect(restore(null, null)).toBeNull();
  expect(restore(draft, null)).toEqual(createSession(draft));
  // 同じファイルの参照だけを補う
  expect(restore(draft, latest)).toEqual(createSession(latest));
  expect(restore(draft, { ...latest, name: "b.wfdata" })!.files[0].state.fileRef).toBeNull();
  expect(restore(null, latest)).toEqual(createSession({ ...latest, fileRef: null }));
});

it("閉じる瞬間の控えで、変わったファイル、並び、表示中を合わせる", () => {
  const [a, b, c] = ["a", "b", "c"].map((name) => named(name, name));
  const result = restoreSession({
    session: sessionOf(a, b, c),
    draft: null,
    snapshot: {
      order: [2, 0, 3],
      active: 0,
      changed: [
        { id: 0, state: withoutRef({ ...a, code: "最新" }) },
        { id: 3, state: withoutRef(unsaved) },
      ],
    },
  });
  expect(result).toEqual({
    files: [
      { id: 2, state: c },
      { id: 0, state: { ...a, code: "最新" } },
      { id: 3, state: unsaved },
    ],
    active: 0,
  });
});

it("1.6.0 までの、何も書いていない最小の画面は引き継がない", () => {
  const blank = createState(OLD_BLANK);
  expect(restoreSession({ session: null, draft: blank, snapshot: null })).toBeNull();
  expect(restoreSession({ session: null, draft: { ...blank, code: "書いた" }, snapshot: null })).not.toBeNull();
  // 新しい形では、利用者が作ったものなので残す
  expect(restoreSession({ session: createSession(blank), draft: null, snapshot: null })).not.toBeNull();
});

it("すべて閉じた控えが残っていれば、閉じたファイルは戻さない", () => {
  const snapshot = { order: [], active: 0, changed: [] };
  expect(restoreSession({ session: sessionOf(saved), draft: null, snapshot })).toBeNull();
});

it("新しい形と古い形の両方が残っていれば、どちらも開く", () => {
  const result = restoreSession({ session: sessionOf(saved), draft: unsaved, snapshot: null });
  expect(codesOf(result)).toEqual(["保存済み", "未保存"]);
  expect(result!.active).toBe(1);
});
