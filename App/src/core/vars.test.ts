import { describe, expect, it } from "vitest";
import { exportScreen } from "./exchange";
import { importEntries, planImport, planVars } from "./importEntries";
import { parseScreen } from "./parse";
import { createProjectParser, joinProject, splitProject } from "./project";
import type { Project } from "./project";
import { addEntry, countVarUses } from "./projectEdit";
import { NEW_VARS, findVarUses, parseVars } from "./vars";

const VARS = `<vars>
        <var name="年" value="2027" description="表示する年"/>
        <var name="サイト" value="https://example.com"/>
        <var name="空" value=""/>
        <var name="中" value="{名}と%年%"/>
        <var name="幅" value="120"/>
    </vars>`;

function split(body: string, vars = VARS): Project {
  const result = splitProject(`<project version="1" name="p">${vars}${body}</project>`);
  if ("errors" in result) throw new Error(JSON.stringify(result.errors));
  return result.project;
}
function parse(body: string, vars = VARS) {
  const { entries } = split(body, vars);
  const views = createProjectParser()(entries);
  const all = entries.map(({ id, code }) => {
    const view = views.get(id)!;
    return { ...view, problems: view.diagnostics.map(({ from, to, message }) => `${code.slice(from, to)}|${message}`) };
  });
  return { entries, views: all, last: all.at(-1)! };
}
/** 画面の中の文字と、警告 */
const textsOf = (inner: string, vars = VARS) => {
  const { last } = parse(`<screen name="s">${inner}</screen>`, vars);
  return [last.screen!.children.map((node) => ("text" in node ? node.text : node.type)), last.problems];
};

describe("置き換え", () => {
  it.each([
    ["%年%年", "2027年"],
    ["100%年%", "1002027"],
    ["%年%%年%", "20272027"],
    ["10%年%20%", "10202720%"],
    ["50%→80%", "50%→80%"],
    ["達成率 50%、前年比 80%", "達成率 50%、前年比 80%"],
    ["%E3%81%82", "%E3%81%82"],
    ["%E3%83%A6abc%E3%81", "%E3%83%A6abc%E3%81"],
    ["% 年 %", "% 年 %"],
    ["{年}", "{年}"],
    ["{%年%}", "{2027}"],
    ["<![CDATA[%年%]]>", "2027"],
    ["a&amp;%年%&amp;b", "a&2027&b"],
    ["[%空%]", "[]"],
    ["%中%", "{名}と%年%"],
  ])("%s は %s になる", (written, shown) => {
    expect(textsOf(`<text>${written}</text>`)).toEqual([[shown], []]);
  });

  it("宣言のない名前は、そのまま表示して警告する", () => {
    expect(textsOf("<text>a %サイド% b</text>")).toEqual([["a %サイド% b"], ["%サイド%|「%サイド%」という全体の値はありません。そのまま表示します"]]);
    expect(textsOf("<text>10%増加20%年%</text>")[0]).toEqual(["10%増加202027"]);
  });

  it("vars がなければ、% は普通の文字", () => {
    expect(textsOf("<text>%年%</text>", "")).toEqual([["%年%"], []]);
    expect(parseScreen("<screen><text>%年%</text></screen>").diagnostics).toEqual([]);
  });

  it("画面自身の属性、数値の属性、くり返しでも使える", () => {
    const { last } = parse(
      `<screen name="%年%" folder="%年%" width="%幅%" frame="browser" title="%年%" url="%サイト%/a/%年%"><for count="2" counter="n"><text>%年%-{n}</text></for><button width="%幅%" variant="%空%">b</button></screen>`,
    );
    expect(last.problems).toEqual([]);
    expect(last).toMatchObject({ name: "%年%", folder: "%年%" });
    expect(last.screen).toMatchObject({ width: 120, frame: { title: "2027", url: "https://example.com/a/2027" } });
    expect(last.screen!.children.slice(0, 2)).toMatchObject([{ text: "2027-1" }, { text: "2027-2" }]);
    expect(last.screen!.children[2]).toMatchObject({ width: { kind: "px", value: 120 } });
  });

  it("数値の属性で宣言のない名前を使うと、1回だけ警告し、省略と同じにする", () => {
    expect(parse('<screen name="s"><button width="%ない%">b</button></screen>').last.problems).toEqual([
      "%ない%|「%ない%」という全体の値はありません。そのまま表示します",
    ]);
  });

  it("共通部品の中、default、set、差し込む中身で使え、入れた値は置き換え直さない", () => {
    const component = '<component name="c"><param name="名" default="%年%"/><text>{名}</text><text>%年%</text><text>%中%</text><slot/></component>';
    const { views, last } = parse(`${component}<screen name="s"><use component="c"/><use component="c"><set name="名" value="%サイト%"/><text>%年%</text></use></screen>`);
    expect(views.flatMap(({ problems }) => problems)).toEqual([]);
    const texts = JSON.stringify(last.screen).match(/"text":"[^"]*"/g);
    expect(texts).toEqual(["2027", "2027", "{名}と%年%", "https://example.com", "2027", "{名}と%年%", "2027"].map((text) => `"text":"${text}"`));
    expect(views[1].params.get("名")).toMatchObject({ initial: "2027" });
  });

  it("default の宣言のない名前は、共通部品の側に1回だけ警告する", () => {
    const { views } = parse('<component name="c"><param name="幅" default="%ない%"/><button width="{幅}">b</button></component><screen name="s"><use component="c"/></screen>');
    expect(views.map(({ problems }) => problems)).toEqual([[], ["%ない%|「%ない%」という全体の値はありません。そのまま表示します"], []]);
  });
});

