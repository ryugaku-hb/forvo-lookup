export const STORAGE_KEYS = {
  EXTENSION_LANG: "extensionLang",
  FORVO_PAGE_LANG: "forvoPageLang",
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];
