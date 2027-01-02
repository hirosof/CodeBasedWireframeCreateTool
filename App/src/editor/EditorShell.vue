<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import { useToast } from "@nuxt/ui/composables/useToast";
import { useElementSize, useEventListener, useMediaQuery, useStorage, watchDebounced } from "@vueuse/core";
import { computed, nextTick, onMounted, ref, shallowRef, useTemplateRef, watch } from "vue";
import { imageTitle, listDialogs } from "../core/dialogs";
import { groupByFolder } from "../core/folders";
import { fitsContent, planImages } from "../core/images";
import type { ImagePlan } from "../core/images";
import type { Diagnostic, Span } from "../core/model";
import { projectFileTitle, projectName } from "../core/project";
import { suggestFileName } from "../core/textFile";
import { guideFileName } from "../core/guideName";
import type { GuideKind } from "../core/guideName";
import { createZip } from "../core/zip";
import type { ZipFile } from "../core/zip";
import { useDocument } from "../document/useDocument";
import type { Revision, Session } from "../document/useDocument";
import { guardClose, setWindowTheme, watchFileDrop, watchPassedFiles } from "../platform";
import { saveSession, saveSnapshot } from "../platform/draftStore";
import { flushSettings, settingsStorage } from "../platform/settingsStore";
import type { FilePlatform } from "../platform/types";
import { findTab } from "../renderer/parts";
import { frameInsets } from "../renderer/style";
import { toPng } from "../renderer/toPng";
import WireframePreview from "../renderer/WireframePreview.vue";
import AppToolbar from "./AppToolbar.vue";
import CodeDialog from "./CodeDialog.vue";
import CodeEditor from "./CodeEditor.vue";
import CodeTools from "./CodeTools.vue";
import DialogSelect from "./DialogSelect.vue";
import EntryList from "./EntryList.vue";
import FileSwitcher from "./FileSwitcher.vue";
import FileTabs from "./FileTabs.vue";
import ImportDialog from "./ImportDialog.vue";
import InspectionOverlay from "./InspectionOverlay.vue";
import NameDialog from "./NameDialog.vue";
import NewDialog from "./NewDialog.vue";
import NewFilePane from "./NewFilePane.vue";
import ConfirmDialog from "./ConfirmDialog.vue";
import PaneSplitter from "./PaneSplitter.vue";
import PasteDialog from "./PasteDialog.vue";
import PngDialog from "./PngDialog.vue";
import type { PngImages, PngScope, PngStyle } from "./PngDialog.vue";
import ProblemList from "./ProblemList.vue";
import HelpPane from "./help/HelpPane.vue";
import { describeScreenSize } from "./screenSize";
import ScreenSizeLabel from "./ScreenSizeLabel.vue";
import SettingsDialog from "./SettingsDialog.vue";
import { EVEN, clampRatio } from "./splitRatio";
import { ask, confirmRequest } from "./useConfirm";
import { useClosedFolders } from "./useClosedFolders";
import { useDefinition } from "./useDefinition";
import { useDialogView } from "./useDialogView";
import { useTabView } from "./useTabView";
import { useEntries } from "./useEntries";
import type { EntryView } from "./useEntries";
import { useEntryActions } from "./useEntryActions";
import type { NamedView } from "./useEntryActions";
import VarsTable from "./VarsTable.vue";
import { importRequest } from "./useImportPrompt";
import { nameRequest } from "./useNamePrompt";
import { newRequest } from "./useNewPrompt";
import { pasteRequest } from "./usePastePrompt";
import type { CompletionScope } from "./schema";
import type { Params } from "../core/template";
import { usePartInspector } from "./usePartInspector";
import { useHelp } from "./useHelp";
import { useNarrow } from "./useNarrow";
import { useWaitingFiles } from "./useWaitingFiles";
import { colorMode, settings, wireframeDark } from "./useSettings";

const props = defineProps<{
  platform: FilePlatform;
  autosaves: boolean;
  initial: Session;
  recoverable: Session | null;
}>();

const toast = useToast();
const settingsOpen = ref(false);
const projectCodeOpen = ref(false);
const pngOpen = ref(false);
const exportOpen = ref(false);
/** 書き出す前に確かめている画面 */
const exporting = ref({ name: "", fileTitle: "", source: "" });
const editor = useTemplateRef("editor");

const doc = useDocument({
  platform: props.platform,
  initial: props.initial,
  dialogs: {
    confirmUnsaved: async (name) =>
      (await ask("未保存の変更があります", `「${name}」の変更を保存しますか？`, [
        { label: "保存する", value: "save", primary: true },
        { label: "保存しない", value: "discard" },
        { label: "キャンセル", value: "cancel" },
      ])) ?? "cancel",
    confirmAllUnsaved: async (names) =>
      (await ask(
        "未保存の変更があります",
        `次の${names.length}個のファイルの変更を保存しますか？`,
        [
          { label: "すべて保存する", value: "save", primary: true },
          { label: "保存しない", value: "discard" },
          { label: "キャンセル", value: "cancel" },
        ],
        names,
      )) ?? "cancel",
    confirmOverwrite: async (name) =>
      (await ask(
        "ファイルがほかで変更されています",
        `「${name}」は、開いた後にほかのソフトなどで変更されました。上書きすると、その変更は失われます。`,
        [
          { label: "別名で保存", value: "saveAs", primary: true },
          { label: "上書きする", value: "overwrite" },
          { label: "キャンセル", value: "cancel" },
        ],
      )) ?? "cancel",
    notify: (kind, message, details) => {
      toast.add({
        title: message,
        description: details?.join("\n"),
        color: kind,
        duration: kind === "error" ? 8000 : 2500,
        ui: { description: "whitespace-pre-line" },
      });
    },
  },
});
const { code, text, project, selected, unsplit, displayName, revision, starting, tabs } = doc;
const entries = useEntries(doc);
const actions = useEntryActions(doc, entries);
/** 全体の値を選んでいる間に、プレビューの代わりに出す表 */
const varsTable = computed(() => entries.current.value?.vars ?? null);
/** 画像にできる画面か共通部品があるか */
const hasScreen = computed(() => !starting.value && entries.items.value.some(({ kind }) => kind !== "vars"));
/** 「新規作成」のタブ。表示していない間も、書きかけの入力を残すために置いておく */
const startTab = computed(() => tabs.value.find((tab) => tab.starting));
const newFilePane = useTemplateRef("newFilePane");
async function startNew() {
  doc.createNew();
  await nextTick();
  newFilePane.value?.focus();
}
const { closed: closedFolders, toggle: toggleFolder, reveal: revealFolder } = useClosedFolders(entries.current, revision);
/** 表示する画面。プレビューで選んだタブを反映している */
const { shown: screen, choose: chooseTab } = useTabView(
  computed(() => entries.current.value?.screen ?? null),
  revision,
  selected,
);
const broken = computed(() => entries.current.value?.broken ?? false);

