# article2media-pi

把 [threerocks/article2media](https://github.com/threerocks/article2media)（MIT）包装成 **PI-Desktop 插件**，并在 Windows 上对着真实稿件跑到出片，把踩过的坑回写成引擎里的自动拦截。

它本身不是新引擎：**11 个 skill 是上游的，着色的是包装层 + 一轮实战加固**（解析容错、渲染前自检、配音重试、跨平台路径）。如果你只想要上游原始能力，请直接装上游；如果你在 Windows 上被 BOM、中文路径、静默回退的音色、渲到一半才发现溢出折腾过，这里的补丁是现成的。

想先看它解决什么、适合谁、实测数字 → [docs/PROJECT.md](docs/PROJECT.md)。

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

## 能力（11 个 skill / 10 个 agent 工具）

| 能力 | skill | 入口 | 注册工具 |
|---|---|---|---|
| 文章抓取（X 长文/网页/公众号/本地） | `article-fetch` | `fetch.mjs` | `a2m_fetch` |
| 视频转文字（抖音/YouTube/B站/本地） | `video-transcript` | `transcribe.mjs` | `a2m_transcribe` |
| 改写（总结）→ `content.json` | `article-rewrite` | `check.mjs` / `export.mjs` | `a2m_rewrite_check` / `a2m_rewrite_export` |
| 全文翻译 → `article.zh.md` | `article-translate` | `translate.mjs check` | `a2m_translate_check` |
| 长图（总结版 / 原文一字不改版） | `long-image` | `long.mjs` | `a2m_long_image` |
| 卡片（3:4 / 4:5 / 1:1 / 9:16） | `image-cards` | `cards.mjs` | `a2m_cards` |
| 公众号排版 | `wechat-layout` | `wechat.mjs` | `a2m_wechat` |
| 口播视频（1080×1920） | `explainer-video` | `video.mjs` | — |
| 白板论证 | `logic-whiteboard` | — | — |
| 漫画 | `article-comic` | — | — |
| 总入口 + 字体 + 体检 | `article2media` | `fonts.mjs` / `doctor.mjs` | `a2m_fonts` / `a2m_doctor` |

各能力的完整用法见对应 `skills/<name>/SKILL.md`（上游文档，逐条写了输入、产物和自检）。

## 安装

**方式一：直接放进插件目录**

```powershell
git clone https://github.com/huanpeng69-cmyk/article2media-pi.git
# 把整个目录放到 PI-Desktop 的插件目录下，目录名用 local.article2media
```

**方式二：打包成 `.piplug` 再安装**

```powershell
# 在 PI-Desktop 里对仓库目录执行 PluginCheck 校验，再用 PluginPack 打包
```

装完先跑一次环境体检：

```powershell
node skills\article2media\engine\scripts\doctor.mjs
```

## 环境要求

| 项 | 说明 |
|---|---|
| Node | 22+（开发机 v24，`node --check` 全绿） |
| 浏览器 | Chrome 或 Chromium；默认取 `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` |
| 出图 | 无需联网；字体可先用 `a2m_fonts` 下到本地缓存（约 65MB） |
| 本地识别（可选） | faster-whisper / whisper，需自行准备 venv |
| 配音（可选） | `uv` + `edge-tts`，或本地 VoxCPM2 |
| ffmpeg（可选） | 出片、抽帧、混音 |

## 环境变量

包装层（`main.js`）读这些，不设就用默认值：

| 变量 | 作用 | 默认 |
|---|---|---|
| `A2M_NODE` | 指定 node 可执行文件 | `node` |
| `A2M_CHROME` | 指定 Chromium 内核浏览器 | Windows Edge 路径 |
| `A2M_ASR_PYTHON` | 本地语音识别用的 python | 空（走系统 python） |
| `A2M_ASR_MODEL` | Whisper 模型 | `deepdml/faster-whisper-large-v3-turbo-ct2` |
| `A2M_TOOL_BIN` | 额外加入 PATH 的 bin 目录 | 空 |
| `A2M_HF_HOME` | HuggingFace 缓存目录 | `~/.cache/huggingface` |

子进程另外固定拿到 `ARTICLE2MEDIA_ENGINE`（插件内共享引擎路径）、`PYTHONUTF8=1`，以及你设置的 `A2M_*` 对应值。**仓库里没有任何本机绝对路径**：`A2M_ASR_PYTHON` / `A2M_TOOL_BIN` 没设就不注入，新克隆不会指向别人的 venv。

## 这一轮加固了什么（2.3.2）

改动都在 `skills/article2media/engine/scripts/`，每条都对应一次真实的返工。

**1. `video.json` 带 BOM 直接解析失败 → 解析前剥离**（`video.mjs`）
Windows 编辑器与 PowerShell 5.1 的 `utf8` 会写 BOM，`JSON.parse` 报 `Unexpected token '\uFEFF'`。`load()` / `loadContent()` 统一 `replace(/^\uFEFF/, '')`。

**2. 竖屏画面溢出不报错，渲完才发现 → check 阶段按块数预警**（`video.mjs`）
按 `stats` 的块数（标题/备注/条目/长前后缀各算一块）和 `checklist` 的块数估算高度，超过阈值就提示"可能超出底部安全区"，并给出修法顺序：删块 → 缩短前后缀 → 换紧凑场景（`stats` 换 `number`）。

**3. 音色写错形态会静默回退默认音色 → check 与运行前都拦**（`video.mjs`）
`"voice": "xiaoxiao"`（字符串）原本会让 `v.voice?.id` 变 `undefined`，一声不响地用默认音色出完整条片子。现在 `check` 会对"字符串写法"和"音色不在音色库"各出一条预警，渲染前还会打印自检摘要（cue 不在口播里、字数偏短/偏长、画面偏高、音色问题、换音色要清 `voice/chunks`）。

**4. edge-tts 偶发失败整轮作废 → 3 次退避重试**（`lib/video/voice.mjs`）
`NoAudioReceived`、单音色服务端故障、瞬时网络抖动都会让合成直接抛错。现在失败后 4s、8s 各重试一次，仍失败才报错，并在错误信息里点明"可换音色或稍后再试"。

**5. 中文路径在 Python 子进程里变乱码 → 统一 `PYTHONUTF8=1`**（`voice.mjs`、`main.js`）
Windows 下 Python 管道输出默认 GBK，含中文的路径在 JSON 里变 mojibake，写文件时目录不存在（`ENOENT`）。

**6. 包装层去掉本机硬编码**（`main.js`）
`D:\...\venv\Scripts\python.exe` 之类的默认值改为空值 + 环境变量注入；`HF_HOME` 用 `os.homedir()`，不再依赖 `USERPROFILE`（非 Windows 也能加载）。版本号 2.3.1 → 2.3.2。

## 目录

```
manifest.json              插件清单：11 个 skill + 10 个 agent 工具
main.js                    包装层：把入口脚本注册成工具，注入引擎与环境变量
skills/                    上游 11 个 skill（含共享引擎 skills/article2media/engine）
scripts/validate.mjs       仓库自检：语法、JSON、manifest 与 skills 一致性、本机路径泄漏
docs/PROJECT.md            项目介绍：解决什么、适合谁、实测数字
docs/preview/              截图（README 里引用的六张）
examples/demo-video.json   可跑的口播视频样例（5 镜 / 30 秒）
docs/TECHNIQUES.md         口播视频流水线踩坑库（现象 → 根因 → 修复 → 状态）
docs/VIDEO-ENGINES.md      两套讲解视频引擎的分工、边界与同框合成流程
extras/whiteboard-print-style/  白板引擎的"版画风"样式覆盖
examples/                  示例与用法
```

## 文档

- [docs/TECHNIQUES.md](docs/TECHNIQUES.md) — 音频、JSON 编辑、Windows 工具链；每条都要求"能回溯到具体案例"。
- [docs/VIDEO-ENGINES.md](docs/VIDEO-ENGINES.md) — 什么时候用模板引擎、什么时候用手绘引擎，以及把 article2media 成片抽帧嵌进白板页面的同框流程（含 6 个实测坑）。
- [extras/whiteboard-print-style/README.md](extras/whiteboard-print-style/README.md) — 版画风样式：纸张纤维 + 霉斑噪点 + 暖纸底色，替换白板引擎的 `styles/print/style.js` 即生效。
- [docs/PROJECT.md](docs/PROJECT.md) — 项目介绍：定位、能力地图、三条常用组合、实测数据与边界。
- [examples/README.md](examples/README.md) — 可直接跑的最小样例，以及 upstream 自带的改写稿素材。

## 自检

```powershell
node --check main.js
node scripts\validate.mjs
# ✓ validate: 185 files, 11 skills, 0 problems
```

`validate.mjs` 查四件事：所有 JSON 能解析（容忍 BOM）、入口脚本通过 `node --check`、`manifest.json` 声明的 skill 与 `skills/` 目录完全对应、仓库内没有本机绝对路径。改动后跑一次再提交；要在 GitHub Actions 里跑同一套检查，需要先给 `gh` 授权 `workflow` scope（`gh auth refresh -s workflow`）。

## 已知边界

- 模板引擎表达力有限：复杂因果关系画不出来，这类内容走 `docs/VIDEO-ENGINES.md` 里判据的 whiteboard 路径。
- `check` 只做静态检查（cue/字数/安全区/音色），**不出图**；画面是否真的好看仍要人眼看。
- 视频转文字、配音、AI 插画/漫画都依赖外部工具或凭据，缺了会明确报错，不会静默降级。

## 许可

包装层与加固补丁：MIT（见 [LICENSE](LICENSE)）。
`skills/` 本体：MIT，版权归 [threerocks](https://github.com/threerocks) 所有；`extras/` 的样式覆盖基于 sitor-ai/frametell 引擎的样式约定。详见 [NOTICE.md](NOTICE.md)。
