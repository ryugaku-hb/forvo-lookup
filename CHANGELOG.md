# 更新日志

本项目的所有重要变更都记录在这里，版本号与 `package.json` 的 `version` 一一对应。

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [未发布]

### 修复

- **按钮先上一后下地跳**：一次鼠标选区会连着触发 `mouseup`、`pointerup` 与 220ms 后的 `selectionchange`，三次都重新打分定位。只要中间页面有一点位移（字体加载、图片撑开），分数就会变，按钮便从上方翻到下方；现在同一个词只定一次位，后续同步沿用它，只有换了词才重新判断。
- 入场动画只在「从无到有」时播一次，重复同步不再重播，按钮不会每 200ms 淡入一次。
- 判定压字时跳过自己的按钮与影子树：按钮已经显示时它也在图层链里，宿主上的「Forvo」会被当成页面文字。

### 改进

- **选区去标点**：`normalizeSelection` 现在会剥掉首尾的英文与中英文标点（`,` `"` `。` `「」` 等），拖选时顺手框进去的标点不再让 Forvo 查不到词；词内的撇号与连字符（`don't`、`well-known`）保持不动，整段都是标点则视为没选中。
- **悬浮按钮避让文字**：新增「下方 → 上方 → 右侧 → 整段文字下面」四个候选落位，用真实字形矩形逐个判定是否压字，取压字最少的那个；正文段落里按钮会翻到上方的留白处，而不是横躺在下一行正文上。整段底部离选区超过 96px 时不再往远处找。
- 压字判定改为按图层链（`elementsFromPoint`）逐层下查，并会下钻进开放影子树：透明遮罩盖住正文、正文在 Shadow DOM 里这两种页面上，之前会把「有字」误判成「没字」而照旧压字。
- 采样点从按钮中线的 3 个扩到 3×3 共 9 个，按钮只压住半行字时也能测出来。

### 新增

- **悬浮按钮跟随配色**：选中文本后弹出的 Forvo 按钮不再固定深青，改为取用户选的那套弹窗配色（七套），深色主题下用亮青底配深字；投影也跟着主色走，七种配色不再共用一条灰影。
- 换配色后无需刷新页面、也不用重新选词，已经显示在页面上的按钮会走 0.18s 过渡换成新色。
- `POPUP_THEME_ACCENTS` 提供七套按钮取色，`tests/constants.test.ts` 与 `popup.css` 的变量块逐项比对，避免两边取色跑偏。
- 测试新增 6 例（默认色、换主题当场换色且不收起、深色对比度、七套取色完整性、与 `popup.css` 逐项比对、非法值回退），共 102 例。

## [1.1.5] - 2026-12-07

### 新增

- **保存按钮反馈**：按下时整体下沉 1px 并缩到 0.99；点击处铺开一层 0.35s 的白色波纹；保存成功后一道白光从按钮左侧扫到右侧（0.45s），不换底色也不换文案。

## [1.1.4] - 2026-12-07

### 新增

- **七套弹窗配色**：深青（默认）、靛蓝、紫罗兰、玫瑰、暖琥珀、石墨、深色。设置页新增一排色板，点一下即时预览，按「保存设置」才写入 `chrome.storage.local`；新增存储键 `popupTheme`，老用户没有这个键时按 `teal` 渲染，无需迁移。
- 配色全部走 CSS 变量（`:root[data-theme="…"]`），`--muted`、`--switch-off`、`--button-text`、`--shadow` 一并收进变量，深色主题只有一段覆盖块。
- 测试新增 5 例（主题读写回退、色板渲染与即时切换、保存后落盘、文案跟随界面语言），共 94 例。

- **弹窗动效**：点色板时，新主色从被点的色点出发，以 0.5s 的径向涟漪铺满整张卡片（`--ripple-x/--ripple-y` 由 JS 按点击位置量出），同时整页配色走 0.3s 过渡、卡片做一次 0.985 → 1 的落定；保存提示淡入 4px，失败时额外轻抖 ±2px；色点按下缩到 0.94、选中后回弹并向外扩一圈主色环。全部受 `prefers-reduced-motion: reduce` 控制。

### 变更

- `docs/popup.png` 重拍为新版设置页（含色板）。

## [1.1.3] - 2026-12-07

### 新增

- **选中悬浮按钮**：内容脚本监听选区，松开鼠标后在选区下方弹出 Forvo 按钮，点击即在新标签页打开搜索页；输入框、文本域与 `contenteditable` 区域内的选中不触发。
- **双击直跳**：设置页可打开「双击单词时直接打开 Forvo」，默认关闭。
- 设置项从 2 个扩展到 4 个：新增 `showSelectionButton`、`jumpOnDoubleClick`，老用户未保存过时按「按钮开、双击关」的默认值工作，无需迁移。
- `scripts/build-content.mjs`：内容脚本单独打成 IIFE（MV3 的 `content_scripts` 不支持 ES Module，主构建会拆出共享 chunk 导致加载失败）。
- 测试新增 `selection.test.ts`（选区归一化、可编辑判断、按钮定位）、`background-messages.test.ts`（内容脚本消息 → 开标签页）与 `content-open-forvo.test.ts`（后台应答 ok / 失败 / 抛错 / 不回包），共 89 例。

