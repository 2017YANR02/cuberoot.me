# 上海船厂 1862 与大八酒廊西餐厅

2026-12-25 记录。建筑和餐厅位于[上海正式工程](../README.md#文件在哪里)。修订标记为 `spaceShipyard1862Revision = shipyard-1862-20261225`。完成 Blender 建模和重载检查后，本机徐汇更新合入的工程也通过复核。检查本机收到的 GLB 与网页基础包，两者均含船厂及大八的 110 个节点、108 个网格，未核对线上版本。下次取景或修订前分别检查工程标记和需要使用的导出清单。

## 在场景中定位

| 位置 | Blender 集合与内容 |
| --- | --- |
| 船厂 | `AUTHORING \| MIFA 1862 and riverside`，两段拱顶、沿江厂房、砖幕、四根烟道、外摆和草阶。保留既有滨江步道、绿道、栏杆、灯杆、树群。 |
| 店内 | `AUTHORING \| Large Eight, Shipyard 1862`，临江玻璃、廊吧、餐位、黄铜壁灯和蓝色护墙板。独立光源留在 Blender 里，网页另查材质发光和透明度。 |
| 旧楼体 | `ARCHIVE \| Shipyard footprint, way 166110060`，从 `root/33` 分出的原轮廓 12 个三角面。保持禁用，防止旧墙挡住窗口。 |

米制，Z 轴向上。两组共同原点取 104 室临江玻璃底边中点，Blender 坐标为 `(1031.18531, -753.48724, 3)`，绕 Z 轴转 `-3.14059812383` 弧度。沿局部 +Y 进店，朝 −Y 看江，+X 向西。窗户中心在网页 Y 向上坐标系中为 `(1031.18531, 5, 753.48724)`。各小数位用于拼接。铺位中心、退线 1.8 米、玻璃净宽 30 米、净高 4 米及桌位均由图纸和照片估算。

## 公开资料与估算范围

- [浦东新区公示](https://www.pudong.gov.cn/zwgk/cxjsgl-ljzjdzdgz/2026/6/349358/376e13e531034fbdbaecb30fa77534f1.pdf#page=2)与[门店地址](https://m.xiaomishu.com/shop/K19D02J37254/address/)用于核对滨江大道 1777 号一楼 104 室。店铺朝北临江。
- [隈研吾建筑都市设计事务所](https://kkaa.co.jp/project/mifa-1862-shipyard/?language=en)的[首层图](https://kkaa.co.jp/img/2017/09/1F-plan-A3-1-600.jpg)标了业态，未注每一铺的编号。结合[现场采访和遮阳篷照片](https://static.zhoudaosh.com/files/cnews/2020/20200109/D12DDF4CE42338BF1FE0FE2DE828DD039DBF32EC471556F924DE2F2F1E4DA040/8.html)与[滨江绿地实景](https://www.credaward.com/project/178528/)，暂取北侧自西向东第四个餐饮开间，在次入口以西。按 [OpenStreetMap 轮廓](https://www.openstreetmap.org/way/166110060)校正两端，北墙约 201.1 米。地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。
- [纵剖面](https://kkaa.co.jp/img/2017/09/longitudinal-section-A3-1-600.jpg)和[横剖面](https://kkaa.co.jp/img/2017/09/cross-section-1-A3-1-300.jpg)用于估测屋盖落差、厂房进深。西墙透空砖、南侧后台、远端植物和室外灯具简化处理。基础向下伸至世界高度约 −0.86 米。
- [偏离设计发布的室内外实拍](https://www.gooood.cn/largeight-lounge-china-by-h2design.htm)用于核对窗框、护墙、低位镜面、黄铜和玻璃灯具、黑白折线地砖及桌椅。灯光、餐具和软装按拍摄时期的图像推断，未核实历次装修。参考照片只用于比对，未作为模型贴图。

## 后续修改

首次增量脚本 [refine_shipyard.py](../scripts/refine_shipyard.py) 已调用 [yard1862.py](../scripts/yard1862.py) 和 [large_eight.py](../scripts/large_eight.py) 完成建模。后续在当前总工程继续。此版本只读复核可在正确的主机、卷和工程路径上，用 Blender 后台打开总工程并给首次增量脚本传入 `-- --verify`。当次核验为 110 个新增导出对象、原 7 组立面灯保留、船厂 4 张纹理已打包。后续其他地块的编辑可能继续改变全城计数。
