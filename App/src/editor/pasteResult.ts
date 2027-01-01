import { countAdded, planImport } from "../core/importEntries";
import type { Pasted, PastedCode } from "../core/pasted";
import type { Project } from "../core/project";
import { VARS_LABEL } from "../core/vars";

export interface PasteResult {
  /** 開く、または入れるコード。できなければ null */
  accepted: PastedCode | null;
  /** 欄の下に出す説明 */
  message: string;
}

const refuse = (message: string): PasteResult => ({ accepted: null, message });

/** 貼られたものをどう扱うか、またはなぜ扱えないかを決める。project は入れる先。新しいファイルとして開くなら null */
export function describePasted(pasted: Pasted, project: Project | null): PasteResult {
  const opens = project === null;
  switch (pasted.kind) {
    case "empty":
      return refuse("");
    case "blocks":
      return refuse("コードブロックが複数あります。1つだけ貼ってください");
    case "none":
      return refuse(`${opens ? "<screen> か <project>" : "<screen>、<component>、<project>"} のコードが見つかりません`);
    case "other": {
      const { name, known } = pasted;
      if (name === "vars" || name === "var") {
        return refuse(`<${name}> だけでは${opens ? "開けません" : "入れられません"}。一覧の「${VARS_LABEL}」を選び、コード欄に貼ってください`);
      }
      if (known) return refuse(`<${name}> だけでは${opens ? "開けません" : "入れられません"}。画面のコードの中に貼ってください`);
      const wanted = opens ? "<screen> か <project>" : "<screen>、<component>、<project> のいずれか";
      return refuse(`<${name}> という要素はありません。${wanted}のコードを貼ってください`);
    }
  }

  if (!opens && pasted.kind !== "project" && pasted.mixed) {
    return refuse("画面を含めて2つ以上を並べて貼るときは、全体を <project> で囲んでください");
  }
  if (!opens && pasted.problem) {
    const { line, message } = pasted.problem;
    return refuse(`誤りがあるため、入れられません（コードの${line}行目：${message}）`);
  }
  switch (pasted.kind) {
    case "screen":
      if (project) return { accepted: pasted, message: "画面を1つ追加します" };
      return {
        accepted: pasted,
        message: pasted.problem ? "画面1つ。XML に誤りがあります。開くと、誤りの場所がわかります" : "画面1つ",
      };
    case "component": {
      if (!project) {
        return refuse("共通部品だけでは開けません。プロジェクトを開き、一覧の「コードを貼り付け」から入れてください");
      }
      const entries = pasted.entries.filter(({ kind }) => kind === "component");
      const added = countAdded(planImport(project, entries, new Set(entries.map(({ id }) => id))));
      const same = entries.length - added;
      if (added === 0) return refuse("同じ共通部品がすでにあるため、追加するものはありません");
      const note = same > 0 ? `。${same}つは、同じものがすでにあるため追加しません` : "";
      return { accepted: pasted, message: `共通部品を${added}つ追加します${note}` };
    }
    case "project": {
      if (pasted.problem) {
        const message = "プロジェクト。誤りがあるため、画面ごとに分けずに開きます。開くと、誤りの場所がわかります";
        return { accepted: pasted, message };
      }
      const count = (own: string) => pasted.entries.filter(({ kind }) => kind === own).length;
      const message = `プロジェクト（画面${count("screen")}つ、共通部品${count("component")}つ）`;
      return { accepted: pasted, message };
    }
  }
}
