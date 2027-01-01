import { expect, it } from "vitest";
import { findParam, findReference, findSlot, findVar } from "./definition";

function at(marked: string, onTag = false) {
  return findReference(marked.replace("|", ""), marked.indexOf("|"), null, onTag);
}

it.each([
  ['<screen><u|se component="カード" /></screen>', null],
  ['<screen>|<use component="カード" /></screen>', null],
  ['<screen><use component="カード" />|</screen>', null],
  ['<screen><use component="カー|ド"></use></screen>', null],
  ['<screen><use component="カード">\n  |\n</use></screen>', null],
  ['<screen><use component="カード"></u|se></screen>', null],
  ['<screen><use component="カード"><set name="名|前" value="a" /></use></screen>', "名前"],
  ['<screen><use component="カード"><set value="a|" /></use></screen>', null],
  ['<screen><use component=" カード " wid|', null],
])("%s", (source, param) => {
  expect(at(source)).toMatchObject({ component: "カード", param });
});

it("content のタグでは、差し込み口の名前を返す。中の部品は対象にしない", () => {
  const body = (inner: string) => `<screen><use component="枠">${inner}</use></screen>`;
  expect(at(body('<content na|me="左"><text>a</text></content>'))).toMatchObject({ component: "枠", param: null, slot: "左" });
  expect(at(body('<content name="左"><te|xt>a</text></content>'))).toBeNull();
  expect(at(body("<te|xt>a</text>"))).toBeNull();
  const source = '<component name="枠"><slot /><row><slot name="左" /></row></component>';
  expect(source.slice(findSlot(source, "左")!)).toMatch(/^ name="左"/);
  expect(findSlot(source, "右")).toBeNull();
});

it("文字参照を戻して読む", () => {
  expect(at('<use component="A &amp; B"| />')?.component).toBe("A & B");
});

it.each(['<screen>|<text>a</text></screen>', '<screen><te|xt>a</text><use component="a" /></screen>', '<set na|me="a" />', "|"])(
  "use の外：%s",
  (source) => expect(at(source)).toBeNull(),
);

it("タグの上だけを対象にできる", () => {
  expect(at('<use component="a">\n | \n</use>', true)).toBeNull();
  expect(at('<use compo|nent="a"></use>', true)).not.toBeNull();
  expect(at('<use component="a"></u|se>', true)).not.toBeNull();
});

it("開始タグの範囲を返す", () => {
  const source = '<use component="a"><set name="b" value="c" /></use>';
  const text = (position: number) => {
    const { from, to } = findReference(source, position, null)!.tag;
    return source.slice(from, to);
  };
  expect(text(source.length - 2)).toBe('<use component="a">');
  expect(text(source.indexOf("value"))).toBe('<set name="b" value="c" />');
});

it("param の場所を、名前の直後で返す", () => {
  const source = '<component name="カード"><param name="題" /><param name="名前" /><box title="{名前}" /></component>';
  expect(source.slice(findParam(source, "名前")!)).toMatch(/^ name="名前"/);
  expect(findParam(source, "ない")).toBeNull();
});

it("%名前% の上では、全体の値を示す", () => {
  const vars = new Map([["年", { value: "1", description: "" }]]);
  const at = (marked: string, onTag = false) => {
    const found = findReference(marked.replace("|", ""), marked.indexOf("|"), vars, onTag);
    return found && (found.variable ?? found.component);
  };
  expect(at('<use component="c"><set name="a" value="x%年|%"/></use>')).toBe("年");
  expect(at('<use component="c"><set name="a" value="%ない|%"/></use>')).toBe("c");
  expect(at("<text>a%年%|</text>", true)).toBe("年");
  expect(at("<text>|%年%</text>")).toBe("年");
  expect(at("<text>a|a%年%</text>")).toBeNull();
  expect(at('<screen name="%年|%"/>')).toBeNull();
  expect(at("<!-- %年|% -->")).toBeNull();
  expect(findVar('<vars><var name="a" value="1"/><var name="年" value="2"/></vars>', "年")).toBe(35);
});
