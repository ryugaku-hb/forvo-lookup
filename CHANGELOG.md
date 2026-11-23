# 更新日志

本项目的所有重要变更都记录在这里，版本号与 `package.json` 的 `version` 一一对应。

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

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
