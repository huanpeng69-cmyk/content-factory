# examples · 可直接跑的 demo

## `demo-video.json`

一条 5 镜的口播视频脚本，用来验证"环境是否真的能出片"，也是 `video.json` 结构的最小可读样例。

```powershell
node skills\explainer-video\scripts\video.mjs check examples\demo-video.json
node skills\explainer-video\scripts\video.mjs make  examples\demo-video.json
```

产物：`examples\editorial\video.mp4`（1080×1920）、`cover.png`、`cover-3x4.jpg`、`contact-sheet.jpg`。

它会打印一条 `⚠ 口播 101 字偏短`：这是刻意的。demo 只有 30 秒，而流水线的目标长度是 220–330 字（50–80 秒）；真要发片子时按那个区间写，检查项就全绿。

样例覆盖的镜头类型：`number`（数字滚动）、`list`（逐条出现）、`stats`（并列数值）、`checklist`（收尾打勾 + CTA），以及 `cue` 逐字对齐的写法——每个 `cue` 都是同一镜 `lines` 里的原文片段。

## 其它现成素材

`skills/article-rewrite/examples/*.json` 是 upstream 自带的结构化改写稿，可以直接喂给长图与卡片：

```powershell
node skills\long-image\scripts\long.mjs  skills\article-rewrite\examples\gallery.json
node skills\image-cards\scripts\cards.mjs skills\article-rewrite\examples\gallery.json --ratio 3:4
```

`gallery.json` 是"组件画廊"，把所有图表类型放在两页里，适合一次看全版式。
