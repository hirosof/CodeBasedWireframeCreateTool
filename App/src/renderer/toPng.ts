import { h, render } from "vue";
import type { Dialog, Screen } from "../core/model";
import WfScreen from "./WfScreen.vue";
import wireframeCss from "./wireframe.css?inline";

/** 背景を透明にするときの、見出しの帯などの塗り。faint は、文字の色をうすく重ねる */
export type ClearFill = "faint" | "none";

export interface PngOptions {
  screen: Screen;
  /** 重ねて表示する dialog */
  dialogs: Dialog[];
  /** 高さが auto のとき、中身の高さに合わせるか */
  fit: boolean;
  dark: boolean;
  /** 画面の背景を透明にするときの塗り。透明にしないなら null */
  clear: ClearFill | null;
  /** 1なら等倍、2なら縦横とも2倍の画素数 */
  scale: number;
}

const escapeText = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** 画面の背景を透明にする。配置した後に呼ぶ */
function makeClear(element: HTMLElement, fill: ClearFill) {
  element.classList.add("wf-clear", `wf-clear-${fill}`);
  // 文字のうしろを塗って線を隠せないため、仮枠の斜めの線を、文字の所だけ切り抜く
  for (const text of element.querySelectorAll<HTMLElement>(".wf-image-text")) {
    const image = text.parentElement!;
    const outer = image.getBoundingClientRect();
    const inner = text.getBoundingClientRect();
    const left = inner.left - outer.left - image.clientLeft;
    const top = inner.top - outer.top - image.clientTop;
    const right = left + inner.width;
    const bottom = top + inner.height;
    image.style.setProperty(
      "--wf-cross",
      `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ` +
        `${left}px ${top}px, ${right}px ${top}px, ${right}px ${bottom}px, ${left}px ${bottom}px, ${left}px ${top}px)`,
    );
  }
}

/** 画面を SVG の中の HTML にする。実際に配置しないと高さが決まらないため、見えない場所で描画する */
function toSvg({ screen, dialogs, fit, dark, clear, scale }: PngOptions) {
  const host = document.createElement("div");
  host.style.cssText = "position: fixed; top: 0; left: -100000px; pointer-events: none";
  host.inert = true;
  const root = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = wireframeCss;
  const container = document.createElement("div");
  root.append(style, container);
  document.body.append(host);
  try {
    render(h(WfScreen, { screen, dialogs, fit, dark }), container);
    const element = container.querySelector<HTMLElement>(".wf-screen")!;
    if (clear) makeClear(element, clear);
    const width = Math.ceil(element.getBoundingClientRect().width);
    const height = Math.ceil(element.getBoundingClientRect().height);
    const background = getComputedStyle(element).backgroundColor;
    const body = new XMLSerializer().serializeToString(element);
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
      `<foreignObject width="${width}" height="${height}">` +
      `<div xmlns="http://www.w3.org/1999/xhtml"><style>${escapeText(wireframeCss)}</style>${body}</div>` +
      `</foreignObject></svg>`;
    return { svg, width: width * scale, height: height * scale, background };
  } finally {
    render(null, container);
    host.remove();
  }
}

/** 画面を PNG にする。プレビューの補助表示（破線）は含めない */
export async function toPng(options: PngOptions): Promise<Blob> {
  const { svg, width, height, background } = toSvg(options);
  const failure = `画像を作れませんでした（${width} × ${height}）。大きすぎる場合は、解像度を下げてください`;
  try {
    const image = new Image();
    // Blob の URL では、Chrome が canvas からの取り出しを禁止する
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d")!;
    // 高さに端数があっても、最後の行を透明にしない
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
    // SVG の中で拡大すると、Safari では position や opacity を使う部品だけが拡大されない。
    // ここで拡大しても、SVG は描くときの大きさで作り直され、ぼやけない（Chromium と WebKit で確認）
    context.drawImage(image, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (blob) return blob;
  } catch (error) {
    throw new Error(failure, { cause: error });
  }
  throw new Error(failure);
}
