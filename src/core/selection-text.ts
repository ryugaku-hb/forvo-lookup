/**
 * 选区文本归一化。
 *
 * 放在 `core/` 而不是 `content/`：右键菜单那条路也要用同一套规则。
 * 之前只有悬浮按钮走归一化、右键菜单只做 `trim()`，同一个词两条入口给出两种结果——
 * 选 `Hello,` 用按钮查得到，用右键菜单拼出的 URL 带逗号就查不到。
 */
import { MAX_SELECTION_LENGTH } from "@/core/constants";

/** 首尾需要剥掉的标点：ASCII 标点与中英文全角标点都在 `\p{P}` 里。 */
const EDGE_PUNCTUATION = /^[\s\p{P}]+|[\s\p{P}]+$/gu;

/**
 * 把选区原文归一化成可查询的关键词。
 *
 * 三步：折叠连续空白、剥掉首尾标点、按 `MAX_SELECTION_LENGTH` 截断。
 *
 * 剥标点是因为用户拖选时很自然会把逗号、引号、句号一起框进去，
 * 而 Forvo 只认单词，`Forvo,` 这种查询词查不到任何结果。
 * 截断则保证右键选中整段文章时，URL 里不会塞进一大串文本。
 *
 * @param rawText - 选区原文，可能为 `null`（没有选区）或含换行、首尾标点。
 * @returns 可查询的关键词；原文为空、或剥完标点后为空时返回空串。
 * @example
 * normalizeSelection("  Hello,\n  world  "); // "Hello, world"
 * normalizeSelection("“Pronunciation”。"); // "Pronunciation"
 */
export function normalizeSelection(rawText: string | null | undefined): string {
  if (!rawText) return "";

  const collapsed = rawText.replace(/\s+/g, " ").trim();
  const unpunctuated = collapsed.replace(EDGE_PUNCTUATION, "").trim();

  // 整段都是标点（例如只选中一个「。」）时，剥完就空了，直接当作没选中。
  // 按码点截断而不是按 UTF-16 码元：`slice` 可能正好切在 emoji 的代理对中间，
  // 留下一个孤立代理项，后面 `encodeURIComponent` 拼 URL 时会直接抛 URIError。
  // 截断后再 trim 一次：正好切在空格上时，URL 末尾不会留下一个 %20
  return Array.from(unpunctuated)
    .slice(0, MAX_SELECTION_LENGTH)
    .join("")
    .trim();
}
