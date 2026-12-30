import { describe, expect, it } from "vitest";
import { newComponentCode } from "./newFile";
import { joinProject, projectName, splitProject } from "./project";
import type { Project } from "./project";
import {
  addEntry,
  countUses,
  duplicateEntry,
  moveEntry,
  moveToFolder,
  raiseFolder,
  removeEntry,
  renameEntry,
  renameFolder,
  renameProject,
  setFolder,
  takePasted,
  uniqueName,
  wrapScreen,
} from "./projectEdit";
import { groupByFolder } from "./folders";
import { createProjectParser } from "./project";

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

describe("フォルダー", () => {
  /** 番号は、書いた順に 0 から付く */
  const project = split(`<project>
  <screen name="a" folder="P"/>

  <component name="x" folder="P"/>

  <!-- b の前 -->
  <screen name="b"/>

  <screen name="c" folder="Q"/>

  <screen name="d" folder="P"/>

  <screen name="e"/>
</project>`);
  const folderOf = (target: Project) => (id: number) => createProjectParser()(target.entries).get(id)!.folder;
  /** 一覧での並び。「P:a,d」のように、フォルダーごとにまとめる */
  function list(target: Project, kind = "screen"): string {
    join(target);
    const results = createProjectParser()(target.entries);
    const items = target.entries.filter((entry) => entry.kind === kind).map(({ id }) => results.get(id)!);
    const { folders, loose } = groupByFolder(items);
    const names = (group: { name: string }[]) => group.map(({ name }) => name).join(",");
    return [...folders.map((folder) => `${folder.name}:${names(folder.items)}`), names(loose)].join(" ");
  }
  const P = { name: "P", ids: [0, 4] };
  const Q = { name: "Q", ids: [3] };

  it("folder を name の後に書き、空文字なら除く", () => {
    expect(setFolder('<screen width="1" name="a" height="2">', 'x&"')).toBe(
      '<screen width="1" name="a" folder="x&amp;&quot;" height="2">',
    );
    expect(setFolder("<screen/>", "P")).toBe('<screen folder="P"/>');
    expect(setFolder("<screen folder='P' name=\"a\"/>", "Q")).toBe('<screen folder="Q" name="a"/>');
    expect(setFolder('<screen name="a"\n  folder="P" width="1"/>', "")).toBe('<screen name="a" width="1"/>');
    expect(setFolder('<screen name="a"><box folder="P"/></screen>', "")).toBe('<screen name="a"><box folder="P"/></screen>');
  });

  it("同じフォルダーの中だけで並べ替える", () => {
    expect(list(project)).toBe("P:a,d Q:c b,e");
    expect(list(moveEntry(project, 4, -1, folderOf(project)))).toBe("P:d,a Q:c b,e");
    expect(list(moveEntry(project, 5, -1, folderOf(project)))).toBe("P:a,d Q:c e,b");
    expect(moveEntry(project, 3, -1, folderOf(project))).toBe(project);
  });

  it("移動先の最後に入れ、共通部品の位置は変えない", () => {
    expect(list(moveToFolder(project, [2], P))).toBe("P:a,d,b Q:c e");
    expect(list(moveToFolder(project, [0], Q))).toBe("Q:c,a P:d b,e");
    const added = moveToFolder(project, [2], { name: "R", ids: [] });
    expect(list(added)).toBe("P:a,d Q:c R:b e");
    expect(list(moveToFolder(project, [0], { name: "", ids: [] }))).toBe("Q:c P:d b,e,a");
    expect(added.entries.findIndex(({ kind }) => kind === "component")).toBe(1);
    expect(list(added, "component")).toBe("P:x ");
    expect(join(added)).toContain('  <!-- b の前 -->\n  <screen name="b" folder="R"/>\n</project>');
  });

  it("フォルダーごと並べ替え、名前の変更と解除ができる", () => {
    const raised = raiseFolder(project, Q, P);
    expect(list(raised)).toBe("Q:c P:a,d b,e");
    expect(list(raiseFolder(raised, P, Q))).toBe("P:a,d Q:c b,e");
    expect(list(renameFolder(project, P, "管理"))).toBe("管理:a,d Q:c b,e");
    expect(list(moveToFolder(project, P.ids, { name: "", ids: [] }))).toBe("Q:c b,e,a,d");
  });

  it("フォルダーを指定して加え、複製は同じフォルダーのすぐ下に置く", () => {
    expect(list(addEntry(project, "screen", '<screen name="n"/>', P).project)).toBe("P:a,d,n Q:c b,e");
    expect(list(addEntry(project, "screen", '<screen name="n"/>').project)).toBe("P:a,d Q:c b,e,n");
    expect(list(duplicateEntry(project, 0, "a (2)").project)).toBe("P:a,a (2),d Q:c b,e");
  });

  it("消したら、同じフォルダーの隣を選ぶ。なければ、同じ種類の隣を選ぶ", () => {
    expect(removeEntry(project, 0, folderOf(project)).next).toBe(4);
    expect(removeEntry(project, 4, folderOf(project)).next).toBe(0);
    expect(removeEntry(project, 3, folderOf(project)).next).toBe(4);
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
