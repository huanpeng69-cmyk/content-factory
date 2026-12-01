# 安装与接入

内容加工厂是**一组 skill + 一个共享引擎**，没有服务端、没有数据库、没有 npm 依赖。选一种接入方式即可。

约定一句话：**11 个 skill 目录必须平级放在同一个 skills 目录里**。各 skill 的入口脚本会向上找 `../../article2media/engine/scripts/`，放散了就找不到引擎（那时只能用 `ARTICLE2MEDIA_ENGINE` 指路径救回来）。

## 0. 先克隆

```powershell
git clone https://github.com/huanpeng69-cmyk/content-factory.git
cd content-factory
node skills\article2media\engine\scripts\doctor.mjs
```

最后一行是环境体检：报告 Node、浏览器、字体、ASR、出图能力的可用状态。

## 1. Claude Code / 支持 Agent Skills 的宿主

宿主会读 `skills/<name>/SKILL.md` 的 frontmatter（`name`、`description`），据此决定何时调用。装法：

```powershell
node scripts\install.mjs --to "$env:USERPROFILE\.claude\skills"
node scripts\install.mjs --to .\.claude\skills --mode copy
```

第一条是用户级（所有项目都能用，默认 junction / symlink，改仓库里的 skill 立即生效），第二条是项目级复制一份。只装其中几个见 `--only`：注意其余 skill 会找不到共享引擎。

## 2. Codex CLI / 通用 AGENTS.md 约定

Codex 读的是仓库根的 `AGENTS.md`，不会自动扫描 skills 目录。

**（a）就在这个仓库里干活**（推荐）：Codex 打开 `content-factory` 目录，读 `AGENTS.md` 拿到命令表，直接 `node skills\...` 调用。

**（b）在你的项目里用**：先在项目根跑一次安装脚本，把目标目录设成项目的 `.agents\skills`（`node <仓库路径>\scripts\install.mjs --to .agents\skills`），再在项目的 `AGENTS.md` 里加一段指引：

```markdown
## 内容加工厂
渲染类任务用 .agents\skills 里的 skill，先读对应 SKILL.md：
- 长图 .agents\skills\long-image\SKILL.md
- 卡片 .agents\skills\image-cards\SKILL.md
- 公众号 .agents\skills\wechat-layout\SKILL.md
- 口播视频 .agents\skills\explainer-video\SKILL.md
规则：先 check 再 make；中文进文件、命令行只传路径。
```

## 3. Cursor / Windsurf / 其它 agent

同样两种：让 agent 读 `AGENTS.md`（多数工具会自动读根目录的 `AGENTS.md` 或 `.cursor/rules`），或把 skills 装进项目的 `.agents\skills` 目录。宿主没有自动加载机制也不影响：命令表就是普通的 `node` 命令，agent 照着跑即可。

## 4. 不用 agent，纯命令行

所有能力都是独立脚本，手敲也行：

```powershell
node skills\long-image\scripts\long.mjs article.md --theme editorial --out .\out\长图
node skills\image-cards\scripts\cards.mjs content.json --ratio 3:4 --out .\out\卡片
```

## 5. 卸载

link 模式删的只是链接本身，不会动仓库；copy 模式连目录一起删。示例：`Remove-Item "$env:USERPROFILE\.claude\skills\long-image"`。

## 可选能力各自的依赖

| 能力 | 需要 | 没有时 |
|---|---|---|
| 长图 / 卡片 / 公众号 | Node 22+、Chromium 内核浏览器 | 不能出图 |
| 字体 | 首次可联网取，或 `node skills\article2media\scripts\fonts.mjs` 预下（约 65MB） | 回退系统字体，版式会打折 |
| 视频转文字 | yt-dlp（链接）、Whisper（本地识别） | 只能吃平台字幕或 `.srt` / `.vtt` |
| 口播视频 | ffmpeg、`uv` + edge-tts（或本地 VoxCPM2） | 不能出片 |
| AI 插画 / 漫画 | Codex CLI 登录，或 `OPENAI_API_KEY` / `GEMINI_API_KEY` | 退回纯排版，不报错 |

## 常见报错

| 现象 | 原因 | 处理 |
|---|---|---|
| `✗ 找不到共享引擎 article2media/engine` | skills 没平级放，或只装了部分 skill | 装全套，或设 `ARTICLE2MEDIA_ENGINE=<仓库>\skills\article2media\engine` |
| `headless-launch` 失败 | 没有 Chromium 内核浏览器 | 装 Chrome / Edge，或设 `ARTICLE2MEDIA_CHROME=<可执行文件>` |
| 字体被回退 | 本地没缓存且连不上 Google Fonts | `fonts.mjs --mirror fonts.googleapis.cn` |
| `NoAudioReceived` | edge-tts 服务端抖动（引擎会自动重试 2 次） | 换音色，或稍后再跑 |
| `Unexpected token '\uFEFF'` | JSON 带 BOM（2.3.2 之前的引擎） | 用最新代码，已自动剥离 |
