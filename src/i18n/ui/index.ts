import { SupportedLangCode, DEFAULT_EXTENSION_LANG } from "@/constants";
import en from "./en.json";
import ja from "./ja.json";
import zh from "./zh.json";
import ko from "./ko.json";
import th from "./th.json";
import vi from "./vi.json";

/** Options 页 UI 文案类型（对应单语言 JSON 结构） */
export type UIStrings = typeof en;

/**
 * 插件支持的语言 JSON 映射表
 * - 只包含插件支持语言（EXTENSION_SUPPORTED_LANG_CODES）
 * - Partial 避免某些语言 JSON 文件缺失时报错
 */
const UI_MAP: Partial<Record<SupportedLangCode, UIStrings>> = {
  en,
  ja,
  zh,
  ko,
  th,
  vi,
};

/**
 * 根据语言代码解析 Options 页 UI 文案
 * @param lang 插件 UI 语言
 * @returns 对应语言的 UI 文案，如果未找到则返回默认语言
 */
export function resolveUIStrings(lang: SupportedLangCode): UIStrings {
  return UI_MAP[lang] ?? UI_MAP[DEFAULT_EXTENSION_LANG]!;
}