describe("vars の読み取り", () => {
  const problemsOf = (source: string) =>
    parseVars(source).diagnostics.map(({ from, to, message }) => `${source.slice(from, to)}|${message}`);

  it.each([
    ['<var value="a"/>', "var|「name」に、値の名前を書いてください"],
    ['<var name="a"/>', 'var|「value」に、値を書いてください。空の値にするには、value="" と書きます'],
    ['<text>a</text>', "text|<vars> の中に書けるのは <var> だけです"],
    ["文字", "文字|<vars> に直接書いた文字は使いません。<var> で値を書いてください"],
    ['<var name="a" value="1"/><var name="a" value="2"/>', 'name="a"|「a」という <var> が、ほかにもあります。最初のものを使います'],
    ['<var name="a" value="1">b</var>', "var|<var> の中に書いたものは使いません。値は「value」に書いてください"],
  ])("%s を警告する", (inner, problem) => {
    expect(problemsOf(`<vars>${inner}</vars>`)).toEqual([problem]);
  });

  it.each(["1年", "a b", "E3", "a-b", "a%"])("%s は名前に使えない", (name) => {
    expect(parseVars(`<vars><var name="${name}" value="1"/></vars>`).vars!.size).toBe(0);
  });
  it.each(["年", "サーバー", "app_name", "E3a", "_1", "Ａ１", "が"])("%s は名前に使える", (name) => {
    const { vars } = parseVars(`<vars><var name="${name}" value="1"/></vars>`);
    expect(findVarUses(`a%${name}%b`, vars!)).toEqual([{ from: 1, to: name.length + 3, name }]);
  });

  it("2つ目の vars は使わず、警告する", () => {
    const { views } = parse('<vars><var name="年" value="1"/></vars><screen name="s"><text>%年%</text></screen>');
    expect(views[1].problems).toEqual(["vars|<vars> が、ほかにもあります。最初のものを使います"]);
    expect(views[2].screen!.children[0]).toMatchObject({ text: "2027" });
  });

  it("壊れている間は、直前の値を使う", () => {
    const { entries } = split('<screen name="s"><text>%年%</text></screen>');
    const run = createProjectParser();
    run(entries);
    const broken = run([{ ...entries[0], code: "<vars><var" }, entries[1]]);
    expect(broken.get(entries[0].id)).toMatchObject({ broken: true, screen: null });
    expect(broken.get(entries[0].id)!.vars!.get("年")!.value).toBe("2027");
    expect(broken.get(entries[1].id)!.screen!.children[0]).toMatchObject({ text: "2027" });
  });
});

