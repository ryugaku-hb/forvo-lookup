# Forvo Lookup

通过右键菜单快速打开 Forvo 发音页面的浏览器扩展。支持从页面中选中文本后快速跳转到 Forvo 搜索或单词详情页，并且提供插件界面语言与 Forvo 页面语言的自定义设置。

## 1. 主要功能

- **右键菜单查询**：选中任意文本后，点击右键菜单即可快速跳转到 Forvo。
- **两种跳转方式**：支持“搜索页面”和“单词详情页”两种 Forvo 访问方式。
- **多语言 UI**：扩展本身支持 `en`、`ja`、`zh`、`ko`、`th`、`vi` 等界面语言。
- **Forvo 页面语言配置**：可以选择要打开的 Forvo 目标语言，例如中文、日文、英文等。
- **实时语言刷新**：修改界面语言后，右键菜单文案会自动更新。
- **弹窗与选项页**：扩展图标弹窗支持打开设置页，设置页用于管理语言偏好。

## 2. 安装与使用

1. 克隆仓库：
   ```bash
   git clone https://github.com/ryugaku-hb/forvo-lookup.git
   cd forvo-lookup
   ```
2. 安装依赖：
   ```bash
   npm install
   ```
3. 构建扩展：
   ```bash
   npm run build
   ```
4. 在 Chrome/Edge 中加载扩展：
   - 打开 `chrome://extensions/`
   - 启用 <kbd>开发者模式</kbd>
   - 点击 <kbd>加载已解压的扩展程序</kbd>
   - 选择项目根目录下的 `dist` 文件夹

## 3. 使用说明

- 在任意网页中选中一个单词或词组。
- 右键点击选中的内容。
- 选择 Forvo 扩展提供的菜单项，自动在新标签页中打开 Forvo 对应页面。
- 通过扩展图标打开弹窗，可快速进入选项页面修改语言设置。

## 4. 语言支持

- 插件界面语言：`en`, `ja`, `zh`, `ko`, `th`, `vi`
- Forvo 页面语言：支持 Forvo 官网所有语言子域名，例如 `en`, `ja`, `zh`, `ko`, `th`, `vi` 等。

## 5. 开发

### 5.1. 环境要求

- Node.js 20.19+（Vite 7 的最低要求）
- npm

### 5.2. 常用命令

```bash
npm install
npm run dev
npm run build
```

| 命令                   | 作用                                                      |
| ---------------------- | --------------------------------------------------------- |
| `npm run dev`          | Vite 开发服务器，改代码即时热更新                         |
| `npm run build`        | 打包到 `dist/`，并复制 `src/public/` 下的 manifest 与图标 |
| `npm run typecheck`    | 只做类型检查（含 `tests/` 与配置文件）                    |
| `npm run lint`         | ESLint 检查（忽略 `dist` 与 `node_modules`）              |
| `npm test`             | Vitest 跑一次全部单元测试                                 |
| `npm run test:watch`   | Vitest 监听模式，改代码自动重跑                           |
| `npm run format`       | Prettier 格式化全仓                                       |
| `npm run format:check` | 只检查格式，不改文件（CI 里用这个）                       |

> **注意**：`npm run dev` 里的页面是普通网页环境，没有 `chrome.*` API，右键菜单与设置读写都不可用，只能用来调界面样式。要测真实功能，请按第 2 节的方式加载 `dist`。

### 5.3. 持续集成

`.github/workflows/ci.yml` 会在每次 push 与每个 PR 上依次执行：`npm ci` → `npm run typecheck` → `npm run lint` → `npm test` → `npm run format:check` → `npm run build`，任一步失败即为红灯。

### 5.4. 测试范围

`tests/` 覆盖不涉及 DOM 的纯逻辑与可打桩的 chrome API（Node 环境 + `vi.stubGlobal`）：

