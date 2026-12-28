import { shallowRef } from "vue";
import type { PastedCode } from "../core/pasted";

interface PasteRequest {
  /** 新しいファイルとして開くか、今のプロジェクトに入れるか */
  target: "file" | "project";
  resolve: (pasted: PastedCode | null) => void;
}

export const pasteRequest = shallowRef<PasteRequest | null>(null);

function request(target: PasteRequest["target"]): Promise<PastedCode | null> {
  return new Promise((resolve) => {
    pasteRequest.value = {
      target,
      resolve: (pasted) => {
        pasteRequest.value = null;
        resolve(pasted);
      },
    };
  });
}

/** 新しいファイルとして開くコードを貼ってもらう。取り消されたら null */
export const askPaste = async () => (await request("file"))?.code ?? null;

/** 今のプロジェクトに入れるコードを貼ってもらう。取り消されたら null */
export const askPasteInto = () => request("project");
