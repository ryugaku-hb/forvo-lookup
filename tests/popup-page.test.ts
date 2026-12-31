// @vitest-environment happy-dom

/**
 * 弹窗页面：文案与下拉渲染、保存落盘、语言即时预览与版本号。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POPUP_THEMES, STORAGE_KEYS } from "@/core/constants";

/** 与 src/popup/popup.html 保持一致的最小结构，只保留页面逻辑用到的元素。 */
const POPUP_HTML = `
<main class="card">
  <h1 class="title" data-i18n="optionsTitle"></h1>
  <div class="field">
    <label class="label" for="extensionLangSelect" data-i18n="extensionLanguageLabel"></label>
    <select class="select" id="extensionLangSelect"></select>
  </div>
  <div class="field">
    <label class="label" for="forvoPageLangSelect" data-i18n="forvoPageLanguageLabel"></label>
    <select class="select" id="forvoPageLangSelect"></select>
  </div>
  <p class="section-label" id="themeLabel" data-i18n="themeLabel"></p>
  <div class="themes" id="themeSwatches" role="group" aria-labelledby="themeLabel"></div>
  <label class="toggle">
    <input class="toggle-input" type="checkbox" id="showSelectionButtonCheckbox" />
    <span class="toggle-text" data-i18n="showSelectionButtonLabel"></span>
  </label>
  <label class="toggle">
    <input class="toggle-input" type="checkbox" id="jumpOnDoubleClickCheckbox" />
    <span class="toggle-text" data-i18n="jumpOnDoubleClickLabel"></span>
  </label>
  <button class="button" id="saveSettingsButton" data-i18n="saveButton"></button>
  <footer class="popup-footer">
    <p class="status" id="statusMessage" role="status"></p>
    <p class="version" id="versionLabel"></p>
  </footer>
</main>
`;

type ChangeListener = (
  changes: Record<string, { newValue?: unknown; oldValue?: unknown }>,
  areaName: string,
) => void;

/**
 * 给 `chrome.storage` 打桩：local 读写 + onChanged 监听，并能手动触发外部变更。
 */
function stubChrome(
  store: Record<string, unknown> = {},
  { failSave = false }: { failSave?: boolean } = {},
) {
  const get = vi.fn(async (keys: readonly string[]) => {
    const result: Record<string, unknown> = {};
    for (const key of keys) if (key in store) result[key] = store[key];
    return result;
  });
  const set = vi.fn(async (data: Record<string, unknown>) => {
    if (failSave) throw new Error("quota exceeded");
    Object.assign(store, data);
  });

  const listeners: ChangeListener[] = [];
  const addListener = vi.fn((listener: ChangeListener) => {
    listeners.push(listener);
  });
  const removeListener = vi.fn((listener: ChangeListener) => {
    const index = listeners.indexOf(listener);
    if (index >= 0) listeners.splice(index, 1);
  });

  vi.stubGlobal("chrome", {
    runtime: { getManifest: () => ({ version: "1.2.3" }) },
    storage: {
      local: { get, set },
      onChanged: { addListener, removeListener },
    },
  });

  return {
    get,
    set,
    store,
    emitChange(next: Record<string, unknown>) {
      const changes = Object.fromEntries(
        Object.entries(next).map(([key, value]) => [key, { newValue: value }]),
      );
      for (const listener of listeners) listener(changes, "local");
    },
  };
}

