import { describe, expect, it } from "vitest";
import { exportScreen } from "./exchange";
import type { WfNode } from "./model";
import { parseScreen } from "./parse";
import { createProjectParser } from "./project";
import type { EntrySource } from "./project";

const screenOf = (inner: string) => `<screen version="1" name="画面">${inner}</screen>`;
const parse = (inner: string) => {
  const { screen, diagnostics } = parseScreen(screenOf(inner));
  return { nodes: screen!.children, messages: diagnostics.map(({ message }) => message) };
};

/** 位置と、何から作った部品かを除いて比べる */
const IGNORED = ["span", "nameSpan", "component", "generated"];
const strip = (value: unknown): unknown =>
  JSON.parse(JSON.stringify(value, (key, item) => (IGNORED.includes(key) ? undefined : item)));

/** くり返さずに書いたものと、同じ表示になるか */
function same(inner: string, expected: string) {
  const { nodes, messages } = parse(inner);
  expect(messages).toEqual([]);
  expect(strip(nodes)).toEqual(strip(parse(expected).nodes));
}

/** 中のすべての文字を、書いた順に並べる */
const textsOf = (nodes: readonly WfNode[]): string[] =>
  nodes.flatMap((node) => ("children" in node ? textsOf(node.children) : "text" in node ? [node.text] : []));

const cell = (inner: string) => (inner ? `<column width="fill">${inner}</column>` : '<column width="fill" />');

describe("count で並べる", () => {
  it("中身を、その回数だけ書いたのと同じになる", () => {
    same(
      '<row gap="8"><for count="2" counter="n"><text>{n}</text><button>b{n}</button></for></row>',
      '<row gap="8"><text>1</text><button>b1</button><text>2</text><button>b2</button></row>',
    );
    same('<text>前</text><for count="0"><text>x</text></for>', "<text>前</text>");
    same('<for count="2" counter="n" start="0"><text text="{n}" /></for>', "<text>0</text><text>1</text>");
  });

  it("項目、行、セルにも使える", () => {
    const item = '<for count="2" counter="n"><item>項目{n}</item></for>';
    const items = "<item>項目1</item><item>項目2</item>";
    for (const name of ["list", "menu", "tabs", "select"]) same(`<${name}>${item}</${name}>`, `<${name}>${items}</${name}>`);
    same('<tabs selected="項目2">' + item + "</tabs>", '<tabs selected="項目2">' + items + "</tabs>");
    same(
      '<table><for count="2" counter="r"><tr><for count="2" counter="c"><td>{r}-{c}</td></for></tr></for></table>',
      "<table><tr><td>1-1</td><td>1-2</td></tr><tr><td>2-1</td><td>2-2</td></tr></table>",
    );
  });

  it("gap は、並べた部品どうしの間だけに使う", () => {
    const gaps = (inner: string) => {
      const { nodes, messages } = parse(inner);
      expect(messages).toEqual([]);
      return nodes.map(({ gapBefore }) => gapBefore ?? null);
    };
    const x = "<text>x</text>";
    expect(gaps(`${x}<for count="3" gap="8">${x}</for>${x}`)).toEqual([null, null, 8, 8, null]);
    expect(gaps(`<for count="2" gap="0">${x}${x}</for>`)).toEqual([null, 0, 0, 0]);
    // 続けて書いた <for> の間には使わない
    expect(gaps(`<for count="2" gap="8">${x}</for><for count="2" gap="4">${x}</for>`)).toEqual([null, 8, null, 4]);
    // 入れ子では、内側で省略すれば外側に従う
    expect(gaps(`<for count="2" gap="8"><for count="2" gap="4">${x}</for></for>`)).toEqual([null, 4, 8, 4]);
    expect(gaps(`<for count="2" gap="8"><for count="2">${x}</for></for>`)).toEqual([null, 8, 8, 8]);
    expect(gaps(`<for count="2"><for count="2" gap="4">${x}</for></for>`)).toEqual([null, 4, null, 4]);
    // 格子は、全体で1つの部品として並ぶ。マスの中には使わない
    const grid = `<for columns="2" rows="1">${x}${x}</for>`;
    expect(gaps(`<for count="2" gap="8">${grid}</for>`)).toEqual([null, 8]);
    expect(JSON.stringify(strip(parse(`<for count="1" gap="8">${grid}</for>`).nodes))).not.toContain("gapBefore");
  });

  it("gap は、中の部品には伝わらない", () => {
    const { nodes } = parse('<for count="1" gap="8"><row><text>a</text><text>b</text></row></for>');
    expect(JSON.stringify(nodes)).not.toContain("gapBefore");
  });

  it("gap は、間隔を変えられない所では警告する", () => {
    const message = (name: string) => `<${name}> の直下では、「count」で並べる <for> に「gap」を使えません`;
    const item = '<for count="2" gap="8"><item>x</item></for>';
    for (const name of ["list", "menu", "tabs", "select"]) {
      expect(parse(`<${name}>${item}</${name}>`).messages).toEqual([message(name)]);
    }
    expect(parse('<table><tr><td><for count="2" gap="4"><badge>x</badge></for></td></tr></table>').messages).toEqual([message("td")]);
    const { nodes, messages } = parse('<grid columns="2"><for count="2" gap="8"><text>x</text></for></grid>');
    expect(messages).toEqual([`${message("grid")}。間隔は、<grid> の「gap」で決めます`]);
    expect(JSON.stringify(nodes)).not.toContain("gapBefore");
  });

  it("番号を宣言しなければ、{ } は普通の文字のまま", () => {
    same('<for count="1"><text>{n}</text></for>', "<text>{n}</text>");
  });
});

