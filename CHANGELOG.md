# CHANGELOG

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
