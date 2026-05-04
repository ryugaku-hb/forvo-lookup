import { ExtensionLangCode } from "@/constants";
import { optionsStorage } from "@/features/options";

import { createContextMenus } from "./create";
import { handleContextMenuClick } from "./handler";
import { registerExtensionLangChangeListener } from "./listener";

/**
 * 右键菜单生命周期管理器 (单例模式)
 */
class ContextMenuManager {
  private static instance: ContextMenuManager;
  private isInitialized = false;
  private removeExtensionLangChangeListener?: () => void;

  /**
   * 私有构造函数。
   *
   * 强制使用 `getInstance()` 获取实例，防止外部直接 `new`，
   * 从而保证单例模式的严格性。
   */
  private constructor() {}

  /**
   * 获取全局单例实例。
   *
   * 采用懒加载模式：只有在首次调用时才创建实例。
   *
   * @returns `ContextMenuManager` 的唯一实例
   */
  static getInstance(): ContextMenuManager {
    if (!ContextMenuManager.instance) {
      ContextMenuManager.instance = new ContextMenuManager();
    }
    return ContextMenuManager.instance;
  }

  /**
   * 初始化右键菜单系统。
   *
   * @returns 一个 Promise，表示异步操作已完成。
   * @throws {Error} 如果初始化过程中发生错误，将抛出异常。
   */
  async init(): Promise<void> {
    // 防御性检查：防止重复初始化
    if (this.isInitialized) {
      console.warn("⚠️ [ContextMenu]  管理器已初始化，跳过重复操作。");
      return;
    }

    try {
      // 加载当前语言设置
      const { extensionLangCode } = await optionsStorage.loadOptions();

      // 根据配置创建初始菜单
      await this.refresh(extensionLangCode);

      // 注册点击事件监听器 (全局唯一)
      chrome.contextMenus.onClicked.addListener(handleContextMenuClick);

      // 注册存储变化监听器，语言变化时自动刷新菜单
      this.removeExtensionLangChangeListener =
        registerExtensionLangChangeListener((newLang: ExtensionLangCode) => {
          this.refresh(newLang).catch((error) => {
            console.error("❌ [ContextMenu] 语言变更导致菜单刷新失败:", error);
          });
        });

      this.isInitialized = true;
      console.log("✅ [ContextMenu] 管理器初始化成功");
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw new Error(`❌ [ContextMenu] 管理器初始化失败: ${errorMessage}`);
    }
  }

  /**
   * 刷新（重建）右键菜单。
   *
   * @param langCode - 插件语言代码，用于确定菜单项显示文字
   * @returns 一个 Promise，表示刷新操作已完成。
   * @throws {Error} 当刷新过程中发生错误时抛出异常。
   */
  async refresh(langCode: ExtensionLangCode): Promise<void> {
    try {
      // 清除现有菜单项，避免重复创建
      await chrome.contextMenus.removeAll();

      // 根据新语言创建菜单项
      await createContextMenus(langCode);

      console.log(`✅ [ContextMenu] 菜单已刷新 (语言: ${langCode})`);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw new Error(`❌ [ContextMenu] 菜单刷新失败: ${errorMessage}`);
    }
  }

  /**
   * 检查管理器是否已初始化。
   *
   * @returns 当前初始化状态
   */
  isManagerInitialized(): boolean {
    return this.isInitialized;
  }

  /**
   * 销毁管理器并释放资源。
   *
   * @returns 一个 Promise，表示销毁操作已完成。
   * @throws {Error} 当销毁过程中发生错误时抛出异常。
   */
  async destroy(): Promise<void> {
    try {
      // 移除所有右键菜单项，还原浏览器原生菜单
      await chrome.contextMenus.removeAll();

      // 移除点击事件监听器，防止内存泄漏
      chrome.contextMenus.onClicked.removeListener(handleContextMenuClick);

      // 取消插件语言变化的监听
      if (this.removeExtensionLangChangeListener) {
        this.removeExtensionLangChangeListener();
        this.removeExtensionLangChangeListener = undefined;
      }

      // 重置状态标志
      this.isInitialized = false;
      console.log("✅ [ContextMenu] 管理器已销毁");
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw new Error(`❌ [ContextMenu] 管理器销毁失败: ${errorMessage}`);
    }
  }
}

/**
 * 导出单例实例。
 */
export const contextMenuManager = ContextMenuManager.getInstance();
