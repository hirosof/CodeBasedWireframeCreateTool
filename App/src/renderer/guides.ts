const HEIGHT = "--wf-height";
const STRETCHED = "data-stretched";
const CLIPPED = "data-clipped";

/** 指定した高さより伸びている部品と、文字が切れている予定に印を付ける。破線は guides.css で描く */
export function markStretched(root: HTMLElement) {
  const parts = [...root.querySelectorAll<HTMLElement>(".wf-cell, .wf-dialog, .wf-sized")];
  // 時間割の予定は、高さを時刻で決めるため伸ばさず、はみ出した文字を切る
  const events = [...root.querySelectorAll<HTMLElement>(".wf-event-timed")];
  // 計測と変更を分け、配置の計算を1回で済ませる
  const stretched = parts.map((part) => {
    const specified = parseFloat(part.style.getPropertyValue(HEIGHT));
    // 指定がなければ NaN になり、常に false。0.5 は端数の誤差の分
    // 縮めて表示していても、元の大きさで比べる
    return part.offsetHeight > specified + 0.5;
  });
  const clipped = events.map((event) => event.scrollHeight > event.clientHeight + 1);
  parts.forEach((part, i) => part.toggleAttribute(STRETCHED, stretched[i]));
  events.forEach((event, i) => event.toggleAttribute(CLIPPED, clipped[i]));
}
