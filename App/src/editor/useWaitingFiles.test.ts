import { afterEach, expect, test, vi } from "vitest";
import { effectScope, nextTick, ref } from "vue";
import type { PickedFile } from "../platform/types";
import { useWaitingFiles } from "./useWaitingFiles";

const file = (name: string): PickedFile => ({ name, read: () => Promise.reject(new Error("読まない")) });
const settle = async () => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 5));
};
const scopes: ReturnType<typeof effectScope>[] = [];
afterEach(() => scopes.splice(0).forEach((scope) => scope.stop()));

function setup(initial: boolean) {
  const ready = ref(initial);
  const opened: string[][] = [];
  const open = vi.fn((files: PickedFile[]) => void opened.push(files.map(({ name }) => name)));
  const scope = effectScope();
  scopes.push(scope);
  const receive = scope.run(() => useWaitingFiles(() => ready.value, open))!;
  return { ready, opened, receive };
}

test("開けるときは、すぐに開く。続けて渡されたものも開く", async () => {
  const { opened, receive } = setup(true);
  receive([file("a"), file("b")]);
  await settle();
  receive([file("c")]);
  await settle();
  expect(opened).toEqual([["a", "b"], ["c"]]);
});

test("開けない間は待ち、開けるようになったら、渡された順にまとめて開く", async () => {
  const { ready, opened, receive } = setup(false);
  receive([file("a")]);
  await settle();
  receive([file("b")]);
  await settle();
  expect(opened).toEqual([]);
  ready.value = true;
  await settle();
  expect(opened).toEqual([["a", "b"]]);
});

test("一瞬だけ開けるようになっても、次の画面が出たら待つ", async () => {
  const { ready, opened, receive } = setup(false);
  receive([file("a")]);
  ready.value = true;
  await nextTick();
  ready.value = false;
  await settle();
  expect(opened).toEqual([]);
  ready.value = true;
  await settle();
  expect(opened).toEqual([["a"]]);
});
