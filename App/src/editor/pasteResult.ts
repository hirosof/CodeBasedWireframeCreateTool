import type { Pasted, PastedCode } from "../core/pasted";

export interface PasteResult {
  /** 開く、または入れるコード。できなければ null */
  accepted: PastedCode | null;
  /** 欄の下に出す説明 */
  message: string;
}

const refuse = (message: string): PasteResult => ({ accepted: null, message });

/** 貼られたものをどう扱うか、またはなぜ扱えないかを決める */
export function describePasted(pasted: Pasted, target: "file" | "project"): PasteResult {
  const opens = target === "file";
  switch (pasted.kind) {
    case "empty":
      return refuse("");
    case "blocks":
      return refuse("コードブロックが複数あります。1つだけ貼ってください");
    case "none":
      return refuse(`${opens ? "<screen> か <project>" : "<screen>、<component>、<project>"} のコードが見つかりません`);
    case "other": {
      const { name, known } = pasted;
      if (known) return refuse(`<${name}> だけでは${opens ? "開けません" : "入れられません"}。画面のコードの中に貼ってください`);
      const wanted = opens ? "<screen> か <project>" : "<screen>、<component>、<project> のいずれか";
      return refuse(`<${name}> という要素はありません。${wanted}のコードを貼ってください`);
    }
  }

  if (!opens && pasted.problem) {
    const { line, message } = pasted.problem;
    return refuse(`誤りがあるため、入れられません（コードの${line}行目：${message}）`);
  }
  switch (pasted.kind) {
    case "screen":
      if (!opens) return { accepted: pasted, message: "画面を1つ追加します" };
      return {
        accepted: pasted,
        message: pasted.problem ? "画面1つ。XML に誤りがあります。開くと、誤りの場所がわかります" : "画面1つ",
      };
    case "component":
      return opens
        ? refuse("共通部品だけでは開けません。プロジェクトを開き、一覧の「コードを貼り付け」から入れてください")
        : { accepted: pasted, message: "共通部品を1つ追加します" };
    case "project": {
      if (pasted.problem) {
        const message = "プロジェクト。誤りがあるため、画面ごとに分けずに開きます。開くと、誤りの場所がわかります";
        return { accepted: pasted, message };
      }
      const label = `プロジェクト（画面${pasted.screens}つ、共通部品${pasted.components}つ）`;
      return { accepted: pasted, message: opens ? label : `今の内容を、貼った${label}に置き換えます` };
    }
  }
}
