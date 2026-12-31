# 开发与协作说明

面向在本仓库工作的 AI 编码代理与维护者。用户文档在 [README.md](./README.md)；两者冲突时以实现与测试为准，并回头把 README 改对。本文件只回答三件事：**怎么跑、改哪里、什么不能动**。

## 快速开始

```bash
npm install

# 提交前的四项检查（CI 同款）
npm run typecheck && npm run lint && npm test && npm run format:check

# 构建产物，用于真实加载
npm run build
```

- 验证真实功能：打开 `chrome://extensions` → 开发者模式 → 加载已解压的扩展 → 选 `dist/`。改完代码要「重新加载」扩展并刷新目标网页，页面里跑的才是新内容脚本。
- `npm run dev` 只是样式预览，**没有 `chrome.*` API**，右键菜单、内容脚本、设置读写一律不可用。

## 项目概览

Chrome / Edge 扩展（Manifest V3）：选中网页文本后到 [Forvo](https://forvo.com) 查真人发音。三条入口——右键菜单、选区旁的悬浮按钮、双击直跳。

| 运行上下文          | 目录              | 职责                                  | 注意                                               |
| ------------------- | ----------------- | ------------------------------------- | -------------------------------------------------- |
| 后台 Service Worker | `src/background/` | 右键菜单、转发消息、开标签页          | 监听必须在顶层同步注册，`await` 之后再注册会丢事件 |
| 内容脚本            | `src/content/`    | 读选区、Shadow DOM 悬浮按钮、兜底开页 | 单独打成 IIFE，不进 Vite 主构建                    |
| 弹窗（即设置页）    | `src/popup/`      | 语言、开关、十四套配色                | 配色变量来自构建期生成的虚拟 CSS                   |

技术栈：TypeScript（strict）+ Vite 7 + Vitest + happy-dom + Playwright。无 UI 框架，样式是原生 CSS + CSS 变量。运行期不向第三方发请求、不做统计；设置只存 `chrome.storage.local`。

## 环境与命令

Node.js 20.19+（Vite 7 下限），`.nvmrc` 指定 22；包管理器用 npm。`package.json` 不能写注释，脚本含义都记在这里：

| 命令                   | 实际执行                                        | 作用                                                                           |
| ---------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------ |
| `npm run dev`          | `vite`                                          | 开发服务器，改代码热更新（无 `chrome.*`）                                      |
| `npm run build`        | `vite build` + `node scripts/build-content.mjs` | 打包到 `dist/`：页面与后台走 Vite，内容脚本单独打成 IIFE，并复制 `src/public/` |
| `npm run test:e2e`     | `playwright test`                               | 冒烟测试：把 `dist/` 装进 Chromium 跑核心链路                                  |
| `npm run typecheck`    | `tsc --noEmit`                                  | 类型检查（含 `tests/`、`e2e/` 与配置文件）                                     |
| `npm run lint`         | `eslint .`                                      | ESLint（忽略 `dist`、`release`、`node_modules`）                               |
| `npm test`             | `vitest run`                                    | 跑一次全部单元测试                                                             |
| `npm run test:watch`   | `vitest`                                        | 监听模式                                                                       |
| `npm run format`       | `prettier --write .`                            | 格式化全仓                                                                     |
| `npm run format:check` | `prettier --check .`                            | 只检查格式（CI 用这个）                                                        |
| `npm run check:dist`   | `node scripts/check-dist.mjs`                   | 校验 `dist`：版本一致、必需文件齐全、无垃圾文件、体积不超预算                  |
| `npm run zip`          | `node scripts/zip.mjs`                          | 校验后打包成 `release/forvo-lookup-<版本>.zip`                                 |

容易踩的点：

- 只改内容脚本也要重新 `npm run build`：主构建不处理它，`scripts/build-content.mjs` 负责这一步（MV3 不支持模块化内容脚本，必须打成 IIFE）。
- `dev` / `build` 都通过 `node --disable-warning=DEP0205 …` 启动 Vite，用来屏蔽 Vite 7 在 Node 22 下的 `module.register()` 弃用警告；升级 Vite 后可去掉这层包装。
- `check:dist` 带体积预算（`SIZE_BUDGETS`）：内容脚本 40 KB、后台 16 KB、弹窗 JS 24 KB、CSS 40 KB（原始字节）。超了通常意味着某个依赖被整包带进来，先查清楚再发版。

## 测试

单测（Vitest，默认 node 环境）：

```bash
npm test                                   # 全部
npx vitest run tests/forvo-url.test.ts     # 单个文件
npx vitest run -t "短语"                    # 按用例名过滤
```

- 需要 DOM 的用例文件第一行写 `// @vitest-environment happy-dom`；其余保持 node 环境。
- 纯逻辑（URL 拼接、选区归一化、定位计算、设置合并）优先抽成无副作用的函数再测，不要为了测试去启动整个内容脚本。
- 浏览器行为（真实加载 `dist/`、`chrome.*` 时序、扩展能否装上）放 `e2e/`，不要塞进 Vitest。

冒烟测试（Playwright）：

```bash
npm run build          # 必须先有 dist/
npm run test:e2e       # 首次还要 npx playwright install chromium
```

- 用例用 `launchPersistentContext` 装 `dist/`，本地起一个 http 页面供内容脚本注入；Forvo 请求全部被 `context.route` 拦截（沙箱访问会 403），只断言“打开的是哪个地址”。
- 失败产物在 `test-results/` 与 `playwright-report/`（均在 `.gitignore`）。CI 失败会上传报告。

## 代码风格

- TypeScript strict；跨目录引用统一用 `@/` 别名（见 `tsconfig.json` 与 `vite.config.ts`）。
- 格式交给 Prettier，质量交给 ESLint；提交前跑 `npm run format`，别手调缩进。
- 注释用中文，解释“为什么/约束”而不是复述代码；声明用 `/** */`，导出 API 带 `@param` / `@returns`（必要时 `@throws`、`@typeParam`、`@example`）；行内 `//` 只写非显然的实现原因。
- 用户可见文案一律走 `core/i18n`（弹窗/菜单）或 `_locales`（manifest），不要在 TS 或 HTML 里写死中文。
- 新增运行时依赖要克制：内容脚本会跟着变大，且有体积预算。
- 提交信息用 Conventional Commits + 中文摘要，例如 `fix(content): 宿主被移除后重建按钮`、`docs(comments): …`。

## 仓库结构

```text
src/
├── background/               # Service Worker
│   ├── context-menu/
│   │   ├── lifecycle.ts      # 初始化 / 重建菜单 / 监听界面语言变化
│   │   ├── create.ts         # chrome.contextMenus.create
│   │   └── handler.ts        # 点击菜单后开页，失败时打角标
│   ├── open-forvo.ts         # 读设置、拼链接、开标签页（含短语退回搜索）
│   ├── action-feedback.ts    # 图标角标：失败提示与清理
│   ├── messages.ts           # 处理内容脚本的「打开 Forvo」消息
│   └── index.ts              # 入口：顶层同步注册所有监听
├── content/                  # 内容脚本（单独 IIFE）
│   ├── index.ts              # 入口：读设置、挂按钮、监听设置变化
│   ├── options.ts            # 设置合并与读取兜底（纯函数）
│   ├── open-forvo.ts         # 请后台开页，后台没响应就自己开
│   ├── selection.ts          # 可编辑判断、按钮定位（纯函数）
│   └── selection-toolbar.ts  # Shadow DOM 悬浮按钮与显示/隐藏时机
├── core/                     # 三端共用底座
│   ├── forvo-url.ts          # Forvo 链接拼接与站点判定
│   ├── selection-text.ts     # 选区归一化：折叠空白、剥首尾标点、按码点截断
│   ├── constants/            # 语言、动作、存储键、消息协议、主题
│   │   └── themes.ts         # 主题唯一数据源 + buildThemeCss()
│   ├── i18n/                 # 12 份 JSON 文案的索引、取值与下拉框数据
│   │   └── locales/          # options / context-menu × 六语言
│   └── settings/             # 设置读写、合并与类型（不含 UI）
├── shared/                   # 页面与后台共用的小工具
│   ├── storage-watch.ts      # 监听单个 storage 键
│   └── dom-i18n.ts           # 把文案写进 [data-i18n] 元素
├── popup/                    # 弹窗即设置页
│   ├── popup.html            # 结构（含 data-i18n 占位）
│   ├── popup.css             # 布局与语义类，不含配色变量
│   ├── popup.ts              # 入口：引入生成的样式并启动
│   ├── popup.page.ts         # 页面逻辑：渲染、保存、状态提示
│   ├── dom.ts                # 元素引用
│   └── selects.ts            # 语言下拉框渲染
├── virtual-modules.d.ts      # virtual:popup-themes.css 的类型声明
└── public/                   # 原样复制进 dist
    ├── manifest.json         # version 为占位 0.0.0，构建时覆盖
    ├── _locales/             # 六种语言的扩展名称与描述
    └── icons/                # 16 / 32 / 48 / 128

tests/                        # Vitest：20 个文件 / 220 个用例（以 npm test 输出为准）
e2e/smoke.spec.ts             # Playwright 冒烟测试（加载 dist）
scripts/                      # 发布与构建脚本，不参与运行期
├── build-content.mjs         # 内容脚本打 IIFE
├── check-dist.mjs            # 产物校验 + 体积预算
├── release-notes.mjs         # 从 CHANGELOG 提取发版说明
└── zip.mjs                   # 校验后打包 release/
docs/                         # README 截图
.github/workflows/ci.yml      # 类型/格式/单测/构建/产物校验/冒烟
.github/workflows/release.yml # 推 v* 标签：校验 → 构建 → 冒烟 → 打包 → Release
```

其余配置：`vite.config.ts`（两入口 + 版本注入 + 主题 CSS 虚拟模块 + `@` 别名）、`vitest.config.ts`、`playwright.config.ts`、`eslint.config.mjs`、`tsconfig.json`（strict、路径别名）、`.nvmrc`。

## 关键不变量

### 开页

1. **开页只有两条路径**：内容脚本一律走 `src/content/open-forvo.ts` 的 `createOpenForvo()`（先请后台，后台没响应再自己 `window.open`），后台侧只走 `src/background/open-forvo.ts` 的 `openForvoPage()`。两处都主动开就会出现“点一次蹦两个标签页”，`tests/content-open-forvo.test.ts` 守着这条。
2. **短语不进详情页**：Forvo 的 `/word/hello%20world` 并不存在。`openForvoPage()` 在查询内部含空白时把 `WORD_PAGE` 退回 `SEARCH`；`buildForvoUrl()` 只负责拼地址，不做这个判断。菜单文案已标注「仅限单词」，不要改成暗示短语可用。
3. **右键失败必须有可见反馈**：这条路径没有 `window.open` 兜底，失败时调用 `action-feedback.ts` 打图标角标；成功开页时清除。不要改回只写 `console.error`。

### 数据与配置

1. **主题只有一个数据源**：所有色值在 `src/core/constants/themes.ts`（`BASE_THEME_TOKENS` + `POPUP_THEME_DEFINITIONS`），CSS 变量块、色点、深色箭头都由 `buildThemeCss()` 生成，经 `virtual:popup-themes.css` 注入。**不要**再往 `popup.css` 手写 `[data-theme]` 块；新增配色只加数据与六份 `theme<Id>` 文案，`tests/themes.test.ts` 会校验生成结果、对比度（WCAG AA）与文案齐全。
2. **版本号只有一个来源**：`package.json` 的 `version`。`src/public/manifest.json` 固定写 `0.0.0`，构建时由 `vite.config.ts` 注入；`check:dist` 会校验两者一致。
3. **storage 键是持久化契约**：已发布的键名不能改，只能加迁移。所有键集中在 `core/constants/storage.ts`，页面里不要硬编码字符串。
4. **文案有两份资源，别混用**：
   - 扩展界面文案：`src/core/i18n/locales/{options,context-menu}/<lang>.json`，由 `dictionaries.ts` 聚合并回退英文，`tests/i18n.test.ts` 校验键集合与占位符；
   - manifest 名称/描述：`src/public/_locales/<lang>/messages.json`，`tests/localization.test.ts` 校验六份一致、`default_locale` 为 `zh_CN`。
5. **新增设置开关要同步**：`ExtensionOptions`（`core/settings/types.ts`）、`storage.ts` 的读写与键清单、`merge.ts` 的字段校验、设置页的 `popup.html` / `dom.ts` / `popup.page.ts`、六份 `locales/options/*.json` 文案。

### 构建与安全

1. **内容脚本必须单独构建**：MV3 不支持模块化内容脚本，`scripts/build-content.mjs` 把它打成 IIFE。新增内容脚本依赖时确认它仍能独立打包。
2. **权限只减不增**：manifest 只有 `contextMenus` 与 `storage`。不要加 `host_permissions`、`tabs`、`scripting`；不要引入远程请求、外部字体或第三方统计。删掉 `content_scripts` 与 `src/content/` 应能回到零网页权限状态。
3. **测试环境约定**：默认 node 环境；DOM 用例首行写 `// @vitest-environment happy-dom`。浏览器行为放 `e2e/`。

## 修改指引

| 要改什么          | 去哪里                                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------------------ |
| 界面文案          | `core/i18n/locales/<scope>/<lang>.json`，漏翻会回退英文                                                            |
| 扩展名称/描述     | `src/public/_locales/<lang>/messages.json`（manifest 用 `__MSG__` 占位）                                           |
| Forvo 链接规则    | `core/forvo-url.ts` + `tests/forvo-url.test.ts`                                                                    |
| 设置持久化        | `core/settings/storage.ts`，键来自 `core/constants/storage.ts`                                                     |
| 悬浮按钮行为/样式 | `content/selection-toolbar.ts`（DOM 与样式全部关在 Shadow DOM 里，别往页面插节点）                                 |
| 按钮定位算法      | `content/selection.ts`（纯函数，便于单测）                                                                         |
| 打开方式          | 内容脚本 `content/open-forvo.ts`，后台 `background/open-forvo.ts`                                                  |
| 右键菜单          | `lifecycle.ts` 管何时重建、`create.ts` 管建项、`handler.ts` 管点击，三者别互相调用内部实现                         |
| 弹窗页面          | 结构在 `popup.html`，流程在 `popup.page.ts`，文案用 `shared/dom-i18n.ts`，storage 监听用 `shared/storage-watch.ts` |
| 新增配色          | `core/constants/themes.ts` 加定义 + 六份 `theme<Id>` 文案；CSS 由构建生成，不要手改 `popup.css`                    |
| 新增页面/入口     | 同步 `src/public/manifest.json` 与 `vite.config.ts` 的 `input` / `entryFileNames`                                  |

## 变更检查清单

1. 确认改动落在哪个上下文（后台 / 内容脚本 / 弹窗 / 公共），跨层改动先想清楚调用方向。
2. 跑验证门槛：`npm run typecheck && npm run lint && npm test && npm run format:check`；动构建或浏览器行为再补 `npm run build && npm run check:dist`、`npm run test:e2e`。
3. 涉及界面时手动加载 `dist/` 看一眼；涉及文案、配色、开关时确认六种语言都覆盖。
4. 用户可见行为变化 → 更新 `README.md`；架构、流程、测试或实现细节变化 → 更新本文件；版本变化 → 更新 `CHANGELOG.md`。
5. 提交信息按 Conventional Commits，一个提交只做一件事。

## 发布流程

1. 把 `CHANGELOG.md` 顶部的 `## [未发布]` 改名为 `## [x.y.z] - YYYY-MM-DD`；
2. 改版本号（唯一来源 `package.json`）：

   ```bash
   npm version patch --no-git-tag-version
   ```

3. 提交后打标签并推送（标签必须与 `package.json` 版本一致，工作流会校验）：

   ```bash
   git tag -a v1.1.8 -m "Forvo Lookup 1.1.8"
   git push origin main --follow-tags
   ```

4. `release.yml` 会依次执行：类型检查 / 代码检查 / 单测 / 格式检查 → 构建 → 冒烟测试 → 校验标签与版本 → 校验产物 → `npm run zip` → 创建 Release。说明文字优先取 `CHANGELOG.md` 对应版本段落（`scripts/release-notes.mjs`），缺段落时退回 `--generate-notes`；
5. 上架商店时从 Release 下载 zip 直接上传 Chrome Web Store 后台。

本地想先看包内容，跑 `npm run build && npm run zip`，产物在 `release/`（已在 `.gitignore`）。

## 已知限制与坑

- 扩展要在所有网站运行，Chrome 会提示「读取和更改您在所有网站上的数据」；这是内容脚本方案的固有代价。
- 内容脚本匹配 `file:///*`，但 Chrome 默认禁止访问文件网址，需要在扩展详情页手动打开「允许访问文件网址」。
- 内容脚本在 Forvo 自己的站点上直接返回（避免在 Forvo 里再弹 Forvo 按钮）；右键菜单侧判断页面 URL 需要 `host_permissions`，没有申请，所以 Forvo 页面上仍能看到两个菜单项。
- 构建后必须「重新加载」扩展并刷新目标网页，否则页面里跑的还是旧内容脚本。
- 冒烟测试不覆盖视觉与真实 Forvo 网络：请求被路由拦截，右键菜单的原生弹层也无法自动点击。

## 文档维护

- `README.md` 面向用户：功能、安装、使用、语言支持、权限与隐私、常见问题。新增用户可见能力时同步更新。
- 本文件面向开发者与 AI：命令、结构、约定、发布流程与已知坑。改动架构、流程、测试或实现细节时同步更新。
- 同一事实只在一处展开，另一处一句话概括并链接过来，避免两份文档漂移；两者冲突时以实现与测试为准。
