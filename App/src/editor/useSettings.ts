import { useColorMode, useStorage } from "@vueuse/core";
import { computed } from "vue";
import { settingsStorage } from "../platform/settingsStore";
import type { ClearFill } from "../renderer/toPng";

/** 書き出す画像の背景。clear は透明、match はプレビューに合わせる */
export type PngBackground = "light" | "dark" | "clear" | "match";

/** 背景が透明な画像の、文字と線の色 */
export type PngText = "black" | "white";

/** 背景が透明な画像の、見出しの帯などの塗り */
export type PngFill = ClearFill;

/** 書き出す画像の倍率 */
export type PngScale = "1" | "2";

export interface Settings {
  confirmClose: boolean;
  startup: "restore" | "new";
  theme: "auto" | "light" | "dark";
  /** ワイヤーフレームの背景。match は配色に合わせる */
  wireframe: "match" | "light" | "dark";
  /** 書き出しのダイアログで、最初に選んでおく背景 */
  pngBackground: PngBackground;
  /** 背景が透明なときに、最初に選んでおく文字の色と塗り */
  pngText: PngText;
  pngFill: PngFill;
  /** 書き出しのダイアログで、最初に選んでおく解像度（倍率） */
  pngScale: PngScale;
  /** コードの長い行を折り返すか */
  wrapLines: boolean;
  /** プレビューを、幅に合わせて縮めるか。狭い画面では使わない */
  fitPreview: boolean;
}

/** 保存済みの設定に、足りない項目を初期値で補う。以前の値 white（常に白）は light として読む */
export function mergeSettings(
  stored: Partial<Omit<Settings, "wireframe">> & { wireframe?: Settings["wireframe"] | "white" },
  defaults: Settings,
): Settings {
  const { wireframe = defaults.wireframe, ...rest } = stored;
  return { ...defaults, ...rest, wireframe: wireframe === "white" ? "light" : wireframe };
}

/** アプリの設定。.wfdata や .wfproj には書かない */
export const settings = useStorage<Settings>(
  "wireframe-settings",
  {
    confirmClose: true,
    startup: "restore",
    theme: "auto",
    wireframe: "match",
    pngBackground: "light",
    pngText: "black",
    pngFill: "faint",
    pngScale: "2",
    wrapLines: false,
    fitPreview: false,
  },
  settingsStorage,
  { mergeDefaults: mergeSettings },
);

/** 実際に使う配色（light か dark）。html 要素のクラスにも反映される */
export const colorMode = useColorMode({
  storageRef: computed({
    get: () => settings.value.theme,
    set: (theme) => (settings.value.theme = theme),
  }),
});

/** ワイヤーフレーム本体を暗く表示するか */
export const wireframeDark = computed(() => {
  const { wireframe } = settings.value;
  return (wireframe === "match" ? colorMode.value : wireframe) === "dark";
});
