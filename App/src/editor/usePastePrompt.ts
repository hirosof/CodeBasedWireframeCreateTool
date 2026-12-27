import { shallowRef } from "vue";

export const pasteRequest = shallowRef<{ resolve: (code: string | null) => void } | null>(null);

/** 新しいファイルとして開くコードを貼ってもらう。取り消されたら null */
export const askPaste = () =>
  new Promise<string | null>((resolve) => {
    pasteRequest.value = {
      resolve: (code) => {
        pasteRequest.value = null;
        resolve(code);
      },
    };
  });
