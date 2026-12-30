import { imageTitle, listDialogs } from "./dialogs";
import type { Dialog, Screen } from "./model";
import type { EntryKind } from "./project";
import { suggestFileName, toFileTitle } from "./textFile";

/** 書き出す画像の1枚 */
export interface ImagePlan {
  /** ZIP の中での場所。複数枚なら、`screens/PC/` のようなフォルダーを付ける */
  fileName: string;
  screen: Screen;
  /** 重ねて表示する dialog */
  dialogs: Dialog[];
  /** 最低の高さを設けず、中身の高さに合わせるか */
  fit: boolean;
}

/** 画像にする画面。XML が壊れていれば screen は null */
export interface ImageSource {
  kind: EntryKind;
  /** 一覧で入れているフォルダーの名前。分けないときは空文字 */
  folder: string;
  /** ファイル名に使う名前 */
  fileTitle: string;
  screen: Screen | null;
}

/**
 * 中身の高さに合わせた画像にするか。高さが auto の共通部品では、プレビューのための余白を除く。
 * dialog を表示するときは、dialog が欠けないよう、プレビューと同じ高さにする。
 */
export const fitsContent = (kind: EntryKind, screen: Screen, dialogs: readonly Dialog[]): boolean =>
  kind === "component" && screen.height === null && dialogs.length === 0 && screen.children.length > 0;

const FOLDERS = { screen: "screens/", component: "components/" } as const;

/**
 * 画面や共通部品ごとに、dialog なしと、dialog を1つずつ表示した状態を並べる。
 * dialog だけの共通部品では、何も映らない dialog なしの状態を除く。
 * 画面と共通部品の両方があれば、フォルダーを分ける。その中を、一覧のフォルダーでも分ける。
 * 1枚だけなら、ZIP にまとめないため、フォルダーを付けない。
 */
export function planImages(sources: readonly ImageSource[]): ImagePlan[] {
  const kinds = new Set(sources.filter(({ screen }) => screen !== null).map(({ kind }) => kind));
  const used = new Set<string>();
  // Windows では大文字と小文字だけが違うファイルを同じ場所に置けないため、区別しない
  function claim(folder: string, title: string): string {
    let fileName = folder + suggestFileName(title, "png");
    for (let number = 2; used.has(fileName.toLowerCase()); number++) {
      fileName = folder + suggestFileName(`${title} (${number})`, "png");
    }
    used.add(fileName.toLowerCase());
    return fileName;
  }
  const images = sources.flatMap(({ kind, folder, fileTitle, screen }) => {
    if (screen === null) return [];
    const views = listDialogs(screen);
    const onlyDialogs = kind === "component" && screen.children.length === 0 && views.length > 0;
    return [...(onlyDialogs ? [] : [undefined]), ...views].map((view) => {
      const dialogs = view?.layers ?? [];
      const place = `${kinds.size > 1 ? FOLDERS[kind] : ""}${folder && `${toFileTitle(folder)}/`}`;
      return { place, title: imageTitle(fileTitle, view), screen, dialogs, fit: fitsContent(kind, screen, dialogs) };
    });
  });
  return images.map(({ place, title, ...image }) => ({
    fileName: claim(images.length > 1 ? place : "", title),
    ...image,
  }));
}
