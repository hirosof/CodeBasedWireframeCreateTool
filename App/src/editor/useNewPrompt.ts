import { shallowRef } from "vue";
import { newFileCode } from "../core/newFile";
import type { NewFile } from "../core/newFile";
import type { StartingFile } from "../document/useDocument";

/** 新しいファイルの始め方。入力して作る、サンプルを開く、コードを貼り付ける */
export type NewTab = "form" | "sample" | "paste";
type Answer = NewFile | StartingFile | null;

interface NewRequest {
  /** 新しいファイルか、プロジェクトに加える画面か */
  target: "file" | "screen";
  /** 最初に見せる始め方。画面を加えるときは form だけ */
  tab: NewTab;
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

/** 新しいファイルの始め方を聞いて、開くコードを返す。取り消されたら null */
export async function askNewFile(tab: NewTab): Promise<StartingFile | null> {
  const answer = await request({ target: "file", tab, initialName: "無題", validate: () => null });
  return answer === null || "code" in answer ? answer : { code: newFileCode(answer), pasted: false };
}

/** プロジェクトに加える画面の名前とサイズを聞く。取り消されたら null */
export async function askNewScreen(options: Pick<NewRequest, "initialName" | "validate">) {
  const answer = await request({ target: "screen", tab: "form", ...options });
  return answer === null || "code" in answer ? null : answer.screen;
}
