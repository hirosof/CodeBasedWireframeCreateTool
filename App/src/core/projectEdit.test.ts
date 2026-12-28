import { describe, expect, it } from "vitest";
import { newComponentCode } from "./newFile";
import { joinProject, projectName, splitProject } from "./project";
import type { Project } from "./project";
import {
  addEntry,
  countUses,
  duplicateEntry,
  moveEntry,
  removeEntry,
  renameEntry,
  renameProject,
  takePasted,
  uniqueName,
  wrapScreen,
} from "./projectEdit";

function split(source: string): Project {
  const result = splitProject(source);
  if ("errors" in result) throw new Error(result.errors[0].message);
  return result.project;
}
/** 書き戻した内容が、もう一度分けられることも確かめる */
function join(project: Project): string {
  const source = joinProject(project);
  expect(split(source).entries).toHaveLength(project.entries.length);
  return source;
}

const SOURCE = `<project>
  <component name="a"/>

  <!-- 一 -->
  <screen name="1">
    <use component="a" />
  </screen> <!-- 行末 -->

  <screen name="2"/>
</project>
`;

describe("追加", () => {
  it("同じ種類の最後に、周りの字下げで加える", () => {
    const { project, id } = addEntry(split(SOURCE), "component", newComponentCode('b&"'));
    expect(id).toBe(3);
    expect(join(project)).toBe(
      SOURCE.replace(
        '<component name="a"/>\n',
        '<component name="a"/>\n\n  <component name="b&amp;&quot;">\n\n  </component>\n',
      ),
    );
    expect(join(addEntry(project, "screen", "<screen/>").project)).toContain(
      '<screen name="2"/>\n\n  <screen/>\n</project>',
    );
  });

  it("最初の共通部品は、画面より前に置く", () => {
    const { project } = addEntry(split("<project>\n  <screen/>\n</project>"), "component", "<component/>");
    expect(join(project)).toBe("<project>\n  <component/>\n\n  <screen/>\n</project>");
  });

  it.each(['<project name="x" />\n', '<project name="x"></project>\n', '<project name="x">\n</project>\n'])(
    "空のプロジェクトに加える: %j",
    (source) => {
      const { project } = addEntry(split(source), "screen", "<screen/>");
      expect(join(project)).toBe('<project name="x">\n    <screen/>\n</project>\n');
    },
  );

  it("消した番号を使い回さない", () => {
    const { project } = removeEntry(split(SOURCE), 2);
    expect(addEntry(project, "screen", "<screen/>").id).toBe(3);
  });
});

it("貼り付けたコードは、全体の字下げと、画面の version を除いて加える", () => {
  const pasted = '    <screen version="1" name="3">\n        <text>a</text>\n\n    </screen>\n';
  const code = takePasted(pasted);
  expect(code).toBe('<screen name="3">\n    <text>a</text>\n\n</screen>');
  expect(join(addEntry(split(SOURCE), "screen", code).project)).toContain(
    '  <screen name="3">\n      <text>a</text>\n\n  </screen>\n</project>',
  );
  expect(takePasted('<component name="a">\n</component>\n')).toBe('<component name="a">\n</component>');
  expect(takePasted('<!-- 前 -->\n<screen version="1">\n  <!-- 中 -->\n</screen> <!-- 後 -->\n')).toBe('<screen>\n  <!-- 中 -->\n</screen>');
});

