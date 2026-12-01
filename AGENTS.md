# AGENTS.md · 内容助手（article2media skills）

给在这个仓库里干活的 agent 的说明书。这台机器上不需要装任何依赖管理：**全部是 Node 脚本，直接 `node` 跑**。

## 这是什么

11 个 skill + 一个共享渲染引擎，把中文文章/视频做成可发布的形态：长图、小红书卡片、公众号图文、竖屏口播视频、白板论证、漫画。

- `skills/<name>/SKILL.md` —— 能力说明书（frontmatter 里的 `description` 说明何时该用）。**动手前先读对应那一份**，里面有输入字段、产物路径和自检项。
- `skills/<name>/scripts/*.mjs` —— 入口脚本。没有 CLI 框架，`node <脚本>` 就是全部用法。
- `skills/article2media/engine/` —— 共享引擎。其余 skill 的脚本会自动向上找 `../../article2media/engine/scripts/`，所以 **11 个目录必须平级放在同一个 skills 目录里**。

## 三条硬规则

1. **先 check，再 make**。凡是支持 `check` 的能力（改写、视频），先把 JSON 喂给 `check`，把 ⚠ 逐条改掉再渲染。`make` 的退出码只看硬失败，溢出/错位这类问题不会让它失败。
2. **中文进文件，命令行只传路径**。PowerShell 里内联中文长参数会被编码截断。
3. **JSON 整文件重写优先于行级小改**。100 行以上的脚本文件做行编辑容易破坏结构；改完立刻 `JSON.parse` 验一遍。

## 常用命令（在仓库根目录执行）

```powershell
# 环境体检：Node / Chrome / 字体 / ASR / 出图能力
node skills\article2media\engine\scripts\doctor.mjs

# 抓文章（X 长文、网页、公众号、本地文件）→ article.md
node skills\article-fetch\scripts\fetch.mjs <url|文件>

# 视频转逐字稿（链接 / 本地音视频 / .srt .vtt）→ article.md
node skills\video-transcript\scripts\transcribe.mjs <来源>

# 校验改写稿（加 --ratio 3:4 连卡片一起查）
node skills\article-rewrite\scripts\check.mjs <content.json> [--ratio 3:4]

# 改写稿 → 文章（rewrite.md + 图表图片）
node skills\article-rewrite\scripts\export.mjs <content.json> [--theme 名称] [--out 目录]

# 翻译检查（源与译文块数逐块对齐）
node skills\article-translate\scripts\translate.mjs check <article.md> <article.zh.md>

# 长图：改写稿 → 总结长图；文章 → 一字不改原文长图
node skills\long-image\scripts\long.mjs <content.json|article.md> [--theme 名称|all] [--wide] [--out 目录]

# 卡片：3:4 / 4:5 / 1:1 / 9:16
node skills\image-cards\scripts\cards.mjs <content.json|article.md> [--ratio 3:4] [--out 目录]

# 公众号排版（产出可粘贴 HTML + 2.35:1 头图 + 1:1 封面）
node skills\wechat-layout\scripts\wechat.mjs <article.md|article.zh.md|rewrite.md> [--theme 名称]

# 口播视频：先 check，再 make
node skills\explainer-video\scripts\video.mjs check examples\demo-video.json
node skills\explainer-video\scripts\video.mjs make  examples\demo-video.json

# 字体预下载（约 65MB，之后出图不联网）
node skills\article2media\scripts\fonts.mjs [--mirror 主机]
```

## 产出放哪

每个能力默认写到自己脚本所在 skill 的兄弟目录或 `--out` 指定的目录；**优先用 `--out` 明确指定到工作目录**，别让产物散落在 skills/ 里。示例：`--out .\out\长图`。

## 环境变量（都不是必须的）

| 变量 | 作用 |
|---|---|
| `ARTICLE2MEDIA_ENGINE` | 共享引擎路径；只有 skills 目录被打散时才需要 |
| `ARTICLE2MEDIA_CHROME` | 指定 Chromium 内核浏览器（默认找 Edge / Chrome） |
| `ARTICLE2MEDIA_FONTS` | `remote` = 出图时联网取字体（默认优先本地缓存） |
| `ARTICLE2MEDIA_CACHE` | 渲染缓存目录 |
| `ARTICLE2MEDIA_VOICES` | 个人音色库目录（默认在用户目录下） |
| `ARTICLE2MEDIA_ASR_PYTHON` | 本地 Whisper 用的 python |
| `ARTICLE2MEDIA_ASR_MODEL` | Whisper 模型名 |
| `HF_HOME` | HuggingFace 模型缓存 |
| `PYTHONUTF8=1` | Windows 上跑 Python 子进程时设；引擎内部已给配音链路设好 |
| `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `GEMINI_API_KEY` | 只有 AI 插画 / 漫画需要 |

## 缺能力时怎么回话

缺浏览器、缺 ffmpeg、缺 ASR、没有出图 key —— 这些都是**可选能力**：相关能力会明确报错或降级，其余能力照常。先跑 `doctor` 看清缺什么，再告诉用户"这项需要装什么"，不要假装跑通。

`check` 报的 ⚠ 不是建议：逐条改掉，别靠重复渲染试运气。
