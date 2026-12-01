<!-- 本文件为 article2media-pi 开源版文档，路径已脱敏为占位符（<workspace> / <venv> / <插件> / <skill>）。 -->

# 两套讲解视频引擎 · 分工与同框手册

**结论先行**：两个引擎**能真正同框**（2026-11-24 已实测出片）。结合方式不是"拼渲染器"，而是 **article2media 的成片抽帧 → 当作素材嵌进 whiteboard 页面播放**。

```
     article.md（原文 / 译文 / 逐字稿）
        │                    │
        │  结构化段落         │  机制段落
        ▼                    ▼
  article2media ──抽帧──► assets/clips/<name>/f000.jpg…
        │                    │  P.clip() 嵌进画面
        │                    ▼
        │            whiteboard-teacher-video（手绘批注叠加）
        │                    │
        └──── 可单独出片 ────┴──► 同框成片（结构化画面 + 手绘解释）
```

三种用法，按内容需要选：**① 各出各片**（分工）· **② 同框合成** · **③ 同框 + 各自独立发布**。

---

## 一、分派判据（先判断，再动手）

**给 article2media** —— 内容形态是「一堆并列的事实/数字/清单」：
- 证件费用、额度、对比、步骤清单、注意事项
- 观众要的是「记住几条」，不是「看懂一个机制」
- 判据：把内容压成一屏 4 条 bullets，信息不丢 → 用模板引擎
- 例：本次港卡视频（费用 120/60、额度 5 万/200、四步回顾）

**给 whiteboard-teacher-video** —— 内容形态是「A 导致 B，B 再导致 C」：
- 机制怎么运转、钱怎么走、流程几步怎么串、公式怎么推
- 观众要的是「啊原来是这样」，需要空间关系（箭头、层级、流向）
- 判据：一屏放不下，但画成一张图就懂了 → 用手绘引擎
- 例：跨境支付通到底怎么清算、签注和证件的法律关系

**两边都想要** —— 同框（见第七章），或拆两支片子发。

---

## 二、各自的能力边界（实测/官方文档）

| | article2media | whiteboard-teacher-video |
|---|---|---|
| 画面 | 8 种预设场景（number/list/stats/compare/quote/title/checklist 等），只能填字段 | 每页手写 JS 调用 29 个组件，自由构图 |
| 分辨率 | 1080×1920 竖屏 | 支持 `--portrait`（1080×1920）与横屏 1920×1080 |
| 配音 | edge-tts（旧域名）/ VoxCPM2 | edge_tts_speak.py（**新域名 api.msedgeservices.com，实测可用**） |
| 出片速度 | make 约 5 分钟（含配音） | 首次渲染约 2'45"，改单页缓存命中约 1 分钟 |
| 创作成本 | 写 video.json（JSON，字段制） | 写 script.js + 每页 pages/pNN.js（**主要工作量在此**） |
| 验收 | `check` 自动验收（cue/字数/安全区/音色） | `ftcheck.py` lint + 看拼图（**lint 全绿≠画面对**） |
| 硬约束 | 竖屏安全区 x60–936 / y240–1324 | 竖屏内容区 x70–1010 / y300–1400；y>1420 是字幕带 |
| 最大风险 | 模板表达能力有限，复杂关系画不出 | 手写代码质量，主要靠人看图整改 |

---

## 三、whiteboard 的强制纪律（它的 SKILL.md 里写死的，别省）

1. **分镜必须念给用户确认**（唯一强制人类闸门，不可跳过）
2. **先出粗片再打磨**：第一次渲染用 `--fps 24 --skip-subs`，交出去再改
3. **lint error 必须修，但 lint 全绿也要看拼图**（官方实测：lint 0 错误但"微秒"被荧光笔完全盖住）
4. 页面代码**禁止** `Math.random()` / `Date.now()` / CSS transition / rAF；随机走 `PV.rng(seed)`，时间走 `P.c(i)` / `P.cw(i,'词')`
5. 一页一观点，2–3 句口播，单句 ≤40 字，每屏中文 ≤8 字

---

## 四、调用方式（Windows 本机）

**article2media**（已验证可用）：

```powershell
$env:ARTICLE2MEDIA_ENGINE = "<插件>\skills\article2media\engine"
$env:ARTICLE2MEDIA_VOICES = "<workspace>\a2m-work\voices"
$env:ARTICLE2MEDIA_CHROME = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$env:ARTICLE2MEDIA_ASR_PYTHON = "<venv>\Scripts\python.exe"
$env:ARTICLE2MEDIA_ASR_MODEL = "deepdml/faster-whisper-large-v3-turbo-ct2"
$env:HF_HOME = "%USERPROFILE%\.cache\huggingface"; $env:PYTHONUTF8 = "1"
node <插件>\skills\explainer-video\scripts\video.mjs check video\video.json
node <插件>\skills\explainer-video\scripts\video.mjs make  video\video.json --no-images
```

