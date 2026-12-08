# Forvo Lookup

[![CI](https://github.com/ryugaku-hb/forvo-lookup/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ryugaku-hb/forvo-lookup/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Manifest](https://img.shields.io/badge/manifest-v3-blue.svg)](src/public/manifest.json)

选中网页上的任意文本，右键即可跳到 [Forvo](https://forvo.com) 查看真人发音；也可以在选区旁冒出的 Forvo 按钮上点一下，或打开「双击直跳」后双击单词直接跳转。支持搜索页与单词详情页两种跳转方式，界面语言六种，Forvo 页面语言覆盖官网全部 43 种语言子域名；点扩展图标打开弹窗即可改设置（含十四套配色），保存后立即生效。

![弹窗设置页](docs/popup.png)

> 弹窗本身就是设置页：选择插件界面语言与 Forvo 打开页面的语言，挑一套弹窗配色，再决定选中文本后显示按钮还是双击直跳，保存即生效。

## 1. 功能

- **右键菜单查询**：选中单词或词组后，右键菜单直接打开 Forvo，省掉复制粘贴与切标签页。
- **选中悬浮按钮**：松开鼠标后在选区旁冒出一个小按钮，点一下即跳转；输入框、文本域里的选中不打扰。按钮会优先落在不压字的位置（下方有正文就翻到上方或段落留白处），选区首尾的逗号、引号、句号也会自动剥掉再查询。
- **双击直跳（可选）**：在设置里打开后，双击页面上的任意单词直接打开 Forvo；默认关闭，避免误触。
- **两种跳转方式**：`搜索页`（带查询参数，适合查短语）与 `单词详情页`（直达发音页，适合单个词）。
- **界面语言六种**：`zh`、`en`、`ja`、`ko`、`th`、`vi`，切换后右键菜单文案实时更新，无需重新加载扩展。
- **Forvo 页面语言可配置**：43 种语言子域名（`en` / `ja` / `zh` / `ko` / `fr` / `de` … ），下拉框按「常用语言 / 其他语言」分组。
- **十四套弹窗配色**：浅色十二套（深青、天蓝、藏青、靛蓝、紫罗兰、洋红、樱粉、玫瑰、暖琥珀、青柠、森林、石墨）加深色两套（深色用青绿主色，午夜用冷蓝），点色板即换色并落盘，网页里那个 Forvo 悬浮按钮会立刻跟着换成同一套主色，深色主题下改用亮色主色配深字。
- **纯本地、无网络请求**：设置存在 `chrome.storage.local`，扩展自身不联网、不上报任何数据。

## 2. 安装

需要 Node.js 20.19+ 与 npm。

```bash
git clone https://github.com/ryugaku-hb/forvo-lookup.git
cd forvo-lookup
npm install
npm run build
```

然后在 Chrome / Edge 中加载：

1. 打开 `chrome://extensions/`（Edge 为 `edge://extensions/`）
2. 打开右上角 <kbd>开发者模式</kbd>
3. 点击 <kbd>加载已解压的扩展程序</kbd>
4. 选择仓库根目录下的 `dist` 文件夹

加载完成后建议把扩展图标固定到工具栏，弹窗入口就在那里。

## 3. 使用

1. 在任意网页选中一个单词或词组。
2. 三种方式任选其一：
   - 右键点击选中内容，菜单里会出现 Forvo 的两个选项；
   - 松开鼠标后点选区下方冒出的 **Forvo** 按钮（搜索页）；
   - 在设置里打开「双击单词时直接打开 Forvo」后，双击单词即可。
3. 扩展会在新标签页打开对应页面。
4. 想换语言、换弹窗配色或关掉悬浮按钮，点扩展图标打开弹窗；配色点了就生效，语言与开关改完点「保存设置」，右键菜单文案、悬浮按钮与之后的跳转都会立刻按新设置生效，不需要刷新页面。

![选中单词后出现的 Forvo 按钮](docs/selection-button.png)

## 4. 语言支持

| 项目                     | 范围                                                      | 说明                                                         |
| ------------------------ | --------------------------------------------------------- | ------------------------------------------------------------ |
| 插件界面语言             | 汉语、English、日本語、한국어、ไทย、Tiếng Việt（共 6 种） | 影响弹窗文案与右键菜单标题                                   |
| Forvo 页面语言           | Forvo 官网全部 43 种语言子域名                            | 影响打开 `forvo.com/xx/...` 时的语言段，与界面语言互不影响   |
| 扩展元数据（名称与描述） | 同上六种语言                                              | 由 `_locales` 按浏览器语言自动切换，影响扩展管理页与商店列表 |

两个设置项互相独立：把界面语言改成日语不会改变 Forvo 站点语言，反之亦然。扩展管理页里显示的扩展名称与描述由浏览器 UI 语言决定，与弹窗里的「界面语言」设置无关。

首次安装时两项都默认 `zh`（简体中文）；只要保存过一次，改动就会写入 `chrome.storage.local`，之后的启动都按存储值渲染。

## 5. 权限与隐私

`src/public/manifest.json` 只申请两个 API 权限，另外用一个内容脚本在所有网页里工作：

| 项                                               | 用途                                                                                 |
| ------------------------------------------------ | ------------------------------------------------------------------------------------ |
| `contextMenus`                                   | 创建右键菜单项；选中文本由 `info.selectionText` 提供                                 |
| `storage`                                        | 用 `chrome.storage.local` 持久化界面语言、Forvo 页面语言、两个选中行为开关与弹窗配色 |
| `content_scripts`（`http://*/*`、`https://*/*`） | 读取当前选区、在选区旁显示悬浮按钮、响应双击；点击后把查询词交给后台打开新标签页     |

扩展**不申请** `host_permissions` 与 `tabs`：内容脚本的匹配范围只是让它能在网页里运行，并不赋予后台读取标签页列表、浏览记录或注入任意脚本的能力。内容脚本只读取 `window.getSelection()` 得到的选中文本和鼠标事件，不遍历页面内容，也不把任何数据发往外部——查询词只在本扩展的后台与 Forvo 页面之间传递，没有埋点与第三方统计。

内容脚本在 Forvo 自己的站点上不启动：主机名以 `forvo.com` 结尾（含 `ja.forvo.com` 这类语言子域）时直接返回，不在那里再弹一个「Forvo」按钮。右键菜单侧判断页面地址需要 `host_permissions`，本扩展没有申请，所以 Forvo 页面上仍能看到那两项菜单。

内容脚本同时匹配 `file:///*`，方便在本地 HTML 文件里查词；Chrome 默认不允许扩展访问文件网址，需要在 `chrome://extensions` 的扩展详情页手动打开「允许访问文件网址」才会生效，普通网页不受影响。

> 因为要在所有网站运行，Chrome 安装时会提示「读取和更改您在所有网站上的数据」。这是内容脚本方案的固有代价；如果只需要右键菜单，把 `manifest.json` 里的 `content_scripts` 与 `src/content/` 一并删掉即可回到零网页权限状态。

## 6. 开发

### 6.1. 环境要求

- Node.js 20.19+（Vite 7 的下限），仓库内 `.nvmrc` 指定 22
- npm

### 6.2. 常用命令

`package.json` 是标准 JSON，语法上不允许写注释（写了 `npm install` 会直接解析失败），所以每个脚本的含义集中记在这里，改脚本时请同步更新本表。

| 命令                   | 实际执行                                        | 作用                                                                                                    |
| ---------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `npm run dev`          | `vite`                                          | Vite 开发服务器，改代码即时热更新                                                                       |
| `npm run build`        | `vite build` + `node scripts/build-content.mjs` | 打包到 `dist/`（页面与后台走 Vite，内容脚本再单独打成 IIFE），并复制 `src/public/` 下的 manifest 与图标 |
| `npm run typecheck`    | `tsc --noEmit`                                  | 只做类型检查（含 `tests/` 与配置文件）                                                                  |
| `npm run lint`         | `eslint .`                                      | ESLint 检查（忽略 `dist`、`release` 与 `node_modules`）                                                 |
| `npm test`             | `vitest run`                                    | 跑一次全部单元测试                                                                                      |
| `npm run test:watch`   | `vitest`                                        | 监听模式，改代码自动重跑                                                                                |
| `npm run format`       | `prettier --write .`                            | 格式化全仓                                                                                              |
| `npm run format:check` | `prettier --check .`                            | 只检查格式，不改文件（CI 里用这个）                                                                     |
| `npm run check:dist`   | `node scripts/check-dist.mjs`                   | 校验 `dist` 可发布：版本号一致、必需文件齐全、无垃圾文件                                                |
| `npm run zip`          | `node scripts/zip.mjs`                          | 校验后打包成 `release/forvo-lookup-<版本>.zip`（商店可直传）                                            |

> **注意**：`npm run dev` 打开的是普通网页环境，没有 `chrome.*` API，右键菜单、内容脚本与设置读写都不可用，只适合调界面样式。验证真实功能请按「安装」一节加载 `dist`。

`dev` / `build` 都以 `node --disable-warning=DEP0205 node_modules/vite/bin/vite.js` 启动，用来屏蔽 Vite 7 在 Node 22 下的 `module.register()` 弃用警告；升级 Vite 后可以去掉这层包装，把脚本改回 `vite` / `vite build`。

### 6.3. 测试

`tests/` 用 Vitest 跑纯逻辑、可打桩的 chrome API，以及用 `happy-dom` 渲染的弹窗交互（每个 DOM 用例文件顶部用 `// @vitest-environment happy-dom` 单独切换环境），当前共 12 个文件、130 个用例：

| 测试文件                         | 环境      | 覆盖内容                                                                                                                                     |
| -------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `forvo-url.test.ts`              | node      | Forvo URL 拼接：主域名/子域名、路径、URL 编码、非法参数抛错；`isForvoHost` 识别主域与语言子域                                                |
| `context-menu-lifecycle.test.ts` | node      | 监听同步注册与注销、按语言重建菜单、点击后开标签页（含窗口与异常）                                                                           |
| `background-messages.test.ts`    | node      | 消息守卫、异步回执 `{ ok }`、开标签页失败时记日志并回 `ok:false`                                                                             |
| `content-open-forvo.test.ts`     | node      | 后台成功时不重复开页；应答失败、消息抛错、不回包时自行兜底开页                                                                               |
| `options-storage.test.ts`        | node      | 设置读取默认值与回退、五个键的读写、脏数据守卫、只写主题的入口、写入失败抛错                                                                 |
| `settings-merge.test.ts`         | node      | 单个存储键变化合并成新设置：字段互不影响、脏值与删除键回退默认、未知键原样返回                                                               |
| `selection.test.ts`              | happy-dom | 选区文本归一化与截断、可编辑区域判断、悬浮按钮定位与夹取                                                                                     |
| `selection-toolbar.test.ts`      | happy-dom | 选区变化兜底弹按钮、点击回传查询词并收起、避让正文与压字判定、同词沿用落位、双击直跳后按钮不复活、按钮不把自己算作页面文字、开关关闭时不出现 |
| `popup-page.test.ts`             | happy-dom | 初始化渲染、页脚版本号、保存成功/失败提示、成功提示自动退场、非法值回退、切语言预览、外部变更刷新                                            |
| `i18n.test.ts`                   | node      | 两处文案的六语言文件齐全、键集合一致、值非空、查询服务可用                                                                                   |
| `constants.test.ts`              | node      | 菜单动作与 ID 双向映射、语言代码守卫、存储键守卫                                                                                             |
| `localization.test.ts`           | node      | `__MSG__` 占位与 `default_locale`、六种 `_locales` 键集合与文案非空                                                                          |

弹窗仍然靠加载扩展后手动验证外观；自动测试覆盖的是 DOM 结构与交互结果，不替代真实浏览器里的视觉检查。

### 6.4. 持续集成

> 顶部徽章是 GitHub 的动态图片，由远端渲染，本地打开 README 时不一定能加载。它依赖三个条件：代码已推到远端、`.github/workflows/ci.yml` 在默认分支上存在、仓库对外可见（私有仓库的徽章不向匿名访问者显示）。首次 push 后跑完一轮 CI，徽章才会从「no status」变成具体状态。

`.github/workflows/ci.yml` 在每次 push 与每个 PR 上依次执行 `npm ci` → `npm run typecheck` → `npm run lint` → `npm test` → `npm run format:check` → `npm run build` → `npm run check:dist`，任一步失败即为红灯。构建完成后 `dist` 会作为 artifact 上传（保留 7 天），可以直接从 Actions 页面下载试装。

`check:dist` 做三件事：`dist/manifest.json` 的 `version` 必须等于 `package.json`；`manifest.json`、`popup/popup.html`、`background/index.js`、四个尺寸图标必须齐全；`dist` 里不允许出现 `.DS_Store`、`*.map`、`preview.html`、`.ts` 这类文件。版本注入插件失效时 CI 会在这里报错，而不是发出一个坏包。

### 6.5. 发布流程

推 `v*` 标签即自动发版，流水线在 `.github/workflows/release.yml`：

1. 改版本号并提交（见下）；
2. 打标签并推送（标签名必须与 `package.json` 的版本号一致，工作流会校验）：
   ```bash
   git tag -a v1.1.7 -m "Forvo Lookup 1.1.7"
   git push origin dev --follow-tags
   ```
3. 工作流会跑完整检查 → 校验标签与 `package.json` 版本是否一致 → 构建 → `npm run zip` → 用 `gh release create` 建 Release 并附上 `forvo-lookup-<版本>.zip`，更新说明由 `--generate-notes` 按 commit 自动生成；
4. 需要上架商店时，从 Release 下载该 zip 直接上传 Chrome Web Store 开发者后台。

本地想先验证包内容，跑 `npm run build && npm run zip` 即可，产物落在 `release/`（已在 `.gitignore` 中）。

### 6.6. 版本号来源

版本号唯一来源是 `package.json` 的 `version`。`src/public/manifest.json` 里的 `version` 固定写占位值 `0.0.0`，构建时由 `vite.config.ts` 的 `injectManifestVersion()` 覆盖成 `package.json` 的版本，因此改版本只需：

```bash
npm version patch --no-git-tag-version
npm run build   # dist/manifest.json 会自动带上新版本
```

每次发版的变更记录写进 `CHANGELOG.md`，与 tag 对应。

## 7. 目录结构

```text
src/
├── background/               # Service Worker 与后台消息
│   ├── context-menu/
│   │   ├── lifecycle.ts      # 初始化 / 重建菜单 / 监听界面语言变化
│   │   ├── create.ts         # 调用 chrome.contextMenus.create
│   │   └── handler.ts        # 点击菜单后新开标签页
│   ├── open-forvo.ts         # 读设置、拼链接、开标签页的统一入口
│   ├── messages.ts           # 处理内容脚本发来的「打开 Forvo」消息
│   └── index.ts              # 后台入口（顶层同步注册所有监听）
├── content/                  # 内容脚本（页面内运行，单独打成 IIFE）
│   ├── index.ts              # 入口：读设置、挂按钮、监听设置变化
│   ├── open-forvo.ts         # 请后台开页，后台没响应就自己开（含单元测试）
│   ├── selection.ts          # 可编辑判断、按钮定位（纯函数）
│   └── selection-toolbar.ts  # Shadow DOM 悬浮按钮与显示/隐藏时机
├── core/                     # 全项目共用的底座
│   ├── forvo-url.ts          # Forvo 链接拼接（含单元测试，后台与内容脚本共用）
│   ├── selection-text.ts     # 选区文本归一化：折叠空白、剥首尾标点、截断（两条入口共用）
│   ├── constants/            # 语言、动作、存储键、消息协议
│   │   ├── actions.ts        # 菜单动作与 ID 互转
│   │   ├── languages.ts      # Forvo / 插件语言清单与语言名
│   │   ├── messages.ts       # 内容脚本 ↔ 后台的消息类型与守卫
│   │   ├── selection.ts      # 选中行为的默认值与文本上限
│   │   ├── themes.ts         # 弹窗配色清单、类型、守卫与悬浮按钮取色
│   │   └── storage.ts        # storage 键与守卫
│   ├── i18n/
│   │   ├── dictionaries.ts   # 12 份 JSON 文案的索引与取值函数
│   │   ├── languages.ts      # 下拉框语言项与分组
│   │   └── locales/          # options / context-menu × 六语言 JSON
│   └── settings/             # 设置读写与类型定义（不含设置页 UI）
├── shared/                   # 页面与后台共用的小工具
│   ├── storage-watch.ts      # 监听单个 storage 键变化
│   └── dom-i18n.ts           # 把文案写进 [data-i18n] 元素
├── popup/                    # 弹窗即设置页
│   ├── popup.html            # 结构（含 [data-i18n] 占位）
│   ├── popup.css             # 原生 CSS：语义类 + 十四套 [data-theme] 变量
│   ├── popup.ts              # 入口：装配依赖、启动页面
│   ├── popup.page.ts         # 页面逻辑：读设置、渲染、保存、状态提示
│   ├── dom.ts                # 元素引用与状态行
│   └── selects.ts            # 语言下拉框的选项填充
└── public/                   # 原样复制进 dist 的静态资源
    ├── manifest.json         # Chrome 扩展清单（version 为占位 0.0.0，构建时覆盖）
    ├── _locales/             # 六种语言的扩展名称与描述（zh_CN / en / ja / ko / th / vi）
    └── icons/                # 16 / 32 / 48 / 128 px 图标

tests/                        # Vitest 单元测试（12 个文件，纯逻辑 + happy-dom 弹窗交互）
scripts/                      # 发布相关脚本（不参与扩展运行时）
├── build-content.mjs         # 把内容脚本单独打成 IIFE（MV3 不支持模块化内容脚本）
├── check-dist.mjs            # 产物校验：版本一致 / 必需文件 / 垃圾文件
└── zip.mjs                   # 校验后打成 release/forvo-lookup-<版本>.zip
docs/
├── popup.png                 # 设置页截图（README 与商店页共用）
└── selection-button.png      # 选中文本后悬浮按钮的截图
.github/workflows/ci.yml      # 持续集成 + 产物校验 + artifact
.github/workflows/release.yml # 推 v* 标签自动构建并发布 GitHub Release
package.json                  # 版本号唯一来源 + npm 脚本（脚本含义见 6.2）
.nvmrc                        # 开发用 Node 版本（22）
tsconfig.json                 # 类型检查配置（路径别名、strict、JSONC 注释）
vite.config.ts                # 两入口构建（popup + background）+ 版本注入 + @ 别名
vitest.config.ts              # 测试配置（默认 node 环境 + @ 别名）
eslint.config.mjs             # ESLint 扁平配置（推荐规则，格式交给 Prettier）
CHANGELOG.md                  # 版本变更记录
```

## 8. 开发提示

- **新增/修改文案**：只改 `src/core/i18n/locales/<scope>/<lang>.json`。`dictionaries.ts` 把六种语言聚合成类型安全的索引，键集合不一致会被 `i18n.test.ts` 拦住；某语言漏翻或写成空串时，运行时会自动回退英文，不会出现空白控件。
- **改扩展名称/描述**：改 `src/public/_locales/<lang>/messages.json`，manifest 里用 `__MSG_extensionName__` 占位；`default_locale` 是 `zh_CN`，六份文件的键集合必须一致，`localization.test.ts` 会校验。
- **改 Forvo 链接规则**：`src/core/forvo-url.ts`，配套测试放在 `tests/forvo-url.test.ts`。
- **改设置持久化**：`src/core/settings/storage.ts`，读写键统一来自 `core/constants/storage.ts`，不要在页面里硬编码字符串。新增开关要同步四处：`ExtensionOptions`、`loadOptions/saveOptions`、设置页的 `popup.html` / `dom.ts` / `popup.page.ts`、六份 `locales/options/*.json`。新增配色除了改 `themes.ts` 与 `popup.css` 的 `[data-theme]` 变量块，还要在 `POPUP_THEME_ACCENTS` 里补悬浮按钮的取色（`tests/constants.test.ts` 会比对 CSS 与常量，漏改会报错），并在 `popup.page.ts` 的 `THEME_LABEL_KEYS` 与六份文案里补名称，漏一处 i18n 测试会报错。
- **改内容脚本**：逻辑放 `src/content/`，纯计算尽量挪进 `selection.ts` 以便单测；样式与 DOM 全部关在 Shadow DOM 里，别直接往页面插节点。改完必须 `npm run build`（主构建不会处理它）。
- **改打开方式**：内容脚本一律走 `src/content/open-forvo.ts` 的 `createOpenForvo()`（先请后台开页，后台没响应再自己兜底），后台侧只改 `src/background/open-forvo.ts`。两处同时开就会出现「点一次蹦出两个标签页」，`tests/content-open-forvo.test.ts` 专门守着这条。
- **改页面**：`src/popup/popup.html` 写结构与 `data-i18n` 占位，`popup.page.ts` 负责流程，文案写入用 `shared/dom-i18n.ts`、storage 监听用 `shared/storage-watch.ts`，不要各写一份。
- **改菜单**：`lifecycle.ts` 负责何时重建、`create.ts` 负责建项、`handler.ts` 负责点击行为，三者不要互相调用对方的内部实现。
- **样式**：原生 CSS + CSS 变量，没有 Tailwind 或任何 CSS 框架；主色定义在 `popup.css` 的 `:root`，换色只改变量。
- **清单**：`src/public/manifest.json` 定义入口、权限与页面配置；新增页面要同步改 `vite.config.ts` 的 `input` 与 `entryFileNames`。

## 9. 常见问题

**选中文本后没有出现 Forvo 按钮**

1. `chrome://extensions` 里确认版本号与本 README 对应，且卡片上没有「错误」按钮；
2. 改过代码并重新构建后，需要点「重新加载」，并**刷新目标网页**——已打开的页面里跑的仍是旧内容脚本；
3. 打开弹窗看「选中文本时显示按钮」是否被关掉了；
4. 输入框、文本域与 `contenteditable` 区域按设计不弹按钮，换个普通段落再试。

**点了按钮没有打开新标签页**

1.1.3 起内容脚本会先请后台开页，后台没响应（Service Worker 未唤醒、注册失败、`tabs.create` 抛错）时自己 `window.open` 兜底，正常不会再出现「点了没反应」。若仍然不跳转，打开该扩展的「服务工作进程」控制台，看有没有 `[message] 打开 Forvo 失败` 或 `[content] 后台没有响应` 的日志；多数情况是扩展刚被重新加载、后台还没注册好，再点一次或重新加载扩展即可。

新标签页出现在最后而不是当前标签页右边，说明走的是兜底路径（后台消息没成功），功能不受影响。

**右键菜单里没有 Forvo 选项**

菜单在扩展启动后异步创建，刚装好或刚重载时等一两秒；仍然没有就点扩展卡片上的「错误」看具体报错。

**双击没有直接跳转**

「双击单词时直接打开 Forvo」默认关闭，需要先在弹窗里打开；它和悬浮按钮共用同一套打开逻辑。

**本地 `file://` 页面不弹按钮**

默认不允许扩展访问文件网址，需要在扩展详情页打开「允许访问文件网址」。

## 10. 贡献

欢迎提交 Issue 与 Pull Request。提 PR 前请本地跑通 `npm run typecheck && npm run lint && npm test && npm run format:check`，CI 会做同样的检查。

## 11. 许可证

[MIT License](LICENSE)
