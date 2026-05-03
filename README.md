# Forvo Lookup

快速通过右键菜单使用 Forvo 查询单词发音的 Chrome 扩展

## 功能特性

- **右键菜单集成**: 选中文本后右键即可快速查询发音
- **多语言支持**: 支持多种语言的发音查询
- **国际化界面**: 扩展界面支持多语言显示
- **自定义设置**: 可在选项页面配置默认语言

## 安装使用

1. 下载或克隆此仓库
2. 运行 `npm install` 安装依赖
3. 运行 `npm run build` 构建扩展
4. 在 Chrome 中加载 `dist` 文件夹作为解压扩展

## 开发

### 环境要求

- Node.js 18+
- npm 或 yarn

### 开发命令

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建生产版本
npm run build
```

### 项目结构

```
src/
├── background/          # 后台脚本
├── constants/           # 常量定义
│   ├── lang.ts         # 语言相关常量
│   ├── languages.ts    # 语言列表数据
│   └── storage.ts      # 存储键定义
├── i18n/               # 国际化
│   ├── contextMenu/    # 右键菜单文案
│   ├── languages/      # 语言数据（重定向到constants）
│   ├── manager.ts      # 国际化管理器
│   └── ui/             # UI文案
├── options/            # 选项页面
├── popup/              # 弹窗页面
└── shared/             # 共享工具
```

### 国际化设计

项目采用模块化的国际化设计：

- **常量抽离**: 语言代码、存储键等常量集中管理
- **文案分组**: 按功能模块（右键菜单、UI页面）分组管理
- **类型安全**: 使用 TypeScript 确保文案键的类型安全
- **直接调用**: 通过专用函数直接获取对应模块的国际化文案

## 贡献

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License