**whiteboard**（已验证可用）：

```powershell
uv run --offline --no-project --with edge-tts python <skill>\scripts\ftvoice.py <项目> --backend edge --voice zh-CN-XiaoxiaoNeural
python <skill>\scripts\ftcheck.py <项目>
python <skill>\scripts\ftrender.py <项目> --fps 24 --portrait
```

注意：`edge_tts_speak.py` 需要 `edge_tts` 模块，系统 python 没有，必须走 `uv run --with edge-tts`。

---

## 五、踩过的坑（沿用 TECHNIQUES.md）

- **edge-tts 旧域名会 403/故障**：article2media 晓晓曾失败近 1 小时，whiteboard 的新域名当场成功 → **要抗故障就借它的语音后端**
- **中文路径 + Python 子进程**：必须 `PYTHONUTF8=1`
- **JSON 带 BOM**：解析前 strip
- **命令行内联中文**：中文进文件，命令行只传路径
- **PowerShell `Set-Content -Encoding utf8` 写中文会损坏文件**：用 Write 工具或 Node 写，别用 Set-Content

---

## 六、whiteboard 本机实测的 5 个坑（2026-11-24）

### W1 · 竖屏页面必须放 `pages/`，不是 `pages-portrait/`

现象：ftnew 建了 `pages-portrait/`，页面写进去后质检报 `pages with no visual yet: p01 p02 p03`，画面空白但 **lint 显示 0 错误 0 提醒**。

根因：`lib.mjs` 里 `PAGES_DIR = TWIN ? 'pages-portrait' : 'pages'`。`TWIN` 指"横屏项目的竖屏副版"；`META.portrait:true` 的原生竖屏项目 `TWIN=false`，引擎只读 `pages/`。

修法：竖屏项目 → `META.portrait: true` + 页面放 `pages/`；`pages-portrait/` 只给横屏项目的竖屏副本用。

教训：**lint 全绿 + 空白画面，先查页面目录。**

### W2 · script.js 的 PAGES 必须写成 `{ id: 'p01', ... }` 紧凑开头

现象：配音只处理 p01，其余页被静默忽略；渲染报 `these lines have no narration yet`。

根因：`ftlib.py` 的 `parse_script` 用正则要求 `{` 后紧接 `id:`。写成两行式（`{` 换行再 `id:`）匹配不到。

修法：照 ftnew 生成的骨架格式写——每页一行开头 `{ id: 'p01', section: ..., title: ..., cues: [ ... ] }`。

### W3 · ftvoice 必须用带 edge_tts 的 Python

现象：`ModuleNotFoundError: No module named 'edge_tts'`。

修法：`uv run --offline --no-project --with edge-tts python scripts/ftvoice.py ...`

附注：它走 `api.msedgeservices.com` 新域名，实测晓晓当天可用。

### W4 · setup.py 拉引擎会卡住，手动 sparse checkout 更快

现象：`python scripts/setup.py` 跑 10 分钟，`.engine-fetch` 0 MB，引擎没装上。

修法（已实测成功）：

```powershell
git clone --filter=blob:none --no-checkout --depth 1 https://github.com/sitor-ai/frametell.git tmp
git -C tmp sparse-checkout init --cone
git -C tmp sparse-checkout set packages/engine
git -C tmp checkout
Copy-Item tmp\packages\engine <skill>\engine -Recurse
npm install --no-audit --no-fund   # 在 skill 根目录，约 130MB
```

### W5 · 符号类 API 的第三参数是尺寸，不是配置对象

`P.check(x, y, size, opts)` / `P.cross(x, y, size, opts)` —— 把配置对象当 size 传会算出 `NaN`，**页面照样渲染、lint 全绿、符号就是不显示**。

### 实测耗时（3 页 / 7 句 / 20.8 秒竖屏片）

| 阶段 | 耗时 |
|---|---|
| 装机（clone + 复制引擎 + npm） | 约 15 分钟（含一次卡住重来） |
| 写 script.js + 3 页代码 | 约 10 分钟 |
| 配音 7 句 | 约 40 秒 |
| 质检 + 拼图 | 约 30 秒 |
| 渲染 24fps 竖屏 | 约 1 分 20 秒 |
| 总（装机后重做一次） | 约 12 分钟 |

---

## 七、同框合成：完整操作（实测流程）

### 原理

