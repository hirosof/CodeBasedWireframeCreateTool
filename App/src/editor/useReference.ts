import { ref, shallowRef } from "vue";
import type { Location } from "../core/locate";
import { isElementName } from "../core/reference";
import type { Entry } from "../core/reference";

/** リファレンスで開いているもの。attr は目立たせる属性 */
export type Page = { kind: "index" } | (Entry & { attr?: string });

const samePage = (a: Page, b: Page) => JSON.stringify(a) === JSON.stringify(b);

function toPage(location: Location | null): Page {
  if (!location || !isElementName(location.element)) return { kind: "index" };
  const page: Page = { kind: "element", name: location.element };
  return location.attr === null ? page : { ...page, attr: location.attr };
}

/** 右側に表示するものと、リファレンスで開いている項目を管理する */
export function useReference() {
  const visible = ref(false);
  const page = shallowRef<Page>({ kind: "index" });
  const query = ref("");
  /** F1 で開いたページ。ほかの項目に移ると page と一致しなくなる */
  let keyPage: Page | null = null;

  function open(next: Page) {
    page.value = next;
  }

  /** コード欄で F1 を押したとき */
  function openAt(location: Location | null) {
    const next = toPage(location);
    if (visible.value && page.value === keyPage && samePage(next, keyPage)) {
      visible.value = false;
      return;
    }
    query.value = "";
    keyPage = next;
    page.value = next;
    visible.value = true;
  }

  /** コード欄の外で F1 を押したとき */
  function toggle() {
    visible.value = !visible.value;
  }

  return { visible, page, query, open, openAt, toggle };
}
