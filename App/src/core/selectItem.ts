import type { Dialog, MenuContent, MenuNode, TabsNode, WfNode } from "./model";

interface Layer {
  children: WfNode[];
  dialogs?: Dialog[];
}

/** 項目の場所 */
export interface ItemPlace {
  part: MenuNode | TabsNode;
  /** 項目の位置。入れ子の menu では、外側から順に並べる */
  path: number[];
}

/** 中のすべての部品を、共通部品の中身も含めて書いた順に並べる。dialog の中は後にする */
function listParts({ children, dialogs = [] }: Layer): WfNode[] {
  return [
    ...children.flatMap((node) => {
      if (node.type === "table") return node.rows.flat().flatMap(listParts);
      return "children" in node ? [node, ...listParts(node)] : [node];
    }),
    ...dialogs.flatMap(listParts),
  ];
}

const listSelectable = (layer: Layer) =>
  listParts(layer).filter((node) => node.type === "menu" || node.type === "tabs");

function findInMenu({ items }: MenuContent, name: string): number[][] {
  return items.flatMap((item, i) => [
    ...(item.name === name ? [[i]] : []),
    ...(item.nested ? findInMenu(item.nested, name).map((path) => [i, ...path]) : []),
  ]);
}

/** 選択中の項目を変えられる menu か tabs があるか */
export const hasSelectable = (layer: Layer): boolean => listSelectable(layer).length > 0;

/** 名前の一致する項目を、menu と tabs からすべて探す */
export function findItems(layer: Layer, name: string): ItemPlace[] {
  return listSelectable(layer).flatMap((part) => {
    const paths =
      part.type === "menu"
        ? findInMenu(part, name)
        : part.names.flatMap((own, i) => (own === name ? [[i]] : []));
    return paths.map((path) => ({ part, path }));
  });
}

/** path の項目だけを選択中にする。隠れないよう、閉じた親は開く。path がなければ、すべて選択なしにする */
function selectInMenu<T extends MenuContent>(menu: T, path: readonly number[] | null): T {
  return {
    ...menu,
    selected: path?.length === 1 ? path[0] : null,
    items: menu.items.map((item, i) => {
      const inner = path && path.length > 1 && path[0] === i ? path.slice(1) : null;
      return {
        ...item,
        nested: item.nested && selectInMenu(item.nested, inner),
        open: item.open || inner !== null,
      };
    }),
  };
}

/** 項目を選択中にした、新しい内容を作る。元の内容は、ほかの呼び出しでも使うため変えない */
export function selectItem<T extends Layer>(layer: T, { part, path }: ItemPlace): T {
  const visitNode = (node: WfNode): WfNode => {
    if (node === part) {
      return node.type === "menu" ? selectInMenu(node, path) : { ...part, selected: path[0] } as TabsNode;
    }
    if (node.type === "table") return { ...node, rows: node.rows.map((row) => row.map(visit)) };
    return "children" in node ? visit(node) : node;
  };
  const visit = <L extends Layer>(target: L): L => ({
    ...target,
    children: target.children.map(visitNode),
    ...(target.dialogs && { dialogs: target.dialogs.map(visit) }),
  });
  return visit(layer);
}
