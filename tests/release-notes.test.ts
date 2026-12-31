/**
 * 从 CHANGELOG 提取发版说明：版本段落边界与缺失版本时的非零退出。
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "..");
const changelog = readFileSync(resolve(root, "CHANGELOG.md"), "utf8");

/** 取 CHANGELOG 里最新的正式版本号，避免测试写死某个版本。 */
const LATEST_VERSION = /^## \[(\d+\.\d+\.\d+)\]/m.exec(changelog)?.[1] ?? "";

/** 用当前 Node 跑一次脚本，返回标准输出。 */
function run(version: string): string {
  return execFileSync(
    process.execPath,
    ["scripts/release-notes.mjs", version],
    { cwd: root, encoding: "utf8" },
  );
}

describe("release-notes", () => {
  it("CHANGELOG 至少有一个版本段落", () => {
    expect(LATEST_VERSION).not.toBe("");
  });

  it("提取最新版本的正文，且不含下一个版本标题", () => {
    const notes = run(LATEST_VERSION);

    expect(notes.trim()).not.toBe("");
    expect(notes).not.toMatch(/^## \[/m);
  });

  it("版本号不存在时以非零退出码结束，交给 CI 退回 generate-notes", () => {
    expect(() => run("0.0.0-missing")).toThrow();
  });
});
