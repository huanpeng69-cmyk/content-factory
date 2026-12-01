# CHANGELOG

## 2.4.1 — 修审片假警报：字幕丢帧

- **根因**：`captionDropouts()`（`skills/article2media/engine/scripts/lib/video/render.mjs`）用整条片子的字幕带边缘能量中位数当基准，判据是 `能量 < 中位数 × 0.3`。短字幕的绝对能量天然低——末句「再动手」只有 3 字，实测 4.03，而 12 条字幕的中位数是 13.79（阈值 4.14）——画面完全正常却被判定为空，29 秒成片报 `37 帧 / 787`，`make` 退出码 1。
- **修复**：改为按可见字数归一化后比较（`能量 / 可见字数 < 每字中位数 × 0.3`），保留"绝对能量 < 0.5 返回 null（量不出来）"的原守卫。
- **验证**：同一成片 `37 帧 → 0 帧`，`make` 退出码 0、审片 10 项全绿；把 13.0–13.5s 的字幕带涂成纯白后仍精确报出 `16 帧（13.00–13.50s）`，真丢帧的灵敏度没有下降。
- 记录写入 `docs/TECHNIQUES.md` D4。

## 2.4.0 — 改名内容加工厂，脱离 PI-Desktop 插件形态

同一个仓库，换一种存在方式：从"某个宿主的插件"变成"任何 agent 都能装的 skill 包"。

- **项目改名**：内容加工厂（content-factory）。仓库从 `article2media-pi` 迁移，旧地址自动跳转。
- **删除包装层**：`manifest.json` / `main.js` 移除。插件协议是宿主私有的，Codex 这类不认它的宿主完全用不上；能力本来就都在 skill 里。
- **新增 `AGENTS.md`**：给 agent 的说明书——三条硬规则（先 check 再 make、中文进文件、JSON 整文件重写）、命令表、环境变量、缺能力时怎么回话。Codex CLI 与多数 agent 会自动读根目录的这份文件。
- **新增 `scripts/install.mjs`**：把 11 个 skill 装进任意 skills 目录，支持 junction/symlink 与复制两种模式、`--only` 选装、`--list` 看常见宿主目录。
- **新增 `docs/INSTALL.md`**：Claude Code / Codex / Cursor / 纯命令行的接入方式，卸载，以及常见报错对照表（含"找不到共享引擎"的处理）。
- **`scripts/validate.mjs` 重写**：改为校验 SKILL frontmatter（name / description、name 与目录同名）、各 skill 的 `../../article2media/engine/scripts/` 是否真的解析得到、全部 `.mjs` 通过 `node --check`、JSON 可解析、无本机路径。

引擎本身未改动，2.3.2 的加固全部保留（BOM 剥离、安全区预警、音色校验、edge-tts 重试、`PYTHONUTF8`）。

## 2.3.2 — Windows 实战加固

对着真实稿件跑到出片，把返工过的坑回写成引擎里的自动拦截。

### 引擎（`skills/article2media/engine/scripts/`）

- **JSON BOM 容错**：`video.mjs` 的 `load()` / `loadContent()` 解析前剥离 UTF-8 BOM。此前 Windows 编辑器 / PowerShell 5.1 `utf8` 写出的文件直接 `JSON.parse` 报 `Unexpected token '\uFEFF'`。
- **竖屏安全区预警**：`check` 里按块数评估 `stats`（标题 / 备注 / 每项 / 长前后缀各算一块）与 `checklist` 的高度，超阈值提示可能溢出底部安全区，并给出"删块 → 缩短前后缀 → 换 `number` 场景"的修法顺序。
- **音色校验**：`"voice"` 写成字符串时给预警（会静默回退默认音色）；音色不在音色库时也给预警。渲染前额外打印自检摘要：cue 不在口播里、字数偏短/偏长、画面偏高、音色问题、换音色需先清 `voice/chunks`。
- **edge-tts 重试**：合成失败后 4s、8s 各重试一次（共 3 次），仍失败才抛出，错误信息点明"可换音色或稍后再试"。原行为是一次失败整轮作废。
- **Python 子进程编码**：统一注入 `PYTHONUTF8=1`，修中文路径在 JSON 里变 mojibake 导致的 `ENOENT`。

### 包装层（`main.js`）

- 移除本机硬编码：`A2M_ASR_PYTHON` / `A2M_TOOL_BIN` 未设置时不再注入（原先默认指向作者机器的 `D:\...\venv`）。
- `HF_HOME` 默认改用 `os.homedir()`，不再依赖 `USERPROFILE`。
- 环境变量改为显式构造并在有值时注入，避免把空串传给子进程。

### 文档

- 新增 `docs/TECHNIQUES.md`（口播视频流水线踩坑库）与 `docs/VIDEO-ENGINES.md`（两套视频引擎分工与同框流程），已脱敏。
- 新增 `extras/whiteboard-print-style/`（版画风样式覆盖）；同时移除了该文件里一个未被调用、且 `node --check` 直接报错的死函数。
- 新增 `docs/PROJECT.md`（项目介绍：定位、能力地图、实测数字、边界）与 README 的截图区。
- 新增 `docs/preview/` 六张真实产物截图：长图、3:4 卡片总览、公众号图文与头图、口播视频审片接触表、版画风白板。
- 新增 `examples/demo-video.json`（5 镜 / 30 秒）与 `examples/README.md`：用来验证环境能否出片的最小样例。

## 2.3.1 — 初次包装

- 把 threerocks/article2media 的 11 个 skill 包装成 PI-Desktop 插件：注入 skill，把各能力入口脚本注册为 `a2m_*` agent 工具，渲染走本机 Edge（Chromium）。