describe("名前の変更", () => {
  it("共通部品を呼び出している use も、壊れた画面の中まで書き換える", () => {
    const project = split(SOURCE);
    project.entries[2].code = '<screen name="2"><box><use width="8" component=\' a \'/><use component="ab"/>';
    expect(countUses(project, "a")).toBe(2);
    const { entries } = renameEntry(project, 0, "a", "<新>");
    expect(entries.map(({ code }) => code)).toEqual([
      '<component name="&lt;新>"/>',
      '<screen name="1">\n  <use component="&lt;新>" />\n</screen>',
      '<screen name="2"><box><use width="8" component="&lt;新>"/><use component="ab"/>',
    ]);
  });

  it("画面の名前を変えても、同じ名前の共通部品の呼び出しは変えない", () => {
    const source = '<project>\n<component name="a"/><screen name="a"><use component="a"/></screen></project>';
    expect(join(renameEntry(split(source), 1, "a", "b"))).toBe(source.replace('screen name="a"', 'screen name="b"'));
  });

  it("重複した2つ目の共通部品では、呼び出しを変えない", () => {
    const source = '<project><component name="a"/><component name="a"/><screen><use component="a"/></screen></project>';
    expect(join(renameEntry(split(source), 1, "a", "b"))).toBe(
      '<project><component name="a"/><component name="b"/><screen><use component="a"/></screen></project>',
    );
  });

  it("名前がなければ足す", () => {
    expect(join(renameEntry(split('<project><screen gap="8"/></project>'), 0, "", "x"))).toBe(
      '<project><screen name="x" gap="8"/></project>',
    );
  });

  it.each(["<project/>", '<!-- <project name="z"> -->\n<project name="x">\n  <screen name="y"/>\n</project>'])(
    "プロジェクトの名前を変える: %s",
    (source) => {
      const project = renameProject(split(source), "新しい名前");
      expect(projectName(split(join(project)))).toBe("新しい名前");
      expect(project.entries).toEqual(split(source).entries);
    },
  );
});

it("複製は、すぐ下に別の名前で置く", () => {
  const { project, id } = duplicateEntry(split(SOURCE), 1, "1 (2)");
  expect(id).toBe(3);
  expect(join(project)).toBe(
    SOURCE.replace(
      "<!-- 行末 -->\n",
      '<!-- 行末 -->\n\n  <screen name="1 (2)">\n    <use component="a" />\n  </screen>\n',
    ),
  );
});

it.each([
  ["a", [], "a"],
  ["a", ["a"], "a (2)"],
  ["a", ["a", "a (2)"], "a (3)"],
  ["a (2)", ["a", "a (2)"], "a (3)"],
])("%s は、%j があれば %s にする", (name, used, expected) => {
  expect(uniqueName(name, used)).toBe(expected);
});

describe("並べ替えと削除", () => {
  const LIST = `<project>
  <!-- あ -->
  <screen name="1"/> <!-- い -->

  <component/>

  <screen name="2"/>
</project>`;

  it("同じ種類の中で入れ替え、コメントは一緒に動かし、空行は場所に残す", () => {
    const moved = moveEntry(split(LIST), 0, 1);
    expect(join(moved)).toBe(`<project>
  <screen name="2"/>

  <component/>

  <!-- あ -->
  <screen name="1"/> <!-- い -->
</project>`);
    expect(join(moveEntry(moved, 0, -1))).toBe(LIST);
  });

  it("端では動かさない", () => {
    const project = split(LIST);
    expect(moveEntry(project, 0, -1)).toBe(project);
    expect(moveEntry(project, 1, 1)).toBe(project);
  });

  it("消すと、付いているコメントも消え、同じ種類の隣を選ぶ", () => {
    const { project, next } = removeEntry(split(LIST), 0);
    expect(next).toBe(2);
    expect(join(project)).toBe('<project>\n  <component/>\n\n  <screen name="2"/>\n</project>');
    expect(removeEntry(split(LIST), 2).next).toBe(0);
    expect(removeEntry(split(LIST), 1).next).toBe(0);
    expect(removeEntry(split("<project><screen/></project>"), 0).next).toBeNull();
  });
});

describe(".wfdata からの変更", () => {
  it("version を移し、コメントと字下げを保つ", () => {
    const project = wrapScreen('<?xml version="1.0"?>\n<!-- 注 -->\n<screen version="1" name="a">\n    <text>x</text>\n</screen>\n');
    expect(join(project)).toBe(
      '<project version="1" name="無題">\n    <!-- 注 -->\n    <screen name="a">\n        <text>x</text>\n    </screen>\n</project>\n',
    );
  });

  it("書きかけで壊れていても、内容を失わない", () => {
    expect(wrapScreen("<screen><row>").entries).toMatchObject([{ code: "<screen><row>" }]);
  });
});
