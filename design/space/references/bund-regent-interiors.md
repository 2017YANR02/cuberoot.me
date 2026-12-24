# 上海海鸥丽晶酒店室内建模依据

2026-12-24 核对。工作区位于 MacBook Pro 内置盘，工程维护和导出遵循[魔方空间工程说明](../README.md)。酒店室内网格使用 `Regent interior` 名称前缀。网页运行时读取本地模型，照片与平面图只供建模比对。

## 取材

| 日期 | 资料 | 采用内容 |
| --- | --- | --- |
| 2026-12-03 发布，文中提到 7 月用餐 | [绣餐厅半自助早餐体验](https://www.ji9.org/2026/12/blog-post_03.html) | 早餐设在二楼的绣餐厅 Harmonia。核对半自助和单点菜单，包括鲜肉小笼包与招牌华夫饼 |
| 2026-10-15 发布，当月入住 | [飞客住客实拍](https://www.flyert.com.cn/a-531287-1.html) | 从四个方向核对入口的红色花团、木桌、旋梯、水晶陈列柜和接待区域。参考[窗前浴缸](https://ptfg.flyertrip.com/forum/2026/10/15/021145YQTRLBOLGXRDGTWH.jpg!m)及[双镜盥洗台](https://ptfg.flyertrip.com/forum/2026/10/15/021650WUVDMWHBRFJLLFKT.jpg!m)，补入镜背水墨饰面、床尾沙发、绿色花布椅、胶囊茶盒、衣柜浴袍、拖鞋和淋浴用品。第二版另核对接待时的茶与毛巾、木质房卡、[首饰盒](https://ptfg.flyertrip.com/forum/2026/10/15/021650ZBMAGXAJDJYEBPDK.jpg!m)、[小笼包](https://ptfg.flyertrip.com/forum/2026/10/15/023130LSRFMJWWBMQIUYPG.jpg!m)和[华夫饼](https://ptfg.flyertrip.com/forum/2026/10/15/023130NUVFTMQABDFXFUCQ.jpg!m) |
| 2026-09-15 发布，2024-11 入住 | [Reisetopia 住店摄影](https://reisetopia.de/reviews/regent-shanghai-on-the-bund/) | 核对另一种卫浴石材和房间软装，第二间客房采用酒红色调。另参考胶囊咖啡机、衣帽区、床侧灯控、折叠隔断、淋浴用品和浴球 |
| 2025-07-03 发布 | [外滩房住客照片](https://www.uscardforum.com/t/topic/409609) | 参考床、起居区、落地窗与壁挂电视的可见关系 |
| 2025-03-14 发布 | [CCD 设计方项目页](https://www.ccd.com.hk/projectsInfo-35.html) | 旋梯内外曲面的轮廓、暗色手扶面、踏步灯、钢琴位置、丝绒座椅、餐厅明档材质 |
| 2024-09-14 发布 | [墅城会刊载的设计摄影与户型图](https://www.sohu.com/a/808801714_696292) | 根据[顶层平面](https://q3.itc.cn/q_70/images03/20240914/5e7cb379e3484312bccca5f0878f623d.jpeg)组织主卧、石材浴室、起居室、客厅、私宴和会客厅，参考[客厅](https://q0.itc.cn/q_70/images03/20240914/243ba33d116b49e5ae5901095688a15e.jpeg)、[主卧](https://q8.itc.cn/q_70/images03/20240914/6a0c99a517d6486ea5ec55045147ec34.jpeg)、[浴室](https://q3.itc.cn/q_70/images03/20240914/646197c731764fef9f5cdab06ac8679b.jpeg)、[会客厅](https://q8.itc.cn/q_70/images03/20240914/4cf99232457d42618c9d1e23b35a57d2.jpeg)及绣餐厅临窗卡座 |
| 2026-12-24 查阅 | [IHG 客房与套房](https://www.ihg.com/regent/hotels/cn/zh/shanghai/shabn/hoteldetail/rooms) | 外滩景观豪华房标示 45 至 48 平方米。顶层全景套房标示 418 平方米、270 度视野，带独立客厅、起居空间和桑拿房 |

## 模型范围与尺度

- 一楼由黄浦路方向进入，花桌的四个方向依次接门厅、水晶陈列柜、圆形接待区和旋转楼梯。楼梯从三层弧形平台向上，二楼保留中庭开口。琴键、撑杆、踏板、栏板、踢面和扶手均为立体构件。
- 二楼按餐厅照片制作临江卡座、斜向墙体、三角折面顶、餐台和餐具。酒店并未公布这两层的完整测绘图，动线、隔间数量、吧台与厨房位置根据可见关系和外轮廓估算。
- 高区制作两间相邻江景房和一套顶层套房。两间样板房共用布局，分别展示青绿石材和酒红石材。气球、客人用品、餐点和花艺取自具体时段或作场景布置，实际陈设会变。其他客房、后勤和机电空间未逐间建模。
- 顶层按公开平面中的约 100 像素一开间，对齐外立面 4.8 米开间。以原图左上角为零，局部坐标为 `X = 4 + (px - 540) × 0.048`，`Z = -1 + (py - 287) × 0.048`。比例取自图像推算，房型标示面积不能直接当作网格实测面积。
- 酒店局部坐标以米计，X 向东、Z 向南、Y 向上，统一平移 `[-1119.5, -0.65, 850]` 后进入上海场景。大堂、绣餐厅、两间样板房和顶层套房的局部完成面分别为 0.18、5.10、39.15 和 42.70 米。玻璃保留室外视线，窗景随城市模型、时间和观察方向改变。

## 第二版近景

- 江景房和顶层主卧共用[床品曲面](../../../core/packages/client/app/%5Blang%5D/space/space-bund-regent-interiors-linen.ts)。枕套沿封口收拢，被面沿床垫转角下垂，翻边、滚边和缝线跟随同一组采样点。窗前浴巾按椭圆缸口弯折，衣橱里的浴袍下摆从腰带向下展开。青绿色房型单独加了一条搭在沙发扶手上的盖毯。
- [迎宾茶与客房用品](../../../core/packages/client/app/%5Blang%5D/space/space-bund-regent-interiors-service.ts)和[卫浴陈设](../../../core/packages/client/app/%5Blang%5D/space/space-bund-regent-interiors-amenities.ts)包括茶壶、两只茶碗、房卡、迎宾折卡、电话、遥控器、咖啡机、首饰盒、卷巾和洗护泵瓶。接待台另有迎宾茶和两条面巾。
- [绣餐厅临窗桌](../../../core/packages/client/app/%5Blang%5D/space/space-bund-regent-interiors-breakfast.ts)靠过道的一侧摆了竹屉、四只小笼、姜醋、筷架、华夫饼、鲜果、饮品与咖啡。顶层私宴桌使用成组高脚杯、刀叉、餐巾扣与镶边瓷盘。两架三角钢琴可近看镂空谱架、音板、弦轴、琴弦、制音器和踏板。
- 资料用于核对物件种类与空间关系。茶壶造型、折卡上的海鸥、食物摆盘、织物纹样及钢琴内部构造为场景设计。两间客房的电视分别表现待机玻璃和[原创陆家嘴屏保](../../../core/packages/client/app/%5Blang%5D/space/space-bund-regent-interiors-panorama.ts)，屏保由网页着色器绘制，Blender 实体模式只显示屏幕网格。模型未附带照片、网络电视、媒体流或音频。

## 维护要点

建模入口为 [regentInteriors](../../../core/packages/client/app/%5Blang%5D/space/space-bund-regent-interiors.ts)。房间局部坐标合并为同一建筑坐标，每个材质共享一批网格。石材、木皮、布艺、水墨和地毯图案在[着色器](../../../core/packages/client/app/%5Blang%5D/space/space-bund-regent-interiors-finish.ts)中按局部米制位置生成。外窗沿用城市玻璃材质。两间客房的电视共用一批 `Regent interior River panorama`，材质键为 `bund-regent-panorama-v1`。若调节电视尺寸或位置，同步核对着色器中的屏幕坐标。

[室内光照预计算](../../../core/packages/client/app/%5Blang%5D/space/space-bund-regent-interiors-light.ts)在制作阶段按楼层估算接触遮蔽与附近灯具的漫反射。导出后的 UV 第一通道保存可见度，第二通道保存灯具贡献。修改网格后保留局部原点、法线和这两个数值。网页按时段叠加朝向相关的窗光和暖色灯光。窗外反光、灯具照度和材料颜色均为视觉近似。

### 镜面与近景复核

[网页镜面](../../../core/packages/client/app/%5Blang%5D/space/space-bund-regent-mirror.ts)按材质识别两组镜片。客房悬镜使用 `bund-regent-vanity-v1`，正面朝向负 Z。顶层两块圆镜使用 `bund-regent-spa-v1`，正面朝向正 X。单组内保留共面关系，其他装饰镜和餐厅折面顶仍使用普通反光材质。

- 从双镜前沿左右两边分别绕过床头柜，确认衣柜和镜柜没有挡住转角。沿迷你吧一侧可以走到沙发和浴缸之间，再走向窗前。
- 在「丽晶江景大床」「丽晶海鸥迎宾茶」「绣餐厅小笼与华夫饼」三个近景中，分别检查被角、杯口和早餐桌面。
- 在床边沿窗外看江，再从窗边回看床和镜背。检查窗帘、浴缸、桌椅及迷你吧是否互相遮挡。
- 在双镜前横向移动视角，检查灯边、磨砂门和反射。顶层另从梳妆椅后看圆镜、下沉台盆、北窗浴缸和桑拿。
- 从套房的白钢琴向东看客厅与私宴区，在两排座椅之间查看会客厅两侧灯具和南侧采光。
- 沿进门方向检查花桌、接待圆厅、旋梯和水晶陈列柜。上层由栏杆向下看黑钢琴，再到绣餐厅检查临窗卡座、早餐明档和江面。
