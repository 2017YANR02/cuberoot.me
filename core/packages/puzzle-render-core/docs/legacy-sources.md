# 旧版拟真魔方的本地档案

2026-12-14 归档。按型号、版本、图号、页码和对应源码查[拟真魔方参考资料](../../../../docs/design/sim-realistic-puzzle-sources.md)。本档案冻结了加入傲龙 V6 之前的 15 款。模型尺寸、实物实测与估算项以该登记的取舍说明为准。

从项目根目录打开 `.local-data/cube-mechanics/legacy/index.html`。各型号可以展开建模依据和网页摘记。点击缩略图打开本地原件，页码链接直达 PDF 附图。“来源”会访问外站。

| 资料 | 档案内路径 | 复核范围 |
| --- | --- | --- |
| 型号、原始地址及文件 | `sources.json` | 15 款的 96 个旧来源链接。按 `model` 查型号，按 `publication` 查专利号。每项的 `file` 相对档案根目录，`sha256` 对应保存的文件。页面摘记的摘要值只对应摘记。 |
| 历史原件 | 各型号文件夹 | 29 张图、GAN16 资料册和说明书的摘要全部与旧登记相符，见 `verified_original`。另存 5 份补充手册，涵盖 GAN251 M、GAN562 M、镜面、金字塔和 GES / GMS。补充资料需核实适用版本。 |
| 专利 | `patents/` | 对应 22 个参考公开号，含 21 份 PDF。[IL171549A](https://patents.google.com/patent/IL171549A/en) 仅有著录和摘要，五至七阶附图可从同族 [WO2004103497A1](https://patents.google.com/patent/WO2004103497A1/en) 第 39 页起查阅。另存早期检索的 [CN113230645A](https://patents.google.com/patent/CN113230645A/zh) 和 [CN214260624U](https://patents.google.com/patent/CN214260624U/zh)，均未作为 GAN16 成品规格依据。 |
| 拆件与调校 | `gan16/video/`、`gan16/detail/`、`gan16/comparison-v1/` 至 `comparison-v4/` | [拆件演示](https://www.youtube.com/watch?v=aHERJMt1Txw&t=155s)的抽帧、零件裁图和 4 轮实物对比。历史网页中的“查看模型”链接需启动本地模拟器，截图与音频可直接离线查看。 |
| 转动声 | `gan16/audio/` | [Weysanity 实机评测](https://www.youtube.com/watch?v=EAQOSw3D0-E&t=69s)的 69–79 秒和 293–308 秒。归档片段为 48 kHz 单声道，旧分析使用 24 kHz。精确时间窗、相对频带和包络数据见 `measurements.json`。合成音保留在各轮对照目录。 |

网页保存技术摘记、原网址和能核实的字段。tribox 的八阶、九阶、FTO 商品页本轮未能重新打开，保留了旧记录和其他商家的规格。其中 FTO 的 67 mm 和 68 mm 两种标注均保留。部分早期散图未留下下载地址，后补图片不能当作已匹配的历史原件。

第三方原件和研究样本仅供本地校对，档案目录受 Git 忽略。仅复制代码仓库不会带上这些文件。移机时需连同档案目录复制，保留内部相对路径和摘要。应用运行与构建均不读取该目录。
