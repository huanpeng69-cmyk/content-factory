"use strict";

/**
 * local.article2media - PI-Desktop plugin entry.
 *
 * Wraps the threerocks/article2media skills for PI-Desktop. The 11 skills are
 * injected via `contributes.skills`; this module registers each capability's
 * Node entry script as an agent tool (declared in manifest contributes.agentTools),
 * setting ARTICLE2MEDIA_ENGINE to the plugin's shared engine so the entry scripts
 * resolve correctly regardless of the working directory.
 */

const { spawn } = require("node:child_process");
const path = require("node:path");
const manifest = require("./manifest.json");

const ROOT = __dirname;
const NODE = process.env.A2M_NODE || "node";
const ENGINE = path.join(ROOT, "skills", "article2media", "engine");
const CHROME =
  process.env.A2M_CHROME ||
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const ASR_PYTHON = process.env.A2M_ASR_PYTHON || "";
const ASR_MODEL = process.env.A2M_ASR_MODEL || "deepdml/faster-whisper-large-v3-turbo-ct2";
const TOOL_BIN = process.env.A2M_TOOL_BIN || "";
const HF_HOME =
  process.env.A2M_HF_HOME ||
  path.join(require("node:os").homedir(), ".cache", "huggingface");

// entry script path for a capability's scripts/<file>.mjs
function entryScript(skill, file) {
  return path.join(ROOT, "skills", skill, "scripts", file);
}

// run one capability entry script, forwarding stdout/stderr
function runNode(scriptArgs) {
  return new Promise((resolve) => {
    const env = {
      ...process.env,
      ARTICLE2MEDIA_ENGINE: ENGINE,
      ARTICLE2MEDIA_CHROME: CHROME,
      ARTICLE2MEDIA_ASR_MODEL: ASR_MODEL,
      ARTICLE2MEDIA_YTDLP_REMOTE_EJS: "1",
      HF_HOME: HF_HOME,
      // Chinese paths inside Python child processes: without this Node reads GBK-piped
      // paths as UTF-8 and writes mojibake directories (ENOENT).
      PYTHONUTF8: "1",
    };
    // Optional machine-specific tools: only wire them in when the user set them, so a
    // fresh clone never points at someone else's virtualenv.
    if (ASR_PYTHON) env.ARTICLE2MEDIA_ASR_PYTHON = ASR_PYTHON;
    if (TOOL_BIN) env.PATH = `${TOOL_BIN}${path.delimiter}${process.env.PATH || ""}`;
    const child = spawn(NODE, scriptArgs, {
      cwd: process.cwd(),
      env,
      shell: false,
      windowsHide: true,
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("close", (code) => resolve({ code, stdout, stderr }));
  });
}

async function execute(name, args) {
  const a = args || {};
  let result;
  switch (name) {
    case "a2m_fetch":
      result = await runNode([
        entryScript("article-fetch", "fetch.mjs"),
        "--kind",
        "article",
        String(a.source || ""),
      ]);
      break;
    case "a2m_transcribe": {
      const scriptArgs = [entryScript("video-transcript", "transcribe.mjs"), String(a.source || "")];
      if (a.prompt) scriptArgs.push("--prompt", String(a.prompt));
      if (a.terms) scriptArgs.push("--terms", String(a.terms));
      result = await runNode(scriptArgs);
      break;
    }
    case "a2m_rewrite_check": {
      const scriptArgs = [entryScript("article-rewrite", "check.mjs"), String(a.path || "")];
      if (a.ratio) scriptArgs.push("--ratio", String(a.ratio));
      result = await runNode(scriptArgs);
      break;
    }
    case "a2m_rewrite_export":
      result = await runNode([
        entryScript("article-rewrite", "export.mjs"),
        String(a.path || ""),
      ]);
      break;
    case "a2m_translate_check":
      result = await runNode([
        entryScript("article-translate", "translate.mjs"),
        "check",
        String(a.src || ""),
        String(a.dst || ""),
      ]);
      break;
    case "a2m_long_image": {
      const scriptArgs = [entryScript("long-image", "long.mjs"), String(a.path || "")];
      if (a.theme) scriptArgs.push("--theme", String(a.theme));
      if (a.wide) scriptArgs.push("--wide");
      if (a.page) scriptArgs.push("--page", String(a.page));
      if (a.out) scriptArgs.push("--out", String(a.out));
      result = await runNode(scriptArgs);
      break;
    }
    case "a2m_cards": {
      const scriptArgs = [entryScript("image-cards", "cards.mjs"), String(a.path || "")];
      if (a.ratio) scriptArgs.push("--ratio", String(a.ratio));
      if (a.covers) scriptArgs.push("--covers");
      if (a.form) scriptArgs.push("--form", String(a.form));
      if (a.out) scriptArgs.push("--out", String(a.out));
      result = await runNode(scriptArgs);
      break;
    }
    case "a2m_wechat": {
      const scriptArgs = [entryScript("wechat-layout", "wechat.mjs"), String(a.path || "")];
      if (a.theme) scriptArgs.push("--theme", String(a.theme));
      if (a.title) scriptArgs.push("--title", String(a.title));
      if (a.digest) scriptArgs.push("--digest", String(a.digest));
      result = await runNode(scriptArgs);
      break;
    }
    case "a2m_fonts": {
      const scriptArgs = [entryScript("article2media", "fonts.mjs")];
      if (a.mirror) scriptArgs.push("--mirror", String(a.mirror));
      result = await runNode(scriptArgs);
      break;
    }
    case "a2m_doctor":
      result = await runNode([path.join(ENGINE, "scripts", "doctor.mjs")]);
      break;
    default:
      return { ok: false, error: `unknown tool ${name}` };
  }
  return { ok: result.code === 0, code: result.code, stdout: result.stdout, stderr: result.stderr };
}

async function onLoad() {
  const registered = [];
  try {
    for (const tool of manifest.contributes.agentTools) {
      await pi.agent.registerTool({ ...tool, execute: (args) => execute(tool.name, args) });
      registered.push(tool.name);
    }
  } catch (error) {
    for (const name of registered.reverse()) {
      try { await pi.agent.unregisterTool(name); } catch { /* best-effort */ }
    }
    throw error;
  }
}

async function onUnload() {
  for (const tool of manifest.contributes.agentTools) {
    try { await pi.agent.unregisterTool(tool.name); } catch { /* already gone */ }
  }
}

module.exports = { onLoad, onUnload };