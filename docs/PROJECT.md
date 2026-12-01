# 项目介绍 · 内容加工厂

一句话：**一份中文原稿，长出可以直接发布的五种东西**——长图、小红书卡片、公众号图文、竖屏口播视频、白板/漫画，全部在本机跑，产出带自动验收。

它是一组 **agent skill**（11 个）+ 一个共享渲染引擎，不绑定宿主：Claude Code、Codex CLI、Cursor、PI-Desktop 都能用，也可以完全不用 agent，直接敲 `node` 命令。

## 它解决的是哪种麻烦

写内容的人手里通常不缺原稿，缺的是"发布形态"：

- 一篇 3000 字的文章，要在公众号发一遍、小红书切九张卡、再剪一条一分钟的竖屏视频。**同一份内容被手工改写四遍**，每次都可能改错数字。
- 图文排版工具、卡片工具、视频工具各自为政，中间靠复制粘贴和截图串起来；主题风格不统一，一条内容发出去像四个人做的。
- 出图/出片这类批量渲染，**失败点特别隐蔽**：字幕少了一帧、画面溢出安全区、音色静默回退了默认值——都是"跑完了、也生成了文件、但东西是错的"。

这个项目把这几件事收进一套 skill：抓取 → 改写 → 出图/出片，每一步都有 `check` 做静态验收，产物落盘可复查。

## 适合谁

- 一个人运营公众号 / 小红书 / 视频号，内容形态要一稿多发。
- 已经在用 Claude Code、Codex CLI 这类能跑命令的 agent，想让 agent 直接产出图片和成片，而不是只给建议。
- 需要"可验证"的产出：字数、块数、安全区、cue 是否落在口播里，都能被脚本拦住。

**不适合**：想要可视化编辑器、所见即所得拖拽的人（这是命令行 + JSON 的工作流）；以及需要团队协作、云端渲染、审批流的场景（这里全部是本机单机跑）。

## 能力地图

| 能力 | 输入 | 输出 | 自检 |
|---|---|---|---|
| 文章抓取 | 链接 / 本地文件 | `article.md`（带 front matter） | 正文块完整性 |
| 视频转文字 | 链接 / 音视频 / 字幕 | 逐字稿 `article.md` | 时间轴与分段 |
| 改写（总结） | `article.md` | `content.json` → `rewrite.md` | 字数、标题句式、图表字段 |
| 全文翻译 | `article.md` | `article.zh.md` | 块数结构逐块对齐 |
| 长图 | `content.json` / `article.md` | 1080 宽长图（多页） | 版面检查、末行孤字 |
| 卡片 | `content.json` / `article.md` | 3:4 / 4:5 / 1:1 / 9:16 卡片组 | 每卡字数、留白占比 |
| 公众号排版 | 文章 / 译文 / `rewrite.md` | 可粘贴 HTML + 头图 + 封面 | 正文块逐字一致校验 |
| 口播视频 | `video.json`（导演脚本） | 1080×1920 MP4 + 封面 + 审片图 | cue/字数/安全区/音色/语速/字幕 |
| 白板论证 | 文章 | 纵向论证长图 | 论证账本、来源清单 |
| 漫画 | 文章 | 分镜 + 成图 | 旁白与对白分离 |

## 三条常用组合

```
原文 ──改写──┬─→ 长图      （手机一屏读完）
             ├─→ 卡片组    （小红书 3:4 轮播）
             └─→ rewrite.md ─→ 公众号图文
原文 ──翻译──→ article.zh.md ─→ 公众号图文（外文搬运）
原文 ──导演脚本──→ video.json ─→ 竖屏口播视频
```

## 怎么被 agent 用起来

| 宿主 | 机制 | 装法 |
|---|---|---|
| Claude Code / 支持 Agent Skills | 读 `SKILL.md` frontmatter 自动挑 skill | `node scripts\install.mjs --to "$env:USERPROFILE\.claude\skills"` |
| Codex CLI | 读仓库根 `AGENTS.md`，按命令表执行 | 在本仓库里直接干活，或把 skills 装进项目的 `.agents\skills` |
| Cursor / 其它 | 读 `AGENTS.md` 或 `.cursor/rules` | 同上 |
| 纯命令行 | —— | `node skills\<name>\scripts\<入口>.mjs` |

**为什么不用插件形态**：插件协议是宿主私有的，换了宿主就作废。这里把能力全部留在 skill 里——`SKILL.md` 写"何时该用我"，`AGENTS.md` 写"怎么做"，`scripts/install.mjs` 负责装到任意 skills 目录。同一个仓库在 Codex 和 Claude Code 里跑的是同一份代码。

## 和上游的关系

`skills/` 是 [threerocks/article2media](https://github.com/threerocks/article2media)（MIT）的分发副本；本项目的增量是三块：

1. **引擎加固**：只在 `video.mjs` 与 `lib/video/voice.mjs` 两个文件里动手，见下方"实测数据"与根目录 [README](../README.md) 的加固清单。
2. **接入层**：`AGENTS.md`（给 agent 的规则与命令表）、`scripts/install.mjs`（装进任意 skills 目录）、`docs/INSTALL.md`（各宿主接入、卸载、报错对照）。
3. **文档与示例**：`docs/` 的踩坑库与双引擎手册，`extras/` 的版画风样式，`examples/` 的可跑 demo。

## 实测数据（截图同源）

以下数字都来自本仓库代码在 Windows + Edge 无头环境里的真实运行：

| 产物 | 命令 | 实测 |
|---|---|---|
| 长图 | `long.mjs …/gallery.json` | 2 页，1080×9762 与 1080×8628，版面 0 错误 |
| 卡片 | `cards.mjs … --ratio 3:4` | 11 张 1080×1440，含总览图与文案 |
| 公众号 | `export.mjs` → `wechat.mjs` | 77 个正文块逐字一致，14 张图表内嵌 |
| 口播视频 | `video.mjs make examples/demo-video.json` | 29.4 秒 / 882 帧 / 1080×1920，语速 4.21 字/秒 |

截图在 [preview/](preview/)：

| 图 | 是什么 | 怎么来的 |
|---|---|---|
| `01-long-image.jpg` | 总结长图首屏（editorial 主题） | `long.mjs` 真实渲染后裁首屏 |
| `02-cards-overview.jpg` | 11 张 3:4 卡片总览 | `cards.mjs --ratio 3:4` 的 overview |
| `03-wechat.png` | 公众号图文（含"复制到公众号"按钮） | `wechat.mjs` 产物 HTML 的无头截图 |
| `04-wechat-cover.png` | 公众号头图 2.35:1 | `wechat.mjs` 的 cover |
| `05-video-stills.jpg` | 口播视频的 13 个关键帧与审片标注 | `video.mjs make` 自动生成的 contact sheet |
| `06-whiteboard-print.jpg` | 白板引擎"版画风"逐条出现 | `extras/whiteboard-print-style` 的实测帧 |

## 边界

- **不生成流量**：这是排版与渲染工具，选题、判断、观点仍然靠人。
- **不替你写改写稿**：`content.json` 的结构化字段由 agent 按 SKILL.md 填写，脚本只校验。
- **视频不自动配 BGM、不自动剪辑素材**：只用你给的本地文件；没有就不加。
- **AI 插画/漫画需要外部出图能力**（Codex CLI 或 OpenAI / Gemini key），没有就退回纯排版，不报错。
- **宿主差异**：只有支持 Agent Skills 的宿主会自动"按描述挑 skill"；靠 `AGENTS.md` 的宿主需要你点名，或让它先读 `AGENTS.md`。