/** 每次用例都重建 DOM 并重新加载模块，避免 dom.ts 模块级取元素拿到上一轮的节点。 */
async function loadPopupPage() {
  vi.resetModules();
  document.body.innerHTML = POPUP_HTML;
  document.documentElement.lang = "en";

  const { initPopupPage } = await import("@/popup/popup.page");
  await initPopupPage();
}

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`缺少 #${id}`);
  return node as T;
}

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("initPopupPage 初始化渲染", () => {
  it("按存储里的设置渲染文案与下拉框选中值", async () => {
    stubChrome({
      [STORAGE_KEYS.EXTENSION_LANG_CODE]: "ja",
      [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "ko",
    });

    await loadPopupPage();

    expect(document.documentElement.lang).toBe("ja");
    expect(el("statusMessage").textContent).toBe("");
    expect(el<HTMLSelectElement>("extensionLangSelect").value).toBe("ja");
    expect(el<HTMLSelectElement>("forvoPageLangSelect").value).toBe("ko");
  });

  it("页脚显示扩展版本号，取值来自 manifest", async () => {
    stubChrome({});

    await loadPopupPage();

    expect(el("versionLabel").textContent).toBe("v1.2.3");
  });

  it("把文案写进 data-i18n 元素，并按分组渲染 Forvo 语言下拉框", async () => {
    stubChrome({
      [STORAGE_KEYS.EXTENSION_LANG_CODE]: "zh",
      [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "en",
    });

    await loadPopupPage();

    const title = document.querySelector<HTMLElement>(
      "[data-i18n='optionsTitle']",
    );
    const saveButton = document.querySelector<HTMLElement>(
      "[data-i18n='saveButton']",
    );
    expect(title?.textContent).toBe("Forvo Lookup 插件设置");
    expect(saveButton?.textContent).toBe("保存设置");

    const groups = el<HTMLSelectElement>(
      "forvoPageLangSelect",
    ).querySelectorAll("optgroup");
    expect(groups).toHaveLength(2);
    expect(groups[0]?.label).toBe("常用语言");
    expect(groups[1]?.label).toBe("其他语言");
  });

  it("存储为空时回退到默认语言（简体中文）", async () => {
    stubChrome();

    await loadPopupPage();

    expect(document.documentElement.lang).toBe("zh");
    expect(el<HTMLSelectElement>("extensionLangSelect").value).toBe("zh");
    expect(el<HTMLSelectElement>("forvoPageLangSelect").value).toBe("zh");
    expect(el<HTMLInputElement>("showSelectionButtonCheckbox").checked).toBe(
      true,
    );
    expect(el<HTMLInputElement>("jumpOnDoubleClickCheckbox").checked).toBe(
      false,
    );
  });
});

describe("保存设置", () => {
  it("点击保存时按表单值写入存储，并在状态行显示成功提示", async () => {
    const chrome = stubChrome();
    await loadPopupPage();

    const extensionSelect = el<HTMLSelectElement>("extensionLangSelect");
    const forvoSelect = el<HTMLSelectElement>("forvoPageLangSelect");
    extensionSelect.value = "ko";
    forvoSelect.value = "fr";

    el<HTMLButtonElement>("saveSettingsButton").click();

    await vi.waitFor(() =>
      expect(el("statusMessage").textContent).toBe(
        "설정이 성공적으로 저장되었습니다",
      ),
    );
    expect(chrome.set).toHaveBeenCalledWith({
      [STORAGE_KEYS.EXTENSION_LANG_CODE]: "ko",
      [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "fr",
      [STORAGE_KEYS.SHOW_SELECTION_BUTTON]: true,
      [STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK]: false,
      [STORAGE_KEYS.POPUP_THEME]: "teal",
    });

    const status = el<HTMLParagraphElement>("statusMessage");
    expect(status.textContent).toBe("설정이 성공적으로 저장되었습니다");
    expect(status.classList.contains("is-success")).toBe(true);
    expect(status.classList.contains("is-error")).toBe(false);
    expect(status.classList.contains("is-entering")).toBe(true);
    expect(document.documentElement.lang).toBe("ko");
  });

  it("成功提示两秒多后自动退场，页脚版本号重新露出来", async () => {
    stubChrome();
    await loadPopupPage();

    el<HTMLButtonElement>("saveSettingsButton").click();
    await vi.waitFor(() =>
      expect(el("statusMessage").textContent).not.toBe(""),
    );

    await new Promise((resolve) => setTimeout(resolve, 2600));

    expect(el("statusMessage").textContent).toBe("");
  });

  it("开关状态会一并写入存储", async () => {
    const chrome = stubChrome();
    await loadPopupPage();

    // 默认是「显示按钮开、双击直跳关」，这里把两个都反过来
    el<HTMLInputElement>("showSelectionButtonCheckbox").checked = false;
    el<HTMLInputElement>("jumpOnDoubleClickCheckbox").checked = true;

    el<HTMLButtonElement>("saveSettingsButton").click();

    await vi.waitFor(() => expect(chrome.set).toHaveBeenCalledOnce());
    expect(chrome.set).toHaveBeenCalledWith({
      [STORAGE_KEYS.EXTENSION_LANG_CODE]: "zh",
      [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "zh",
      [STORAGE_KEYS.SHOW_SELECTION_BUTTON]: false,
      [STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK]: true,
      [STORAGE_KEYS.POPUP_THEME]: "teal",
    });
  });

  it("写入失败时显示错误提示，不抛到控制流外", async () => {
    const chrome = stubChrome(
      {
        [STORAGE_KEYS.EXTENSION_LANG_CODE]: "zh",
        [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "en",
      },
      { failSave: true },
    );
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    await loadPopupPage();
    el<HTMLButtonElement>("saveSettingsButton").click();

    await vi.waitFor(() =>
      expect(el("statusMessage").textContent).toBe("保存失败，请重试"),
    );
    expect(chrome.set).toHaveBeenCalledOnce();
    const status = el<HTMLParagraphElement>("statusMessage");
    expect(status.classList.contains("is-error")).toBe(true);
    expect(status.classList.contains("is-success")).toBe(false);
    // 失败比成功多一个抖动标记
    expect(status.classList.contains("is-shaking")).toBe(true);

    consoleError.mockRestore();
  });

  it("下拉框出现非法值时回退到默认值再保存", async () => {
    const chrome = stubChrome();
    await loadPopupPage();

    // 模拟脏数据：往下拉框塞一个扩展并不支持的语言代码
    const extensionSelect = el<HTMLSelectElement>("extensionLangSelect");
    const dirty = document.createElement("option");
    dirty.value = "de";
    dirty.textContent = "Deutsch";
    extensionSelect.append(dirty);
    extensionSelect.value = "de";

    el<HTMLButtonElement>("saveSettingsButton").click();

    await vi.waitFor(() => expect(chrome.set).toHaveBeenCalledOnce());
    expect(chrome.set).toHaveBeenCalledWith({
      [STORAGE_KEYS.EXTENSION_LANG_CODE]: "zh",
      [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "zh",
      [STORAGE_KEYS.SHOW_SELECTION_BUTTON]: true,
      [STORAGE_KEYS.JUMP_ON_DOUBLE_CLICK]: false,
      [STORAGE_KEYS.POPUP_THEME]: "teal",
    });
  });
});

describe("主题色板", () => {
  it("按存储里的主题渲染颜色板与 data-theme", async () => {
    stubChrome({
      [STORAGE_KEYS.EXTENSION_LANG_CODE]: "zh",
      [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "zh",
      [STORAGE_KEYS.POPUP_THEME]: "dark",
    });

    await loadPopupPage();

    expect(document.documentElement.dataset.theme).toBe("dark");
    const swatches = document.querySelectorAll("#themeSwatches .swatch");
    // 数量跟着 POPUP_THEMES 走，增删配色不用回来改这条
    expect(swatches).toHaveLength(POPUP_THEMES.length);
    expect(
      Array.from(swatches, (swatch) => swatch.getAttribute("data-theme")),
    ).toEqual([...POPUP_THEMES]);
    expect(
      document
        .querySelector<HTMLButtonElement>('.swatch[data-theme="dark"]')
        ?.getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      document
        .querySelector<HTMLButtonElement>('.swatch[data-theme="teal"]')
        ?.getAttribute("aria-pressed"),
    ).toBe("false");
  });

  it("点色板即时换配色，并立刻把主题写进存储", async () => {
    const chrome = stubChrome();
    await loadPopupPage();

    document
      .querySelector<HTMLButtonElement>('.swatch[data-theme="amber"]')
      ?.click();

    expect(document.documentElement.dataset.theme).toBe("amber");

    // 页面里的悬浮按钮只能靠存储变化同步配色，所以主题不能等「保存」
    await vi.waitFor(() => expect(chrome.set).toHaveBeenCalledOnce());
    expect(chrome.set).toHaveBeenCalledWith({
      [STORAGE_KEYS.POPUP_THEME]: "amber",
    });
  });

  it("点色板只写主题，不会顺手把没保存的语言与开关写进去", async () => {
    const chrome = stubChrome();
    await loadPopupPage();

    el<HTMLSelectElement>("extensionLangSelect").value = "ko";
    el<HTMLInputElement>("jumpOnDoubleClickCheckbox").checked = true;

    document
      .querySelector<HTMLButtonElement>('.swatch[data-theme="rose"]')
      ?.click();

    await vi.waitFor(() => expect(chrome.set).toHaveBeenCalledOnce());
    expect(chrome.set).toHaveBeenCalledWith({
      [STORAGE_KEYS.POPUP_THEME]: "rose",
    });
    expect(chrome.store[STORAGE_KEYS.EXTENSION_LANG_CODE]).not.toBe("ko");
  });

  it("保存按钮仍然写入全部配置", async () => {
    const chrome = stubChrome();
    await loadPopupPage();

    document
      .querySelector<HTMLButtonElement>('.swatch[data-theme="amber"]')
      ?.click();
    el<HTMLButtonElement>("saveSettingsButton").click();

    await vi.waitFor(() => expect(chrome.set).toHaveBeenCalledTimes(2));
    expect(chrome.set).toHaveBeenLastCalledWith(
      expect.objectContaining({ [STORAGE_KEYS.POPUP_THEME]: "amber" }),
    );
  });

  it("色板提示文案跟随界面语言", async () => {
    stubChrome({
      [STORAGE_KEYS.EXTENSION_LANG_CODE]: "ja",
      [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "ja",
    });

    await loadPopupPage();

    expect(
      document
        .querySelector<HTMLButtonElement>('.swatch[data-theme="dark"]')
        ?.getAttribute("aria-label"),
    ).toBe("ダーク");
  });
});

describe("保存按钮反馈", () => {
  it("点击时给按钮打上按压波纹标记", async () => {
    stubChrome();
    await loadPopupPage();

    const button = el<HTMLButtonElement>("saveSettingsButton");
    button.click();

    // happy-dom 的量取结果都是 0，坐标应退回按钮中心
    expect(button.classList.contains("is-pressing")).toBe(true);
    expect(button.style.getPropertyValue("--press-x")).toBe("50%");
    expect(button.style.getPropertyValue("--press-y")).toBe("50%");
  });

  it("保存成功后给按钮打上完成扫光标记，文案保持不变", async () => {
    stubChrome();
    await loadPopupPage();

    const button = el<HTMLButtonElement>("saveSettingsButton");
    button.click();

    await vi.waitFor(() =>
      expect(button.classList.contains("is-done")).toBe(true),
    );
    expect(button.textContent).toBe("保存设置");
  });
});

describe("交互联动", () => {
  it("切换界面语言只即时预览文案，不写入存储", async () => {
    const chrome = stubChrome({
      [STORAGE_KEYS.EXTENSION_LANG_CODE]: "zh",
      [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "en",
    });
    await loadPopupPage();

    const extensionSelect = el<HTMLSelectElement>("extensionLangSelect");
    extensionSelect.value = "ja";
    extensionSelect.dispatchEvent(new Event("change"));

    expect(document.documentElement.lang).toBe("ja");
    expect(
      document.querySelector<HTMLElement>("[data-i18n='optionsTitle']")
        ?.textContent,
    ).toBe("Forvo Lookup 拡張機能の設定");
    expect(chrome.set).not.toHaveBeenCalled();
  });

  it("外部修改语言设置时重新读取存储并刷新界面", async () => {
    const chrome = stubChrome({
      [STORAGE_KEYS.EXTENSION_LANG_CODE]: "zh",
      [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "en",
    });
    await loadPopupPage();

    chrome.store[STORAGE_KEYS.EXTENSION_LANG_CODE] = "vi";
    chrome.emitChange({ [STORAGE_KEYS.EXTENSION_LANG_CODE]: "vi" });

    await vi.waitFor(() =>
      expect(el<HTMLSelectElement>("extensionLangSelect").value).toBe("vi"),
    );
    expect(document.documentElement.lang).toBe("vi");
  });

  it("外部写入非法的语言代码时忽略，不改动当前界面", async () => {
    const chrome = stubChrome({
      [STORAGE_KEYS.EXTENSION_LANG_CODE]: "zh",
      [STORAGE_KEYS.FORVO_PAGE_LANG_CODE]: "en",
    });
    await loadPopupPage();

    chrome.emitChange({ [STORAGE_KEYS.EXTENSION_LANG_CODE]: "de" });

    expect(document.documentElement.lang).toBe("zh");
    expect(el<HTMLSelectElement>("extensionLangSelect").value).toBe("zh");
  });
});