describe("格子で並べる", () => {
  it("段ごとに分け、最後の段の右側を空ける", () => {
    same(
      '<for columns="2" rows="2" lastColumns="1" gap="8" counter="n" rowCounter="r" columnCounter="c"><text>{n}:{r}-{c}</text></for>',
      `<column width="fill" gap="8"><row gap="8">${cell("<text>1:1-1</text>")}${cell("<text>2:1-2</text>")}</row>
       <row gap="8">${cell("<text>3:2-1</text>")}${cell("")}</row></column>`,
    );
  });

  it("項目の中では使えない", () => {
    const { nodes, messages } = parse('<list><for columns="2" rows="2"><item>x</item></for></list>');
    expect(messages).toEqual(["<list> の中では、「columns」と「rows」で並べられません。「count」を使ってください"]);
    expect(nodes).toMatchObject([{ items: [] }]);
  });
});

describe("誤り", () => {
  it.each([
    ["", "「count」か、「columns」と「rows」を書いてください。1回だけ描きます", 1],
    ['count="-1"', "「count」に「-1」は指定できません。0以上の整数で指定してください", 1],
    ['count="1.5"', "「count」に「1.5」は指定できません。0以上の整数で指定してください", 1],
    ['columns="2"', "「rows」がないため、1段として描きます", 2],
    ['rows="2"', "「columns」がないため、1列として描きます", 2],
    ['columns="0" rows="2"', "「columns」に「0」は指定できません。1以上の整数で指定してください", 2],
    ['columns="2" rows="2" lastColumns="3"', "「lastColumns」に「3」は指定できません。1〜2の整数で指定してください", 4],
    ['count="3" columns="2"', "「columns」と「rows」は、「count」と一緒には使えません。「count」だけを使います", 3],
    ['count="2" rowCounter="r"', "「rowCounter」は、「columns」と「rows」で並べるときだけ使えます", 2],
    ['count="2" gap="-1"', "「gap」に「-1」は指定できません。0以上の数値で指定してください", 2],
    ['count="2" start="5"', "「start」は、「counter」を書いたときだけ使えます", 2],
    ['count="2" counter="a b"', "番号の名前は、空白と「{」「}」を使わずに書いてください", 2],
    ['columns="1" rows="2" counter="n" rowCounter="n"', "「n」という番号が、ほかにもあります。最初のものを使います", 2],
  ])("<for %s>", (attrs, message, times) => {
    const { nodes, messages } = parse(`<for ${attrs}><text>x</text></for>`);
    expect(messages).toEqual([message]);
    expect(textsOf(nodes)).toHaveLength(times);
  });

  it("書けない所、dialog、外側に書けないものを警告する", () => {
    expect(parse('<button><for count="2">x</for></button>').messages).toHaveLength(1);
    expect(parse('<for count="2"><dialog name="a"/></for>').messages).toEqual(["<for> の中に <dialog> は書けません"]);
    expect(parse('<for count="2"><item>x</item></for>').messages).toEqual([
      "<item> は <list>、<menu>、<tabs>、<select> の中にだけ書けます",
    ]);
  });

  it("同じ場所の警告は1つにまとめ、一部の回だけなら何番目かを添える", () => {
    const heading = (counter: string) => `<for count="5" counter="n"><heading level="${counter}">x</heading></for>`;
    const reason = "使える値は 1、2、3 です";
    expect(parse(heading("9")).messages).toEqual([`「level」に「9」は指定できません。${reason}`]);
    expect(parse(heading("{n}")).messages).toEqual([`「level」に「4」は指定できません。${reason}（4番目など、2回）`]);
    expect(parse('<for count="4" counter="n"><heading level="{n}">x</heading></for>').messages).toEqual([
      `「level」に「4」は指定できません。${reason}（4番目）`,
    ]);
    expect(
      parse('<for count="2"><for count="4" counter="n"><heading level="{n}">x</heading></for></for>').messages,
    ).toEqual([`「level」に「4」は指定できません。${reason}（1番目の4番目など、2回）`]);
    expect(parse('<for count="3" counter="n"><text>{m}</text></for>').messages).toEqual([
      "「{m}」に当たる番号はありません。そのまま表示します",
    ]);
  });

  it("入れ子で同じ名前なら、内側を使って警告する", () => {
    const { nodes, messages } = parse('<for count="2" counter="n"><for count="2" counter="n"><text>{n}</text></for></for>');
    expect(textsOf(nodes)).toEqual(["1", "2", "1", "2"]);
    expect(messages).toEqual([
      "「n」は、外側の番号か <param> と同じ名前です。この <for> の中では、内側の番号を使います",
    ]);
  });
});

