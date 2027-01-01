import { describe, expect, it } from "vitest";
import { listDialogs } from "./dialogs";
import { createProjectParser, joinProject, projectFileTitle, screenFileTitle, splitProject } from "./project";
import type { Project } from "./project";

function split(source: string): Project {
  const result = splitProject(source);
  if ("errors" in result) throw new Error(result.errors[0].message);
  return result.project;
}
const messages = (source: string) => {
  const result = splitProject(source);
  return "errors" in result ? result.errors.map((e) => `${source.slice(e.from, e.to)}|${e.message}`) : [];
};

/** 項目ごとの結果を、書いた順に返す */
function parse(body: string) {
  const { entries } = split(`<project>${body}</project>`);
  const results = createProjectParser()(entries);
  return entries.map((entry) => ({
    ...results.get(entry.id)!,
    problems: results
      .get(entry.id)!
      .diagnostics.map((d) => `${d.severity}|${entry.code.slice(d.from, d.to)}|${d.message}`),
  }));
}

const SOURCE = `<?xml version="1.0"?>
<!-- 全体の説明 -->
<project version="1" name="例"> <!-- 開始 -->

  <!-- 上部 -->
  <component name="header">
    <text>a</text>
  </component> <!-- 行末 -->

  <screen name="一">
    <use component="header" />

    <text>複数行の
文字</text>
  </screen>
\t<screen name="二"/><screen name="三"></screen>
  <!-- 最後 -->
</project>
`;

describe("分割と結合", () => {
  it("字下げを除いて分け、コメントは近くの項目に付ける", () => {
    const { head, entries, tail } = split(SOURCE);
    expect(head).toMatch(/<!-- 開始 -->$/);
    expect(entries.map(({ kind, code }) => [kind, code])).toEqual([
      ["component", '<component name="header">\n  <text>a</text>\n</component>'],
      ["screen", '<screen name="一">\n  <use component="header" />\n\n  <text>複数行の\n文字</text>\n</screen>'],
      ["screen", '<screen name="二"/>'],
      ["screen", '<screen name="三"></screen>'],
    ]);
    expect(entries[0]).toMatchObject({ before: "\n\n  <!-- 上部 -->\n  ", after: " <!-- 行末 -->" });
    expect(tail).toBe("\n  <!-- 最後 -->\n</project>\n");
  });

  it.each([
    SOURCE,
    "<project/>",
    "<project></project>",
    "<project><screen/><!-- a\n b --> <component/>\n</project>",
    "<project>\n    <screen>\n    \n  \n   <text/>\n    </screen> <!-- a\n b --> \n</project>",
    "<project>\n\t<screen>\n\t\t<text/>\n\t</screen>\n</project>",
  ])("変えなければ、元のファイルと同じになる: %s", (source) => {
    expect(joinProject(split(source))).toBe(source);
  });

  it("変えた項目だけを、元の字下げで書き戻す", () => {
    const project = split(SOURCE);
    project.entries[0].code = "<component>\n  <text>b</text>\n\n</component>";
    expect(joinProject(project)).toBe(
      SOURCE.replace(/<component[^]*<\/component>/, "<component>\n    <text>b</text>\n\n  </component>"),
    );
  });

  it("書きかけで壊れた項目があっても書き戻せる", () => {
    const project = split(SOURCE);
    project.entries[2].code = '<screen name="二">\n  <text>';
    expect(joinProject(project)).toContain('\t<screen name="二">\n\t  <text><screen name="三">');
  });

  it("並べ替えると、付いているコメントも動く", () => {
    const project = split("<project>\n  <!-- a -->\n  <screen/> <!-- A -->\n  <component/>\n</project>");
    project.entries.reverse();
    expect(joinProject(project)).toBe(
      "<project>\n  <component/>\n  <!-- a -->\n  <screen/> <!-- A -->\n</project>",
    );
  });

  it("分けられないときは理由を返す", () => {
    expect(messages("")).toEqual(["|<project> 要素がありません"]);
    expect(messages("<screen/>")[0]).toContain("<project> にしてください");
    expect(messages("<project><screen></project>")).not.toEqual([]);
    expect(messages("<project>文字<screen/><text/></project>")).toEqual([
      "文字|<project> の直下に書けるのは <screen>、<component>、<vars> だけです",
      "text|<project> の直下に書けるのは <screen>、<component>、<vars> だけです",
    ]);
  });
});

