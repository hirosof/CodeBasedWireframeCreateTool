import { beforeEach, describe, expect, it, vi } from "vitest";
import { toBytes } from "../platform/types";
import type { FilePlatform } from "../platform/types";
import { NEW_SCREEN, createState, useDocument } from "./useDocument";
import type { DocumentDialogs } from "./useDocument";
import { newFileCode } from "../core/newFile";
import { splitProject } from "../core/project";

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
    saveAs: async (name, content) => {
      suggested.push(name);
      if (target === null) return null;
      const data = await toBytes(content);
      files.set(target, new TextDecoder("utf-8", { ignoreBOM: true }).decode(data));
      return { name: target, ref: canOverwrite ? target : null };
    },
  };
  return useDocument({ platform, dialogs, initial: createState("初期"), screenFileTitle: () => "画面" });
}

beforeEach(() => {
  files = new Map([["a.wfdata", "A\r\n"], ["b.wfdata", "B\n"], ["p.wfproj", "<project/>"]]);
  opened = "a.wfdata";
  target = "new.wfdata";
  suggested = [];
  dialogs = {
    confirmUnsaved: vi.fn(async () => "cancel" as const),
    confirmOverwrite: vi.fn(async () => "cancel" as const),
    askNewFile: vi.fn(async () => ({ code: '<screen version="1" name="A" device="phone">\n\n</screen>\n', pasted: false })),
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
    files.set("a.wfdata", "\0");
    await doc.open();
    expect(dialogs.notify).toHaveBeenLastCalledWith("error", expect.stringContaining("UTF-8"));
    expect(doc.code.value).toBe("初期");
  });
});

describe(".xml を開く", () => {
  const PROJECT = '<?xml version="1.0"?>\r\n<project version="1" name="店">\r\n<screen name="A"></screen>\r\n</project>\r\n';

  it.each([
    ["プロジェクト", PROJECT, "店.wfproj"],
    ["画面", '<screen version="1" name="A"></screen>\r\n', "画面.wfdata"],
  ])("%sを、未保存の新しいファイルとして開き、元のファイルを変えない", async (_, source, name) => {
    files.set("code.XML", source);
    opened = "code.XML";
    target = name;
    const doc = setup();
    await doc.open();
    expect([doc.displayName.value, doc.dirty.value]).toEqual(["新規ファイル", true]);
    expect(await doc.save()).toBe(true);
    expect(suggested).toEqual([name]);
    expect([files.get(name), files.get("code.XML")]).toEqual([source, source]);
    expect(doc.dirty.value).toBe(false);
  });

  it("誤りのあるプロジェクトも開く", async () => {
    files.set("code.xml", "<project><screen>");
    opened = "code.xml";
    const doc = setup();
    await doc.open();
    expect([doc.code.value, doc.unsplit.value]).toEqual(["<project><screen>", true]);
  });

  it.each([
    ["<rss><channel/></rss>", "このツールのコードではない"],
    ["ただの文章", "このツールのコードではない"],
    ['<component name="a"/>', "共通部品だけ"],
  ])("開けないものは理由を知らせ、今の内容を保つ: %s", async (source, reason) => {
    files.set("code.xml", source);
    opened = "code.xml";
    const doc = setup();
    await doc.open();
    expect([doc.code.value, doc.dirty.value]).toEqual(["初期", false]);
    expect(dialogs.notify).toHaveBeenCalledWith("error", expect.stringContaining(reason));
  });
});

