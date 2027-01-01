# Space 的 Blender 编辑流程

Blender 是静态场景的编辑源，Three.js 是网页运行引擎。住宅、公司、海岛地形、上海建筑、桥梁和道路从 Blender 导出；可转动魔方、天气、水面、交通、时间与相机保留实时程序。首次迁移保留现有模型，并不等同于完成实测 1:1 建模或电影级美术。

2026-12-19 开始在已有上海工程中逐栋更新陆家嘴，保留外滩、车辆、灯组、共享纹理和原有相机。新地标也接入网页默认场景。具体改动见[跟踪记录](../../docs/design/space/space-blender-tracker.md)和[地标档案](references/shanghai-landmarks.md)。大文件保存在本地，Git LFS 配置与上传暂缓。公开资料缺少的开间、屋面设备、室内及配光按照片估计。

浦东[船厂 1862 与大八酒廊西餐厅](references/shipyard-1862.md)已建在上海总工程。取景可从临江面的 104 室开始。首次建模脚本已应用，后续直接编辑现有集合。上海作品的场景复用约定见[业务专项](../../docs/contributing/domains.md#space--blender)。

## 文件在哪里

| 内容 | 位置 | Git |
| --- | --- | --- |
| 27 份可编辑原工程 | `design/space/scenes/*.blend` | 维护者在 MacBook Pro 内置盘保存实体文件，Git 忽略 |
| 首次导入清单 | `design/space/scenes/*.import.json` | 跟踪首次导入，不代表后续编辑状态 |
| 网页模型、共享纹理 | `core/packages/client/public/assets/space/blender-v1/` | GLB 和纹理单独打包，JSON 清单入库 |
| Blender 软件 | `blender`（从 `PATH` 查找，可用 `CUBEROOT_BLENDER` 指定） | 仓库外 |
| 首次捕获和历史导出 | `/Volumes/Expansion Y/CubeRoot-Assets/space/` | 仅作历史参考 |
| 新导出中间文件 | 系统临时目录 `cuberoot-space-export-*` | 完成或失败后自动清理 |
| 检查截图、导出日志 | `.tmp/png/space-blender/` | 临时文件 |

**维护者工作位置（2026-12-24）**　正式工程只在 MacBook Pro 内置盘的 `~/Developer/cuberoot.me/design/space/scenes/` 编辑、保存和导出。上海城市使用 `shanghai.blend`。这项约定取代 12 月 19 日的外置盘编辑流程。Mini 的旧链接已失效，Expansion Y 上的制作快照、展示包和 Pro 文稿中的四塔试验版均不作正式源。双机交接和 Syncthing 均不复制工作工程。

开始前核对主机、工程的真实路径和挂载卷。若在 Mini，按电脑连接指南转到 Pro 执行。发现链接、路径缺失或工程位于外置盘时，先停止写入并排查。网页运行资源也从 Pro 当前仓库读取，JSON 清单保留仓库相对路径。Pro 安装的 Blender 5.3.1 可在当前终端用以下命令指定：

```sh
export CUBEROOT_BLENDER="$HOME/Applications/Blender 5.3.1.app/Contents/MacOS/Blender"
```

资产名由 8 种风格 `modern / minimal / cyberpunk / vintage / italian / penthouse / japanese / company` 和 3 种环境 `original / island / shanghai` 组成，例如 `italian-island`。另有上海城市 `shanghai.blend`、连岛渔港 `liandao.blend` 两份独立工程，共 26 份。另有 407 采集室源工程 `company-407.blend`，合入公司场景，不单独占用网站资产名。住宅的 `*-shanghai.blend` 与城市分别加载。

2026-11-03 已按维护者要求从 Windows **剪切迁移**到 Mac：当时 25 份 `.blend` 和 25 份正式 GLB 使用上述仓库路径，初始捕获、历史导出、独立候选及配套截图和报告放在 Mac 的 `CubeRoot-Assets/space/`，历史工作目录位于其 `windows-history/`。保留 2,007 个文件、10,617,111,467 字节，其中 200 个模型文件（包含候选和旧运行资源副本）；逐文件 SHA-256 校验后删除 Windows 对应原件，另重新连接核实 34 个源目录均不存在。

维护者随后明确不保留旧备份，已删除两端的 `.blend1` 等自动备份、旧 `backups/` 目录及 `shanghai-before-*` 操作前快照，共 65 个文件、7,401,188,548 字节。独立候选、恢复版本和烘焙试验工程保留。迁移清单在 Mac 的 `/Users/eula/Documents/CubeRoot-Assets/space/migration-20261103.json`。后文历史记录中的 Windows 备份路径不再代表可恢复文件；代码推送仍不包含这些重资产，未启用 LFS 或发布。

## 阿里巴巴滨江园区 X5 栋 406 和 407

选择「我的公司」会进 [406 办公室](http://localhost:3000/zh/space?company=406)。网页把公司与室内环境一起保存，并清掉前一次上海定位和移动模式。旧存档同时勾选「上海黄浦江」和「我的公司」时优先恢复室内。显式的上海地点链接仍能进入城市。公司入口不需要先等上海资源加载。

打开 [406 窗景](http://localhost:3000/zh/space?company=window) 对照楼下路口，再从[转角江景](http://localhost:3000/zh/space?company=corner)看油罐和黄浦江。两面玻璃、格栅和窗框在 Blender 中建模。窗景取自同一版「上海黄浦江」，用 `IMG_4293` 和窗角照片 `IMG_4295`、`IMG_4296` 校对机位。楼层高度、位置和角度均为估计。六个方向的 90° 画面已打包进公司工程，重建会保留内嵌图。原始取景脚本与渲染在本机 `.local-data/space/x5-406-day/panorama/`。两站共用 `space-company-address.json`，地址按维护者提供的楼栋房号和官网已有的街道门牌分项展示。

打开 [407 采集室](http://localhost:3000/zh/space?company=407) 或从走廊步行进入。编辑 `scenes/company-407.blend` 的 `AUTHORING` 集合并保存，按下方流程用 `refine_company_x5.py` 更新公司工程。`x5_studio.py` 在烘焙前合入室内、天花板与碰撞数据。保持 407 与走廊的门口边界一致。轻量版也从同一份 407 工程生成。房间尺寸按实拍估算，预览图在 `.local-data/space/x5-407/review/`。

从[工位近景](http://localhost:3000/zh/space?company=desk)核对三台电脑与平板的位置。公共区可以分别打开[长桌](http://localhost:3000/zh/space?company=lounge)、[电话亭](http://localhost:3000/zh/space?company=booths)、[茶水间](http://localhost:3000/zh/space?company=pantry)和[沙发区](http://localhost:3000/zh/space?company=salon)。[走拍](http://localhost:3000/zh/space?company=tour)在三维场景内按原片时间前进，支持暂停、拖动进度、调速和切换步行。网页不读参考视频。

本机取景手册在 `.local-data/space/x5-406/review/index.html`。同目录下的 `X5-406-tour-v3-4k.mp4` 是 67.44 秒的有声走拍，`X5-406-desk-v4-4k.mp4` 是 3.47 秒的工位近景。两段都有后期制作的立体声环境音。家具间距、遮挡处和相机高度按实拍估算，不能用作测量依据。

主入口使用 `scenes/company-original.blend`。另外两份环境变体为 `company-island` 和 `company-shanghai`，共用 `scripts/refine_company_x5.py` 及各 `x5_*.py` 模块。更新前按上文核对主机和卷。脚本默认预演，写入前须备份并核对当前文件摘要。屏幕内容使用抽象图形，原始视频和拍摄样张仅留本机。

相机位置取自网页的 `space-room-cameras.json`。改动门洞、地面、家具或路径后，在 `core/` 运行 `node ../design/space/scripts/x5_walkthrough.mts --check` 核对两端轨迹。在仓库根目录用 Blender 后台执行 `design/space/scripts/export_x5_fallback.py`，附加 `-- --check` 校验轻量版本与正式工程。常规导出仍须按下文核对三份 GLB 与清单。

## 世界地图与连岛渔港

在魔方空间的「更多」中打开「世界地图」，或访问 [中国全景](http://localhost:3000/zh/space/atlas)。点连岛灯塔可从卫星图进入三维场景并听到水声。[地标直链](http://localhost:3000/zh/space/atlas?place=liandao)直接到照片机位，点「声音」开启。照片在浏览器内读取，离开页面即释放。没有定位的相片可手动关联连岛，保留手动标记。手动关联的塔位和实拍相机位置分开处理。

- 地标坐标、堤轴、尺度和参考相机共用 `core/packages/client/app/[lang]/space/atlas/liandao.json`。原点是堤头塔轴的海平面投影。Blender 的 +Y 顺第一段堤指向岸边，+X 指向港池，+Z 向上，单位为米。网页使用 glTF 的 Y 向上坐标。参见[连岛定位、影像来源与误差](references/liandao-positions.md)。
- 后续编辑直接打开 `scenes/liandao.blend`。保留 `AUTHORING` 内的灯塔、堤身、渔港和村庄以及 `PREVIEW` 的参考相机。消波块和渔船共用网格，保留实例和材质名称。首次建模脚本 `scripts/liandao.py` 仅用于初始化和程序化造型校正，检测到手工保存或缺少初始记录会停止。不要替换记录绕过手工改动保护。
- 确认 Pro 路径并保存后，在仓库根运行 `"$CUBEROOT_BLENDER" --background design/space/scenes/liandao.blend --python-exit-code 1 --python design/space/scripts/export_scene.py`。同步保留同一版本的 `liandao.glb` 和 `liandao.json` 导出清单，网页按清单校验值区分版本。原工程与二进制模型在本地保存。
- 本项目单独在地图检查照片机位、俯瞰、渔港、黄昏与返回。网页的 `atlas/sea.ts` 和 `atlas/surf.ts` 复用魔方空间的黄浦江水面、波谱和混音器，港内外分别调整浪高与水色。保留照片原件在本地，公开入口的地标缩略图取自渲染画面。

## 日常编辑与查看

1. 用 Blender 打开所需 `.blend`。修改 `AUTHORING` 集合内的模型和材质；`PREVIEW` 是便于编辑的相机、灯光，不导出到网页。若窗口比磁盘文件旧，先确认是否有未保存修改；有修改时另存副本再比较，不直接重新加载或覆盖任一版本。
2. 保存工程。后台导出读取磁盘版本，无法读取尚未保存的界面修改。
3. 在仓库根目录运行指定资产的导出命令：

   ```sh
   cd core && pnpm space:batch --asset modern-original
   ```

   导出全部使用 `--mode all`，仅原环境住宅使用 `--mode original`，海岛及上海住宅使用 `--mode variants`，仅城市使用 `--mode city`。可用 `--blender` 指定其他安装位置，`--plan` 只打印执行计划。脚本按顺序运行，Blender 使用系统可用 CPU 并行度；不会重新导入或保存覆盖 `.blend`。

4. 刷新 [本地魔方空间](http://localhost:3000/zh/space)，选择对应风格与环境。JSON 清单不缓存，模型 URL 带导出内容哈希；同内容纹理共享文件。
   上海网页默认优先走本地流式包以缩短首屏等待。需要查看最新的程序化建筑细节时，将 `NEXT_PUBLIC_SPACE_STREAMING=0` 启动本地站点，改用完整本地城市路径。确认网页版本时，将流式包清单里的源文件摘要和本地上海 GLB 的摘要核对。
5. 检查外观、室内视角、反射、魔方放置，上海还需检查白天、夜景、交通和水面。文件能导出不代表画面已经合格。

普通网格的移动、缩放、拓扑和 PBR 材质能随导出传入网页。网页专用反射、地形、玻璃和夜景着色由原有 Three.js 材质逻辑接回，Blender 任意节点材质不会自动成为网页 Shader。

### 上海光照和天气

在正式 `shanghai.blend` 的 3D 视图按 `Z` 选择「渲染」，用场景灯光和世界环境预览。实体模式只显示工作室光照。实时天气和时间在魔方空间网页选择「上海黄浦江」后展开「场景设置」调整。旧四塔试验版的「上海」天气面板随专用启动器加载，正式工程没有这个面板。

### 从浦西看浦东，从浦东看北外滩

从[阿里巴巴滨江园区](http://localhost:3000/zh/space?shanghai=alibabaAcross)看耀华公寓和老码头，向北看[远东宏信与君康金融广场](http://localhost:3000/zh/space?shanghai=alibabaAcrossNorth)，向南看[前滩](http://localhost:3000/zh/space?shanghai=alibabaAcrossSouth)。走近可看[君康中央庭院](http://localhost:3000/zh/space?shanghai=bankAJ10)、[15 号望江驿](http://localhost:3000/zh/space?shanghai=bankAC01)和[高桩码头](http://localhost:3000/zh/space?shanghai=bankQ01)。换到[船厂看北外滩](http://localhost:3000/zh/space?shanghai=bundEastMarinaAcross)后，设晴天 19:25 复看汇山东港池。

[沿岸资料和估算说明](references/riverfront-banks-20261227.json)列出 35 组 353 个取景点。以每条记录的 id 关联网页机位和模型。取景点包括建筑、庭园、湿地和临水构筑物。另有 bankU11 对应 B01、B02、B05、L04、L09 的共用退台基础。地块、实拍或图纸没有覆盖的部分按记录中的说明估算。网页远处仍会用简化模型，不把缺少高度依据的街区统一拔高。离线对照图册在仓库的 `.local-data/space/banks70/index.html`，保留同目录下的图片。

### 轮船与漫游速度

在底部选「轮船」，点船名和节数换船、调车钟、换镜头。点「拆解」可以选取单个部件，用眼睛图标拆下或装回。驾驶与结构查看共用 `app/[lang]/space/vessels/` 下的模型。查看器切换船型不改变正在驾驶的船。

- [驾驶上海之星](http://localhost:3000/zh/space?shanghai=alibabaAcross&travel=ship)。游船尺度按[江苏海事局试航记录](https://js.msa.gov.cn/art/2024/4/16/art_290_1494350.html)，使用及舞台场景参考[上海市文化和旅游局活动资料](https://whlyj.sh.gov.cn/yshd/20240909/abef649a19ee49b5b5be8e3d99282d92.html)。
- [驾驶安东尼斯](http://localhost:3000/zh/space?shanghai=alibabaAcross&travel=antonis)。散货船尺度依据[入港报道](https://news.sina.com.cn/money/9907/070846.html)和[引航记录](https://www.cnss.com.cn/html/cnss/editor/article/2017/bda50928f421be1528168205bcf9797b.html)。报道未给出 IMO 编号，外观借鉴同年代船舶。两艘船的舱内、设备、运动与声音均有模拟成分。
- W / S 或上下键改变车钟，松手保持指令。A / D 或左右键转舵，空格下停车令，H 鸣笛，V 换视角，C 回正镜头，R 回到航道，E 上岸。实际航速受惯性和水阻影响。
- 速度两边的减号和加号调档。键盘用 `[` 和 `]`。点速度数值后可输入、选档或拖动滑杆，回车完成。无人机用米每秒，其余模式用倍率。不同模式分别记住速度和操控偏好。

### 徐汇滨江和油罐艺术中心

沿岸取景可从[国际传媒港连桥](http://localhost:3000/zh/space?shanghai=westBundMediaCrossing)走向[梦中心旧厂房](http://localhost:3000/zh/space?shanghai=westBundFactory)、[逸扉酒店入口](http://localhost:3000/zh/space?shanghai=westBundWharfEntrance)和[滨江阶梯](http://localhost:3000/zh/space?shanghai=westBundWharfTerrace)。对岸可直接进入[友城公园长厅](http://localhost:3000/zh/space?shanghai=qiantanFriendshipHall)。连桥梁底、厂房、酒店水庭和滨江餐饮外观分别参照 [sbp](https://www.sbp.de/en/project/media-port-bridge-on-longteng-avenue/)、[MVRDV](https://www.mvrdv.com/projects/847/gate-m-west-bund-dream-center)、[凯悦图集](https://www.hyatt.com/urcove/en-US/uc061-urcove-shanghai-xuhui-west-riverside/gallery)和[宝莱纳西岸店](https://www.bln-restaurants.com/zh-hans/paulaner/west-bund/)。未实测的尺寸、夜间灯光、室内陈设为近似还原。

[俯看油罐](http://localhost:3000/zh/space?shanghai=alibabaTanks)时，左上角可以切换空间或搜地点，右上角可以改时间、天气和管理布局。地点按徐汇滨江、外滩、浦东分组。选「徐汇滨江」再点「油罐艺术中心」可以浏览 21 个机位。输入「郁金香」「舷窗」「芒草」「雾喷」可直接查找。底部切换环绕、步行、骑车、乘车、轮船和无人机。窄屏把拍照、沉浸和摆放魔方收在右上角的更多操作里。

- [沿花径步行](http://localhost:3000/zh/space?shanghai=tankMeadow&travel=visit)或从左下角「导览」选步行路线。可随时接管镜头。
- [一号罐郁金香](http://localhost:3000/zh/space?shanghai=tankTulips)、[二号罐螺旋天台](http://localhost:3000/zh/space?shanghai=tankSpiral)、[四号罐芒草穗](http://localhost:3000/zh/space?shanghai=tankPlumes)、[水院](http://localhost:3000/zh/space?shanghai=tankWater)适合近看园艺和材料。
- [龙腾大道骑车](http://localhost:3000/zh/space?shanghai=westBundLongteng&travel=bike)、[阿里园区](http://localhost:3000/zh/space?shanghai=alibabaGate)、[沿江栈道](http://localhost:3000/zh/space?shanghai=westBundSkywalk)、[穹顶南门](http://localhost:3000/zh/space?shanghai=westBundDomeEntry)和[从智塔航拍](http://localhost:3000/zh/space?shanghai=westBundAI&travel=flyby)可检查周边衔接。

本机离线图册在仓库根目录的 `.local-data/space/xuhui-tank-20261225/gallery/index.html`，与同目录下的 `views/` 和 `west-bund.mp4` 一起保留。图册含 78 个室外机位、34 张不同时刻的对照图、8 张界面图和 21 段实录。只有进入互动场景时需要启动本机网站。范围、估算部分和后续编辑见[西岸参考档案](references/alibaba-xuhui.md#2026-12-25-油罐花园与西岸建筑群)。

### 外白渡桥和上海海鸥丽晶酒店

在[本地魔方空间](http://localhost:3000/zh/space)从左上角选择「上海黄浦江」，点放大镜搜「外白渡桥北岸」。可输入楼名、房间或中英文别名。左右箭头切换同组机位。宽屏点机位名可搜索，窄屏点底部机位名可复位。「场景设置」沿用同一个城市模型，切换天气或时间时保留步行、乘车和无人机状态。

| 本机入口 | 操作 |
| --- | --- |
| [走进丽晶](http://localhost:3000/zh/space?shanghai=regentDoor&travel=visit) | 从落客门廊穿过玻璃门，绕过花台沿旋梯到二层。点「自己走」、按空格、移动或拖动视角可接管。系统开启减弱动态效果时从大堂静止起步 |
| [从丽晶江景房走到阳台](http://localhost:3000/zh/space?shanghai=regentRoom&travel=visit) | 「导览」也可选[孔雀厅](http://localhost:3000/zh/space?shanghai=astorGate&travel=visit)、[红楼券廊](http://localhost:3000/zh/space?shanghai=redHallSteps&travel=visit)、[世界会客厅](http://localhost:3000/zh/space?shanghai=receptionEntry&travel=visit)、[过桥去黄浦公园](http://localhost:3000/zh/space?shanghai=creekBridge&travel=visit)或[从江边到丽晶](http://localhost:3000/zh/space?shanghai=suzhouQuay&travel=visit) |
| [南苏州路滨河花园](http://localhost:3000/zh/space?shanghai=creekGarden&travel=walk) | 沿水边向西到过街处，可进入[新天安堂北门](http://localhost:3000/zh/space?shanghai=unionGate&travel=walk)。也能从[音乐厅](http://localhost:3000/zh/space?shanghai=unionHall&travel=walk)起步 |
| [客房内步行](http://localhost:3000/zh/space?shanghai=regentRoom&travel=walk) | 按 WASD 行走，按方向键或拖动环顾，低头看身体。「步行起点」切换样板房、套房、餐厅、上海大厦、桥面和纪念塔等。不同客房和楼层从起点菜单进入 |
| [在黄浦路骑车](http://localhost:3000/zh/space?shanghai=regentDoor&travel=bike) | W 蹬车，A、D 转向，空格制动，F 切换定速。拖动或用方向键看两侧 |
| [从外白渡桥乘车](http://localhost:3000/zh/space?shanghai=waibaiduNorth&travel=car) | 默认乘坐 Cybercab。按空格制动，F 切换定速，C 回正，T 掉头，E 下车。可自由驾驶或加入沿江导览 |
| [无人机](http://localhost:3000/zh/space?shanghai=regentSky&travel=drone)和[低空航拍](http://localhost:3000/zh/space?shanghai=regentSky&travel=flyby) | WASD 平移，E 或 R 上升，Q 或 F 下降，拖动或用方向键转镜头，滚轮变焦。空格启动或暂停低空航线。默认速度下约 71 秒，从纪念塔绕过外白渡桥，经过俄罗斯总领事馆，最后升到丽晶上空。「环绕航拍」从高处环绕河口。键盘 B 俯瞰，C 或手柄 RB 平视，H 返航 |

骑车、骑摩托车或操控无人机时，在速度旁点「跟随」或「POV」，也可以按键盘 V 或手柄 Y。跟随视角能看见骑手或机身，第一人称（POV）从骑手眼睛或无人机镜头向前看。默认使用 POV，各模式分别记住选择。遇到遮挡时跟随镜头会收近，离开后自动恢复。[查看三组视角对比](progress/index.html#work/pov)。

按 I 进入沉浸模式。在桌面浏览器里按 M 或点「鼠标环顾」后，移动鼠标即可转向。M 或 Esc 释放鼠标。浏览器未允许锁定指针时，仍可拖动环顾。U 隐藏或显示操作，P 在本机保存带地图署名的 PNG。Esc 依次关闭设置、恢复操作和退出当前模式。

「场景设置」在普通和沉浸模式下均可用。入夜后，切换「外白渡桥夜灯」可看不同配色。可选清晨、白天、黄昏和夜景，也能手动输入时间、切换天气和江水颜色。「我的外套」和「戴眼镜」保存在本浏览器的 `cuberoot.space.outfit.v1`，独立于住宅布局。可从[丽晶双镜盥洗台](http://localhost:3000/zh/space?shanghai=regentVanity&travel=walk)看镜中角色，或从[江景阳台](http://localhost:3000/zh/space?shanghai=regentView&travel=walk)看陆家嘴。

链接只指定初始视角及游览方式，保留浏览器里原有住宅和魔方布局。网页使用本机 GLB 和贴图，首次读入会显示字节进度。

这一版的本地实录在 `.local-data/space/bund-riverside-20261224/review/regent-room.mp4`。上一版的离线图册位于仓库根目录下的 `.local-data/space/bund-north-20261224/gallery/index.html`。直接用浏览器打开可看 128 张截图、漫游实录和三种光线下的航拍。图册与同目录的图片、视频应一起保留。要直接控制场景，请先启动本地网站，再点图册里的本机入口。

模型范围和照片依据见[丽晶外观](references/bund-regent.md)、[丽晶室内](references/bund-regent-interiors.md)、[海湾大厦](references/bund-panorama.md)、[上海大厦](references/bund-broadway.md)、[俄罗斯总领事馆](references/bund-consulate.md)、[浦江饭店与外白渡桥](references/bund-astor.md)、[纪念塔](references/bund-heroes.md)、[苏州河口和滨河花园](references/bund-riverside.md)、[北外滩红楼](references/bund-red-hall.md)、[世界会客厅](references/bund-reception.md)、[新天安堂](references/bund-union.md)及[外滩源一号](references/bund-waitanyuan.md)。客房、亮灯和家具按公开资料推算。室外步行和行车沿选定道路及桥面，手动飞行可越过建筑。人物使用通用造型。

### 车辆和试车场

| 车型 | 进入上海 | 拆解 | 12 公里封闭试车场 |
| --- | --- | --- | --- |
| 仰望 U9 Xtreme | [海鸥丽晶门前](http://localhost:3000/zh/space?shanghai=regentEntrance&travel=u9x) | [车身和四电机](http://localhost:3000/zh/space?vehicle=u9x) | [直线试车](http://localhost:3000/zh/space?vehicle=u9x&track=straight) |
| 约翰迪尔 6R 185 | [油罐花径附近](http://localhost:3000/zh/space?shanghai=tankMeadow&travel=tractor) | [直列六缸和后悬挂](http://localhost:3000/zh/space?vehicle=tractor) | [空载](http://localhost:3000/zh/space?vehicle=tractor&track=straight)、[挂 900 公斤后配重](http://localhost:3000/zh/space?vehicle=tractor&track=weighted) |
| 摩托车 | [西岸骑行](http://localhost:3000/zh/space?shanghai=tankMeadow&travel=motorcycle) | 跟随和第一人称（POV） | 仅在城市骑行 |

上海乘车时点「换车或拆解」。在装配台切分组、选具体零件、分解或单独拆下。切组保留拆装进度，「还原整车」重置装配。进入试车场时使用可行驶的整车，试车结束按 Esc 回到装配台。后配重可单独挂上或卸下试车。换漆在本机保存。直接打开装配台和试车场时无需先加载上海。

W 加速，S 制动并在持续按住时倒车，A、D 转向。按住空格可刹停且不会挂倒挡。方向键或拖动环顾，V 切换视角，H 升降后悬挂，K 暂停，R 在试车场重新起跑。道路驾驶有单独的速度上限。试车场可切换干湿路面，记录加速分段和手动制动距离，靠近终点时自动减速。成绩仅供比较本机游戏模拟。

U9 Xtreme 以[吉尼斯单向量产车速度纪录](https://www.guinnessworldrecords.com/world-records/791226-highest-speed-achieved-by-a-production-car-in-a-single-direction-run)的 503.17 km/h 为干地校准目标。结构参考[比亚迪技术说明](https://media.byd.com/focus-technique-de-la-yangwang-u9-a-la-yangwang-u9-xtreme-detentrice-du-record-mondial-de-vitesse/?lang=fra)。6R 185 参考[约翰迪尔车型手册](https://www.deere.com/assets/pdfs/common/products/tractors/jd1448-6r-brochure-2021.pdf#page=50)、[DLG 试验报告](https://pruefberichte.dlg.org/filestorage/2208-0035_JD-6R-185_e.pdf#page=5)和[Quicke 后配重](https://quicke.com/q-bloq-multi-attach-jd-900-green-11257026-12)。两车的内部布局、外观曲面、摩擦系数、湿地表现和部分尺寸采用估算。机械运动用于解释工作原理，没有原厂制造图纸或同条件实车验证。

独立窗口和离线使用方式见 [Mac 本地版](mac/README.md)。

## 后台工作，不占用桌面

自动处理默认使用 Blender 后台 Python 和无头浏览器，不激活可见窗口、不发送鼠标键盘输入。批处理隐藏窗口，使用系统可用 CPU 并行度。预览默认使用 CPU；仍会使用 CPU、内存和磁盘。

保存工程后，可直接渲染某个已有相机：

```sh
cd core && pnpm space:batch --asset italian-original --preview-camera Bathroom
```

住宅相机可用 `Overview`、`"Living room"`、`Study`、`Bedroom`、`Bathroom`、`Courtyard`、`Garage`、`Cinema`、`Gym`；公司工程预置 `Overview`、`"Living room"`、`"406 workstation"`、`"406 window"`、`"406 corner"`、`"407 studio"`、`Study`、`Courtyard`、`"X5 pantry"`、`"X5 lounge"`。城市预览可使用 `space-shanghai-cameras.json` 中的网页机位键或英文名称，例如 `jinmaoEntrance`、`jinmaoBase`、`swfcSkywalk`；工程里原有的 `Overview`、`"Jin Mao"`、`"Jin Mao crown"` 等相机按原名继续可用。图片和日志输出到 `.tmp/png/space-blender/`。预览不会保存修改源工程，也不会导出网页资源。

```sh
cd core && pnpm space:batch --asset shanghai --preview-camera jinmaoBase
```

`preview_cameras.city_camera(scene, 'jinmaoBase')` 也可在已打开上海工程的 Blender Python 控制台中调用。它转换网页坐标与垂直视场角，创建或复用 `PREVIEW` 中的 `Web review | …` 相机，明确标记不导出；它不会保存工程或覆盖同名的手工相机。此 helper 只返回相机，查看时将其设为当前场景/视口相机。网页窄屏的视场角及外景后退适配仍须在网页检查。

预览脚本把 `spaceLights` 中的网页面光源转换为临时 Blender Area Light，功率换算用于看清室内，不是现场光度校准。网页反射与专用材质仍需在网页验收，不能用这张 Cycles 图片代表网页画质。

## 场景属性约定

- 保留原对象的 `spaceId`、材质标记、自定义顶点属性与 Scene 的 `space_asset / space_schema / space_contract`。它们标记水面、反射、屋顶、灯光、交通模板及夜景建筑。新增要导出的对象设 `space_export = true`；预览辅助对象不设置。
- 碰撞框和运行灯光分别来自根对象的 `spaceObstacles / spaceLights`；可放置表面由网格的 `spaceSurface` 标记识别。改变房屋布局、墙体或家具占地时，需要同步更新碰撞与灯光数据，并检查表面标记，不能只移动外观网格。改变整个场景坐标会影响网页的预设相机与动态路线。
- 交通模型作为动态实例模板使用；调整其几何后应应用对象变换并检查网页朝向。不要删除动态绑定对象。
- 室内默认相机坐标共用 `core/packages/client/app/[lang]/space/space-room-cameras.json`；上海机位、近裁剪、视场角与窄屏视场角共用同目录的 `space-shanghai-cameras.json`。Blender 按坐标轴约定转换，网页 `view()` 与 `resize()` 复用相同视场角选择。`repair_scene_cameras.py` 仅修正首次迁移留下的旧住宅预览相机，保留已被手工修改的位置和朝向；普通模型编辑不需要运行它。
- `capture.ts`、`import_scene.py`、`upgrade_scene.py` 仅用于首次迁移及旧合同升级；日常只使用 `batch.mts` / `export_scene.py`。不要用旧程序重新生成已手工编辑的工程。

## 验收

### 外滩近景灯光编辑

和平饭店、江海关和汇丰在 `AUTHORING | Bund light rigs (metadata export)` 集合内各有 6 盏原生 SPOT 灯。直接修改灯具的位置、旋转、颜色、Spot Size、Blend 和 Custom Distance；对象自定义属性 `spaceCandela` 控制网页强度，Blender 的 Power 仅用于 Blender 预览，两者没有现场光度标定。灯具是合并多盏现场灯的视觉代理，不能当作实测灯位。

每盏灯保持所属建筑的父子关系及唯一 `spaceFacadeSlot`（0 至 5），不设置 `space_export`。正常导出时 `facade_rig.py` 将当前灯具转换为 Y-up 的 `facadeLighting.lamps`，不保存回源工程；网页复用原有 6 盏带阴影灯。缺灯、重复槽号、错误类型或非法强度会拒绝导出。建筑的 `facadeLighting.centre` 是局部 Y-up 选光中心；`washTop` 控制旧有立面补光退让的高度，0 表示保留绝大部分补光。高处未被近景灯覆盖的石材仍使用原有远景补光。

铜顶材质可用 `spaceRoofWash = { bottom, top, color }` 调整远景补光；高度为网格局部 Y-up 米制坐标，颜色为线性 RGB，必须有限、在 0–1 内且 `top > bottom`。它是网页补光近似，不是 Blender 节点或烘焙结果；改动屋顶顶点或本地原点后同步校准高度。和平饭店当前六灯为四盏绿色坡面代理灯和两盏暖色冠部代理灯，近景屋顶随所属建筑的灯光权重退让，未设置该材质属性的屋顶保持原公式。

金茂入口在 `AUTHORING | Jin Mao entrance lights (metadata export)` 中有六盏同合同的 SPOT 灯，南、东、北各两盏，当前 `spaceCandela` 分别为 180 / 60。它们接入既有六灯池，不增加同时启用的灯数。竖肋材质可用 `spaceIlluminationHeight = { bottom: 10, top: 45 }`：在网格局部 Y-up 10 m 以下关闭该材质的整片夜间补光，到 45 m 平滑恢复原强度；直接光照、白天材质和其他灯具不受此渐变影响。高度必须有限且 `top > bottom`，修改网格原点或顶点后须重新校准。`refine_jin_mao_lighting.py` 的一次性 `prepare` / `save` 已执行，后续直接编辑现有灯具和材质，不再重建该修订。

镜头转向邻栋时，网页将旧灯和立面补光同步渐变，在近景灯强度归零时换灯位，再渐亮新灯；单程按 0.3 秒计算，低帧率下因帧间隔限幅会延长。过渡使用独立于天气开关的帧时间，完成后停止额外绘制；渐变期间不重复刷新静态阴影。此机制消除整组灯瞬间换位，但没有消除近景灯与远景补光的配光差异，仍须逐栋校准并继续评估烘焙照明。

`author_bund_lighting.py` 仅用于本次首次建立灯组，已有 `spaceFacadeRig` 修订时拒绝覆盖。后续编辑现有灯具并正常导出，务必在网页查看整栋、斜侧、白天和夜间；Blender 预览与网页 PBR 仍有差异。

单栋照明烘焙研究使用 `probe_facade_bake.py`，仅输出到 `.tmp/png/space-light-bake/`，不修改正式城市或网页资产。现已通过单平面数值与 EXR 方向校准；汇丰通过临时焊接副本改善光照 UV 密度，完成 2K / 4K 烘焙及浏览器正面、斜侧、近景对照。4K 明显改善柱身长黑线，但柱头细缝、暗部噪点和阴影边缘仍未通过近景验收。正式接入、反射和完整夜景待验，不能作为正式导出工具使用。复现步骤、技术来源和待验收项见[实验记录](references/facade-baking.md)。

在仓库根运行 `node design/space/scripts/capture-server.mjs`，再用浏览器访问 `http://127.0.0.1:3016/verify`。它检查原有 25 个空间场景的几何、表面、反射和城市运行绑定，结果在页面和 `window.verification`。单资产可加 `?asset=modern-original`。该检查不需要 GPU，实际光照效果仍须在 `/zh/space` 检查。

打包器检查：`uv run python -m unittest discover -s design/space/scripts -p test_pack_gltf.py`。前端逻辑改动在 `core/` 运行 `pnpm --filter @cuberoot/client typecheck` 及适用的 Space 测试；开发服务器运行时不执行 Next build。

## 备份与发布

2026-09-09 用户确定后续资产版本管理使用 Git LFS，但暂不配置或上传。`.blend` 和必要原始贴图通过 LFS 保存版本，脚本、文档和清单继续普通 Git；`.blend1`、缓存和临时渲染不入库。网页 GLB 和运行贴图按资源发布流程提供，不能把 LFS 当成网页资源地址。恢复资产入库时同步配置 `.gitattributes` 与精确忽略例外，核对 LFS 指针、用量预算及干净检出；不要用 `git add -f` 将大文件塞进普通 Git。

源工程和网页 GLB/纹理被 Git 忽略，提交代码不会备份这些重资产。若另行安排版本备份，需同时包含 `design/space/scenes` 与 `client/public/assets/space/blender-v1`。2026-11-03 已按维护者要求删除旧 `.blend1`、`backups/` 和操作前快照；历史记录中的 Windows 备份路径已失效，当前正式源与运行资源均在 Pro 内置盘，详见[文件在哪里](#文件在哪里)。

### 上海网页加载和增量发布

本机开发默认加载 Blender 分片。生产构建检查同源资源清单、导出版本、依赖和包内文件，校验通过后自动启用分片。没有配套资源的普通 checkout 仍用 `shanghai-v1` 中的地图、天际线和远景，在 Web Worker 中补近景。提交网页代码不会自动上传 Blender 工程、分片和贴图。

修改 `lujiazuiSites` 的生成器、底图或标牌字库后，在仓库根运行 `node design/space/scripts/shanghai-preview.mjs` 更新远景。发布新版本时同步修改文件名的日期和加载路径，保留旧页面引用的版本。检查对应机位的昼夜、远近切换和室内步行。生成器只读公开地图和程序化模型，不能覆盖 Blender 工程。

2026-12-29 本机上海导出为 4,152,134,200 字节。分片包含 1,226 个近景区块，首批 Meshopt 基础层为 114,845,030 字节。另有清单、贴图、地图和通用资源，后续加载的区块取决于镜头与玩家位置。重新导出后在仓库根目录依次运行以下命令。

```sh
node design/space/scripts/shanghai-stream.mjs build
node design/space/scripts/shanghai-stream.mjs plan
node design/space/scripts/shanghai-stream.mjs sync
node design/space/scripts/shanghai-stream.mjs verify
node design/space/scripts/shanghai-stream.mjs manifest
```

`build` 从当前导出生成 `.local-data/space/shanghai-stream/` 并复核几何。旧库需更新清单时运行 `node design/space/scripts/shanghai-stream.mjs refresh-manifest`，然后依次执行 `plan`、`sync`、`verify`。`plan` 只比较差异。`sync` 补齐内容变化的对象并在最后替换本机 `public/assets/space/shanghai-stream/index.json`。旧对象保留给已打开的页面。分片失败时尝试备用基础层或同源标准场景，避免自动读取整座城市的原始 GLB。要复核完整 GLB，可在本地开发环境设置 `NEXT_PUBLIC_SPACE_STREAMING=0`。

同一批修改底图和模型时，参考[楼高核对方法](references/shanghai-height-estimates-20261229.md)。把新版 `huangpu.json` 和 `SOURCE.json` 放入 `.local-data/space/shanghai-stage/shanghai-v1/`，仅本批的 `build`、`refresh-manifest`、`plan` 和 `sync` 同时设置 `CUBEROOT_SPACE_STAGE=1`、`CUBEROOT_SPACE_STAGE_MAP=1`。先检查清单和底图散列，更新后取消这两个变量再运行 `verify` 和 `manifest`，核对本机网页实际使用的文件。只换模型时不要启用地图暂存开关。

`manifest` 读取分片索引和 `shanghai.json`，更新 `design/space/references/shanghai-resource-manifest-20261227.json`。按 `sites[].id` 查找网格归属、轮廓、近远景、碰撞、音频及资料来源。`null` 表示未核实，`observed` 只表示事后读取到的工程哈希。运行 `node design/space/scripts/shanghai-stream.mjs audit-manifest .tmp/scratch/<独立目录>` 可单独生成审查副本。

`node design/space/scripts/shanghai-stream.mjs delta <上次的index.json>` 只列出差异，不联网。将来单独发布时先提供按哈希命名的文件，再发布对应的 `blender-v1/shanghai.json` 和分片索引。`.glb.gz` 须传输原始压缩字节。若构建机无法访问由部署端提供的资源，确认同源资源已就绪再显式设置 `NEXT_PUBLIC_SPACE_STREAMING=1`。`NEXT_PUBLIC_SPACE_BLENDER=1` 控制其他 Blender 场景的选择，需同时提供相应房间 GLB、贴图和清单。

发布前可用只读审计核对资源清单、文件大小、Meshopt、Basis/KTX2 和原生 LOD 扩展：

```sh
node design/space/scripts/audit-space-assets.mjs --check
```

加 `--json` 输出机器可读的清单。审计只读取 GLB 的 JSON chunk，不会把整座城市载入内存，也不会修改资源。

Blender 和 glTF 插件来源已加入网页的“来源与致谢”，统一数据在 `credits_data.json`；建筑及天气等既有资料见 [来源记录](../../docs/design/space/space-sources.md)，迁移状态见 [跟踪文档](../../docs/design/space/space-blender-tracker.md)。

2026-12-25 已完成[阿里滨江室外增量](references/alibaba-xuhui.md#2026-12-25-滨江室外增量)。新增网页和 Blender 视角“阿里滨江与油罐”“阿里园区南入口”“油罐艺术中心”。请继续编辑当前工程的 `AUTHORING | West Bund exteriors` 集合。

阿里巴巴徐汇滨江 X/Y/Z 三块园区已保存 `alibaba-xuhui-y-20260912` 与 `alibaba-xz-20260912` 修订并导出到本地网页，入口为“阿里园区全景”“X 区艺岛”“Y 区主楼”“Y 区中庭”“Z 区方案”“Z 区中庭”。X/Y 对照建成照片；Z 采用 SOM 2022 年设计资料，尚未核实竣工状态，三块园区仍有估算尺寸。`refine_alibaba_campus.py`、`refine_alibaba_districts.py` 都是首次增量脚本，已有各自修订时拒绝重建；后续编辑当前 `shanghai.blend`，再运行 `batch.mts --asset shanghai`。实拍、来源和待修细部见[园区参考档案](references/alibaba-xuhui.md)。下文和平饭店与环球金融中心未保存候选仍保持候选状态；其旧源指纹已因园区保存失效，合入前必须以当前工程重新生成增量候选，禁止用旧候选整城覆盖。

Y/Z 中庭已分别保存 `alibaba-y-court-light-20260912`、`alibaba-z-court-light-20260912`，该批完成时有五组 Blender 作者灯，网页共用六盏近景灯；Y 夜间每盏 850 cd，Z 夜间四盏 1,200 cd、两盏 500 cd。`refine_alibaba_courtyard_lighting.py` 是首次增量工具，已有对应灯组时拒绝重跑；后续编辑现有灯具并正常导出。地面和标识配光为网页目测校准，尚非实测光度，远景照明仍需改进。

环球 100F 随后保存 `swfc-hall-lighting-20260913`，现共六组 Blender 作者灯。`AUTHORING | SWFC hall light proxies` 的六盏灯继续共用网页灯池，每盏 120 cd 为视觉估计，不代表 20 个实物筒灯的测量光度。根对象 `facadeLighting.interiorBounds` 使用局部 Y-up 坐标，让厅内相机原地转向时保持选中该灯组。`refine_swfc_hall_lighting.py` 已首次应用，禁止重跑覆盖；后续编辑现有工程、正常导出，并复查日夜与转身效果。[灯具实拍及估算边界](references/swfc-top.md#2026-09-13-筒灯扶手与夜间实拍)。

最新树冠和树池修订为 `alibaba-landscape-20260912`：675 个树冠改用镂空枝叶贴图，79 个树池补内凹种植面，14 个景观对象补尺度 UV 和表面纹理。原始贴图已打包进 `.blend`，来源在网页和园区档案中；树种及材质仍为视觉替代。`refine_alibaba_landscape.py` 已完成首次应用，禁止重跑覆盖当前工程；后续直接编辑现有工程并正常导出。

最新围护细部修订为 `alibaba-envelope-20260912`：X 七栋楼补玻璃后方的空间层次与屋顶机组格栅；Y 补折面包边、板缝、密集檐底格栅及入口五金，并清除原有门口的遮阳条和底座遮挡；Z 补连廊底板缝、滴水边和光伏支架。三次候选已复看，`refine_alibaba_envelope.py --round 2 --apply` 已保存；禁止重新应用，继续编辑当前工程。细部尺寸仍有估算，Z 仍依据 2022 年设计资料，参见[园区档案](references/alibaba-xuhui.md#围护结构与入口细部增量)。

其后已保存庭院修订 `alibaba-courtyard-20260912`：Y 公共中庭补细石材分格、线性排水格栅、四处加长树池与低绿篱。`refine_alibaba_courtyard.py --round 2 --apply` 已执行，不得重复应用；源指纹和已审候选脚本哈希必须同时匹配。尺寸及植物为照片对照估算，参见[庭院档案](references/alibaba-xuhui.md#庭院铺地与种植池增量)。后续从现有工程增量编辑，不回用旧候选覆盖。

金茂的实拍对照、首次精修脚本和后续编辑边界见[参考档案](references/jin-mao.md)。已有精修标记的工程禁止用首次建模脚本覆盖；日常继续编辑 `.blend` 并导出。

环球金融中心、上海中心与外滩 24 栋的实拍对照、细部增量及审图见[上海地标档案](references/shanghai-landmarks.md)。`refine_shanghai_landmarks.py` 同样是首次增量工具；已保存版本带修订标记，重复执行会拒绝覆盖。可加 `--review-saved` 只生成检查图，不修改源工程；日常导出仍运行 `batch.mts --asset shanghai`。

亚细亚凹廊与上海总会双亭的增量工具为 `refine_bund_galleries.py`，本地工程已带 `bund-galleries-20260909` 标记。后续审图仅用 `--review-saved --focus 1`（亚细亚）或 `--focus 2`（总会），可加 `--night`；禁止重新运行 `--apply` 覆盖艺术编辑。继续建模应编辑现有工程，再导出。

上海总会窗组与檐口的增量工具为 `refine_bund_windows.py`，已保存 `bund-windows-20260909` 标记。后续使用 `--review-saved` 检查当前工程，可加 `--oblique` 同时渲染侧面、`--night` 检查夜间结构。默认候选和 `--apply` 都会拒绝在已有本批标记的工程上重复建模；继续修改现有工程，再按正常命令导出。参考依据、三轮纠错和未达标项见[第四批参考档案](references/shanghai-landmarks.md#第四批上海总会窗组与檐口)。

汇丰柱廊、江海关铜饰与和平饭店铜顶的增量工具为 `refine_bund_hero_details.py`，当前工程已保存 `bund-hero-details-20260909` 标记。后续审图用 `--review-saved --focus 12`，楼号可选 `12 / 13 / 20`，加 `--close` 看细部、`--night` 看夜间结构，`--suite` 依次生成三栋日夜图。已有本批标记时禁止重复作者操作；继续编辑当前工程，不用首次脚本覆盖。原始实拍来源、程序纹理说明与未完成项见[第五批参考档案](references/shanghai-landmarks.md#第五批汇丰柱廊江海关铜饰与和平饭店铜顶)。

江海关窗带与和平饭店上部立面的增量工具为 `refine_bund_frontages.py`，当前工程已保存 `bund-frontages-20260909` 标记。后续审图用 `--review-saved --focus 13 --close`，楼号可选 `13 / 20`，可加 `--night`；`--review-saved --suite` 生成两栋日夜近景及江海关钟下格栅近景。已有标记时拒绝重复建模，保存前检查磁盘源未被其他编辑器修改。照片依据、三轮修正和剩余项见[第六批参考档案](references/shanghai-landmarks.md#第六批江海关窗带与和平饭店上部立面)。

和平饭店中下部窗带与底层拱窗的增量工具为 `refine_peace_riverfront.py`，当前工程已保存 `peace-riverfront-20260909` 标记。后续仅用 `--review-saved --suite` 渲染日间近景、整栋日景、夜间结构及入口近景；已有标记时拒绝重复建模，保存前核对磁盘源未被其他编辑器修改。继续编辑当前工程并导出，不重复执行首次作者脚本。照片依据、三轮纠错和未达标项见[第七批参考档案](references/shanghai-landmarks.md#第七批和平饭店临江窗带与底层拱窗)。

江海关屋顶侧亭与钟楼基座的增量工具为 `refine_customs_roof.py`，当前工程已保存 `customs-roof-20260910` 标记。后续用 `--review-saved` 渲染近景，`--wide` 看整栋、`--night` 看夜间结构；已有标记时拒绝重复建模，保存前检查磁盘源未变化。审图与作者报告分开命名，临时灯光不保存。实拍依据和剩余问题见[第八批参考档案](references/shanghai-landmarks.md#第八批江海关屋顶侧亭与钟楼基座)。

2026-09-10 已串行合并[和平饭店铜顶](references/peace-crown.md)、[江海关檐口接缝](references/customs-junctions.md)和[汇丰鼓座与穹顶](references/hsbc-drum.md)，对应脚本为 `refine_peace_crown.py`、`refine_customs_junctions.py`、`refine_hsbc_drum.py`。当前工程分别带 `peace-crown-20260910`、`customs-junctions-20260910`、`hsbc-drum-20260910` 标记；江海关另带玻璃收口修订。三份 CLI 均不保存主工程，已有修订禁止重复作者操作；用 `--review-saved` 只读审图，继续修改当前工程后正常导出。最终 GLB 新增 387 处表面检查通过，三栋网页日夜已实际复查；后续已纠正铜顶与石材贴图的颜色编码，真实反照率、穹顶及基座配光仍未达标，不能把结构检查当作 1:1 或电影级完成。

四张既有颜色贴图已通过 `refine_bund_color_encoding.py` 增量修正，工程带 `spaceBundColorEncodingRevision = bund-albedo-srgb-20260910`。该工具默认只生成临时候选，`--apply` 要求同一源文件的候选报告并先备份；已有标记时拒绝重复编码。不要重新运行整栋生成器。Blender 非浮点 sRGB 图像的像素写入需要编码后的颜色，法线等数据贴图保持原值；校准、正式导出与网页证据见[颜色编码记录](references/peace-crown.md#铜顶与三栋石材的颜色编码修正)。

和平饭店铜顶夜间配光已保存 `spacePeaceNightRevision = peace-night-roof-20260910`，六盏既有灯及两份铜材质经正常导出进入网页。`refine_peace_night_lighting.py` 默认只生成候选报告，`--apply` 要求同一源文件的候选报告并先备份；已有修订时拒绝重跑。后续继续编辑当前工程并导出；四轮实拍对照、日夜检查与剩余差距见[夜景档案](references/peace-crown.md#夜间铜顶配光2026-09-10)。

江海关已保存 `spaceCustomsNightRevision = customs-night-lighting-20260910`，四盏下部、两盏上部代理灯及 `washTop=43` 经正常导出进入网页。`refine_customs_night_lighting.py` 与和平饭店脚本共用 `facade_rig.py` 的候选、源漂移和备份检查；已有修订时拒绝重复执行。三轮取舍、正式日夜及三视点检查、仍偏暗的塔冠与待补檐线见[夜景档案](references/customs-junctions.md#2026-09-10-网页夜景照明保存与复验)。

## 2026-09-10 和平饭店中央入口候选，视觉未通过

`refine_peace_central_arch.py` 的 candidate03 已后台导出隔离 GLB，**32 nodes、30 meshes、12,889,748 字节**，SHA-256 为 `b893d694a8611cb1d0a112d6bb5161ff15e03d170c9a26e2d14d35f8fe080761`；[候选报告](../../.tmp/png/space-peace-central-arch-20260910/candidate03/candidate-report.json)记录 `saved=false`、`officialAssetsWritten=false`、源指纹未变。candidate02 已修正 candidate01 遗漏的 `spaceFacadeDetail.stoneMeshes` 计数为 4；candidate03 仅在原 `/1` 石材线脚追加两小盒裁切，清除入口两侧残块，保留其余几何、UV、法线和归档检查。正式上海 GLB 仍为 **310,655,468 字节**。

主 Agent 已在真实 `/zh/space` 临时注入 candidate03：26 个原网格只替换几何并保留现场材质，4 个新增网格复用对应现场材质及适用的灯光属性。[网页报告](../../.tmp/png/space-peace-central-arch-20260910/candidate03-runtime.json)确认 **30 项全部通过**：原 10 条门玻璃与 6 条保留探针，加 8 条残块清除和 6 条邻窗、窗台、拱顶保护检查，未修改实际材质朝向；[candidate02 负对照](../../.tmp/png/space-peace-central-arch-20260910/candidate02-residual-negative.json)的 8 条清除检查全部失败、6 条保护通过。主 Agent 已逐张查看[入口日景](../../.tmp/png/space-peace-central-arch-20260910/web-candidate03-entrance-day.png)、[入口夜景](../../.tmp/png/space-peace-central-arch-20260910/web-candidate03-entrance-night.png)、[斜侧夜景](../../.tmp/png/space-peace-central-arch-20260910/web-candidate03-oblique-night.png)，与[Commons 实照](https://commons.wikimedia.org/wiki/File:Peace_Hotel_20250503.jpg)对照，确认两残块消失。

**整体视觉仍未通过：**中央门夜间仍黑，缺少实拍中的暖色上扇与入口层次；盾饰与尖叶仍是简化轮廓，全部尺寸仍为估算。下一步校准局部门窗材质与夜景、继续核对饰纹，再复查同机位日夜及斜侧。残块清除和射线通过不代表达到 1:1；候选未保存到正式 `.blend`，正式网页资产未写入。

## 2026-09-10 环球金融中心顶部候选

以下为历史记录；后续 2026-09-13 已保存修订后的候选并正式导出，见[顶部档案当前状态](references/swfc-top.md#2026-09-13-正式保存与网页复验)。本节“未保存”和旧文件大小均不代表当前版本。

SWFC 已从参考研究进入 Blender 候选和隔离 GLB 网页检查。candidate01 未通过匿名 GPU instance ID 保留守卫；修正后 candidate02 导出成功，为 **7 nodes、6 meshes、35,998,448 字节**，塔体 **950,442 顶点、238,454 面**。全部原对象与运行 ID、九张内嵌图和三组灯保持。candidate03、candidate04 均实际导出成功，各为 **98,314 顶点、25,422 面、7 nodes、6 meshes、3,467,436 字节**；两版字节数相同但 UV 与文件哈希不同，candidate04 的 SHA-256 见参考档案。隔离候选只用于临时替换原塔审图。

原模型旧 4 项洞口检查通过，但新增 30 个楼面与 15 个桥底检查点均缺失；candidate02 至 candidate05 使用实际原材质的 **49 项检查均全部通过**。candidate04 的同机位对照已确认玻璃每 2 m 分段 UV 折线变成连续直线，**该 UV 缺陷已修复**。candidate05 已实际导出 **103,042 顶点、26,612 面、3,633,596 字节**；三张日景与独立审查发现旧外幕墙遮挡新棚侧退台及小支撑缝。candidate06 已实际导出并正常退出，**103,222 顶点、26,678 面、3,639,856 字节**，Blender 46 项交接检查及网页 **60 项检查全部通过**，包含 05 失败的 6 条外侧首命中。主 Agent 已看 97F 内外两张日景，确认旧中央外幕墙遮挡消除，新屋棚和退台可见。

candidate07-direction 已实际导出 **103,222 顶点、26,678 面、3,639,872 字节**，Blender 正常退出且 stderr 为空。mesh-local 已从 `−4.97°` 转为 **85.04°**，对应世界约 **38.191°** 东北—西南方向；文献已核定对角，精确角度仍为图纸估算。真实完整城市中临时替换后 **60 项全部通过**，主 Agent 逐张看城市全景、顶部斜侧、近地面三张日景，三件套相对位置保持、开口可见；近地面被既有简模裙楼部分遮挡，裙楼与地面衔接尚未通过准确度核查。候选报告中的冻结旧元数据 `siteOrientationConfirmed:false` 不代表已核定对角仍未知，也不授予精确方位实测结论。**整体视觉仍未通过**：不透明玻璃、单面屋棚、100F 桥底、机械层及夜景继续待修验，精确尺寸未知，不补开合机构。`verify.ts` 的旧场景、非法 metadata 与旋转场景源码回归及相应 typecheck 已通过。`candidate07-contract.json` 确认当前验证器分别复验正式原场景和临时注入实际 candidate07 GLB 的完整城市，**均为 `ok=true`、`errors=[]`**；候选替换 6 个 Mesh，加载器复制真实 JSON 的 `bridgeAngleLocalDegrees=85.04`，执行新方向探针而非旧 0° fallback，其他既有合同全部通过，`formalAssetChanged=false`。该结果不代表候选已写入正式资产或视觉验收通过。

candidate09 在生成临时 GLB 后未通过新增细部变换守卫，见[错误日志](../../.tmp/png/space-swfc-top-20260910/candidate09-blender.err.log)；该次失败保留。**后续 candidate10 已修正导出变换校验并实际导出成功**，为 **107,446 顶点、28,074 面、9 nodes、8 meshes、3,788,588 字节**。其[导出报告](../../.tmp/png/space-swfc-top-20260910/candidate10/candidate-report.json)确认八个直接子网格的导出变换与局部顶点精确核对通过；约 **0.0974 mm** 是导出数值往返误差界，不是现场尺寸精度。

[candidate10 网页报告](../../.tmp/png/space-swfc-top-20260910/candidate10-runtime.json)确认实际材质的 **60 项射线检查和完整城市合同均通过**（`ok=true`、`errors=[]`）。97F 顶棚与侧窗改用独立透射玻璃；主 Agent 与独立审图已查看内外日景，确认能看到后方框架、室内和天空。主 Agent 另已查看[桥底仰视日景](../../.tmp/png/space-swfc-top-20260910/candidate10-bridge-underside-day.png)，两组板带、中央深色缝及网格可见，但阴影下仍明显蓝灰；[97F 内部夜景](../../.tmp/png/space-swfc-top-20260910/candidate10-97-interior-night.png)可见玻璃后的夜空与外围框架，整个室内仍偏暗。**玻璃可见性已改善，整体视觉仍未通过**：屋架和桥底色感未匹配实拍，97F 照明层次未达标，100F 楼面玻璃仍沿用旧不透明材质，机械层及准确尺寸继续待验。光学参数和构件尺度仍为估算，未达到 1:1。

candidate02 至 candidate07 及最新 candidate10 的报告均为 `saved=false`、`officialAssetsWritten=false`。**正式 `.blend` 尚未保存本轮候选，正式上海 GLB 未变，仍为 310,655,468 字节。** 三名子 Agent 分工模型修改、实拍审核和来源文档，主 Agent 执行导出与浏览器验收，共四人，主 Agent 独占 Blender 写入与导出。新增 Quan 论文后，本轮累计七项来源链接已在真实网页 DOM 确认；此前六项来源的 **390 × 844** 展开截图 `sources-candidate-390.png` 已查看，`innerWidth=390`、`scrollWidth=375`，未见横向溢出，新增第七项后窄屏尚未复验。报告、导出哈希、已查实拍、估算边界及后续保存和复验要求见[顶部参考档案](references/swfc-top.md#2026-09-10-候选实施与网页核查进度)；本轮仅本地提交脚本、文档与来源，重资产、LFS 配置及发布暂缓。