describe("共通部品", () => {
  it("中身を入れた column として置く", () => {
    const [, screen] = parse(
      `<component name="a" gap="8"><text>x</text><text>y</text></component>
       <screen><row><use component="a" width="fill" margin="4"/></row><use component="a"/></screen>`,
    );
    expect(screen.problems).toEqual([]);
    const placed = { type: "column", direction: "column", gap: 8, children: [{ text: "x" }, { text: "y" }] };
    expect(screen.screen!.children).toMatchObject([
      { type: "row", children: [{ ...placed, width: { kind: "fr", value: 1 }, margin: { top: 4 } }] },
      { ...placed, width: { kind: "auto" }, margin: { top: 0 } },
    ]);
  });

  it("表のセル、dialog、ほかの共通部品の中でも呼び出せる", () => {
    const [screen, , b] = parse(
      `<screen><table><tr><td>前<use component="b"/></td></tr></table><dialog><use component="b"/></dialog></screen>
       <component name="a"><text>x</text></component><component name="b"><use component="a"/></component>`,
    );
    const nested = { type: "column", children: [{ type: "column", children: [{ text: "x" }] }] };
    expect(screen.screen).toMatchObject({
      children: [{ rows: [[{ children: [{ text: "前" }, nested] }]] }],
      dialogs: [{ children: [nested] }],
    });
    expect([...screen.problems, ...b.problems]).toEqual([]);
  });

  it("定義がない、名前がない呼び出しはエラーにし、ほかは表示する", () => {
    const [screen] = parse('<screen><use component="x"/><use/><text>a</text></screen>');
    expect(screen.problems).toEqual([
      'error|component="x"|「x」という共通部品はありません',
      "error|use|「component」に、共通部品の名前を書いてください",
    ]);
    expect(screen.screen!.children).toMatchObject([{ text: "a" }]);
  });

  it("循環は、共通部品の側だけでエラーにする", () => {
    const [a, b, c, screen] = parse(
      `<component name="a"><text>a</text><use component="b"/></component>
       <component name="b"><text>b</text><use component="a"/></component>
       <component name="c"><use component="c"/><use component="a"/></component>
       <screen><use component="a"/></screen>`,
    );
    expect(a.problems).toEqual([expect.stringMatching(/^error\|component="b"\|.*循環/)]);
    expect(b.problems).toEqual([expect.stringMatching(/^error\|component="a"\|.*循環/)]);
    expect(c.problems).toEqual([expect.stringMatching(/^error\|component="c"\|.*循環/)]);
    expect(screen.problems).toEqual([]);
    expect(screen.screen!.children).toMatchObject([{ children: [{ text: "a" }] }]);
  });

  it("名前の重複はエラーにし、最初のものを使う。画面と共通部品の間では重なってよい", () => {
    const results = parse(
      `<component name="a"><text>1</text></component><component name=" a "><text>2</text></component>
       <screen name="a"><use component="a"/></screen><screen name="a"/><screen/><screen/><component/>`,
    );
    expect(results.map(({ problems }) => problems)).toEqual([
      [],
      ['error|name=" a "|「a」という名前の共通部品が、ほかにもあります'],
      [],
      ['error|name="a"|「a」という名前の画面が、ほかにもあります'],
      [],
      [],
      [expect.stringContaining("warning|component|")],
    ]);
    expect(results[2].screen!.children).toMatchObject([{ children: [{ text: "1" }] }]);
  });

  it("単独の表示は、使っている最初の画面の幅にする", () => {
    const results = parse(
      `<component name="a"/><component name="b"><use component="a"/></component><component name="c"/>
       <screen width="300"/><screen width="500"><use component="b"/></screen><screen><use component="a"/></screen>`,
    );
    expect(results.slice(0, 3).map(({ screen }) => [screen!.width, screen!.height])).toEqual([
      [500, null],
      [500, null],
      [1280, null],
    ]);
  });

  it("previewWidth と previewHeight は、単独の表示にだけ使う", () => {
    const results = parse(
      `<component name="a" previewWidth="240" previewHeight="160"><text>1</text></component>
       <component name="b" previewHeight="auto"/><component name="c" previewWidth="fill" previewHeight="80"/>
       <screen width="500"><use component="a"/><use component="b"/><use component="c"/></screen>`,
    );
    expect(results.map(({ screen }) => [screen!.width, screen!.height])).toEqual([
      [240, 160],
      [500, null],
      [500, 80],
      [500, 800],
    ]);
    expect(results[3].screen!.children[0]).toMatchObject({ width: { kind: "auto" }, height: { kind: "auto" } });
    expect(results.map(({ problems }) => problems.length)).toEqual([0, 0, 1, 0]);
    expect(results[2].problems[0]).toContain('previewWidth="fill"');
  });
});

