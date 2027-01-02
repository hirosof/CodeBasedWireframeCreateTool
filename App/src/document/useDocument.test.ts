import { beforeEach, describe, expect, it, vi } from "vitest";
import { toBytes } from "../platform/types";
import type { FilePlatform } from "../platform/types";
import { createSession, createState, useDocument } from "./useDocument";
import type { DocumentDialogs } from "./useDocument";
import { newFileCode } from "../core/newFile";
import { splitProject } from "../core/project";

const bytes = (text: string) => new TextEncoder().encode(text);

let files: Map<string, string>;
let opened: string | string[] | null;
let openedMultiple: boolean;
let target: string | null;
let dialogs: { [K in keyof DocumentDialogs]: ReturnType<typeof vi.fn<DocumentDialogs[K]>> };
let suggested: string[];

function setup(canOverwrite = true) {
  const platform: FilePlatform = {
    canOverwrite,
    receivesNewKey: false,
    isSame: async (a, b) => a === b,
    pathOf: (ref) => `場所/${ref}`,
    open: async (_, multiple) => {
      openedMultiple = multiple;
      return [opened ?? []].flat().map((name) => ({
        name,
        read: async () => ({ name, ref: canOverwrite ? name : null, bytes: bytes(files.get(name)!) }),
      }));
    },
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
  return useDocument({ platform, dialogs, initial: createSession(createState("初期")) });
}

beforeEach(() => {
  files = new Map([["a.wfdata", "A\r\n"], ["b.wfdata", "B\n"], ["p.wfproj", "<project/>"]]);
  opened = "a.wfdata";
  target = "new.wfdata";
  suggested = [];
  dialogs = {
    confirmUnsaved: vi.fn(async () => "cancel" as const),
    confirmAllUnsaved: vi.fn(async () => "cancel" as const),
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
    doc.code.value = '<screen name="画面"/>';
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
    ["画面", '<screen version="1" name="A"></screen>\r\n', "A.wfdata"],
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

  it("新しいタブで開き、元のファイルに上書きする", async () => {
    const doc = setup();
    await doc.openDropped([drop("a.wfdata")]);
    expect([doc.code.value, doc.displayName.value, doc.dirty.value]).toEqual(["A\n", "a.wfdata", false]);
    doc.code.value = "A2\n";
    await doc.openDropped([drop("b.wfdata")]);
    expect([doc.code.value, doc.tabs.value.length]).toEqual(["B\n", 3]);
    doc.activate(1);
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
    ["ほかの拡張子", ["絵.png"], ".wfdata、.wfproj、.xml"],
    ["読めないもの", ["フォルダー.wfproj"], "読み込めません"],
  ])("%sは開かず、理由を知らせる", async (_, names, reason) => {
    const doc = setup();
    const broken = { read: () => Promise.reject(new Error("読めない")) };
    await doc.openDropped(names.map((name) => ({ ...drop(name), ...(files.has(name) ? {} : broken) })));
    expect(doc.session.value.files.map(({ state }) => state.code)).toEqual(["初期"]);
    expect(dialogs.notify).toHaveBeenCalledWith("error", expect.stringContaining(reason));
  });
});

describe("複数をまとめて開く", () => {
  const drop = (name: string) => ({
    name,
    read: async () => ({ name, ref: name, bytes: files.has(name) ? bytes(files.get(name)!) : await Promise.reject(new Error("ない")) }),
  });
  const names = (doc: ReturnType<typeof setup>) => doc.tabs.value.map(({ name }) => name);

  it("選んだ順にタブで開き、最後のものを表示する", async () => {
    const doc = setup();
    opened = ["b.wfdata", "a.wfdata"];
    await doc.open();
    expect([names(doc), doc.displayName.value, openedMultiple]).toEqual([
      ["新規ファイル", "b.wfdata", "a.wfdata"],
      "a.wfdata",
      true,
    ]);
    await doc.pickImport("screen");
    expect(openedMultiple).toBe(false);
  });

  it("「新規作成」は、新しく開いた最初のもので置き換える", async () => {
    const doc = setup();
    await doc.openDropped([drop("a.wfdata")]);
    doc.createNew();
    // すでに開いているものが先にあっても、空いたタブを残さない
    await doc.openDropped(["a.wfdata", "b.wfdata", "p.wfproj"].map(drop));
    expect(names(doc)).toEqual(["新規ファイル", "a.wfdata", "b.wfdata", "p.wfproj"]);
    expect(doc.displayName.value).toBe("p.wfproj");
  });

  it("開けるものは開き、開けないものは1回でまとめて知らせる", async () => {
    const doc = setup();
    files.set("別.xml", "<rss/>");
    await doc.openDropped(["絵.png", "a.wfdata", "ない.wfdata", "別.xml", "b.wfdata"].map(drop));
    expect(names(doc)).toEqual(["新規ファイル", "a.wfdata", "b.wfdata"]);
    expect(dialogs.notify).toHaveBeenCalledExactlyOnceWith("error", "3個のファイルを開けませんでした", [
      expect.stringContaining("「絵.png」は開けません"),
      expect.stringContaining("「ない.wfdata」を読み込めません"),
      expect.stringContaining("「別.xml」は、このツールのコードではない"),
    ]);
  });

  it("開けないものが多ければ、途中から数だけを知らせる", async () => {
    const doc = setup();
    await doc.openDropped(Array.from({ length: 8 }, (_, i) => drop(`${i}.png`)));
    const details = dialogs.notify.mock.calls[0][2]!;
    expect([details.length, details.at(-1), names(doc)]).toEqual([6, "ほか3個", ["新規ファイル"]]);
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

    const session = structuredClone(doc.session.value);
    const restored = setup();
    restored.restore(session);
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
    doc.restore(createSession(createState(SOURCE)));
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

describe("新しいタブで始める", () => {
  it("未保存の変更があっても、確認せずに新しいタブで始める", async () => {
    const doc = setup();
    doc.code.value = "変更";
    doc.createNew();
    expect([doc.starting.value, doc.tabs.value.map(({ name }) => name)]).toEqual([true, ["新規ファイル", "新規作成"]]);
    expect(dialogs.confirmUnsaved).not.toHaveBeenCalled();
    doc.activate(0);
    expect([doc.code.value, doc.dirty.value]).toEqual(["変更", true]);
  });

  it("「新規作成」は1つだけで、もう一度始めると切り替える", () => {
    const doc = setup();
    doc.createNew();
    doc.activate(0);
    doc.createNew();
    expect([doc.starting.value, doc.tabs.value.length]).toEqual([true, 2]);
  });

  it("「新規作成」を表示していれば、開いたファイルや始めたもので置き換え、いなければ右端に加える", async () => {
    const doc = setup();
    const names = () => doc.tabs.value.map(({ name }) => name);
    doc.createNew();
    await doc.open();
    expect(names()).toEqual(["新規ファイル", "a.wfdata"]);

    doc.createNew();
    doc.start({ code: "作ったもの", pasted: false });
    expect([names(), doc.starting.value]).toEqual([["新規ファイル", "a.wfdata", "新規ファイル"], false]);

    doc.createNew();
    doc.activate(0);
    opened = "b.wfdata";
    await doc.open();
    expect(names()).toEqual(["新規ファイル", "a.wfdata", "新規ファイル", "新規作成", "b.wfdata"]);
  });

  it("「新規作成」は確認せずに閉じ、それだけなら閉じられない", async () => {
    const doc = setup();
    doc.createNew();
    expect(doc.tabs.value.map(({ closable }) => closable)).toEqual([true, true]);
    await doc.close(1);
    expect([doc.starting.value, doc.tabs.value.length]).toEqual([false, 1]);

    doc.restore({ files: [], active: 0 });
    expect(doc.tabs.value).toMatchObject([{ name: "新規作成", closable: false, dirty: false }]);
    await doc.close(doc.tabs.value[0].id);
    expect([doc.starting.value, doc.tabs.value.length]).toEqual([true, 1]);
  });

  it("「新規作成」は、自動保存も保存もしない", async () => {
    const doc = setup();
    doc.add(createState("二つ目"));
    doc.createNew();
    expect([doc.session.value.files.map(({ id }) => id), doc.session.value.active]).toEqual([[0, 1], 1]);
    expect([await doc.save(), await doc.saveAs(), suggested]).toEqual([false, false, []]);

    doc.restore({ files: [], active: 0 });
    expect(doc.session.value.files).toEqual([]);
  });

  it("新規作成でプロジェクトを選ぶと、最初の画面を編集する", async () => {
    const doc = setup();
    const code = newFileCode({
      project: "P",
      screen: { name: "A", size: { width: 600, height: null }, frame: null },
    });
    doc.start({ code, pasted: false });
    expect(doc.code.value).toBe('<screen name="A" width="600" height="auto">\n\n</screen>');
    await doc.saveAs();
    expect(suggested).toEqual(["P.wfproj"]);
  });

  it("サンプルを、保存先のない新しいファイルとして開く", async () => {
    const doc = setup();
    await doc.open();
    doc.start({ code: "サンプル", pasted: false });
    expect([doc.code.value, doc.dirty.value, doc.file.value.fileRef]).toEqual(["サンプル", false, null]);
  });

  it("貼り付けたコードを、保存先のない、未保存の新しいファイルとして開く", async () => {
    const doc = setup();
    await doc.open();
    doc.start({ code: "<screen/>", pasted: true });
    expect([doc.code.value, doc.dirty.value, doc.file.value.fileRef]).toEqual(["<screen/>", true, null]);

    doc.start({ code: '<project><screen name="a"/></project>', pasted: true });
    expect([doc.code.value, doc.project.value?.entries.length]).toEqual(['<screen name="a"/>', 1]);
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
    const doc = setup();
    doc.start({ code: broken, pasted: true });
    expect([doc.code.value, doc.unsplit.value]).toEqual([broken, true]);

    const restored = setup();
    restored.restore(doc.session.value);
    expect(restored.unsplit.value).toBe(true);
    await doc.saveAs();
    expect(suggested).toEqual(["P.wfproj"]);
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

describe("複数のファイル", () => {
  const PROJECT = '<project><screen name="一"/><screen name="二"/></project>';

  it("切り替えても、それぞれの内容、選んでいる画面、未保存の印を保つ", () => {
    const doc = setup();
    doc.code.value = "変更";
    const first = doc.revision.value;
    doc.add({ ...createState(PROJECT), name: "p.wfproj" });
    doc.selected.value = doc.project.value!.entries[1].id;
    expect([doc.displayName.value, doc.code.value, doc.dirty.value]).toEqual(["p.wfproj", '<screen name="二"/>', false]);

    doc.activate(0);
    expect([doc.code.value, doc.project.value, doc.dirty.value]).toEqual(["変更", null, true]);
    expect(doc.revision.value).toBe(first);
    doc.activate(1);
    expect(doc.code.value).toBe('<screen name="二"/>');
  });

  it("開いているファイルをもう一度開くと、そのタブに切り替え、書きかけでなければ読み直す", async () => {
    const doc = setup();
    await doc.open();
    doc.activate(0);
    await doc.open();
    expect([doc.code.value, doc.tabs.value.length]).toEqual(["A\n", 2]);

    files.set("a.wfdata", "外で変更\n");
    await doc.open();
    expect([doc.code.value, doc.dirty.value]).toEqual(["外で変更\n", false]);

    doc.code.value = "書きかけ";
    files.set("a.wfdata", "また変更\n");
    await doc.open();
    expect([doc.code.value, doc.tabs.value.length]).toEqual(["書きかけ", 2]);
  });

  it("同じファイルか見分けられない環境では、二重に開く", async () => {
    const doc = setup(false);
    await doc.open();
    await doc.open();
    expect(doc.tabs.value.map(({ name, path }) => [name, path])).toEqual([
      ["新規ファイル", null],
      ["a.wfdata", null],
      ["a.wfdata", null],
    ]);
  });

  /** 0〜2番の3つを開き、0番を未保存にする */
  function setupThree() {
    const doc = setup();
    doc.code.value = "変更";
    doc.add(createState("二つ目"));
    doc.add(createState("三つ目"));
    const ids = () => doc.tabs.value.map(({ id, current }) => (current ? [id] : id));
    return { doc, ids };
  }

  it("閉じると、右隣、なければ左隣を見せる。見ていないものを閉じても、見ているものは変えない", async () => {
    const { doc, ids } = setupThree();
    doc.activate(1);
    await doc.close(1);
    expect(ids()).toEqual([0, [2]]);
    doc.add(createState("四つ目"));
    await doc.close(2);
    expect(ids()).toEqual([0, [3]]);
    await doc.close(3);
    expect(ids()).toEqual([[0]]);
    expect(dialogs.confirmUnsaved).not.toHaveBeenCalled();
  });

  it.each([
    ["cancel", [[0], 1, 2], undefined],
    ["discard", [1, [2]], undefined],
    ["save", [1, [2]], "変更"],
  ] as const)("未保存のファイルを閉じるときは、それを見せて確かめる（%s）", async (answer, after, saved) => {
    const { doc, ids } = setupThree();
    dialogs.confirmUnsaved.mockImplementation(async () => {
      expect(doc.code.value).toBe("変更");
      return answer;
    });
    await doc.close(0);
    expect(ids()).toEqual(after);
    expect(files.get("new.wfdata")).toBe(saved);
  });

  it("保存先の選択を取り消すと、閉じない", async () => {
    const { doc, ids } = setupThree();
    target = null;
    dialogs.confirmUnsaved.mockResolvedValue("save");
    await doc.close(0);
    expect(ids()).toEqual([[0], 1, 2]);
  });

  it("最後の1つを閉じると、「新規作成」に戻る", async () => {
    const doc = setup();
    await doc.close(0);
    expect([doc.starting.value, doc.tabs.value.length, doc.displayName.value]).toEqual([true, 1, "新規作成"]);
  });

  it("保存先を選ぶ間に切り替えても、始めたときのファイルを保存する", async () => {
    const doc = setup();
    doc.add(createState(""));
    doc.code.value = "二つ目";
    const saving = doc.saveAs();
    doc.activate(0);
    await saving;
    expect(files.get("new.wfdata")).toBe("二つ目");
    expect(doc.session.value.files.map(({ state }) => state.name)).toEqual([null, "new.wfdata"]);
  });

  describe("アプリを閉じるとき", () => {
    /** 未保存の、保存済みだったもの（表示中ではない）と、一度も保存していないものの後に、変えていないものを表示する */
    async function setupUnsaved() {
      const doc = setup();
      await doc.open();
      doc.code.value = "A2\n";
      doc.start({ code: '<screen name="貼ったもの"/>', pasted: true });
      doc.add(createState("表示中"));
      return doc;
    }
    const shown = (doc: ReturnType<typeof setup>) => doc.tabs.value.map(({ name, dirty }) => [name, dirty]);

    it("未保存がなければ、確認しない", async () => {
      const doc = setup();
      doc.createNew();
      expect(await doc.leaveAll()).toBe(true);
      expect(dialogs.confirmUnsaved).not.toHaveBeenCalled();
      expect(dialogs.confirmAllUnsaved).not.toHaveBeenCalled();
    });

    it("1つだけなら、それを見せて、今までどおり確認する", async () => {
      const doc = setup();
      await doc.open();
      doc.code.value = "A2\n";
      doc.activate(0);
      dialogs.confirmUnsaved.mockImplementation(async () => {
        expect(doc.displayName.value).toBe("a.wfdata");
        return "discard";
      });
      expect(await doc.leaveAll()).toBe(true);
      expect([doc.displayName.value, shown(doc)]).toEqual(["新規ファイル", [["新規ファイル", false], ["a.wfdata", false]]]);
    });

    it("2つ以上なら名前を並べて1回だけ確認し、すべて保存する", async () => {
      const doc = await setupUnsaved();
      dialogs.confirmAllUnsaved.mockResolvedValue("save");
      expect(await doc.leaveAll()).toBe(true);
      expect(dialogs.confirmAllUnsaved).toHaveBeenCalledExactlyOnceWith(["a.wfdata", "新規ファイル"]);
      expect(dialogs.confirmUnsaved).not.toHaveBeenCalled();
      // ファイル名の案は、表示中のものでなく、保存するものから作る
      expect([files.get("a.wfdata"), suggested]).toEqual(["A2\r\n", ["貼ったもの.wfdata"]]);
      expect([doc.code.value, doc.tabs.value.some(({ dirty }) => dirty)]).toEqual(["表示中", false]);
    });

    it("「保存しない」では、保存済みのものは元に戻し、一度も保存していないものは残さない", async () => {
      const doc = await setupUnsaved();
      dialogs.confirmAllUnsaved.mockResolvedValue("discard");
      expect(await doc.leaveAll()).toBe(true);
      expect(shown(doc)).toEqual([["新規ファイル", false], ["a.wfdata", false], ["新規ファイル", false]]);
      expect([doc.code.value, doc.session.value.files[1].state.code, files.get("a.wfdata")]).toEqual(["表示中", "A\n", "A\r\n"]);
    });

    it("一度も保存していないものだけを捨てると、次は「新規作成」から始める", async () => {
      const doc = setup();
      doc.restore({ files: [], active: 0 });
      doc.start({ code: "一", pasted: true });
      doc.start({ code: "二", pasted: true });
      dialogs.confirmAllUnsaved.mockResolvedValue("discard");
      expect(await doc.leaveAll()).toBe(true);
      expect([doc.starting.value, doc.session.value.files]).toEqual([true, []]);
    });

    it("取り消すと、何も変えずに閉じない", async () => {
      const doc = await setupUnsaved();
      const before = doc.session.value;
      expect(await doc.leaveAll()).toBe(false);
      expect(doc.session.value).toBe(before);
    });

    it("保存先の選択をやめると閉じず、そのファイルを見せる", async () => {
      const doc = await setupUnsaved();
      dialogs.confirmAllUnsaved.mockResolvedValue("save");
      target = null;
      expect(await doc.leaveAll()).toBe(false);
      expect([doc.code.value, doc.dirty.value, files.get("a.wfdata")]).toEqual(['<screen name="貼ったもの"/>', true, "A2\r\n"]);
    });
  });

  it("並び、番号、表示していたファイルを復元する", () => {
    const doc = setup();
    doc.add(createState("二つ目"));
    doc.add(createState("三つ目"));
    doc.activate(1);
    const restored = setup();
    restored.restore(structuredClone(doc.session.value));
    expect(restored.session.value).toEqual(doc.session.value);
    expect(restored.code.value).toBe("二つ目");
  });

  it("変わっていないファイルは、自動保存する内容も同じものを返す", () => {
    const doc = setup();
    doc.add(createState("二つ目"));
    const before = doc.session.value;
    doc.code.value = "変更";
    const after = doc.session.value;
    expect(after.files[0].state).toBe(before.files[0].state);
    expect(after.files[1].state).not.toBe(before.files[1].state);
  });
});
