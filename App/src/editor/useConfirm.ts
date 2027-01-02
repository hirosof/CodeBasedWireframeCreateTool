import { shallowRef } from "vue";

export interface ConfirmAction {
  label: string;
  value: string;
  primary?: boolean;
}

interface ConfirmRequest {
  title: string;
  message: string;
  /** 対象のファイルの名前。2つ以上のときに並べる */
  names: string[];
  actions: ConfirmAction[];
  resolve: (value: string | null) => void;
}

export const confirmRequest = shallowRef<ConfirmRequest | null>(null);

/** 選択肢を示して答えを待つ。主なボタンを最初、キャンセルを最後に渡す。閉じられたら null */
export function ask<T extends string>(
  title: string,
  message: string,
  actions: (ConfirmAction & { value: T })[],
  names: string[] = [],
): Promise<T | null> {
  return new Promise((resolve) => {
    confirmRequest.value = {
      title,
      message,
      names,
      actions,
      resolve: (value) => {
        confirmRequest.value = null;
        resolve(value as T | null);
      },
    };
  });
}
