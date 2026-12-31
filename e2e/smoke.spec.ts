/**
 * 扩展冒烟测试：真的把 `dist/` 装进 Chromium 跑一遍核心链路。
 *
 * 覆盖五条最容易「构建成功但装上就坏」的路径：
 * 1. 弹窗能打开，版本号来自 manifest，色板数量与主题数据一致；
 * 2. 页面选中文字后悬浮按钮出现，点击能开出 Forvo 搜索页；
 * 3. 打开「双击直跳」后双击单词能直接开页；
 * 4. 改主题后，已经打开页面里的悬浮按钮同步换色；
 * 5. 设置保存后 `chrome.storage.local` 里是保存的值。
 *
 * Forvo 请求一律由路由拦截掉：沙箱访问会拿到 403，这里只关心「开的是哪个地址」。
 */
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import {
  chromium,
  expect,
  test,
  type BrowserContext,
  type Page,
} from "@playwright/test";

import { STORAGE_KEYS } from "../src/core/constants/storage";
import { POPUP_THEMES } from "../src/core/constants/themes";

/** 构建产物目录，用例启动时直接加载它。 */
const DIST_DIR = resolve(__dirname, "../dist");

/** 版本号以 package.json 为准，构建时会写进 manifest。 */
const { version } = JSON.parse(
  readFileSync(resolve(__dirname, "../package.json"), "utf8"),
) as { version: string };

let context: BrowserContext;
let extensionId: string;
let server: Server;
let pageOrigin: string;
let userDataDir: string;

/** 拼扩展页面地址。 */
function extensionUrl(path: string): string {
  return `chrome-extension://${extensionId}/${path}`;
}

/** 在内容脚本页面里选中单词，触发悬浮按钮那条链路。 */
async function selectWord(page: Page): Promise<void> {
  await page.evaluate(() => {
    const textNode = document.getElementById("sentence")?.firstChild;
    if (!textNode) return;

    const range = document.createRange();
    range.setStart(textNode, 0);
    range.setEnd(textNode, "Pronunciation".length);

    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
  });
}

/** 借扩展页面直接写 storage，省得每条用例都去点一遍设置界面。 */
async function setStorage(values: Record<string, unknown>): Promise<void> {
  const page = await context.newPage();
  await page.goto(extensionUrl("popup/popup.html"));
  await page.evaluate((data) => chrome.storage.local.set(data), values);
  await page.close();
}

test.beforeAll(async () => {
  // 直接加载 dist，没构建过就给出明确提示，而不是让 Chromium 报一句看不懂的加载失败
  if (!existsSync(DIST_DIR)) {
    throw new Error("dist/ 不存在，请先运行 npm run build");
  }

  // 本地起一个普通网页，内容脚本只匹配 http/https，不能用 data: URL
  server = createServer((_request, response) => {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>smoke</title></head>
       <body style="margin:40px;font:24px/1.6 system-ui"><p id="sentence">Pronunciation</p></body></html>`,
    );
  });

  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("冒烟测试的本地服务器没能拿到端口");
  }
  pageOrigin = `http://127.0.0.1:${address.port}`;

  // 扩展只能在持久化上下文里加载；用一个临时目录避免污染真实浏览器配置
  userDataDir = await mkdtemp(join(tmpdir(), "forvo-lookup-smoke-"));
  context = await chromium.launchPersistentContext(userDataDir, {
    channel: "chromium",
    headless: true,
    args: [
      `--disable-extensions-except=${DIST_DIR}`,
      `--load-extension=${DIST_DIR}`,
    ],
  });

  // 冒烟测试不碰真实网络：Forvo 只回一个空页面，断言看的是标签页地址
  await context.route(/^https:\/\/[^/]*forvo\.com\//, (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/html; charset=utf-8",
      body: "<!doctype html><title>forvo</title>",
    }),
  );

  // 扩展 ID 只能从 Service Worker 的地址里拿
  const existingWorker = context.serviceWorkers()[0];
  const worker =
    existingWorker ?? (await context.waitForEvent("serviceworker"));
  extensionId = new URL(worker.url()).host;
});

test.afterAll(async () => {
  await context?.close();
  await new Promise<void>((done) => server?.close(() => done()));
  if (userDataDir) await rm(userDataDir, { recursive: true, force: true });
});

