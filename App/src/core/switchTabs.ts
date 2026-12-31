import type { Dialog, Screen, WfNode } from "./model";
import { mapInner } from "./nodes";

/** プレビューで選んだタブ。tabs の目印と、項目の位置 */
export type ChosenTabs = ReadonlyMap<string, number>;

/**
 * プレビューで選んだタブを表示する、新しい画面を作る。中身のある tabs に目印を付け、keys に並べる。
 * 目印は、見出しの並びとコードの selected から作る。どちらかを書き換えると別の目印になり、コードどおりの表示に戻る。
 */
export function switchTabs(screen: Screen, chosen: ChosenTabs): { screen: Screen; keys: string[] } {
  const keys: string[] = [];
  const counts = new Map<string, number>();

  function visit(node: WfNode): WfNode {
    if (node.type !== "tabs" || !node.panels) return mapInner(node, visit);
    const own = JSON.stringify([node.items, node.names, node.selected, node.selectedWritten]);
    const count = counts.get(own) ?? 0;
    counts.set(own, count + 1);
    const viewKey = `${own}${count}`;
    keys.push(viewKey);
    return { ...(mapInner(node, visit) as typeof node), selected: chosen.get(viewKey) ?? node.selected, viewKey };
  }
  const visitDialog = (dialog: Dialog): Dialog => ({
    ...dialog,
    children: dialog.children.map(visit),
    dialogs: dialog.dialogs.map(visitDialog),
  });

  const changed = { ...screen, children: screen.children.map(visit), dialogs: screen.dialogs.map(visitDialog) };
  return { screen: keys.length > 0 ? changed : screen, keys };
}
