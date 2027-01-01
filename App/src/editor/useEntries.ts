import { watchDebounced } from "@vueuse/core";
import { computed, shallowRef, watch } from "vue";
import type { Diagnostic, Screen, SlotKind } from "../core/model";
import { createProjectParser, splitProject } from "../core/project";
import type { CodeKind, EntrySource } from "../core/project";
import type { Params } from "../core/template";
import type { Vars } from "../core/vars";
import type { Revision, useDocument } from "../document/useDocument";

/** 一覧、プレビュー、エラー表示に出す、1つの画面か共通部品。または、全体の値 */
export interface EntryView {
  id: number;
  kind: CodeKind;
  name: string;
  /** 一覧で入れるフォルダーの名前。入れなければ空文字 */
  folder: string;
  /** ファイル名に使う名前 */
  fileTitle: string;
  /** 検査した時点のコード */
  code: string;
  /** XML として壊れている間は、直前の正常な内容。なければ null */
  screen: Screen | null;
  broken: boolean;
  /** 全体の値。画面と共通部品では null */
  vars: Vars | null;
  /** 共通部品に渡せる値 */
  params: Params;
  /** 共通部品の差し込み口の名前と、入るもの */
  slots: ReadonlyMap<string, SlotKind>;
  diagnostics: Diagnostic[];
}

type Doc = Pick<
  ReturnType<typeof useDocument>,
  "code" | "text" | "project" | "selected" | "unsplit" | "revision"
>;

/** 開いているファイルの画面と共通部品を、入力が止まるたびに検査する */
export function useEntries({ code, text, project, selected, unsplit, revision }: Doc) {
  const items = shallowRef<EntryView[]>([]);
  /** 画面ごとに分けられないファイルの問題 */
  const fileProblems = shallowRef<Diagnostic[]>([]);
  let parse = createProjectParser();
  /** 表示していないファイルの、直前の結果 */
  const others = new WeakMap<Revision, { parse: typeof parse; items: EntryView[] }>();

  function listSources(): readonly EntrySource[] {
    if (project.value) return project.value.entries;
    return unsplit.value ? [] : [{ id: 0, kind: "screen", code: code.value }];
  }

  function update() {
    const previous = new Map(items.value.map((item) => [item.id, item.screen]));
    const sources = listSources();
    const results = parse(sources, project.value !== null);
    items.value = sources.map(({ id, kind, code: source }) => {
      const { name, folder, fileTitle, screen, broken, vars, params, slots, diagnostics } = results.get(id)!;
      return {
        id,
        kind,
        name,
        folder,
        fileTitle,
        code: source,
        screen: screen ?? previous.get(id) ?? null,
        broken,
        vars,
        params,
        slots,
        diagnostics,
      };
    });
    const split = unsplit.value ? splitProject(text.value) : null;
    fileProblems.value = split && "errors" in split ? split.errors : [];
  }

  update();
  watchDebounced(text, update, { debounce: 200 });
  // 別のファイルに切り替えたら、前のファイルのプレビューは残さない。戻ったときは、続きから検査する
  watch(
    revision,
    (now, before) => {
      others.set(before, { parse, items: items.value });
      const kept = others.get(now);
      parse = kept?.parse ?? createProjectParser();
      items.value = kept?.items ?? [];
      update();
    },
    { flush: "sync" },
  );

  const current = computed(() => {
    const id = project.value ? selected.value : 0;
    return items.value.find((item) => item.id === id) ?? null;
  });
  /** 全体で使える値。<vars> がなければ null */
  const vars = computed(() => items.value.find(({ kind }) => kind === "vars")?.vars ?? null);
  return { items, current, vars, fileProblems, refresh: update };
}
