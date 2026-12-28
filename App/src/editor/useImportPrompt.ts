import { shallowRef } from "vue";
import type { ImportKind } from "../core/exchange";
import type { Project, ProjectEntry } from "../core/project";

interface ImportRequest {
  /** 選べるもの */
  kind: ImportKind;
  /** 取り込む元のファイル名。貼ったコードなら null */
  fileName: string | null;
  entries: readonly ProjectEntry[];
  /** 取り込む先 */
  project: Project;
  /** 選んだ項目の番号。取り消されたら null */
  resolve: (selected: ReadonlySet<number> | null) => void;
}

export const importRequest = shallowRef<ImportRequest | null>(null);

/** 取り込むものを選んでもらう。取り消されたら null */
export const askImport = (request: Omit<ImportRequest, "resolve">) =>
  new Promise<ReadonlySet<number> | null>((resolve) => {
    importRequest.value = {
      ...request,
      resolve: (selected) => {
        importRequest.value = null;
        resolve(selected);
      },
    };
  });
