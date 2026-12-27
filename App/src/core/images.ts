import { imageTitle, listDialogs } from "./dialogs";
import type { Dialog, Screen } from "./model";
import { suggestFileName } from "./textFile";

/** 書き出す画像の1枚 */
export interface ImagePlan {
  fileName: string;
  screen: Screen;
  /** 重ねて表示する dialog */
  dialogs: Dialog[];
}

/** 画像にする画面。XML が壊れていれば screen は null */
export interface ImageSource {
  /** ファイル名に使う名前 */
  fileTitle: string;
  screen: Screen | null;
}

/** 画面ごとに、dialog なしと、dialog を1つずつ表示した状態を並べる */
export function planImages(sources: readonly ImageSource[]): ImagePlan[] {
  const used = new Set<string>();
  // Windows では大文字と小文字だけが違うファイルを同じ場所に置けないため、区別しない
  function claim(title: string): string {
    let fileName = suggestFileName(title, "png");
    for (let number = 2; used.has(fileName.toLowerCase()); number++) {
      fileName = suggestFileName(`${title} (${number})`, "png");
    }
    used.add(fileName.toLowerCase());
    return fileName;
  }
  return sources.flatMap(({ fileTitle, screen }) =>
    screen === null
      ? []
      : [undefined, ...listDialogs(screen)].map((view) => ({
          fileName: claim(imageTitle(fileTitle, view)),
          screen,
          dialogs: view?.layers ?? [],
        })),
  );
}
