/**
 * 扩展图标上的「打开失败」提示。
 *
 * 后台没有界面：右键菜单点下去若开页失败，用户只会看到「什么也没发生」。
 * 这里在图标角标上打一个红色感叹号，把悬停标题换成对应语言的说明；
 * 下一次成功打开时清掉。不申请 `notifications` 权限，避免为一次罕见失败
 * 多一条授权提示。
 */

/** 角标文字：一个感叹号足够表达「出错了」。 */
const FAILURE_BADGE_TEXT = "!";

/** 角标底色，与弹窗里的错误红一致。 */
const FAILURE_BADGE_COLOR = "#dc2626";

/** 取 `_locales` 里的文案；取不到时退回传入的兜底值。 */
function getMessage(key: string, fallback: string): string {
  try {
    return chrome.i18n?.getMessage(key) || fallback;
  } catch {
    return fallback;
  }
}

/** 打上失败角标。任何一步失败都只记日志，不影响调用方。 */
export async function showOpenFailure(): Promise<void> {
  // 测试桩或极老的环境里可能没有 action API，此时静默跳过
  if (!chrome.action) return;

  try {
    await chrome.action.setBadgeBackgroundColor({ color: FAILURE_BADGE_COLOR });
    await chrome.action.setBadgeText({ text: FAILURE_BADGE_TEXT });
    await chrome.action.setTitle({
      title: getMessage("openFailedTitle", "Forvo Lookup"),
    });
  } catch (error: unknown) {
    console.warn("[background] 写入失败角标失败", error);
  }
}

/** 清掉失败角标，标题恢复成 manifest 里的默认文案。 */
export async function clearOpenFailure(): Promise<void> {
  if (!chrome.action) return;

  try {
    await chrome.action.setBadgeText({ text: "" });
    await chrome.action.setTitle({
      title: getMessage("actionTitle", "Forvo Lookup"),
    });
  } catch (error: unknown) {
    console.warn("[background] 清理失败角标失败", error);
  }
}
