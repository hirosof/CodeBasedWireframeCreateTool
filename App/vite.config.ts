import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import ui from "@nuxt/ui/vite";
// @ts-expect-error type error without @types/node package
import process from "node:process";
// @ts-expect-error type error without @types/node package
import { execFileSync } from "node:child_process";
import packageJson from "./package.json" with { type: "json" };
const host = process.env.TAURI_DEV_HOST;

/** ビルド元のコミットの番号。コミットしていない変更があれば + を付ける。Git がなければ空 */
function readCommit(): string {
  try {
    const args = ["describe", "--always", "--exclude=*", "--dirty=+"];
    return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

// https://vite.dev/config/
export default defineConfig(() => ({
  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version),
    __APP_COMMIT__: JSON.stringify(readCommit()),
  },

  plugins: [
    vue(),
    ui({
      router: false,
      // 配色は設定に従って自前で切り替える
      colorMode: false,
      // 部品は明示的に読み込むため、型定義の自動生成は使わない
      dts: false,
      // アイコンを同梱し、実行時に外部から取得しない
      icon: { clientBundle: { scan: true } },
    }),
  ],

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  //
  // 1. prevent Vite from obscuring rust errors
  clearScreen: false,
  // 2. tauri expects a fixed port, fail if that port is not available
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // 3. tell Vite to ignore watching `src-tauri`
      ignored: ["**/src-tauri/**"],
    },
  },
}));
