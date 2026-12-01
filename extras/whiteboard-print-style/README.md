# whiteboard-print-style · 版画风样式覆盖

给 [sitor-ai/frametell](https://github.com/sitor-ai/frametell) 白板视频引擎用的一个样式覆盖：把默认白纸黑板换成**旧纸 + 油墨版画**质感。

## 效果

- 底色由冷白改成暖纸（`#F2E8D5` → 边缘 `#E8DCC4` 的径向渐变）
- 两层 SVG 噪点：`feTurbulence` 生成**横向纸纤维**（`baseFrequency: 0.004 0.38`）与**霉斑**（`0.014`），用 `feColorMatrix` 染成褐墨色叠在纸上
- 墨色整体压深（`ink: #14100C`），强调色换成赭红 `#B32B1F` / 赭橙 `#8A4B22` / 墨绿 `#3D5738`，荧光笔效果自然退成水彩感
- `roughScale 1.55` / `bowScale 1.35` / `sw 2.9`：线条更粗、抖动更大、弓形更明显，贴近木刻刀口

## 安装

```powershell
# 假设白板引擎在 <whiteboard-skill>\engine
New-Item -ItemType Directory -Force <whiteboard-skill>\engine\styles\print
Copy-Item style.js <whiteboard-skill>\engine\styles\print\style.js
```

然后在项目里启用（`META.json` 或 `script.js` 的样式字段）：

```js
style: 'print'
```

## 说明

- 只覆盖 `window.STYLE` 的 `palette` 与 `background` 两层，**不改引擎渲染逻辑**；组件、手绘批注、`P.clip()` 叠层行为与默认样式一致。
- 文件里保留了一个 `grain()` 的位置注释。原文件那里是个未被调用、且带语法错误（`alphaRule/pub`）的死函数，会让整个样式文件加载失败，已在开源副本中删除。
- 噪点是 `encodeURIComponent` 内联的 SVG data URL，**不需要联网、不依赖外部图片**；渲染耗时与默认样式同级。
- 若你使用的白板引擎版本/分支有其它许可证，以该引擎为准，本文件仅声明样式覆盖部分。

## 实测

在 1080×1920 竖屏项目上跑通：`--fps 24 --portrait` 渲染、`ftcheck.py` lint 全绿，纸纹与霉斑在成片里可见但不影响文字对比度（墨色 `#14100C` 压在纸色 `#F2E8D5` 上）。