/** 横に並べられない幅か。コード、プレビュー、ヘルプを1つずつ表示する */
const narrow = useNarrow();

// 狭いときは重ねて出すため、自動では開かない
const showsList = () => project.value !== null && !narrow.value;
const listOpen = ref(showsList());
/** 表示していないファイルで、一覧を開いていたか */
const otherLists = new WeakMap<Revision, boolean>();
watch([revision, narrow], ([now], [before]) => {
  if (now !== before) otherLists.set(before, listOpen.value);
  listOpen.value = showsList() && (now === before || (otherLists.get(now) ?? true));
});

function selectEntry(id: number) {
  if (project.value) selected.value = id;
  if (narrow.value) listOpen.value = false;
}

/** 画面も共通部品もないプロジェクトか */
const noEntry = computed(() => project.value !== null && selected.value === null);

/** 一覧やエラー表示に出す名前 */
const label = (name: string) => name || "名前なし";

const projectTitle = computed(() => (project.value ? label(projectName(project.value)) : null));
const problems = computed(() =>
  unsplit.value
    ? [{ id: null, name: "", code: code.value, diagnostics: entries.fileProblems.value }]
    : entries.items.value.map((item) => ({ ...item, name: label(item.name) })),
);

const completionScope = computed((): CompletionScope => {
  if (unsplit.value) return { root: "project", components: new Map(), folders: [] };
  if (!project.value) return { root: "screen", components: null, folders: [] };
  // 自分自身を呼び出すと循環するため、候補から除く
  const components = new Map<string, Params>();
  const slots = new Map<string, EntryView["slots"]>();
  for (const { kind, id, name, params, slots: names } of entries.items.value) {
    if (kind === "component" && id !== selected.value && name !== "" && !components.has(name)) {
      components.set(name, params);
      slots.set(name, names);
    }
  }
  const root = entries.current.value?.kind ?? "screen";
  const vars = entries.vars.value;
  // 編集中の項目だけにある名前は、書きかけのことがあるため除く
  const others = entries.items.value.filter(({ kind, id }) => kind === root && id !== selected.value);
  const folders = groupByFolder(others).folders.map(({ name }) => name);
  return { root, components, slots, vars, folders };
});

function confirmExport({ id, name, fileTitle }: EntryView) {
  const source = doc.buildScreen(id, name);
  if (source === null) return;
  exporting.value = { name, fileTitle, source };
  exportOpen.value = true;
}

async function saveExport() {
  const { fileTitle, source } = exporting.value;
  // 保存先の選択を取り消したときは、開いたままにする
  if (await doc.saveScreen(fileTitle, source)) exportOpen.value = false;
}

async function openProblem(id: number | null, span: Span) {
  if (project.value) selected.value = id;
  // 編集中の項目の問題を選んだときも、閉じていれば開く
  revealFolder();
  if (narrow.value) showPane("code");
  codeHidden.value = false;
  // コード欄が切り替わるのを待つ
  await nextTick();
  editor.value?.reveal(span);
}

const touchScreen = useMediaQuery("(pointer: coarse)");
const {
  reference: usePoint,
  names: linkable,
  target: definition,
  origin: definitionOrigin,
  open: openDefinition,
  back: leaveDefinition,
} = useDefinition({
  code: () => (project.value ? code.value : null),
  cursor: () => editor.value?.cursor,
  items: entries.items,
  vars: entries.vars,
  selected,
  revision,
  shown: (position) => {
    // 指では、キーボードが出ないように、入力を始めない
    if (position !== null) editor.value?.moveTo(position, !touchScreen.value);
    else if (!touchScreen.value) editor.value?.focus();
  },
});

const {
  views: dialogViews,
  selected: selectedDialog,
  current: dialogView,
  layers: dialogLayers,
} = useDialogView(screen, revision, selected);

const isNamed = (item: EntryView): item is NamedView => item.kind !== "vars";

/** 画像の書き出しを始めた時点の、選べる範囲 */
const pngScopes = shallowRef<PngScope[]>([]);

