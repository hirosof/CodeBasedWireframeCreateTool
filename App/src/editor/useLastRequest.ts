import { shallowRef, watch } from "vue";
import type { ShallowRef } from "vue";

/** 最後に開いたときの内容。閉じる途中で表示が変わらないよう、次に開くまで残す */
export function useLastRequest<T>(current: ShallowRef<T | null>) {
  const last = shallowRef(current.value);
  watch(current, (next) => {
    if (next) last.value = next;
  });
  return last;
}
