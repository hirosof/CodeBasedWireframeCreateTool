import { useMediaQuery } from "@vueuse/core";

/** 狭い画面か。ボタンの大きさは、これではなく操作のしかた（pointer: coarse）で決める */
export const useNarrow = () => useMediaQuery("(width < 768px)");