function listPngScopes(): PngScope[] {
  const current = entries.current.value;
  if (!current) return [];
  /** 壊れている間に残している、直前の内容は使わない */
  const source = (item: NamedView) => ({
    kind: item.kind,
    folder: item.folder,
    fileTitle: item.fileTitle,
    screen: item.broken ? null : item.screen,
  });

  const choices = entries.items.value
    .filter(isNamed)
    .map((item) => ({ id: item.id, name: label(item.name), source: source(item) }));
  const choosing: PngScope[] = project.value
    ? [{ label: "画面と共通部品を選ぶ", choices, zipName: projectFileTitle(project.value) }]
    : [];
  if (!isNamed(current)) return choosing;

  const shown = current.broken ? null : screen.value;
  const scopes: PngScope[] = [
    {
      label: "表示中の1枚",
      note: [label(current.name), ...(dialogView.value?.names ?? [])].join(" › "),
      images: shown
        ? [
            {
              fileName: suggestFileName(imageTitle(current.fileTitle, dialogView.value), "png"),
              screen: shown,
              dialogs: dialogLayers.value,
              fit: fitsContent(current.kind, shown, dialogLayers.value),
            },
          ]
        : [],
      skipped: current.broken ? [label(current.name)] : [],
      zipName: null,
    },
  ];
  // 1つの画面だけなので、フォルダーに分けない
  const images = planImages([{ ...source(current), folder: "" }]);
  // 1枚だけなら「表示中の1枚」で足りる
  if (images.length > 1) {
    const views = listDialogs(images[0].screen);
    const labelOf = ({ dialogs }: ImagePlan) =>
      views.find(({ layers }) => layers.at(-1) === dialogs.at(-1))?.label ?? "ダイアログなし";
    scopes.push({
      label: current.kind === "screen" ? "この画面の状態を選ぶ" : "この共通部品の状態を選ぶ",
      states: images.map((image) => ({ name: labelOf(image), image })),
      zipName: current.fileTitle,
    });
  }
  return [...scopes, ...choosing];
}

async function openPng() {
  // 入力の直後でも、最新の内容を画像にする
  entries.refresh();
  // dialog の選択が、最新の内容に合うのを待つ
  await nextTick();
  pngScopes.value = listPngScopes();
  pngOpen.value = true;
}

const createPng = ({ screen, dialogs, fit }: ImagePlan, style: PngStyle) =>
  toPng({ screen, dialogs, fit, ...style });

async function savePng({ images, zipName }: PngImages, style: PngStyle) {
  if (zipName === null) {
    const title = images[0].fileName.replace(/\.png$/, "");
    return (await doc.saveImage(title, () => createPng(images[0], style))) === true;
  }
  const saved = await doc.saveImages(zipName, async () => {
    const files: ZipFile[] = [];
    // メモリを使いすぎないよう、1枚ずつ作る
    for (const image of images) {
      const blob = await createPng(image, style).catch((error: unknown) => {
        const reason = error instanceof Error ? error.message : String(error);
        throw new Error(`「${image.fileName}」：${reason}`, { cause: error });
      });
      files.push({ name: image.fileName, bytes: new Uint8Array(await blob.arrayBuffer()) });
    }
    return createZip(files, new Date());
  });
  return saved === true;
}

/** AI 用の説明ファイルを保存する。中身は大きいため、使うときに読み込む */
const saveGuide = (kind: GuideKind) =>
  void doc.saveExport(guideFileName(kind), async () => (await import("../core/guideFiles")).createGuideFile(kind));

async function copyPng(image: ImagePlan, style: PngStyle) {
  try {
    // Safari では、押した直後に書き込みを始める必要があるため、画像ができるのを待たずに渡す
    await navigator.clipboard.write([new ClipboardItem({ "image/png": createPng(image, style) })]);
    toast.add({ title: "画像をコピーしました", color: "success", duration: 2500 });
  } catch (error) {
    const description = error instanceof Error ? error.message : String(error);
    toast.add({ title: "画像をコピーできませんでした", description, color: "error", duration: 8000 });
  }
}

// 自動保存。前回の内容を復元するか決まるまでは、上書きしない
const deciding = ref(props.recoverable !== null);
let failed = false;
async function autosave() {
  if (!props.autosaves || deciding.value) return;
  try {
    await saveSession(doc.session.value);
    failed = false;
  } catch {
    if (!failed) toast.add({ title: "自動保存できませんでした", color: "error" });
    failed = true;
  }
}
watchDebounced(doc.session, autosave, { debounce: 1000 });
// ファイルを開いた・保存したときは、参照を失わないようすぐに記録する
watch(doc.file, autosave);
useEventListener(window, "pagehide", () => {
  if (props.autosaves && !deciding.value) saveSnapshot(doc.session.value);
});

onMounted(async () => {
  if (!props.recoverable) {
    // 閉じる瞬間の控えを、変わったファイルだけで済ませるため、先に一度保存しておく
    await autosave();
    return;
  }
  const names = props.recoverable.files.map(({ state }) => state.name ?? "新規ファイル");
  const several = names.length > 1;
  const answer = await ask(
    "未保存の内容が残っています",
    several
      ? `次の${names.length}個のファイルの、前回保存していない内容を復元しますか？`
      : `「${names[0]}」の、前回保存していない内容を復元しますか？`,
    [
      { label: several ? "すべて復元する" : "復元する", value: "restore", primary: true },
      { label: "破棄する", value: "discard" },
    ],
    several ? names : [],
  );
  // 選ばずに閉じたときは、失われないほうを選ぶ
  if (answer !== "discard") doc.restore(props.recoverable);
  deciding.value = false;
  await autosave();
});

void guardClose({
  needsConfirm: () => tabs.value.some((tab) => tab.dirty) && (settings.value.confirmClose || !props.autosaves),
  // ほかの操作の途中なら undefined が返る。その間は閉じない
  confirm: async () => (await doc.leaveAll()) === true,
  beforeClose: async () => {
    await Promise.all([autosave(), flushSettings()]);
  },
});

const help = useHelp();
const { visible: helpVisible, page: helpPage, query: helpQuery } = help;

type Pane = "code" | "preview" | "help";
const PANES: { value: Pane; label: string }[] = [
  { value: "code", label: "コード" },
  { value: "preview", label: "プレビュー" },
  { value: "help", label: "ヘルプ" },
];
/** 狭いときに、コードを表示しているか */
const codeShown = ref(true);
const pane = computed((): Pane => {
  if (codeShown.value) return "code";
  return helpVisible.value ? "help" : "preview";
});
function showPane(next: Pane) {
  codeShown.value = next === "code";
  helpVisible.value = next === "help";
}
// F1 で開いたときや、開いたまま狭くなったときも、ヘルプを見せる
watch(
  [narrow, helpVisible],
  () => {
    if (narrow.value && helpVisible.value) codeShown.value = false;
  },
);