test("弹窗能打开，版本号与 manifest 一致", async () => {
  const page = await context.newPage();

  await page.goto(extensionUrl("popup/popup.html"));

  await expect(page.locator("#versionLabel")).toHaveText(`v${version}`);
  // 色板数量跟着主题数据走，顺带验证生成的样式与渲染都没断
  await expect(page.locator("#themeSwatches .swatch")).toHaveCount(
    POPUP_THEMES.length,
  );
  await expect(page.locator("html")).toHaveAttribute("data-theme", /.+/);

  await page.close();
});

test("选中文字后悬浮按钮出现，点击打开 Forvo 搜索页", async () => {
  const page = await context.newPage();
  await page.goto(pageOrigin);

  const button = page.locator("#forvo-lookup-selection-host button");

  // 内容脚本在 document_idle 注入、设置又是异步读取的，第一次选区可能赶在就绪之前；
  // 用重试代替固定等待，慢机器上也不会偶发失败
  await expect(async () => {
    await selectWord(page);
    await expect(button).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });

  await expect(button).toHaveText("Forvo");

  const [forvoPage] = await Promise.all([
    context.waitForEvent("page"),
    button.click(),
  ]);

  await expect(forvoPage).toHaveURL(/forvo\.com\/search\/Pronunciation$/);

  await forvoPage.close();
  await page.close();
});

test("双击单词直接打开 Forvo", async () => {
  await setStorage({ jumpOnDoubleClick: true });

  const page = await context.newPage();
  await page.goto(pageOrigin);
  const button = page.locator("#forvo-lookup-selection-host button");

  // 先等悬浮按钮出现，说明内容脚本已经读完设置；双击开关是同一批生效的
  await expect(async () => {
    await selectWord(page);
    await expect(button).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });

  const [forvoPage] = await Promise.all([
    context.waitForEvent("page"),
    page.evaluate(() => {
      document
        .getElementById("sentence")
        ?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    }),
  ]);

  await expect(forvoPage).toHaveURL(/forvo\.com\/search\/Pronunciation$/);
  await forvoPage.close();
  await page.close();

  // 还原开关，避免影响后面的用例
  await setStorage({ jumpOnDoubleClick: false });
});

test("改主题后已打开页面里的悬浮按钮同步换色", async () => {
  await setStorage({ popupTheme: "teal" });

  const page = await context.newPage();
  await page.goto(pageOrigin);
  const button = page.locator("#forvo-lookup-selection-host button");

  await expect(async () => {
    await selectWord(page);
    await expect(button).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });

  await expect
    .poll(async () => button.getAttribute("style"))
    .toContain("--forvo-primary: #0f766e");

  // 点色板会立刻写 storage，内容脚本只能靠 storage.onChanged 知道换色了
  const settingsPage = await context.newPage();
  await settingsPage.goto(extensionUrl("popup/popup.html"));
  await settingsPage.locator('.swatch[data-theme="rose"]').click();

  await expect
    .poll(async () => button.getAttribute("style"), { timeout: 10_000 })
    .toContain("--forvo-primary: #be123c");

  await settingsPage.close();
  await page.close();
});

test("保存设置后 storage 里是保存的值", async () => {
  const page = await context.newPage();
  await page.goto(extensionUrl("popup/popup.html"));

  await page.locator('.swatch[data-theme="rose"]').click();
  // 生成的 CSS 必须真的生效：rose 的弹窗底色是 #fdf4f5
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(253, 244, 245)",
  );
  await page.selectOption("#extensionLangSelect", "ja");
  await page.selectOption("#forvoPageLangSelect", "ja");
  await page.locator("#saveSettingsButton").click();
  await expect(page.locator("#statusMessage")).not.toBeEmpty();

  const stored = await page.evaluate(
    async (storageKeys) => chrome.storage.local.get(storageKeys),
    Object.values(STORAGE_KEYS),
  );

  expect(stored).toMatchObject({
    [STORAGE_KEYS.EXTENSION_LANG_CODE]: "ja",
    [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "ja",
    [STORAGE_KEYS.POPUP_THEME]: "rose",
    [STORAGE_KEYS.SHOW_SELECTION_BUTTON]: true,
    [STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK]: false,
  });

  await page.close();
});
