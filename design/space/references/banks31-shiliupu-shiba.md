# 市八初级中学

[六层教学楼](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-shiliupu-shiba.ts)位于盐码头街与外咸瓜路的西南角。[高德地址](https://www.amap.com/place/B00152C35A)为复兴东路 123 号，[上海东亚联合建筑设计的学校项目资料](https://www.dylhad.com/item.html)列盐码头街 168 号、钢筋混凝土框架、地上六层、建筑面积 6800 平方米。[考点图](https://imgbdb4.bendibao.com/shbdb/edu/20236/16/2023616114725_93476.jpg)将西侧上海隧道科技馆与学校分开。[安徽师范大学的访校记录第 8 页](https://edu.ahnu.edu.cn/__local/7/60/7F/D805847F450C68BD1CE54AE6E01_34A823EA_4529B9.pdf?e=.pdf#page=8)描述占地 3514 平方米，一栋教学楼和一片篮球场。

以[十六铺坐标](banks31-shiliupu.md)落位，底图来自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)。`shiliupuShiba` 仅接管 [505641149](https://www.openstreetmap.org/way/505641149)。占地包围盒中心为东经 121.495708、北纬 31.223849，X、Z 为 -322.80、3289.65 米。原高 25.6 米。旧楼的顶、底和外墙在 `reviewBatchedBuildings` 下唯一对应 root/24 的 7620+28，合入时仍按 way 重算。西侧 [505641150](https://www.openstreetmap.org/way/505641150) 与 [505641151](https://www.openstreetmap.org/way/505641151) 未纳入校园。

## 实景与取舍

- [校讯中心的外观照片](https://www.021school.cn/schools/15753)显示红色横带、竖向陶板、黑色栏杆、转角弧窗和架空柱。保留北翼与东翼的原 L 形占地，在东北角的两段折线间用切向曲线拟合弧窗。底层架空通往球场。楼体层高、板缝、窗列与设备箱按照片估算。与[设计效果图](https://www.dylhad.com/img/3/shibachuji/1.jpg)有差异的门头、阳台、色调和窗洞以[实景](https://xxschool.oss-cn-shanghai.aliyuncs.com/qzy0kmgpfjq8cmlf2q9z5sa1fbyz)为准。
- `shiliupuShibaYard` 依[主入口照片](https://xxschool.oss-cn-shanghai.aliyuncs.com/w6lx1e7mjg55xwsx7t8xtsideld6)布置深红名墙、门卫室、伸缩门、栏杆。校名中缺少的字用独立笔画，圆形校徽简化为八字和书页。根据门柱和架空廊相对位置，带名墙的门放在东面，具体门位和宽度为估计。[地块影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4937934,31.2225835,121.4971560,31.2245504&bboxSR=4326&imageSR=3857&size=1216,832&format=jpg&f=image)显示 L 形内侧蓝场，设置一片带篮架和地面标线的球场。南侧保留行道树与绿地。
- `shiliupuShibaTerrace` 根据[遮阳伞和种植床](https://xxschool.oss-cn-shanghai.aliyuncs.com/ig9si74jlyip129301q7d5wzatun)以及[露台木廊和白色小径](https://xxschool.oss-cn-shanghai.aliyuncs.com/d7qq15gk0n075cryzoqnogb8y4r6)布置红色伞、木格栅、桌椅、花卉和仙人掌。绿化在北翼屋面，东翼留给设备。植株、花台和桌椅的具体数量按可用空间估算。

## 局部检查

主体、庭院、屋顶共 59,234 个三角面、30 批材质。三处源网格在同一原点构建，各自按组输出。按[白渡路的道路及底面检查](banks31-shiliupu-street.md)，基础从下方命中世界 Y = -1.074，低位网格距外咸瓜路边约 1.29 米。从校门到球场，沿门廊取 25 米长、4.35 米宽的范围横向采样 8 条，在世界 Y 为 -0.18、0.611、1.395、1.789 处共 32 条射线均能穿过。此检查仅覆盖源模型，未改整城碰撞与导航。
