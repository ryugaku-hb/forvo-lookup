/**
 * 插件在 Chrome Storage 中使用的键 (Storage Keys)
 *
 * 这里定义了存储插件设置的字段名，保证全局一致。
 */
export const STORAGE_KEYS = {
  /** 插件界面语言的存储键 */
  EXTENSION_LANG: "extensionLang",

  /** 点击右键后跳转的 Forvo 页面语言的存储键 */
  FORVO_PAGE_LANG: "forvoPageLang",
} as const;

/** `STORAGE_KEYS` 中的所有可能的键（由 `STORAGE_KEYS` 自动推导） */
export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

// as const 的作用
// 把普通对象属性从一般类型 (string) 锁定为字面量类型 ("extensionLang")
// 属性变成 readonly，不能被修改
// 让 TS 可以用这些值做严格类型检查
//
// 普通写法
// result: const STORAGE_KEYS: {
//     EXTENSION_LANG: string;
//     FORVO_PAGE_LANG: string;
// }
//
// 使用 as const 后
// result: const STORAGE_KEYS: {
//     readonly EXTENSION_LANG: "extensionLang";
//     readonly FORVO_PAGE_LANG: "forvoPageLang";
// }

// (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]
//
// typeof STORAGE_KEYS
// → 获取对象类型
// { readonly EXTENSION_LANG: "extensionLang"; readonly FORVO_PAGE_LANG: "forvoPageLang" }
//
// keyof typeof STORAGE_KEYS
// → "EXTENSION_LANG" | "FORVO_PAGE_LANG" ( 对象的键 )
//
// (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]
// → "extensionLang" | "forvoPageLang" ( 对象的值类型 )

// ┌──────────────────────────────────────────┐
// │           STORAGE_KEYS Object            │
// │                                          │
// │  EXTENSION_LANG  ──────▶ "extensionLang" │
// │  FORVO_PAGE_LANG ──────▶ "forvoPageLang" │
// └──────────────────────────────────────────┘
//                    │
//                    │ typeof STORAGE_KEYS
//                    ▼
// ┌──────────────────────────────────────────┐
// │               Object Type                │
// │     { readonly EXTENSION_LANG:           │
// │        "extensionLang";                  │
// │        readonly FORVO_PAGE_LANG:         │
// │        "forvoPageLang"; }                │
// └──────────────────────────────────────────┘
//                    │
//                    │ keyof typeof STORAGE_KEYS
//                    ▼
// ┌──────────────────────────────────────────┐
// │    Keys Union Type                       │
// │   "EXTENSION_LANG" | "FORVO_PAGE_LANG"   │
// └──────────────────────────────────────────┘
//                    │
//                    │ Indexing: (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]
//                    ▼
// ┌──────────────────────────────────────────┐
// │    StorageKey Union Type                │
// │    "extensionLang" | "forvoPageLang"     │
// └──────────────────────────────────────────┘