describe("上限", () => {
  const over = ["くり返しは、1画面で合計1000回までです。超えた分は表示されません"];

  it("入れ子は掛け合わせて数え、超えた所で止める", () => {
    const nested = (rows: number) =>
      parse(`<for count="${rows}"><for count="100"><text>x</text></for></for>`);
    expect(nested(10).messages).toEqual([]);
    expect(textsOf(nested(10).nodes)).toHaveLength(1000);
    expect(nested(11).messages).toEqual(over);
    expect(textsOf(nested(11).nodes)).toHaveLength(1000);
    expect(parse('<for count="999999999999"><text>x</text></for>').messages).toEqual(over);
  });

  it("格子で空けるマスも数える", () => {
    expect(parse('<for columns="999999999999" rows="1" lastColumns="1"><text>x</text></for>').messages).toEqual(over);
    expect(parse('<for columns="1000" rows="1" lastColumns="1"><text>x</text></for>').messages).toEqual([]);
  });
});

describe("共通部品と書き出し", () => {
  const COMPONENTS = [
    '<component name="カード"><param name="名前" default="仮" /><param name="件数" default="1" /><box title="{名前}"><list><for count="{件数}" counter="i"><item>{名前}-{i}</item></for></list></box></component>',
    '<component name="確認"><dialog name="確認"><text>x</text></dialog></component>',
    '<component name="多い"><for count="600"><text>x</text></for></component>',
  ];
  const project = (inner: string): EntrySource[] =>
    [...COMPONENTS, screenOf(inner)].map((code, id) => ({ id, kind: id < 3 ? "component" : "screen", code }));
  /** 画面の表示と、書き出したものの表示を比べる */
  function run(inner: string) {
    const entries = project(inner);
    const shown = createProjectParser()(entries).get(3)!;
    const exported = exportScreen(entries, 3);
    if ("error" in exported) throw new Error(exported.error);
    const again = parseScreen(exported.source);
    expect(again.diagnostics).toEqual([]);
    expect(exported.source).not.toMatch(/_repeated|<use|<set|<param/);
    expect(strip(again.screen!.children)).toEqual(strip(shown.screen!.children));
    return { messages: shown.diagnostics.map(({ message }) => message), source: exported.source };
  }

  it("番号を set で渡せ、書き出しでは展開する", () => {
    const { messages, source } = run(`
    <for columns="2" rows="2" lastColumns="1" gap="8" counter="n">
        <use component="カード" width="fill">
            <set name="名前" value="商品{n}" />
            <set name="件数" value="{n}" />
        </use>
    </for>
    <row><for count="2" counter="n"><use component="カード"><set name="名前" value="a&amp;{n}" /></use></for></row>`);
    expect(messages).toEqual([]);
    expect(source).toContain("商品3-3");
    expect(source).not.toContain("<for");
  });

  it("count の gap は、書き出しで展開しても残す", () => {
    const { messages, source } = run(`
    <row gap="16">
        <text>前</text>
        <for count="2" counter="n" gap="8">
            <use component="カード" width="fill" />
            <for count="2" gap="4"><badge>{n}</badge></for>
        </for>
    </row>
    <row><for count="2" gap="8"><use component="カード" /></for></row>`);
    expect(messages).toEqual([]);
    expect(source).toContain('<for count="1" gap="8">');
  });

  it("中に use のない for は、そのまま書き出す", () => {
    const inner = '<for count="2" counter="n"><text>{n}</text></for>';
    expect(run(inner).source).toContain(inner);
  });

  it("dialog を入れた共通部品は使えず、書き出しにも残さない", () => {
    expect(run('<for count="2"><text>a</text><use component="確認" /></for>').messages).toEqual([
      "「確認」は <dialog> を入れた共通部品のため、<for> の中には書けません",
    ]);
  });

  it("共通部品の中の回数も、呼び出した分だけ数える", () => {
    expect(run('<use component="多い" />').messages).toEqual([]);
    expect(run('<use component="多い" /><use component="多い" />').messages).toEqual([
      "くり返しが、1画面の上限（合計1000回）を超えるため、「多い」は表示されません",
    ]);
  });

  it("外側の番号は、共通部品の中からは見えない", () => {
    const entries: EntrySource[] = [
      { id: 0, kind: "component", code: '<component name="a"><param name="x" default="" /><text>{n}</text></component>' },
      { id: 1, kind: "screen", code: screenOf('<for count="1" counter="n"><use component="a" /></for>') },
    ];
    expect(textsOf(createProjectParser()(entries).get(1)!.screen!.children)).toEqual(["{n}"]);
  });
});
