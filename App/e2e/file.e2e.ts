import type { Page } from "@playwright/test";
// @ts-expect-error type error without @types/node package
import { Buffer } from "node:buffer";
// @ts-expect-error type error without @types/node package
import { readFile, writeFile } from "node:fs/promises";
import { PROJECT, expect, screenWith, test, withoutPickers } from "./app";

const NAME = "元のファイル.wfdata";

test.describe("上書きできないブラウザ（Firefox・Safari の方式）", () => {
  test.use({
    prepare: async ({}, use) => {
      await use(withoutPickers);
    },
  });

  test("開いたファイルを直して、ダウンロードする", async ({ app, page }) => {
    await expect(app.button("別名で保存")).toHaveCount(0);

    const choosing = page.waitForEvent("filechooser");
    await app.button("開く").click();
    // 改行は元のファイルに合わせる
    const buffer = Buffer.from(screenWith("元の文字").replaceAll("\n", "\r\n"));
    await (await choosing).setFiles({ name: NAME, mimeType: "application/xml", buffer });
    await expect(app.preview.getByText("元の文字")).toBeVisible();
    await expect(app.files).toContainText(NAME);
    await expect(app.unsaved).toHaveCount(0);

    await app.write(screenWith("直した文字"));
    await expect(app.unsaved).toBeVisible();

    const downloading = page.waitForEvent("download");
    await app.button("ダウンロード").click();
    const download = await downloading;
    expect(download.suggestedFilename()).toBe(NAME);
    const saved: string = await readFile(await download.path(), "utf8");
    expect(saved).toBe(screenWith("直した文字").replaceAll("\n", "\r\n"));
    await expect(app.unsaved).toHaveCount(0);
  });

  test("選択画面で複数を選ぶと、それぞれタブで開く", async ({ app, page }) => {
    const choosing = page.waitForEvent("filechooser");
    await app.newFile.getByRole("button", { name: "ファイルを開く" }).click();
    const chooser = await choosing;
    expect(chooser.isMultiple()).toBe(true);
    await chooser.setFiles(
      ["一", "二"].map((name) => ({
        name: `${name}.wfdata`,
        mimeType: "application/xml",
        buffer: Buffer.from(screenWith(`${name}の文字`)),
      })),
    );
    await expect(app.preview.getByText("二の文字")).toBeVisible();
    await expect(app.newFile).toHaveCount(0);
    await app.file("一.wfdata").click();
    await expect(app.preview.getByText("一の文字")).toBeVisible();
  });

  test(".xml は、このツールのコードだけを、未保存の新しいファイルとして開く", async ({ app, page }) => {
    const pick = async (text: string) => {
      const choosing = page.waitForEvent("filechooser");
      await app.button("開く").click();
      await (await choosing).setFiles({ name: "code.xml", mimeType: "text/xml", buffer: Buffer.from(text) });
    };
    const source = `<project version="1" name="店"><screen name="一覧"><text>商品</text></screen></project>`;
    await pick(source);
    await expect(app.preview.getByText("商品")).toBeVisible();
    await expect(app.files).toContainText("新規ファイル");
    await expect(app.unsaved).toBeVisible();

    const downloading = page.waitForEvent("download");
    await app.button("ダウンロード").click();
    const download = await downloading;
    expect(download.suggestedFilename()).toBe("店.wfproj");
    expect(await readFile(await download.path(), "utf8")).toBe(source);
    await expect(app.unsaved).toHaveCount(0);

    await pick("<rss><channel/></rss>");
    await expect(page.getByText("「code.xml」は、このツールのコードではないため、開けません", { exact: true })).toBeVisible();
    await expect(app.preview.getByText("商品")).toBeVisible();
  });

  test("ほかのプロジェクトから、フォルダーごと選んで取り込む", async ({ app, page }) => {
    await app.paste(`<project version="1"><screen name="ホーム" folder="PC"/><screen name="設定"/></project>`);
    const choosing = page.waitForEvent("filechooser");
    await app.choose("プロジェクトの操作", "ファイルから取り込む");
    const buffer = Buffer.from(`<project version="1">
    <screen name="一覧" folder="PC"><use component="検索欄" /></screen>
    <screen name="詳細" folder="PC" />
    <screen name="案内" />
    <component name="検索欄" folder="汎用"><input /></component>
</project>`);
    await (await choosing).setFiles({ name: "元.wfproj", mimeType: "application/xml", buffer });
    const dialog = app.dialog("取り込むものを選ぶ");
    const check = (name: string) => dialog.getByRole("checkbox", { name, exact: true });
    await check("PC").click();
    await expect(check("一覧")).toBeChecked();
    await expect(check("詳細")).toBeChecked();
    await expect(check("案内")).not.toBeChecked();
    // 使われている共通部品だけのフォルダーは、外せない
    await expect(check("汎用")).toBeChecked();
    await expect(check("汎用")).toBeDisabled();
    await check("詳細").click();
    await expect(check("PC")).toHaveAttribute("aria-checked", "mixed");
    await dialog.getByRole("button", { name: "2つ取り込む" }).click();
    await expect(app.list.locator("li")).toHaveText(["PC", "ホーム", "一覧", "設定", "汎用", "検索欄"]);
  });
});