whiteboard 引擎支持 `P.clip(name, x, y, w, h, opts)`：把 `assets/clips/<name>/f000.jpg…` 帧序列当素材播放，叠在手绘画面之上。于是：

1. article2media 出结构化成片（模板画面，字段自动对齐）
2. 抽需要的片段成帧序列
3. 塞进 whiteboard 项目，用 `P.clip()` 播放
4. 手绘批注、箭头、圈叠加在素材上方

### 第 1 步：出结构化成片（article2media）

```powershell
node <插件>\skills\explainer-video\scripts\video.mjs make video\video.json --no-images
# → video\bento\video.mp4
```

### 第 2 步：抽帧

注意 `-start_number 0`，引擎要求从 f000 开始。

```powershell
$clipDir = "<项目>\assets\clips\a2m-card"
New-Item -ItemType Directory -Force -Path $clipDir
ffmpeg -ss 10 -t 3 -i <成片>.mp4 -vf "fps=24,scale=540:-1" -q:v 3 -start_number 0 "$clipDir\f%03d.jpg"
```

`-ss` 起点、`-t` 时长、`fps=24` 与引擎默认一致、`scale=540:-1` 减半分辨率。

### 第 3 步：注册帧数

```powershell
cd <项目>
node <skill>\engine\tools\clips.mjs
# → extras/clips.js，输出 a2m-card:72
```

### 第 4 步：script.js 挂 extras

```js
extras: ['extras/clips.js'],    // 必须，否则 P.clip 报 clip not registered
```

### 第 5 步：页面里嵌入

坐标是**左上角**，不是中心。

```js
// 竖屏内容区 x 70-1010 / y 300-1400
const cw = 380, ch = 676, x = 90, y = 600;
P.clip('a2m-card', x, y, cw, ch, { at: P.c(0), fps: 24, fit: 'cover', shadow: true });

// 手绘批注叠在上面
P.text('模板负责对齐', { x: 740, y: 700, w: 380, align: 'c', size: 46, color: 'blue', at: P.c(1), cps: 10 });
P.arrow(730, 745, x + cw + 20, 745, { color: 'orange', sw: 4, at: P.c(1, 0.8), dur: 0.6 });
P.ring(x + 20, y + 50, cw - 40, 70, { color: 'orange', at: P.c(1, 1.2) });
```

### 第 6 步：配音、质检、渲染

```powershell
uv run --offline --no-project --with edge-tts python <skill>\scripts\ftvoice.py <项目> --backend edge --voice zh-CN-XiaoxiaoNeural
python <skill>\scripts\ftcheck.py <项目>
python <skill>\scripts\ftrender.py <项目> --fps 24 --portrait
```

### 实测结果（2026-11-24）

成片：`out\wb-test\同框演示.mp4`，1080×1920，7.8 秒，0.7MB，lint 0 错误。

画面确认：左侧 article2media 的"港卡到底图什么"卡片逐条出现，右侧手绘箭头 + 双行批注，卡片标题被橙圈标出。**两套引擎的输出在同一帧里共存。**

### 三条关键坑

**C1 · `P.clip` 的 x/y 是左上角，不是中心。** `frameBox` 用 `left: x, top: y`；误当中心写会让素材整体偏移。

**C2 · 帧必须从 `f000.jpg` 开始。** 引擎拼 `f${padStart(3,'0')}.jpg`，从 f000 数起；ffmpeg 默认从 1 开始，必须给 `-start_number 0`，否则整体错位一帧。

**C3 · 只认 `.jpg`，数量靠 `clips.mjs` 扫描。** 它只统计 `/^f\d{3}\.jpg$/`；抽成 png 或命名不规范都不会被注册，`P.clip` 返回 null 且只 console.error，**画面静默消失、lint 不报错**。

### 什么时候值得同框

| 场景 | 是否值得 |
|---|---|
| 结构化数据要配机制解释（如"额度 5 万"配"钱怎么走"） | 最值 |
| 模板画面够清楚，机制另开一页讲 | 分开更好，省时间 |
| 需要观众盯着同一画面理解因果 | 值得 |
| 只是想让画面丰富点 | 手绘批注就够了 |

---

## 八、本案例存档

- 案例：港卡办理指南（X 长文）
- article2media 成片：`out\<case>\video\bento\video.mp4`（66 秒结构化竖屏片）
- whiteboard 手绘片：`out\wb-test\白板测试-跨境支付通.mp4`（20.8 秒机制讲解）
- **同框演示**：`out\wb-test\同框演示.mp4`（7.8 秒，两引擎同帧）
- 白板引擎安装位置：`%PI_SCRATCH_DIR%\wb\wb1`（scratch 会被清理，长期使用需迁到工作区）
