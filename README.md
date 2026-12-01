# 内容加工厂 · content-factory

把一篇文章（或一条视频）变成能直接发布的东西：**长图、小红书卡片、公众号图文、竖屏口播视频、白板论证、漫画**。11 个 agent skill + 一个共享渲染引擎，纯 Node，跑在你自己机器上。

不绑定任何宿主：**Claude Code、Codex CLI、Cursor、PI-Desktop 都能用**，也可以完全不用 agent，直接敲命令。

> 引擎来自 [threerocks/article2media](https://github.com/threerocks/article2media)（MIT）。本项目做的是**打包方式 + Windows 实战加固**：解析容错、渲染前自检、配音重试、跨平台路径。

想先看它解决什么、适合谁、实测数字 → [docs/PROJECT.md](docs/PROJECT.md)。装不起来 → [docs/INSTALL.md](docs/INSTALL.md)。

```
article.md ──┬─→ 改写 content.json ─┬─→ 长图 ─┐
             │                     ├─→ 卡片 ─┤
             ├─→ 全文翻译 ─────────┤         ├─→ 可直接发布
             ├─→ 公众号排版 ───────┤         │
             └─→ 口播视频 video.json ─→ make ─┘
```

## 截图

下面六张都是本仓库代码的真实产物（Windows + Edge 无头；示例稿件是仓库自带的 `skills/article-rewrite/examples/gallery.json`）。

**总结长图** — `long.mjs`：2 页，1080×9762，手机一屏往下读

![总结长图](docs/preview/01-long-image.jpg)

**小红书卡片组** — `cards.mjs --ratio 3:4`：11 张 1080×1440，附总览图与发帖文案

![卡片总览](docs/preview/02-cards-overview.jpg)

**公众号图文** — `export.mjs` → `wechat.mjs`：可粘贴 HTML + 头图，77 个正文块逐字校验通过

![公众号图文](docs/preview/03-wechat.png)

![公众号头图](docs/preview/04-wechat-cover.png)

**口播视频** — `video.mjs make`：29.4 秒 / 882 帧 / 1080×1920，审片自动出关键帧接触表（每格标了时间点和镜末）

![视频审片接触表](docs/preview/05-video-stills.jpg)

**白板版画风**（`extras/`）— 纸纹底 + 手绘框逐条出现

![版画风白板](docs/preview/06-whiteboard-print.jpg)

## 能力（11 个 skill）

| 能力 | skill | 入口命令 |
|---|---|---|
| 文章抓取（X 长文/网页/公众号/本地） | `article-fetch` | `fetch.mjs <url\|文件>` |
| 视频转文字（抖音/YouTube/B站/本地） | `video-transcript` | `transcribe.mjs <来源>` |
| 改写（总结）→ `content.json` | `article-rewrite` | `check.mjs` / `export.mjs` |
| 全文翻译 → `article.zh.md` | `article-translate` | `translate.mjs check <src> <dst>` |
| 长图（总结版 / 原文一字不改版） | `long-image` | `long.mjs <json\|md>` |
| 卡片（3:4 / 4:5 / 1:1 / 9:16） | `image-cards` | `cards.mjs <json\|md>` |
| 公众号排版 | `wechat-layout` | `wechat.mjs <md>` |
| 口播视频（1080×1920） | `explainer-video` | `video.mjs check\|make <json>` |
| 白板论证 | `logic-whiteboard` | `whiteboard.mjs` |
| 漫画 | `article-comic` | `comic.mjs` |
| 总入口 + 字体 + 体检 | `article2media` | `fonts.mjs` / `doctor.mjs` |

每个脚本都在 `skills/<name>/scripts/` 下，完整参数见对应 `skills/<name>/SKILL.md`（frontmatter 的 `description` 就是"何时该用我"的说明，宿主据此自动挑 skill）。

## 安装

```powershell
git clone https://github.com/huanpeng69-cmyk/content-factory.git
cd content-factory
node skills\article2media\engine\scripts\doctor.mjs   # 先体检
```

| 你的宿主 | 怎么接 |
|---|---|
| Claude Code / 支持 Agent Skills | `node scripts\install.mjs --to "$env:USERPROFILE\.claude\skills"` |
| Codex CLI | 在本仓库里干活即可（它读根目录的 `AGENTS.md`）；要装到别处用 `--to .\.agents\skills` 并在项目 `AGENTS.md` 里加一行指引 |
| Cursor / 其它 agent | 让它读 `AGENTS.md`，或同样装进 `.agents\skills` |
| 不用 agent | 直接 `node skills\<name>\scripts\<入口>.mjs <参数>` |

细节（含只装部分 skill、卸载、常见报错）见 [docs/INSTALL.md](docs/INSTALL.md)。

## 环境要求

| 项 | 说明 |
|---|---|
| Node | 22+（开发机 v24，`node --check` 全绿） |
| 浏览器 | Chrome 或 Chromium；默认取 `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` |
| 出图 | 无需联网；字体可先用 `fonts.mjs` 下到本地缓存（约 65MB） |
| 本地识别（可选） | faster-whisper / whisper，需自行准备 venv |
| 配音（可选） | `uv` + `edge-tts`，或本地 VoxCPM2 |
| ffmpeg（可选） | 出片、抽帧、混音 |

## 环境变量

全部可选，不设就用默认值或自动探测。

| 变量 | 作用 |
|---|---|
| `ARTICLE2MEDIA_ENGINE` | 共享引擎路径；只有 skills 目录被打散时才需要 |
| `ARTICLE2MEDIA_CHROME` | 指定 Chromium 内核浏览器 |
| `ARTICLE2MEDIA_FONTS` | `remote` = 出图时联网取字体（默认优先本地缓存） |
| `ARTICLE2MEDIA_FONT_MIRROR` | 字体镜像主机（等价 `fonts.mjs --mirror`） |
| `ARTICLE2MEDIA_CACHE` | 渲染缓存目录 |
| `ARTICLE2MEDIA_CONFIG` | 出图服务配置（默认 `~/.config/article2media/config.json`） |
| `ARTICLE2MEDIA_VOICES` | 个人音色库目录 |
| `ARTICLE2MEDIA_ASR_PYTHON` | 本地 Whisper 用的 python |
| `ARTICLE2MEDIA_ASR_MODEL` | Whisper 模型名 |
| `HF_HOME` | HuggingFace 模型缓存 |
| `PYTHONUTF8=1` | Windows 下跑 Python 子进程时设；配音链路内部已自动加上 |
| `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `GEMINI_API_KEY` | 只有 AI 插画 / 漫画需要 |

## 引擎加固清单（2.3.2 + 2.4.1）

改动都在 `skills/article2media/engine/scripts/`，每条都对应一次真实的返工。

**1. `video.json` 带 BOM 直接解析失败 → 解析前剥离**（`video.mjs`）
Windows 编辑器与 PowerShell 5.1 的 `utf8` 会写 BOM，`JSON.parse` 报 `Unexpected token '\uFEFF'`。`load()` / `loadContent()` 统一 `replace(/^\uFEFF/, '')`。

**2. 竖屏画面溢出不报错，渲完才发现 → check 阶段按块数预警**（`video.mjs`）
按 `stats` 的块数（标题/备注/条目/长前后缀各算一块）和 `checklist` 的块数估算高度，超过阈值就提示"可能超出底部安全区"，并给出修法顺序：删块 → 缩短前后缀 → 换紧凑场景（`stats` 换 `number`）。

**3. 音色写错形态会静默回退默认音色 → check 与运行前都拦**（`video.mjs`）
`"voice": "xiaoxiao"`（字符串）原本会让 `v.voice?.id` 变 `undefined`，一声不响地用默认音色出完整条片子。现在 `check` 会对"字符串写法"和"音色不在音色库"各出一条预警，渲染前还会打印自检摘要（cue 不在口播里、字数偏短/偏长、画面偏高、音色问题、换音色要清 `voice/chunks`）。

**4. edge-tts 偶发失败整轮作废 → 3 次退避重试**（`lib/video/voice.mjs`）
`NoAudioReceived`、单音色服务端故障、瞬时网络抖动都会让合成直接抛错。现在失败后 4s、8s 各重试一次，仍失败才报错，并在错误信息里点明"可换音色或稍后再试"。

**5. 中文路径在 Python 子进程里变乱码 → 统一 `PYTHONUTF8=1`**（`lib/video/voice.mjs`）
Windows 下 Python 管道输出默认 GBK，含中文的路径在 JSON 里变 mojibake，写文件时目录不存在（`ENOENT`）。配音链路 spawn 时固定带上这个变量。

**6. 短字幕被审片误判成"丢帧"，整条片子白跑 → 按字宽归一化**（`lib/video/render.mjs`，2.4.1）
`captionDropouts()` 用全片字幕带的边缘能量中位数当基准（`< 中位数 × 0.3` 判空）。短句的绝对能量天然低：3 字的「再动手」实测 4.03，而中位数是 13.79（阈值 4.14），画面明明正常却报 `37 帧 / 787` 并让 `make` 退出码 1。现在先按可见字数归一化再比；把字幕带人为涂白的 0.5 秒仍能精确抓出 16 帧。

> 2.4.0 之前这里还有一层 PI-Desktop 包装（`manifest.json` / `main.js`）。为了让 Codex 这类不认插件协议的宿主也能用，包装层已删除，能力全部落在 skill 本身：`AGENTS.md` 给 agent 看，`scripts/install.mjs` 负责装。

## 目录

```
AGENTS.md                  agent 说明书：规则、命令表、环境变量、缺能力怎么回话
README.md
docs/INSTALL.md            各宿主接入方式、卸载、常见报错
docs/PROJECT.md            项目介绍：定位、能力地图、实测数字
docs/preview/              截图（README 里引用的六张）
docs/TECHNIQUES.md         口播视频流水线踩坑库（现象 → 根因 → 修复 → 状态）
docs/VIDEO-ENGINES.md      两套讲解视频引擎的分工、边界与同框合成流程
skills/                    11 个 skill + 共享引擎 skills/article2media/engine
examples/                  可跑的最小样例（5 镜 30 秒视频、示例稿件）
extras/whiteboard-print-style/  白板引擎的"版画风"样式覆盖
scripts/install.mjs        把 skills 装进目标 skills 目录（link / copy）
scripts/validate.mjs       仓库自检
```

## 文档

- [docs/INSTALL.md](docs/INSTALL.md) — Claude Code / Codex / Cursor / 纯命令行的接入方式，卸载，常见报错对照表。
- [docs/PROJECT.md](docs/PROJECT.md) — 定位、能力地图、三条常用组合、实测数据与边界。
- [docs/TECHNIQUES.md](docs/TECHNIQUES.md) — 音频、JSON 编辑、Windows 工具链；每条都要求"能回溯到具体案例"。
- [docs/VIDEO-ENGINES.md](docs/VIDEO-ENGINES.md) — 什么时候用模板引擎、什么时候用手绘引擎，以及同框合成流程（含 6 个实测坑）。
- [extras/whiteboard-print-style/README.md](extras/whiteboard-print-style/README.md) — 版画风样式：纸张纤维 + 霉斑噪点 + 暖纸底色。
- [examples/README.md](examples/README.md) — 可直接跑的最小样例。

## 自检

```powershell
node scripts\validate.mjs
# ✓ validate: N files, 11 skills, 0 problems
```

查五件事：每个 `SKILL.md` 有 `name` / `description` frontmatter 且 name 与目录同名、每个 skill 的入口脚本能找到 `../../article2media/engine/scripts/`、所有 JSON 能解析（容忍 BOM）、入口与安装脚本通过 `node --check`、仓库内没有本机绝对路径。

## 已知边界

- 模板引擎表达力有限：复杂因果关系画不出来，这类内容走 `docs/VIDEO-ENGINES.md` 里判据的 whiteboard 路径。
- `check` 只做静态检查（cue/字数/安全区/音色），**不出图**；画面是否真的好看仍要人眼看。
- 视频转文字、配音、AI 插画/漫画都依赖外部工具或凭据，缺了会明确报错，不会静默降级。
- 宿主差异：只有支持 Agent Skills 的宿主会自动"按描述挑 skill"；Codex 这类靠 `AGENTS.md` 的宿主需要你在提示里点名，或让它先读 `AGENTS.md`。

## 许可

打包、安装脚本与加固补丁：MIT（见 [LICENSE](LICENSE)）。
`skills/` 本体：MIT，版权归 [threerocks](https://github.com/threerocks) 所有；`extras/` 的样式覆盖基于 sitor-ai/frametell 引擎的样式约定。详见 [NOTICE.md](NOTICE.md)。

## 致谢

感谢 [linux.do](https://linux.do/) 的佬友们 —— 社区里的交流与分享，是这套东西能被整理出来的底气。
