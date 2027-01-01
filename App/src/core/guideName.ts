/** AI 用の説明ファイルの種類。skill はスキルの ZIP、guide は1ファイル版 */
export type GuideKind = "skill" | "guide";

/** 保存するときの名前。配布するもの（scripts/make-extras.ps1）とそろえる */
export const guideFileName = (kind: GuideKind) =>
  `CodeBasedWireframeCreateTool_${__APP_VERSION__}_${kind === "skill" ? "ai-skill.zip" : "ai-guide.md"}`;
