import {
  ELEMENT_DOCS,
  GROUPS,
  TOPIC_DOCS,
  describeChildren,
  describeParents,
  listAttrs,
} from "./reference";
import type { ElementName, Example, TopicDoc } from "./reference";
import { SAMPLES } from "./samples";

/*
 * AI 用の説明ファイルの内容を作る。アプリから保存するものは guideFiles.ts で、ここから作る。
 * 手で書く部分は scripts/ai-guide.md に置き、npm run ai-guide で書き出す。
 */

const SKILL_DESCRIPTION =
  "CodeBasedWireframeCreateTool で開けるワイヤーフレーム（.wfdata、.wfproj）を XML で書く。" +
  "画面のワイヤーフレームや画面設計の下書きを頼まれたとき、.wfdata か .wfproj を作る、直す、元にして画面を実装するときに使う。";

const codeBlock = (code: string) => `\`\`\`xml\n${code.trim()}\n\`\`\``;

const tableRow = (cells: readonly string[]) =>
  `| ${cells.map((cell) => cell.replace(/\|/g, "\\|")).join(" | ")} |`;

const table = (columns: readonly string[], rows: readonly (readonly string[])[]) =>
  [tableRow(columns), tableRow(columns.map(() => "---")), ...rows.map(tableRow)].join("\n");

const bullets = (notes: readonly string[]) => notes.map((note) => `- ${note}`).join("\n");

const describeExample = ({ xml, component }: Example) =>
  component ? ["共通部品：", codeBlock(component), "画面：", codeBlock(xml)] : [codeBlock(xml)];

function describeTopic(topic: TopicDoc): string[] {
  const { title, summary, columns = ["書き方", "意味"], rows, notes = [], examples } = topic;
  return [
    `### ${title}`,
    `${summary}。`,
    table(columns, rows),
    ...(notes.length > 0 ? [bullets(notes)] : []),
    ...examples.flatMap(describeExample),
  ];
}

function describeElement(name: ElementName): string[] {
  const { summary, notes = [], examples } = ELEMENT_DOCS[name];
  const attrs = listAttrs(name);
  const columns = ["属性", "説明", "値", "省略したとき"];
  const rows = attrs.map((attr) => [`\`${attr.name}\``, attr.summary, attr.values, attr.omitted]);
  return [
    `### ${name}`,
    `${summary}。`,
    bullets([`書ける場所：${describeParents(name)}`, `中に書けるもの：${describeChildren(name)}`, ...notes]),
    ...(attrs.length > 0 ? [table(columns, rows)] : []),
    ...examples.flatMap(describeExample),
  ];
}

interface Section {
  title: string;
  /** スキルでのファイル名 */
  file: string;
  /** 目次に出す、項目の名前と説明 */
  index: readonly (readonly [string, string])[];
  blocks: readonly string[];
}

const GROUP_FILES: Record<string, string> = {
  配置: "layout.md",
  文字: "text.md",
  入力: "input.md",
  表示: "display.md",
  重ね表示: "dialog.md",
  くり返し: "repeat.md",
  画面と項目: "structure.md",
  プロジェクト: "project.md",
};

/** 部品と属性の一覧と、画面全体の例 */
const SECTIONS: readonly Section[] = [
  {
    title: "共通の話題",
    file: "topics.md",
    index: Object.values(TOPIC_DOCS).map(({ title, summary }) => [title, summary]),
    blocks: Object.values(TOPIC_DOCS).flatMap(describeTopic),
  },
  ...GROUPS.map(({ title, names }): Section => ({
    title,
    file: GROUP_FILES[title],
    index: names.map((name) => [`\`<${name}>\``, ELEMENT_DOCS[name].summary]),
    blocks: names.flatMap(describeElement),
  })),
  {
    title: "画面全体の例",
    file: "samples.md",
    index: SAMPLES.map(({ title, description }) => [title, description]),
    blocks: SAMPLES.flatMap(({ title, description, code }) => [
      `### ${title}`,
      `${description}。`,
      codeBlock(code),
    ]),
  },
];

const describeIndex = () => [
  "## 部品の目次",
  "使う部品があるファイルだけを読みます。全部を読む必要はありません。",
  ...SECTIONS.flatMap(({ title, file, index }) => [
    `### ${title}：[reference/${file}](reference/${file})`,
    bullets(index.map(([name, summary]) => `${name}：${summary}`)),
  ]),
];

const toFile = (blocks: readonly string[]) => `${blocks.join("\n\n")}\n`;

/** 書き出すファイルの、リポジトリの中での場所と内容。guide は手で書いた部分、version はアプリのバージョン */
export function createAiGuide(guide: string, version: string): Record<string, string> {
  const intro = (place: string) =>
    guide.replace(/\r\n/g, "\n").trim().replaceAll("{{一覧}}", place).replaceAll("{{バージョン}}", version);
  return {
    "skills/codebased-wireframe/SKILL.md": toFile([
      `---\nname: codebased-wireframe\ndescription: ${SKILL_DESCRIPTION}\n---`,
      intro("最後の「部品の目次」に並べたファイル"),
      ...describeIndex(),
    ]),
    ...Object.fromEntries(
      SECTIONS.map(({ title, file, blocks }) => [
        `skills/codebased-wireframe/reference/${file}`,
        toFile([`# ${title}`, ...blocks.map((block) => block.replace(/^###/, "##"))]),
      ]),
    ),
    "App/public/ai-guide.md": toFile([
      intro("この文書の「共通の話題」から後"),
      ...SECTIONS.flatMap(({ title, blocks }) => [`## ${title}`, ...blocks]),
    ]),
  };
}
