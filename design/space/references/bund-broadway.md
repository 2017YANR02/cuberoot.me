# 外白渡桥北堍的上海大厦

2026-12-24 核对北苏州路 20 号上海大厦（Broadway Mansions）外观、首层前厅及瞰江楼露台。照片只用于观察。几何、材质与画框中的城市剪影由本地程序生成，浏览场景无需请求参考网站。

## 图像与取舍

| 来源 | 用于模型的观察 | 时间与限制 |
| --- | --- | --- |
| [虹口区政府的上海大厦介绍](https://www.shhk.gov.cn/English/006003/006003003/20131030/8c5d7297-2485-4a20-a449-e9503135529f.html) | 高 76.7 米，共 22 层。以蝶形平面、棕色泰山砖、中央直贯的竖向窗带和四翼端头为主要特征 | 页面标注 2026-08-31，配图拍摄日期未标明 |
| [Design History 2026 年 7 月刊图 2](https://journals.michelangelo-scholar.com/index.php/dh/article/download/76/70#page=6)与[上观新闻苏州河水岸记录](https://www.jfdaily.com/sgh/detail?id=1716061) | 对照外白渡桥视角的楼体退台与中央竖向窗列。核对苏州河一侧入口方位、大堂钢琴及高层观景露台 | 上观新闻发表于 2026-03-04。两份资料未注明照片拍摄日期 |
| Chainwit. 的[夜间近景](https://commons.wikimedia.org/wiki/File:Broadway_Mansions_Shanghai_%282024%29_-_img_01.jpg)和[南立面夜景](https://commons.wikimedia.org/wiki/File:Broadway_Mansions_Shanghai_%282024%29_-_img_02.jpg) | 第三层通长亮窗、较暗的第二层、翼端照明，屋顶侧墙一对向上投射的暖光和门楣下方的亮度关系 | 拍摄于 2024-04-24。只以当晚的明暗分布为参考，实际客房和餐厅开灯会变化 |
| [上海市规划资源局与市城建档案馆的建筑档案](https://ghzyj.sh.gov.cn/gzdt/20240517/cbd52398e2ba44379a76ba12e813e8dc.html) | 对照第二版设计的立面、总平面和航拍，确定斜翼方向及退台次序。另参照 2023 年远眺图判断夜间哪些砖柱受光 | 文章发表于 2024-05-13，第一版早期方案未用于现状轮廓 |
| [入口正面照片](https://static.oldkids.com.cn/upload/2025/06/29/blog_260842018_20250629080044621.jpg)与[自台阶仰拍的游记](https://note.com/best_noodle/n/ncfda5b31aeb7) | 深绿石材门框、花槽、玻璃转门、雨篷卷饰及金色手写招牌。英文按照片写作 `BROADWAY MANSIONS` | 正面图上传于 2025-06-29，游记发表于 2025-09-13。现有门面采用近照配色 |
| [虹口区建筑可阅读](https://www.shhk.gov.cn/qyfwy/030002/030002002/030002002004/20211102/485c317f-d44c-4b8a-bca0-69c4ed9a234a.html)、[前厅实拍](https://blog.livedoor.jp/camsa/archives/5903987.html)与[酒店图册](https://www.expedia.com/Shanghai-Hotels-Broadway-Mansions-Hotel.h891942.Hotel-Information) | 前厅东侧老钢琴、三排画框、黑白地砖、方柱、木饰面、接待台和电梯位置 | 区政府介绍发表于 2021-11-02。另两组照片拍摄日期不详，座椅和盆栽可能已移动 |
| [上海文旅北外滩下午茶指南](https://www.meet-in-shanghai.net/cn/guide/a-mustgo-appointment-in-spring-bookmark-this-guide-to-afternoon-tea-on-the-north-bund-909154/) | 17 层瞰江楼露台的玻璃栏板、双侧藤椅、分格点心盒、两份茶托和陆家嘴方向的视线 | 文章发表于 2025-04-17。桌面餐点及摆位按配图近似 |

## 建模与复核

`space-bund-broadway.ts` 以 `[-1295.1, -0.65, 787.9]` 为上海场景锚点，替换 `way/488961017` 和 `way/744512992` 两个简模。朝向烘入子网格，根节点只平移。外墙着色器与网格共用 `broadwayHeading`，调整朝向时要同时核对砖缝和室内灯光。

| 机位 | 复核重点 |
| --- | --- |
| `broadway` | 3 层裙房以上，四个斜翼在 10、12、14、16 层依次收进。中央竖肋、两侧八角体和屋顶设备层保持各自轮廓。816 处窗洞有凹槽、分格和窗台，该数字指窗洞数量 |
| `broadwayCrown` | 无人机沿东南方向看主塔。核对翼端退台的女儿墙转角、检修道、肩部玻璃风挡、屋面设备和两侧投光 |
| `broadwayTerrace` | 从东南角俯看瞰江楼，核对栏杆与茶席、八角体窄窗、露台入口的双侧壁灯和门槛 |
| `broadwayDoor` | 雨篷上方的四个中文字、下沿灯箱、立面花槽和两侧餐厅。透过旋转门应看见前厅台阶与电梯间 |
| `broadwayHall` | 大堂吊灯和灯槽在磨光拼花石材中的反射，接待台与候客栏杆之间的间距 |
| `broadwayPiano` | 88 键、展开的琴盖、金属弦架、琴弦、脚轮、踏板和 24 幅程序绘制的复古城市小景 |
| `broadwayTea` | 从东南露台越过点心架及玻璃栏杆看陆家嘴，日夜对照桌面反光和窗灯 |

## 第二版窗户与灯光

保留 29 个网格及原有材质名。客房窗加深到约 28 厘米，窗洞边缘切斜，窗下有外挑滴水线。中塔相邻的窄窗共享房间编号和开灯状态。导出时保留窗面 UV 的整数部分，横向为房间编号，纵向为楼层。小数部分供窗内透视使用，不能把所有 UV 统一压到 0 至 1 之间。

| 网格 | 网页着色键 | 复核方式 |
| --- | --- | --- |
| `Broadway Mansions sashes` | `pudong-glass-broadway-v1` | 816 处窗洞沿用原键。入夜时每间只判断一次是否亮灯，移动视角后窗帘、灯罩和背墙之间应有视差 |
| `Broadway Mansions dining` | `pudong-glass-broadway-hall-v1` | 49 块窗面。近景可见百叶、顶灯、桌灯，跨河远景保留二三层明暗差。旧导出仍能按 `pudong-glass-foyer-v1` 显示 |
| `Broadway Mansions clear panes` | `pudong-glass-structural-v1` | 临街橱窗、旋转门和玻璃栏板保持通透。橱窗内的台灯、茶杯、画框和桌椅均为实体 |

高度以公开资料为准。分层尺寸、后立面、检修道、屋顶设备和家具位置按图估算，画框内容为示意。主入口、前厅和露台采用实体细节。高层客房的室内纵深通过窗面投影表现，未逐间制作可进入的房间。砖缝、布纹、地坪反光及昼夜变化依赖网页着色器，Blender 实体视图只适合核对几何。
