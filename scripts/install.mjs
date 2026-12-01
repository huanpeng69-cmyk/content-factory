#!/usr/bin/env node
/**
 * 把仓库里的 11 个 skill 装进某个 agent 的 skills 目录。
 *
 *   node scripts/install.mjs --list                       # 看猜到的常见目录
 *   node scripts/install.mjs --to ~/.claude/skills        # 默认用软链/junction
 *   node scripts/install.mjs --to .agents/skills --mode copy
 *   node scripts/install.mjs --to <dir> --only long-image,image-cards --force
 *
 * 目标目录必须能放下全部 11 个目录（脚本会提醒），因为各 skill 靠
 * ../../article2media/engine 找到共享引擎。
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "skills");

const argv = process.argv.slice(2);
const opt = { to: null, mode: "link", only: null, force: false, list: false };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--to") opt.to = argv[++i];
  else if (a === "--mode") opt.mode = argv[++i];
  else if (a === "--only") opt.only = argv[++i].split(",").map((s) => s.trim()).filter(Boolean);
  else if (a === "--force") opt.force = true;
  else if (a === "--list") opt.list = true;
  else if (a === "-h" || a === "--help") {
    console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("*/")[0].replace(/^\/\*\*?/, "").replace(/^ \* ?/gm, ""));
    process.exit(0);
  } else {
    console.error(`未知参数：${a}`);
    process.exit(2);
  }
}

const home = os.homedir();
const CANDIDATES = [
  { agent: "Claude Code", dir: path.join(home, ".claude", "skills") },
  { agent: "Claude Code（项目内）", dir: path.join(process.cwd(), ".claude", "skills") },
  { agent: "通用 .agents 约定（Codex / Cursor 等）", dir: path.join(process.cwd(), ".agents", "skills") },
  { agent: "通用 .agents 约定（用户级）", dir: path.join(home, ".agents", "skills") },
  { agent: "PI-Desktop", dir: path.join(home, ".pi-desktop", "skills") },
];

const skills = fs
  .readdirSync(SRC, { withFileTypes: true })
  .filter((e) => e.isDirectory() && fs.existsSync(path.join(SRC, e.name, "SKILL.md")))
  .map((e) => e.name)
  .sort();

if (opt.list) {
  console.log(`本仓库 skills：${skills.length} 个\n`);
  console.log("常见安装目标：");
  for (const c of CANDIDATES) {
    const exists = fs.existsSync(c.dir) ? "存在" : "未创建";
    console.log(`  ${c.dir}  （${c.agent}，${exists}）`);
  }
  console.log("\n用法：node scripts/install.mjs --to <目录> [--mode link|copy] [--only a,b] [--force]");
  process.exit(0);
}

if (!opt.to) {
  console.error("缺少 --to <目录>。先用 --list 看常见目录。");
  process.exit(2);
}
if (opt.mode !== "link" && opt.mode !== "copy") {
  console.error(`--mode 只支持 link 或 copy，收到 ${opt.mode}`);
  process.exit(2);
}

const target = path.resolve(opt.to.replace(/^~(?=$|[\\/])/, home));
fs.mkdirSync(target, { recursive: true });

const wanted = opt.only ? skills.filter((s) => opt.only.includes(s)) : skills;
const skippedMissing = opt.only ? opt.only.filter((s) => !skills.includes(s)) : [];
if (skippedMissing.length) console.warn(`⚠ 仓库里没有这些 skill，已跳过：${skippedMissing.join(", ")}`);

// 每个 skill 都靠 ../../article2media/engine 找共享引擎，缺了就是一堆 ENOENT
const needsEngine = wanted.filter((s) => s !== "article2media").length > 0;
const hasEngine = wanted.includes("article2media");
if (needsEngine && !hasEngine) {
  console.warn("⚠ 没装 article2media 本体：其余 skill 找不到共享引擎，会把 ARTICLE2MEDIA_ENGINE 指向别处的 engine 才能跑。");
}

function linkDir(from, to) {
  if (process.platform === "win32") {
    const r = spawnSync("cmd", ["/c", "mklink", "/J", to, from], { encoding: "utf8" });
    if (r.status !== 0) throw new Error((r.stderr || r.stdout || "mklink 失败").trim());
  } else {
    fs.symlinkSync(from, to, "dir");
  }
}

const report = { linked: [], copied: [], skipped: [], failed: [] };

for (const name of wanted) {
  const from = path.join(SRC, name);
  const to = path.join(target, name);

  if (fs.existsSync(to)) {
    if (!opt.force) {
      report.skipped.push(name);
      continue;
    }
    fs.rmSync(to, { recursive: true, force: true });
  }

  try {
    if (opt.mode === "copy") {
      fs.cpSync(from, to, { recursive: true });
      report.copied.push(name);
    } else {
      linkDir(from, to);
      report.linked.push(name);
    }
  } catch (err) {
    report.failed.push(`${name}: ${err.message}`);
  }
}

const show = (label, arr) => arr.length && console.log(`${label} ${arr.length} 个：${arr.join(", ")}`);
show("✓ 链接", report.linked);
show("✓ 复制", report.copied);
show("· 已存在跳过（--force 覆盖）", report.skipped);
if (report.failed.length) {
  console.error("✗ 失败：");
  for (const f of report.failed) console.error(`  - ${f}`);
}

console.log(`\n目标目录：${target}`);
if (opt.mode === "copy") {
  console.log("提示：copy 模式改了 skill 源码要重新拷一次；link 模式改一次即生效。");
}
console.log("下一步：让 agent 读 skills/article2media/SKILL.md，或直接跑 doctor 体检。");
if (report.failed.length) process.exit(1);
