/**
 * 从 CHANGELOG.md 提取某个版本的正文，供 GitHub Release 使用。
 *
 * 约定格式（Keep a Changelog）：版本标题为 `## [1.2.3] - 2026-01-01`。
 * 找不到对应版本时输出空串并以非零退出码结束，调用方据此退回 `--generate-notes`，
 * 所以发版流程不会因为漏写一段日志而中断。
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** 转义版本号里的正则元字符，避免 `1.1.7` 中的点被当成通配。 */
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * 提取指定版本的正文（不含版本标题行）。
 *
 * @param {string} markdown CHANGELOG 全文
 * @param {string} version 不带 `v` 前缀的版本号
 * @returns {string} 该版本正文；找不到时为空串
 */
export function extractReleaseNotes(markdown, version) {
  const heading = new RegExp(`^## \\[${escapeRegExp(version)}\\][^\\n]*$`, "m");
  const matched = heading.exec(markdown);
  if (!matched) return "";

  const rest = markdown.slice(matched.index + matched[0].length);
  const nextHeading = /^## \[/m.exec(rest);

  return (nextHeading ? rest.slice(0, nextHeading.index) : rest).trim();
}

// 作为命令直接运行时输出正文；为空时用非零退出码让 CI 走兜底
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const version = process.argv[2];
  if (!version) {
    console.error("用法：node scripts/release-notes.mjs <version>");
    process.exit(1);
  }

  const notes = extractReleaseNotes(
    readFileSync(join(root, "CHANGELOG.md"), "utf8"),
    version,
  );
  if (!notes) {
    console.error(`CHANGELOG.md 里没有 ${version} 的段落`);
    process.exit(1);
  }

  process.stdout.write(`${notes}\n`);
}