### 变更

- 后台打开 Forvo 的逻辑收敛到 `background/open-forvo.ts`，右键菜单与内容脚本共用同一条「读设置 → 拼链接 → 开标签页」路径，查询词统一裁掉首尾空白。
- Forvo 链接拼接从 `background/context-menu/url.ts` 挪到 `core/forvo-url.ts`，后台与内容脚本共用一份规则；对应测试改名 `tests/forvo-url.test.ts`。
- 内容脚本的打开策略抽到 `content/open-forvo.ts`，依赖注入，后台应答与兜底两条路径都能单测。
- `manifest.json` 新增 `content_scripts`，匹配 `http://*/*` 与 `https://*/*`；安装时会提示「读取和更改您在所有网站上的数据」，README 权限说明已同步改写。

### 修复

- 悬浮按钮改为三路触发：`window` 捕获的鼠标事件、`pointerup`、以及选区稳定后的 `selectionchange`。页面或其他扩展拦截 `mouseup`、或用键盘选区时，按钮依然会弹出。
- **点悬浮按钮后不跳转**：后台消息从「只处理不回包」改为回执 `{ ok }`，内容脚本据此判断结果；Service Worker 没被唤醒、注册失败或 `tabs.create` 报错时，内容脚本自己 `window.open` 兜底开页。后台已开成时不会重复开第二个标签页，双击直跳走同一套逻辑一并受益。
- 设置读取失败（扩展刚重载、`chrome.storage` 不可用）不再让内容脚本停摆，按默认值继续工作，避免「什么都不弹」。
- `docs/popup.png` 重拍为新版设置页，新增 `docs/selection-button.png` 展示悬浮按钮；`check:dist` 把 `content/index.js` 纳入必需产物。

## [1.1.2] - 2026-11-23

### 新增

- 弹窗改为设置页：点扩展图标即可修改插件界面语言与 Forvo 打开页面语言，保存后右键菜单文案立即生效，不再有单独的选项页与「打开设置」按钮。
- 接入 Vitest 单元测试与 GitHub Actions CI，push 与 PR 自动跑类型检查 / lint / 测试 / 格式检查 / 构建。
- `npm run zip` 打包脚本与 `release.yml`：推 `v*` 标签自动构建、校验版本并创建 GitHub Release。
- `src/public/_locales/`：扩展名称、描述与工具栏提示按浏览器语言本地化（`zh_CN`、`en`、`ja`、`ko`、`th`、`vi`）。
- 弹窗截图（`docs/popup.png`），README 与商店页共用。

### 变更

- **弹窗样式移除 Tailwind，改用原生 CSS**：语义类 `.card` / `.field` / `.select` / `.button` / `.status`，主色改为 teal-700（`#0f766e`），CSS 产物从 9.32 kB 降到约 2.15 kB。
- 目录结构调整为 `core/constants`、`core/i18n`、`core/settings`、`shared/` 分层，`optionsStorage` 更名为 `settingsStorage`。
- 合并重复模块：i18n 三套 service 收敛为 `dictionaries.ts`，右键菜单单例类改为 `lifecycle.ts`，两份 `localize` 合并为 `shared/dom-i18n.ts`。
- 版本号唯一来源收敛到 `package.json`，构建时注入 manifest；Node 版本锁定 22（`.nvmrc`），并消除 Vite 加载配置时的 `DEP0205` 弃用告警。
- 下拉框箭头内收、保存按钮配色与弹窗宽度调整；状态提示改为固定高度内联显示，不再撑开布局。
- 默认界面语言改为简体中文（此前为英文），弹窗 HTML 的初始 `lang` 标记同步为 `zh`。

### 修复

- 弹窗高度不再固定，按内容自适应，避免底部留白或内容被裁。
- 右键菜单创建失败时的错误处理补齐，不再静默失败。
- 修正 `isStorageKey` 判断存储键属性名的逻辑错误。
- 修正语言下拉框选中态：改为插入后显式赋值 `select.value`，避免设置 `zh` 却选中 `ja`。

### 文档与工程

- README 补全：弹窗截图、权限与隐私说明、语言支持表、发布流程、目录结构与开发提示。
- 补齐 `typecheck` / `lint` / `format` / `format:check` 脚本，统一代码格式。
- CI 增加 `check:dist` 产物校验（版本一致、必需文件齐全、无垃圾文件）并上传 `dist` artifact。
- `prettier` 提为直接开发依赖；新增 `happy-dom` 驱动弹窗 DOM 测试。
- 文案取值增加英文兜底：某语言缺键或写成空串时自动回退，i18n 测试补充 `%s` 占位符校验。
