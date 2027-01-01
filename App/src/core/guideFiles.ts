import guide from "../../scripts/ai-guide.md?raw";
import { createAiGuide } from "./aiGuide";
import type { GuideKind } from "./guideName";
import { createZip } from "./zip";

const SKILLS = "skills/";

/** アプリから保存する、AI 用の説明ファイルの中身。配布するものと同じにする */
export function createGuideFile(kind: GuideKind): Uint8Array<ArrayBuffer> {
  const files = createAiGuide(guide, __APP_VERSION__);
  const encode = (text: string) => new TextEncoder().encode(text);
  if (kind === "guide") return encode(files["App/public/ai-guide.md"]);
  const skill = Object.entries(files)
    .filter(([path]) => path.startsWith(SKILLS))
    .map(([path, text]) => ({ name: path.slice(SKILLS.length), bytes: encode(text) }));
  return createZip(skill, new Date());
}