test.describe("上書きできるブラウザ（Chrome・Edge の方式）", () => {
  /** OS の選択画面は操作できないため、ブラウザの中だけにある仮のファイルを選んだことにする */
  test.use({
    prepare: async ({}, use) => {
      await use((page: Page) =>
        page.addInitScript(
          ([name, content]) => {
            const getHandle = async (file: string) =>
              (await navigator.storage.getDirectory()).getFileHandle(file, { create: true });
            window.showOpenFilePicker = async () => {
              const handle = await getHandle(name);
              const stream = await handle.createWritable();
              await stream.write(content);
              await stream.close();
              return [handle];
            };
            window.showSaveFilePicker = ({ suggestedName }) => getHandle(suggestedName);
          },
          [NAME, screenWith("元の文字")],
        ),
      );
    },
  });

  const readSaved = (page: Page, name: string) =>
    page.evaluate(async (file) => {
      const root = await navigator.storage.getDirectory();
      return (await (await root.getFileHandle(file)).getFile()).text();
    }, name);

  test("「新規作成」の「ファイルを開く」で、そのタブがファイルに変わる", async ({ app }) => {
    await app.newFile.getByRole("button", { name: "ファイルを開く" }).click();
    await expect(app.newFile).toHaveCount(0);
    await expect(app.file(NAME)).toHaveCount(1);
    await expect(app.file("新規作成")).toHaveCount(0);
    await expect(app.preview.getByText("元の文字")).toBeVisible();
  });

  test("開いたファイルに上書きし、再読み込みの後も続けて上書きできる", async ({ app, page }) => {
    await app.button("開く").click();
    await expect(app.preview.getByText("元の文字")).toBeVisible();
    await expect(app.unsaved).toHaveCount(0);

    await app.write(screenWith("1回目"));
    await expect(app.unsaved).toBeVisible();
    await app.button("保存").click();
    await expect(app.unsaved).toHaveCount(0);
    expect(await readSaved(page, NAME)).toBe(screenWith("1回目"));

    await app.write(screenWith("2回目"));
    await expect(app.unsaved).toBeVisible();
    // 開いているファイルは、閉じる瞬間の控えには入らず、自動保存だけが覚えている
    await expect.poll(() => readDraft(page)).toContain("2回目");
    await page.reload();
    await expect(app.preview.getByText("2回目")).toBeVisible();
    await expect(app.unsaved).toBeVisible();
    await page.keyboard.press("Control+S");
    await expect(app.unsaved).toHaveCount(0);
    expect(await readSaved(page, NAME)).toBe(screenWith("2回目"));
  });

  test("開いているファイルをもう一度開くと、二重に開かず切り替える", async ({ app }) => {
    await app.button("開く").click();
    await expect(app.preview.getByText("元の文字")).toBeVisible();
    await app.paste(screenWith("別の文字"));
    await expect(app.preview.getByText("別の文字")).toBeVisible();
    await app.button("開く").click();
    await expect(app.preview.getByText("元の文字")).toBeVisible();
    await expect(app.file(NAME)).toHaveCount(1);
    await expect(app.file("新規ファイル")).toHaveCount(1);
  });

  test("新しいファイルは、保存先を選んでから保存する", async ({ app, page }) => {
    await app.write(screenWith("新しい文字"));
    // ファイル名の案は、プレビューと同じ時点で画面の名前に変わる
    await expect(app.preview.getByText("新しい文字")).toBeVisible();
    await app.button("保存").click();
    await expect(app.unsaved).toHaveCount(0);
    await expect(app.files).toContainText("確認.wfdata");
    expect(await readSaved(page, "確認.wfdata")).toBe(screenWith("新しい文字"));
  });
});

