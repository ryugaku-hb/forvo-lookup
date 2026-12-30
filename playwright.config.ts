/**
 * 扩展冒烟测试配置。
 *
 * 用例自己用 `chromium.launchPersistentContext` 加载 `dist/`（扩展只能从持久化上下文加载），
 * 所以这里不配 projects 与 webServer，只固定串行执行：一个浏览器实例只跑一条链路。
 */
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  // 扩展加载与 Service Worker 启动都偏慢，给足时间；断言本身另有更短的超时
  timeout: 60_000,
  expect: { timeout: 10_000 },
  // 所有用例共用一个浏览器上下文，不能并行
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
});