describe("use の selected", () => {
  /** 共通部品 m と、それを呼び出す画面。画面の結果を返す */
  const use = (inner: string, selected: string, more = "") =>
    parse(`<component name="m">${inner}</component>${more}<screen><use component="m" ${selected}/></screen>`).at(-1)!;
  const partOf = ({ screen }: ReturnType<typeof use>) => (screen!.children[0] as { children: unknown[] }).children;
  const MENU = "<menu><item>a</item><item name='b'>い</item></menu>";

  it("画面ごとに変えられ、共通部品と、ほかの呼び出しには影響しない", () => {
    const [component, one, two, none] = parse(
      `<component name="m">${MENU}</component><screen><use component="m" selected="a"/></screen><screen><use component="m" selected=" b "/></screen><screen><use component="m"/></screen>`,
    );
    expect(component.screen!.children[0]).toMatchObject({ selected: null });
    expect([one, two, none].map((result) => partOf(result)[0])).toMatchObject([
      { selected: 0 },
      { selected: 1 },
      { selected: null },
    ]);
    for (const { problems } of [component, one, two, none]) expect(problems).toEqual([]);
  });

  it("名前の一致する最初の menu か tabs にだけ効く。select は対象にしない", () => {
    const result = use(
      `<select><item>x</item><item>b</item></select><row><tabs><item>c</item><item>d</item></tabs></row>${MENU}<tabs><item>e</item><item>b</item></tabs>`,
      'selected="b"',
    );
    expect(partOf(result)).toMatchObject([
      { selected: 0 },
      { children: [{ selected: 0 }] },
      { selected: 1 },
      { selected: 0 },
    ]);
    expect(result.problems).toEqual([
      'warning|selected="b"|「m」に「b」という名前の項目が複数あります。最初の項目を選択中にします',
    ]);
  });

  it("内側の項目を選ぶと、閉じた親を開き、元の選択を消す", () => {
    const inner = (name: string) => `<menu selected="${name}"><item>${name}</item></menu>`;
    const result = use(
      `<menu selected="p"><item>p${inner("x")}</item><item open="false">q${inner("y")}</item><item open="false">r${inner("z")}</item></menu>`,
      'selected="y"',
    );
    expect(result.problems).toEqual([]);
    expect(partOf(result)[0]).toMatchObject({
      selected: null,
      items: [
        { open: true, nested: { selected: null } },
        { open: true, nested: { selected: 0 } },
        { open: false, nested: { selected: null } },
      ],
    });
  });

  it("使えないときは警告し、共通部品に書いたとおりに表示する", () => {
    const missing = use('<menu selected="a"><item>a</item></menu>', 'selected="z"');
    expect(partOf(missing)[0]).toMatchObject({ selected: 0 });
    expect(missing.problems).toEqual(['warning|selected="z"|「m」に「z」という名前の項目はありません']);
    expect(use("<text>a</text>", 'selected="a"').problems).toEqual([
      'warning|selected="a"|「m」には <menu> も <tabs> もないため、「selected」は使えません',
    ]);
  });

  it("中で呼び出した共通部品にも効き、外側を優先する", () => {
    const [, , screen] = parse(
      `<component name="m">${MENU}</component><component name="n"><use component="m" selected="b"/></component><screen><use component="n" selected="a"/><use component="n"/></screen>`,
    );
    const nested = (selected: number) => ({ children: [{ children: [{ selected }] }] });
    expect(screen.screen!.children).toMatchObject([nested(0), nested(1)]);
  });

  it("表のセルと、dialog の中でも効く", () => {
    expect(use(`<table><tr><td>${MENU}</td></tr></table>`, 'selected="a"').screen).toMatchObject({
      children: [{ children: [{ rows: [[{ children: [{ selected: 0 }] }]] }] }],
    });
    const result = use(`<dialog><tabs><item>a</item><item>b</item></tabs></dialog>`, 'selected="b"');
    expect(result.screen).toMatchObject({ dialogs: [{ children: [{ selected: 1 }] }] });
    expect(result.problems).toEqual([]);
  });
});

