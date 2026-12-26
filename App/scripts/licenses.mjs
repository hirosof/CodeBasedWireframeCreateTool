// 配布物に含まれるライブラリのライセンス一覧（public/third-party-licenses.txt）を作る。
// ライブラリを追加・更新したら、npm run licenses で作り直す。
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const app = join(dirname(fileURLToPath(import.meta.url)), "..");
const output = join(app, "public/third-party-licenses.txt");
const read = (path) => readFileSync(path, "utf8").replace(/\r\n?/g, "\n").trim();

/** パッケージにライセンス文が入っていないもの */
const MISSING_TEXTS = {
  "@iconify-json/lucide": "lucide.txt",
  "alloc-stdlib": "alloc-stdlib.txt",
  "webview2-com": "webview2-com.txt",
  "webview2-com-sys": "webview2-com.txt",
};

function findTexts({ name, license, folder }) {
  if (MISSING_TEXTS[name]) return [read(join(app, "scripts/license-texts", MISSING_TEXTS[name]))];
  let files = readdirSync(folder, { withFileTypes: true })
    .filter((file) => file.isFile() && /licen[sc]e|copying|notice/i.test(file.name))
    .map((file) => file.name)
    // ライセンス名だけの機械向けの記述で、本文ではない
    .filter((file) => !file.endsWith(".spdx"));
  // 選べる場合は MIT を選ぶ
  const mit = files.filter((file) => /mit/i.test(file));
  if (/ OR |\//.test(license) && !/ AND /.test(license) && mit.length > 0) files = mit;
  return files.map((file) => read(join(folder, file)));
}

/** ブラウザ版と Tauri 版の画面に含まれる npm パッケージ */
async function listNpm() {
  const folders = new Set(["tailwindcss", "@iconify-json/lucide", "vite"].map((name) => join(app, "node_modules", name)));
  const collect = {
    name: "collect-packages",
    generateBundle(_, bundle) {
      for (const chunk of Object.values(bundle)) {
        for (const id of chunk.moduleIds ?? []) {
          const folder = id.replace(/^\0/, "").match(/^.*[\\/]node_modules[\\/](?:@[^\\/]+[\\/])?[^\\/?]+/);
          if (folder && existsSync(join(folder[0], "package.json"))) folders.add(join(folder[0]));
        }
      }
    },
  };
  await build({ root: app, logLevel: "error", build: { write: false }, plugins: [collect] });
  return [...folders].map((folder) => {
    const { name, version, license, repository, homepage } = JSON.parse(read(join(folder, "package.json")));
    const url = typeof repository === "string" ? repository : repository?.url;
    return { name, version, license, folder, url: url ?? homepage };
  });
}

/** Tauri 版に含まれる Rust のクレート。ビルドのときだけ使うものは除く */
function listCrates() {
  const manifest = join(app, "src-tauri/Cargo.toml");
  const metadata = JSON.parse(
    execFileSync(
      "cargo",
      ["metadata", "--manifest-path", manifest, "--format-version", "1", "--locked", "--filter-platform", "x86_64-pc-windows-msvc"],
      { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "inherit"] },
    ),
  );
  const packages = new Map(metadata.packages.map((item) => [item.id, item]));
  const nodes = new Map(metadata.resolve.nodes.map((node) => [node.id, node]));
  const found = new Set();
  (function visit(id) {
    if (found.has(id)) return;
    found.add(id);
    for (const { pkg, dep_kinds } of nodes.get(id).deps) {
      const macro = packages.get(pkg).targets.some((target) => target.kind.includes("proc-macro"));
      if (!macro && dep_kinds.some(({ kind }) => kind === null)) visit(pkg);
    }
  })(metadata.resolve.root);
  found.delete(metadata.resolve.root);
  return [...found].map((id) => {
    const { name, version, license, manifest_path, repository, homepage } = packages.get(id);
    return { name, version, license, folder: dirname(manifest_path), url: repository ?? homepage };
  });
}

const rust = {
  name: "Rust 標準ライブラリ",
  version: "",
  license: "MIT OR Apache-2.0",
  url: "https://github.com/rust-lang/rust",
  texts: [read(join(app, "scripts/license-texts/rust.txt"))],
};
const items = [...(await listNpm()), ...listCrates()].map((item) => ({ ...item, texts: findTexts(item) }));
// Tauri のプラグインの npm パッケージには本文がないため、同じ権利者の @tauri-apps/api のものを載せる
const tauri = items.find((item) => item.name === "@tauri-apps/api");
for (const item of items) if (item.name.startsWith("@tauri-apps/plugin-")) item.texts = tauri.texts;
// 本文のない MPL-2.0 は、本文の場所を示せばよい
for (const item of items) {
  if (item.texts.length === 0 && item.license === "MPL-2.0") item.texts = ["https://mozilla.org/MPL/2.0/"];
}
items.push(rust);

const missing = items.filter((item) => !item.license || item.texts.length === 0);
if (missing.length > 0) {
  throw new Error(`ライセンスが分からないもの: ${missing.map((item) => item.name).join(", ")}`);
}

// 同じ本文は1つにまとめる
const groups = new Map();
for (const item of items) {
  const text = item.texts.join("\n\n----\n\n");
  groups.set(text, [...(groups.get(text) ?? []), item]);
}
const byName = (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.version < b.version ? -1 : 1);
const sections = [...groups]
  .map(([text, members]) => ({ text, members: members.sort(byName) }))
  .sort((a, b) => byName(a.members[0], b.members[0]))
  .map(({ text, members }) => {
    const names = members.map(({ name, version, license, url }) =>
      `${[name, version].filter(Boolean).join(" ")} (${license})${url ? ` ${url.replace(/^git\+|\.git$/g, "")}` : ""}`,
    );
    return `${names.join("\n")}\n\n${text}`;
  });
const line = "=".repeat(80);
const intro = `CodeBasedWireframeCreateTool は、次のライブラリを使っています。
MPL-2.0 のものは変更せずに使っており、ソースコードは示した場所で入手できます。`;
writeFileSync(output, `${[intro, ...sections].join(`\n\n${line}\n\n`)}\n`);
console.log(`${items.length}件を ${output} に書きました`);
