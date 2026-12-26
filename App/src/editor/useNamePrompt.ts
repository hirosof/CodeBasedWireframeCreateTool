import { shallowRef } from "vue";

interface NameRequest {
  title: string;
  action: string;
  initial: string;
  /** 使えない名前なら、その理由を返す */
  validate: (name: string) => string | null;
  resolve: (name: string | null) => void;
}

export const nameRequest = shallowRef<NameRequest | null>(null);

/** 名前の入力を求める。取り消されたら null */
export function askName(options: Omit<NameRequest, "resolve">): Promise<string | null> {
  return new Promise((resolve) => {
    nameRequest.value = {
      ...options,
      resolve: (name) => {
        nameRequest.value = null;
        resolve(name);
      },
    };
  });
}