/** 広いときに、コードを隠しているか。次に開いたときに戸惑わないよう、保存しない */
const codeHidden = ref(false);
/** コードとプレビューを、横に並べず1つだけ表示するか */
const single = computed(() => narrow.value || codeHidden.value);
const codeConcealed = computed(() => (narrow.value ? !codeShown.value : codeHidden.value));
const hideButton = useTemplateRef("hideButton");
const showButton = useTemplateRef("showButton");
async function setCodeHidden(hidden: boolean) {
  codeHidden.value = hidden;
  await nextTick();
  // 押したボタンが消えるため、代わりに出たボタンに移す
  const button = (hidden ? showButton : hideButton).value?.$el as HTMLElement | undefined;
  button?.focus();
}

// 非表示の間はスクロール位置が失われるため、控えておいて戻す
const previewBody = useTemplateRef("previewBody");
let previewScroll = { left: 0, top: 0 };
watch(helpVisible, async (visible) => {
  if (!previewBody.value) return;
  if (visible) {
    previewScroll = { left: previewBody.value.scrollLeft, top: previewBody.value.scrollTop };
    return;
  }
  await nextTick();
  previewBody.value.scrollTo(previewScroll);
});

// 別の画面や別のファイルは、左上から表示する
watch([selected, revision], () => {
  previewScroll = { left: 0, top: 0 };
  previewBody.value?.scrollTo(previewScroll);
});

const previewScreen = useTemplateRef("previewScreen");
const { height: actualHeight } = useElementSize(previewScreen);
// 大きさは、画面の枠の内側で数える
const insets = computed(() => (screen.value ? frameInsets(screen.value) : { top: 0, side: 0 }));
// 非表示の間は測れず 0 になる
const screenSize = computed(() =>
  screen.value && actualHeight.value > 0
    ? describeScreenSize(
        screen.value,
        actualHeight.value - insets.value.top - insets.value.side,
      )
    : null,
);

// 見出しが狭いときは、サイズの補足を省く。狭い画面では、選択欄と同じ行に並ぶため、早めに省く
const { width: headerWidth } = useElementSize(useTemplateRef("previewHeader"), undefined, { box: "border-box" });
const compactSize = computed(() => headerWidth.value < (narrow.value ? 580 : 530));
/** サイズに添える割合。ごく狭いときと、収まるよう縮めるのが当たり前の狭い画面では出さない */
const shownScale = computed(() => (narrow.value || headerWidth.value < 400 ? 1 : scale.value));
/** 選択欄の幅を残せないときは、押せることを示す印を省く */
const sizeMarked = computed(() => !narrow.value || dialogViews.value.length === 0 || headerWidth.value >= 360);
/** 高さを超えた理由を出しているか。その間は、画面の破線を目立たせる */
const sizeNoteOpen = ref(false);
watch(
  [selected, revision, helpVisible, compactSize, () => screenSize.value?.exceeded == null],
  () => (sizeNoteOpen.value = false),
);

// 幅に合わせて縮める。狭いときは、押すと等倍と切り替える。広いときは、ボタンで選んだほうを覚える
const { width: previewWidth } = useElementSize(previewBody);
const fitScale = computed(() =>
  screen.value && previewWidth.value > 0
    ? Math.min(previewWidth.value / (screen.value.width + insets.value.side * 2), 1)
    : 1,
);
const actualSize = ref(false);
const fitting = computed(() => (narrow.value ? !actualSize.value : settings.value.fitPreview));
const scale = computed(() => (fitting.value ? fitScale.value : 1));

/** 押した場所が中央に来るように切り替える */
async function toggleScale(event?: MouseEvent) {
  const body = previewBody.value;
  if (!body || fitScale.value === 1) return;
  const rect = previewScreen.value!.getBoundingClientRect();
  const x = event ? (event.clientX - rect.left) / scale.value : 0;
  const y = event ? (event.clientY - rect.top) / scale.value : 0;
  actualSize.value = !actualSize.value;
  await nextTick();
  body.scrollTo(x * scale.value - body.clientWidth / 2, y * scale.value - body.clientHeight / 2);
}

/** 見ていた高さのまま切り替える */
async function toggleFit() {
  const body = previewBody.value!;
  const top = body.scrollTop / scale.value;
  settings.value.fitPreview = !settings.value.fitPreview;
  await nextTick();
  body.scrollTop = top * scale.value;
}

const preview = useTemplateRef("preview");
const {
  active: inspecting,
  inspection,
  press: pressPart,
  pressButton: jumpToCode,
} = usePartInspector({
  code: () => code.value,
  jump: async (position, byMouse) => {
    if (narrow.value) showPane("code");
    codeHidden.value = false;
    await nextTick();
    editor.value?.moveTo(position, byMouse);
  },
  root: () => preview.value?.root,
  origin: () => previewScreen.value,
  body: previewBody,
  layers: dialogLayers,
  scale,
  cursor: () => editor.value?.cursor,
  state: () => {
    const current = entries.current.value;
    if (!current || current.broken) return "broken";
    return current.code === code.value ? "latest" : "stale";
  },
  triggers: () => [screen.value, actualHeight.value, previewWidth.value],
  entry: () => [revision.value, selected.value],
});
/** 調べている間は、押す操作を部品選びに使う。それ以外では、タブの見出しで切り替える */
function pressPreview(event: MouseEvent) {
  if (inspecting.value) {
    pressPart(event);
    return;
  }
  const tab = findTab(event.composedPath());
  if (tab) chooseTab(tab.key, tab.index);
  else if (narrow.value) void toggleScale(event);
}

