<!-- 本文件为 article2media-pi 开源版文档，路径已脱敏为占位符（<workspace> / <venv> / <插件> / <skill>）。 -->

# article2media 技巧库（Windows · 口播视频流水线）

**收录规则**：只收真实跑通、带数字、能回溯到具体案例的条目。每条四要素：现象 → 根因 → 修复 → 状态。
**状态标记**：✅ 引擎已修（下次自动拦住） · ⚠️ 流程护栏（人执行） · 🔧 变通方案 · 📌 待验证
**适用**：article2media 插件 + explainer-video 引擎，Windows 桌面环境。
**更新**：2026-11-18（港卡视频端到端案例后）。新增条目照这个格式写，写不出版现象数字的不要进来。

---

## A. video.json 脚本编写

**A1 · cue 必须是本镜头口播的子串** ✅
现象：首版 video.json 有 20 条 `⚠ cue 不在口播里` 警告（items 的 cue 写了画面上要说的词，但口播里说的是另一套话）。
根因：cue 的作用是把画面元素出现时间对齐到"口播说到这个词的时刻"；cue 不在口播里就退化成按时间估算，画面和声音错位。
修复：每个 cue 的词逐字出现在同镜头 lines 里；改完跑 check 到 0 条 cue 警告。引擎 check 已能预警（不会拦，只提示）。

**A2 · 口播字数 220–330（成片 50–80 秒）** ⚠️
现象：首版口播 83 字 → 预估 29 秒，太短留不住人；扩到 237 字 → 65.7 秒，刚好。
根因：短视频完播靠"信息密度 × 时长"，29 秒讲不完 8 个要点。
护栏：check 有 `口播只有 N 字，偏短` / `超过 90 秒` 两条软警告，写脚本时目标 220–330 字。

**A3 · 竖屏 1080×1920 底部安全区是硬约束** ✅（check 已加超高启发式）
现象：stats 镜头 title+3 项+note 超出安全区 67/119/346/400px；3 项无标题也溢出 39px；2 项长后缀（"元免手续费"）仍溢 37/89px。
根因：安全区 x 60–936、y 240–1324，stats 纵向堆块数多就顶穿。
护栏（check 启发式的依据，块数=标题1+备注1+每项1+长前后缀每项再+1）：stats ≥3 块、checklist ≥5 块会预警。
经验：溢出的修法排序 = **删块（note→title→items）> 缩短前后缀 > 换紧凑场景（stats→number）**。本次最终解法就是 fundin 从 stats 三改 number。

**A4 · JSON 文件编辑：整文件重写优先于行级编辑** ⚠️
现象：video.json（140 行）做行级小改共 4 次破坏结构（丢尾逗号、重复 `]`、丢 `}`、重复行），每次都靠 JSON.parse 报错定位。
根因：行号随编辑漂移 + JSON 语法对逗号/括号敏感，小范围编辑容易只改到一半。
护栏：≤50 行的小改动用行级编辑没问题；**100+ 行的脚本文件，直接整文件重写**，改完立即 `node -e "JSON.parse(...)"` 验。

---

## B. 配音（voice）

**B1 · video.json 的 voice 必须写对象 `{ "id": "..." }`** ✅
现象：写字符串 `"xiaoxiao"` 时引擎静默回落默认音色（云希），白渲了一整轮"没换音色"的成片（65.7s 全浪费）。
根因：`doVoice` 原来只读 `v.voice?.id`，字符串形态该值是 undefined。
修复：引擎已改——doVoice 兼容字符串；check 增加"字符串写法"+"音色不在库"两条预警。

**B2 · 换音色 / 改口播前先清 `video/voice/chunks` 缓存** ⚠️
现象：改 voice 后重跑 make，`narration.wav` 被重新拼接但可能复用旧缓存段；不确定音色是否真的切了。
根因：缓存 key=voice+模型+文本+seed，机制上该重录的会重录，但**验证"是否真的换了"没有快捷手段**，只有清掉 chunks 逼它全量重合成才 100% 确定。
护栏：改音色 → `Remove-Item video\voice\chunks -Recurse` → make。成本 1 分钟，省一轮排查。

