import { shallowRef } from "vue";

export const sampleRequest = shallowRef<{ resolve: (code: string | null) => void } | null>(null);

/** サンプルを選んで、そのコードを返す。取り消されたら null */
export const askSample = () =>
  new Promise<string | null>((resolve) => {
    sampleRequest.value = {
      resolve: (code) => {
        sampleRequest.value = null;
        resolve(code);
      },
    };
  });
