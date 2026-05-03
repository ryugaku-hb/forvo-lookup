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

- Node.js 18+
- npm

### 5.2. 常用命令

```bash
npm install
npm run dev
npm run build
```

## 6. 目录结构

```text
src/
├── background/               # Service Worker 与右键菜单逻辑
│   ├── context-menu/         # 右键菜单创建、点击处理、URL 构建、语言监听
│   └── index.ts              # 后台入口
├── constants/                # 语言、动作、存储键等常量定义
├── features/                 # 国际化与选项配置逻辑
│   ├── i18n/                 # 插件各页面的国际化文案服务
│   └── options/              # 选项读写与类型定义
├── options/                  # 设置页面源码
└── popup/                    # 扩展图标弹窗源码

public/
├── manifest.json             # Chrome 扩展清单
└── icons/                    # 扩展图标
```

## 7. 开发者提示

- `src/background/context-menu/url.ts` 中负责生成 Forvo 目标链接；
- `src/features/options/storage.ts` 管理插件配置持久化；
- `src/options/modules/manager.ts` 与 `src/popup/modules/manager.ts` 负责页面初始化与本地化展示；
- `public/manifest.json` 定义扩展入口、权限和页面配置。

## 8. 贡献

欢迎提交 Issue 与 Pull Request，感谢你的参与！

## 9. 许可证

MIT License