| 测试文件                   | 覆盖内容                                                    |
| -------------------------- | ----------------------------------------------------------- |
| `context-menu-url.test.ts` | Forvo URL 拼接：主域名/子域名、路径、URL 编码、非法参数抛错 |
| `options-storage.test.ts`  | 设置读取默认值、已存值回读、写入键名、写入失败抛错          |
| `i18n.test.ts`             | 三处文案的六语言文件齐全、键集合一致、值非空、查询服务可用  |
| `constants.test.ts`        | 菜单动作与 ID 双向映射、语言代码守卫、存储键守卫            |

UI 层（DOM 渲染、点击交互）暂未纳入自动测试，仍靠手动加载扩展验证。

### 5.5. 版本号来源

版本号唯一来源是 `package.json` 的 `version`。`src/public/manifest.json` 里的 `version` 固定写占位值 `0.0.0`，构建时由 `vite.config.ts` 的 `injectManifestVersion()` 覆盖成 `package.json` 的版本，因此改版本只需：

```bash
npm version patch --no-git-tag-version
npm run build   # dist/manifest.json 会自动带上新版本
```

## 6. 目录结构

```text
src/
├── background/               # Service Worker 与右键菜单逻辑
│   ├── context-menu/
│   │   ├── lifecycle.ts      # 初始化 / 重建菜单 / 监听界面语言变化
│   │   ├── create.ts         # 调用 chrome.contextMenus.create
│   │   ├── handler.ts        # 点击菜单后新开标签页
│   │   └── url.ts            # Forvo 链接拼接（含单元测试）
│   └── index.ts              # 后台入口
├── constants/                # 语言、动作、存储键
│   ├── actions.ts            # 菜单动作与 ID 互转
│   ├── languages.ts          # Forvo / 插件语言清单与语言名
│   └── storage.ts            # storage 键与守卫
├── features/                 # 可跨页面复用的业务逻辑
│   ├── i18n/
│   │   ├── dictionaries.ts   # 18 份 JSON 文案的索引与取值函数
│   │   ├── languages.ts      # 下拉框语言项与分组
│   │   └── locales/          # popup / options / context-menu × 六语言 JSON
│   └── options/              # 设置读写与类型定义
├── shared/                   # 页面与后台共用的小工具
│   ├── chrome/storage-watch.ts # 监听单个 storage 键变化
│   └── ui/i18n.ts            # 把文案写进 [data-i18n] 元素
├── options/                  # 设置页：入口、页面逻辑、DOM、下拉框渲染
├── popup/                    # 弹窗：入口与页面逻辑
└── public/                   # 原样复制进 dist 的静态资源
    ├── manifest.json         # Chrome 扩展清单（version 为占位 0.0.0，构建时覆盖）
    └── icons/                # 16 / 32 / 48 / 128 px 图标

tests/                        # Vitest 单元测试（URL、存储、i18n、常量）
.github/workflows/ci.yml      # 持续集成：类型检查 / lint / 测试 / 格式 / 构建
vitest.config.ts              # 测试配置（node 环境 + @ 别名）
vite.config.ts                # 三入口构建 + 版本注入 + @ 别名
```

## 7. 开发者提示

- 新增/修改文案：只改 `src/features/i18n/locales/<scope>/<lang>.json`，`dictionaries.ts` 已把六种语言聚合成类型安全的索引，键集合不一致会被 `i18n.test.ts` 拦住；
- 改 Forvo 链接规则：`src/background/context-menu/url.ts`，配套测试在 `tests/context-menu-url.test.ts`；
- 改设置持久化：`src/features/options/storage.ts`，读写键统一来自 `constants/storage.ts`；
- 页面初始化：`src/options/options.page.ts` 与 `src/popup/popup.page.ts`，两者共用 `shared/ui/i18n.ts` 与 `shared/chrome/storage-watch.ts`，不要再各写一份；
- `src/public/manifest.json` 定义扩展入口、权限和页面配置。

## 8. 贡献

欢迎提交 Issue 与 Pull Request，感谢你的参与！

## 9. 许可证

MIT License
