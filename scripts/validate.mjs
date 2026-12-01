#!/usr/bin/env node
/**
 * 仓库自检：SKILL frontmatter、共享引擎可达性、语法、JSON、本机路径泄漏。
 * 用法：node scripts/validate.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS = path.join(ROOT, "skills");
const ENGINE = path.join(SKILLS, "article2media", "engine", "scripts");

// 只匹配真正会泄漏机器信息的形态；文档里作反例出现的路径不算
const PERSONAL = [/C:\\Users\\[A-Za-z0-9._-]+/, /[A-Z]:\\pi-media-tools/i];
const SKIP_DIRS = new Set([".git", "node_modules", "out", "Temp", "dist"]);
const TEXT = /\.(js|mjs|cjs|json|md|yaml|yml|py|txt|css)$/;

const problems = [];
const note = (msg) => problems.push(msg);
const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const files = walk(ROOT);

// 1. 共享引擎必须在位
for (const f of ["render.mjs", "video.mjs"]) {
  if (!fs.existsSync(path.join(ENGINE, f))) note(`共享引擎缺失：skills/article2media/engine/scripts/${f}`);
}

// 2. 每个 skill：有 SKILL.md，frontmatter 完整，name 与目录同名
const skillDirs = fs
  .readdirSync(SKILLS, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort();

if (!skillDirs.length) note("skills/ 下没有找到任何 skill");

for (const name of skillDirs) {
  const md = path.join(SKILLS, name, "SKILL.md");
  if (!fs.existsSync(md)) {
    note(`skills/${name}: 缺少 SKILL.md`);
    continue;
  }
  const body = fs.readFileSync(md, "utf8").replace(/^\uFEFF/, "");
  const m = body.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) {
    note(`skills/${name}/SKILL.md: 缺少 frontmatter`);
    continue;
  }
  const fm = m[1];
  const field = (key) => {
    const hit = fm.match(new RegExp(`^${key}:\\s*(.+)$`, "m"));
    return hit ? hit[1].trim().replace(/^["']|["']$/g, "") : "";
  };
  if (!field("name")) note(`skills/${name}/SKILL.md: frontmatter 缺 name`);
  else if (field("name") !== name) note(`skills/${name}/SKILL.md: name "${field("name")}" 与目录名不一致`);
  if (!field("description")) note(`skills/${name}/SKILL.md: frontmatter 缺 description（宿主靠它挑 skill）`);
}

// 3. 各 skill 脚本的相对引擎路径必须真的能解析到
const REL_ENGINE = "../../article2media/engine/scripts/";
for (const name of skillDirs) {
  if (name === "article2media") continue;
  const scripts = path.join(SKILLS, name, "scripts");
  if (!fs.existsSync(scripts)) continue;
  for (const f of fs.readdirSync(scripts).filter((f) => f.endsWith(".mjs"))) {
    const body = fs.readFileSync(path.join(scripts, f), "utf8");
    if (!body.includes(REL_ENGINE)) continue;
    const target = path.resolve(scripts, REL_ENGINE, "render.mjs");
    if (!fs.existsSync(target)) {
      note(`skills/${name}/scripts/${f}: 相对引擎路径 ${REL_ENGINE} 解析不到 render.mjs`);
    }
  }
}

// 4. 所有 JSON 能解析（Windows 编辑器写的 BOM 要容忍）
for (const p of files.filter((f) => f.endsWith(".json"))) {
  try {
    JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
  } catch (err) {
    note(`${rel(p)}: ${err.message}`);
  }
}

// 5. 所有 .mjs 与样式脚本通过 node --check
for (const p of files.filter((f) => f.endsWith(".mjs") || f.endsWith(".js"))) {
  const r = spawnSync(process.execPath, ["--check", p], { encoding: "utf8" });
  if (r.status !== 0) note(`${rel(p)}: ${(r.stderr || "").split("\n")[0]}`);
}

// 6. 仓库里没有本机绝对路径
for (const p of files.filter((f) => TEXT.test(f))) {
  if (rel(p) === "scripts/validate.mjs") continue; // 自身含规则原文
  const body = fs.readFileSync(p, "utf8");
  for (const re of PERSONAL) {
    if (re.test(body)) {
      note(`${rel(p)}: contains a machine-specific path (${re})`);
      break;
    }
  }
}

if (problems.length) {
  console.error(`✗ ${problems.length} problem(s):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`✓ validate: ${files.length} files, ${skillDirs.length} skills, 0 problems`);