// 左右の幅の割合。ウィンドウが狭い間だけ最小の幅に合わせ、保存した割合は変えない
const savedRatio = useStorage("wireframe-split", EVEN, settingsStorage);
const { width: panesWidth } = useElementSize(useTemplateRef("panes"));
// 境界の線の1を除く
const splitWidth = computed(() => Math.max(panesWidth.value - 1, 0));
const splitRatio = computed({
  get: () => clampRatio(savedRatio.value, splitWidth.value),
  set: (ratio) => (savedRatio.value = ratio),
});

function notifyFormatFailed({ from, message }: Diagnostic) {
  const line = code.value.slice(0, from).split("\n").length;
  toast.add({
    title: "XML に誤りがあるため、整形できません",
    description: `${line}行目：${message}`,
    color: "error",
    duration: 8000,
  });
}

/** 手前に別の画面を出しているか。その間に、別のファイルを開くなどの操作を始めない */
const covered = computed(
  () =>
    confirmRequest.value !== null ||
    nameRequest.value !== null ||
    newRequest.value !== null ||
    pasteRequest.value !== null ||
    importRequest.value !== null ||
    projectCodeOpen.value ||
    exportOpen.value ||
    pngOpen.value,
);

/** 開けるファイルを、ウィンドウの上に重ねているか */
const dropping = ref(false);
void watchFileDrop({
  accepts: () => !settingsOpen.value && !covered.value,
  hover: (over) => (dropping.value = over),
  drop: (files) => void doc.openDropped(files),
});

// 無視すると故障に見えるため、落としたときと違い、開けるようになるまで待つ
void watchPassedFiles(
  useWaitingFiles(
    () => !deciding.value && !settingsOpen.value && !covered.value && !doc.busy.value,
    (files) => void doc.openDropped(files),
  ),
);

function handleHelpKey() {
  if (settingsOpen.value || covered.value || starting.value) return;
  if (editor.value?.hasFocus()) help.openAt(editor.value.locateCursor() ?? null);
  else help.toggle();
}

useEventListener(window, "keydown", (event) => {
  if (event.key === "F1" && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
    // ブラウザのヘルプを開かせない
    event.preventDefault();
    if (!event.repeat && !event.isComposing) handleHelpKey();
    return;
  }
  if (event.key === "F12" && !event.ctrlKey && !event.metaKey && !event.altKey) {
    // <use> の中と、戻る先があるときだけ使い、ほかではブラウザの動きのままにしておく
    const usable = event.shiftKey ? definitionOrigin.value : usePoint.value;
    if (covered.value || !editor.value?.hasFocus() || !usable) return;
    event.preventDefault();
    if (!event.repeat && !event.isComposing) void (event.shiftKey ? leaveDefinition() : openDefinition());
    return;
  }
  if (event.key === "Escape") {
    // 候補やメニューを閉じる操作と、変換の取り消しには反応しない
    const used = event.defaultPrevented || event.isComposing || document.querySelector("[data-reka-popper-content-wrapper]");
    if (!used && !settingsOpen.value && !covered.value) inspecting.value = false;
    return;
  }
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
  const key = event.key.toLowerCase();
  const plain = !event.shiftKey && (key === "o" || (key === "n" && props.platform.receivesNewKey));
  if (key !== "s" && !plain) return;
  event.preventDefault();
  if (covered.value) return;
  if (key === "o") void doc.open();
  else if (key === "s") void (event.shiftKey ? doc.saveAs() : doc.save());
  else if (!settingsOpen.value) void startNew();
});

watch(
  () => settings.value.theme,
  (theme) => void setWindowTheme(theme === "auto" ? null : theme),
  { immediate: true },
);
</script>

