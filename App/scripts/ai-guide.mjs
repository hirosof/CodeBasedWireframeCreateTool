// AI 用の説明ファイル（skills/ と public/ai-guide.md）を作る。
// リファレンス、サンプル、scripts/ai-guide.md、アプリのバージョンを変えたら作り直す。npm run build でも、最初に実行する。
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const app = join(dirname(fileURLToPath(import.meta.url)), "..");
const server = await createServer({
  root: app,
  configFile: false,
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { createAiGuide } = await server.ssrLoadModule("/src/core/aiGuide.ts");
  const { version } = JSON.parse(readFileSync(join(app, "package.json"), "utf8"));
  const files = createAiGuide(readFileSync(join(app, "scripts/ai-guide.md"), "utf8"), version);
  // 分け方を変えたときに、古いファイルを残さない
  rmSync(join(app, "../skills/codebased-wireframe/reference"), { recursive: true, force: true });
  for (const [path, content] of Object.entries(files)) {
    const output = join(app, "..", path);
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, content);
    console.log(`${path}: ${content.length}文字`);
  }
} finally {
  await server.close();
}
