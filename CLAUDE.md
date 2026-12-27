# CodeBasedWireframeCreateTool

XML を書くとワイヤーフレームを描画するツール。ブラウザ版と Windows 版（Tauri）がある。アプリ本体は `App/`。

## 仕様

- 仕様と決定事項の正は `docs/requirements.md`。作業の前に関係する章を読み、仕様を変えたら同じ変更の中で直す。
- 書かれていない仕様を補ったら、報告して12章「補完・仮定一覧」に載せる。

## 公開と配布（10.6）

- `main` へのプッシュは、そのままブラウザ版の公開になる。コミット、プッシュ、タグの作成は、指示があるまでしない。
- Windows 版は `v*.*.*` のタグで作られ、Releases に下書きで置かれる。下書きの公開は利用者が行う。
- 公開済みのバージョンのファイルは差し替えない。直すときは次のバージョンとして出す。
- `tauri.conf.json` の `identifier` と `appDirectoriesOverride` は、相談なしに変えない。変えると、保存済みの設定や自動保存の内容を読めなくなるおそれがある。

## コードの決まり（10.1、10.2）

- `core/` は Vue と VueUse に依存させない。ファイルの読み書きは `platform/` に閉じ込める。
- Nuxt UI はエディタ側だけで使う。ワイヤーフレームの部品は自作し、Shadow DOM の中に描く。
- 要素と属性の定義は `core/spec.ts` の1か所。追加や変更をしたら `core/reference.ts` の説明と記述例も直す。
- ライブラリを追加・更新したら `npm run licenses` で一覧を作り直す。

## 理由を知らずに戻しやすい所

- `divider` の線は、外枠の `.wf-cell` に描く。中の要素に描くと iPhone の Safari で線が出なかった。
- `.wf-screen` の `visibility: inherit` を消すと、狭い画面で隠したプレビューがコードの上に透ける。
- `PaneSplitter.vue` の `@touchmove.prevent` を消すと、境界を指で動かした直後のタップが Chrome で効かない。
- 狭い画面かどうかは幅（768px未満）、ボタンの大きさは操作のしかた（`pointer: coarse`）で決める。混ぜない（7.10、7.11）。

## 確認

- `App/` で `npm test` と `npm run build`（型チェックを含む）を実行する。見た目の変更は、画面でも確かめる。
- 一時ファイルは `temp/` に置く（コミット対象外）。
