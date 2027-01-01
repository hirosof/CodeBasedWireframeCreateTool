const HEIGHT = "--wf-height";
const STRETCHED = "data-stretched";
const CLIPPED = "data-clipped";

/** カレンダーの日の、中身に必要な高さ。マスは週で一番高い日に合わせて伸びるため、伸ばさずに測る */
export function measureDays(days: readonly HTMLElement[]): number[] {
  for (const day of days) day.style.alignSelf = "start";
  const heights = days.map((day) => day.offsetHeight);
  for (const day of days) day.style.alignSelf = "";
  return heights;
}

/** 時間割の予定を、時刻の長さより低く描く分 */
export const EVENT_GAP = 3;

/** 文字の高さが needed の予定を、切らずに描ける hourHeight */
export const fitHourHeight = (needed: number, minutes: number) => Math.ceil(((needed + EVENT_GAP) * 60) / minutes);

/** 時間割の予定の、文字に必要な高さ。切れていなければ null */
export function measureClipped(event: HTMLElement): number | null {
  const { scrollHeight, clientHeight, offsetHeight } = event;
  return scrollHeight > clientHeight + 1 ? scrollHeight + offsetHeight - clientHeight : null;
}

/** 指定した高さより伸びている部品と、文字が切れている予定に印を付ける。破線は guides.css で描く */
export function markStretched(root: HTMLElement) {
  const parts = [...root.querySelectorAll<HTMLElement>(".wf-cell, .wf-dialog")];
  const days = [...root.querySelectorAll<HTMLElement>(".wf-sized")];
  // 時間割の予定は、高さを時刻で決めるため伸ばさず、はみ出した文字を切る
  const events = [...root.querySelectorAll<HTMLElement>(".wf-event-timed")];
  // 計測と変更を分け、配置の計算を1回で済ませる
  // 指定がなければ NaN になり、常に false。0.5 は端数の誤差の分
  // 縮めて表示していても、元の大きさで比べる
  const exceeds = (part: HTMLElement, height: number) => height > parseFloat(part.style.getPropertyValue(HEIGHT)) + 0.5;
  const stretched = parts.map((part) => exceeds(part, part.offsetHeight));
  const clipped = events.map((event) => measureClipped(event) !== null);
  // どの日の中身が原因か分かるよう、同じ週のほかの日には付けない
  const dayHeights = measureDays(days);
  parts.forEach((part, i) => part.toggleAttribute(STRETCHED, stretched[i]));
  days.forEach((day, i) => day.toggleAttribute(STRETCHED, exceeds(day, dayHeights[i])));
  events.forEach((event, i) => event.toggleAttribute(CLIPPED, clipped[i]));
}
