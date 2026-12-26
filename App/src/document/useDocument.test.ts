import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FilePlatform } from "../platform/types";
import { createState, useDocument } from "./useDocument";
import type { DocumentDialogs } from "./useDocument";

const bytes = (text: string) => new TextEncoder().encode(text);

let files: Map<string, string>;
let opened: string | null;
let target: string | null;
let dialogs: { [K in keyof DocumentDialogs]: ReturnType<typeof vi.fn<DocumentDialogs[K]>> };
let suggested: string[];

function setup(canOverwrite = true) {
  const platform: FilePlatform = {
    canOverwrite,
    open: async () =>
      opened === null
        ? null
        : { name: opened, ref: canOverwrite ? opened : null, bytes: bytes(files.get(opened)!) },
    read: async (ref) => (files.has(ref as string) ? bytes(files.get(ref as string)!) : null),
    write: async (ref, data) => void files.set(ref as string, new TextDecoder("utf-8", { ignoreBOM: true }).decode(data)),
    saveAs: async (name, data) => {
      suggested.push(name);
      if (target === null) return null;
      files.set(target, new TextDecoder("utf-8", { ignoreBOM: true }).decode(data));
      return { name: target, ref: canOverwrite ? target : null };
    },
  };
  return useDocument({ platform, dialogs, initial: createState("初期"), screenName: () => "画面" });
}

beforeEach(() => {
  files = new Map([["a.wfdata", "A\r\n"], ["b.wfdata", "B\n"], ["p.wfproj", "<project/>"]]);
  opened = "a.wfdata";
  target = "new.wfdata";
  suggested = [];
  dialogs = {
    confirmUnsaved: vi.fn(async () => "cancel" as const),
    confirmOverwrite: vi.fn(async () => "cancel" as const),
    notify: vi.fn(),
  };
});

describe("開く・保存", () => {
  it("開いたファイルに、元の改行のまま上書きする", async () => {
    const doc = setup();
    await doc.open();
    expect([doc.code.value, doc.displayName.value, doc.dirty.value]).toEqual(["A\n", "a.wfdata", false]);
    doc.code.value = "A\n変更\n";
    expect(doc.dirty.value).toBe(true);
    expect(await doc.save()).toBe(true);
    expect(files.get("a.wfdata")).toBe("A\r\n変更\r\n");
    expect(doc.dirty.value).toBe(false);
    expect(dialogs.confirmOverwrite).not.toHaveBeenCalled();
  });

  it("新規の保存では保存先を選び、次からは上書きする", async () => {
    const doc = setup();
    doc.code.value = "x";
    await doc.save();
    doc.code.value = "y";
    await doc.save();
    expect(suggested).toEqual(["画面.wfdata"]);
    expect(files.get("new.wfdata")).toBe("y");
  });

  it("保存先の選択を取り消すと、未保存のまま残る", async () => {
    target = null;
    const doc = setup();
    doc.code.value = "x";
    expect(await doc.save()).toBe(false);
    expect(doc.dirty.value).toBe(true);
  });

  it("別名で保存した後は、新しいファイルに上書きする", async () => {
    const doc = setup();
    await doc.open();
    await doc.saveAs();
    doc.code.value = "Z\n";
    await doc.save();
    expect(files.get("a.wfdata")).toBe("A\r\n");
    expect(files.get("new.wfdata")).toBe("Z\r\n");
  });

  it("上書きできない環境では、毎回ダウンロードする", async () => {
    const doc = setup(false);
    await doc.open();
    target = "a.wfdata";
    doc.code.value = "x\n";
    await doc.save();
    await doc.save();
    expect(suggested).toEqual(["a.wfdata", "a.wfdata"]);
    expect(doc.dirty.value).toBe(false);
  });

  it("開けないファイルでは、今の内容を保つ", async () => {
    const doc = setup();
    opened = "p.wfproj";
    await doc.open();
    expect(dialogs.notify).toHaveBeenLastCalledWith("error", expect.stringContaining(".wfproj"));
    expect(doc.code.value).toBe("初期");
  });
});

describe("ほかでの変更", () => {
  it.each([
    ["cancel", "外部", true],
    ["overwrite", "自分\r\n", false],
    ["saveAs", "外部", false],
  ] as const)("%s を選ぶ", async (answer, content, dirty) => {
    dialogs.confirmOverwrite.mockResolvedValue(answer);
    const doc = setup();
    await doc.open();
    doc.code.value = "自分\n";
    files.set("a.wfdata", "外部");
    await doc.save();
    expect(files.get("a.wfdata")).toBe(content);
    expect(files.has("new.wfdata")).toBe(answer === "saveAs");
    expect(doc.dirty.value).toBe(dirty);
  });

  it("改行だけの違いは変更とみなさない", async () => {
    const doc = setup();
    await doc.open();
    files.set("a.wfdata", "A\n");
    await doc.save();
    expect(dialogs.confirmOverwrite).not.toHaveBeenCalled();
  });

  it("ファイルがなくなっていれば、保存先を選び直す", async () => {
    const doc = setup();
    await doc.open();
    files.delete("a.wfdata");
    await doc.save();
    expect(files.has("a.wfdata")).toBe(false);
    expect(files.get("new.wfdata")).toBe("A\r\n");
  });
});

describe("未保存の変更", () => {
  it.each([
    ["cancel", "変更", undefined],
    ["discard", "B\n", undefined],
    ["save", "B\n", "変更"],
  ] as const)("%s を選んで別のファイルを開く", async (answer, code, saved) => {
    dialogs.confirmUnsaved.mockResolvedValue(answer);
    opened = "b.wfdata";
    const doc = setup();
    doc.code.value = "変更";
    await doc.open();
    expect(doc.code.value).toBe(code);
    expect(files.get("new.wfdata")).toBe(saved);
  });

  it("保存を選んで保存先を取り消すと、元の内容を保つ", async () => {
    dialogs.confirmUnsaved.mockResolvedValue("save");
    target = null;
    const doc = setup();
    doc.code.value = "変更";
    await doc.createNew();
    expect(doc.code.value).toBe("変更");
  });

  it("変更がなければ確認しない", async () => {
    const doc = setup();
    await doc.createNew();
    expect(dialogs.confirmUnsaved).not.toHaveBeenCalled();
    expect(doc.code.value).toContain("<screen");
    expect(doc.revision.value).toBe(1);
  });
});

it("失敗を通知し、次の操作を受け付ける", async () => {
  const doc = setup();
  opened = "ない.wfdata";
  files.set("ない.wfdata", "x");
  await doc.open();
  const get = files.get;
  files.has = () => {
    throw new Error("読めません");
  };
  expect(await doc.save()).toBeUndefined();
  expect(dialogs.notify).toHaveBeenLastCalledWith("error", expect.stringContaining("読めません"));
  files.get = get;
  expect(await doc.saveAs()).toBe(true);
});
