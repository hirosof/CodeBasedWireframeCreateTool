import { shallowRef } from "vue";
import type { NewScreen } from "../core/newFile";

interface NewRequest {
  initialName: string;
  /** 使えない画面の名前なら、その理由を返す */
  validate: (name: string) => string | null;
  resolve: (screen: NewScreen | null) => void;
}

export const newRequest = shallowRef<NewRequest | null>(null);

/** プロジェクトに加える画面の名前とサイズを聞く。取り消されたら null */
export function askNewScreen(options: Omit<NewRequest, "resolve">): Promise<NewScreen | null> {
  return new Promise((resolve) => {
    newRequest.value = {
      ...options,
      resolve: (screen) => {
        newRequest.value = null;
        resolve(screen);
      },
    };
  });
}