describe("dialog の共通部品", () => {
  const CONFIRM = '<component name="確認"><dialog title="削除"/><dialog title="完了"/></component>';

  it("直接書いた dialog と同じ順番で並べ、重ね合わせもできる", () => {
    const [, screen] = parse(
      `${CONFIRM}<screen><dialog title="前"><use component="確認"/></dialog><use component="確認"/><dialog title="後"/></screen>`,
    );
    expect(screen.problems).toEqual([]);
    expect(screen.screen!.children).toEqual([]);
    expect(listDialogs(screen.screen!).map(({ label }) => label)).toEqual([
      "前", "前 › 削除", "前 › 完了", "削除", "完了", "後",
    ]);
  });

  it("直下以外での呼び出しと、使えない属性は警告する", () => {
    const [, screen] = parse(
      `${CONFIRM}<screen><box><use component="確認"/></box><use component="確認" width="10" margin="4"/></screen>`,
    );
    expect(screen.problems).toEqual([
      expect.stringMatching(/^warning\|component="確認"\|.*直下にだけ/),
      expect.stringMatching(/^warning\|width="10"\|/),
      expect.stringMatching(/^warning\|margin="4"\|/),
    ]);
    expect(screen.screen!.dialogs).toHaveLength(2);
  });

  it("普通の部品と混ぜると警告し、dialog を表示しない", () => {
    const [, mixed, screen] = parse(
      `${CONFIRM}<component name="混在"><text>a</text><dialog/><use component="確認"/></component>
       <screen><box><use component="混在"/></box></screen>`,
    );
    expect(mixed.problems).toEqual([
      expect.stringMatching(/^warning\|dialog\|.*混ぜられません/),
      expect.stringMatching(/^warning\|use\|.*混ぜられません/),
    ]);
    expect(mixed.screen).toMatchObject({ children: [{ text: "a" }], dialogs: [] });
    expect(screen.problems).toEqual([]);
  });
});

describe("編集中", () => {
  const { entries } = split(
    '<project><component name="a"><text>1</text></component><screen name="s"><use component="a"/></screen></project>',
  );
  const edit = (code: string) => [{ ...entries[0], code }, entries[1]];

  it("壊れた共通部品は、直前の正常な内容で表示する", () => {
    const parseProject = createProjectParser();
    parseProject(entries);
    const broken = parseProject(edit('<component name="a"><text>2'));
    expect(broken.get(0)).toMatchObject({ name: "a", screen: null });
    expect(broken.get(1)).toMatchObject({
      diagnostics: [],
      screen: { children: [{ children: [{ text: "1" }] }] },
    });
    // 名前を書いている途中でも、直前の名前で探す
    expect(parseProject(edit("<component name=")).get(1)!.diagnostics).toEqual([]);
    const fixed = parseProject(edit('<component name="a"><text>3</text></component>'));
    expect(fixed.get(1)!.screen!.children).toMatchObject([{ children: [{ text: "3" }] }]);
  });

  it("最初から壊れていれば、壊れていることを伝える", () => {
    const [error] = createProjectParser()(edit('<component name="a"><text>')).get(1)!.diagnostics;
    expect(error).toMatchObject({ severity: "error", message: expect.stringContaining("誤りがある") });
  });
});

describe("ファイル名に使う名前", () => {
  it("1画面のファイル名は、書きかけでも分かる範囲で求める", () => {
    expect(screenFileTitle('<screen name="A &amp; B"/>')).toBe("A & B");
    expect(screenFileTitle('<screen name="一覧" exportName="list"/>')).toBe("list");
    expect(screenFileTitle('<screen name="一覧"><text></screen>')).toBe("一覧");
    expect(screenFileTitle("")).toBe("");
  });

  it("exportName があれば name の代わりに使い、一覧の名前は変えない", () => {
    const results = parse(
      '<screen name="一覧" exportName=" user  list "/><screen name="設定"/><screen name="空" exportName=""/><component name="部品" exportName="part"/>',
    );
    expect(results.map(({ name, fileTitle }) => [name, fileTitle])).toEqual([
      ["一覧", "user list"],
      ["設定", "設定"],
      ["空", "空"],
      ["部品", "part"],
    ]);
    expect(results.flatMap(({ problems }) => problems)).toEqual([]);
  });

  it("書きかけの間も、読み取れれば使う", () => {
    const entry = { id: 0, kind: "screen" as const, code: '<screen name="一覧" exportName="list"><text></screen>' };
    expect(createProjectParser()([entry]).get(0)).toMatchObject({ name: "一覧", fileTitle: "list", screen: null });
  });

  it("プロジェクト", () => {
    expect(projectFileTitle(split('<project name="アプリ" exportName="app"><screen/></project>'))).toBe("app");
    expect(projectFileTitle(split('<project name="アプリ"/>'))).toBe("アプリ");
  });
});
