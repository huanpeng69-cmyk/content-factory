# NOTICE · 来源与署名

## 1. 上游本体（`skills/`）

- 项目：[threerocks/article2media](https://github.com/threerocks/article2media)，许可证 MIT。
- 本仓库 `skills/` 下 11 个 skill（`article2media`、`article-fetch`、`video-transcript`、`article-rewrite`、`article-translate`、`long-image`、`image-cards`、`wechat-layout`、`explainer-video`、`logic-whiteboard`、`article-comic`）是该项目的分发副本，版权归 threerocks 所有。
- 副本中相对上游的改动仅限于本轮加固，集中在这两个文件：
  - `skills/article2media/engine/scripts/video.mjs` —— BOM 剥离、竖屏安全区高度启发式、音色写法/音色库校验、渲染前自检摘要、字符串形态的音色兼容。
  - `skills/article2media/engine/scripts/lib/video/voice.mjs` —— edge-tts 失败退避重试、Python 子进程 `PYTHONUTF8=1`。
- 其余文件与上游一致，未做静默改写。

## 2. 接入层（`AGENTS.md`、`scripts/install.mjs`、`scripts/validate.mjs`、`docs/INSTALL.md`）

- 由本仓库作者编写，MIT。作用是把这套 skill 装进任意宿主的 skills 目录、并提供 agent 可读的规则与命令表。
- 不含上游引擎代码，也不修改上游算法。
- 2.4.0 之前曾以 PI-Desktop 插件形态分发（`manifest.json` / `main.js`）；为让不认插件协议的宿主（如 Codex CLI）也能用，该层已移除，历史提交里仍可查到。

## 3. `docs/`

- `TECHNIQUES.md`、`VIDEO-ENGINES.md` 为本仓库作者的实战记录，MIT。
- 已脱敏：本机绝对路径替换为 `<workspace>` / `<venv>` / `%USERPROFILE%` 等占位符，案例 ID 替换为 `<case>`。

## 4. `extras/whiteboard-print-style/style.js`

- 为 [sitor-ai/frametell](https://github.com/sitor-ai/frametell) 白板引擎编写的**样式覆盖**（`window.STYLE` 的 palette 与 background 两层），不是引擎源码的副本。
- 用法是把文件放到该引擎的 `engine/styles/print/style.js`，项目中以 `style: 'print'` 启用。
- 若你使用的引擎版本或分支采用其它许可证，以该引擎的许可证为准；本文件仅声明本仓库作者的改动部分。

## 5. 示例内容

`examples/` 与 `skills/article-rewrite/examples/` 下的示例文章、改写稿与视频脚本仅用于测试，版权归原作者。