test.describe("ファイルを落として開く", () => {
  /** 実際のファイルを、画面の中央まで引きずる。落とす前で止める */
  async function dragOver(page: Page, files: Record<string, string>) {
    const paths: string[] = [];
    for (const [name, text] of Object.entries(files)) {
      const path = test.info().outputPath(name);
      await writeFile(path, text);
      paths.push(path);
    }
    const session = await page.context().newCDPSession(page);
    const data = { items: [], files: paths, dragOperationsMask: 1 };
    const send = (type: "dragEnter" | "dragOver" | "drop", x: number) =>
      session.send("Input.dispatchDragEvent", { type, x, y: 300, data });
    await send("dragEnter", 300);
    await send("dragOver", 300);
    return (x = 300) => send("drop", x);
  }
  const guide = (page: Page) => page.getByText("ここに落とすと開きます");

  test("コード欄に落としても、差し込まずに開く", async ({ app, page }) => {
    const drop = await dragOver(page, { "一.wfdata": screenWith("落とした文字") });
    await expect(guide(page)).toBeVisible();
    await drop();
    await expect(guide(page)).toHaveCount(0);
    await expect(app.preview.getByText("落とした文字")).toBeVisible();
    await expect(app.code).toHaveText(screenWith("落とした文字").replaceAll("\n", ""));
    await expect(app.files).toContainText("一.wfdata");
    await expect(app.unsaved).toHaveCount(0);

    // 未保存の変更があっても、確認せずに別のタブで開く
    await app.write(screenWith("直した文字"));
    await (await dragOver(page, { "二.wfproj": PROJECT }))(900);
    await expect(app.preview.getByText("一覧の文字")).toBeVisible();
    await expect(app.unsaved).toHaveCount(0);
    await app.file("一.wfdata").click();
    await expect(app.preview.getByText("直した文字")).toBeVisible();
    await expect(app.unsaved).toBeVisible();

    // 確認の間は、次のファイルを受け付けない
    await app.files.getByRole("button", { name: "「一.wfdata」を閉じる" }).click();
    const dialog = app.dialog("未保存の変更があります");
    await expect(dialog).toBeVisible();
    await (await dragOver(page, { "三.wfdata": screenWith("三") }))();
    await expect(guide(page)).toHaveCount(0);
    await dialog.getByRole("button", { name: "保存しない" }).click();
    await expect(app.preview.getByText("一覧の文字")).toBeVisible();
    await expect(app.files).not.toContainText("一.wfdata");
    await expect(app.files).not.toContainText("三.wfdata");
  });

  test("開けないものは、理由を知らせて今の内容を残す", async ({ app, page }) => {
    await app.write(screenWith("今の文字"));
    await (await dragOver(page, { "絵.png": "" }))(900);
    await expect(page.getByText("「絵.png」は開けません。", { exact: false }).first()).toBeVisible();
    await expect(app.preview.getByText("今の文字")).toBeVisible();
    expect(page.context().pages()).toHaveLength(1);
  });

  test("複数を落とすと、それぞれタブで開き、開けないものだけ断る", async ({ app, page }) => {
    await (
      await dragOver(page, {
        "一.wfdata": screenWith("一つ目"),
        "絵.png": "",
        "二.wfproj": PROJECT,
        "別.xml": "<rss />",
        "三.wfdata": screenWith("三つ目"),
      })
    )();
    await expect(app.preview.getByText("三つ目")).toBeVisible();
    await expect(app.files.locator("button[title]:not([aria-label])")).toHaveText(["一.wfdata", "二.wfproj", "三.wfdata"]);
    await expect(page.getByText("2個のファイルを開けませんでした", { exact: true })).toBeVisible();
    await expect(page.getByText("「絵.png」は開けません。", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("「別.xml」は、このツールのコードではない", { exact: false }).first()).toBeVisible();

    // 開いているものをもう一度落とすと、増やさずに切り替える
    await (await dragOver(page, { "二.wfproj": PROJECT, "一.wfdata": screenWith("一つ目") }))();
    await expect(app.preview.getByText("一つ目")).toBeVisible();
    await expect(app.files.locator("button[title]:not([aria-label])")).toHaveCount(3);
  });

  test("コード欄の文字は、引きずって動かせる", async ({ app, page }) => {
    await app.write("<screen>\n前後\n</screen>\n");
    const word = app.code.getByText("前後");
    await word.dblclick({ position: { x: 12, y: 8 } });
    const from = (await word.boundingBox())!;
    await page.mouse.move(from.x + 12, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + 40, from.y + 40, { steps: 5 });
    await expect(guide(page)).toHaveCount(0);
    const last = (await app.code.locator(".cm-line").last().boundingBox())!;
    await page.mouse.move(last.x + 30, last.y + last.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect(app.code.locator(".cm-line").nth(1)).toHaveText("");
    await expect(app.code.locator(".cm-line").last()).toHaveText("前後");
  });
});

test.describe("自動保存", () => {
  test("入力が止まると保存し、再読み込みの後に戻る", async ({ app, page }) => {
    await app.write(screenWith("保存した文字"));
    await expect.poll(() => readDraft(page)).toContain("保存した文字");
    await page.reload();
    await expect(app.preview.getByText("保存した文字")).toBeVisible();
    await expect(app.unsaved).toBeVisible();
  });

  test("自動保存の前に閉じても、直前の入力が戻る", async ({ app, page }) => {
    await app.write(screenWith("直前の文字"));
    await expect(app.preview.getByText("直前の文字")).toBeVisible();
    await page.reload();
    await expect(app.preview.getByText("直前の文字")).toBeVisible();
    await expect(app.unsaved).toBeVisible();
  });

  const stateOf = (name: string | null, text: string) => ({
    code: screenWith(text),
    project: null,
    savedCode: screenWith("保存済み"),
    name,
    format: { bom: false, eol: "\n" },
  });

  test("1.6.0 までの記録を引き継ぐ", async ({ app, page }) => {
    await reopenWith(page, { current: { ...stateOf("前の版.wfdata", "前の版の文字"), fileRef: null } });
    await expect(app.preview.getByText("前の版の文字")).toBeVisible();
    await expect(app.files).toContainText("前の版.wfdata");
    await expect(app.unsaved).toBeVisible();
    await page.reload();
    await expect(app.preview.getByText("前の版の文字")).toBeVisible();
  });

  test("1.6.0 までの、閉じる瞬間の控えを引き継ぐ", async ({ app, page }) => {
    const draft = { ...stateOf("前の版.wfdata", "古い文字"), fileRef: null };
    await reopenWith(page, { current: draft }, stateOf("前の版.wfdata", "控えの文字"));
    await expect(app.preview.getByText("控えの文字")).toBeVisible();
    await page.reload();
    await expect(app.preview.getByText("控えの文字")).toBeVisible();
  });

  test("複数のファイルを残し、表示していたものを開く", async ({ app, page }) => {
    await reopenWith(page, {
      session: { order: [3, 1], active: 1 },
      1: { ...stateOf("表示中.wfdata", "表示中の文字"), fileRef: null },
      3: { ...stateOf("後ろ.wfdata", "後ろの文字"), fileRef: null },
    });
    await expect(app.preview.getByText("表示中の文字")).toBeVisible();
    await app.write(screenWith("直した文字"));
    await expect.poll(() => readDraft(page)).toContain("直した文字");
    expect(await readDraft(page)).toContain("後ろの文字");

    // 自動保存の前に閉じても、表示していないファイルは消えない
    await app.write(screenWith("直前の文字"));
    await expect(app.preview.getByText("直前の文字")).toBeVisible();
    await page.reload();
    await expect(app.preview.getByText("直前の文字")).toBeVisible();
    await expect.poll(() => readDraft(page)).toContain("直前の文字");
    expect(await readDraft(page)).toContain("後ろの文字");
  });
});

test("「新規で始める」では、未保存のファイルの名前を並べて、復元するかを1回だけ確認する", async ({ app, page }) => {
  const stateOf = (name: string | null, text: string, saved = text) => ({
    code: screenWith(text),
    project: null,
    savedCode: screenWith(saved),
    name,
    fileRef: null,
    format: { bom: false, eol: "\n" },
  });
  const records = {
    session: { order: [1, 2, 3], active: 2 },
    1: stateOf("一.wfdata", "一の続き", "一"),
    2: stateOf("保存済み.wfdata", "保存済み"),
    3: stateOf(null, "貼ったもの", ""),
  };
  await page.evaluate(() => localStorage.setItem("wireframe-settings", JSON.stringify({ startup: "new" })));
  await reopenWith(page, records);
  const dialog = app.dialog("未保存の内容が残っています");
  await expect(dialog.getByRole("listitem")).toHaveText(["一.wfdata", "新規ファイル"]);
  await dialog.getByRole("button", { name: "すべて復元する" }).click();
  await expect(app.files.locator("button[title]:not([aria-label])")).toHaveText([/一\.wfdata/, /新規ファイル/]);

  await reopenWith(page, records);
  await dialog.getByRole("button", { name: "破棄する" }).click();
  await expect(app.newFile).toBeVisible();
  await page.reload();
  await expect(app.newFile).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test.describe("Windows 版で、アプリを閉じるとき", () => {
  /** 閉じる操作は、ブラウザでは確かめられないため、アプリの土台（Tauri）の受け答えだけを置き換える */
  test.use({
    prepare: async ({}, use) => {
      await use((page: Page) =>
        page.addInitScript(() => {
          const callbacks: ((event: unknown) => void)[] = [];
          const fake = { closed: false, target: null as string | null, suggested: [] as string[], close: () => {} };
          const answers: Record<string, (args: any) => unknown> = {
            "plugin:event|listen": ({ event, handler }) => {
              if (event === "tauri://close-requested") fake.close = () => callbacks[handler]({ event, id: 1, payload: null });
              return 1;
            },
            "plugin:dialog|save": ({ options }) => {
              fake.suggested.push(options.defaultPath);
              return fake.target;
            },
            "plugin:fs|exists": () => false,
            take_passed_files: () => [],
            "plugin:window|destroy": () => void (fake.closed = true),
          };
          const label = { label: "main", windowLabel: "main" };
          Object.assign(window, {
            fake,
            isTauri: true,
            __TAURI_INTERNALS__: {
              metadata: { currentWindow: label, currentWebview: label },
              transformCallback: (callback: (event: unknown) => void) => callbacks.push(callback) - 1,
              invoke: async (command: string, args: unknown) => answers[command]?.(args) ?? null,
            },
          });
        }),
      );
    },
  });
  interface Fake {
    closed: boolean;
    target: string | null;
    suggested: string[];
    close(): void;
  }
  const read = (page: Page) =>
    page.evaluate(() => {
      const { closed, suggested } = (window as unknown as { fake: Fake }).fake;
      return { closed, suggested };
    });
  const close = (page: Page, target: string | null = null) =>
    page.evaluate((path) => {
      const { fake } = window as unknown as { fake: Fake };
      fake.target = path;
      fake.close();
    }, target);

  test("未保存が2つ以上なら、名前を並べて1回だけ確認する", async ({ app, page }) => {
    await app.paste(screenWith("一つ目"));
    await app.paste(screenWith("二つ目").replace("確認", "別の画面"));
    const dialog = app.dialog("未保存の変更があります");

    await close(page);
    await expect(dialog.getByRole("listitem")).toHaveText(["新規ファイル", "新規ファイル"]);
    await dialog.getByRole("button", { name: "キャンセル" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect((await read(page)).closed).toBe(false);

    // 保存先の選択をやめると、閉じない
    await close(page);
    await dialog.getByRole("button", { name: "すべて保存する" }).click();
    await expect(app.preview.getByText("一つ目")).toBeVisible();
    expect(await read(page)).toEqual({ closed: false, suggested: ["確認.wfdata"] });

    await close(page, "場所/保存した.wfdata");
    await dialog.getByRole("button", { name: "すべて保存する" }).click();
    await expect.poll(() => read(page)).toEqual({
      closed: true,
      suggested: ["確認.wfdata", "確認.wfdata", "別の画面.wfdata"],
    });
  });

  test("「保存しない」を選ぶと、次の起動では開かない", async ({ app, page }) => {
    await app.paste(screenWith("一つ目"));
    await app.paste(screenWith("二つ目"));
    await expect.poll(() => readDraft(page)).toContain("二つ目");
    await close(page);
    await app.dialog("未保存の変更があります").getByRole("button", { name: "保存しない" }).click();
    await expect.poll(async () => (await read(page)).closed).toBe(true);
    expect(await readDraft(page)).toBe("");
    await page.reload();
    await expect(app.newFile).toBeVisible();
  });
});

/** 自動保存した、すべてのファイルの内容をつなげたもの */
const readDraft = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<string>((resolve, reject) => {
        const opening = indexedDB.open("wireframe-editor");
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
          const database = opening.result;
          const reading = database.transaction("drafts").objectStore("drafts").getAll();
          reading.onerror = () => reject(reading.error);
          reading.onsuccess = () => {
            database.close();
            resolve(reading.result.map(({ code }) => code ?? "").join("\n"));
          };
        };
      }),
  );

/** 自動保存の記録を、渡した内容だけにして開き直す */
async function reopenWith(page: Page, records: Record<string, unknown>, snapshot: unknown = null) {
  // アプリが閉じるときに控えを書かないよう、同じ場所の、アプリではないページで書き換える
  const body = '<link rel="icon" href="data:," />';
  await page.route("**/blank", (route) => route.fulfill({ contentType: "text/html", body }));
  await page.goto("/blank");
  await page.evaluate(
    ([entries, text]) =>
      new Promise<void>((resolve, reject) => {
        localStorage.removeItem("wireframe-snapshot");
        if (text !== null) localStorage.setItem("wireframe-snapshot", text);
        const opening = indexedDB.open("wireframe-editor");
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
          const database = opening.result;
          const writing = database.transaction("drafts", "readwrite");
          const store = writing.objectStore("drafts");
          store.clear();
          for (const [key, value] of entries) store.put(value, /^\d+$/.test(key) ? Number(key) : key);
          writing.onabort = () => reject(writing.error);
          writing.oncomplete = () => {
            database.close();
            resolve();
          };
        };
      }),
    [Object.entries(records), snapshot === null ? null : JSON.stringify(snapshot)] as const,
  );
  await page.goto("/");
}
