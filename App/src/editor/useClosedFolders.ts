import { ref, watch } from "vue";
import type { Ref } from "vue";
import type { Revision } from "../document/useDocument";
import type { EntryView } from "./useEntries";

/** 画面と共通部品のフォルダーは、同じ名前でも別のもの */
export const folderKey = ({ kind, folder }: Pick<EntryView, "kind" | "folder">) => `${kind} ${folder}`;

/** 一覧で閉じているフォルダー。ファイルごとに、開いている間だけ覚え、開いた直後はすべて開いておく */
export function useClosedFolders(current: Readonly<Ref<EntryView | null>>, revision: Readonly<Ref<Revision>>) {
  const closed = ref<ReadonlySet<string>>(new Set());
  const others = new WeakMap<Revision, ReadonlySet<string>>();

  function setOpen(key: string, open: boolean) {
    const next = new Set(closed.value);
    if (open) next.delete(key);
    else next.add(key);
    closed.value = next;
  }
  const toggle = (key: string) => setOpen(key, closed.value.has(key));

  /** 編集中の項目が見えるように、入っているフォルダーを開く */
  function reveal() {
    const item = current.value;
    if (item && item.folder !== "") setOpen(folderKey(item), true);
  }

  // 別の項目に移ったときと、書いているうちに別のフォルダーに入ったときは、見えるようにする
  watch(
    [revision, () => current.value && `${current.value.id} ${folderKey(current.value)}`],
    ([now], [before]) => {
      if (now === before) {
        reveal();
        return;
      }
      others.set(before, closed.value);
      closed.value = others.get(now) ?? new Set();
    },
  );
  return { closed, toggle, reveal };
}
