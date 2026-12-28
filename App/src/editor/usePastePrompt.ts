import { shallowRef } from "vue";
import type { PastedCode } from "../core/pasted";
import type { Project } from "../core/project";

/** 貼ったプロジェクトの扱い方。全体を置き換えるか、選んで取り込むか */
export type PasteMode = "replace" | "import";
export interface PasteAnswer {
  pasted: PastedCode;
  mode: PasteMode;
}

interface PasteRequest {
  /** 入れる先のプロジェクト。新しいファイルとして開くなら null */
  project: Project | null;
  resolve: (answer: PasteAnswer | null) => void;
}

export const pasteRequest = shallowRef<PasteRequest | null>(null);

function request(project: Project | null): Promise<PasteAnswer | null> {
  return new Promise((resolve) => {
    pasteRequest.value = {
      project,
      resolve: (answer) => {
        pasteRequest.value = null;
        resolve(answer);
      },
    };
  });
}

/** 新しいファイルとして開くコードを貼ってもらう。取り消されたら null */
export const askPaste = async () => (await request(null))?.pasted.code ?? null;

/** 今のプロジェクトに入れるコードを貼ってもらう。取り消されたら null */
export const askPasteInto = (project: Project) => request(project);
