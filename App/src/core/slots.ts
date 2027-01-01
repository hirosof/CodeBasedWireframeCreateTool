import type { ComponentContent, Dialog, WfNode } from "./model";
import { mapInner } from "./nodes";

/*
 * 差し込み口。共通部品の内容には、<slot> の場所を目印の部品（slot のある column）として残し、
 * 呼び出した側で読んだ中身と入れ替える。
 */

interface Layer {
  children: WfNode[];
  dialogs: Dialog[];
}

/** 差し込み口を入れ替える。入れ替えたものの中は、ほかの共通部品の差し込み口があっても変えない */
function replaceSlots<T extends Layer>(layer: T, change: (slot: WfNode, name: string) => WfNode[]): T {
  const visit = (node: WfNode): WfNode[] => (node.slot === undefined ? [mapInner(node, visit)] : change(node, node.slot));
  const visitLayer = <L extends Layer>(target: L): L => ({
    ...target,
    children: target.children.flatMap(visit),
    dialogs: target.dialogs.map(visitLayer),
  });
  return visitLayer(layer);
}

/** slot の場所に置く部品。levels は、slot を書いたコードから、部品を書いたコードまでの段数 */
const place = (nodes: readonly WfNode[], slot: WfNode, levels: number): WfNode[] =>
  nodes.map((node) => ({ ...node, slotted: (slot.slotted ?? 0) + (node.slotted ?? 0) + levels }));

const fallback = (slot: WfNode) => ("children" in slot ? place(slot.children, slot, 0) : []);

/** 渡されなかった差し込み口を、代わりの中身にする。渡されたものは、中を空にして残す */
export const closeSlots = (content: ComponentContent, given: ReadonlyMap<string, WfNode[]>): ComponentContent =>
  replaceSlots(content, (slot, name) => (given.has(name) ? [{ ...slot, children: [] } as WfNode] : fallback(slot)));

/** closeSlots で残した差し込み口に、渡された部品を入れる */
export const fillSlots = (content: ComponentContent, given: ReadonlyMap<string, WfNode[]>): ComponentContent =>
  replaceSlots(content, (slot, name) => place(given.get(name) ?? [], slot, 1));

/** 共通部品だけの表示。代わりの中身のない差し込み口は、場所が分かる枠として残す */
export const showSlots = (content: ComponentContent): ComponentContent =>
  replaceSlots(content, (slot) => {
    const nodes = fallback(slot);
    return nodes.length > 0 ? nodes : [slot];
  });
