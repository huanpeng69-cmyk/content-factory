#!/usr/bin/env node
/**
 * 仓库自检：语法、JSON、manifest/skills 一致性、本机路径泄漏。
 * 用法：node scripts/validate.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PERSONAL = [
  /C:\\Users\\[A-Za-z0-9._-]+/,
  /[A-Z]:\\pi-media-tools/i,
  // 只匹配真正会泄漏机器信息的形态；文档里作反例出现的 "D:\...\venv" 不算
];
const SKIP_DIRS = new Set([".git", "node_modules", "out", "Temp", "dist"]);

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

// 1. every JSON file must parse (BOM tolerated — Windows editors write one)
for (const p of files.filter((f) => f.endsWith(".json"))) {
  try {
    JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
  } catch (err) {
    note(`${rel(p)}: ${err.message}`);
  }
}

// 2. entry scripts must pass `node --check`
for (const p of ["main.js", "scripts/validate.mjs", "extras/whiteboard-print-style/style.js"]) {
  const abs = path.join(ROOT, p);
  if (!fs.existsSync(abs)) {
    note(`${p}: missing`);
    continue;
  }
  const r = spawnSync(process.execPath, ["--check", abs], { encoding: "utf8" });
  if (r.status !== 0) note(`${p}: ${(r.stderr || "").split("\n")[0]}`);
}

// 3. manifest must declare exactly the skills present on disk, with usable tool schemas
let manifest = null;
try {
  manifest = JSON.parse(
    fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8").replace(/^\uFEFF/, ""),
  );
} catch (err) {
  note(`manifest.json: ${err.message}`);
}

if (manifest) {
  const declared = manifest.contributes.skills.map((s) => s.split("/")[1]).sort();
  const present = fs
    .readdirSync(path.join(ROOT, "skills"), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .filter((n) => fs.existsSync(path.join(ROOT, "skills", n, "SKILL.md")))
    .sort();
  if (declared.join() !== present.join()) {
    note(`manifest declares [${declared.join(", ")}] but skills/ has [${present.join(", ")}]`);
  }
  for (const t of manifest.contributes.agentTools) {
    if (!t.name || !t.description || !t.schema) {
      note(`agentTool "${t.name || "?"}" is missing name/description/schema`);
    }
  }
  for (const skill of manifest.contributes.skills) {
    if (!fs.existsSync(path.join(ROOT, skill))) note(`manifest skill path missing: ${skill}`);
  }
}

// 4. no machine-specific absolute paths in shipped text files
const TEXT = /\.(js|mjs|cjs|json|md|yaml|yml|py|txt|css)$/;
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
console.log(
  `✓ validate: ${files.length} files, ${manifest ? manifest.contributes.skills.length : 0} skills, 0 problems`,
);