describe("落とされたファイル", () => {
  const drop = (name: string) => ({
    name,
    read: async () => ({ name, ref: name, bytes: bytes(files.get(name)!) }),
  });

  it("開いて、元のファイルに上書きする。未保存の変更があれば、先に確認する", async () => {
    const doc = setup();
    await doc.openDropped([drop("a.wfdata")]);
    expect([doc.code.value, doc.displayName.value, doc.dirty.value]).toEqual(["A\n", "a.wfdata", false]);
    doc.code.value = "A2\n";
    await doc.openDropped([drop("b.wfdata")]);
    expect([doc.code.value, dialogs.confirmUnsaved.mock.calls.length]).toEqual(["A2\n", 1]);
    await doc.save();
    expect(files.get("a.wfdata")).toBe("A2\r\n");
  });

  it(".xml は、未保存の新しいファイルとして開く", async () => {
    files.set("code.xml", '<screen name="A"/>');
    const doc = setup();
    await doc.openDropped([drop("code.xml")]);
    expect([doc.code.value, doc.displayName.value, doc.dirty.value]).toEqual(['<screen name="A"/>', "新規ファイル", true]);
  });

  it.each([
    ["複数のファイル", ["a.wfdata", "b.wfdata"], "1つだけ"],
    ["ほかの拡張子", ["絵.png"], ".wfdata、.wfproj、.xml"],
    ["読めないもの", ["フォルダー.wfproj"], "読み込めません"],
  ])("%sは開かず、理由を知らせる", async (_, names, reason) => {
    const doc = setup();
    const broken = { read: () => Promise.reject(new Error("読めない")) };
    await doc.openDropped(names.map((name) => ({ ...drop(name), ...(files.has(name) ? {} : broken) })));
    expect([doc.code.value, dialogs.confirmUnsaved.mock.calls.length]).toEqual(["初期", 0]);
    expect(dialogs.notify).toHaveBeenCalledWith("error", expect.stringContaining(reason));
  });
});