<template>
  <div class="flex h-full flex-col">
    <AppToolbar
      :can-overwrite="platform.canOverwrite"
      :receives-new-key="platform.receivesNewKey"
      :editing="project && entries.current.value ? label(entries.current.value.name) : null"
      :list-open="listOpen && !unsplit"
      :has-list="!unsplit && !starting"
      :can-save="!starting"
      :narrow="narrow"
      @toggle-list="listOpen = !listOpen"
      :autosaves="autosaves"
      @new="startNew()"
      @open="doc.open()"
      @save="doc.save()"
      @save-as="doc.saveAs()"
      :has-screen="hasScreen"
      @png="openPng"
      @settings="settingsOpen = true"
    >
      <template v-if="narrow && tabs.length === 1">
        <span v-if="starting" class="truncate px-2">{{ displayName }}</span>
        <FileSwitcher v-else compact :tabs="tabs" @select="doc.activate" @close="doc.close" />
      </template>
    </AppToolbar>
    <FileTabs v-if="!narrow" :tabs="tabs" @select="doc.activate" @close="doc.close" />
    <FileSwitcher v-else-if="tabs.length > 1" :tabs="tabs" @select="doc.activate" @close="doc.close" />
    <p v-if="narrow && !autosaves" class="autosave-notice text-warning">
      別のタブで開いているため、自動保存していません
    </p>
    <NewFilePane
      v-if="startTab"
      v-show="starting"
      :key="startTab.id"
      ref="newFilePane"
      :narrow="narrow"
      @open="doc.open()"
      @start="doc.start"
      @save-guide="saveGuide"
    />
    <nav v-if="narrow && !starting" class="pane-header pane-tabs switcher" aria-label="表示の切り替え">
      <button
        v-for="{ value, label: text } in PANES"
        :key="value"
        type="button"
        class="pane-tab"
        :aria-pressed="pane === value"
        @click="showPane(value)"
      >
        {{ text }}
      </button>
    </nav>
    <!-- なくすと、ほかのファイルの履歴も失われるため、隠すだけにする -->
    <div v-show="!starting" class="body">
      <div v-if="narrow && listOpen && !unsplit" class="backdrop" @click="listOpen = false"></div>
      <EntryList
        v-if="listOpen && !unsplit"
        :class="{ 'list-over': narrow }"
        :title="project && projectTitle"
        :items="entries.items.value"
        :selected="project ? selected : 0"
        :closed="closedFolders"
        @toggle="toggleFolder"
        @select="selectEntry"
        @add="actions.add"
        @add-vars="actions.addVars"
        @remove-vars="actions.removeVars"
        @import="actions.importFile"
        @export="confirmExport"
        @rename="actions.rename"
        @rename-title="actions.renameTitle"
        @show-code="projectCodeOpen = true"
        @paste="actions.paste"
        @duplicate="actions.duplicate"
        @move="actions.move"
        @move-to="actions.moveTo"
        @rename-folder="actions.renameFolder"
        @move-folder="actions.moveFolder"
        @dissolve-folder="actions.dissolveFolder"
        @remove="actions.remove"
      />
      <main
        ref="panes"
        :class="['panes', { narrow, single }]"
        :inert="narrow && listOpen && !unsplit"
        :style="single ? {} : { gridTemplateColumns: `${splitRatio}fr 1px ${1 - splitRatio}fr` }"
      >
        <section :class="['pane', { concealed: codeConcealed }]" aria-label="コード">
          <header class="pane-header code-header">
            <div v-if="!narrow" class="code-title">
              <UButton
                ref="hideButton"
                size="xs"
                color="neutral"
                variant="ghost"
                icon="i-lucide-chevrons-left"
                aria-label="コードを隠す"
                title="コードを隠す"
                @click="setCodeHidden(true)"
              />
              <span>コード</span>
            </div>
            <div class="definition-tools">
              <UButton
                v-if="definitionOrigin"
                class="definition-back"
                size="xs"
                color="neutral"
                variant="outline"
                icon="i-lucide-arrow-left"
                :aria-label="`「${label(definitionOrigin.name)}」に戻る`"
                :title="`「${label(definitionOrigin.name)}」に戻る（Shift+F12）`"
                @click="leaveDefinition()"
              >
                <span class="definition-label">「{{ label(definitionOrigin.name) }}」に戻る</span>
              </UButton>
              <UButton
                v-if="definition"
                class="min-w-0"
                size="xs"
                variant="soft"
                :title="`「${label(definition.name)}」を開く（F12）`"
                :label="`「${label(definition.name)}」を開く`"
                @click="openDefinition()"
              />
            </div>
            <CodeTools
              class="ml-auto"
              :can-undo="editor?.canUndo ?? false"
              :can-redo="editor?.canRedo ?? false"
              @undo="editor?.undo()"
              @redo="editor?.redo()"
              @format="!noEntry && editor?.format()"
            />
          </header>
          <div v-if="unsplit" class="unsplit" role="status">
            <span>画面ごとに分けられないため、ファイル全体を表示しています</span>
            <UButton
              size="xs"
              color="neutral"
              variant="outline"
              label="画面ごとに分ける"
              :disabled="entries.fileProblems.value.length > 0"
              @click="doc.split()"
            />
          </div>
          <div v-if="noEntry" class="pane-body empty">画面も共通部品もありません</div>
          <!-- なくすと、ほかのファイルの履歴も失われるため、隠すだけにする -->
          <div v-show="!noEntry" class="pane-body">
            <CodeEditor
              ref="editor"
              v-model="code"
              :file="revision"
              :entry="selected"
              :diagnostics="entries.current.value?.diagnostics ?? entries.fileProblems.value"
              :dark="colorMode === 'dark'"
              :wrap="settings.wrapLines"
              @toggle-wrap="settings.wrapLines = !settings.wrapLines"
              :scope="completionScope"
              :linkable="project ? linkable : null"
              @format-failed="notifyFormatFailed"
              @open-definition="openDefinition()"
            />
          </div>
        </section>
        <PaneSplitter v-if="!single" v-model="splitRatio" :width="splitWidth" />
        <section
          :class="['pane', { concealed: narrow && codeShown }]"
          :aria-label="helpVisible ? 'ヘルプ' : 'プレビュー'"
        >
          <header ref="previewHeader" v-if="!narrow || !helpVisible" class="pane-header pane-tabs">
            <UButton
              v-if="!narrow && codeHidden"
              ref="showButton"
              class="show-code"
              size="xs"
              color="neutral"
              variant="ghost"
              icon="i-lucide-chevrons-right"
              aria-label="コードを表示"
              title="コードを表示"
              @click="setCodeHidden(false)"
            />
            <button
              v-if="!narrow"
              type="button"
              class="pane-tab"
              :aria-pressed="!helpVisible"
              @click="helpVisible = false"
            >
              プレビュー
            </button>
            <button
              v-if="!narrow"
              type="button"
              class="pane-tab"
              title="F1"
              :aria-pressed="helpVisible"
              @click="helpVisible = true"
            >
              ヘルプ
            </button>
            <DialogSelect
              v-if="narrow && dialogViews.length > 0"
              v-model="selectedDialog"
              :views="dialogViews"
            />
            <span v-if="broken && !helpVisible" class="pane-note" role="status">
              {{
                screen || varsTable
                  ? "XML に誤りがあるため、直前の表示を残しています"
                  : "XML に誤りがあるため、表示できません"
              }}
            </span>
            <div v-if="!helpVisible" class="pane-tools">
              <ScreenSizeLabel
                v-if="screenSize"
                v-model:open="sizeNoteOpen"
                :size="screenSize"
                :scale="shownScale"
                :compact="compactSize"
                :marked="sizeMarked"
              />
              <UButton
                v-if="screen"
                size="xs"
                :color="inspecting ? 'primary' : 'neutral'"
                :variant="inspecting ? 'solid' : 'ghost'"
                icon="i-lucide-square-dashed-mouse-pointer"
                aria-label="調べる"
                :aria-pressed="inspecting"
                title="部品の大きさと、コードの場所を調べる"
                @click="inspecting = !inspecting"
              >
                <span v-if="!narrow" class="tool-label">調べる</span>
              </UButton>
              <UButton
                v-if="screen && !narrow"
                size="xs"
                :color="settings.fitPreview ? 'primary' : 'neutral'"
                :variant="settings.fitPreview ? 'solid' : 'ghost'"
                icon="i-lucide-move-horizontal"
                aria-label="幅に合わせる"
                :aria-pressed="settings.fitPreview"
                title="プレビューを、幅に収まるよう縮める"
                @click="toggleFit"
              >
                <span class="fit-label">幅に合わせる</span>
              </UButton>
              <UButton
                v-if="narrow && fitScale < 1"
                size="xs"
                color="neutral"
                variant="ghost"
                :icon="actualSize ? 'i-lucide-zoom-out' : 'i-lucide-zoom-in'"
                :aria-label="actualSize ? '幅に合わせる' : '等倍で表示'"
                :title="actualSize ? '幅に合わせる' : '等倍で表示'"
                @click="toggleScale()"
              />
            </div>
          </header>
          <div
            v-if="!narrow && !helpVisible && dialogViews.length > 0"
            class="pane-header dialog-row"
          >
            <DialogSelect v-model="selectedDialog" :views="dialogViews" />
          </div>
          <div v-show="!helpVisible" ref="previewBody" :class="['pane-body preview', { fitting }]">
            <VarsTable v-if="varsTable" :vars="varsTable" />
            <!-- 縮めても元の大きさの場所を取るため、外側で縮めた後の大きさにする -->
            <div
              v-if="screen"
              :class="['preview-area', { fitted: scale < 1, pressable: inspection?.pressable }]"
              :style="scale < 1 ? { height: `${actualHeight * scale}px` } : {}"
              @click="pressPreview"
            >
              <div
                ref="previewScreen"
                class="preview-screen"
                :style="scale < 1 ? { transform: `scale(${scale})` } : {}"
              >
                <WireframePreview
                  ref="preview"
                  :screen="screen"
                  :dialogs="dialogLayers"
                  :dark="wireframeDark"
                  guides
                />
                <div
                  v-if="screenSize?.exceeded"
                  :class="['fold', { 'over-limit': screenSize.exceeded.isLimit, strong: sizeNoteOpen }]"
                  :style="{ top: `${screenSize.exceeded.height + insets.top}px`, '--unscale': 1 / scale }"
                  aria-hidden="true"
                >
                  <span class="fold-label">{{ screenSize.exceeded.height }}</span>
                </div>
              </div>
              <!-- 数値の文字が縮まないよう、縮める要素の外に描く -->
              <InspectionOverlay v-if="inspection" :inspection="inspection" @jump="jumpToCode" />
            </div>
          </div>
          <HelpPane
            v-show="helpVisible"
            v-model:query="helpQuery"
            class="pane-body"
            :page="helpPage"
            :visible="helpVisible"
            @open="help.open($event)"
            @save-guide="saveGuide"
          />
        </section>
      </main>
    </div>
    <ProblemList v-if="!starting" :sources="problems" :show-names="project !== null" @select="openProblem" />
    <SettingsDialog v-model:open="settingsOpen" />
    <PngDialog
      v-if="pngScopes.length > 0"
      v-model:open="pngOpen"
      :scopes="pngScopes"
      :initial-background="settings.pngBackground"
      :initial-text="settings.pngText"
      :initial-fill="settings.pngFill"
      :initial-scale="settings.pngScale"
      :preview-dark="wireframeDark"
      :save="savePng"
      :copy="copyPng"
      :create="createPng"
    />
    <CodeDialog
      v-model:open="exportOpen"
      :title="`「${label(exporting.name)}」の書き出し`"
      description="共通部品を展開した、.wfdata の内容です。ここでは編集できません"
      :code="exporting.source"
      :dark="colorMode === 'dark'"
      :wrap="settings.wrapLines"
      action="書き出す"
      @action="saveExport"
    />
    <CodeDialog
      v-model:open="projectCodeOpen"
      title="全体のコード"
      description="保存したときに .wfproj に書かれる内容です。ここでは編集できません"
      :code="text"
      :dark="colorMode === 'dark'"
      :wrap="settings.wrapLines"
    />
    <div v-if="dropping" class="drop-guide" role="status"><p>ここに落とすと開きます</p></div>
    <ConfirmDialog />
    <NameDialog />
    <NewDialog />
    <PasteDialog />
    <ImportDialog />
  </div>
