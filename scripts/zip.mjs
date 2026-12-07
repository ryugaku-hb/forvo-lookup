/**
 * 打包发布 zip：先跑 `check-dist` 校验，再压缩 `dist/` 到 `release/`。
 *
 * 文件名带上 `package.json` 的版本号，方便和 GitHub Release、商店版本一一对应。
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkDist } from "./check-dist.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(root, "dist");
const releaseDir = join(root, "release");

const { version, files } = checkDist();
const zipName = `forvo-lookup-${version}.zip`;
const zipPath = join(releaseDir, zipName);

mkdirSync(releaseDir, { recursive: true });
if (existsSync(zipPath)) rmSync(zipPath);

const result =
  process.platform === "win32"
    ? spawnSync(
        "powershell",
        [
          "-NoProfile",
          "-Command",
          `Compress-Archive -Path '${distDir}\\*' -DestinationPath '${zipPath}' -Force`,
        ],
        { stdio: "inherit" },
      )
    : spawnSync("zip", ["-r", "-X", "-q", zipPath, "."], {
        cwd: distDir,
        stdio: "inherit",
      });

if (result.status !== 0) {
  console.error("打包失败：系统缺少 zip 命令，或压缩过程出错");
  process.exit(result.status ?? 1);
}

console.log(`已打包 ${files} 个文件 → release/${zipName}`);
