import { shallowRef } from "vue";

export interface ConfirmAction {
  label: string;
  value: string;
  primary?: boolean;
}

interface ConfirmRequest {
  title: string;
  message: string;
  actions: ConfirmAction[];
  resolve: (value: string | null) => void;
}

export const confirmRequest = shallowRef<ConfirmRequest | null>(null);

/** 選択肢を示して答えを待つ。閉じられたら null */
export function ask<T extends string>(
  title: string,
  message: string,
  actions: (ConfirmAction & { value: T })[],
): Promise<T | null> {
  return new Promise((resolve) => {
    confirmRequest.value = {
      title,
      message,
      actions,
      resolve: (value) => {
        confirmRequest.value = null;
        resolve(value as T | null);
      },
    };
  });
}