describe("書き出し", () => {
  const shapeOf = (value: unknown) =>
    JSON.parse(JSON.stringify(value, (key, item) => (["span", "slotted", "useDepth", "isUse", "component"].includes(key) ? undefined : item)));

  it.each([
    "<text>%年%と%ない%</text>",
    '<for count="2" counter="n"><text>%年%-{n}</text><button width="%幅%">b</button></for>',
    '<for count="%幅%"><spacer/></for>',
    '<row><for count="2" counter="名"><text>%中%{名}</text></for></row>',
    '<text><![CDATA[%年%<]]></text>',
    '<button variant="%空%" width="%ない%">b</button>',
    '<use component="c" width="%幅%"><set name="名" value="%サイト%"/><text>%年%</text></use>',
    '<use component="c"/>',
  ])("%s の値を埋め込み、画面と同じ表示になる", (inner) => {
    const component = '<component name="c"><param name="名" default="%年%"/><column><text>{名}</text><text>%中%</text><slot/></column></component>';
    const { entries, last } = parse(`${component}<screen name="s" frame="browser" url="%サイト%">${inner}</screen>`);
    const result = exportScreen(entries, entries.at(-1)!.id);
    if ("error" in result) throw new Error(result.error);
    const exported = parseScreen(result.source);
    expect(exported.diagnostics).toEqual([]);
    expect(shapeOf(exported.screen)).toEqual(shapeOf(last.screen));
  });

  it("vars が壊れていれば、理由を返す", () => {
    const { entries } = split('<screen name="s"/>');
    expect(exportScreen([{ ...entries[0], code: "<vars" }, entries[1]], entries[1].id)).toEqual({ error: "「全体の値」の XML に誤りがあります" });
  });
});

describe("プロジェクトの編集", () => {
  it("読み込んで保存すると、元のまま", () => {
    const source = `<project version="1" name="p">
    <!-- 値 -->
    ${VARS}

    <screen name="s" />
</project>
`;
    const result = splitProject(source);
    expect("project" in result && joinProject(result.project)).toBe(source);
  });

  it("先頭に加え、後から加えた共通部品はその次に置く", () => {
    const added = addEntry(split('<screen name="s"/>', ""), "vars", NEW_VARS).project;
    const both = addEntry(added, "component", '<component name="c"/>').project;
    expect(both.entries.map(({ kind }) => kind)).toEqual(["vars", "component", "screen"]);
    expect(splitProject(joinProject(both))).toHaveProperty("project");
  });

  it("使っている場所を数える", () => {
    const project = split('<screen name="s"><!-- %年% --><text>%年%%ない%</text><text>%サイト%</text></screen>');
    expect(countVarUses(project, parseVars(project.entries[0].code).vars!)).toBe(2);
  });

  const incoming = () => split('<component name="c"><text>%サイト%</text></component><screen name="新"><text>%年%</text><use component="c"/></screen><screen name="別"><text>%幅%</text></screen>');
  const take = (target: Project) => {
    const { entries } = incoming();
    const selected = new Set([entries.find(({ code }) => code.includes('"新"'))!.id]);
    const { project, id } = importEntries(target, entries, selected);
    return { vars: planVars(target, entries, planImport(target, entries, selected)), project, id };
  };

  it("取り込むものが使っている値だけを、一緒に加える", () => {
    const { vars, project } = take(split('<screen name="s"/>', ""));
    expect(vars).toEqual([{ name: "年", current: null }, { name: "サイト", current: null }]);
    expect(project.entries.map(({ kind }) => kind)).toEqual(["vars", "component", "screen", "screen"]);
    expect(project.entries[0].code).toBe('<vars>\n    <var name="年" value="2027" description="表示する年"/>\n    <var name="サイト" value="https://example.com"/>\n</vars>');
  });

  it("同じ値は加えず、値が違えば今の値を使う", () => {
    const { vars, project, id } = take(split('<screen name="s"/>', '<vars>\n    <var name="年" value="1999"/>\n</vars>'));
    expect(vars).toEqual([{ name: "年", current: "1999" }, { name: "サイト", current: null }]);
    expect(project.entries[0].code).toBe('<vars>\n    <var name="年" value="1999"/>\n    <var name="サイト" value="https://example.com"/>\n</vars>');
    expect(createProjectParser()(project.entries).get(id!)!.screen!.children[0]).toMatchObject({ text: "1999" });
    expect(take(split('<screen name="s"/>')).vars).toEqual([]);
  });
});
