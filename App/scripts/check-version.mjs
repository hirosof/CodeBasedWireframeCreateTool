// 3つのファイルのバージョンがそろっていることを確かめる。
// タグ（v1.0.0 など）を渡すと、タグとも比べる。
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const app = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(app, path), "utf8");
const tag = process.argv[2];

const versions = {
  "package.json": JSON.parse(read("package.json")).version,
  "tauri.conf.json": JSON.parse(read("src-tauri/tauri.conf.json")).version,
  "Cargo.toml": read("src-tauri/Cargo.toml").match(/^\[package\][^[]*?^version = "(.+)"/m)?.[1],
  ...(tag !== undefined && { タグ: tag.replace(/^v/, "") }),
};

for (const [name, version] of Object.entries(versions)) console.log(`${name}: ${version}`);
if (new Set(Object.values(versions)).size > 1) {
  console.error("バージョンがそろっていません");
  process.exit(1);
}
