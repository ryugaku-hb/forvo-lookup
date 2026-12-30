/**
 * 发布前校验 `dist/`：版本号、必需文件、垃圾文件三件事。
 *
 * 这里宁可失败也不发坏包：manifest 版本与 package.json 不一致、缺图标、
 * 混进 `.map` / `.DS_Store` 都会让商店审核直接打回。
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(root, "dist");

/** 发布包必须包含的产物，缺任何一个商店都会拒包。 */
export const REQUIRED_ENTRIES = [
  "manifest.json",
  "popup/popup.html",
  "popup/popup.js",
  "background/index.js",
  "content/index.js",
  "_locales/zh_CN/messages.json",
  "icons/icon16.png",
  "icons/icon32.png",
  "icons/icon48.png",
  "icons/icon128.png",
];

/** 不该出现在发布包里的文件：垃圾文件、调试产物、sourcemap、源码。 */
const FORBIDDEN_PATTERNS = [
  /\.DS_Store$/,
  /^Thumbs\.db$/,
  /\.map$/,
  /^preview\.html$/,
  /\.ts$/,
];

/**
 * 单文件体积预算（原始字节）。
 *
 * 扩展资源是本地加载的，不走网络压缩，所以直接看原始大小。
 * 超出通常意味着某个依赖被整包带进了内容脚本，发版前先查清楚再发。
 * 数值按当前体积留出约一倍余量，正常改功能碰不到。
 */
const SIZE_BUDGETS = [
  { pattern: /^content\/index\.js$/, maxBytes: 40 * 1024 },
  { pattern: /^background\/index\.js$/, maxBytes: 16 * 1024 },
  { pattern: /^popup\/popup\.js$/, maxBytes: 24 * 1024 },
  // 弹窗 CSS 里有由主题数据生成的变量块，会随主题数量增长
  { pattern: /^assets\/.*\.css$/, maxBytes: 40 * 1024 },
];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

/**
 * 校验 dist 是否可以发布：版本号是否与 package.json 一致、必需文件是否齐全、是否混入垃圾。
 * @returns {{ version: string, files: number, bytes: number }}
 */
export function checkDist() {
  if (!existsSync(distDir)) {
    throw new Error("dist/ 不存在，先跑 npm run build");
  }

  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const manifestPath = join(distDir, "manifest.json");
  if (!existsSync(manifestPath)) {
    throw new Error("dist/manifest.json 不存在");
  }

  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (manifest.version !== pkg.version) {
    throw new Error(
      `版本不一致：package.json=${pkg.version}，dist/manifest.json=${manifest.version}`,
    );
  }

  const missing = REQUIRED_ENTRIES.filter(
    (rel) => !existsSync(join(distDir, rel)),
  );
  if (missing.length > 0) {
    throw new Error(`dist 缺少必需文件：${missing.join("、")}`);
  }

  const files = walk(distDir);
  const polluted = files
    .map((file) => relative(distDir, file))
    .filter((rel) => FORBIDDEN_PATTERNS.some((pattern) => pattern.test(rel)));
  if (polluted.length > 0) {
    throw new Error(`dist 里混入了不该发布的文件：${polluted.join("、")}`);
  }

  // 体积预算：防止某个依赖悄悄把内容脚本撑大，发版前就拦住
  const oversized = files
    .map((file) => ({
      path: relative(distDir, file),
      bytes: statSync(file).size,
    }))
    .filter(({ path, bytes }) =>
      SIZE_BUDGETS.some(
        ({ pattern, maxBytes }) => pattern.test(path) && bytes > maxBytes,
      ),
    );
  if (oversized.length > 0) {
    const detail = oversized
      .map(({ path, bytes }) => `${path}=${(bytes / 1024).toFixed(1)}KB`)
      .join("、");
    throw new Error(`以下产物超出体积预算：${detail}`);
  }

  const bytes = files.reduce((sum, file) => sum + statSync(file).size, 0);
  return { version: pkg.version, files: files.length, bytes };
}

// 作为命令直接运行时（npm run check:dist / CI）打印结果并用退出码表达成败；
// 被 zip.mjs 导入时不产生副作用。
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    const { version, files } = checkDist();
    console.log(`dist 校验通过：版本 ${version}，共 ${files} 个文件`);
  } catch (error) {
    console.error(`dist 校验失败：${error.message}`);
    process.exit(1);
  }
}