**B3 · edge-tts 按"单个音色"服务端故障** ✅（引擎已加 3 次重试）+🔧（探测脚本）
现象：晓晓（Xiaoxiao）持续 `NoAudioReceived` 约 1 小时，同期云希、云扬都正常——不是网络故障，是微软对特定音色的服务端问题。短间隔重试（4s×3）无效。
根因：edge-tts 走微软公开无鉴权接口，单音色可独立降级。
 修复/变通：引擎 runEdge 已内置 3 次重试（兜偶发）；**整晚故障**用探测脚本（本次存在 `out\<任务id>\voice-samples\probe_xiaoxiao2.ps1`：25s 间隔试该音色，恢复即写 `probe_ok.flag`，最多约 2 小时），恢复后重跑 make；换可用音色（云扬/云健）是立刻能出的备选。

**B4 · 配音质检"识别错字率高"在数字段落是常态** ⚠️
现象：含"五万/两千/一百二"的段落 ASR 错字率 25–33%，连续几轮都报 2-3 段 ⚠，但听感没问题。
根因：edge-tts 数字读法（"五万美元"）和 whisper 听写（"5万美刀"类）不对齐，属同源假阳性。
护栏：这类 ⚠ 不返工，交付前抽听 10 秒确认即可；**真问题**（吞字、破音、截断）质检会写不同关键词，那些才要重录。

---

## C. Windows 工具链

**C1 · Python 子进程中文路径必须 PYTHONUTF8=1** ✅
现象：Node spawn Python 写文件报 `ENOENT`，路径显示成 `%E6%88%91...`/乱码（"我的项目"变字节垃圾）。
根因：Windows 上 Python 管道输出默认 GBK，Node 按 UTF-8 读 → 含中文的路径在 JSON 里变 mojibake，写文件时目录不存在。
修复：voice.mjs 的 runAsr spawn 和插件 main.js 的 runNode env 都加了 `PYTHONUTF8: "1"`。

**C2 · 输出目录名保持短** 🔧
现象：`a2m-work\article2media-out\x-...` 层级深，改名 `out` 后路径从 127 字符降到 113。
根因：本次真正根因是 C1；短路径是纵深防御（Windows MAX_PATH 260 上限）。
变通：a2m-work 下的产出目录一律用短名（out、in、tmp）。

**C3 · Windows 编辑器存的文件带 UTF-8 BOM，JSON.parse 直接崩** ✅
现象：PowerShell `Set-Content -Encoding utf8` 写出的 bad-video.json 带 BOM，引擎 check 直接 `Unexpected token '﻿'`。
根因：PS 5.1 的 utf8 = 带 BOM；记事本等编辑器也默认带 BOM。
修复：引擎 `load()`/`loadContent()` 解析前 `.replace(/^\uFEFF/, '')`。

