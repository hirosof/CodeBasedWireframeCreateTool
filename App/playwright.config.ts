import { defineConfig, devices } from "@playwright/test";
// @ts-expect-error type error without @types/node package
import process from "node:process";

const ci = Boolean(process.env.CI);
// 開発サーバー（1420番）を動かしたままでも実行できるよう、別の番号を使う
const url = "http://localhost:4180";

export default defineConfig({
  testDir: "e2e",
  // Vitest が拾わない名前にする
  testMatch: "*.e2e.ts",
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  // PC に負荷をかけすぎないよう、同時に開く数を抑える
  workers: ci ? 2 : 4,
  reporter: ci ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    // ブラウザをダウンロードせず、入っているものを使う。Edge は、Windows 版の WebView2 と同じ仕組みで動く
    ...devices[ci ? "Desktop Chrome" : "Desktop Edge"],
    channel: ci ? "chrome" : "msedge",
    baseURL: url,
    // 見つからないボタンなどを、30秒待たずに失敗にする
    actionTimeout: 5000,
    viewport: { width: 1280, height: 800 },
    locale: "ja-JP",
    colorScheme: "light",
    trace: "retain-on-failure",
  },
  webServer: {
    // 公開するものと同じ形にビルドする。配布に使う dist には触れない
    command:
      "vite build --base=./ --outDir dist-e2e --emptyOutDir && vite preview --outDir dist-e2e --port 4180 --strictPort",
    url,
    // 前の内容が残った画面を確かめないよう、毎回作り直す
    reuseExistingServer: false,
  },
});
