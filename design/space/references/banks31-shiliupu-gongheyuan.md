# 共和园小区与老太平弄西口

[建模入口](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-shiliupu-gongheyuan.ts)沿用[十六铺坐标](banks31-shiliupu.md)。底图来自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)。`reviewBatchedBuildings` 在原 GLB 中以顶、底面和外立面唯一匹配整栋。旧网格编号只供比对。

| 主键 | way | 东经、北纬 | X、Z | 原高（米） | 旧网格和三角面 |
| --- | --- | --- | --- | ---: | --- |
| `shiliupuGongheyuan` | [505641152](https://www.openstreetmap.org/way/505641152) | 121.494404, 31.225189 | -446.90, 3140.40 | 22.4 | root/23 7468+36 |

## 住宅与底商

[小区地址](https://mfang.58.com/sh/xinfang/xq100661867/fangjia/)包括中华路 128 弄、106 弄与老太平弄 209 弄。[楼层资料](https://www.taiwu.com/zufang/TWZ2026102400803-1.html)有七层示例。[地块影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4928057,31.2241735,121.4961682,31.2261404&bboxSR=4326&imageSR=3857&size=1216,832&format=jpg&f=image)可以识别向东敞开的院落、三段深色坡顶、老虎窗、出屋面构件和中华路侧锯齿状外窗。[2011 年西南角照片](https://img1.soufunimg.com/agents/2011_10/15/15/54/26/sh/houseinfo/406468906100.jpg)及[2012 年转角照片](https://img1.soufunimg.com/agents2/2012_02/21/10/9/91/sh/houseinfo/409267046100.jpg)可辨侧墙的窄窗、空调机、店面转折和朝南的封阳台。保留原一体轮廓，首层作为商业和社区设施，上六层按住宅处理。院内车棚、楼梯口、栏杆、机房、绿化、晾衣架和衣物的具体数量及位置为推估。

`shiliupuGongheShops` 的转角酒家采用[携程游记](https://you.ctrip.com/travels/Shanghai2/4072922.html)与[门面照片](https://dimg04.c-ctrip.com/images/0104m120009tvjk9x2040_W_640_0_Q90.jpg?proc=autoorient)中能辨认的“普明共和园”、1959、下层店名、展示柜及两侧盆栽。保留照片中的门面样式，未核验当下营业情况。

## 2026 年改造

[2009 年照片](https://img1.soufunimg.com/agents/2009_11/06/sh/project/1257476355148_000.jpg)可见十六铺粮油市场旧招牌。[上海黄浦的街区更新记录](https://www.thepaper.cn/newsDetail_forward_27915755)说明街道启动改造。[运营方介绍](https://fuyuan.love/zh_CN/community/pension)记载老太平弄 189 至 199 号于 2026 年 2 月投入养老服务。[市政府公开报道](https://www.shanghai.gov.cn/hpq/20260826/ce315f9952be4deab069bd1a38827ca1.html)确认新名称“东厢荟”。参照[开业门头正面照片](https://www.fuyuan.love/storage/1100/小东门-开业门头.jpg)制作橙色檐带、金色主字、白色副字、矩形柱、玻璃入口、台阶、左侧平台和空调百叶。底层入口向内退约 1.92 米，远处主体也有凹入的外墙。未保留旧市场招牌和摊位。东段余下开间、转角范围与门窗尺寸为估算。

[市民政局 2026 年记录](https://mzj.sh.gov.cn/lnb-xw/20260824/ae6419a1d9304f31ac61403bc66d273b.html)确认架空线入地、人行道重铺。`shiliupuGongheYard` 参照[中华路口照片](https://imagepphcloud.thepaper.cn/pph/image/311/854/896.jpg)与[街角花坛](https://imagepphcloud.thepaper.cn/pph/image/311/854/908.jpg)布置蓝白双语路牌、红色装饰、花池、座椅和路旁停放的电动车。用简单笔画概括装饰图形，没有导入照片、贴图或改写共享字库。

## 局部检查

主体及两个细节共 51,676 个三角面、35 批材质。[接地与净距检查](banks31-shiliupu-street.md)在三个翼部和西南转角各命中地基底部世界 Y = -1.074，院内另两点无建筑实心封堵。沿街收窄阳台挑出和晾衣距离，中华路一侧用修剪过的窄冠。低处网格与车道边最小净距约 0.116 米。

沿老太平弄从 X/Z（-464.32, 3175.52）到（-412.85, 3159.18）约 54 米，院内从（-413.38, 3133.22）到（-456.51, 3146.07）约 45 米，各取八条线、四个高度，共 64 条射线在本组网格均未遇阻。仅检查局部建模，不涉及角色碰撞逻辑或整城遮挡。
