import { prepareSettings } from "./platform/settingsStore";
import "./style.css";

async function main() {
  // 設定は読み込んだ時点で使われるため、保存先を用意してから本体を読み込む
  await prepareSettings();
  const { start } = await import("./start");
  await start();
}

void main();