</template>

<style scoped>
.autosave-notice {
  flex: none;
  padding: 6px 12px;
  border-bottom: 1px solid var(--ui-border);
  font-size: var(--small-text);
}

/* 重ねている間の判定が揺れないよう、マウスの対象にしない */
.drop-guide {
  position: fixed;
  z-index: 50;
  inset: 0;
  display: grid;
  place-items: center;
  border: 3px dashed var(--ui-primary);
  background: color-mix(in srgb, var(--ui-bg) 80%, transparent);
  font-size: 1.25rem;
  font-weight: 600;
  pointer-events: none;
}

.body {
  position: relative;
  /* 重ねて出す一覧の重なり順を、ダイアログなど外側の要素に影響させない */
  isolation: isolate;
  display: flex;
  flex: 1;
  min-height: 0;
}

.panes {
  display: grid;
  /* 境界の線の重なり順を、ダイアログなど外側の要素に影響させない */
  isolation: isolate;
  flex: 1;
  min-width: 0;
  min-height: 0;
}

.backdrop {
  position: absolute;
  z-index: 1;
  inset: 0;
  background: rgb(0 0 0 / 40%);
}

.list-over {
  position: absolute;
  z-index: 2;
  inset: 0 auto 0 0;
  width: min(280px, 80%);
  background: var(--ui-bg);
}

