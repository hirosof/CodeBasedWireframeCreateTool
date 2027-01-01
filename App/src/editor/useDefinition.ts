import { computed, nextTick, ref, watch } from "vue";
import type { Ref } from "vue";
import { findParam, findReference, findSlot, findVar } from "../core/definition";
import type { Vars } from "../core/vars";
import type { Revision } from "../document/useDocument";
import type { EntryView } from "./useEntries";

interface Options {
  /** 編集中のコード。画面ごとに分けられないファイルでは null */
  code: () => string | null;
  /** コードのカーソルの位置 */
  cursor: () => number | undefined;
  items: Readonly<Ref<readonly EntryView[]>>;
  vars: Readonly<Ref<Vars | null>>;
  selected: Ref<number | null>;
  revision: Readonly<Ref<Revision>>;
  /** コード欄が切り替わった後に呼ぶ。position がなければ、前に開いたときの位置のままにする */
  shown: (position: number | null) => void;
}

/** <use> から共通部品を、%名前% から全体の値を開き、元の場所に戻る */
export function useDefinition({ code, cursor, items, vars, selected, revision, shown }: Options) {
  /** カーソルのある <use> か <set> */
  const reference = computed(() => {
    const [source, position] = [code(), cursor()];
    return source === null || position === undefined ? null : findReference(source, position, vars.value);
  });

  /** 名前で開ける共通部品。同じ名前が複数あれば、表示に使う最初のもの */
  const components = computed(() => {
    const found = new Map<string, EntryView>();
    for (const item of items.value) {
      if (item.kind === "component" && item.name !== "" && !found.has(item.name)) found.set(item.name, item);
    }
    for (const [name, { id }] of found) if (id === selected.value) found.delete(name);
    return found;
  });
  const names = computed(() => new Set(components.value.keys()));
  const target = computed(() => {
    const { component = "", variable = null } = reference.value ?? {};
    if (variable !== null) return items.value.find(({ kind }) => kind === "vars") ?? null;
    return components.value.get(component) ?? null;
  });

  /** 開く前にいた画面や共通部品。後ろほど新しい */
  const trail = ref<number[]>([]);
  const origin = computed(() => {
    for (const id of [...trail.value].reverse()) {
      const item = items.value.find((entry) => entry.id === id);
      if (item) return item;
    }
    return null;
  });

  let moving = false;
  // 自分で別の場所へ移ったら、古い戻り先は残さない
  watch(
    [selected, revision],
    () => {
      if (!moving) trail.value = [];
    },
    { flush: "sync" },
  );

  async function show(id: number, position: number | null) {
    moving = true;
    selected.value = id;
    moving = false;
    await nextTick();
    shown(position);
  }

  async function open() {
    const item = target.value;
    if (!item || selected.value === null) return;
    const { variable = null, param = null, slot = null } = reference.value ?? {};
    trail.value = [...trail.value, selected.value];
    const position =
      variable !== null
        ? findVar(item.code, variable)
        : param !== null
          ? findParam(item.code, param)
          : slot !== null
            ? findSlot(item.code, slot)
            : null;
    await show(item.id, position);
  }

  async function back() {
    const item = origin.value;
    if (!item) return;
    trail.value = trail.value.slice(0, trail.value.lastIndexOf(item.id));
    await show(item.id, null);
  }

  return { reference, names, target, origin, open, back };
}