describe("プロジェクト", () => {
  const SOURCE = `<project name="例">
  <component name="部品"/>
  <!-- 一 -->
  <screen name="一">
    <text>a</text>
  </screen>
  <screen name="二"/>
</project>
`;
  async function open(source = SOURCE) {
    files.set("p.wfproj", source);
    opened = "p.wfproj";
    const doc = setup();
    await doc.open();
    return doc;
  }

  it("最初の画面を表示し、変えた画面だけを書き換えて保存する", async () => {
    const doc = await open();
    expect(doc.code.value).toBe('<screen name="一">\n  <text>a</text>\n</screen>');
    expect(doc.dirty.value).toBe(false);
    doc.selected.value = 2;
    expect(doc.code.value).toBe('<screen name="二"/>');
    doc.code.value = '<screen name="二">\n</screen>';
    expect(doc.dirty.value).toBe(true);
    await doc.save();
    expect(files.get("p.wfproj")).toBe(SOURCE.replace('<screen name="二"/>', '<screen name="二">\n  </screen>'));
    expect([doc.dirty.value, doc.selected.value]).toEqual([false, 2]);
  });

  it("元に戻せば、未保存の変更はなくなる", async () => {
    const doc = await open();
    const { value } = doc.code;
    doc.code.value = "x";
    doc.code.value = value;
    expect(doc.dirty.value).toBe(false);
  });

  it("壊れた画面があっても、保存と、分けた状態での復元ができる", async () => {
    const doc = await open();
    doc.code.value = '<screen name="一"><text>';
    await doc.save();
    expect(files.get("p.wfproj")).toContain('<screen name="一"><text>\n  <screen name="二"/>');

    const state = structuredClone(doc.getState());
    const restored = setup();
    restored.load(state);
    expect(restored.project.value!.entries).toHaveLength(3);
    expect(restored.code.value).toBe('<screen name="一"><text>');
    expect(restored.dirty.value).toBe(false);
  });

  it("分けられないファイルは全体を開き、直した後に分ける", async () => {
    const broken = SOURCE.replace("</text>", "");
    const doc = await open(broken);
    expect([doc.unsplit.value, doc.code.value]).toEqual([true, broken]);
    doc.split();
    expect(doc.unsplit.value).toBe(true);
    doc.code.value = SOURCE;
    doc.split();
    expect([doc.unsplit.value, doc.project.value!.entries.length]).toEqual([false, 3]);
    expect(doc.dirty.value).toBe(true);
    await doc.save();
    expect(files.get("p.wfproj")).toBe(SOURCE);
  });

  it("ファイル名の案は、プロジェクトの名前から作る", async () => {
    const doc = setup();
    doc.load(createState(SOURCE));
    await doc.saveAs();
    expect(suggested).toEqual(["例.wfproj"]);
  });

  it("画面を書き出しても、編集中のファイルは変えない", async () => {
    const doc = await open(SOURCE.replaceAll("\n", "\r\n"));
    doc.code.value = '<screen name="一">\n  <use component="部品"/>\n</screen>';
    target = "一.wfdata";
    const source = doc.buildScreen(1, "一")!;
    expect(source).toBe('<screen version="1" name="一">\n  <column />\n</screen>\n');
    expect(await doc.saveScreen("一", source)).toBe(true);
    expect(suggested).toEqual(["一.wfdata"]);
    // 改行は、元のプロジェクトに合わせる
    expect(files.get("一.wfdata")).toBe('<screen version="1" name="一">\r\n  <column />\r\n</screen>\r\n');
    expect([doc.displayName.value, doc.dirty.value]).toEqual(["p.wfproj", true]);

    doc.code.value = '<screen name="一"><use component="x"/></screen>';
    expect(doc.buildScreen(1, "一")).toBeNull();
    expect(dialogs.notify).toHaveBeenLastCalledWith("error", expect.stringContaining("「x」"));

    target = null;
    expect(await doc.saveScreen("一", source)).toBe(false);
  });

  it("取り込む画面を読む。使えないファイルは理由を知らせる", async () => {
    const doc = await open();
    files.set("a.wfdata", '<screen version="1" name="三"/>');
    opened = "a.wfdata";
    expect(await doc.pickImport("screen")).toEqual({ fileName: "a.wfdata", code: '<screen name="三"/>' });
    opened = "p.wfproj";
    expect(await doc.pickImport("both")).toMatchObject({ fileName: "p.wfproj", entries: expect.any(Array) });
    opened = "a.wfdata";
    expect(await doc.pickImport("component")).toBeNull();
    expect(dialogs.notify).toHaveBeenLastCalledWith("error", expect.stringContaining("取り込めません"));
    expect(doc.displayName.value).toBe("p.wfproj");
  });

  it("画面がなければ、何も選ばない", async () => {
    const doc = await open("<project/>");
    expect([doc.selected.value, doc.code.value, doc.dirty.value]).toEqual([null, "", false]);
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
    expect(doc.code.value).toBe('<screen version="1" name="A" device="phone">\n\n</screen>\n');
    expect([doc.revision.value, doc.dirty.value]).toEqual([1, false]);
  });

  it("新規作成でプロジェクトを選ぶと、最初の画面を編集する", async () => {
    const doc = setup();
    const code = newFileCode({
      project: "P",
      screen: { name: "A", size: { width: 600, height: null }, frame: null },
    });
    dialogs.askNewFile.mockResolvedValue({ code, pasted: false });
    await doc.createNew();
    expect(doc.code.value).toBe('<screen name="A" width="600" height="auto">\n\n</screen>');
    await doc.saveAs();
    expect(suggested).toEqual(["P.wfproj"]);
  });

  it("サンプルを、保存先のない新しいファイルとして開く", async () => {
    dialogs.askNewFile.mockResolvedValue({ code: "サンプル", pasted: false });
    const doc = setup();
    await doc.open();
    await doc.createNew("sample");
    expect([doc.code.value, doc.dirty.value, doc.file.value.fileRef]).toEqual(["サンプル", false, null]);
    expect(dialogs.askNewFile).toHaveBeenLastCalledWith("sample");

    // 未保存の確認で取り消すと、始め方を聞かない
    doc.code.value = "変更";
    await doc.createNew("sample");
    expect([doc.code.value, dialogs.askNewFile.mock.calls.length]).toEqual(["変更", 1]);
    dialogs.confirmUnsaved.mockResolvedValue("discard");
    await doc.createNew("sample");
    expect(doc.code.value).toBe("サンプル");
  });

  it("貼り付けたコードを、保存先のない、未保存の新しいファイルとして開く", async () => {
    dialogs.askNewFile.mockResolvedValue({ code: "<screen/>", pasted: true });
    const doc = setup();
    await doc.open();
    await doc.createNew();
    expect([doc.code.value, doc.dirty.value, doc.file.value.fileRef]).toEqual(["<screen/>", true, null]);

    // 確認で取り消すと、貼った内容が残る
    await doc.createNew();
    expect([doc.code.value, dialogs.askNewFile.mock.calls.length]).toEqual(["<screen/>", 1]);

    dialogs.confirmUnsaved.mockResolvedValue("discard");
    dialogs.askNewFile.mockResolvedValue({ code: '<project><screen name="a"/></project>', pasted: true });
    await doc.createNew();
    expect([doc.code.value, doc.project.value?.entries.length]).toEqual(['<screen name="a"/>', 1]);

    dialogs.askNewFile.mockResolvedValue(null as never);
    await doc.createNew();
    expect(doc.code.value).toBe('<screen name="a"/>');

    doc.revert();
    expect([doc.code.value, doc.dirty.value]).toEqual([NEW_SCREEN, false]);
  });

  it("プロジェクト全体を置き換えても、保存先は変えず、未保存にする", async () => {
    files.set("p.wfproj", '<project><screen name="a"/></project>');
    opened = "p.wfproj";
    const doc = setup();
    await doc.open();
    const result = splitProject('<project><component name="c"/><screen name="b"/></project>');
    if ("errors" in result) throw new Error("分けられない");
    doc.replaceProject(result.project);
    expect([doc.code.value, doc.dirty.value, doc.displayName.value]).toEqual(['<screen name="b"/>', true, "p.wfproj"]);
    expect(files.get("p.wfproj")).toContain('name="a"');
  });

  it("誤りのあるプロジェクトを貼ると、全体を1つのコードとして開き、.wfproj で保存する", async () => {
    const broken = '<project name="P"><screen></project>';
    dialogs.askNewFile.mockResolvedValue({ code: broken, pasted: true });
    const doc = setup();
    await doc.createNew();
    expect([doc.code.value, doc.unsplit.value]).toEqual([broken, true]);

    const restored = setup();
    restored.load(doc.getState());
    expect(restored.unsplit.value).toBe(true);
    await doc.saveAs();
    expect(suggested).toEqual(["P.wfproj"]);
  });

  it("新規作成を取り消すと、保存しないを選んでいても、変更を保つ", async () => {
    dialogs.confirmUnsaved.mockResolvedValue("discard");
    dialogs.askNewFile.mockResolvedValue(null as never);
    const doc = setup();
    doc.code.value = "変更";
    await doc.createNew();
    expect([doc.code.value, doc.dirty.value]).toEqual(["変更", true]);
  });
});

it("画像を保存しても、編集中のファイルは変えない", async () => {
  const doc = setup();
  await doc.open();
  target = "図.png";
  const image = async () => new Blob(["PNG"]);
  expect(await doc.saveImage("一覧_編集", image)).toBe(true);
  expect(suggested).toEqual(["一覧_編集.png"]);
  expect(files.get("図.png")).toBe("PNG");
  expect(doc.displayName.value).toBe("a.wfdata");

  target = "図.zip";
  expect(await doc.saveImages("例", async () => bytes("ZIP"))).toBe(true);
  expect(suggested.at(-1)).toBe("例.zip");
  expect(files.get("図.zip")).toBe("ZIP");

  target = null;
  const createZip = vi.fn(async () => bytes("ZIP"));
  expect(await doc.saveImages("例", createZip)).toBe(false);
  expect(createZip).not.toHaveBeenCalled();
  expect(await doc.saveImage("一覧", image)).toBe(false);
  expect(await doc.saveImage("一覧", () => Promise.reject(new Error("大きすぎる")))).toBeUndefined();
  expect(dialogs.notify).toHaveBeenLastCalledWith("error", expect.stringContaining("大きすぎる"));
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
