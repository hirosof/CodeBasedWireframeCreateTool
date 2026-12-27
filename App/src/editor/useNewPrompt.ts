import { shallowRef } from "vue";
import type { NewFile } from "../core/newFile";

type Answer = NewFile | "sample" | "paste" | null;

interface NewRequest {
  /** 新しいファイルか、プロジェクトに加える画面か */
  target: "file" | "screen";
  initialName: string;
  /** 使えない画面の名前なら、その理由を返す */
  validate: (name: string) => string | null;
  resolve: (file: Answer) => void;
}

export const newRequest = shallowRef<NewRequest | null>(null);

function request(options: Omit<NewRequest, "resolve">): Promise<Answer> {
  return new Promise((resolve) => {
    newRequest.value = {
      ...options,
      resolve: (file) => {
        newRequest.value = null;
        resolve(file);
      },
    };
  });
}

/** 新しいファイルの種類、名前、サイズを聞く。サンプルを開くなら sample、コードを貼るなら paste、取り消されたら null */
export const askNewFile = () =>
  request({ target: "file", initialName: "無題", validate: () => null });

/** プロジェクトに加える画面の名前とサイズを聞く。取り消されたら null */
export async function askNewScreen(options: Pick<NewRequest, "initialName" | "validate">) {
  const file = await request({ target: "screen", ...options });
  return file === null || typeof file === "string" ? null : file.screen;
}