.panes.single {
  grid-template-columns: minmax(0, 1fr);
}

/* スクロール位置や大きさの測定を保つため、消さずに同じ場所へ重ねる */
.panes.single > .pane {
  grid-area: 1 / 1;
}

.concealed {
  visibility: hidden;
}

.pane {
  display: flex;
  flex-direction: column;
  container: pane / inline-size;
  min-width: 0;
  min-height: 0;
}

.pane-header {
  padding: 6px 12px;
  border-bottom: 1px solid var(--ui-border);
  background: var(--ui-bg-muted);
  font-size: var(--small-text);
}

/* 右側の見出しと高さを揃える */
.code-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--pane-header-height);
  padding-block: 0;
}

.code-title {
  display: flex;
  gap: 4px;
  align-items: center;
  margin-left: -6px;
}

/* 長い名前は途中で省き、右のボタンを押し出さない */
.definition-tools {
  display: flex;
  flex: 1;
  gap: 6px;
  min-width: 0;
  padding-inline: 8px;
}

.definition-tools:first-child {
  padding-left: 0;
}

.definition-back {
  flex: 0 1 auto;
  min-width: 28px;
}

.definition-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@container pane (width < 480px) {
  .definition-back {
    flex: none;
  }

  .definition-label {
    display: none;
  }
}

.show-code {
  margin: 0 4px 0 -6px;
}

.pane-tabs {
  display: flex;
  align-items: center;
  padding-block: 0;
  white-space: nowrap;
}

.pane-tab {
  margin-bottom: -1px;
  padding: 6px 8px;
  border-bottom: 2px solid transparent;
  cursor: pointer;
}

.pane-tab:first-child {
  margin-left: -8px;
}

.pane-tab[aria-pressed="true"] {
  border-bottom-color: var(--ui-primary);
  font-weight: bold;
}

@media (pointer: coarse) {
  .pane-tabs {
    min-height: var(--pane-header-height);
  }

  .pane-tab {
    min-height: var(--pane-header-height);
  }

  .switcher {
    padding-inline: 0;
  }

  .switcher .pane-tab {
    flex: 1;
    margin-left: 0;
  }
}

/* 同じ誤りは下部にも出るため、狭いときは先に縮める */
.pane-note {
  flex: 0 100 auto;
  overflow: hidden;
  margin-left: 12px;
  color: var(--ui-error);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pane-tools {
  display: flex;
  flex: none;
  gap: 16px;
  align-items: center;
  margin-left: auto;
  padding-left: 12px;
}

@container pane (width < 600px) {
  .fit-label {
    display: none;
  }
}

@container pane (width < 450px) {
  .tool-label {
    display: none;
  }
}

@container pane (width < 580px) {
  .narrow .pane-tools {
    gap: 8px;
  }
}

.dialog-row {
  display: flex;
  align-items: center;
  padding-block: 4px;
}

.unsplit {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  padding: 4px 12px;
  border-bottom: 1px solid var(--ui-border);
  color: var(--ui-warning);
  font-size: var(--small-text);
}

.empty {
  padding: 16px;
  color: var(--ui-text-muted);
}

.pane-body {
  flex: 1;
  min-height: 0;
}

.preview {
  overflow: auto;
  padding: 16px;
  background: var(--ui-bg-accented);
}

/* 縮めると高さも変わる。スクロールバーの有無で幅が変わると、出たり消えたりを繰り返すため、場所を空けておく */
.preview.fitting {
  scrollbar-gutter: stable;
}

.preview-area {
  position: relative;
}

/* 画面が表示欄より広いとき、枠も広げないと、右端まで動かしても右の余白が出ない */
.preview-area:not(.fitted) {
  width: max-content;
  min-width: 100%;
}

.preview-area.pressable {
  cursor: pointer;
}

.preview-screen {
  position: relative;
  width: max-content;
  box-shadow: 0 1px 4px rgb(0 0 0 / 30%);
}

.preview-screen {
  transform-origin: 0 0;
}

/* 右外側の数値は、横にはみ出すため等倍のときだけ出す */
.fitted .fold-label {
  display: none;
}

/* 本来の高さの目印。白い背景でも暗い背景でも見える色にする */
.fold {
  position: absolute;
  right: 0;
  left: 0;
  border-top: 2px dashed #d97706;
  pointer-events: none;
}

/* 中身に重ならないよう、画面の右外側に出す */
.fold-label {
  position: absolute;
  top: -1px;
  left: 100%;
  padding-left: 6px;
  color: #92400e;
  font-size: 12px;
  line-height: 1;
  transform: translateY(-50%);
}

.dark .fold-label {
  color: var(--ui-warning);
}

/* maxHeight で決めた上限を超えたとき。基準の高さより長いだけの場合と見分ける */
.fold.over-limit {
  border-top-color: #dc2626;
}

.over-limit .fold-label {
  color: var(--ui-error);
}

/* 高さを超えた理由を出している間。縮小していても同じ太さと大きさで、見えている範囲の右端に数値を出す */
.fold.strong {
  display: flex;
  border-top-width: calc(4px * var(--unscale));
}

.fold.strong .fold-label {
  position: sticky;
  right: 0;
  left: auto;
  display: block;
  height: fit-content;
  margin-left: auto;
  padding: calc(3px * var(--unscale)) calc(6px * var(--unscale));
  border-radius: calc(4px * var(--unscale));
  background: #b45309;
  color: #fff;
  font-size: calc(13px * var(--unscale));
  font-weight: bold;
  transform: translateY(calc(-50% - 2px * var(--unscale)));
}

/* 縮めた要素の中では、sticky の位置がずれる。幅に収まっているため、右端に置くだけでよい */
.fitted .fold.strong .fold-label {
  position: static;
}

.fold.strong.over-limit .fold-label {
  background: #dc2626;
}
</style>
