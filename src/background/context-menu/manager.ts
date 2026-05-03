import { ExtensionLangCode } from "@/constants";
import { optionsStorage } from "@/features/options";

import { createContextMenus } from "./create";
import { handleContextMenuClick } from "./handler";
import { registerExtensionLangChangeListener } from "./listener";

/**
 * ContextMenuManager 类 \
 * 封装插件右键菜单的完整生命周期管理，包括初始化、刷新、销毁等功能
 * @remarks
 * 采用单例模式确保全局唯一实例，避免重复初始化和资源冲突 \
 * 提供完整的菜单管理功能，包括语言切换自动适配、事件监听等
 * @example
 * // 获取单例实例并初始化
 * const manager = ContextMenuManager.getInstance();
 * await manager.init();
 * 
 * // 手动刷新菜单（如语言变更时）
 * await manager.refresh("zh");
 */
export class ContextMenuManager {
  private static instance: ContextMenuManager;
  private isInitialized = false;
  private removeExtensionLangChangeListener?: () => void;

  /**
   * 私有构造函数 \
   * 防止外部直接实例化，确保单例模式
   */
  private constructor() {}

  /**
   * 获取单例实例 \
   * 确保全局只有一个 `ContextMenuManager` 实例
   * @returns `ContextMenuManager` 的单例实例
   */
  static getInstance(): ContextMenuManager {
    if (!ContextMenuManager.instance) {
      ContextMenuManager.instance = new ContextMenuManager();
    }
    return ContextMenuManager.instance;
  }

  /**
   * 初始化右键菜单系统
   * @returns Promise<void>
   */
  async init(): Promise<void> {
    if (this.isInitialized) {
      console.warn("右键菜单管理器已初始化，跳过重复初始化");
      return;
    }

    try {
      // 加载当前语言设置
      const { extensionLangCode } = await optionsStorage.loadOptions();

      // 刷新菜单以匹配当前语言
      await this.refresh(extensionLangCode);

      // 注册右键菜单点击事件监听器
      chrome.contextMenus.onClicked.addListener(handleContextMenuClick);

      // 注册存储变化监听器，语言变化时自动刷新菜单
      this.removeExtensionLangChangeListener = registerExtensionLangChangeListener(
        (newLang: ExtensionLangCode) => {
          this.refresh(newLang).catch((error) => {
            console.error("菜单刷新失败:", error);
          });
        },
      );

      this.isInitialized = true;
      console.log("右键菜单管理器初始化成功");
    } catch (error: unknown) {
      console.error("右键菜单管理器初始化失败:", error);
      if (error instanceof Error) {
        throw new Error(`右键菜单初始化失败: ${error.message}`);
      } else {
        throw new Error("右键菜单初始化失败: 未知错误");
      }
    }
  }

  /**
   * 刷新右键菜单 \
   * 根据新的语言设置重新创建菜单项，确保菜单文字与当前语言匹配
   * @param langCode 当前插件语言代码，用于确定菜单项显示文字
   * @returns Promise<void> 刷新完成的异步 Promise
   * @throws {Error} 当刷新过程中发生错误时抛出异常
   */
  async refresh(langCode: ExtensionLangCode): Promise<void> {
    try {
      // 清除现有菜单项，避免重复创建
      await chrome.contextMenus.removeAll();

      // 根据新语言创建菜单项
      await createContextMenus(langCode);

      console.log(`右键菜单已为语言 "${langCode}" 刷新完成`);
    } catch (error) {
      console.error("右键菜单刷新失败:", error);
      if (error instanceof Error) {
        throw new Error(`右键菜单刷新失败: ${error.message}`);
      } else {
        throw new Error("右键菜单刷新失败: 未知错误");
      }
    }
  }

  /**
   * 检查管理器是否已初始化 \
   *
   * @returns boolean 当前初始化状态
   */
  isManagerInitialized(): boolean {
    return this.isInitialized;
  }

  /**
   * 销毁右键菜单管理器 \
   * 清理所有注册的监听器和创建的菜单项，释放相关资源
   * @returns Promise<void> 销毁完成的异步 Promise
   * @throws {Error} 当销毁过程中出现不可恢复错误时抛出
   */
  async destroy(): Promise<void> {
    try {
      // 移除所有已创建的右键菜单项
      await chrome.contextMenus.removeAll();

      // 移除右键菜单点击事件监听器
      chrome.contextMenus.onClicked.removeListener(handleContextMenuClick);

      // 取消插件语言变化的监听
      if (this.removeExtensionLangChangeListener) {
        this.removeExtensionLangChangeListener();
        this.removeExtensionLangChangeListener = undefined;
      }

      // 重置初始化状态
      this.isInitialized = false;
      console.log("右键菜单管理器已销毁");
    } catch (error: unknown) {
      console.error("右键菜单管理器销毁失败:", error);
      if (error instanceof Error) {
        throw new Error(`右键菜单管理器销毁失败: ${error.message}`);
      } else {
        throw new Error("右键菜单管理器销毁失败: 未知错误");
      }
    }
  }
}

/**
 * 默认导出单例实例 \
 * 提供便捷的全局访问入口
 */
export const contextMenuManager = ContextMenuManager.getInstance();
