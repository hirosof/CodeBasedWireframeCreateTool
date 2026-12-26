import { useColorMode, useLocalStorage } from "@vueuse/core";
import { computed } from "vue";

export interface Settings {
  confirmClose: boolean;
  startup: "restore" | "new";
  theme: "auto" | "light" | "dark";
  /** ワイヤーフレームの背景。match は配色に合わせる */
  wireframe: "white" | "match";
}

/** アプリ内に保存する設定。ファイルには書かない */
export const settings = useLocalStorage<Settings>(
  "wireframe-settings",
  { confirmClose: true, startup: "restore", theme: "auto", wireframe: "white" },
  { mergeDefaults: true },
);

/** 実際に使う配色（light か dark）。html 要素のクラスにも反映される */
export const colorMode = useColorMode({
  storageRef: computed({
    get: () => settings.value.theme,
    set: (theme) => (settings.value.theme = theme),
  }),
});

/** ワイヤーフレーム本体を暗く表示するか */
export const wireframeDark = computed(
  () => settings.value.wireframe === "match" && colorMode.value === "dark",
);
