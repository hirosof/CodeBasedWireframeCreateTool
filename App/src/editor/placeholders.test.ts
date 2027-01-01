import { CompletionContext } from "@codemirror/autocomplete";
import { xmlLanguage } from "@codemirror/lang-xml";
import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { completePlaceholder, completeVar, findPlaceholders } from "./placeholders";

const stateOf = (doc: string) => EditorState.create({ doc, extensions: [xmlLanguage] });

/** 「|」の位置で出る候補 */
function complete(source: string) {
  const state = stateOf(source.replace("|", ""));
  const result = completePlaceholder(new CompletionContext(state, source.indexOf("|"), false));
  return result?.options.map(({ label }) => label) ?? [];
}

const component = (inner: string, attrs = "") =>
  `<component name="a"${attrs}><param name="title" default="情報" description="見出し" /><param name="数" />${inner}</component>`;

describe("補完", () => {
  it("共通部品では、param を説明と一緒に、宣言した順に出す", () => {
    const source = component("<text>{</text>");
    const pos = source.indexOf("{</") + 1;
    const result = completePlaceholder(new CompletionContext(stateOf(source), pos, false))!;
    expect(result.from).toBe(pos - 1);
    expect(result.options.map(({ label, detail }) => [label, detail])).toEqual([
      ["{title}", "見出し（既定：情報）"],
      ["{数}", "必須"],
    ]);
  });

  it("文字、属性の値、CDATA の、書きかけの名前で出す", () => {
    const names = ["{title}", "{数}"];
    expect(complete(component("<text>商品{ti|</text>"))).toEqual(names);
    expect(complete(component('<text text="{|" />'))).toEqual(names);
    expect(complete(component('<use component="b"><set name="x" value="{|" /></use>'))).toEqual(names);
    expect(complete(component("<text><![CDATA[{|]]></text>"))).toEqual(names);
    expect(complete(component("<text>a&amp;{|</text>"))).toEqual(names);
    expect(complete(component("", ' gap="{|"'))).toEqual(names);
  });

  it("後ろが壊れていても出す", () => {
    expect(complete('<component><param name="x" /><text text="{|')).toEqual(["{x}"]);
    expect(complete('<component><param name="x" /><text>{|')).toEqual(["{x}"]);
  });

  it("for の番号は、内側から並べ、同じ名前は1つにする", () => {
    const inner = (attrs: string) =>
      component(`<for count="2" counter="n"><for ${attrs}><text>{|</text></for></for>`);
    expect(complete(inner('columns="2" rows="2" counter="数" rowCounter="r" columnCounter="c"'))).toEqual([
      "{数}",
      "{r}",
      "{c}",
      "{n}",
      "{title}",
    ]);
    expect(complete(inner('count="2" rowCounter="r"'))).toEqual(["{n}", "{title}", "{数}"]);
    expect(complete('<screen><list><for count="2" counter="n"><item>{|</item></for></list></screen>')).toEqual(["{n}"]);
  });

  it("置き換わらない所では出さない", () => {
    expect(complete(component('<use component="{|" />'))).toEqual([]);
    expect(complete(component('<use component="b"><set name="{|" /></use>'))).toEqual([]);
    expect(complete(component("", ' name="{|"'))).toEqual([]);
    expect(complete('<component><param name="x" default="{|" /></component>')).toEqual([]);
    expect(complete(component("<!-- {| -->"))).toEqual([]);
    expect(complete(component("<text {|></text>"))).toEqual([]);
    expect(complete(component('<text width="1" {|></text>'))).toEqual([]);
    expect(complete(component("<{|"))).toEqual([]);
    expect(complete("<screen><text>{|</text></screen>")).toEqual([]);
    expect(complete('<screen><for counter="n" count="{|"></for></screen>')).toEqual([]);
    expect(complete('<screen><button><for count="2" counter="n">{|</for></button></screen>')).toEqual([]);
    expect(complete(component("<text>{title}|</text>"))).toEqual([]);
  });

  it("記号のある名前は、置き換えて書く", () => {
    expect(complete('<component><param name="a&amp;b" /><text>{|</text></component>')).toEqual(["{a&amp;b}"]);
  });
});

describe("色付け", () => {
  const colored = (source: string) =>
    findPlaceholders(stateOf(source), 0, source.length).map(({ from, to }) => source.slice(from, to));

  it("置き換わる所だけを選ぶ", () => {
    expect(
      colored(
        component(
          '<text text="{title}">{数}個{なし}{ title}</text><use component="{title}"><set name="{title}" value="{数}" /></use><!-- {title} -->',
        ),
      ),
    ).toEqual(["{title}", "{数}", "{数}"]);
    expect(colored('<screen><text>{n}</text><for count="2" counter="n"><text>{n}</text></for></screen>')).toEqual([
      "{n}",
    ]);
    expect(colored('<component><param name="a&amp;b" /><text>{a&amp;b}</text></component>')).toEqual(["{a&amp;b}"]);
  });
});

describe("全体の値", () => {
  const vars = new Map([["年", { value: "2027", description: "表示する年" }], ["サイト", { value: "", description: "" }]]);
  const list = (marked: string, explicit = false) => {
    const context = new CompletionContext(stateOf(marked.replace("|", "")), marked.indexOf("|"), explicit);
    return completeVar(context, vars)?.options.map(({ label, detail }) => `${label} ${detail}`) ?? null;
  };
  const both = ["%年% 表示する年（2027）", "%サイト% 空"];

  it.each(['<screen url="%|"></screen>', "<screen><text>a%サ|</text></screen>", '<component><param default="%|"/></component>'])("%s で候補を出す", (source) => {
    expect(list(source)).toEqual(both);
  });
  it.each(['<screen name="%|"></screen>', "<screen><text>50%|</text></screen>", "<screen><text>%年%|</text></screen>", '<vars><var value="%|"/></vars>', "<screen><!-- %| --></screen>"])(
    "%s では候補を出さない",
    (source) => expect(list(source)).toBeNull(),
  );
  it("「50%」の後でも、呼び出せば候補を出す", () => expect(list("<screen><text>50%|</text></screen>", true)).toEqual(both));

  it("置き換わる所だけに色を付ける", () => {
    const source = '<screen name="%年%" url="%年%/a"><text>%年%と%ない%</text><!-- %年% --></screen>';
    const found = findPlaceholders(stateOf(source), 0, source.length, vars);
    expect(found.map(({ from, to }) => source.slice(from - 1, to))).toEqual(['"%年%', ">%年%"]);
  });
});
