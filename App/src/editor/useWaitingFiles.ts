import { shallowRef, watch } from "vue";
import type { PickedFile } from "../platform/types";

/**
 * 受け取ったファイルを、開けるようになるまで待たせる。
 * 返した関数に渡すと、ready が真のときに、まとめて open に渡す。
 */
export function useWaitingFiles(ready: () => boolean, open: (files: PickedFile[]) => void) {
  const waiting = shallowRef<PickedFile[]>([]);
  const canOpen = () => waiting.value.length > 0 && ready();
  watch(canOpen, async (now) => {
    if (!now) return;
    // 確認に答えた直後は、答えを受けた処理がまだ続いている。次の画面が出るかもしれないため、一息おく
    await new Promise((resolve) => setTimeout(resolve));
    if (!canOpen()) return;
    const files = waiting.value;
    waiting.value = [];
    open(files);
  });
  return (files: readonly PickedFile[]) => void (waiting.value = [...waiting.value, ...files]);
}
