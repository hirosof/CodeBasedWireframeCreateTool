# コードベースワイヤーフレーム作成ツール 要件定義書

- 作成日：2026-12-25
- 現在地と次の作業：[作業状態](status.md)。段階とバージョンの対応は「[11. 開発段階](requirements/development.md#11-開発段階)」にあります

議論で合意した内容をまとめたものです。合意内容を文書にする際に補った点は、「[12. 補完・仮定一覧](requirements/development.md#12-補完仮定一覧)」に分けて記載しています。

## 目次

章の番号は、ファイルを分けても通し番号です。

**このファイル**

- [1. 目的と背景](#1-目的と背景)
  - [1.1 概要](#11-概要)
  - [1.2 解決したい課題](#12-解決したい課題)
  - [1.3 開発の動機](#13-開発の動機)
  - [1.4 利用者](#14-利用者)
  - [1.5 AI の扱い](#15-ai-の扱い)
- [2. 範囲](#2-範囲)
  - [2.1 初版に含めるもの](#21-初版に含めるもの)
  - [2.2 初版では見送るもの](#22-初版では見送るもの)
- [3. 動作環境](#3-動作環境)

**[requirements/format.md](requirements/format.md)**：ファイル形式、部品、配置とサイズ

- [4. ファイル形式](requirements/format.md#4-ファイル形式)
  - [4.1 .wfdata](requirements/format.md#41-wfdata)
  - [4.2 .wfproj](requirements/format.md#42-wfproj)
  - [4.3 相互の変換](requirements/format.md#43-相互の変換)
  - [4.4 共通の規則](requirements/format.md#44-共通の規則)
- [5. 部品](requirements/format.md#5-部品)
  - [5.1 文字の書き方](requirements/format.md#51-文字の書き方)
  - [5.2 選択中の項目](requirements/format.md#52-選択中の項目)
  - [5.3 部品ごとの書き方](requirements/format.md#53-部品ごとの書き方)
  - [5.4 既定の大きさと見た目](requirements/format.md#54-既定の大きさと見た目)
  - [5.5 共通部品](requirements/format.md#55-共通部品)
  - [5.6 dialog の切り替えと重ね合わせ](requirements/format.md#56-dialog-の切り替えと重ね合わせ)
  - [5.7 header・footer・main](requirements/format.md#57-headerfootermain)
  - [5.8 list と menu の入れ子](requirements/format.md#58-list-と-menu-の入れ子)
  - [5.9 box の折りたたみ](requirements/format.md#59-box-の折りたたみ)
  - [5.10 文字と見出しの揃え](requirements/format.md#510-文字と見出しの揃え)
  - [5.11 押せない、入力できない状態](requirements/format.md#511-押せない入力できない状態)
  - [5.12 textarea の中の改行](requirements/format.md#512-textarea-の中の改行)
  - [5.13 box の見出しの位置](requirements/format.md#513-box-の見出しの位置)
  - [5.14 くり返し](requirements/format.md#514-くり返し)
  - [5.15 格子](requirements/format.md#515-格子)
  - [5.16 タブ](requirements/format.md#516-タブ)
  - [5.17 カレンダーと時間割](requirements/format.md#517-カレンダーと時間割)
- [6. 配置とサイズ](requirements/format.md#6-配置とサイズ)
  - [6.1 余白](requirements/format.md#61-余白)
  - [6.2 画面サイズ](requirements/format.md#62-画面サイズ)
  - [6.3 中身が高さを超えた部品](requirements/format.md#63-中身が高さを超えた部品)
  - [6.4 画面の枠](requirements/format.md#64-画面の枠)

**[requirements/editor.md](requirements/editor.md)**：画面構成、エラーと警告、保存と出力

- [7. エディタの画面構成](requirements/editor.md#7-エディタの画面構成)
  - [7.1 コード欄](requirements/editor.md#71-コード欄)
  - [7.2 設定](requirements/editor.md#72-設定)
  - [7.3 ダークモード](requirements/editor.md#73-ダークモード)
  - [7.4 ヘルプ](requirements/editor.md#74-ヘルプ)
  - [7.5 プレビューのサイズ表示](requirements/editor.md#75-プレビューのサイズ表示)
  - [7.6 表示する dialog の選択](requirements/editor.md#76-表示する-dialog-の選択)
  - [7.7 画面と共通部品の一覧](requirements/editor.md#77-画面と共通部品の一覧)
  - [7.8 新規作成](requirements/editor.md#78-新規作成)
  - [7.9 左右の幅](requirements/editor.md#79-左右の幅)
  - [7.10 狭い画面](requirements/editor.md#710-狭い画面)
  - [7.11 指で操作する端末](requirements/editor.md#711-指で操作する端末)
  - [7.12 部品を調べる](requirements/editor.md#712-部品を調べる)
  - [7.13 幅に合わせる](requirements/editor.md#713-幅に合わせる)
  - [7.14 タブの切り替え](requirements/editor.md#714-タブの切り替え)
  - [7.15 複数のファイルを開く](requirements/editor.md#715-複数のファイルを開く)
  - [7.16 ダイアログのボタン](requirements/editor.md#716-ダイアログのボタン)
- [8. エラーと警告](requirements/editor.md#8-エラーと警告)
- [9. 保存と出力](requirements/editor.md#9-保存と出力)
  - [9.1 操作](requirements/editor.md#91-操作)
  - [9.2 未保存の変更](requirements/editor.md#92-未保存の変更)
  - [9.3 自動保存と復元](requirements/editor.md#93-自動保存と復元)
  - [9.4 環境による違い](requirements/editor.md#94-環境による違い)
  - [9.5 ファイルの扱い](requirements/editor.md#95-ファイルの扱い)
  - [9.6 PNG 出力](requirements/editor.md#96-png-出力)

**[requirements/development.md](requirements/development.md)**：技術構成、開発段階、補完・仮定一覧

- [10. 技術構成](requirements/development.md#10-技術構成)
  - [10.1 内部構成](requirements/development.md#101-内部構成)
  - [10.2 設計上の決めごと](requirements/development.md#102-設計上の決めごと)
  - [10.3 選定の経緯](requirements/development.md#103-選定の経緯)
  - [10.4 画面データ](requirements/development.md#104-画面データ)
  - [10.5 ヘルプのデータ](requirements/development.md#105-ヘルプのデータ)
  - [10.6 公開と配布](requirements/development.md#106-公開と配布)
  - [10.7 AI 用の説明ファイル](requirements/development.md#107-ai-用の説明ファイル)
  - [10.8 画面の自動確認](requirements/development.md#108-画面の自動確認)
- [11. 開発段階](requirements/development.md#11-開発段階)
  - [11.1 段階3の順番](requirements/development.md#111-段階3の順番)
  - [11.2 段階3.5の順番](requirements/development.md#112-段階35の順番)
  - [11.3 段階4の順番](requirements/development.md#113-段階4の順番)
  - [11.4 段階5の順番](requirements/development.md#114-段階5の順番)
  - [11.5 段階6の順番](requirements/development.md#115-段階6の順番)
  - [11.6 段階7の順番](requirements/development.md#116-段階7の順番)
  - [11.7 段階8の順番](requirements/development.md#117-段階8の順番)
  - [11.8 段階9の順番](requirements/development.md#118-段階9の順番)
  - [11.9 段階10の順番](requirements/development.md#119-段階10の順番)
  - [11.10 段階11の順番](requirements/development.md#1110-段階11の順番)
  - [11.11 段階12の順番](requirements/development.md#1111-段階12の順番)
  - [11.12 段階13の順番](requirements/development.md#1112-段階13の順番)
- [12. 補完・仮定一覧](requirements/development.md#12-補完仮定一覧)

## 1. 目的と背景

### 1.1 概要

XML で画面の構造を書くと、ワイヤーフレームが描画されるツールです。

### 1.2 解決したい課題

- GUI のデザインツールは、操作に手間がかかる。
- GUI では階層構造を表しにくい。グループ化を忘れると、要素を移動したときにデザインが崩れる。

本ツールでは階層を XML の入れ子で表し、配置は自動で計算します。親を動かせば、中身も崩れずについてきます。

### 1.3 開発の動機

別プロジェクトの画面設計で、ワイヤーフレーム作成ツールが必要になったためです。**開発段階3（保存・読み込み）の完了時点で、実際に使い始めること**を目標とします。

### 1.4 利用者

- 当面は開発者本人のみ。
- 将来、知り合いなどに共有する可能性がある。

### 1.5 AI の扱い

AI は本ツールの**開発**に使用します。ツール自体に AI 機能は組み込みません。リポジトリは公開されているため、AI を使用していることを README で明示します。

利用者が、ほかの AI にワイヤーフレームのコードを書かせる使い方には対応します。AI に書き方を教える説明ファイル（[10.7](requirements/development.md#107-ai-用の説明ファイル)）と、AI が書いたコードの貼り付け（[7.8](requirements/editor.md#78-新規作成)、[7.7](requirements/editor.md#77-画面と共通部品の一覧)）を用意します。本ツールから AI を呼び出すことはありません。

## 2. 範囲

### 2.1 初版に含めるもの

- XML のコード欄と、プレビューの表示
- 部品（[5. 部品](requirements/format.md#5-部品)）。`1.0.0` では23種、`1.1.0` で27種、`1.2.0` で28種、`1.5.0` で29種、`1.6.0` で31種
- `.wfdata` と `.wfproj` の作成、読み込み、保存
- 画面と共通部品の一覧
- タグと属性の補完、エラーと警告の表示
- コードの整形
- 自動保存と復元、設定、ダークモード
- 書き方と使い方を調べるヘルプ
- PNG 出力
- ブラウザ版の公開と、Tauri 版のインストーラー

### 2.2 初版では見送るもの

| 項目 | 補足 |
|---|---|
| GUI でのドラッグ編集 | 規模が大きく、後から追加できる |
| 共同編集 | 規模が大きく、後から追加できる |
| 画面遷移の動作確認 | 規模が大きく、後から追加できる |
| SVG 出力 | HTML/CSS で描画するため、他のソフトで編集できる形にするのが難しい |
| 全画面の一覧プレビュー | 必要になった時点で追加できる |
| 共通部品の呼び出しごとに文字を変える機能 | 段階9で加えた（[5.5](requirements/format.md#値を渡す)）。部品を差し込む仕組みは、段階12で加えた（[5.5](requirements/format.md#中身を差し込む)） |
| 一覧のドラッグでの並べ替え | メニューの「上へ」「下へ」で並べ替える |
| エラーの修正ボタン | 初版に必須ではなく、後から足す候補とする |
| `panel`（枠のない `box`） | `column` と同じ動きになるため設けない。枠のない領域には `column` を使える |
| 画面ごとの配色（暗い画面であることをファイルに書く） | 明るい画面と暗い画面を混ぜる必要が出たら、`screen` の属性として検討する |
| アイコン | 需要は高いが、用意する絵の種類と名前の付け方を決める必要がある。後で設計する |
| グラフの部品 | `image` で代用する。カレンダーは `1.6.0` で加えた（[5.17](requirements/format.md#517-カレンダーと時間割)） |
| ポップオーバーなど、部品の近くに重ねる表示 | 置く場所の決め方、はみ出したときの扱い、大きさの数え方を決める必要がある。横の `menu` の下に開く一覧や、開いた `select` と合わせて、後で設計する |
| `tabs` の `item` に中身を書き、選択中のものだけを描く書き方 | 見出しだけの書き方と2通りになる。画面の複製で描き分けられる |
| HTML など、PNG 以外の形式での書き出し | 見せるための動く画面は、ワイヤーフレームではなくモックアップの領域になる。複数の画面は、`.wfproj` をブラウザ版で開けば見てもらえる |
| 一覧のフォルダーの多段化 | 1段で足りると見ている（[4.2](requirements/format.md#フォルダー分け)）。後から足せるよう、名前に `/` は使わせない |
| `.wfproj` の画面ごとのファイル分割 | 本ツールの中で編集する限り、1ファイルが長くなっても困らない。外部のエディタで直接編集したくなったら検討する |

## 3. 動作環境

| | ブラウザ版 | Tauri 版 |
|---|---|---|
| 主な用途 | URL での共有、試用 | 普段の制作 |
| 導入 | 不要（GitHub Pages で公開） | インストーラーか zip（[10.6](requirements/development.md#106-公開と配布)） |
| 上書き保存 | Chrome・Edge 系で可能。Firefox・Safari はダウンロードになる | 可能 |

- 両版で同じ画面と同じファイル形式を使います。
- 書いた内容を外部に送信しません。