**C4 · 命令内联中文参数会被 PowerShell 编码截断** ⚠️
现象：带中文的长 PowerShell 命令反复出现参数断裂（`-ArgumentList` 串被截、`$null` 变 `\`）；同一段逻辑改写成功/失败不稳定。
根因：命令行参数经 shell 编码转换，中文 + 引号嵌套时丢失。
护栏：**中文内容进文件（脚本/JSON/ps1），命令行只传路径**；复杂 PowerShell 逻辑用 Write 工具落 .ps1 再 Start-Process，别内联。

**C5 · 离线环境跑 edge-tts / whisper** ⚠️
现象：edge-tts 装进 `uv` 缓存后 `uv run --offline --no-project --with edge-tts` 可复现；whisper 模型（deepdml/faster-whisper-large-v3-turbo-ct2，~1.5GB）放 HF_HOME，运行时带 `HF_HUB_OFFLINE=1`。
根因：首次联网装/下模型，之后全离线，省 1.5GB 重复下载和模型拉不动的假故障。
护栏：make 的环境变量五件套（每次成功都靠它）：
```
ARTICLE2MEDIA_ENGINE / ARTICLE2MEDIA_CHROME(Edge) / ARTICLE2MEDIA_ASR_PYTHON(<venv>) /
ARTICLE2MEDIA_ASR_MODEL / HF_HOME(%USERPROFILE%\.cache\huggingface) + PYTHONUTF8=1
```

---

## D. 渲染与验收节奏

**D1 · 一轮 make ≈ 5 分钟（1971 帧 250s），所有预检必须在 check 阶段做完** ⚠️
现象：本次 4 轮超高返工 = 白烧 ~20 分钟；加固后 check（1 秒）能拦住 A1/A3/B1 三类。
护栏：顺序铁律 = `check 全绿 → （换音色先清缓存）→ make → 只处理 review.json 里新出现的 ⚠`。

**D2 · make 的退出码只看硬失败，⚠ 要逐行过** ⚠️
现象：`make exit 0` 仍可能有配音质检 ⚠、静止偏长 ⚠ 在输出里。
护栏：交付前扫一遍 make 输出的 ✗/⚠ 行；`video/bento/review.json` 是机读全量。

**D3 · 改文本只重录受影响段，改主题/布局只重渲染** ⚠️
现象：改口播后 make 只重合成变了字的那几段（配音 355s 里大部分是渲染）；纯换主题不动配音。
护栏：想快，就**文本归文本、视觉归视觉**分开改，别一次全动。

**D4 · 「字幕丢帧」误报：绝对能量比不过短句** ✅（引擎已修：改按字宽归一化）
现象：29 秒成片，审片报 `37 帧 / 787` 该有字幕却是空的（从 26.80s 起），`make` 退出码 1；重渲一次同样复现。
根因：`captionDropouts()` 拿整条片子的字幕带边缘能量中位数当基准，判据是 `能量 < 中位数 × 0.3`。末句「再动手」只有 3 字，实测 4.03；12 条字幕的中位数是 13.79（阈值 4.14）——画面完全正常，却必然被判空。同一帧按字归一化后是 1.34，和其它镜头 0.98–1.66 同一档。
修复：先按可见字数归一化再比（`能量 / 可见字数 < 每字中位数 × 0.3`），保留"绝对能量 < 0.5 就返回 null（量不出来）"的原守卫。
验证：原成片 37 → 0 帧；把 13.0–13.5s 的字幕带涂成纯白后仍精确报出 16 帧（13.00–13.50s），灵敏度没丢。

---

## 渲染前清单（引擎已内置：`check` 结尾会打印"渲染前自查"，只列本次脚本真命中的项）

引擎现在会按脚本内容动态列出：
1. cue 不在口播里（A1）
2. 字数不在 220–330（A2）
3. 镜头画面偏高、大概率溢出安全区（A3）
4. voice 写法/音色可解析性有问题（B1）
5. 本次音色提示：与上一版不同就先清 `video\voice\chunks`（B2）

清单外仍需人工确认的两条：
- `make` 退出码只看硬失败，输出里的 ⚠ 要逐行过（D2）
- 渲染只处理本次新出现的 ⚠，不返工历史假阳性（B4）

## 本案例存档

- 案例：港卡办理指南（X 长文 → 65.7s 竖屏口播）
- 产出：`a2m-work\out\<case>\`（`video\video.json` 脚本、`video\bento\` 成片封面字幕、`voice-samples\` 音色试听与探测脚本）
- 本地音色库：`a2m-work\voices\catalog.json`（xiaoxiao/yunyang/yunjian，edge-tts 透传，需 env `ARTICLE2MEDIA_VOICES` 指向它）
