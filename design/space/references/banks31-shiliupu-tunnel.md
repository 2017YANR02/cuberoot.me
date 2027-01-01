# 上海隧道科技馆与盐码头街南侧楼群

[两栋楼的入口文件](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-shiliupu-tunnel.ts)沿用[十六铺坐标和底图](banks31-shiliupu.md)。底图来自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)。中心为原占地包围盒中心，单位米。按 `reviewBatchedBuildings` 对照旧 GLB 的顶、底和外墙时均能唯一匹配。旧网格编号仅供比对，合入时按 way 再查。

| 主键 | way | 东经、北纬 | X、Z | 原高 | 旧网格和三角面 |
| --- | --- | --- | --- | ---: | --- |
| `shiliupuTunnelMuseum` | [505641151](https://www.openstreetmap.org/way/505641151) | 121.495091, 31.223379 | -381.5, 3341.9 | 25.6 | root/24 7648+56 |
| `shiliupuYanmatouNorth` | [505641150](https://www.openstreetmap.org/way/505641150) | 121.495029, 31.223792 | -387.4, 3296.0 | 19.2 | root/23 7452+16 |

## 位置和入口

[上海市文旅推广网](https://www.meet-in-shanghai.net/cn/museum/shanghai-tunnel-science-and-technology-museum-760007/)及[市国资委开放点位介绍](https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20230815/b40a467e97974edf9eb961c615560ea1.html)均列中华路 268 号。[考点地图](https://imgbdb4.bendibao.com/shbdb/edu/20236/16/2023616114725_93476.jpg)将科技馆标在[市八初中](banks31-shiliupu-shiba.md)西边、复兴东路和中华路交界处。[携程游记照片](https://dimg04.c-ctrip.com/images/1mh2w12000g5vo0chE8E6.jpg?proc=autoorient)可辨门牌、两行金属字、深红石墙、浅色端柱、灰色铺地与楼体银灰面板。铭牌按“上海隧道科技馆”和“复兴东路隧道管理中心”设在中华路一侧的 `shiliupuTunnelYard`。采用共享字体和独立笔画，未复制手书字形。

## 体量和环境

[上海观察参观记录](https://sghexport.shobserver.com/html/baijiahao/2025/03/22/1534499.html)提到从观光电梯至五楼、三到五楼为科普展区。主体按五层与原高度拟合。圆弧转角上部与下部用各自的墙线布窗，降低接近复兴东路一侧的板缝和窗框外凸深度。[地块影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4934116,31.2225578,121.4967392,31.2245042&bboxSR=4326&imageSR=3857&size=1216,832&format=jpg&f=image)显示南侧长条浅色屋面、东侧加高部分、西北侧连接体和后院。长条屋面约化为弧形带，观光电梯放在连接体西侧凹角。两处均未查到完整建筑施工图，电梯外形和位置、屋面材料、退台、门窗分格、停车与庭院植栽是估算。

北侧独立楼以原切角轮廓、约 19 米的屋面高度和航拍能辨的深色坡顶、浅色屋脊构建。按四层分配开口。用途和归属没有通过可靠资料确认，保留中性外观，不挂单位名称。

## 局部检查

共 43,707 个三角面、33 批材质。按[白渡路的接地和道路检查](banks31-shiliupu-street.md)，两处基础均在世界 Y = -1.074 命中。南侧原建筑轮廓几乎贴到复兴东路，首层外饰距车道边最少约 0.047 米，院落与照明约 0.31 米。沿中华路入口向东 46 米、横向 3.5 米取 8 条线，在世界 Y 为 -0.18、0.611、1.395、1.789 处共 32 条射线均能通过。仅检查建模网格，未修改车道和碰撞逻辑。
