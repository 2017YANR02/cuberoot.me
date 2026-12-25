# Space Blender 迁移历史日志（2026-09 至 2026-11）

状态：`HISTORICAL`。原位于 [space-blender-tracker.md](../space-blender-tracker.md)，保留 2026-09-08 至 2026-11-03 期间的逐轮施工、审图、哈希与验收证据；当前边界与近期进展以主跟踪文件为准。

## 2026-11-03 金茂入口夜景校准

上一轮网页审图发现，金茂底部竖肋使用整片自发光，在近景中变成白条，而门面与铺地缺少局部照明。本轮为南、东、北入口各增加两盏可在 Blender 编辑的 SPOT 灯，使用现有悬挂灯壳的位置；竖肋材质增加局部高度渐变，在 10 m 以下关闭整片夜间补光，10–45 m 平滑恢复原 2.4 强度。网页沿用已有六灯池，没有增加同时工作的灯数。灯位聚合、强度和渐变高度是视觉估算，不是现场光度测量，来源边界见[参考档案](../../../../design/space/references/jin-mao.md#2026-11-03-入口夜景校准)。

- 第一版每入口 1800 / 600 cd，在真实网页中把门面与地面照得发白；第二版降为 **180 / 60 cd**。已逐张查看圆门修改前（历史引用：`../.tmp/png/space-jinmao-lighting-20261103/circular-before-night.jpg`；当前路径不存在）、最终夜景（历史引用：`../.tmp/png/space-jinmao-lighting-20261103/circular-after-night.jpg`；当前路径不存在）、圆门日景（历史引用：`../.tmp/png/space-jinmao-lighting-20261103/circular-after-day.jpg`；当前路径不存在）、南入口夜景（历史引用：`../.tmp/png/space-jinmao-lighting-20261103/south-after-night.jpg`；当前路径不存在）、南入口日景（历史引用：`../.tmp/png/space-jinmao-lighting-20261103/south-after-day.jpg`；当前路径不存在）和整栋夜景（历史引用：`../.tmp/png/space-jinmao-lighting-20261103/tower-after-night.jpg`；当前路径不存在）。门框、墙面分缝与铺地纹样可辨，底部竖肋保留明暗，塔身与塔冠夜景继续显示。
- 390 × 844 窄屏（历史引用：`../.tmp/png/space-jinmao-lighting-20261103/circular-after-night-mobile.jpg`；当前路径不存在）实际画布为 390 × 490，页面 scrollWidth 与 clientWidth 均为 390；这是桌面浏览器缩窄检查，未做实体手机性能验收。江海关（历史引用：`../.tmp/png/space-jinmao-lighting-20261103/customs-after-night.jpg`；当前路径不存在）和返回圆门（历史引用：`../.tmp/png/space-jinmao-lighting-20261103/circular-return-night.jpg`；当前路径不存在）照明均正常显示。日志保留在网页记录（历史引用：`../.tmp/png/space-jinmao-lighting-20261103/browser-review.json`；当前路径不存在）：存在旧的浏览器扩展失效与消息通道错误，未发现本轮 Shader、WebGL 或资源加载错误，不将控制台表述为空。
- 正式源已保存修订 `jin-mao-entrance-lighting-20261103`，**305,139,960 字节**，精确指纹 `[305139960,1793776247744468291]`，见保存记录（历史引用：`../.tmp/png/space-jinmao-lighting-20261103/saved.json`；当前路径不存在）。保存前独立读取原磁盘工程，与编辑中的 **12,031 个网格对象**逐项比较几何、UV、存储属性、材质分配、运行 ID、父子关系、变换及动画状态，结果无变化（历史引用：`../.tmp/png/space-jinmao-lighting-20261103/source-comparison.json`；当前路径不存在）。保留原六组作者灯；326 份导出材质中仅竖肋新增高度属性，16 张共享纹理保持。旧 GLB 的部分 buffer 哈希与此次导出不同，未将跨版本导出计为字节级几何一致性通过；模型保留结论来自独立源工程比较。
- 正式 GLB **602,290,688 字节**，比旧版增加 **2,020 字节**，12,037 个导出对象、7 组作者灯、16 张共享纹理。SHA-256 为 `bccf754289c998b593d81368204ae1e3edcd7fb31b076a8c1d8bd023617ad683`。文件与清单检查（历史引用：`../.tmp/png/space-jinmao-lighting-20261103/formal-check.json`；当前路径不存在）确认本地完整文件长度/哈希、六灯数据、材质高度与保存记录相符；开发服务器清单 HTTP 200 且与磁盘一致。本轮未重复完整 GLB HTTP 下载，画面检查使用正常页面正式资源。
- 客户端 typecheck 与定向 `space_shanghai.test.ts` **50 项通过**，覆盖渐变与无渐变材质的 Shader 缓存隔离、不同高度参数共享程序、非法元数据拒绝及原材质保留；新增 Blender 脚本语法检查通过。29 个不导出的审图相机随本次源文件保存，Blender 留在圆门 Solid / Material 视图（历史引用：`../.tmp/png/space-jinmao-lighting-20261103/blender-saved-review.jpg`；当前路径不存在），它用于几何查看，不代表网页光照。未创建 `.blend1` 或操作前工程备份，未运行 Next build、完整 Cycles 渲染、提交或发布。

**入口夜景的过亮竖条和照明缺失已有改善，整城画质未判为通过。** 石材颗粒仍平、南北入口后方门厅未复刻、圆门方位及铺地图案有估算；未补做北入口和全部天气验收。环球观景厅镜顶、庭院水池和中庭内部继续待办；约 602 MB 整城分区、LOD 与真机性能尚未完成。以下日期段落保留各轮结束时的历史状态。

## 2026-11-03 Mac 实机查看与共享上海机位

维护者要求继续优化上海并打开 Blender 查看。Mac 已载入正式 `design/space/scenes/shanghai.blend`，使用 Blender 5.2.3 LTS；核对 17 张文件贴图均已打包。当前 Blender 留在金茂圆形入口的 Solid / Material 色彩视图，便于观察雨棚、圆门、格栅与铺地几何；这不是最终 PBR 光照图。新增审图相机和视口设置只存在当前会话，未保存覆盖正式工程或重导出 GLB。

- 网页增加“金茂南入口”“金茂圆形入口”“环球 100 层观景厅”，近裁剪为 0.05 m，并使用局部阴影范围。原 26 个机位的坐标保留，合计 29 个机位移到 `space-shanghai-cameras.json`；Blender 与网页消费同一份坐标和桌面垂直视场角。
- `preview_cameras.city_camera` 创建或复用明确不导出的审图相机，保护同名的手工对象，兼容现存作者相机。实际 Blender 中逐一核对 29 个机位的位置、视场角、重复调用和不导出标记；另检查原 `Jin Mao crown` 相机继续按名称返回。
- 窄屏室内预设通过扩大视场角适配，不再将镜头后退 20% 而穿出建筑。观景厅桌面 65°、窄屏 76°；Y/Z 中庭固定桌面 58°、窄屏 76°。切换房间风格及画布尺寸不再把城市中庭重设为住宅/外景视场角。
- 在真实 Chrome 中加载正式 GLB，查看三处新机位的 09:00 和 21:00 画面；390 × 844 下观景厅仍在室内、页面无横向溢出，测试后恢复桌面视口。最终读取控制台 error/warn 为空。此次未测试实体手机、全部天气或全部城市机位。

本地证据：Blender 圆形入口（历史引用：`../.tmp/png/space-shanghai-review-20261103/blender-jinmao-circular.jpg`；当前路径不存在）、机位与打包贴图记录（历史引用：`../.tmp/png/space-shanghai-review-20261103/blender-camera-check.json`；当前路径不存在）、金茂南入口日景（历史引用：`../.tmp/png/space-shanghai-review-20261103/jinmao-south-day.jpg`；当前路径不存在）、南入口夜景（历史引用：`../.tmp/png/space-shanghai-review-20261103/jinmao-south-night.jpg`；当前路径不存在）、圆形入口日景（历史引用：`../.tmp/png/space-shanghai-review-20261103/jinmao-circular-day.jpg`；当前路径不存在）、圆形入口夜景（历史引用：`../.tmp/png/space-shanghai-review-20261103/jinmao-circular-night.jpg`；当前路径不存在）、观景厅日景（历史引用：`../.tmp/png/space-shanghai-review-20261103/swfc-hall-day.jpg`；当前路径不存在）、观景厅夜景（历史引用：`../.tmp/png/space-shanghai-review-20261103/swfc-hall-night.jpg`；当前路径不存在）、观景厅窄屏（历史引用：`../.tmp/png/space-shanghai-review-20261103/swfc-hall-night-mobile.jpg`；当前路径不存在）。均为本地忽略目录产物。

**机位、加载和窄屏行为通过，整体画质继续待改。** 金茂近景夜间竖肋成片过亮，铺地和门厅暗部不足；当前资产的 `vertical floodlit piers` 使用 `shanghai-illumination-2.4`，运行时直接向整片表面叠加夜间自发光，不是分灯具的实际洗墙。需要依据实拍校准竖肋配光和入口照明，不能通过整体曝光压暗来冒充完成。石材仍偏平、圆形入口方位与拉杆尺寸有估算；环球观景厅镜顶波纹、夜间宽柱面和后续内部空间仍待验收。约 602 MB 整城分区/LOD 及真机性能待办保留。

客户端 typecheck、`cube_space.test.ts` 和 `space_shanghai.test.ts` 共 87 项、差异检查通过；Blender helper 语法、上述实机检查及新机位的批处理只读计划通过。另与 Git 中原定义逐项比较，26 个既有机位的双语名称、位置和目标坐标全部保留。未运行 Next build、正式批量渲染、提交或发布；模型资产版本保持原样。下方 9 月记录为历史事实，旧备份按维护者 11 月 3 日要求已经删除，不再可恢复。

## 2026-09-13 金茂入口雨棚细部与铺地 本轮收尾

继续对照已署名的 SOM 南入口实拍与 Nephilim 圆形入口照片，补三个雨棚的檐口细杆、玻璃下条带遮板、悬挂板分缝及灯具外壳；东入口补两块悬挂遮板与交叉拉杆，三个入口补灰红方形铺地。每座雨棚新增 130 根细杆、26 个梁边灯具；构件合批为七个网格。来源已同步到网页双语来源记录，尺寸、方位和纹样估算边界见[参考档案](../../../../design/space/references/jin-mao.md#2026-09-13-入口雨棚细部与方形铺地)。

- 采用 `round-02`。修正候选报告的元组序列化和临时审图材质节点后，已查看南入口（历史引用：`../.tmp/png/space-jinmao-entrances-20260913/round-02/review/after-south.png`；当前路径不存在）、东入口（历史引用：`../.tmp/png/space-jinmao-entrances-20260913/round-02/review/after-east.png`；当前路径不存在）、北入口（历史引用：`../.tmp/png/space-jinmao-entrances-20260913/round-02/review/after-north.png`；当前路径不存在）、铺地近景（历史引用：`../.tmp/png/space-jinmao-entrances-20260913/round-02/review/after-paving.png`；当前路径不存在）与修改前南入口（历史引用：`../.tmp/png/space-jinmao-entrances-20260913/round-02/review/before-south.png`；当前路径不存在）。工具修正不计为额外美术迭代；这些是 Cycles CPU 诊断图，不能代替网页视觉验收。后台低优先级、14 线程，未占用桌面。
- 已保存 `jin-mao-entrances-20260913`，源工程 **303,993,848 字节**，精确指纹 `[303993848,1789348228381620400]`。保存报告（历史引用：`../.tmp/png/space-jinmao-entrances-20260913/round-02/saved.json`；当前路径不存在）确认候选、全部 Python 依赖、OSM 数据及源指纹匹配，原整城几何、变换、材质分配、运行身份与六组灯保持。保存前完整备份为同目录 `shanghai-before-jin-mao-entrances-20260913.blend`；一次性脚本拒绝重复应用。
- 正式 GLB **602,288,668 字节**，增加 **5,678,980 字节**；12,037 objects、6 灯组、原 16 张共享纹理。SHA-256 为 `b4518f57b26a550325884d1f91fd7346f16342d8760e606df9b90a8d8fcfbd37`。正式检查（历史引用：`../.tmp/png/space-jinmao-entrances-20260913/formal-check.json`；当前路径不存在）核对新增七个网格、旧基部四个网格、裙房七个网格、周边共享网格和原塔楼 51 个网格的全部顶点属性、索引、材质、纹理字节及本地变换，世界变换误差小于 0.000001 m。Node 中的 Three.js GLTFLoader 加载七个新增网格；完整 HTTP 下载状态 200，长度及哈希一致。Node 的纳秒整数有舍入，精确指纹以 Python 保存报告为准。

**按用户“做完当前停下”要求，本轮收尾后暂停，不启动新迭代。整体仍未达到 1:1 或电影级。** 铺地是重复方形近似，东入口位置与拉杆尺寸仍有推断；南北入口后方门厅尚未复刻，石材颗粒、庭院水池及中庭内部仍待完成。灯具只有外壳及沿用时间约定的透镜材质，未新增实体照明灯组或验证现场配光。本轮没有网页 WebGL 日夜审图；约 602 MB 整城资产仍需分区、LOD 和真实设备性能验证。未改 TS/TSX，不运行无关测试或 Next build；仅本地提交脚本、清单、来源与文档，不 push。`.blend`、GLB 与纹理本地保存，Git LFS 配置和上传暂缓。

## 2026-09-13 金茂塔楼基部与圆形入口

对照 Nephilim 的塔楼基部与入口实拍，新增石材分缝、648 块细方孔格栅、带厚度的圆孔金属遮阳板、成对竖肋，以及圆形金属门框、玻璃分格和下方门扇。入口凹面原蓝色粗分格前补石材饰面。摄影署名、历史照片日期边界与估算尺寸见[参考档案](../../../../design/space/references/jin-mao.md#2026-09-13-塔楼基部与圆形入口)；两个来源同步进入网页来源数据的中英文记录。

- 采用 `round-04`。第二至第三候选调整格栅密度、圆孔边角闭合和入口环框；第四候选补凹面石材，遮换旧蓝色竖条。已查看整体（历史引用：`../.tmp/png/space-jinmao-base-20260913/round-04/review/after-overview.png`；当前路径不存在）、基部细部（历史引用：`../.tmp/png/space-jinmao-base-20260913/round-04/review/after-detail.png`；当前路径不存在）和圆形入口（历史引用：`../.tmp/png/space-jinmao-base-20260913/round-04/review/after-entrance.png`；当前路径不存在），与修改前（历史引用：`../.tmp/png/space-jinmao-base-20260913/round-04/review/before-overview.png`；当前路径不存在）及实拍对照。初次候选几何校验失败不计为成功审图；这些 Cycles CPU 诊断图不代表网页照明。后台低优先级、14 线程；审图报告（历史引用：`../.tmp/png/space-jinmao-base-20260913/round-04/review/review.json`；当前路径不存在）确认未保存源工程。
- 已保存 `jin-mao-base-20260913`，源工程 **301,867,487 字节**，精确指纹 `[301867487,1789346323179319700]`。保存报告（历史引用：`../.tmp/png/space-jinmao-base-20260913/round-04/saved.json`；当前路径不存在）确认候选、全部 Python 依赖和源指纹匹配，原整城几何、变换、材质分配、运行身份与六组灯保持。新增四个网格复用裙房材质；保存前保留完整 `round-04/shanghai-before-jinmao-base.blend` 备份。一次性脚本拒绝重复应用。
- 正常导出为 **596,609,688 字节**，增加 **86,734,772 字节**；12,030 objects、6 灯组、原 16 张共享纹理。SHA-256 为 `5111ff0768b317586a65c2776684c7e04340067fd8f92067914a5775668516ff`。正式检查（历史引用：`../.tmp/png/space-jinmao-base-20260913/formal-check.json`；当前路径不存在）逐项比较新增四个网格、原裙房七个网格、修改后的周边共享网格和原塔楼 51 个网格的全部顶点属性、索引、材质、纹理字节及本地变换，世界变换误差小于 0.000001 m。Node 中的 Three.js GLTFLoader 加载四个新增网格；完整 HTTP 下载状态 200，长度及哈希一致。Node 的纳秒时间戳存在整数舍入，精确指纹以 Python 保存报告为准。

**尚未达到 1:1 或电影级。** 石材颗粒和粗糙度、雨棚交叉拉杆与灯具、入口铺地及门厅内部仍待补齐。圆形入口暂置东侧凹面，其位置、尺寸及对称饰面均有推断；深色入口玻璃是不透明的外观表面，没有复刻内部。Playwright 连接仍返回 `Transport closed`，本轮没有网页 WebGL 日夜画面证据；加载器和下载校验不能替代视觉验收。整城约 597 MB，新增近景几何尚需分区、LOD 及真实设备性能验证。未改 TS/TSX，不运行无关测试或 Next build；脚本、清单、来源与文档仅本地提交，不 push，重资产本地保存，Git LFS 配置及上传继续暂缓。

## 2026-09-13 金茂裙房入口与拱顶中庭

依据 OSM 裙房及雨棚轮廓，对照 SOM 入口实拍、AS+GG 中庭照片和《Architectural Record》2000 年 1 月号的历史照片，替换原 16 m 高的占位体块。新增弧形高窗、百叶及下方阴影面、裙房门扇与把手、南北入口玻璃雨棚、石柱黑色基座和悬挂遮板，中央改为带圆形主梁、下弦及支撑的玻璃拱廊。摄影署名、来源日期、OSM ID 和估算边界见[参考档案](../../../../design/space/references/jin-mao.md#2026-09-13-裙房入口与拱顶中庭)，网页来源区同步提供双语记录。

- 采用 `round-06` 候选。最后一轮闭合两翼高窗端部，增加拱顶主梁及柱侧支撑，玻璃端墙分格加密，圆窗移到中庭东端。已检查南入口（历史引用：`../.tmp/png/space-jinmao-podium-20260913/round-06/review-unobstructed/south.png`；当前路径不存在）、北入口（历史引用：`../.tmp/png/space-jinmao-podium-20260913/round-06/review-unobstructed/north.png`；当前路径不存在）、西立面（历史引用：`../.tmp/png/space-jinmao-podium-20260913/round-06/review-unobstructed/west-atrium.png`；当前路径不存在）、室内向西（历史引用：`../.tmp/png/space-jinmao-podium-20260913/round-06/review-unobstructed/interior-west.png`；当前路径不存在）、室内向东（历史引用：`../.tmp/png/space-jinmao-podium-20260913/round-06/review-unobstructed/interior-east.png`；当前路径不存在）和鸟瞰（历史引用：`../.tmp/png/space-jinmao-podium-20260913/round-06/review-unobstructed/overview.png`；当前路径不存在）。固定 Cycles 诊断照明，CPU 14 线程，后台运行；审图报告（历史引用：`../.tmp/png/space-jinmao-podium-20260913/round-06/review-unobstructed/review.json`；当前路径不存在）确认审图未保存源工程。这些图片不代表网页照明。
- 已保存 `spaceJinMaoPodiumRevision = jin-mao-podium-20260913`，源工程 **268,496,148 字节**，精确指纹 `[268496148,1789341859315025200]`。保存报告（历史引用：`../.tmp/png/space-jinmao-podium-20260913/round-06/saved.json`；当前路径不存在）核对候选、依赖及源指纹，仅移除共享网格中原裙房的 32 个面，保留其他 4,912 个面的顶点、UV、材质和朝向。新增七个网格，原金茂 51 个网格、其他城市几何、变换、运行 ID 与六组灯保持；旧网格数据和 `round-06/shanghai-before-jinmao-podium.blend` 整城备份保留。一次性脚本拒绝重复应用。
- 正常导出 **509,874,916 字节**，增加 **9,820,324 字节**；12,026 objects、6 灯组、原 16 张共享纹理。SHA-256 为 `de4b94954d5d3522dce6de95102df253054446a486db35b95062bba8a1dfa927`。正式检查（历史引用：`../.tmp/png/space-jinmao-podium-20260913/formal-check.json`；当前路径不存在）核对新裙房七个网格、修改后的共享网格与原塔楼 51 个网格的全部属性、索引、材质、纹理字节和本地变换，世界变换误差小于 0.000001 m。Node 中的 Three.js GLTFLoader 加载七个新增网格并确认透明材质；完整 HTTP 下载为 200，长度与哈希一致。

**尚未达到 1:1 或电影级。** 中庭目前只有建筑外壳和楼层边缘，实拍中的扶梯、连桥、吊索、艺术品与灯具尚未建立；圆窗端位及东雨棚构造仍有推断。塔楼底部的平面饰面与真实门厅尚未替换，庭院铺地、水池与绿化继续待办。Playwright 关闭后重连仍为 Transport closed，本轮无网页 WebGL 日夜视觉证据；整城约 510 MB 仍需分区及 LOD。未改 TS/TSX，不跑无关测试或 Next build；仅本地提交脚本、清单、来源和跟踪文档，不 push，重资产和 LFS 上传继续暂缓。

## 2026-09-13 金茂玻璃金属与夜间亮线

对照 SOM 日景与历史夜景，更新深蓝灰玻璃、银色横杆与层间板、凹槽、塔冠和主要竖向构件的五种材质。减弱横杆夜间补光，突出竖向亮线，并降低塔冠整体补光。PBR 和补光数值仍是照片估算，原图摄影署名、未知拍摄日期和参数见[参考档案](../../../../design/space/references/jin-mao.md#2026-09-13-玻璃金属与夜间亮线)；网页 SOM 来源中英文记录已同步。

- 一份材质候选完成日景整栋、幕墙细部、夜景整栋和上部四组修改前后对照。初次预览使用了未激活的 World 输出，修正临时审图脚本后已重渲全部八图；仅采用校正后的整栋日景（历史引用：`../.tmp/png/space-jinmao-finish-20260913/round-01/review-corrected/after-day-full.png`；当前路径不存在）、幕墙（历史引用：`../.tmp/png/space-jinmao-finish-20260913/round-01/review-corrected/after-day-facade.png`；当前路径不存在）、整栋夜景（历史引用：`../.tmp/png/space-jinmao-finish-20260913/round-01/review-corrected/after-night-full.png`；当前路径不存在）和夜间塔冠（历史引用：`../.tmp/png/space-jinmao-finish-20260913/round-01/review-corrected/after-night-upper.png`；当前路径不存在）。修正预览不计为额外材质迭代；CPU 14 线程，未占用桌面。
- 已保存 `jin-mao-finish-20260913`，保存报告（历史引用：`../.tmp/png/space-jinmao-finish-20260913/round-01/saved.json`；当前路径不存在）确认整城几何、变换、运行 ID、其他网格材质分配及六组灯保持。源工程 **265,248,452 字节**，旧材质保留；保存前整城备份为同目录 `shanghai-before-jinmao-finish.blend`。一次性脚本校验候选、依赖和源指纹，已有该修订拒绝再应用。
- 正常导出 **500,054,592 字节**，仅增加 **900 字节**；12,019 objects、6 灯组、16 张纹理不变。SHA-256 为 `d1d27a354bea949a01e9e2b64005b6234902b48368f40d518b2124d361873a18`。正式检查（历史引用：`../.tmp/png/space-jinmao-finish-20260913/formal-check.json`；当前路径不存在）逐项确认 51 个网格的全部顶点属性、索引、材质和本地变换与候选一致，世界变换差异小于 0.000001 m；Three.js GLTFLoader 在 Node 中加载全部 51 个网格；完整 HTTP 下载为 200，长度和哈希一致。

**尚未达到 1:1 或电影级。** 深色玻璃与金属的层次、夜间竖向亮线已有改善；塔冠仍为整材质补光，实际灯位、环境反射和整城日夜画面仍待验证。Playwright 连接继续返回 Transport closed，关闭后重连仍失败；本轮没有网页 WebGL 视觉证据，Cycles 图片和 Node 加载检查不能替代。裙楼、酒店中庭、观景层、其他沿江建筑以及整城分区和 LOD 继续待办。未改 TS/TSX，不运行无关测试或 Next build；脚本、来源、清单与文档仅本地提交，不 push，重资产继续本地保存，LFS 配置和上传暂缓。

## 2026-09-13 金茂塔身收分与上部退台

对照 SOM 街景和三件套仰视照片，将长塔身改为接近平行，上部四段逐段明显收窄，中央凹槽随段宽调整，铝板缝内端跟随下一段边缘。原幕墙细部、塔冠、材质及灯光保留；参数和摄影署名见[参考档案](../../../../design/space/references/jin-mao.md#2026-09-13-塔身收分与上部退台)，网页 SOM 来源的中英文记录已更新。宽度和凹进仍是透视照片估算，不是实测。

- 一份几何候选，先审正面、上部和两侧幕墙，再补地面仰视（历史引用：`../.tmp/png/space-jinmao-profile-20260913/round-01/ground-full.png`；当前路径不存在）、背面（历史引用：`../.tmp/png/space-jinmao-profile-20260913/round-01/reverse-full.png`；当前路径不存在）、近似夜景（历史引用：`../.tmp/png/space-jinmao-profile-20260913/round-01/night-full.png`；当前路径不存在）与夜间退台（历史引用：`../.tmp/png/space-jinmao-profile-20260913/round-01/night-upper.png`；当前路径不存在）。补充审图确认重建几何与候选一致且未改源文件，见报告（历史引用：`../.tmp/png/space-jinmao-profile-20260913/round-01/supplemental-review.json`；当前路径不存在）；不将增加视角计作额外几何迭代。夜景为临时 Cycles 照明，不代表网页效果。
- 已保存 `jin-mao-setbacks-20260913`，保存报告（历史引用：`../.tmp/png/space-jinmao-profile-20260913/round-01/saved.json`；当前路径不存在）确认仅替换 48 个楼身网格，其他几何、变换、材质分配、运行 ID 及六灯组保持。源工程 **265,241,299 字节**，保存前整城备份位于同目录 `shanghai-before-jinmao-body.blend`；原网格数据保留。增量命令检查前置修订、候选/脚本哈希和源指纹，已有本修订拒绝再应用。
- 正常导出 **500,053,692 字节**，增加 **12,049,852 字节**；12,019 objects、6 灯组和 16 张纹理保持。正式检查（历史引用：`../.tmp/png/space-jinmao-profile-20260913/formal-check.json`；当前路径不存在）确认金茂全部 51 个网格的顶点属性、索引、材质和局部变换与候选一致，世界变换误差小于 0.000001 m；安装的 Three.js 加载器在 Node 中成功解析。完整 HTTP 返回 200，长度和 SHA-256 `56bf6a12fb0f416f9416a94ecc68edf8d25835de370b62e6442af078a2bfe9ca` 与磁盘一致。

**尚未达到 1:1 或电影级。** 本轮解决上部过宽与大退台衔接问题，但夜间塔冠仍偏亮、幕墙偏灰，下一步继续玻璃反射、金属和配光，再补裙楼、酒店中庭及观景层。Playwright MCP 本轮仍返回 `Transport closed`，网页视觉与来源入口未现场复查，HTTP 和加载器验证不替代该项。约 500 MB 整城资产仍需分区、LOD 和真实设备性能验证。后台隐藏、低优先级、14 线程；仅本地提交脚本、来源、清单和文档，不 push，LFS 配置与重资产上传继续暂缓。

## 2026-09-13 金茂幕墙横竖构件与连接件

对照[幕墙承建方的细部实拍](https://www.permasteelisagroup.com/wp-content/uploads/2025/07/Jin-Mao-Tower-Shanghai3.jpg)，补成对竖肋、三道外挑横杆、金属层间板折边、连接板和螺栓，以及退台铝板分缝。[SOM 剖面和平面图的博物馆来源](https://old.skyscraper.org/EXHIBITIONS/CHINA_PROPHECY/jin_mao.php)用于辨认形态，当前 300 × 834 图像不能读取精确尺寸。两个来源均已写入网页来源数据的中英文说明；照片只作参考，未作为运行贴图。

- 三轮候选：第一轮发现侧面竖肋截面未随立面转向，第二轮修正并补连接板、螺栓；第三轮保留螺栓可见正面，省去被遮挡背面和垫圈侧边。候选 GLB 从 137,689,424 降到 **94,196,632 字节**，减少 **31.6%**；四个固定日景视角的 0–255 通道平均绝对差均小于 0.032，见像素比较（历史引用：`../.tmp/png/space-jinmao-body-20260913/round-03/pixel-comparison.json`；当前路径不存在）。此结论限于这些视角与分辨率，不代表所有距离无差异，也不是网页性能证明。
- 已逐张查看第三轮整栋（历史引用：`../.tmp/png/space-jinmao-body-20260913/round-03/day-full.png`；当前路径不存在）、上部（历史引用：`../.tmp/png/space-jinmao-body-20260913/round-03/day-upper.png`；当前路径不存在）、幕墙近景（历史引用：`../.tmp/png/space-jinmao-body-20260913/round-03/day-facade.png`；当前路径不存在）、侧面近景（历史引用：`../.tmp/png/space-jinmao-body-20260913/round-03/day-side.png`；当前路径不存在），以及保存后的近似夜景（历史引用：`../.tmp/png/space-jinmao-body-20260913/round-03/night-full.png`；当前路径不存在）与夜间幕墙（历史引用：`../.tmp/png/space-jinmao-body-20260913/round-03/night-facade.png`；当前路径不存在）。夜间预览采用临时 Cycles 照明，不保存灯光，也不代表网页夜景。源文件未被预览改写，见复查记录（历史引用：`../.tmp/png/space-jinmao-body-20260913/round-03/night-review.json`；当前路径不存在）。后台低优先级、CPU 14 线程，未占用桌面。
- 已保存修订 `jin-mao-body-20260913`：源工程 **231,709,123 字节**，原始指纹 `[231709123,1789327798509815400]`。保存报告（历史引用：`../.tmp/png/space-jinmao-body-20260913/round-03/saved.json`；当前路径不存在）确认只替换 48 个楼身网格，三个塔冠网格、其他城市几何、运行 ID、材质分配、变换及六灯组保持。保存前整城备份在同目录 `shanghai-before-jinmao-body.blend`；旧网格数据继续保留。一次性脚本拒绝重跑覆盖。
- 正常城市导出为 **488,003,840 字节**，比上一版本增加 **84,161,812 字节**；12,019 objects、6 灯组、原 16 张共享纹理。SHA-256 为 `10f31ed80e5ee5d21a89c6098c64b631a8b0c06a75ac0d2b5f270f01651af6fb`。正式导出核对（历史引用：`../.tmp/png/space-jinmao-body-20260913/formal-check.json`；当前路径不存在）确认 51 个网格的顶点属性、索引、材质和局部变换与候选一致，世界变换误差低于 0.000001 m；安装的 Three.js 加载器在 Node 中解析全部 51 个网格；本地 HTTP 200、完整长度和 SHA-256 一致。Node 数值解析纳秒时间戳有舍入，精确整数以 Python 保存报告为准。

**1:1 与电影级验收仍未通过。** 整栋复查仍见上部过宽、塔冠交接退台偏大，玻璃缺少真实环境反射，夜间塔冠偏亮。12 段宽度、4.04 m 统一层高、分格、构件尺寸和紧固件数量仍有估算，下一轮先校准整体收分与交接，再处理材质、配光、裙楼和内部空间。网页 WebGL 日夜画面本轮未复查；约 488 MB 整城资源仍需分区、LOD 和真实设备验证。脚本、来源、清单与文档仅本地提交，不 push；`.blend`、GLB 与纹理本地保存，Git LFS 配置和上传继续暂缓。

## 2026-09-13 金茂塔冠退台与翼片

对照[幕墙承建方的塔冠实拍](https://www.permasteelisagroup.com/wp-content/uploads/2025/07/Jin-Mao-Tower-Shanghai2.jpg)和俯拍，重做密集退台、V 形金属面、两层翼片、包覆桅杆与圆形灯具外壳。来源和估算范围见[金茂参考档案](../../../../design/space/references/jin-mao.md#2026-09-13-塔冠增量精修)，照片仅作对照，未作为网页贴图；网页来源区新增同一原图的中英文说明。

- 两轮候选均完成后台审图；第二轮加强翼片边框和灯壳，已查看正面（历史引用：`../.tmp/png/space-jinmao-crown-20260913/round-02/day-crown.png`；当前路径不存在）、反面（历史引用：`../.tmp/png/space-jinmao-crown-20260913/round-02/day-oblique.png`；当前路径不存在）、俯视（历史引用：`../.tmp/png/space-jinmao-crown-20260913/round-02/day-aerial.png`；当前路径不存在）、整栋（历史引用：`../.tmp/png/space-jinmao-crown-20260913/round-02/day-full.png`；当前路径不存在）和近似夜景（历史引用：`../.tmp/png/space-jinmao-crown-20260913/round-02/night-crown.png`；当前路径不存在）。CPU 14 线程，未占用桌面。
- 已保存 `jin-mao-crown-20260913`，源工程 **202,224,198 字节**，指纹 `[202224198,1789325071229685900]`。保存记录（历史引用：`../.tmp/png/space-jinmao-crown-20260913/round-02/saved.json`；当前路径不存在）确认候选、依赖和源指纹一致；仅替换三个塔冠网格的数据，其他模型、变换、材质分配、运行身份和六组灯保持。保存前整城备份在同目录 `shanghai-before-jinmao-crown.blend`；一次性增量脚本拒绝重跑。
- 正常导出完成：GLB **403,842,028 字节**，增加 **2,574,392 字节**；12,019 objects、6 灯组、原 16 张共享纹理。SHA-256 为 `5c0e63c466fd373ccbd842e9d0bf5da62b598a54a3fbc3fa5f6c78c8e40329de`。正式检查（历史引用：`../.tmp/png/space-jinmao-crown-20260913/formal-check.json`；当前路径不存在）逐项比较金茂 51 个网格的顶点属性、索引、材质、运行身份和变换；Node.js 中的 Three.js GLTFLoader 加载成功，完整 HTTP 下载为 200、长度和哈希一致。

**尚未达到 1:1 或电影级。** 翼片形状、退台和灯具尺寸仍为照片估算；整栋图显示塔身轮廓过于平直，幕墙横向面板和外挑构件仍需重做。近似夜景仅用于形体检查，正式网页日夜视觉尚待复查，不能用加载成功替代画面验收。脚本、清单、来源和文档仅本地提交，不 push；重资产仍本地保存，LFS 配置与上传暂缓。

## 2026-09-13 100F 玻璃下方封板遮蔽

继续对照[业主室内照片](https://www.swfc-shanghai.com/images/common/8-lease/pic_140.jpg)与[绳手真人夜间实拍](https://yakei.jp/abroad/shanghai/shanhai-hills-photo.html)。斜向射线确认，玻璃下方亮条所在位置会命中 Z = 471.64 m 的浅色封板内侧；此前垂直无遮挡检查无法覆盖这些角度。现对原封板进行 Cycles 环境遮蔽烘焙，通过标准 glTF `occlusionTexture` 接入第二套 UV，未改变原饰面颜色、粗糙度、几何、表面 UV 或灯强。来源和估算边界见[参考档案](../../../../design/space/references/swfc-top.md#2026-09-13-封板环境遮蔽)。

- 两轮候选：首轮验证内外侧遮蔽差异；第二轮将未使用的图集区域设为白色，避免黑色空白在远景 mipmap 中压暗外侧。已实际查看第二轮贴图（历史引用：`../.tmp/png/space-swfc-underfloor-20260913/round-02/occlusion.png`；当前路径不存在）、内侧诊断图（历史引用：`../.tmp/png/space-swfc-underfloor-20260913/round-02/ao-diagnostic-top.png`；当前路径不存在）和外侧诊断图（历史引用：`../.tmp/png/space-swfc-underfloor-20260913/round-02/ao-diagnostic-bottom.png`；当前路径不存在）。诊断图仅显示遮蔽，不代表最终网页光照；外侧分格保持，内侧未见明亮大块。
- 烘焙为 CPU 14 线程、1024 × 1024、32 samples、12 m 遮蔽距离；玻璃未作为不透明遮挡物。206 个上表面和 206 个下表面的中心采样中位值分别约 0.043、0.920。斜向检查（历史引用：`../.tmp/png/space-swfc-underfloor-20260913/round-02/angle-check.json`；当前路径不存在）的 9 条射线有 3 条命中封板内侧，并验证命中点的 UV 与遮蔽值；其他 6 条未命中该封板。这些数值描述当前近似模型，不是现场光照测量。
- 候选加载检查（历史引用：`../.tmp/png/space-swfc-underfloor-20260913/round-02/loader-check.json`；当前路径不存在）实际使用浏览器中的 Three.js GLTFLoader，确认 `aoMap.channel = 1`、非颜色纹理、3696 个 UV 顶点、原始色值和 roughness 保持。没有新增网页 Shader 或材质替换逻辑。
- 已保存修订 `swfc-cavity-occlusion-20260913`，源工程 **201,237,663 字节**，指纹 `[201237663,1789322694970217000]`。保存报告（历史引用：`../.tmp/png/space-swfc-underfloor-20260913/round-02/saved.json`；当前路径不存在）验证整城几何、变换、运行 ID、其他材质分配及六组灯保持，既有玻璃、通道、净高及端部检查通过。应用复用已检查候选的精确贴图和 UV，保存前保留 `round-02/shanghai-before-cavity-ao.blend` 完整备份；一次性脚本不要重跑 `--apply`。
- 正常导出 **401,267,636 字节**，较上版增加 **30,228 字节**；12,019 objects、6 灯组、环球根下 24 个对象不变。保留原有 15 张纹理，新增遮蔽 PNG **202,677 字节**。SHA-256 为 `c07863c1cb5c4823886ec2ebdc593defa2a62e668bbdf4e7b41d03fb1258f5f7`。正式检查（历史引用：`../.tmp/png/space-swfc-underfloor-20260913/formal-check.json`；当前路径不存在）确认目标网格全部导出属性、索引、UV 和纹理字节与候选一致，模型与新纹理的实际 HTTP 响应均为 200，完整长度及哈希匹配。

**最终网页视觉验收待完成。** Playwright MCP 连接关闭；按现有安全启动器启动的无头浏览器无法建立 WebGL2。请求临时调整启动器 GPU 参数的动作被自动审批策略拒绝，本轮保留安全配置，未绕过。因此本轮只完成 Blender 诊断及浏览器加载/HTTP 检查，不能宣称日夜亮条已消除，更不能宣称 1:1 或电影级。遮蔽距离、近似结构与表面参数仍需更多实拍核定；夜间宽柱面、镜顶波纹、97F、电梯厅及裙楼继续待办。未改 TS/TSX，未重复上轮测试或 Next build。脚本、清单和文档仅本地提交，不 push；重资产本地保存，LFS 配置与上传继续暂缓。

## 2026-09-13 100F 深色楼面与视角反射

对照绳手真人的夜间实拍，原工程的地面与银色顶棚共用金属材质，网页镜面也未区分金属与非金属。现将原网格中的地面分离成独立深色抛光材质，网页根据金属度和观察角度计算反射：正视时减弱，掠射时增强。照片只支持外观区别，不能确定地面材质成分或光学参数，详见[参考档案](../../../../design/space/references/swfc-top.md#2026-09-13-深色楼面与反射)。本轮未改全局曝光或灯强，仍复用七个平面反射与两个环境采样目标。

- 候选已查看夜间长廊、斜视、俯视与白天四图。正式导出后再查看长廊（历史引用：`../.tmp/png/space-swfc-optics-20260913/formal-long.png`；当前路径不存在）、斜视（历史引用：`../.tmp/png/space-swfc-optics-20260913/formal-oblique.png`；当前路径不存在）、地面（历史引用：`../.tmp/png/space-swfc-optics-20260913/formal-floor.png`；当前路径不存在）、白天（历史引用：`../.tmp/png/space-swfc-optics-20260913/formal-day.png`；当前路径不存在）、反向（历史引用：`../.tmp/png/space-swfc-optics-20260913/formal-reverse.png`；当前路径不存在）和窄屏（历史引用：`../.tmp/png/space-swfc-optics-20260913/formal-narrow.png`；当前路径不存在）。正式检查只设置测试相机，没有注入候选模型或材质。
- 保存修订 `swfc-floor-finish-20260913`，源工程 **201,034,285 字节**、指纹 `[201034285,1789319957210172800]`。保存报告（历史引用：`../.tmp/png/space-swfc-optics-20260913/floor-a/saved.json`；当前路径不存在）确认地面 206 面、保留饰面 800 面，分离前后各面的坐标、UV 和绕序完全一致；其他模型、材质分配、运行身份及六组灯保持。既有玻璃带、无遮挡、通道、净高和端部检查通过。原网格数据保留，保存前另有 `floor-a/shanghai-before-floor-finish.blend` 备份；脚本为一次性迁移，后续不要重跑 `--apply`。
- 正常 `batch.ps1 -Asset shanghai` 导出 **401,237,408 字节**，比上一版增加 **1,908 字节**；12,019 objects、6 灯组、15 张共享纹理。SHA-256 为 `27261e86d5c8bfc4acf6a2ac232f0fb7605b6533acaa504bc1ee15ccd63553d9`。HTTP 实际下载检查（历史引用：`../.tmp/png/space-swfc-optics-20260913/formal-http.json`；当前路径不存在）确认状态 200、响应体长度和完整哈希一致；不依赖开发服务器未提供的 Content-Length 头。
- 桌面记录（历史引用：`../.tmp/png/space-swfc-optics-20260913/formal-runtime.json`；当前路径不存在）确认七种室内材质绑定、日夜切换、离开时还原、重入时恢复及共享外墙隔离，七个平面目标为 768、两个 cube 目标为 128；21:00 六灯均为 120 cd，12:00 均为零。390 × 844 新建页面记录（历史引用：`../.tmp/png/space-swfc-optics-20260913/narrow-runtime.json`；当前路径不存在）确认七个平面目标为 384、两个 cube 目标为 64，无横向溢出；不是缩窄旧桌面画布，也不代表真实手机性能验收。桌面各方向和窄屏 GPU 错误均为 0，控制台均无错误、警告或页面异常。
- client typecheck 通过；定向 `space_planar_reflections.test.ts`、`space_shanghai.test.ts` 共 **59 项通过**。新增回归覆盖独立薄地面的内侧选择、变换、玻璃开孔和原几何/UV 保留，并将地面纳入采样失败、离开、销毁时的材质还原检查。未重复测试全集或 Next build。

**1:1 与电影级验收仍未通过。** 地面与顶棚的材质区别已改善，但玻璃下方现有构件仍形成过亮条带，夜间宽柱面仍有大块暗部，镜顶波纹需校准；不能通过压暗共享外墙材质来掩盖这些问题。当前镜面为 Fresnel 与有限环境采样近似，不是完整间接光照或递归光线追踪，地面镜面覆盖层也未包含完整的漫反射照明。另一端、电梯厅、97F 层间结构、裙楼、整城分区与 LOD 继续待办。代码、脚本、清单及文档仅本地提交，不 push；重资产本地保存，Git LFS 配置及上传继续暂缓。

## 2026-09-13 100F 门框扶手的室内反射

同角度网页对照确认，扶手、灯具收边、端部门框与面板仍使用室外环境，夜里接近纯黑。现将这四种独立室内材质加入既有反射采样，与镜顶、柱饰共同使用厅内环境；共享外墙金属仍使用室外环境。对比修改前（历史引用：`../.tmp/png/space-swfc-reflection-20260913/before-end-night.png`；当前路径不存在）与修改后（历史引用：`../.tmp/png/space-swfc-reflection-20260913/after-end-night.png`；当前路径不存在），门框、扶手已有金属高光和明暗层次。未提高全局曝光或灯强，未增加反射目标或采样次数。

- 重新加载正式源码后，已逐张查看端部夜景（历史引用：`../.tmp/png/space-swfc-reflection-20260913/formal-end-night.png`；当前路径不存在）、白天（历史引用：`../.tmp/png/space-swfc-reflection-20260913/formal-end-day.png`；当前路径不存在）、长廊（历史引用：`../.tmp/png/space-swfc-reflection-20260913/formal-long-night.png`；当前路径不存在）、反向（历史引用：`../.tmp/png/space-swfc-reflection-20260913/formal-reverse-night.png`；当前路径不存在）和窄屏（历史引用：`../.tmp/png/space-swfc-reflection-20260913/formal-narrow.png`；当前路径不存在），正式复查未注入候选材质。
- 运行记录（历史引用：`../.tmp/png/space-swfc-reflection-20260913/formal-runtime.json`；当前路径不存在）确认六种室内材质绑定已完成的环境采样；21:00 六灯均为 120 cd，12:00 均为零。离开观光厅后六种材质恢复原环境，再次进入重新绑定；共享外墙材质未使用室内环境。继续使用既有两个 128 cube 目标和七个 768 平面目标。
- 390 × 844 为已创建桌面画布的缩窄检查，无横向溢出；反射目标未重建为移动端尺寸，不计作真实手机性能验收。各视角 GPU 错误均为 0；控制台无错误或页面异常，有一条驱动 Shader 浮点精度警告，记录中保留原文。
- client typecheck 与定向 `space_planar_reflections.test.ts`、`space_shanghai.test.ts` 共 **58 项测试通过**。回归覆盖新增材质的去重、两阶段采样失败恢复、离开与销毁还原、保留借用材质和室外环境隔离。

本轮只修改网页对 Blender 材质的反射接入，未修改源工程或重新导出，GLB 仍为 **401,235,500 字节**。**1:1 与电影级验收仍未通过**：宽柱面大块暗部、镜顶波纹仍需校准，另一端、电梯厅、97F 层间结构与裙楼仍待补证；整城分区、LOD 和实际设备性能继续待办。代码和文档仅本地提交，不 push；Git LFS 配置及重资产上传继续暂缓。

## 2026-09-13 100F 端部与疏散灯具

对照 Carsten Ullrich 的 2008-09-11 观光厅实拍，补出环球金融中心 100F 一端的门洞、浅色面板、深色嵌板和金属收边；结合 Gerhard Huber 的 2012 年夜景补低位绿色疏散灯。第一轮图形太方、嵌板缺细框；第二轮改圆头与倾斜肢体，并补细分格。两轮均实际查看网页候选，第二轮保存到正式工程。来源、日期、许可及估算边界见[参考档案](../../../../design/space/references/swfc-top.md#2026-09-13-端部与疏散灯具)，照片未作为运行贴图。

- 新增五个网格，环球共 23 个导出子网格；模型有 10 个低位、1 个门上、1 个悬吊灯具，数量和间距不是现场测绘结论。仅建立一处有照片依据的端部立面，未复制到另一端或猜造后方电梯厅。门洞估算净宽 1.9 m、净高 2.32 m，端部方位仍待确认；疏散图形是简化绘制，未补读不清的文字、方向箭头或广告。
- 保存修订 `swfc-hall-ends-20260913`，源工程 **201,007,629 字节**、指纹 `[201007629,1789315866833380700]`。保存报告（历史引用：`../.tmp/png/space-swfc-ends-20260913/candidate-b/saved.json`；当前路径不存在）确认源指纹、全部 Python 依赖和候选哈希一致，原模型几何、材质分配、变换、运行身份和六组灯保持。15 条门洞射线、4 处端板检查以及既有 15 条通道射线、15 处玻璃楼面与下方无遮挡、净高检查通过；保存前备份为同目录 `shanghai-before-hall-ends.blend`。
- 正常 `batch.ps1 -Asset shanghai` 导出完成：GLB **401,235,500 字节**，增加 **334,520 字节**；12,018 objects、6 灯组、15 张共享纹理。SHA-256 为 `cc8f95f1fe4c805e79e69e34bbbc848ae8c63765e4442f4fc61acb5e8a1ebd77`。正式运行记录（历史引用：`../.tmp/png/space-swfc-ends-20260913/formal-runtime.json`；当前路径不存在）确认网页请求新哈希、HTTP 200、响应体长度一致，五个新网格和发光材质已加载，未注入候选模型。
- 正式资源的端部日景（历史引用：`../.tmp/png/space-swfc-ends-20260913/formal-end-day.png`；当前路径不存在）、端部夜景（历史引用：`../.tmp/png/space-swfc-ends-20260913/formal-end-night.png`；当前路径不存在）、反向夜景（历史引用：`../.tmp/png/space-swfc-ends-20260913/formal-reverse-night.png`；当前路径不存在）、标识近景（历史引用：`../.tmp/png/space-swfc-ends-20260913/formal-sign-day.png`；当前路径不存在）和窄屏（历史引用：`../.tmp/png/space-swfc-ends-20260913/formal-narrow.png`；当前路径不存在）均已逐张查看。390 × 844 下无横向溢出，GPU 错误为 0，见窄屏记录（历史引用：`../.tmp/png/space-swfc-ends-20260913/narrow-runtime.json`；当前路径不存在）；未做真实手机性能验收。
- 整城检查（历史引用：`../.tmp/png/space-swfc-ends-20260913/city-contract.json`；当前路径不存在）为 `ok=true`、`errors=[]`，运行时合批后 689 meshes；控制台（历史引用：`../.tmp/png/space-swfc-ends-20260913/formal-console.log`；当前路径不存在）为 0 errors / 0 warnings。新增 Ullrich 来源及更新的 Huber 说明均提供中英文，并已在网页实际确认来源入口（历史引用：`../.tmp/png/space-swfc-ends-20260913/formal-source.png`；当前路径不存在）。本轮没有 TypeScript 逻辑改动，不重复 typecheck、测试全集或 Next build。

**1:1 与电影级验收仍未通过。** 白天端部和标识已可辨认，但夜间柱面、金属收边及端板仍偏暗，镜面波纹也仍需校准；另一端、后方电梯厅、97F 层间结构和裙楼待补资料。约 401 MB 整城资产的分区、LOD 及真实设备性能仍待处理。本轮脚本、清单、来源与文档仅本地提交，不 push；`.blend`、GLB 与纹理本地保留，Git LFS 配置和上传继续暂缓。

## 2026-09-13 100F 间接倒影与灯光更新

继续对照[绳手真人的观光厅夜间实拍](https://yakei.jp/abroad/shanghai/shanhai-hills-photo.html)，处理镜顶和宽柱饰的暗倒影。浏览器对照确认，原环境采样发生在共享灯池渐亮之前，之后一直缓存该暗环境。现等待当前灯光过渡完成再采样，并复用 [Three.js CubeCamera](https://threejs.org/docs/pages/CubeCamera.html) 做两次独立采样：第二次读取第一次完成的环境，避免读写同一纹理。照片与 Three.js 已有网页来源记录，未将参考照片作为运行贴图。

- 实验依次检查灯光稳定后重新采样、两次采样和三次采样。正式实现采用两次：镜顶和楼面获得更多室内反光，但宽柱饰仍有大块暗部；第三次增加开销而仍未解决该问题，没有合入。实验截图在 `.tmp/png/space-swfc-probe-20260913/`，不是新的 Blender 候选工程。
- 正式桌面 运行记录（历史引用：`../.tmp/png/space-swfc-probe-20260913/desktop-runtime.json`；当前路径不存在）确认进入观光厅时六灯均已到 **120 cd**，两次采样均在过渡结束后执行；第二次输入等于第一次输出，输入与当前写入目标不同。使用两个 **128 × 128** cube 目标，总计 **12 个场景面绘制**，只在进入或光照更新后执行；稳定帧与远离时均 **0 次环境采样**。稳定帧另有原来的七个室内平面和两个江面反射，场景渲染嵌套深度最多为 2；这不是整页 GPU 性能或真实手机验收。
- 正式源码刷新后的夜景（历史引用：`../.tmp/png/space-swfc-probe-20260913/formal-night.png`；当前路径不存在）、反向（历史引用：`../.tmp/png/space-swfc-probe-20260913/formal-reverse.png`；当前路径不存在）、斜视（历史引用：`../.tmp/png/space-swfc-probe-20260913/formal-oblique.png`；当前路径不存在）、日景（历史引用：`../.tmp/png/space-swfc-probe-20260913/formal-day.png`；当前路径不存在）均已逐张查看。12:00 灯强为零，切回 21:00 后重新采样；远离时关闭七个室内镜面覆盖层。未调整原材质、全局曝光或作者灯强度。
- **390 × 844** 下重新加载并实际查看窄屏（历史引用：`../.tmp/png/space-swfc-probe-20260913/formal-narrow.png`；当前路径不存在），运行记录（历史引用：`../.tmp/png/space-swfc-probe-20260913/narrow-runtime.json`；当前路径不存在）确认两个 cube 目标均为 **64**、七个平面目标均为 **384**，文档宽 375、无横向溢出。桌面与窄屏 GPU 错误均为 0，桌面控制台（历史引用：`../.tmp/png/space-swfc-probe-20260913/desktop-console.log`；当前路径不存在）及窄屏控制台（历史引用：`../.tmp/png/space-swfc-probe-20260913/narrow-console.log`；当前路径不存在）均为 0 errors / 0 warnings。
- client typecheck 与定向 `space_planar_reflections.test.ts`、`space_shanghai.test.ts` 共 **58 项测试通过**。回归覆盖灯光渐变期间不采样、稳定后更新、读写目标分离、两阶段失败恢复、退出还原原材质和资源释放。未重复 Next build 或无关测试全集。

本轮只修改网页反射，未保存 Blender 或重新导出城市；源工程及 GLB 沿用下节金属饰面版本。**仍未达到 1:1 或电影级。** 两次单点环境采样没有精确视差，也不是递归光线追踪；夜间宽柱饰、端部展板与标识、97F 层间结构、裙楼仍待细化，整城分区加载和真实设备性能仍待完成。代码和文档仅本地提交，不 push；LFS 配置与重资产上传继续暂缓。

## 2026-09-13 100F 金属板面与细接缝

继续对照绳手真人、Gerhard Huber 的观光厅实拍，细化环球金融中心 100F 镜顶与宽柱饰。第一轮板面变化重复、接缝过宽；第二轮使用 16 种变化的原创法线图块，并将原 50 mm 顶板缝缩到照片估算的 6 mm。最终保存候选与第二轮模型、纹理哈希一致，第三次候选仅同步脚本注释，不计作额外视觉迭代。照片来源、参数估算与许可见[参考档案](../../../../design/space/references/swfc-top.md#2026-09-13-金属饰面细化)，原照片没有作为运行纹理发布。

- 原创 1024 × 1024 法线图已打包进 Blender，镜顶和柱饰分别使用 0.065 / 0.039 法线强度、0.09 / 0.14 粗糙度。玻璃带和楼面保持平直。网页提取镜面时保留原 UV、各面的颜色与材质参数，共面构件继续共享反射；实际仍为七个平面，保留上轮筒灯深度修正。波纹反射使用估算 2 m 光学距离的一阶偏移，不是曲面或多次光线追踪。
- 保存修订 `swfc-metal-finish-20260913`：源工程 **200,876,503 字节**，指纹 `[200876503,1789312902371249600]`。保存报告（历史引用：`../.tmp/png/space-swfc-metal-20260913/round-03/saved.json`；当前路径不存在）确认源与候选哈希、其他城市几何和变换、运行身份及六组灯保持，15 处玻璃楼面与下方无遮挡、15 条通道射线和净高检查通过；保存前备份为同目录 `shanghai-before-metal-finish.blend`。原始两个网格数据仍保留在工程内供恢复。
- 正常 `batch.ps1 -Asset shanghai` 导出完成：GLB **400,900,980 字节**，增加 **680 字节**；12,013 objects、6 灯组、15 张共享纹理。SHA-256 为 `ad51eae023bcd3daafaf8860c0864c43129e6e6e9cd1c80194361eb444854a75`。新增外置法线纹理为 **625,965 字节**，SHA-256 `bcd289b3e963c113bd717f8743d84893419991a59ef16e366f0eb8159f88acd8`；HTTP 检查（历史引用：`../.tmp/png/space-swfc-metal-20260913/texture-http.json`；当前路径不存在）确认响应 200、实际长度与磁盘文件一致。
- 正式网页加载新模型哈希和新纹理，已实际打开检查夜景（历史引用：`../.tmp/png/space-swfc-metal-20260913/formal-night.png`；当前路径不存在）、反向（历史引用：`../.tmp/png/space-swfc-metal-20260913/formal-reverse.png`；当前路径不存在）、斜视（历史引用：`../.tmp/png/space-swfc-metal-20260913/formal-oblique.png`；当前路径不存在）、日景（历史引用：`../.tmp/png/space-swfc-metal-20260913/formal-day.png`；当前路径不存在）、玻璃带俯视（历史引用：`../.tmp/png/space-swfc-metal-20260913/formal-floor.png`；当前路径不存在）和窄屏（历史引用：`../.tmp/png/space-swfc-metal-20260913/formal-narrow.png`；当前路径不存在）。无候选材质注入，玻璃带开孔与筒灯可见性保留。桌面创建的反射目标为 768；在 390 × 844 下重新加载后，窄屏运行记录（历史引用：`../.tmp/png/space-swfc-metal-20260913/narrow-runtime.json`；当前路径不存在）确认七个目标均为 384、无横向溢出、GPU 错误为 0。单纯缩小已创建的桌面画布不会重建这些目标；这不是实际手机性能验收。
- client typecheck 通过；定向 `space_planar_reflections.test.ts` 10 项、`space_shanghai.test.ts` 48 项，共 **58 项通过**。新增检查覆盖 UV 保留、共面不同材质参数与共享纹理生命周期。整城检查（历史引用：`../.tmp/png/space-swfc-metal-20260913/city-contract.json`；当前路径不存在） `ok=true`、`errors=[]`；正式控制台（历史引用：`../.tmp/png/space-swfc-metal-20260913/formal-console.log`；当前路径不存在）为 0 errors / 0 warnings。未运行无关测试全集或 Next build。

**1:1 与电影级验收仍未通过。** 夜间柱面仍偏暗，端部展板、低位标识、97F 层间结构和裙楼仍待核定；6 mm 缝宽、材质参数与板面变形均是实拍估算。下一轮优先解决厅内间接反射与端部资料，整城分区加载、LOD 及真实设备性能也仍待做。代码、脚本、清单与文档仅本地提交；不 push，`.blend`、GLB 与纹理本地保留，Git LFS 配置和上传继续暂缓。

## 2026-09-13 100F 镜面与筒灯遮挡修正

多角度复查发现，筒灯虽然位于镜顶前方，斜看时仍被镜面覆盖。实际场景射线测得同一视线上的灯面距离约 8.537 m、镜顶约 8.556 m；关闭中央镜面覆盖层后灯面立即恢复。根因是镜面材质的负斜率深度偏移在掠射角下将镜顶错误提前。现改为 `polygonOffsetFactor=0`、`polygonOffsetUnits=-4`，仅分开共面表层，不调整灯光强度或全局曝光。

- GPU 对照记录（历史引用：`../.tmp/png/space-swfc-lighting-20260913/depth-regression-result.txt`；当前路径不存在）使用实际 `BlenderInteriorMirrors` 材质配置，覆盖两个观察方向、多档距离与视点高度，共 **20 组**可见灯面。无覆盖层对照全部可见；旧斜率配置 **18 组**发生错误遮挡，修正后 **0 组**。近远灯均对齐像素中心采样，排除亚像素覆盖差异；复现脚本（历史引用：`../.tmp/png/space-swfc-lighting-20260913/depth-regression.mjs`；当前路径不存在）保存在临时证据目录。
- 正式网页重新加载源码后，已逐张查看夜景（历史引用：`../.tmp/png/space-swfc-lighting-20260913/fixed-depth-night.png`；当前路径不存在）、斜视（历史引用：`../.tmp/png/space-swfc-lighting-20260913/fixed-depth-oblique.png`；当前路径不存在）、反向（历史引用：`../.tmp/png/space-swfc-lighting-20260913/fixed-depth-reverse.png`；当前路径不存在）、玻璃带俯视（历史引用：`../.tmp/png/space-swfc-lighting-20260913/fixed-depth-floor.png`；当前路径不存在）、日景（历史引用：`../.tmp/png/space-swfc-lighting-20260913/fixed-depth-day.png`；当前路径不存在）和窄屏（历史引用：`../.tmp/png/space-swfc-lighting-20260913/fixed-depth-narrow.png`；当前路径不存在）。七个覆盖层均使用新配置，玻璃带开孔保留；390 × 844 视口无横向溢出，反射目标为 384。清除临时 GPU 验证注入并再次刷新后，控制台无错误、警告或页面异常。
- client typecheck 通过；定向 `space_shanghai.test.ts`、`space_planar_reflections.test.ts` 共 **57 项测试通过**。未重复整城导出、Next build 或无关测试全集。

本轮只改网页深度处理，未改写 `.blend` 或 GLB；源指纹、正式导出哈希沿用下一节。夜间柱饰间接反射仍弱，真实金属板波纹、端部标识、97F 层间结构仍未补齐，**1:1 与电影级验收仍未通过**。代码及文档仅本地提交，不 push；LFS 配置和重资产上传继续暂缓。

## 2026-09-13 100F 筒灯扶手与夜间反射

本轮仅细化环球金融中心 100F 观光厅。实际查看绳手真人与 Gerhard Huber 的室内夜间照片，补中央黑色灯槽、20 盏圆形筒灯外形、两侧共 20 段扶手及 40 个支架，并将宽框架饰面改为抛光金属。照片、摄影者、日期及尺寸估算见[参考档案](../../../../design/space/references/swfc-top.md#2026-09-13-筒灯扶手与夜间实拍)，两个来源链接均已在网页“来源与致谢”确认可见。照片没有作为运行贴图发布。

- 三轮逐图复查：第一轮发现宽柱饰没有室内倒影；第二轮补侧壁与斜顶反射，但对向金属仍黑。曾试 900 cd，玻璃地面过亮且对向柱饰未改善，放弃该值；第三轮回到 120 cd，增加局部环境采样。最终正式资源的日景（历史引用：`../.tmp/png/space-swfc-lighting-20260913/formal-day.png`；当前路径不存在）、夜景（历史引用：`../.tmp/png/space-swfc-lighting-20260913/formal-night.png`；当前路径不存在）、斜视（历史引用：`../.tmp/png/space-swfc-lighting-20260913/formal-oblique.png`；当前路径不存在）、玻璃带俯视（历史引用：`../.tmp/png/space-swfc-lighting-20260913/formal-floor.png`；当前路径不存在）及窄屏（历史引用：`../.tmp/png/space-swfc-lighting-20260913/formal-narrow.png`；当前路径不存在）均已实际打开查看。
- Blender 新增四个导出网格，环球共 18 个导出网格；新建六盏原生 SPOT 代理灯，仍复用网页六灯池。厅内包围盒参与选灯，实测原地朝六个方向看时六灯位置、120 cd 强度保持稳定。灯位、光度及构件细尺寸为照片估算，非测绘值。
- 保存修订 `swfc-hall-lighting-20260913` 前核对源、脚本、候选哈希并备份。源工程 **200,281,743 字节**，指纹 `[200281743,1789308666180654200]`；保存报告（历史引用：`../.tmp/png/space-swfc-lighting-20260913/round-03/saved.json`；当前路径不存在）确认其他模型几何、变换、运行 ID 与既有五灯组保留，15 条通道射线、15 处玻璃楼面检查及 3 处净高检查通过。备份为同目录 `shanghai-before-hall-lighting.blend`。
- 正常 `batch.ps1 -Asset shanghai` 导出完成：**400,900,300 字节**，较上版增加 **570,612 字节**；12,013 objects、6 灯组、14 张共享纹理。SHA-256 为 `782bf7f2488f1a8dcbcd571f738b02b576becd7bbbe0f6e461dba1ffd6ba921e`。正式 HTTP 响应核对（历史引用：`../.tmp/png/space-swfc-lighting-20260913/formal-http.json`；当前路径不存在）确认 200、实际响应体长度及哈希一致，正式网页未注入候选模型。
- 七个室内镜面沿用真实三角面并保留玻璃孔洞，斜顶共面部分合并；桌面反射 768、窄屏 384。局部 CubeCamera 采样分辨率为桌面 128、窄屏 64，在进入厅内或时间、天气变化后更新，复用期间不逐帧采六面；远离包围盒 25 m 后关闭本厅镜面并恢复原环境贴图。单点环境反射不是精确的视差校正或多次光线追踪，移动交通也不会逐帧重采。
- 正式运行记录（历史引用：`../.tmp/png/space-swfc-lighting-20260913/formal-runtime.json`；当前路径不存在）：稳定帧本厅 **7 次**平面反射、环境采样 **0 次**；更新帧另有 **6 次**立方体面采样。远景本厅两者均为 **0**，现有河面仍有 2 次反射。场景渲染最大嵌套深度 2；环境预过滤内部渲染最大深度 3，未见镜面递归链。窄屏记录（历史引用：`../.tmp/png/space-swfc-lighting-20260913/narrow-runtime.json`；当前路径不存在）验证降分辨率生效，390 × 844 下未横向溢出。这些数据不等于 GPU 帧率或真实手机性能验收。
- client typecheck 与定向 `space_shanghai.test.ts`、`space_planar_reflections.test.ts` **57 项测试通过**。整城检查（历史引用：`../.tmp/png/space-swfc-lighting-20260913/city-contract.json`；当前路径不存在）为 `ok=true`、`errors=[]`：684 meshes、217 shader materials、95 building attributes、1 座运行钟、1,200 辆车、12 艘船、24 栋外滩建筑等既有绑定保留。正式桌面及窄屏控制台均 0 错误、0 警告；未运行 Next build 或无关测试全集。

**仍未达标**：夜间镜面柱饰偏暗，实拍中的金属板面波纹、端部展板和低位疏散标识未复原；97F 层间结构及细尺寸仍需核定，反射还有近似。不能宣称 1:1 或电影级完成。整城约 401 MB，分区加载、LOD、压缩及真实移动设备性能仍待做。本轮代码、脚本、清单与文档仅本地提交，不 push；`.blend`、GLB 保存在本地，LFS 配置和资产上传继续暂缓。

## 2026-09-13 100F 网页镜面反射

将上轮 Blender 100F 镜顶、地面和窗台的室内倒影接回网页。直接从正式 GLB 的 `swfc-skywalk-20260913/interior-mirror` 提取五个向内平面，保留原三角面和玻璃带开孔，使用源材质颜色、粗糙度和物体变换；未重新生成建筑或增加尺寸估计。实现复用已安装的 [Three.js Reflector](https://threejs.org/docs/pages/Reflector.html)，文档于 2026-09-13 查阅，致谢沿用网页已有 Three.js 条目；实景依据仍见[业主资料档案](../../../../design/space/references/swfc-top.md#2026-09-13-100f-观光厅与透明步道)。

- 第一轮接回实际反射；第二轮俯视发现镜面相互采样旧倒影、逐渐发黑，改为反射时隐藏其他镜面覆盖层，保留原 PBR 几何作为二次倒影的近似；河面、住宅与观光厅共用递归保护。
- 第三轮实测发现玻璃透射与主画面重复更新镜面，现按相机和帧复用。实际网页记录（历史引用：`../.tmp/png/space-swfc-reflections-20260913/final-runtime-check.json`；当前路径不存在）中厅内、斜视、俯视均为 **5 次反射渲染**，修正前为 10 次；远景为 **0 次**，渲染嵌套深度最大为 2。桌面反射分辨率 768，窄屏配置 384，距厅内包围盒 25 m 外回退原材质。记录中的 CPU 提交耗时不代表 GPU 帧率，尚未完成真实手机性能验收。
- 实际打开并复查日景（历史引用：`../.tmp/png/space-swfc-reflections-20260913/final-hall-day.png`；当前路径不存在）、斜视（历史引用：`../.tmp/png/space-swfc-reflections-20260913/final-oblique.png`；当前路径不存在）、玻璃带俯视（历史引用：`../.tmp/png/space-swfc-reflections-20260913/final-floor.png`；当前路径不存在）与夜景（历史引用：`../.tmp/png/space-swfc-reflections-20260913/final-night.png`；当前路径不存在）。玻璃带未被镜面覆盖，日景可见框架及窗带倒影，发黑反馈已消除；夜间厅内仍暗，不能当作灯光验收通过。
- `pnpm --filter @cuberoot/client typecheck` 通过；定向运行 `space_planar_reflections.test.ts` 与 `space_shanghai.test.ts` 共 **54 项通过**，覆盖开孔、斜面、坐标变换、资源释放、相互反射异常恢复与透射/主渲染复用。正式网页控制台记录（历史引用：`../.tmp/png/space-swfc-reflections-20260913/final-console.log`；当前路径不存在）为 **0 errors / 0 warnings**。本轮不重复整城资产导出、测试全集或 Next build。

**1:1 与电影级视觉验收仍未通过。** 一次反射和粗糙度模糊是实时近似，材质光学参数、灯具光度、层间结构和玻璃带尺寸仍需现场资料核定；两端电梯厅、97F 内部、冠部重复窗光及裙楼待细化，400 MB 整城资产的分区与细节分级也未完成。本轮 `.blend`、GLB 和导出清单未变，继续使用上轮正式 SHA-256 `51df9d51b5401289f1bc8dc044128fad851d5e9c731ffbf10e91d75315bb246e`。代码与跟踪记录仅本地提交；不 push，LFS 配置和重资产上传暂缓。下文为历史快照。

## 2026-09-13 100F 观光厅三轮细化

对照[业主 100F 平面图](https://www.swfc-shanghai.com/images/common/8-lease/map_100f.png)、[室内照片](https://www.swfc-shanghai.com/images/common/8-lease/pic_140.jpg)和项目册细化环球金融中心。平面图的 **50 × 6.2 m、净高 3–3.85 m** 为租赁厅范围；项目册的 **55 m、三条玻璃地板、地上 474 m** 为观光桥资料，分别处理。访问、下载和审图日期为 2026-09-13，图片拍摄时间及作者未知；来源、哈希和估算边界见[参考档案](../../../../design/space/references/swfc-top.md#2026-09-13-100f-观光厅与透明步道)。

- 首轮分离透射侧窗与楼面，补三条玻璃带、镜面地面和折顶，替换遮挡向下视线的连续桥底板；第二轮将细杆改为照片中可见的宽框架。第二轮凹截面扇形三角化产生伸入走道的错误面，网页和 Cycles 审图发现后，第三轮拆成两个凸截面修正并复查。最终有 **66 块玻璃楼面**；带宽 0.8 m、分格 2.5 m、框架宽 0.72 m、玻璃厚度、桥底构造和光学参数仍为估算。
- `refine_swfc_skywalk.py` 增量修改五个网格、增加五个网格；原网格数据保留，其他建筑几何和变换、运行对象身份及五组立面灯保持。**15 条走道通畅射线、15 处玻璃楼面及下方无遮挡检查、3 处净高检查**通过；候选 14 个网格的导出身份、变换和局部顶点往返检查通过。几何容差只是导出数值检查，不代表实景测绘精度。
- 第三轮候选（历史引用：`../.tmp/png/space-swfc-skywalk-20260913/round-03/candidate.json`；当前路径不存在）为 **4,385,992 字节**，SHA-256 `acda680de79c2e07f5b1a4aefcabd9d31e8b7346f96118aed2dcb655e69645cc`。`--apply` 核对源指纹、全部 Python 依赖哈希、候选 GLB 及重建检查一致后备份、保存；保存报告（历史引用：`../.tmp/png/space-swfc-skywalk-20260913/round-03/saved.json`；当前路径不存在）为 `saved=true`，备份为同目录 `shanghai-before-skywalk.blend`。规范工程 **200,104,448 字节**，指纹 `[200104448,1789303621543268100]`，修订为 `spaceSwfcSkywalkRevision=swfc-skywalk-20260913`。
- `batch.ps1 -Asset shanghai` 正式导出完成：GLB **400,329,688 字节**，SHA-256 **`51df9d51b5401289f1bc8dc044128fad851d5e9c731ffbf10e91d75315bb246e`**；清单 **12,009 个对象、5 组立面灯、14 张纹理**，比上一轮增加 **593,080 字节，约 0.15%**。资源核验（历史引用：`../.tmp/png/space-swfc-skywalk-20260913/export-integrity.json`；当前路径不存在）记录 HTTP 200，实际响应体、磁盘文件及清单哈希一致。
- 完整上海运行检查（历史引用：`../.tmp/png/space-swfc-skywalk-20260913/city-contract.json`；当前路径不存在）为 **`ok=true`、`errors=[]`**：673 网格、216 着色材质、95 组建筑属性、一个时钟、1,200 交通实例、12 艘船及既有外滩 24 栋等检查通过。正式网页记录（历史引用：`../.tmp/png/space-swfc-skywalk-20260913/formal-web-probes.json`；当前路径不存在）核实新增材质、修订号与顶部 60 项探针通过；检查使用正式模型，未注入候选。
- 已逐张查看正式导出的 100F 日景（历史引用：`../.tmp/png/space-swfc-skywalk-20260913/formal-hall-day.png`；当前路径不存在）、玻璃步道俯视（历史引用：`../.tmp/png/space-swfc-skywalk-20260913/formal-down-day.png`；当前路径不存在）和外部夜景（历史引用：`../.tmp/png/space-swfc-skywalk-20260913/formal-exterior-night.png`；当前路径不存在），以及第三轮 Cycles 日景（历史引用：`../.tmp/png/space-swfc-skywalk-20260913/round-03-cycles-day.png`；当前路径不存在）。清除临时审图脚本并刷新后，正式资源已加载，控制台（历史引用：`../.tmp/png/space-swfc-skywalk-20260913/formal-console.log`；当前路径不存在） **0 errors / 0 warnings**。

**1:1 与电影级视觉验收仍未通过。** Cycles 能反射厅内结构，网页镜面目前只使用环境反射，白天偏蓝、夜间偏黑；下一步应接回实际室内反射。玻璃向下可见 97F 屋架，但层间结构、桥底开孔和尺寸仍需实物核定；97F 灯具、两端电梯厅、冠部重复窗光及裙楼仍待细化。本轮未根据缺乏光度依据的照片虚构增灯。约 400 MB 整城资源的分区、细节分级与真实手机性能仍未完成，页面布局未改，不重跑窄屏布局验收。

Python 语法、清单 JSON、六个改动文件的 LF 和 `git diff --check` 已通过。本轮仅本地保存、导出及提交脚本、清单和文档；LFS 配置、重资产上传和 push 继续暂缓。未修改 TypeScript，不跑 typecheck、测试全集或 Next build。下文为历史快照。

## 2026-09-13 环球金融中心顶部候选合入正式工程

从包含最新阿里巴巴园区细部的规范工程重新生成候选，复看日夜画面后保存并正式导出。依据 [KPF 建筑资料](https://www.kpf.com/project/shanghai-world-financial-center)、[IMA 97F 竣工照片](https://www.imae.co.jp/en/works/shanghai-world-financial-center)及业主项目册，将之前候选的对角收削外壳、顶部开口、97F 透射玻璃与浅白色固定屋架合入；来源和估算边界见[顶部档案](../../../../design/space/references/swfc-top.md)。

- `refine_swfc_top.py --apply` 核对源指纹、脚本、审计文件、候选 GLB 哈希及重建细部一致后，先备份再保存；禁止覆盖已有备份或重复应用。原六个网格身份保留，新增三个细部网格；其他建筑、变换、已打包图片及五组立面灯的保留检查通过。未覆盖阿里巴巴园区前两轮细化。
- 保存报告（历史引用：`../.tmp/png/space-swfc-top-20260911/integration-20260913-01/saved-report.json`；当前路径不存在）为 `saved=true`，源工程 **199,904,029 字节**，指纹 `[199904029,1789300896396877800]`。报告中的 `officialAssetsWritten=false` 仅表示保存步骤不导出网页资产；后续独立运行 `batch.ps1 -Asset shanghai` 已成功完成正式导出。
- 正式 GLB **399,736,608 字节**，SHA-256 **`40e10f928063176557302ba20c0c57942e050f8f8fe250700196e6b2136540d5`**；清单 **12,004 个对象、5 组立面灯、14 张纹理**，比上轮减少 **9,985,368 字节，约 2.44%**。资源核验（历史引用：`../.tmp/png/space-swfc-integration-20260913/export-integrity.json`；当前路径不存在）记录 HTTP 200，实际响应体与本地 GLB、清单哈希一致。
- 完整上海运行检查（历史引用：`../.tmp/png/space-swfc-integration-20260913/city-contract-final.json`；当前路径不存在）为 **`ok=true`、`errors=[]`**：668 网格、216 着色材质、95 组建筑属性、一个时钟、1,200 交通实例、12 艘船及既有外滩、三件套、水面和贴图检查通过。第一次复验运行了旧生成的 `verify.js`，未读取已旋转的开口方向；从现有 `verify.ts` 重新构建校验脚本后通过，未修改检查标准。失败记录保留为 `city-contract-stale-bundle-failure.json`。
- 实际 `/zh/space` 已加载正式新哈希，顶部 **60 项表面探针通过**，见网页记录（历史引用：`../.tmp/png/space-swfc-integration-20260913/formal-web-probes.json`；当前路径不存在）。正式日景（历史引用：`../.tmp/png/space-swfc-integration-20260913/formal-day.png`；当前路径不存在）、97F 屋架日景（历史引用：`../.tmp/png/space-swfc-integration-20260913/formal-canopy-day.png`；当前路径不存在）、顶部夜景（历史引用：`../.tmp/png/space-swfc-integration-20260913/formal-aperture-night.png`；当前路径不存在）均已逐张打开查看；清除临时审图辅助并刷新后，控制台 **0 errors / 0 warnings**。

**仍未达到测绘 1:1 或电影级。** 100F 玻璃步道仍使用不透明运行材质，连续桥底也阻挡向下视线；下一步需对照业主三条玻璃地板资料核定透视构造。97F 室内、栏杆、扶梯和夜间灯具未补齐，夜景窗光重复，裙楼仍简化。东北—西南方向有文献依据，但精确约 38.19° 方位、梁径、分格、冠部设备及光学参数仍属估算。约 400 MB 城市还需分区与细节分级；本轮未改布局，未重跑手机性能验收。

Python 语法、LF、源指纹、脚本哈希、清单一致性及 `git diff --check` 已通过。本轮仅本地保存、导出及提交脚本、清单、文档；LFS 配置、重资产上传和 push 仍暂缓。未修改 TypeScript，不跑 typecheck、测试全集或 Next build。下文为历史快照，旧源指纹和资产哈希不代表当前版本。

## 2026-09-12 Y 中庭铺地、排水与绿篱两轮细化

用户恢复继续优化后，从现有规范工程增量编辑，对照 Fangfang Tian 的竣工照片细化 Y 公共中庭；照片来源、发表日期及尺寸估算见[庭院档案](../../../../design/space/references/alibaba-xuhui.md#庭院铺地与种植池增量)。

- 第一轮检查约 1 m 石材分格与 6.6 m 长树池；第二轮按照片尺度关系改为约 **0.75 m 分格、7.5 m 长树池**并加密绿篱。最终补 **8,256 块板面、8 mm 接缝、两条合计 184 m 的排水带、920 道格栅、四处长条树池及 3,136 张枝叶面**；以上为建模计数和估算参数，未经现场测绘。日景、夜景、人眼高度与树池近景均已查看。
- 新增六个对象、修改三个网格，其余几何及变换摘要保持 `f40ffe85d64904e10d9068a094205fef47da84f46db12ab0cba4c9b58c44cb97`，五组作者灯及导出身份一致。沿用已打包贴图，没有新增纹理或灯池。`refine_alibaba_courtyard.py --round 2 --apply` 已保存标记 `alibaba-courtyard-20260912`，禁止重复应用；保存报告（历史引用：`../.tmp/png/space-alibaba-courtyard-20260912/saved.json`；当前路径不存在）及同目录 `shanghai-before-courtyard.blend` 保留。
- 规范工程 **198,832,388 字节**，源指纹 `[198832388,1789282205350288000]`；正式 `batch.ps1 -Asset shanghai` 导出为 **409,721,976 字节**，SHA-256 **`a1c4c7051684e1b9b1dfd28e7742e52a5252b4b9cb674120b68f5dba9339c69c`**。清单 **12,001 个对象、5 组作者灯、14 张纹理**；运行资源比上轮增加 **7,241,320 字节，约 1.80%**。
- 完整上海运行合同（历史引用：`../.tmp/png/space-alibaba-courtyard-20260912/city-contract.json`；当前路径不存在）为 **`ok=true`、`errors=[]`**：665 网格、216 着色材质、95 组建筑属性、一个时钟、1,200 交通实例、12 艘船及既有建筑、水面和贴图检查通过。
- 实际 `/zh/space` 刷新后加载上述正式哈希，未注入候选模型；网页记录（历史引用：`../.tmp/png/space-alibaba-courtyard-20260912/final-web-runtime.json`；当前路径不存在）核对新修订对象、铺地法线、绿篱透明阈值及 Y 日间六灯为零、夜间六灯 850 cd。控制台 **0 errors / 0 warnings**。最终日景（历史引用：`../.tmp/png/space-alibaba-courtyard-20260912/final-eye-day.png`；当前路径不存在）、最终夜景（历史引用：`../.tmp/png/space-alibaba-courtyard-20260912/final-eye-night.png`；当前路径不存在）、树池近景（历史引用：`../.tmp/png/space-alibaba-courtyard-20260912/final-detail-day.png`；当前路径不存在）已逐张查看。

**尚未达到测绘 1:1 或电影级。** 中庭日景偏冷、暗处植物层次不足、窗后室内仍较均匀；下沉庭院、现场招牌、实测灯具与地面材质待补，X 尺寸和 Z 竣工形态仍有缺口。约 410 MB 城市资源还需分区与细节分级；本轮未改布局，未重跑窄屏或真实手机性能验收。

Python 语法、LF、源指纹、清单/GLB 哈希与 `git diff --check` 通过。未修改 TypeScript，未跑 typecheck、测试全集或 Next build。仅本地保存、导出并提交脚本、清单和文档，不 push；LFS 配置与重资产上传仍暂缓。后续继续编辑当前源工程，旧候选指纹已失效。下文为历史快照。

## 2026-09-12 园区围护与入口细部收尾，按用户要求暂停

完成本轮 X/Y/Z 三次候选复看、规范工程保存及正式导出后停止，不扩展新建筑。来源、日期和估算边界见[园区围护细部档案](../../../../design/space/references/alibaba-xuhui.md#围护结构与入口细部增量)。

- X 七栋楼补 **1,759 个玻璃后方办公窗空间**及 **14 个屋顶风机格栅**；Y 补 **496 个开间**的折面包边、板缝及 **43 组、每组 48 条**檐底格栅；四处入口补门框、拉手、闭门器与门槛。第三次候选根据近景检查，清除现有模型 **48 处门口**的遮阳条与底座遮挡；这不是现场门口数量的认定。Z 补 **52 组**檐底板缝与滴水边、**150 组**光伏框架支撑。
- 新增 **19 个对象**、修改 **18 个对象**，无关几何摘要及五组作者灯保存前比对一致。`refine_alibaba_envelope.py --round 2 --apply` 核对候选、脚本 SHA 和源指纹后保存，修订标记为 `alibaba-envelope-20260912`，禁止重跑覆盖。规范工程 **196,451,679 字节**，指纹 `[196451679,1789280662127112800]`；保存报告（历史引用：`../.tmp/png/space-alibaba-envelope-20260912/saved.json`；当前路径不存在）及同目录 `shanghai-before-envelope.blend` 保留。
- `batch.ps1 -Asset shanghai` 正式导出成功：GLB **402,480,656 字节**，SHA-256 **`cbbb38e451cfb568e14271983af21886000028039f5f00ec78232736cb9bdf26`**；清单 **11,995 个对象、5 组作者灯、14 张纹理**，比上轮增加 **8,882,868 字节，约 2.26%**。
- 完整上海运行合同（历史引用：`../.tmp/png/space-alibaba-envelope-20260912/city-contract.json`；当前路径不存在）为 **`ok=true`、`errors=[]`**：659 网格、216 着色材质、95 组建筑属性、一个时钟、1,200 交通实例、12 艘船及既有建筑、水面和贴图检查通过。
- 实际 `/zh/space` 刷新后加载上述正式哈希，未注入候选模型；网页记录（历史引用：`../.tmp/png/space-alibaba-envelope-20260912/final-web-runtime.json`；当前路径不存在）记录 Y 日间六灯为零、夜间六灯 850 cd，Z 夜间 `1200/1200/1200/1200/500/500`，仍复用六灯池。控制台 **0 errors / 0 warnings**。正式导出的 Y 日景（历史引用：`../.tmp/png/space-alibaba-envelope-20260912/final-y-day.png`；当前路径不存在）、Y 夜景（历史引用：`../.tmp/png/space-alibaba-envelope-20260912/final-y-night.png`；当前路径不存在）、Z 夜景（历史引用：`../.tmp/png/space-alibaba-envelope-20260912/final-z-night.png`；当前路径不存在）、X 日景（历史引用：`../.tmp/png/space-alibaba-envelope-20260912/final-x-day.png`；当前路径不存在）已逐张查看。

**仍未达到测绘 1:1 或电影级。** 窗后室内仍较均匀、暗处树冠层次不足，细部尺寸存在估算；Z 仍依据 2022 年设计资料，未核实竣工形态。约 402 MB 城市资源尚需分区、细节分级与真实移动设备验证。本轮页面布局未改，未重跑窄屏验收。

Python 语法、LF、清单与 GLB 哈希、保存后的源指纹和 `git diff --check` 均通过；未改 TypeScript，未跑 typecheck、测试全集或 Next build。

当前任务收尾后暂停；仅本地提交脚本、清单和文档，不 push，重资产仅保存在本地，LFS 配置与上传继续暂缓。恢复时从当前工程继续增量编辑，不重新生成覆盖；旧和平饭店入口和环球顶部候选尚未合入，旧源指纹已失效。下文为历史快照。

## 2026-09-12 阿里园区树冠与树池三轮细化

本轮在现有 X/Y/Z 工程上处理粗大叶片、实心树池和缺乏表面细节的铺地，完成三次候选画面对照、正式保存与导出。原始资源及替代材质的限制见[园区参考档案](../../../../design/space/references/alibaba-xuhui.md#树冠与硬质景观材质增量)，两项 Poly Haven 来源已在网页“本页来源与建模说明”展开后核实可见。

- 第一轮将六个网格中的 **675 个树冠**换成带透明轮廓的枝叶面，保留原树位；第二轮调整叶面尺寸，并将 **79 个树池**改成有壁厚、种植面内凹 0.12 m 的开口；第三次候选修正树冠法线，复看 Y 日夜和 Z 中庭。树叶没有额外自发光。14 个景观对象补尺度 UV，铺地采用法线与粗糙度，树干采用树皮颜色。
- 叶片三角面由 **378,000 降至 189,000**，没有新增运行对象或灯池。其他对象几何摘要保持 `99c7d72f5ad6979ce2c15ed0e64687c10fb129d5755e4275aec411a903324ec0`，五组作者灯及导出对象身份均通过保存前比对。
- `refine_alibaba_landscape.py --round 2 --apply` 在核对源指纹与已审候选脚本后保存 `spaceAlibabaLandscapeRevision=alibaba-landscape-20260912`。保存报告（历史引用：`../.tmp/png/space-alibaba-leaf-20260912/saved.json`；当前路径不存在）为 `saved=true`，备份为同目录 `shanghai-before-landscape.blend`。规范工程现为 **190,068,328 字节**，指纹 `[190068328,1789270933046614100]`；原始贴图已打包进工程，日常导出不依赖临时目录。首次脚本遇已有本批修订会拒绝重跑。
- `batch.ps1 -Asset shanghai` 正式导出完成：GLB **393,597,788 字节**，SHA-256 **`5e0c140f5702773ef9c6e8459d55675af813367f6b38a97d02400c2703d2ad65`**，清单 **11,976 个对象、5 组作者灯、14 张纹理**。相比上一轮减少 **17,541,628 字节，约 4.3%**；源工程因打包贴图增大，运行文件因叶面简化减小，尚未完成分区压缩。
- 正式资产的完整上海运行合同（历史引用：`../.tmp/png/space-alibaba-leaf-20260912/city-contract.json`；当前路径不存在）为 **`ok=true`、`errors=[]`**：640 网格、216 着色材质、95 组建筑属性、一个时钟、1,200 交通实例、12 艘船及既有建筑、水面和贴图检查通过。
- 实际 `/zh/space` 已刷新加载上述正式哈希，六个树冠网格的颜色、透明阈值 0.45、法线贴图和强度 0.32 均核实。网页记录（历史引用：`../.tmp/png/space-alibaba-leaf-20260912/final-web-runtime.json`；当前路径不存在）另记录 Y 日间六灯为零、夜间六灯 850 cd，Z 夜间 `1200/1200/1200/1200/500/500`；运行灯池仍为六盏。控制台 **0 errors / 0 warnings**。
- 最终正式导出的 Y 日景（历史引用：`../.tmp/png/space-alibaba-leaf-20260912/final-y-day.png`；当前路径不存在）、Y 夜景（历史引用：`../.tmp/png/space-alibaba-leaf-20260912/final-y-night.png`；当前路径不存在）、Z 夜景（历史引用：`../.tmp/png/space-alibaba-leaf-20260912/final-z-night.png`；当前路径不存在）、X 日景（历史引用：`../.tmp/png/space-alibaba-leaf-20260912/final-x-day.png`；当前路径不存在）已逐张查看。候选预览工具曾遗漏拷贝材质底色，已纠正后复看；正式页面验证使用实际导出文件。页面布局未改，本轮没有重跑窄屏或真实手机性能验收。
- Python 语法、LF、来源及清单 JSON、`git diff --check` 通过；未改 TypeScript，不跑 typecheck、测试全集或 Next build。

**仍未达到测绘 1:1 或电影级。** 暗处树冠还缺叶片透光与枝干层次；树种、铺地、树池尺寸是替代与估算。继续需要园区实种和材质依据、精确招牌与道路、下沉庭院、X 高度与折线、Z 竣工资料、远景灯光，以及约 394 MB 城市资源的分区、细节分级和真实手机性能验证。

本轮仅本地保存、导出并提交脚本、清单和文档，不 push；LFS 配置和重资产上传继续暂缓。旧和平饭店入口及环球顶部候选仍未合入，旧源指纹失效，后续须基于当前工程重做增量。下文为历史快照。

## 2026-09-12 园区玻璃、室内层次、树冠与 Y 中庭照明四轮细化

继续使用当前 X/Y/Z 工程，对照 Fangfang Tian 的 Y 区竣工照片和 SOM 的 Z 区方案图；来源、发表时间及估算边界仍统一记在[园区档案](../../../../design/space/references/alibaba-xuhui.md)。本轮实际完成四次候选复查、增量保存及最后一次正式导出，没有重新生成整栋覆盖既有编辑。

### 四轮修改与画面结果

- 首轮处理窗面像贴片、树冠成团的问题：Y 区 **496 个外露开间**的简化室内后墙移至玻璃后约 4 m，**2,112 段顶灯**后移，加入 **992 张桌面**及简化座椅、屏幕和局部百叶；三个地块的 **675 个树冠**改为有空隙的折叠叶簇，保留原树位和树干，仅替换六个树冠网格数据，不新增植被贴图或植被绘制对象。室内为依据可见照片补充的视觉层次，不是现场工位复刻。
- 第二轮解决 Y 玻璃仍偏乳白：粗糙度调整为 **0.012**、透射 **0.98**，启用背面剔除；网页中能看到后方桌面、屏幕与百叶。Z 玻璃透射为 0.94。参数为目测调校，未做现场材质测量。
- 第三轮解决夜窗一片亮白：Y/Z 室内背景的 `spaceIllumination` 从 0.85 降至 **0.2**，保留原檐底线灯和招牌强度，仍沿用上海昼夜 uniform。实际网页复看后，窗面与灯带有了更明确的亮度层次。
- 第四轮解决 Y 中庭地面仍偏黑：复用既有庭院灯脚本，在 Y 区增加 **六盏 850 cd** 原生作者灯。21:00 网页能看清通道、树池和长椅；切到 Z 中庭沿用 `1200/1200/1200/1200/500/500`，09:00 六灯均为零。作者灯组由四组增至五组，运行时仍共用 **六盏近景灯**，没有增加灯池。灯位和配光均为估算。

### 保存与实证

- `refine_alibaba_glazing.py` 分三步执行，依次保存 `spaceAlibabaSurfaceRevision`、`spaceAlibabaGlassFinish`、`spaceAlibabaNightBalance`；`refine_alibaba_courtyard_lighting.py --district y` 保存 `spaceAlibabaYCourtLightingRevision=alibaba-y-court-light-20260912`。每步核对候选、源指纹并保留独立备份，已有修订拒绝重跑。
- 首轮保存报告（历史引用：`../.tmp/png/space-alibaba-refinement-20260912/saved-report.json`；当前路径不存在）、玻璃保存报告（历史引用：`../.tmp/png/space-alibaba-refinement-20260912/glass-saved-report.json`；当前路径不存在）、窗光保存报告（历史引用：`../.tmp/png/space-alibaba-refinement-20260912/night-saved-report.json`；当前路径不存在）、Y 庭院保存报告（历史引用：`../.tmp/png/space-alibaba-refinement-20260912/y-court-light/saved-report.json`；当前路径不存在）均为 `saved=true`。各报告目录保留对应 `shanghai-before-*.blend`。首轮未编辑对象几何摘要保持 `9dc2417cf474da14ee8b14f079685f236db686055ae0ac9a00da48afc53a6ea6`；后续玻璃、窗光、Y 庭院增量的全场几何摘要保持 `6cf00a69932d0386b33a15fa6663280963133694f9b9795048768e259d273ada`。三组外滩灯与原 Z 灯完整保留，运行对象仅增加三个室内材质网格。
- 最新 `design/space/scenes/shanghai.blend` 为 **164,802,492 字节**，指纹 `[164802492,1789267189608460100]`。`batch.ps1 -Asset shanghai` 完成导出：GLB **411,139,416 字节**，SHA-256 **`53f0f159f56e217b354622cdbe3d3628e5cf3d0ba937e4a12119028c0ddc99ab`**，清单 **11,976 个对象、5 组作者灯、9 张纹理**。比上一轮增加 39,729,896 字节，约 10.7%；叶簇几何使体积增加，尚未完成细节分级和压缩。
- 正式资产完整城市合同（历史引用：`../.tmp/png/space-alibaba-refinement-20260912/city-contract.json`；当前路径不存在）为 **`ok=true`、`errors=[]`**：640 网格、216 个昼夜着色材质、95 组建筑属性、一个时钟、1,200 交通实例、12 艘船，以及既有建筑、水面和纹理检查通过。这是运行合同验证，不是实景精度验收。
- 真实 `/zh/space` 已刷新加载上述哈希，网页记录（历史引用：`../.tmp/png/space-alibaba-refinement-20260912/final-web-runtime.json`；当前路径不存在）核对最终玻璃参数、Y/Z 夜间灯组切换、Y 白天关灯。最终导出的 Y 日景（历史引用：`../.tmp/png/space-alibaba-refinement-20260912/y-final-day.png`；当前路径不存在）、Y 夜景（历史引用：`../.tmp/png/space-alibaba-refinement-20260912/y-final-night.png`；当前路径不存在）、Z 夜景（历史引用：`../.tmp/png/space-alibaba-refinement-20260912/z-final-night.png`；当前路径不存在）、全景日景（历史引用：`../.tmp/png/space-alibaba-refinement-20260912/whole-final-day.png`；当前路径不存在）、全景夜景（历史引用：`../.tmp/png/space-alibaba-refinement-20260912/whole-final-night.png`；当前路径不存在）均已逐张查看，没有用临时浏览器替换结果冒充正式资产。
- 390 × 844 窄屏画面（历史引用：`../.tmp/png/space-alibaba-refinement-20260912/whole-final-mobile-scrolled.png`；当前路径不存在）已查看，文档宽 375 px，无横向溢出；原有工具栏较拥挤，未在本轮改布局。页面和城市合同控制台均 **0 errors / 0 warnings**。窄屏无头浏览器不能代表真实手机性能。
- 两份 Python 脚本语法和 LF、资产 JSON、`git diff --check` 通过；未改 TypeScript，不重跑 typecheck、测试全集或 Next build。

### 下一轮仍需解决

**尚未达到测绘 1:1 或电影级。** 树叶仍偏大且有折面，需实物尺度与材质、远近细节分级；室内、招牌字形、X 精确折线和高度、Z 竣工状态及实拍、下沉庭院、道路和现场灯具配光仍缺依据。整片园区夜景远景和周边街道照明仍不足；411 MB 整城资源的分区、压缩及真实手机性能待完成。

本轮仅本地保存、导出并提交脚本、清单与文档，不 push；LFS 配置和重资产上传继续暂缓。旧和平饭店入口、环球顶部候选仍未合入，其旧源指纹无效，后续须基于当前工程重做增量，不能回写旧整城。下文为历史快照。

## 2026-09-12 阿里巴巴 X/Y/Z 园区与 Z 中庭灯光已进入本地网页

用户要求三块园区都做。本轮补建南侧 X 区七栋艺岛塔楼、北侧 Z 区及公共空间，保留上一轮 Y 主楼与中庭。X/Y 对照建成照片；Z 依据 SOM 2022 年公布的设计，当前竣工状态未核实，网页明确标为“Z 区方案”。实物依据、来源日期、平面定位和估算边界见[园区档案](../../../../design/space/references/alibaba-xuhui.md)。

### 模型与多轮审图

- X 区有七个可独立编辑的翼楼父对象，补倾斜折线轮廓、密集水平铝翼、幕墙竖梃与百叶、屋顶设备；Z 区有 472 个外露开间、52 格露台，补贯通中庭、入口、悬挑、跨庭连廊、木色底面、透射玻璃与简化室内、栏板、光伏、绿化、长椅、铺地、廊架和 Alibaba 标识。X 的 10–14 层与约 60.1 m、Z 的 10 层与约 49 m 均为估算。
- 首轮到第二轮修正 X 倾斜程度和金属翼厚度，增加 Z 玻璃透射、室内后景并调整机位；实际网页查看 X/Z 日景、中庭及园区夜景。Z 中庭起初地面暗、标识在玻璃后；补灯初版 2,800 cd 地面过亮，改四盏 1,200 cd 庭院灯、两盏 500 cd 标识灯，原招牌移至玻璃前和廊架上方，保留网格、字形和材质。最终正式资产的中庭夜景（历史引用：`../.tmp/png/space-alibaba-full-20260912/web-z-court-final-night.png`；当前路径不存在）已逐张查看，灯位与亮度仍是视觉估算。
- X/Z 新增 **67 个网格、1,082,375 顶点、318,459 面**，Y 原 19 个网格的几何摘要未变。按六个旧 OSM footprint 的顶点与高度，仅移除 `root/13`、`root/14`、`root/63` 合计 **148 个旧三角形**；原网格副本隐藏归档、不导出。邻近建筑和滨江油罐保留。Z 中庭、通道、连廊和悬挑的四条射线通过，仅证明受检几何开闭。
- 中庭灯光保存为第四组原生 Blender 作者灯，通过既有导出流程进入网页；运行时仍是原来的 **六盏近景灯**。三组外滩灯逐项相同，其他几何、变换和运行 ID 保留。浮点灯位导出往返约 0.366 mm，守卫只对位置放行 2 mm，颜色、方向和强度仍单独校验；此容差不是实物建模精度。

### 保存、导出与验证

- 规范工程已保存 `alibaba-xz-20260912` 和 `alibaba-z-court-light-20260912`，当前 `design/space/scenes/shanghai.blend` 为 **143,434,321 字节**。建模保存报告（历史引用：`../.tmp/png/space-alibaba-full-20260912/applied/report.json`；当前路径不存在）为 `applied=true`，灯光保存报告（历史引用：`../.tmp/png/space-alibaba-full-20260912/court-light/saved-report.json`；当前路径不存在）为 `saved=true`；分别在同目录保留 `shanghai-before-xz.blend` 与 `shanghai-before-court-light.blend` 备份。首次增量脚本已有修订时拒绝重建，后续编辑当前工程再正常导出。
- `batch.ps1 -Asset shanghai` 完成最后一次正式导出：**371,409,520 字节**，SHA-256 **`b2099bc0cc64788688be869d991ce6533eb59019437fac573ee8cceb5725b9fb`**，比 Y 单栋版增加 40,724,228 字节；清单 **11,973 个运行对象、4 组作者灯、9 张原纹理**。
- 最新完整城市合同（历史引用：`../.tmp/png/space-alibaba-full-20260912/city-contract-final.json`；当前路径不存在）为 **`ok=true`、`errors=[]`**：637 网格、217 着色材质、95 组建筑属性、一个时钟、1,200 交通实例、12 艘船和既有建筑检查通过。真实 `/zh/space` 刷新后加载上述正式哈希；最终网页记录（历史引用：`../.tmp/png/space-alibaba-full-20260912/final-web-runtime.json`；当前路径不存在）确认 Z 中庭 21:00、相机 5 m、所选 Z 作者灯及 `1200/1200/1200/1200/500/500` 强度，未使用临时替换候选。
- 新增全园区、X 与 Z 外观、Z 中庭入口，并明确 Y 两个入口的名称；Blender 与网页共六个园区机位。网页园区日景（历史引用：`../.tmp/png/space-alibaba-full-20260912/web-whole-day.png`；当前路径不存在）、X 日景（历史引用：`../.tmp/png/space-alibaba-full-20260912/web-x-day.png`；当前路径不存在）、Z 日景（历史引用：`../.tmp/png/space-alibaba-full-20260912/web-z-day.png`；当前路径不存在）、园区夜景（历史引用：`../.tmp/png/space-alibaba-full-20260912/web-whole-night.png`；当前路径不存在）已查看；前三张与远景夜图来自最终仅改 Z 中庭灯光和标识前的导出，不用它们代替最新中庭复验。
- 最新正式资产的 390 × 844 窄屏全景（历史引用：`../.tmp/png/space-alibaba-full-20260912/web-whole-mobile.png`；当前路径不存在）与展开来源（历史引用：`../.tmp/png/space-alibaba-full-20260912/web-sources-mobile.png`；当前路径不存在）已查看，文档宽 375 px，无横向溢出；新增四条 X/Z 参考链接在展开 DOM 可见。最终页面控制台 **0 errors / 0 warnings**。无头窄屏证据不代表真实手机性能达标。
- client **typecheck 通过**，Space 上海专项 **47 项通过**；没有跑测试全集或 Next build。Python 语法、JSON 与差异检查在提交前完成。

### 仍需完成

三个地块和公共空间已有模型，但 **尚未达到测绘 1:1 或电影级**。待补 X 精确高度和折线、Z 竣工实拍、完整下沉庭院与地下楼梯、真实室内、招牌字形、灯具实测配光、现场材质、道路和植物细节；整片园区夜景远景仍偏暗，玻璃层次、树木和近景阴影仍需打磨。约 371 MB 整城资产的分区、压缩和真实手机性能验证也未完成。

本轮本地保存源工程和导出，普通 Git 只提交脚本、引用资料、入口、清单和文档，不 push；LFS 配置及重资产上传继续暂缓。之前的和平饭店入口和环球顶部候选仍未合入，旧源指纹已失效，必须基于当前工程重做增量候选，不得覆盖回旧整城。下文为历史快照。

## 2026-09-12 阿里巴巴徐汇滨江 Y 区主楼已进入本地网页

本轮对照 Fangfang Tian 的 2024 年竣工照片、阿里官方设计师访谈、案例论文和 OSM 平面，重建 Foster + Partners 的 Y 区主楼。参考链接、发表与查阅日期、估算范围见[园区档案](../../../../design/space/references/alibaba-xuhui.md)。X/Z 区未在本轮完成，不把单栋进度记成整个园区 1:1。

### 模型与三轮审图

- 新增 11 层、约 108 × 84 m 主体，496 个外露幕墙开间、87 格退台；包含深框与倒角、水平遮阳、凹入窗面、阶梯挑空、连廊、屋顶槽与设备、透明露台栏杆、种植、铺地、长椅、Alibaba 字样及 D3/D4 标识。层高参考论文，平面分格、轮廓细部与招牌字形仍为估算。
- candidate01 屋顶偏棕、栏杆不透明；candidate02 改灰色屋面与透明栏杆，并调整树木比例，但夜窗出现规律斜向明暗；candidate03 改按楼层与翼楼分组的窗光，降低下部窗亮度，补檐底灯带，调整中庭机位。三轮日夜图均实际查看；没有把审图轮数或射线通过视为电影级达标。
- 模型按材质合并为 **19 个网格、528,896 顶点、163,482 面**。仅从原批量网格 `root/62` 移除这栋 12 m 简模的 **32 个三角形**，原副本隐藏归档且不导出；其他街区、原对象身份、九张纹理和三组外滩作者灯保留。四条挑空射线及两条实体射线共 **6 项通过**。
- 复用 `shanghai-illumination-uniform-v1` 昼夜着色，窗光、招牌和线性灯随已有时间变化，没有新增天气时钟。Blender 审图用临时灯光与自发光只作用于预览，未保存到规范工程。

### 保存、导出和真实网页

- 备份旧工程后，`--apply` 核对源指纹未变化并保存 `alibaba-xuhui-y-20260912`。当前 `design/space/scenes/shanghai.blend` 为 **129,631,084 字节**；保存报告（历史引用：`../.tmp/png/space-alibaba-20260912/applied/report.json`；当前路径不存在）记录 `applied=true`。备份在 `.tmp/png/space-alibaba-20260912/applied/shanghai-before-alibaba.blend`。已有修订时脚本拒绝重建，后续编辑现有工程再正常导出。
- `batch.ps1 -Asset shanghai` 正常导出完成：**330,685,292 字节**，SHA-256 **`4c78b8fafa0f70ec37afe59de6f618e565382e21906514afd0b874f2b717d537`**，比前版增加 20,029,824 字节。清单为 **11,897 个运行对象、3 组作者灯、9 张原纹理**。
- 完整城市合同（历史引用：`../.tmp/png/space-alibaba-20260912/city-contract.json`；当前路径不存在）为 `ok=true`、`errors=[]`：570 网格、210 着色材质、95 组建筑属性、一个时钟、1,200 交通实例和 12 艘船及既有细部检查通过。真实页面刷新后从正式哈希加载模型，未注入隔离候选；最终网页记录（历史引用：`../.tmp/png/space-alibaba-20260912/final-web-runtime.json`；当前路径不存在）确认园区 19 个网格和 3 条参考链接。
- 新增网页“阿里巴巴园区”“阿里中庭”和 Blender `Alibaba campus` / `Alibaba courtyard` 相机。实际发现原环绕俯仰限制把 4 m 中庭相机抬至约 15 m，正对连廊墙面；已允许目标高于相机的城市近景向上看，刷新后桌面相机为 **4 m**、窄屏距离适配后为 **2.2 m**，能够看见桥底与中庭。该入口使用室内视角范围及建筑近景阴影。
- 已查看正式网页日景（历史引用：`../.tmp/png/space-alibaba-20260912/web-day.png`；当前路径不存在）、夜景（历史引用：`../.tmp/png/space-alibaba-20260912/web-night.png`；当前路径不存在）、修正后的中庭夜景（历史引用：`../.tmp/png/space-alibaba-20260912/web-courtyard-final-night.png`；当前路径不存在），以及 390 px 园区（历史引用：`../.tmp/png/space-alibaba-20260912/web-campus-mobile.png`；当前路径不存在）、中庭（历史引用：`../.tmp/png/space-alibaba-20260912/web-courtyard-mobile.png`；当前路径不存在）、来源展开（历史引用：`../.tmp/png/space-alibaba-20260912/web-sources-mobile.png`；当前路径不存在）。窄屏文档宽 375 px，无横向溢出；这是无头浏览器证据，不是真实手机性能验收。最终页面控制台无 error / warning。
- Space 上海专项 **47 项测试通过**；最后修正中庭俯仰限制后 client **typecheck 再次通过**，镜头改动由刷新后的实际网页复验。未跑测试全集或 Next build。

### 剩余差距与交付边界

真实室内和幕墙透射、下沉庭院完整楼梯、精确字形、灯具配光与场地材质、树木和周边街道仍需细化；目前树木简化，夜景亮度与实拍未做光度校准。论文总高约 56 m，模型设备最高约 54.81 m，均不等于竣工测绘。**尚未达到测绘 1:1 或电影级，X/Z 区仍待独立建模。**

本轮仅本地保存源工程和导出，普通 Git 提交脚本、参考资料、网页入口、来源、清单与跟踪；不 push，不配置 LFS 或上传重资产。当前整城约 331 MB，分区加载、压缩和真实手机性能仍待完成。此前和平饭店与环球金融中心候选仍未合入；其旧指纹 `[122841156,1789080267364826700]` 已失效，后续必须基于园区保存后的工程重做增量候选，不能覆盖回旧整城文件。下文为历史快照。

## 2026-09-12 恢复迭代：和平饭店入口与环球顶部

用户已恢复建模，并要求先同步远端。已合并远端 `f95b04c164` 的 24 个提交，合并提交为 `abc73044f6`；合并前后两份 Blender 脚本的 WIP 补丁逐字相同。按更新后的依赖清单完成离线安装和 shared 构建，本轮未跑测试全集，未 push，LFS 配置和重资产上传继续暂缓。

### 本轮变化与实拍依据

- 和平饭店：继续对照 [2025-05-03 夜间实拍](https://commons.wikimedia.org/wiki/File:Peace_Hotel_20250503.jpg)，新增中央拱门暖色上扇、深色弧形与放射窗棂，给简化盾饰和叶饰补倒角。candidate04 在网页夜景中形成固定的半边亮、半边暗，缺乏足够实物依据，已否决；candidate05 改为对称上扇。照片是斜拍，不能把反光或视角造成的明暗差直接固定在几何上。颜色、灯光强度、窗棂数量、半径及饰纹仍为估算，尚未重建真实室内或精确纹章。
- 环球金融中心：对照 [IMA 建成照片](https://www.imae.co.jp/en/works/shanghai-world-financial-center)及其[屋架近景](https://imae.co.jp/wp-content/uploads/2008/01/w_swfc-4.jpg)，candidate11 将 97F I 形框架、圆长梁、立柱及玻璃分格杆独立为浅色涂层材质，和蓝灰幕墙、透射玻璃分开。保留原顶部几何、退台、100F 桥底和既有运行绑定；没有用额外自发光伪造现场照明。材质参数为目测估算，照片拍摄时间未知，不把图片目录年份当作拍摄时间。

### 实际导出与网页复核

- 和平 candidate05：**33 nodes、31 meshes、13,026,572 字节**；导出报告（历史引用：`../.tmp/png/space-peace-central-arch-20260911/candidate05/candidate-report.json`；当前路径不存在）。临时替换真实 `/zh/space` 中的原 26 个网格，保留其现场材质和灯光属性，新增 5 个细部网格；暖色上扇接入已有昼夜 uniform。实际材质朝向的原 16 项、残块及邻接保护 14 项、上扇 6 项，共 **36 项检查通过**。
- 最终脚本另导出 candidate06，只纠正材质备注中遗留的“右上半边”描述；逐项比较报告（历史引用：`../.tmp/png/space-review-20260911/peace06-metadata-only.json`；当前路径不存在）证明 GLB 二进制块完全一致，JSON 仅该备注一处变化，因此沿用 candidate05 的几何与画面证据，没有重复拍图。candidate06 为 **13,026,576 字节**，SHA-256 `53dfbcda03cb4bce157a6582ff627175d6d1e5cb2b1afb30d7568738a87ab489`；最终导出报告（历史引用：`../.tmp/png/space-peace-central-arch-20260911/candidate06/candidate-report.json`；当前路径不存在）中的脚本哈希与提交前源码一致，源工程未变、未保存正式资产。两份脚本 Python AST 和 LF 检查通过。
- 已逐张查看和平 candidate05 的正面日景（历史引用：`../.tmp/png/space-review-20260911/peace05-day.png`；当前路径不存在）、正面夜景（历史引用：`../.tmp/png/space-review-20260911/peace05-night.png`；当前路径不存在）、斜侧夜景（历史引用：`../.tmp/png/space-review-20260911/peace05-oblique-night.png`；当前路径不存在）。上部暖色不再固定偏向半边，深色窗棂可见；门下部仍暗，玻璃缺真实透射与室内层次，饰纹仍简化，邻近灯光还需配平，整体视觉未通过。
- 环球 candidate11：**10 nodes、9 meshes、3,790,972 字节**，SHA-256 `2683bf1f70ecd561395ab4b7f38fdbaf03fdf077bab276f313ed50b73da14eb2`；导出报告（历史引用：`../.tmp/png/space-swfc-top-20260911/candidate11/candidate-report.json`；当前路径不存在）。原 6 网格及顶部玻璃、桥底两个既有新增网格保留，新涂层独立为第 9 个网格。导出变换检查通过；约 0.0974 mm 是浮点往返误差界，不能作为实物精度。
- 真实网页临时注入环球 candidate11 后，**60 项射线检查通过**，见报告（历史引用：`../.tmp/png/space-review-20260911/swfc11-runtime-probes.json`；当前路径不存在）。已查看室内日景（历史引用：`../.tmp/png/space-review-20260911/swfc11-day.png`；当前路径不存在）、外部日景（历史引用：`../.tmp/png/space-review-20260911/swfc11-exterior-day.png`；当前路径不存在）、室内夜景（历史引用：`../.tmp/png/space-review-20260911/swfc11-night.png`；当前路径不存在）：浅色屋架能与蓝色幕墙区分，但玻璃仍偏乳白、细边有锯齿，97F 夜间仍暗，100F 楼面仍为旧不透明材质，整体视觉未通过。
- 合并网页报告（历史引用：`../.tmp/png/space-review-20260911/web-runtime-report.json`；当前路径不存在）记录两候选、探针和 21:00 状态。当前控制台 **0 errors**，无不可运行 shader；6 条重复导入 Three.js 的 warning 来自临时审查 helper。本轮没有重跑完整城市合同，不能将上一轮 candidate10 的整城通过结论直接用于新候选。

**交付边界：**本轮仍为候选导出和网页临时注入；正式 `shanghai.blend` 及上海 GLB 尚未更新，普通页面刷新不会加载这些候选。源工程指纹保持 `[122841156,1789080267364826700]`，正式 GLB 仍为 310,655,468 字节。脚本与本跟踪入本地 Git；候选、渲染、原工程及重资产不混入普通 Git。

下一轮继续补入口真实玻璃与室内层次、实物饰纹、环球 97F 夜景及 100F 楼面，再做同机位实拍与多角度检查。候选通过后备份正式工程、增量保存、正式导出并验完整城市合同。当前 **1:1 和电影级仍未达标**，下文暂停交接及 candidate03/candidate10 数据均为历史状态。

## 2026-09-10 暂停交接

用户要求先停止建模迭代，本次只整理进度、验证并提交现有改动；等待用户再次明确恢复后才继续建模。三名子 Agent 已收尾停止。最新和平饭店 candidate03 与环球 candidate10 已完成隔离导出和网页检查，尚未写入正式 `.blend` 或正式上海 GLB；候选、截图与报告留在下文对应的 `.tmp/png/` 目录，临时产物不入 Git。恢复时先处理和平饭店中央入口暖色上扇与饰纹、环球 97F 屋架偏蓝灰及夜间过暗，再进行同机位实拍对照。1:1 和电影级尚未验收，LFS 配置与重资产上传继续暂缓。

## 2026-09-10 当前总览与持续迭代清单

用户要求持续迭代，以逐栋 1:1 和精美的网页画面为目标。以下为当前执行入口；后文按日期保留历史记录，其中“当前”“本批”的数量仅指当时快照。25 份 Blender 工程及导出流程已建立，上海 GLB 为 310,655,468 字节；迁移完成不代表建筑复刻完成。外滩 24 栋均有独立模型及材质处理，深度增量集中在亚细亚、上海总会、汇丰、江海关、和平饭店，尚无整栋通过测绘 1:1 验收。

### 完整待办与顺序

| 顺序 | 工作 | 具体剩余项与完成证据 |
| --- | --- | --- |
| 1 | 网页日夜基线与江海关收口 | 已修正檐口接缝与玻璃穿插；三栋共 18 盏可编辑 Blender 灯具已导入网页，六张日夜近景已复查；邻栋灯组改为零强度换位、同步渐变，网页暂停天气也能走完交接。和平饭店铜顶经四轮校正形成下沿局部绿光、上部暗区及暖色冠光，正式日夜及缩放交接已检查。继续修底层偏暗、暖色檐线、冠部比例及近远配光不一致，再扩展正面、斜侧、整栋及沿江对照，不以临时 Blender 灯光替代网页结果 |
| 2 | 参考与尺寸档案 | 逐栋补正面、左右侧、背面、屋顶及夜间实拍，优先建筑师、业主、承建方和可核实的竣工资料；记录来源、拍摄时间或未知、适用立面、已知尺寸与估算项；统一复刻时期，避免混用不同年代的招牌、改造和配光 |
| 3 | 外滩重点五栋 | 江海关完成屋顶连接、钟面刻度、剩余格栅及侧后立面；和平饭店中央入口 candidate03 清除两侧残石，网页 30 项通过，候选日夜与斜侧已看，但中央门仍黑、缺暖色上扇，盾饰简化，未写正式资产；继续校准铜顶、窗距、浮雕、侧翼和招牌；汇丰继续完整窗轴、穹顶、雕像、柱头细雕及银行招牌；上海总会补准确花饰、屋面和侧窗；亚细亚补转角、柱式及侧后立面；五栋均需材料与真实夜景对照 |
| 4 | 外滩其余十九栋 | 按[已有逐栋表](../../../../design/space/references/shanghai-landmarks.md#外滩逐栋对照登记)逐栋完成体量、楼层、窗轴、入口、屋面、线脚、雕饰、砖石颜色、招牌与灯具；包括有利、日清、通商银行、大北电报、招商局、交通银行、公共服务中心、华俄道胜银行、台湾银行、字林西报、麦加利银行、汇中饭店、中国银行、横滨正金银行、扬子水火保险、怡和洋行、格林邮船、东方汇理银行、英国领事馆；不以共用窗格或程序石材视为整栋完成 |
| 5 | 三件套与陆家嘴全部建筑 | 金茂校准平面宽度、真实层高、逐段退台与塔冠；环球 candidate04 修复分段 UV，candidate06 消除旧中央外幕墙遮挡，candidate07 已旋转至文献确认的东北—西南对角；最新 candidate10 修正导出变换校验并改善 97F 玻璃通透性，网页 60 项及整城合同通过，内外日景、桥底仰视与室内夜景已看，精确方位仍估算。屋架与桥底仍偏蓝灰，97F 夜间偏暗，100F 楼面旧不透明玻璃、简模裙楼与地面衔接、机械层及准确尺寸待修验，整体视觉和 1:1 未通过，正式资产未更新；上海中心校准扭转、双层幕墙、内冠与分区。随后按[城市复刻清单](../shanghai-replica-tracker.md)深化东方明珠、汤臣一品及其他楼栋；补完整建筑清册、裙房和缺失建筑，不能只做地标后宣称陆家嘴全部完成 |
| 6 | 桥梁与完整双岸 | 复核南浦主桥和螺旋引桥、卢浦、外白渡及目标范围内其他跨河桥梁，补桥塔、索、桁架、桥墩、桥下结构、栏杆、灯具和铭牌；按[双岸范围](../shanghai-huangpu-space-tracker.md)补北外滩至前滩、徐汇滨江及徐家汇方向街区、岸墙、台阶、码头、道路、植被和地面衔接；精确目的地仍沿用原跟踪中的待确认项，不自行把相似地名标为已确认 |
| 7 | 材质、招牌与夜景 | 逐栋校准石材、砖、铜、不锈钢和玻璃，补有实际尺度的颜色、粗糙度和法线；招牌核对文字、字形、尺寸、位置、底板、支架与亮灯状态。网页按实拍校正窗光分区、外墙投光、冠部、阴影、曝光和江面倒影；模型已有灯具外壳不代表灯位与配光已完成 |
| 8 | 时间、天气、水面与交互复验 | 保留 00:00–23:59 任意分钟、天气、彩虹和水色选择；复核午夜与昼夜交界、晴雨和极端天气组合，处理全城屋顶遮雨、岸边接触、船尾流、桥下水面以及海岛近岸泡沫、风暴白沫与飞溅。每次更新维持魔方真实转层、摆放与存档，无人机 WASD 平移、R/F 升降、方向键原地镜头转动、自定义速度、滚轮与滑块缩放 |
| 9 | 住宅、公司与海岛 | 上海优先后继续八种风格的建筑内外：客厅、书房、卧室、卫生间及已有庭院、车库、影音室、健身房；逐空间深化家具、五金、织物、镜面和灯光，公司逐张对照用户实拍，尺寸缺失保留估算；检查全部 25 份场景及组合，不遗漏非上海场景 |
| 10 | 网页性能与资产交付 | 将约 311 MB 上海资源按区域拆分并设置远近细节层级，复用实例、压缩模型与纹理；本批修正首次绘制前的着色器编译顺序与重复程序变体，但大模型加载、解析仍需优化。在画面无明显劣化后测加载、内存、帧时间、连续切区释放、低空近景和真实手机。LFS 配置及重资产上传仍暂缓；恢复时完成规则、容量、指针与干净检出验证，另验网页资源发布路径；默认本地提交，不 push |

### 每栋验收与每轮闭环

- 状态分别记录“资料待补、几何待修、材质待修、招牌待修、日景待验、夜景待验、网页待验”，不以一个整体百分比掩盖未知项；沿用已有逐栋档案，不再维护另一份建筑名单。
- 有来源的高度、宽度、层数、窗轴与屋顶关系逐项对照，记录来源值、模型值、误差和资料精度。照片推算、不可见立面及未知年代必须标记，未消除的估算不能勾选为测绘 1:1；后续争取图纸、测量或可用实景重建数据。
- 每轮先写明确缺陷，再保存同机位基线，增量编辑当前 `.blend`，渲染正面、斜侧、近景与日夜候选；发现问题继续修，不因达到三轮次数就自动结束。
- 保存前保留前版和用户修改，导出后核对清单、尺寸与运行绑定；以真实网页截图复验接缝、穿插、闪烁、缺面、文字可读性、色彩与灯光，再更新档案及本地提交，保留其他 AI WIP。
- 结构测试通过只证明导出与交互合同，没有证明实景准确度；Blender 临时检查灯光不能代替网页最终画面。逐栋资料和多视角视觉均通过后，才纳入整条岸线及整片城市的最终验收。
- 当前尚缺完整可靠尺寸、部分立面与现场照明依据，因此继续以 1:1 为目标，不承诺仅凭现有照片就能证明每个细节完全一致；资料不足先自主补查并推进不受影响部分，具体无法获得的内容留在对应建筑档案。

## 2026-09-10 和平饭店中央入口候选，视觉未通过

本轮仅增量处理临江中央拱门，沿用[Commons 实照](https://commons.wikimedia.org/wiki/File:Peace_Hotel_20250503.jpg)核对三座高拱、内退入口及浅浮雕关系。候选尺寸、盾饰和尖叶轮廓仍为估算，尚未达到实景精细复原。

- candidate02 已后台导出隔离 GLB：**32 nodes、30 meshes、12,887,232 字节**，SHA-256 为 `944b28a644baf46295da6da3ecb9fcbddccd55be5c6d13262fd8b4e84f7693e9`。它补正 candidate01 遗漏的石材数量元数据 `spaceFacadeDetail.stoneMeshes: 3→4`；候选报告（历史引用：`../.tmp/png/space-peace-central-arch-20260910/candidate02/candidate-report.json`；当前路径不存在）记录 `saved=false`、`officialAssetsWritten=false`。
- 主 Agent 已在真实 `/zh/space` 临时注入实际 candidate02。**26 个原网格保留原材质对象，只替换几何；4 个新增网格复用对应现场材质与适用的灯光属性**，原有夜景 shader 和灯组绑定保留。只有三项约定的根元数据复制到候选现场，备份和恢复入口保留，未重建其他建筑或城市。
- 实际材质朝向的 **10 条门玻璃首命中与 6 条保留探针，共 16 项全部通过**；renderer 检查未发现 `diagnostics.runnable=false`。这证明受检几何与当前 shader 可运行，不能代替整体视觉或完整城市合同验收。
- 主 Agent 已逐张查看 candidate02 的入口日景、夜景与斜侧夜景，并看上述 Commons 实照。当时两侧有宽短凸石残留，夜间玻璃与内部全黑，盾饰尖叶简化；残石后续修正记在 candidate03，不将旧版射线通过视为视觉合格。
- candidate03 已实际导出 **32 nodes、30 meshes、12,889,748 字节**，SHA-256 为 `b893d694a8611cb1d0a112d6bb5161ff15e03d170c9a26e2d14d35f8fe080761`，Blender 正常退出且 stderr 为空。导出报告（历史引用：`../.tmp/png/space-peace-central-arch-20260910/candidate03/candidate-report.json`；当前路径不存在）记录源指纹 `[122841156,1789080267364826700]` 未变、未保存、未写正式资产。只对原 `root/147/4/1` 追加两小盒裁切；保留原归档、其余面、UV 和法线保护，石材数量仍为 4。
- candidate03 网页报告（历史引用：`../.tmp/png/space-peace-central-arch-20260910/candidate03-runtime.json`；当前路径不存在）确认 **30 项全部通过**：原 16 项，加 8 条残块清除与 6 条邻窗、窗台、拱顶保护；实际材质朝向未改。candidate02 负对照（历史引用：`../.tmp/png/space-peace-central-arch-20260910/candidate02-residual-negative.json`；当前路径不存在）的 8 条清除全部失败、6 条保护通过。26 个原网格继续复用现场材质，4 个新增网格保留适用的灯光属性。
- 主 Agent 已逐张查看 candidate03 入口日景（历史引用：`../.tmp/png/space-peace-central-arch-20260910/web-candidate03-entrance-day.png`；当前路径不存在）、入口夜景（历史引用：`../.tmp/png/space-peace-central-arch-20260910/web-candidate03-entrance-night.png`；当前路径不存在）、斜侧夜景（历史引用：`../.tmp/png/space-peace-central-arch-20260910/web-candidate03-oblique-night.png`；当前路径不存在），确认两块残石消失。**整体视觉仍未通过：**中央门夜间仍黑，缺实拍中的暖色上扇与入口层次；盾饰与尖叶仍简化，不能称为 1:1。

下一步校准局部门玻璃、暖色上扇与内部夜景层次并继续核对饰纹，再做同机位日夜和斜侧比较，尺寸继续标为估算。**正式 `.blend` 未保存本轮候选，正式上海 GLB 未变，仍为 310,655,468 字节**；不能把隔离导出或 30 项射线通过记为正式交付、1:1 或电影级完成。临时 helper、候选、报告与截图均在 `.tmp/png/space-peace-central-arch-20260910/`，重资产、LFS 配置及发布暂缓。

## 2026-09-10 环球金融中心顶部候选，尚未保存正式资产

已核读业主项目册、KPF 逐层平面与剖面、IMA 建成照片和 ArcelorMittal 俯照，先恢复对角收削、97F 与 100F 的连接关系，再检查细部。高度定义、摄影署名、年代、朝向推定与剩余估算见[SWFC 顶部档案](../../../../design/space/references/swfc-top.md)。参考研究已进入 Blender 候选实施，不能再概括为“本轮未运行 Blender”。

- candidate01 在匿名 GPU instance ID 保留守卫处失败；修正标识处理后，candidate02 的 Blender 执行和隔离 GLB 导出成功。候选塔体为 **950,442 顶点、238,454 面**，GLB 为 **7 nodes、6 meshes、35,998,448 字节**；全部原对象与运行 ID、九张内嵌图及三组灯通过保留检查。隔离文件仅含候选塔，不代表整个城市的对象或资产数量。
- 真实网页以原模型作负对照：旧 **4 项洞口检查通过**，新增 **30 个楼面、15 个桥底检查点均缺失**。临时替换 candidate02 后，按实际材质朝向的 **49 项检查全部通过**；该结果仅证明受检表面与洞口关系，不能代替实拍比例和视觉验收。
- candidate03 已实际运行 Blender 并成功导出：**98,314 顶点、25,422 面**，隔离 GLB 为 **7 nodes、6 meshes、3,467,436 字节**。真实网页使用原材质的 **49 项检查再次全部通过**；主 Agent 已逐张查看沿轴斜侧日景、立面近景、整栋日景及沿轴斜侧夜景。对应报告与四张 `candidate03-*.png` 在候选目录。
- candidate02 多视角日夜已完成独立实拍对照；candidate03 幕墙细竖线当时仍见锯齿。同一相机的 `candidate03-glass-only-day.png` 有锯齿，`candidate03-frame-only-day.png` 的实体竖杆连续，主 Agent 均已实际查看；审图 Agent 在 482 m 同一共享顶点复算 UV 差 **0.614179 m，约 0.424 个窗格**，定位为玻璃每 2 m 分段周长映射断裂。
- candidate04 已实际执行 Blender 并导出成功：**98,314 顶点、25,422 面、7 nodes、6 meshes、3,467,436 字节**，GLB SHA-256 为 `dafdb479038f0603470936c609be97027e02f171f88ad2db7199957e34946ccf`。真实 `/zh/space` 注入候选后，实际材质朝向的 **49 项检查全部通过**；主 Agent 逐张查看立面近景、沿轴斜侧日景及 03/04 仅玻璃同机位对照，确认每 2 m 折线已变为连续直线。**该 UV 断裂缺陷已修复，玻璃整体质感和夜景尚未验收。**
- candidate05 的 97F 固定屋架、圆长梁、玻璃分格和冠部设备槽已实际导出，Blender 正常退出；**103,042 顶点、26,612 面、3,633,596 字节**，GLB SHA-256 为 `3f58044e9195c6e430877d7dc6f4a2766c3a15cb065a8691f5e6ca4656716c19`。`candidate05/candidate-report.json` 与 `candidate05-runtime.json` 确认真实网页 **49 项检查通过**；主 Agent 逐张看 97F 内部、外部和冠槽三张日景，当时旧外幕墙遮挡新棚侧退台，独立审查核出小支撑缝，视觉未通过。
- candidate06 已实际 Blender 导出并正常退出，**103,222 顶点、26,678 面、3,639,856 字节**，GLB SHA-256 为 `d92b26a834aebe7508755f0009b75c0ceaec7e1898c93db2f1c7092481ccf99a`，脚本 SHA-256 为 `1d5e3c3ac70847452a87b94f6613f9585099a25cc704f171f7aac1393e62a0ee`。Blender **46 项交接检查通过**，圆梁与框架重叠约 **0.00704956 m**，仅为候选几何检查值。`candidate06/candidate-report.json` 和 `candidate06-runtime.json` 记录真实网页 **60 项全部通过**，包括 candidate05 失败的 6 条外侧首命中。主 Agent 已看 `candidate06-97-interior-day.png` 与 `candidate06-97-exterior-day.png`，确认旧中央外幕墙遮挡消除，新屋棚和退台可见；整体视觉仍未通过，玻璃和桥底待修，不补无证据的开合机构。
- candidate07-direction 已实际 Blender 导出并正常退出，stderr 为空；**103,222 顶点、26,678 面、3,639,872 字节**，GLB SHA-256 为 `9bf0126e764368d91bd11ec38000126696be8360bc6829d451f7d2e0e5f4fb16`。mesh-local 已由 `−4.97°` 转到 **85.04°**；完整城市临时注入后 **60 项全部通过**，主 Agent 逐张看 `candidate07-city-day.png`、`candidate07-top-oblique-day.png`、`candidate07-base-day.png`，三件套相对位置保持、开口可见。近地面被既有简模裙楼部分遮挡，裙楼与地面衔接尚未通过准确度核查；不透明玻璃、单面屋棚、100F 桥底及精确尺寸继续待处理，整体视觉未通过。证据为 `candidate07-direction/candidate-report.json` 与 `candidate07-runtime.json`。
- 独立准确度 Agent 已实际查看 [Quan 等 2013 年原论文](https://doi.org/10.1155/2013/902643)第 2、3 页图 2、图 5，以现场仪器位置及北箭头核定东北—西南对角；candidate07 已执行旋转和网页三视点查看，世界约 **38.191°** 的精确方位仍为业主图估算。候选报告的 `siteOrientationConfirmed:false` 是冻结旧元数据，应区分文献确认对角与尚未实测 bearing。机械层、玻璃质感和夜景继续待验，未达到 1:1 或电影级验收。
- `verify.ts` 已通过旧场景、非法 metadata、旋转场景的实际源码与 Three Raycaster 回归，报告为 `verify-direction-regression.json`；主 Agent 已确认相应 typecheck 通过。`candidate07-contract.json` 记录当前验证器分别复验未注入候选的正式原场景和临时注入实际 candidate07 GLB 的完整城市，**均为 `ok=true`、`errors=[]`**。候选替换 6 个 Mesh，加载器复制真实 JSON 的 `bridgeAngleLocalDegrees=85.04`，执行新方向探针而非旧 0° fallback，其他既有合同全部通过；`formalAssetChanged=false`，本次未写正式候选资产，视觉待办不变。
- candidate09 在生成临时 GLB 后未通过新增细部变换守卫，见导出后错误日志（历史引用：`../.tmp/png/space-swfc-top-20260910/candidate09-blender.err.log`；当前路径不存在）；该版失败保留。**后续 candidate10 已修正导出变换校验并通过实际导出**。其 `geometryRoundTrip` 核对源对象单位基变换、八个直接子网格、精确导出变换和局部顶点；约 **0.0974 mm** 是浮点导出数值往返误差界，不是实物尺寸精度。
- candidate10 实际导出 **107,446 顶点、28,074 面、9 nodes、8 meshes、3,788,588 字节**，SHA-256 为 `c7a3d2911b88f115e34fe73b2227f037205d484267a0bcf359e437ad698bb70d`。Blender 正常退出，stderr 仅有 `Material.use_nodes` 弃用提醒；导出报告（历史引用：`../.tmp/png/space-swfc-top-20260910/candidate10/candidate-report.json`；当前路径不存在）与网页报告（历史引用：`../.tmp/png/space-swfc-top-20260910/candidate10-runtime.json`；当前路径不存在）确认实际材质的 **60 项射线与完整城市合同全部通过**，`ok=true`、`errors=[]`。临时替换原六网格并增加顶部玻璃、桥底浅色板两个网格，未叠加旧塔。
- candidate10 的 97F 顶棚及侧窗使用独立透射玻璃，桥底浅色板使用非金属、无自发光材质；参数和板材真实构成仍为估算或未知。主 Agent 与独立审图查看97F 内部日景（历史引用：`../.tmp/png/space-swfc-top-20260910/candidate10-97-interior-day.png`；当前路径不存在）、外部日景（历史引用：`../.tmp/png/space-swfc-top-20260910/candidate10-97-exterior-day.png`；当前路径不存在），确认能看到后方框架、室内与天空。主 Agent 已实际查看桥底仰视日景（历史引用：`../.tmp/png/space-swfc-top-20260910/candidate10-bridge-underside-day.png`；当前路径不存在）：两组板带、中央深色缝及网格可见，阴影下仍明显蓝灰，不能判实拍匹配；97F 内部夜景（历史引用：`../.tmp/png/space-swfc-top-20260910/candidate10-97-interior-night.png`；当前路径不存在）可见玻璃后的夜空及外围框架，但整个室内偏暗，照明层次未达标。**整体视觉仍未通过**：屋架与桥底色感待局部校准，100F 楼面玻璃仍为旧不透明材质，机械层及精确尺度继续待验，未达到 1:1。
- candidate02 至 candidate07 及最新 candidate10 报告均为 `saved=false`、`officialAssetsWritten=false`。**正式 `.blend` 未保存本轮候选，源指纹仍为 `[122841156,1789080267364826700]`；正式上海 GLB 未变，仍为 310,655,468 字节**。还需候选审图通过、保存与正常导出，再复验正式网页，不能把隔离导出成功记成正式交付。
- 唯一来源 JSON 更新既有 KPF、SWFC 业主两项并新增五项来源，包含 Quan 论文，本轮累计七项中英文、`space: true` 条目，七条链接已在真实网页 DOM 确认。此前六项来源的 **390 × 844** 展开截图 `sources-candidate-390.png` 已查看，`innerWidth=390`、`scrollWidth=375`，未见横向溢出；新增第七项后窄屏尚未复验。

本轮三名子 Agent 分别承担模型修改、实拍审核和来源文档，主 Agent 执行导出与浏览器验收，共四名 Agent 协作；**主 Agent 独占 Blender 写入与导出**，避免并发覆盖。候选报告、失败日志及多视角截图保存在 `.tmp/png/space-swfc-top-20260910/`。本轮仅本地提交脚本、文档与来源，重资产、LFS 配置及发布暂缓。

## 2026-09-10 江海关基座与入口夜景配光

对照 DvTor8303 于 2026-04-17 拍摄的夜景，针对基座乳白亮板、双圆形亮斑及入口偏暗进行了三轮网页候选。第三版降低上部投光贡献、提高入口与夹层石墙的可见度，已保存源工程并正常导出。实拍日期、许可及三轮取舍见[江海关参考档案](../../../../design/space/references/customs-junctions.md#2026-09-10-网页夜景照明保存与复验)。

- `refine_customs_night_lighting.py` 只修改江海关六盏既有代理灯与 `washTop=43`，四盏下部灯、两盏上部灯均为视觉近似，并非现场实测配光。两栋增量照明脚本复用 `facade_rig.py` 的候选比对、源漂移、备份与保留检查；和平饭店原参数保持。禁止用旧脚本重复覆盖当前工程。
- 候选核对后先备份再保存，备份 SHA-256 为 `8766aca5ec212c601314ceb6c711fc7a88404cd5b3df90380ccd429b63b7bc0c`。源工程 **122,841,156 字节**，修订 `customs-night-lighting-20260910`；11,877 个运行对象 ID、其他对象变换、九张内嵌图及另外两组灯光保持。保存前指纹为文件大小和纳秒修改时间，不冒充内容哈希。
- 正常 `batch.ps1 -Asset shanghai` 导出成功，GLB **310,655,468 字节**，SHA-256 **`23450c0df703234068ee83f3473eb3054b8ab23618b38e7a576f65fa49ef5b4f`**，比前版增加 **136 字节**。BIN 与九张图 URI 不变；JSON 74 处变化仅涉及江海关灯光与修订标记，非预期变化为空。schema 2、三组作者灯及对象数量保持。
- 正式 GLB 完整浏览器合同检查 `ok=true`、`errors=[]`，551 网格、204 着色材质、95 组建筑属性、时钟、1,200 交通实例和 12 艘船及既有细部检查通过。真实 `/zh/space` 确认加载最终哈希、没有候选注入，着色器编译错误为零。
- 已逐张查看正式 21:00 正面（历史引用：`../.tmp/png/space-customs-night-20260910/final-preset-night.png`；当前路径不存在）、斜侧（历史引用：`../.tmp/png/space-customs-night-20260910/final-oblique-night.png`；当前路径不存在）、远景（历史引用：`../.tmp/png/space-customs-night-20260910/final-far-night.png`；当前路径不存在）和 12:00 日景（历史引用：`../.tmp/png/space-customs-night-20260910/final-preset-day.png`；当前路径不存在）。入口清楚、门洞仍暗，基座双圆斑收敛；日间六灯均为零，几何与材质保持。静态多视点不能替代连续缩放验收。
- 实拍来源及更正后的 Asisbiz 嵌套 EXIF 已同步中英文共享 JSON；真实网页展开来源，390 像素视口无横向溢出。截图 `sources-zh-390.png`；未把照片制成运行贴图。本轮未改 TypeScript，验证为 Python AST、JSON/LF、真实 Blender 保存与导出、完整模型合同及网页审图，不重复前批已通过的 46 项测试。

本批三个 Agent 分别负责照明脚本、实拍档案与独立审图、三件套结构资料；主 Agent 独占 `.blend` 写入及网页导出，避免并发覆盖。独立研究发现环球金融中心当前顶部包络与约 55 米内部观光廊不匹配，且 474 米楼面落入既有 444–477 米孔洞区间；下一批先核对当前网格，再修正桥体与开口关系，不直接重跑旧整栋生成器。研究证据位于 `.tmp/png/space-lujiazui-audit-20260910/`，桥底精确标高仍未知。

保存、导出比对、最终运行记录与审图均在 `.tmp/png/space-customs-night-20260910/`。后台最多 14 线程，不占用用户桌面；源工程、GLB 与临时产物保留本地，LFS 配置和上传暂缓，仅本地提交本轮脚本、清单与文档，不 push。

**仍未达标：**塔冠偏暗、暖色檐线不足，基座远景仍偏整片，斜侧照明薄弱；完整窗轴、钟面、招牌、侧后立面及现场灯具布局仍待核对。三件套和全城精细度、夜景均未达到 1:1 或电影级，本轮仅验收上述局部照明改善。

## 2026-09-10 和平饭店铜顶夜景配光

按 Fairmont 业主夜景与 Suicasmo 2025 年整楼夜景校正：铜顶应有下沿局部绿光、上部深绿与暖色小冠。网页此前跳过没有旧 `crown` 参数的作者铜顶，导致近景灯已经启用，屋顶仍保留整面远景补光；已修正建筑灯光 ID 登记条件。四轮候选先纠正绿光打到石墙，再收束坡面亮斑、抬升冠光，并降低上部远景补光。照片日期、许可、估算边界和候选取舍见[夜景参考档案](../../../../design/space/references/peace-crown.md#夜间铜顶配光2026-09-10)。

- 增量脚本 `refine_peace_night_lighting.py` 编辑和平饭店六盏既有原生灯和两份铜材质，不改几何或增加灯池。四盏绿色坡面灯、两盏暖冠灯均为视觉代理，未取得真实灯位与配光。材质 `spaceRoofWash` 使用局部 Y-up 高度和线性 RGB，旧材质未设置时保持原公式；近景仍使用已有渐变权重。
- 已先核对候选及源文件大小、纳秒修改时间，再备份保存。该指纹不是源文件内容哈希；保存前备份 SHA-256 为 `17e0b69efe324e7740ab85e01f9c3b880c3716fbc271f533c582a1913c677904`。源工程 **122,839,524 字节**，新增修订 `peace-night-roof-20260910`；保留旧颜色修订、全部运行对象 ID、其他对象变换与九张内嵌图。已有修订时拒绝重复执行。
- 正常 `batch.ps1 -Asset shanghai` 导出成功，GLB **310,655,332 字节**，SHA-256 **`5f6e9c0eccd806e3ed445c71e1f2ba563eb4c5b4028795a9491538a6136bca87`**，仅增 **228 字节**。BIN 与九张图 URI 完全一致；JSON 79 处变化仅涉及六灯、两份铜材质的补光参数和修订标记，非预期变化为空。schema 2、11,877 个对象、三组作者灯与九张纹理保持。
- 正式 GLB 浏览器全套合同检查 `ok=true`、`errors=[]`，551 网格、204 着色材质、95 组建筑属性、时钟、1,200 交通实例、12 艘船及已有细部首命中检查通过。client `typecheck` 与 `space_shanghai.test.ts` **46 项测试通过**；新增覆盖屋顶登记、实际标准 shader 注入、缺省行为、缓存复用和非法材质参数拒绝。独立只读代码与实拍审图未发现本轮阻断问题。
- 真实 `/zh/space` 确认加载最终哈希、没有候选注入，着色器编译错误为零。已逐张打开查看 21:00 近景（历史引用：`../.tmp/png/space-night-20260910/peace-final-close-night.png`；当前路径不存在）、21:00 整栋（历史引用：`../.tmp/png/space-night-20260910/peace-final-preset-night.png`；当前路径不存在）、12:00 整栋（历史引用：`../.tmp/png/space-night-20260910/peace-final-preset-day.png`；当前路径不存在）和21:00 远景（历史引用：`../.tmp/png/space-night-20260910/peace-final-far-night.png`；当前路径不存在）。日间六灯全零，夜间下沿局部绿光、暗色上部和暖冠已生效。
- 固定观察方向，镜头距离按 180、240、300、360、240、140 米移动，采集 **15 次实际灯光更新**：三次建筑灯组交接均在六灯强度归零时换位置，其余帧灯位固定，终点过渡均结束。无头浏览器约一秒一帧，未据此认定连续缩放流畅；近远配光差异仍保留为待办。
- 两条新实拍来源已加入中英文共享 JSON；实际中文网页展开来源并核对作者、日期及用途，在 390 像素视口确认无横向溢出，截图 `sources-zh-390-expanded.png`。未把照片制成运行贴图，本轮没有新增第三方代码。

备份、候选、最终审图及 `saved-report.json`、`export-comparison.json`、`final-runtime.json` 均在 `.tmp/png/space-night-20260910/`。Python AST、JSON 解析、LF 和差异检查通过；后台最多 14 线程，未占用桌面。源工程、GLB、贴图与临时图保留本地，LFS 配置及上传继续暂缓，本轮仅本地提交代码、脚本、清单与文档，不 push。

**仍未达标：**近景檐边略泛绿，实拍的暖色卷草及退台檐线更突出；小冠比例仍待标定，远景冠光缩成小亮点。其他楼栋底层和冠部、侧后立面、招牌、整条岸线及连续夜游继续待验。本轮只修正和平饭店屋顶的照明层次，未宣称整栋或全城 1:1、电影级完成。

## 2026-09-10 铜顶与三栋石材颜色编码修正

定位到程序生成器将线性 RGB 直接写入非浮点 sRGB 图像，网页加载 PNG 时再次解码，导致和平饭店铜顶及三栋石材额外偏暗。通过 Blender 5.2.1 的 2×2 实验确认：写入 `0.21404114` 得到 PNG 字节 55，正确编码为 `0.5` 后得到 128。增量脚本 `refine_bund_color_encoding.py` 只转换四张既有颜色图，同步修正原生成函数；法线等数据图不转换。原因、公式、贴图均值及技术来源见[铜顶参考档案](../../../../design/space/references/peace-crown.md#铜顶与三栋石材的颜色编码修正)。

- 先生成候选，在真实网页以固定机位对照和平饭店 12:00 / 21:00 的修改前与候选，再核对源文件指纹、备份并保存。正式源工程为 **122,840,418 字节**，修订 `bund-albedo-srgb-20260910`；重复应用会拒绝。修改前工程和 GLB 各有独立备份，未操作用户桌面窗口。
- 正常 `batch.ps1 -Asset shanghai` 导出成功。GLB 为 **310,655,104 字节**，SHA-256 **`94673644091fd5de399eec23b9624961ea76dfeb84a997e4d1e078eed8525d72`**；清单仍为 schema 2、11,877 个对象、9 张纹理、3 组原生灯。四张最终 PNG 与候选逐像素一致，其余五张图未变；GLB 的 BIN 哈希一致，JSON 仅四张图 URI 和场景修订标记变化，几何、材质参数、灯具及变换保持。
- 最终 GLB 的完整浏览器合同检查 `ok=true`、`errors=[]`：551 网格、204 着色材质、95 组建筑属性、1 个时钟、1,200 交通实例、12 艘船，以及三栋既有细部首命中检查通过。结构检查与像素核对分别记录在 `final-glb-verification.json` 和 `export-comparison.json`。
- 正式导出后重新加载真实 `/zh/space`，确认资源 URL 带最终哈希且没有候选注入；和平饭店、江海关、汇丰在 **12:00 和 21:00 共六张**最终截图均逐张打开复查。和平饭店日间铜顶恢复绿色，夜间可见浅绿色；汇丰和江海关的石材纹理及既有几何可见。证据为 `peace-final-day/night.png`、`customs-final-day/night.png`、`hsbc-final-day/night.png`，位于 `.tmp/png/space-parallel-20260910/color-encoding/`。
- 参考照片 01、03、05 的 EXIF 标记为 **2008-11-14**，时区未知且相机时钟未经独立校验；更正原“拍摄日期未知”，明确文件名 1929 是建筑年代。中英文共享来源 JSON 与档案同步，实际网页“本页来源与建模说明”已展开核对拍摄日期、用途和估算边界，记录 `final-web-runtime.json`。

独立只读审查未发现实质问题；Python AST、来源与清单 JSON 解析、LF 和差异检查通过。源工程、GLB、贴图与临时图仍保留本地，LFS 配置及上传暂缓，仅提交本轮脚本、清单和文档，不 push。

**仍未达标：**夜间和平饭店铜顶偏亮，江海关基座局部亮斑生硬，汇丰底层偏暗且整栋配光不连续；窗格比例、雕像、花饰、招牌及侧后立面仍有待校准项。程序纹理的实际反照率和灯具光度未经现场标定，旧照片不能证明当前色彩与照明，本轮没有将三栋或整条外滩标为 1:1 / 电影级完成。

## 2026-09-10 汇丰柱廊按实拍纠错

重新对照 ScareCriterion12 于 2021-06-20 拍摄的[汇丰大楼正立面](https://commons.wikimedia.org/wiki/File:上海外滩汇丰银行大楼2021.jpg)，确认六柱不是等距排列，而是内侧两组近距成对柱，五个间距依次为宽、窄、宽、窄、宽。此前把它改为等距的判断已在[参考档案](../../../../design/space/references/shanghai-landmarks.md#第九批汇丰六柱间距纠错)明确纠正。新局部柱轴为 `[-12.7, -6.0, -3.4, 3.4, 6.0, 12.7]` 米，保留原外柱跨度；照片未经正射校正，米制数值仍为估算。1920 年拟建正立面未当作竣工测量依据。

- 增量脚本 `refine_hsbc_columns.py` 只移动四根内柱及对应柱脚、柱头，共 41,696 个顶点；两根外柱及 30 组窗饰的 4,320 个顶点保持。保存前核对源文件指纹、顶点分组、面所属关系、UV、拓扑、材质槽、既有世界变换及 11,877 个运行对象 ID；14 处穹顶首命中检查通过。未重跑整栋生成器覆盖后续雕刻。
- 两轮候选纠错后审阅 Blender 日景，保存正式 `design/space/scenes/shanghai.blend`，再从保存文件复查夜景。源文件现为 **123,007,833 字节**；保存前备份 `shanghai-before-paired-columns.blend` 的 SHA-256 为 `010b9ab9d9caf12bb164c70d49d0ea7dce02e674ebe7705d403f3afc866c94e3`。报告 `columns-saved-report.json` 记录 `saved=true`、变更数量与保留检查。
- 正常 `batch.ps1 -Asset shanghai` 导出成功，GLB 为 **310,655,044 字节**，SHA-256 **`d35b14c725c228bca3b5533a42ac1fa1b1fb73e3b87a228a885ed3365331f6f9`**；清单仍为 schema 2、11,877 个对象、9 张纹理、3 组原生灯。实际网页确认 `source=blender`、新柱轴和修订标记已加载；18 盏作者灯仍由 6 盏实时阴影灯复用，不把它记成 18 盏同时启用。
- 最终 GLB 浏览器全套合同检查 `ok=true`：551 网格、204 着色材质、95 组建筑属性、1 个时钟、1,200 交通实例和 12 艘船保持。重点细部检查为 **83 处首命中**，新增六柱柱脚及柱头共 12 处，旧柱槽检查跟随新柱轴；穹顶 14 处、江海关及和平饭店既有表面检查也通过。证据 `columns-glb-verification.json`。
- 实际 `/zh/space` 的 **12:00 日景与 21:00 夜景**，近景和整栋共四图均已逐张打开查看：日间近景（历史引用：`../.tmp/png/space-parallel-20260910/hsbc/web-columns-close-after-day.png`；当前路径不存在）、夜间近景（历史引用：`../.tmp/png/space-parallel-20260910/hsbc/web-columns-close-after-night.png`；当前路径不存在）、日间整栋（历史引用：`../.tmp/png/space-parallel-20260910/hsbc/web-columns-wide-after-day.png`；当前路径不存在）、夜间整栋（历史引用：`../.tmp/png/space-parallel-20260910/hsbc/web-columns-wide-after-night.png`；当前路径不存在）。近景与修改前保持同一相机，成对柱距可见，未发现新增脱落构件。真实网页“本页来源与建模说明”已展开核对新照片的作者、日期、许可、用途及估算边界；中英文来源共用 JSON，运行记录 `columns-web-runtime.json`。

上述证据与候选均在 `.tmp/png/space-parallel-20260910/hsbc/`。本轮 client `typecheck`、Python AST、来源与清单 JSON 解析、差异检查通过；真实导出和浏览器检查没有用纯数值测试替代审图。源工程、GLB 和临时图继续留本地，LFS 配置与重资产上传暂缓，仅本地提交代码、清单和文档，不 push。

**仍未达标：**三组高窗的比例与完整窗轴需按实拍校准；石材日间偏灰，线脚偏白；夜间局部窗光过亮、底层偏暗、整栋配光不连续。雕像、柱头精确花饰、银行招牌字形与侧后立面继续待做。本轮只纠正已确认的柱列关系，不能据此宣称整栋 1:1 或电影级通过。

## 2026-09-10 单栋照明烘焙研究（独栋已审图，近景未验收）

针对近景聚光灯和远景程序补光配光不同，新增 `probe_facade_bake.py`：复制当前源工程的一栋建筑及原生灯具，保留材质 UV，新增灯光 UV，尝试输出 Cycles 漫反射 EXR、双 UV GLB 和独立候选工程。所有输出只进入临时目录，未改正式 `.blend`、GLB、运行材质或生产资源。

初轮 Python AST 语法检查通过，但 Blender 长时间停在读取城市工程，未执行到样本输出，当时烘焙、UV 接缝、强度换算及多视角视觉均未通过验收。同时测得系统 CPU 满载和约 1.7–2.6 GB 可用内存，其他浏览器与编译进程保持。浏览器 WebGL2 确认为 RTX 3080 Laptop GPU 硬件加速；整页重新加载期间取得的统计仍是加载阶段，不能用来判定城市帧率瓶颈。以下按先后保留失败与恢复记录，后续样本现已实际完成。

初次停滞后已释放本任务两个无头页面的城市场景，并在核对命令行后停止该 Blender 试验进程；原始日志保留。当时尚未取得可宣称改善的画面，后续转向微小校准及独栋实验。复现步骤、来源与明确限制见[烘焙研究记录](../../../../design/space/references/facade-baking.md)。

第二次复核使用不读取任何工程的空白 Blender，仅计划烘焙 64×64 单平面（2 线程、8 samples）。09:54 至 10:00 仍未进入 Python，累计 CPU 2.27 秒；已停止这个经命令行确认的任务进程，保留 `calibration-01-process.json` 和空日志。系统 CPU 100%，可用内存约 5.5 GB，不能将此前停滞归因为城市文件过大；主线程 Ready、短时普通优先级仍未完成启动，仅提供调度受限线索。该次没有新增烘焙或视觉通过项，因此当时继续以微小样本验证启动，没有反复启动大场景。

后续微小样本已恢复执行：`calibration-04` 实际 Cycles 烘焙像素均为有限值 1，材质 UV 哈希保持，GLB 仅有一个平面和两组不同坐标。真实无头 Three.js 加载 EXR 与 GLB 后，Lambert 线性输出在 `lightMapIntensity = π` 时为 `0.5`，强度为 1 时为 `0.1591549367`；UV1 红蓝测试也通过。修复了导出跨场景带入默认立方体的问题，两个导出分支限定当前场景。此项只完成漫反射单位与坐标链路，不代表建筑 PBR、金属反射或城市夜景达标。

已实际读取汇丰源工程的 18 个网格、81,863 个面。单栋试跑发现编辑模式后旧 UV 引用失效、默认 World 节点名称本地化两项兼容问题，已按重新获取 UV 层与节点类型修正。随后修复导入面角不连接导致的 UV 密度不足：仅在临时副本焊接展开，按 292,791 个原始面角 ID 回传 UV，保留原几何和材质 UV。2K 图集三角面积总和由初版约 0.025% 提高到 28.95%，此值不代表去重覆盖率。

`calibration-05` 通过四象限 EXR 和实际 GLB 验证，纠正前轮未被常量贴图检出的上下方向：当前 EXRLoader 链路使用 `flipY = true`，设为 false 的负对照不匹配。`hsbc-05 / 06` 完成 2K、16 / 128 samples 对照，后者约 149.53 秒；真实浏览器正面、斜侧和近景已查看，灯光位置对齐原生灯光，噪声减少，但柱槽仍有黑线、檐口阴影边缘仍块状，近景未通过。

`hsbc-07` 完成 4K、128 samples 烘焙，耗时 700.89 秒，EXR 约 17.0 MB（2K 约 5.4 MB）。三个同机位再次审图，柱身长黑线明显减少，小于一像素的面占实际表面积由 1.40% 降至 0.344%；柱头细缝、暗部噪点和部分阴影边缘仍需修正。原网格几何/三角化哈希、材质 UV 及源文件检查通过，18 组实际 GLB 图元逐角属性保持；证据在 `hsbc-07/report.json`、`geometry-comparison.json`、`runtime.json` 和三张网页检查图。下一步定位剩余接缝、复核原生渲染及反射，再处理正式城市接入；诊断曝光下的独栋图不代表最终夜景，近景和整体 1:1 仍未通过。

后续柱头局部 1K / 2K、EXTEND 扩边、显式法线 UV、关闭法线贴图及关闭阴影终止器几何偏移等对照均未消除细黑线。Blender 内直接回放烘焙 EXR 也能复现，原生无降噪对照更干净；2K 图集像素中心采样未检出内部 UV 重叠，但不等于连续无重叠证明。随后仅关闭柱头与窗雕对象投影，细黑纹基本消失、正常叶饰阴影也丢失，表明问题依赖本对象遮挡；后续继续定位薄片交叠、表面朝向和烘焙取样，不能取消阴影作为修复。局部按材质拆分另检出 4 组小幅法线变化，严格导出属性比较未通过，未用于正式模型。研究脚本已补面角法线哈希，实际 Blender 展开保持检查及“只改法线”的负对照均通过。具体参数、审图和边界见[柱头排查记录](../../../../design/space/references/facade-baking.md#柱头局部图集与黑纹排查)。

上述烘焙研究批次未改写正式上海 `.blend`、GLB 与网页材质；源文件修改时间、大小及材质 UV 检查通过。样本和审图在 `.tmp/png/space-light-bake/`，技术来源及详细证据见[烘焙研究记录](../../../../design/space/references/facade-baking.md)。烘焙批次仅本地提交脚本与文档，不 push，不上传重资产；后续柱廊几何保存另记于上节，整体 1:1 与电影级仍未验收。

## 2026-09-10 相邻建筑灯组交接

此前 `ShanghaiFacadeLighting.update` 在选中建筑变化时直接移动六盏灯，并同时更换立面补光的建筑 ID，导致转向邻栋时光照跳变。现保留六盏阴影灯的预算，旧组减弱并恢复原立面补光，强度归零后才换位置，新组随后渐亮；反向转回可从当前权重继续恢复。距离过渡也使用同一权重，静态阴影只在换位和夜间启用时刷新。

- 暂停动态天气时，原绘制调度不会持续推进灯光渐变。现由 `lightingTransitioning` 延续必要绘制，完成后停下；使用相机更新的帧时间，独立于天气与交通动画。单程 0.3 秒，单帧时间仍限制在 0.1 秒，避免长时间切出后瞬间完成。
- client `typecheck` 和两个 Space 文件 **71 项测试通过**。新增验证覆盖零强度换位、渐变期间静态阴影、反向中断、离开再进入、非法帧间隔及暂停天气下 30/60/120 Hz 的时间一致性；既有本地灯组变换与昼夜测试保持。
- 在实际 `/space` 新实例里，暂停天气、21:00、固定无人机位置转向招商局大楼：汇丰权重 `1 → 2/3 → 1/3`，交接帧新楼权重 `0` 且六盏强度全零，随后新楼 `1/3 → 2/3 → 1`。仅交接帧报告阴影更新；灯位在各自渐变段保持固定，结束后 `transitioning=false`。证据 `handoff-runtime.json`。
- `handoff-after-hsbc.png` 和 `handoff-after-neighbour.png` 已逐张打开检查。未改 `.blend`、GLB、纹理或灯位元数据；沿用前批照片来源，本批无新增外部素材。证据目录仍为 `.tmp/png/space-parallel-20260910/`。

限制：本轮无头浏览器记录约 1 秒一帧，六帧交接约 5 秒，不能声称流畅播放验收；需要另做帧时间分析。近景与远景配光仍不一致，截图中汇丰切回远景补光后更亮，渐变只消除了瞬间跳变；后续需校准统一照明或由 Blender 烘焙，而非继续依赖看向哪栋决定照明。交接零强度帧的额外冻结截图遇到其他并行改动引发页面热重载，未取得截图，不以数值证据冒充中间帧审图。独立审查 Agent 本轮额度不可用，未记为已审。整体 1:1、电影级及连续夜游仍未通过。

## 2026-09-10 三栋原生 Blender 灯具与网页配光

在上一批几何基础上，以实际网页逐轮调整方向、束角、色温与强度，再把候选保存为 Blender 可编辑灯具。和平饭店铜顶的两个可见面现均有照明；江海关钟楼基座的白色强光斑减弱；汇丰穹顶由灰白改为较暖的金色。三栋底层、冠部和邻栋之间的亮度仍不完全连续，本批不标为 1:1 或电影级通过。

- `shanghai.blend` 新增 18 盏原生 SPOT 灯，每栋 6 盏；保留 11,964 个原对象的变换、稳定 ID、选择与相机状态，以及 10 处视口状态。源文件从 122,328,032 增至 122,338,183 字节；保存前的副本为 `shanghai-before-native-light-rigs.blend`，报告 `native-light-rigs-report.json`。
- 灯具位置、旋转、颜色、束角、边缘柔化和距离可直接在 Blender 编辑，网页强度使用 `spaceCandela`。正常导出由 `facade_rig.py` 转换到建筑局部 Y-up 元数据；不向源工程写回派生数据。作者脚本 `author_bund_lighting.py` 已有修订时拒绝覆盖，后续编辑现有灯具。操作见[编辑说明](../../../../design/space/README.md#外滩近景灯光编辑)。灯组是依据既有实拍档案调整的合并视觉代理，不是现场灯位测量；Blender Power 也未做光度标定。
- 网页仍复用 6 盏带阴影灯，并应用当前近景建筑的原生灯组。正常导出成功，清单为 3 组灯、11,877 个导出对象、9 张纹理，GLB 为 **310,654,952 字节**，SHA-256 **`32fcacab9e6c25fb5b3f3c41a43568ccbe19eb677b9b4e2d6aa4bb504039ac75`**；本批只增加 4,968 字节元数据，几何保持。
- 验证通过：client `typecheck`，两个 Space 测试文件 **68 项**，打包器 **2 项**；真实 Blender 检查 **18 盏方向回环**、艺术编辑后的位置导出与非法功率拒绝。最终实际 GLB 浏览器检查 `ok=true`、错误为空，既有 387 处表面检查与城市运行绑定保留。
- 最终在网页逐张打开三栋的 12:00 日景和 21:00 夜景共六张图：`web-peace-light-rigs-final-day.png`、`web-peace-light-rigs-final-night.png`，以及对应 `customs`、`hsbc` 两组。日间所有近景灯强度归零；暂停动态天气后从白天切夜间仍正确开灯；相机小幅环绕且保持同一栋时，灯具世界坐标不变。运行证据为 `web-light-rigs-runtime.json`。

证据与备份均在 `.tmp/png/space-parallel-20260910/`，原生验证日志为 `verify-native-light-rigs.log`。未操作桌面，也未上传重资产。既有照片依据沿用[和平饭店](../../../../design/space/references/peace-crown.md)、[江海关](../../../../design/space/references/customs-junctions.md)与[汇丰](../../../../design/space/references/hsbc-drum.md)档案，本批没有新增外部素材。

明确剩余问题：和平饭店日间铜面仍偏暗；江海关底层与钟楼上部偏暗；汇丰鼓座窗间亮度仍不均。较大角度环绕时，近景灯池会切到相邻建筑，汇丰穹顶随之回到远景补光，存在可见切换；`web-hsbc-light-rigs-final-oblique.png` 已记录，不以同栋小幅环绕通过掩盖它。下一轮先处理选光过渡与上述局部明暗，再验整栋、低空和沿江连贯夜景；真实灯位、测绘尺寸、侧后立面及其他楼栋继续按上方清单推进。

## 2026-09-10 三栋细部合并与网页首帧修复

本批先按实拍分别制作候选并审图，再由唯一协调流程串行保存上海源工程、导出并复查真实网页；没有占用桌面输入。其他 AI 的模拟器、桌宠及共享控件 WIP 保留。独占证据目录为 `.tmp/png/space-parallel-20260910/`，大文件与渲染仍留本地，不配置 LFS、不上传、不 push。

### 建筑迭代结果

| 建筑 | 多轮纠错与实际产物 | 网页复查和未完成项 |
| --- | --- | --- |
| [和平饭店](../../../../design/space/references/peace-crown.md) | 铜顶四面真正开洞，补 40 条百叶、156 道屋脊横缝和 80 个檐口弧纹；第一轮突出的短杆横缝改为第三轮薄接环，新增 3 网格 | `web-peace-day-new.png`、`web-peace-night-new.png` 已打开查看；既有招牌与立面保留，但铜面日间偏暗、夜间冠部照明不足；背面、旗帜、精确浮雕与实测尺寸仍缺 |
| [江海关](../../../../design/space/references/customs-junctions.md) | 六层檐口回折到真实旧几何后界，裁掉 640 面旧收口；复制本楼玻璃材质去金属化、减色偏，补五个可见投光器。首次 GLB 检查又发现旧玻璃穿出两条檐口，第二轮精确裁掉 20 面后重导出，新增 2 网格 | `web-customs-day-final.png`、`web-customs-night-final.png` 已打开查看；接缝与穿插修正，但基座硬明暗分界及底层偏暗仍在。临时 Cycles 灯位 A/B 只证明检查舞台的遮挡，不是最终现场配光 |
| [汇丰大楼](../../../../design/space/references/hsbc-drum.md) | 重做双层八角鼓座、双圆柱门廊、平头窗亭、石栏与平滑穹顶，去掉错误的明显竖肋；实际首命中定位旧圆顶遮窗后原位替换 mesh data，第二轮又修复柱身重叠黑纹，新增 5 网格 | `web-hsbc-day-new.png`、`web-hsbc-night-new.png` 已打开查看；新鼓座和曲面可见，夜间穹顶仍偏灰白、上部配光不均，未达到参考照片的金色层次；雕像、精确柱头及尖顶仍待修 |

六张日夜网页图均为实际 WebGL 渲染，不能替代仍未覆盖的全楼、多角度和实测尺寸验收。两栋截图在最终江海关玻璃局部修正前取得；该后续修正仅作用于江海关玻璃，江海关最终两图在最终哈希上重新取得。新增资料已接入网页统一来源：Asisbiz 三栋照片，以及 Hermann Luyken 2014-11-15 19:21:01 的 CC0 外部穹顶夜景；拍摄日期未知和页面更新时间分开记录，照片未用作运行贴图。中英文来源 DOM 均核对，英文实际 390×844 视口打开 60 条来源并检查新条目，来源宽度 343px，无页面横向溢出，截图 `sources-en-390.png`；此检查不等于真实手机 GPU 性能验收。

### 源工程、导出与结构证据

- 初始源文件为 118,475,772 字节，`mtimeNs=1789039213528978700`；统一保存前备份 `shanghai-before-reviewed-three.blend`，SHA-256 为 `7c53fe1d46125da3ca0080cae162c253cf98ef301fe5d842686838f9ad4f81ca`。第一次合并为 122,302,246 字节；第二次玻璃修正另备份 `shanghai-before-glass-return.blend`。最终源文件 122,328,032 字节，`mtimeNs=1789047773646592600`。两次都核对磁盘指纹后才保存，没有保存临时审图灯光。
- 保留 619 个非空既有稳定 ID、11,942 个原对象变换与 10 处视口状态；新增 10 个网格，最终 629 个非空稳定 ID。原协调报告把 `None` 算入集合而显示 620/630，已修正报告计数，未重跑作者脚本。场景合同、相机、时钟属性及选择状态保留。
- 最终导出 `shanghai.glb` 为 **310,649,984 字节**，SHA-256 **`62ebfad970e257f4be64527f4f9473c7175981846343bf6424e6f8e08693acb6`**，清单 schema 2、Blender 5.2.1 LTS、11,877 个导出对象、9 张纹理。相较本批前增加 2,888,576 字节。正常 `batch.ps1 -Asset shanghai` 成功结束，清单已同步。
- `verify.ts` 新增和平饭店 320、江海关 53、汇丰 14，共 **387 处实际 GLB 表面首命中检查**，同时包含旧几何，统一 0.025 m 容差；发现遮挡先修模型，不扩大误差门槛。最终 `window.verification.ok=true`，既有水面、时钟、交通、三塔、外滩几何与表面合同也通过：551 网格、204 着色材质、95 组建筑属性、1 个时钟、1,200 交通实例和 12 艘船。结果文件 `final-glb-verification.json`。

### 首次绘制阻塞的根因与复验

网页基线 CPU profile `web-shanghai-baseline.cpuprofile` 记录约 542 秒采样，其中 `getProgramInfoLog` 累计约 382 秒，248 次程序链接，城市加载阶段出现约 175 秒长任务。代码在异步资源准备和预编译结束前就允许首帧进入绘制，同时建筑亮度常量产生重复着色器变体。

运行时现在等待城市、住宅及天气准备并应用材质修改，在实际后处理目标及灯光环境下预编译后才显示当前场景；防止早先切换的异步结果覆盖新场景，并延后编译中资源的释放。建筑亮度改为共享 uniform 程序，兼容既有数值 shader 标记，交通模板识别同步更新。

两次重载均未重现数分钟 GL 查询阻塞。第一次修复后 98 次链接、无大于 100 ms 的 GL 查询，但仍有约 11.27 秒和 5.23 秒准备长任务，约 48.5 秒就绪；最终玻璃修正后的暖缓存复查为 96 次链接、最长任务 1,478 ms、最长 GL 查询 650.5 ms、6 次 GL 查询超过 100 ms、无 JS 错误。最终模型 HTTP 解码体积 310,649,984 字节，传输读取历时约 5.8 秒，记录在 `web-runtime-final.json`。两轮缓存和驱动状态不同，不宣称固定倍数提速或消除所有卡顿；分区、解析和远近细节优化仍待做。

适用验证已通过：client `typecheck`；`cube_space.test.ts`、`space_shanghai.test.ts` 两文件 65 项；独立验证脚本 tsgo 检查；三份 Python 语法检查、打包器两项回归、真实 Blender 合并/玻璃修正/最终导出及 GLB 浏览器验证。没有运行与 dev 共用 `.next` 的生产构建，也没有将结构测试视为实景质量通过。

下一轮从三栋的网页实际灯位、方向、束角与明暗层次开始；沿用来源图与同机位日夜证据，先修冠部和基座，再扩展整栋及沿江夜景。其余十九栋、三件套校准、全城范围和其他 Space 场景继续保留在上方完整清单，尚无整栋取得测绘 1:1 验收。

2026-09-09 状态更新：此前代码已提交并 push；随后在本地精修亚细亚和上海总会。本批完成总会窗组与檐口的三轮迭代，已保存工程并导出，未 push。Blender 源工程和网页重资产仍未上传。用户已确定后续用 Git LFS 管理源工程及必要原始贴图，本次暂缓配置和上传；要求已写入根 `AGENTS.md` 与编辑说明。以下各批文件大小和验收记录保留为历史证据。

2026-09-08：本地迁移与基础验收完成；未 push、未上传资产、未启用生产环境。工作方式已切换为后台 Blender Python 和无头浏览器，不激活用户窗口、不发送鼠标键盘输入。所有批处理隐藏窗口、低优先级、最多 14 线程，预览使用 CPU。

## 2026-09-09 后续任务顺序

- [x] 记录后续 AI 必须使用 Git LFS 管理 `.blend` 与必要原始贴图；本次仅文档更新，不改忽略规则、不上传重资产、不触碰其他 AI 的 WIP。
- [ ] 网页日夜基线：先解决此前无头环境 WebGL2 不可用的问题，取得当前上海工程在网页中的实际白天、夜间近景，分别记录 Blender 预览与网页结果。
- [ ] 外滩逐栋精修：已重做亚细亚正面凹廊与阳台、总会双亭及柱廊后墙；本批补总会五组三联拱窗、五组成对窗和檐口。继续校准实测窗轴、柱头、浮雕、坡屋顶细节和侧后立面，随后重点复核和平饭店、汇丰与江海关，再依逐栋档案完成其余建筑。每栋对照有来源的实拍，保存修改前后同机位日夜图。
- [ ] 三件套精度：补可靠的平面、层高与冠部资料，校准金茂宽度和楼层分段、环球顶部开口及收分、上海中心内冠与幕墙比例；资料不足的尺寸保留估算标记。
- [ ] 夜景材质与灯光：按实拍逐栋校正石材色彩、玻璃反射、招牌、亮灯分区和投光层次，并检查江面倒影；用网页实际渲染复核，不用临时 Cycles 检查灯光代替。
- [ ] 网页资产优化：上海当前 GLB 为 295,993,340 字节；按区域拆分、制作远近细节层级、压缩模型和纹理，验证加载、内存、帧率及小于 480px 的真实视口。
- [ ] 其他场景复核：住宅客厅、书房、卧室、卫生间及公司实拍复刻分别审图，海岛近岸泡沫与风暴海面继续在网页验收。
- [ ] 暂缓的资产版本管理与发布：启用 LFS 时配置精确文件规则、提交前与 CI 检查、用量预算并验证干净检出；运行资源完整发布并验证后再启用生产 Blender 路径。

本批新增建模、三轮日景审图和保存后夜间检查，详见文末；没有新增网页 GPU 验收结果，逐栋 1:1 与电影级仍是未通过项。

## 交付与编辑边界

- D 盘仓库 `design/space/scenes/` 有 25 份可编辑 `.blend`：8 种风格各 3 个环境，加上海城市工程；源文件当前 1,238,664,325 字节（约 1.24 GB），不含 `.blend1` 备份。
- `core/packages/client/public/assets/space/blender-v1/` 有 25 个 GLB；首次迁移合计 1,481,293,792 字节，金茂精修后合计 1,486,872,988 字节，三塔与外滩细部后合计 1,516,672,548 字节，入口批次后合计 1,517,944,488 字节，凹廊与双亭后合计 1,527,832,272 字节，本批窗组与檐口后合计 1,528,260,044 字节；共享纹理约 34.5 MB。清单记录大小与 SHA-256。
- 本地开发加载 Blender 静态产物，魔方转动、天气、水面、交通、时间和相机仍由 Three.js 实时运行。日常导出读取已保存的 `.blend`，不会重新抓取旧程序或覆盖源工程。
- 打包器校验 GLB 并去重纹理，写入临时文件后原子替换正式产物。此前磁盘满导致的 ENOSPC 已解除，全量复验已重新完成；按用户要求不增加磁盘余量门槛。
- 网页中英文“来源与致谢”已列出 Blender / Khronos glTF 插件和迁移用途；统一维护 `credits_data.json`。操作步骤、文件位置、场景属性、备份与发布条件见[编辑说明](../../../../design/space/README.md)。

## 验收证据

临时证据在 `.tmp/png/space-blender/`，不进入 Git。

| 检查 | 结果 |
| --- | --- |
| 完整 25 场景无头浏览器检查 | 25/25 通过，错误列表为空，WebRTC 已禁用；检查几何、边界、表面、反射、碰撞与运行绑定 |
| 上海动态绑定 | 417 个网格、79 个着色材质、95 组建筑属性、1 个时钟、1,200 个交通实例和 12 艘船；时间、水面、交通和船运动检查通过 |
| 提交隔离检查 | 从暂存区构建上海验证包，排除其他未提交的灯光改动后再次通过；错误列表为空，WebRTC 已禁用 |
| 25 份 GLB 清单与引用纹理 | 大小、哈希、纹理文件均通过；记录在 `verified-inventory.json` |
| 日常导出回环 | `modern-original` 选中 1,433 对象，导出 57,004,160 字节，哈希与迁移基线完全相同；不保存源工程 |
| 打包器回归 | 2 项通过，覆盖属性/纹理保留、去重与非法输入保留旧产物 |
| 前端检查 | client typecheck 通过；迁移阶段 3 个 Space 测试文件 60 项通过；共享相机坐标调整后重跑 2 文件 26 项通过 |
| 生成物登记 | 登记检查通过，44 项；另有 4 项既有 upstream 来源待补提示，与本次 Blender 资产无关 |
| 清单刷新 | 本地 HTTP 200，`Cache-Control: no-store`，返回对应 GLB 大小与哈希 |
| 来源入口 | 中英文 DOM 与截图验证；本轮窄窗实际宽度为 484px，无横向溢出，不作为 390px 手机或 GPU 画质证据 |

此前通过可见界面检查过 Blender 住宅、网页卫生间、海岛，以及上海白天和 21:00 夜景。切换后台方式后，全量契约检查使用无 GPU 浏览器，因此没有把它计为新的网页光照验收。

## 预览相机与三轮卫生间审图

24 套住宅/公司源工程的预览相机已修正，上海城市工程保持原相机。住宅补充庭院、车库、影音室和健身房视角；公司只保留适用的室内视角。网页与 Blender 采用同一份室内相机坐标，轴向转换由导入脚本完成。

意大利卫生间后台 Cycles 预览进行了三轮：第一轮发现旧相机指向楼梯，改用网页实际机位；第二轮发现室内过暗，把已导入的面光源元数据转换为临时 Blender 灯光；第三轮已能看清浴缸、淋浴区、双台盆和马桶。结果为 `italian-original-bathroom-preview.png`。功率换算与网页专用反射不等价，该图用于检查编辑工程，不代表网页或电影级验收通过。

修正仅更新仍匹配旧导入位置/朝向的预览相机，保留手工修改过的机位，并生成 `.blend1`。没有操纵或保存用户正在打开的 Blender 窗口。若窗口内容比磁盘文件旧且有未保存修改，应先另存副本再比较，不能直接重新加载或覆盖任何一份。

## 仍待完成的美术与发布工作

- 当前是已有场景的可编辑迁移基线，实测 1:1 建筑、电影级材质、灯光和近景细节仍未达标，需要继续逐资产制作与审图。
- 上海 GLB 当前精修后约 305 MB，正式发布前需分区加载、压缩和移动设备验证。
- `.blend`、GLB 和共享纹理被 Git 忽略，代码提交不包含重资产备份。应单独备份源文件和运行资产；首次导入清单不能重建后续手工编辑。
- 生产默认仍用原场景路径。需在构建/部署环境提供完整资源包，验证资源可达后，再在构建时启用 `NEXT_PUBLIC_SPACE_BLENDER=1`；本轮没有发布授权。

来源：[Khronos glTF-Blender-IO](https://github.com/KhronosGroup/glTF-Blender-IO)，使用 Blender 内置插件，未复制插件代码；首次迁移使用 Three.js GLTFExporter。完整既有资料见[来源记录](../space-sources.md)及网页来源入口。

## 2026-09-08 金茂 Blender 精修

已对照幕墙承建方的俯拍、塔冠近景、幕墙细部及 SOM 夜景照片，完成首轮细节建模、第二轮竖向构件与塔冠衔接修正、同机位日景复核和夜间材质层次审图。依据和估算边界见[金茂参考档案](../../../../design/space/references/jin-mao.md)。图像在 `.tmp/png/space-jinmao/`；`baseline-day-crown.png` 与 `refined-day-crown.png` 使用相同最终审图环境，`refined-night-full.png` 是孤立模型预览。

- 修改已保存到 `design/space/scenes/shanghai.blend`，76,371,201 字节；旧五个网格保留在隐藏且不导出的 ARCHIVE 集合，旧工程保留为 `.blend1`。后台保存未操作用户窗口。
- 金茂保留原地理变换和对象 ID；新模型 51 个网格、211,360 个 Blender 顶点，88 层分段。实际导出包围盒总高 420.505874 m，包含细构件端部；宽度、统一层高与细部仍是照片估算。
- 已从保存后的工程导出上海 GLB：254,606,284 字节，较基线增加 5,579,196 字节。清单 SHA-256 为 `ab4a61ce3a9087b2753d774871f490c679bd19bb3e05964fafdd0948bf897a80`。新增预览相机与旧模型均未导出。
- 实际 GLB 加载检查通过：463 个网格、79 个夜景着色材质、95 组建筑属性、1 个时钟、1,200 个交通实例、12 艘船；新版本标记、88 层、51 个立面网格、UV 和阴影标记均存在。钟表、船运动与天气水面检查通过，资源错误为空。
- 检查最初按对象名称查找失败：glTF 会规范化旧对象名称。验证改为迁移合同的稳定 ID 后通过；导出的建模标记没有丢失。另从暂存区构建验证包，排除其他未提交上海灯光代码后再次通过。
- client typecheck 通过；来源条目中英文实际 DOM 验证通过，实际视口 1184px / 484px 无横向溢出。无头浏览器 WebRTC 已禁，WebGL 不可用，因此本轮未通过网页 GPU 光照与帧率验收，Blender 日夜预览不能替代该验收。

下一步先复查网页金茂日夜近景，再校准平面与层高，随后按同样流程处理环球金融中心、上海中心和外滩逐栋细节。本轮不宣称已达到逐栋 1:1 或电影级。

## 2026-09-08 三件套与外滩 24 栋 Blender 细部

已在上海源工程继续编辑并完成本地导出。金茂保留此前退台、塔冠与 88 层制作成果；环球金融中心补四面实体幕墙框格及顶部开口内衬，降低过强的蓝色轮廓光；上海中心补贴合扭转外皮的银色框格、冠部内层玻璃和退入支撑。建筑师照片、24 栋逐栋检查表与估算项见[上海地标档案](../../../../design/space/references/shanghai-landmarks.md)。本批没有用旧程序重新生成城市。

外滩 24 栋调整石材、玻璃与金属，58 个石材网格增加本地程序法线/粗糙度纹理；22 栋的 696 处开口增加按轮廓裁切的横竖窗档，另外两栋保留既有窗框。保留原地理变换、招牌、时钟及夜间着色属性；英国领事馆坡屋顶修正为棕色。尚未逐栋重做全部屋面与侧后立面，新增微表面不是实物扫描。

实际迭代：先渲染原 24 栋作为基线；第一版三塔暴露出上海中心框格旋转方向错误，按 glTF→Blender 轴转换修正后重渲染；复查整组与亚细亚近景，明确记录两处错误三角山花尚未处理；汇丰首轮夜间近景穹顶欠曝、构图偏移，调整临时相机及独立顶部投光后重新渲染。最终三塔（历史引用：`../.tmp/png/space-landmarks/refined-day-towers.png`；当前路径不存在）、外滩总览（历史引用：`../.tmp/png/space-landmarks/refined-day-bund.png`；当前路径不存在）、汇丰夜间近景（历史引用：`../.tmp/png/space-landmarks/refined-night-12-bund.png`；当前路径不存在）均已逐张查看。检查舞台和灯光不保存、不导出。

| 检查 | 本批结果 |
| --- | --- |
| Blender 保存 | `shanghai.blend` 89,189,206 字节；76,371,201 字节的前版保留为 `.blend1`；未操作用户窗口 |
| 网页导出 | 284,405,844 字节，SHA-256 `91a20e8ae808d25f706fc02ef2f87539857b1d1141a3323b3e273f10adae9f37`；新增两张共享程序纹理 |
| 原有标识 | 542 个原有唯一对象 ID 保留，新增 27 个细部网格 |
| 实际 GLB 运行检查 | 490 网格、164 个着色材质、95 组建筑属性、1 个时钟、1,200 个交通实例、12 艘船；错误列表为空 |
| 建筑细部 | 金茂 88 层/51 网格保持；上海中心导出总高 632.354 m 且冠内层存在；环球开口两侧穿透及上部实体共 4 条射线通过；24 栋修订标记、696 处窗格、58 个石材贴图/UV 网格存在 |
| 时间与水面 | 既有时钟、船运动、天气水面与交通绑定通过；不代表全天气或全部 1,440 分钟矩阵通过 |
| 代码检查 | client typecheck、独立验证脚本 typecheck、打包器 2 项回归通过；运行验证包取暂存区源码，隔离其他未提交的上海灯光修改 |
| 来源入口 | 中文 1264px、英文 484px 实际 DOM 和截图可见新增 Gensler 条目与 KPF 更新，无整页横向溢出；请求 390px 的浏览器仍返回 484px，不作为手机验收 |
| 资源可达 | 本地清单 HTTP 200 / `no-store`，哈希与 284,405,844 字节的 GLB 一致，两张引用纹理均存在 |

证据位于 `.tmp/png/space-landmarks/` 的 `runtime-verification.json`、`refined-night-12-bund.json` 及图片。无头浏览器 WebRTC 已禁用，WebGL2 不可用，因此没有新的网页 GPU 着色、灯光、帧率或移动设备验收结论。Blender 检查灯光不等于现场灯位，更不等于网页已达到相同效果。

下一批准确度重点：亚细亚阁楼与女儿墙、上海总会山花/圆窗/雨棚、全组柱头及侧后立面、三塔楼层/平面与内冠实测资料，以及网页白天和夜景的实际 GPU 复核。1:1、电影级和游戏级城市画质仍未通过；此批只本地提交，未 push 或上传重资产。

## 2026-09-08 亚细亚与上海总会屋顶入口

已完成这两栋的一批增量几何修改，保存到上海 Blender 工程并重新导出。亚细亚纠正错误三角屋顶，补平顶阁楼、半圆窗洞、成对入口柱和弧形门廊；上海总会补双端山花、双圆窗、中央拱门与金属玻璃坡面雨棚。实拍依据、照片估算尺寸、三轮纠错过程及日夜图见[逐栋档案](../../../../design/space/references/shanghai-landmarks.md#第二批亚细亚与上海总会屋顶和入口)。

| 检查 | 本批结果 |
| --- | --- |
| Blender 保存 | `shanghai.blend` 93,515,600 字节；前版 89,189,206 字节保留为 `.blend1`，被替换网格另有非导出 ARCHIVE 副本；后台操作没有激活用户窗口 |
| 网页导出 | 285,677,784 字节，SHA-256 `474b7b176088bc556b1c3272ccc3743e016e77ab03269b1d88d0208cf0c06b69`；较前版增加 1,271,940 字节，两张共享纹理复用 |
| 标识与几何 | 569 个原有稳定 ID 保留，新增 8 个网格；亚细亚导出包围盒高 35.109999 m；上海总会原亭高保持 |
| 新细部射线 | 实际 GLB 的 2 扇阁楼窗、2 处圆窗、2 端山花、2 处相邻窗、雨棚双坡及入口墙体，共 11 条检查通过；雨棚两侧均命中朝上的玻璃面 |
| 既有建筑与运行绑定 | 498 网格、172 个着色材质、95 组建筑属性、1 个时钟、1,200 个交通实例、12 艘船；金茂 88 层/51 网格、上海中心冠部、环球 4 条开口射线保持通过；资源错误为空 |
| 石材与窗格 | 24 栋修订保留，62 个石材贴图/UV 网格；裁掉总会入口上方旧三窗，既有拟合窗格计数从 696 减至 693，新两圆窗与门拱单独建模 |
| 代码检查 | client typecheck、独立验证脚本 typecheck 通过；验证包使用暂存区 Space 源码，排除其他未提交的灯光修改 |
| 来源显示 | 中文实际 1248px、英文实际 484px 的来源 DOM 和截图可见两栋新说明、原始链接与 2026-09-08 日期，无整页横向溢出；请求 390px 仍返回 484px，不计为手机验收 |
| 资源可达 | 清单 HTTP 200 / `no-store`，HTTP 哈希、磁盘 GLB 哈希和大小一致，两张纹理文件存在 |

证据在 `.tmp/png/space-bund12/`，包括 `runtime-verification.json`、`inventory.json`、两种语言来源截图、三轮候选图和保存后日夜图。Playwright MCP 本次请求超时，按既定安全启动器使用无头浏览器；WebRTC 已禁，WebGL2 不可用。运行数据和射线通过不包含新的网页 GPU 光照、帧率或移动设备验收，Blender 夜间检查图也不等于现场灯位复原。

剩余精度任务：亚细亚上部凹入阳台、窗轴分组和侧后立面；上海总会真实巴洛克双亭、柱廊后墙、柱头与浮雕；全组可靠尺寸、真实灯位、材质老化和网页日夜近景。逐栋 1:1 与电影级仍未通过。本批只本地提交，不 push；源工程和 GLB 继续被 Git 忽略，代码提交不构成重资产备份。

## 2026-09-09 凹廊与双亭增量精修

继续在已保存的上海工程做增量编辑，没有重新生成城市。对照两栋实拍，完成亚细亚三开间凹廊、成对柱、弧形铁栏阳台和下部石栏阳台；上海总会补六根浅暖石柱、独立后墙窗、四面开拱的双亭和完整坡屋面。来源、估算尺寸与细部欠缺见[第三批参考档案](../../../../design/space/references/shanghai-landmarks.md#第三批亚细亚凹廊与上海总会双亭)。

两栋各完成三轮日景渲染并逐张查看：亚细亚第二轮仍有被切成半截的旧窗，第三轮清除；总会第二轮坡面没有覆盖原楼体深度，第三轮补齐。最终亚细亚日景（历史引用：`../.tmp/png/space-bund-details/round3-day-1-bund.png`；当前路径不存在）、总会日景（历史引用：`../.tmp/png/space-bund-details/round3-day-2-bund.png`；当前路径不存在）及保存后的亚细亚夜间检查（历史引用：`../.tmp/png/space-bund-details/final-night-1-bund.png`；当前路径不存在）、总会夜间检查（历史引用：`../.tmp/png/space-bund-details/final-night-2-bund.png`；当前路径不存在）均已查看。检查相机和临时灯光不保存、不导出。

| 检查 | 本批结果 |
| --- | --- |
| Blender 保存 | `shanghai.blend` 99,912,314 字节，修订 `bund-galleries-20260909`；93,515,600 字节的前版留为 `.blend1`，替换网格另有非导出 ARCHIVE 副本；未操作用户窗口 |
| 网页导出 | 295,565,568 字节，SHA-256 `1a2676ada54ce9a5064d306dae4e1ce2c3d0a1e5b29c7595bd088800ff42a9e0`；比上批增加 9,887,784 字节，两张共享纹理复用 |
| 标识保留 | 保留 576 个原有具名稳定 ID，新增 10 个网格；无单独 ID 的城市实例不计入唯一 ID 数 |
| 新细部射线 | 34 条通过：全部 25 扇后墙玻璃、前景柱及柱间后墙、双亭穿透、两处朝上阳台板和三个深度的坡屋面；实测玻璃后退约 1.85256 / 2.75250 m，设计深度仍是照片估算 |
| 检查点纠正 | 原柱间后墙检测点 x=1.9 实际命中前景柱；保留该点验证柱子，并另用 x=1.6 验证柱间墙体，两处均通过，未修改模型掩盖错误 |
| 既有建筑与运行绑定 | 508 网格、181 个夜景着色材质、95 组建筑属性、1 个时钟、1,200 个交通实例、12 艘船；上批 11 条入口射线、环球 4 条开口射线、金茂 88 层/51 网格、上海中心冠部均保持通过，资源错误为空 |
| 石材与窗格 | 24 栋修订保留，68 个石材贴图/UV 网格通过；本批新建 25 扇后墙窗，旧 `fittedWindows=693` 元数据是前批拟合记录，不表示裁切后仍有 693 扇完整旧窗 |
| 代码与资源 | client typecheck、独立验证脚本 typecheck 通过；本地清单 HTTP 200 / `no-store`，HTTP 清单、磁盘 GLB 哈希及大小一致，引用纹理存在 |
| 验证隔离 | 浏览器验证包从暂存区 Space 源码构建，避免混入其他 AI 的未提交源码；WebRTC 已禁用 |

证据存于 `.tmp/png/space-bund-details/`，包括 `runtime-verification.json`、`asset-verification.json`、各轮渲染及保存日志。此次针对变更后的上海资源验证，没有重跑全部 25 场景。无头环境 WebGL2 仍不可用，着色代码检查不等于 GPU 编译或实际画质；CPU 夜间检查灯光也不等于现场灯位。

后续继续校准两栋侧后立面、实测窗轴、总会顶部成对窗及浮雕，复查网页实际日夜近景，再推进和平饭店、汇丰与江海关。当前几何和材质仍有明显简化，1:1 与电影级未通过。本批只提交本任务代码、清单和文档，不 push；不配置 LFS、不上传重资产，保留其他 AI 的 WIP。

## 2026-09-09 上海总会窗组与檐口

读取现有上海工程增量编辑，对照有来源的总会实拍重建五组三联顶层拱窗、两端大拱窗、五组柱廊后墙成对窗，以及细檐口齿饰；六根石柱单独调整为暖色材质。全部 27 扇新窗均有真实开洞、窗套和后退玻璃。照片依据、估算边界及剩余立面问题见[第四批参考档案](../../../../design/space/references/shanghai-landmarks.md#第四批上海总会窗组与檐口)。

完成三轮候选渲染并逐张检查：清除旧齿饰、修正转角补面与墙皮重叠、让檐口接回墙体，第三轮同时复查正面和侧面，再保存工程并渲染夜间结构检查。最终正面日景（历史引用：`../.tmp/png/space-bund-windows/round3-day-bund.png`；当前路径不存在）、侧面日景（历史引用：`../.tmp/png/space-bund-windows/round3-day-oblique.png`；当前路径不存在）、保存后夜间检查（历史引用：`../.tmp/png/space-bund-windows/final-night-bund.png`；当前路径不存在）均已查看。临时舞台和灯光不保存、不导出；夜间图配光偏平、玻璃过亮，不是最终夜景验收。

| 检查 | 本批结果 |
| --- | --- |
| Blender 保存 | `shanghai.blend` 103,874,788 字节，修订 `bund-windows-20260909`；99,912,314 字节的前版保留为 `.blend1`，被修改网格另有非导出 ARCHIVE 副本 |
| 网页导出 | 295,993,340 字节，SHA-256 `b56288497fe66d3a200582086fa38fdded549f10a5247d4229abfe92ef2c35dd`；比上批增加 427,772 字节，两张石材纹理继续复用 |
| 标识与边界 | 586 个原有具名稳定 ID 全部保留，新增 4 个网格；总会屋顶局部包围盒高度仍为 28.645 m，其他楼栋地理变换保留 |
| 新窗组射线 | 实际导出 GLB 的 27 扇玻璃、15 处拱肩、5 处成对窗中央窗套、5 处上方墙面和 2 处转角墙皮，共 54 条全部通过；拱窗玻璃后退 0.57 m、矩形窗约 1.8525 m，设计尺寸仍属照片估算 |
| 检查点纠正 | 首次把成对窗中央当后墙，实际先命中凸出石质窗套；改为分别严格验证窗套深度 1.55 m 与上方裸墙深度 1.80 m，未放宽材质或深度条件 |
| 既有建筑与绑定 | 512 网格、185 个夜景着色材质、95 组建筑属性、1 个时钟、1,200 个交通实例、12 艘船；金茂 88 层/51 网格、上海中心冠部、环球 4 条开口射线、入口 11 条与凹廊 29 条射线保持通过，资源错误为空 |
| 计数变化 | 凹廊检查剩余 20 扇原新建窗，上部旧 5 扇已由本批 10 扇成对窗取代；24 栋修订与 70 个石材贴图/UV 网格通过。旧 `fittedWindows=693` 继续作为历史记录，不代表完整保留的旧窗数量 |
| 代码检查 | client typecheck 与独立验证脚本 typecheck 通过；实际验证包读取本批工作树源码，Space 运行模块无其他未提交改动 |
| 资源可达 | 本地清单 HTTP 200 / `no-store`，HTTP 清单与磁盘 GLB 的哈希、大小一致，两张引用纹理存在 |
| 来源显示 | 中文实际 1264px、英文实际 484px 的来源 DOM 和截图可见新窗组说明、实拍链接与 2026-09-09 日期，无整页横向溢出；请求 390px 仍返回 484px，不算小于 480px 验收 |

证据存于 `.tmp/png/space-bund-windows/`，含三轮日景、保存后夜间检查、`runtime-verification.json`、`asset-verification.json` 和中英文来源截图。Playwright MCP 连接无响应后使用既定安全无头启动器，WebRTC 已禁用，WebGL2 仍不可用；数据/射线检查通过不等于网页 GPU 着色或帧率验收。

待继续：总会屋顶老虎窗、瓦片、侧后窗列、花饰与转角旧线脚；两栋实测尺寸及网页日夜近景；和平饭店、汇丰、江海关逐栋精修；三件套可靠尺寸；分区与细节层级及其余场景。现有模型仍有简化，1:1 和电影级尚未达标。本批仅本地提交，未 push、未配置 LFS、未上传重资产，未处理暂停的 GitHub Knip 问题；其他 AI 的 WIP 保留。

## 2026-09-09 汇丰柱廊、江海关铜饰与和平饭店铜顶

继续编辑已保存的上海工程，本批聚焦外滩 12、13、20 三栋。对照实拍重做汇丰六柱等距布局、实体凹槽和连续柱头，增加窗下石饰与招牌灯；江海关补多层铜色窗间板、花饰、檐下方格与灯具；和平饭店重建截顶铜屋面、独立顶亭、平行咬口、红铜包边和简化浮雕。三栋主墙新增原创程序石材分缝与颜色/法线图，旧招牌和时钟继续保留。详细来源、照片估算尺寸及三轮纠错见[第五批参考档案](../../../../design/space/references/shanghai-landmarks.md#第五批汇丰柱廊江海关铜饰与和平饭店铜顶)。

三轮检查中纠正了汇丰旧内柱成对布局、移柱后另一块网格仍残留凸条和叶饰、柱头芯不连续的问题；和平饭店补了浮雕层次。三栋日夜近景逐张查看，汇丰第三轮保存后再渲染夜间检查。最终汇丰日景（历史引用：`../.tmp/png/bund-hero-details/round3-12-day-close.png`；当前路径不存在）、保存后夜间近景（历史引用：`../.tmp/png/bund-hero-details/saved-12-night-close.png`；当前路径不存在）、江海关铜饰（历史引用：`../.tmp/png/bund-hero-details/round2-13-day-close.png`；当前路径不存在）和和平饭店铜顶（历史引用：`../.tmp/png/bund-hero-details/round2-20-day-close.png`；当前路径不存在）供本地查看；临时检查灯光与舞台不保存、不导出。

| 检查 | 本批结果 |
| --- | --- |
| Blender 保存 | `shanghai.blend` 112,698,023 字节，修订 `bund-hero-details-20260909`；103,874,788 字节的前版保留为 `.blend1`，被修改网格有非导出 ARCHIVE 副本；后台 CPU 14 线程、低优先级，没有激活桌面窗口 |
| 网页导出 | 301,710,436 字节，SHA-256 `224e9fbe2ddd2cb5faa1ea3c6152112a597b41dc459a399d4cf8f4771a8cc32b`；比前批增加 5,717,096 字节；共引用 9 张本地纹理，其中新增 6 张石材颜色/法线图和 1 张铜板色差图 |
| 标识与边界 | 590 个原有具名稳定 ID 全部保留，新增 13 个细部网格；汇丰、江海关、和平饭店模型上界分别保持 46.3 / 79.2 / 77 m，这些是现有模型约束，不是新实测数据 |
| 新细部射线 | 53 条全部通过：六柱槽峰/槽谷 12 条、旧柱位残留 8 条、12 块铜饰背板与花饰 24 条、四面铜坡及顶亭 8 条、顶亭封顶 1 条；实际导出槽深范围 0.05793765–0.05793788 m，设计槽深仍为照片估算 |
| 材质与灯具 | 三栋主墙的米制 UV、颜色/法线/粗糙度图保留；三组灯面保留 `shanghai-illumination-1.2` 夜间绑定。新增灯具只有外形与发光灯面，网页实际投光仍来自既有共享灯光，不代表逐灯物理模拟 |
| 既有建筑与运行 | 525 网格、194 个夜景着色材质、95 组建筑属性、1 个时钟、1,200 个交通实例、12 艘船；金茂 88 层/51 网格、上海中心冠部、环球开口 4 条、入口 11 条、凹廊 29 条、总会窗组 54 条射线继续通过，错误列表为空 |
| 石材检查 | 24 栋修订保持，73 个石材贴图/UV 网格通过；`fittedWindows=693` 仍是前批历史拟合记录，不是裁切后完整旧窗总数 |
| 代码检查 | client typecheck、独立验证脚本 typecheck 通过；验证包使用本批工作树源码，Space 运行模块没有其他未提交改动；未重跑未修改的全部 25 场景 |
| 资源可达 | 本地 HTTP 清单 200 / `no-store`，HTTP 清单与实际磁盘 GLB 哈希和大小一致，9 张引用纹理全部存在 |
| 来源显示 | 三栋新增来源在中文实际 1264px、英文实际 484px 的 DOM 和截图可见，原始链接和 2026-09-09 日期正确，无整页横向溢出；请求 390px 返回 484px，不计为小于 480px 的手机验收 |
| 当前本地体积 | 25 份 `.blend` 合计 1,247,487,560 字节；25 份 GLB 合计 1,533,977,140 字节，分别不含备份与外置纹理；本轮未配置 LFS 或上传 |

本批证据在 `.tmp/png/bund-hero-details/`：`runtime-verification.json`、`asset-verification.json`、中英文来源截图、候选日夜图和保存日志。Playwright MCP 请求长时间无响应，使用既定安全无头启动器完成 DOM、实际 GLB 加载和射线检查，WebRTC 已禁。该环境 WebGL2 不可用，未完成网页 GPU 光照、帧率和移动设备验证；不能把 Blender 检查图当网页最终效果。

仍需继续的准确度任务：江海关七条主窗轴、矩形入口和钟楼三列百叶；和平饭店上部拱窗、退台、全楼窗组与真实浮雕；汇丰穹顶雕像、完整窗轴、柱头细雕与颜色；全组侧后立面、实测尺寸和真实灯位。和平饭店铜顶夜间欠曝、汇丰柱材偏白、部分玻璃偏亮，均记为未通过。1:1 与电影级仍未达标。本批只本地提交脚本、来源、清单和跟踪文档，不 push，不处理暂停的 GitHub Knip 问题，保留其他 AI 的 WIP；被忽略的 `.blend`、GLB 与纹理没有随代码提交备份。

## 2026-09-09 江海关窗带与和平饭店上部立面

继续在已保存工程做增量建模。江海关重建七条窗带、28 扇主窗、21 块铜饰板、五处矩形入口、四根凹槽石柱和钟下三列格栅；和平饭店重建上部 24 扇成组窗、五扇顶层窗、中央拱窗、退台与雕饰实心栏板。既有招牌、铜顶、时钟、灯具和地理变换保留。实拍来源、照片估算尺寸、三轮纠错及五张保存后日夜检查图见[第六批档案](../../../../design/space/references/shanghai-landmarks.md#第六批江海关窗带与和平饭店上部立面)。

首轮发现和平饭店立面缺口、栏板形式错误及装饰过粗；第二轮改实心雕饰栏板、收细线条并调整石色；第三轮补齐退台连接面和江海关檐下背板。最终两栋日夜及钟下近景均已查看，候选图、保存日志和导出验证位于 `.tmp/png/bund-frontages/`。后台 CPU 14 线程、低优先级，没有操作桌面；临时检查舞台和灯光不保存、不导出。

| 检查 | 本批结果 |
| --- | --- |
| Blender 保存 | `shanghai.blend` 115,651,594 字节，修订 `bund-frontages-20260909`；前版 112,698,023 字节留为 `.blend1`；被修改网格有非导出 ARCHIVE 副本 |
| 网页导出 | 304,835,044 字节，SHA-256 `37ea78b9806886a0526f910acea4ec0501d3ae1ddefe3dd0d61f7a84fbf6c0a8`；比前批增加 3,124,608 字节，9 张本地纹理复用 |
| 标识与范围 | 603 个原有具名稳定 ID 全部保留，新增 8 个网格；江海关、和平饭店上界仍为 79.2 / 77 m，此数值是模型约束而非现场实测 |
| 新立面检查 | 85 条实际 GLB 射线通过：主窗、夹层窗、入口、石柱间墙体、三列格栅、和平饭店上部全部窗组、中央拱肩与两处朝上退台；首次命中部件和深度严格校验 |
| 既有细部检查 | 铜饰由 12 块更新为 21 块，铜饰/柱槽/铜顶检查共 71 条；环球开口 4 条、入口 11 条、凹廊 29 条、总会窗组 54 条继续通过 |
| 实际加载与绑定 | 533 网格、195 个夜景着色材质、95 组建筑属性、1 个时钟、1,200 个交通实例、12 艘船；金茂 88 层/51 网格及上海中心冠部保持，错误列表为空 |
| 石材与窗格 | 24 栋修订、72 个石材贴图/UV 网格通过；旧 `fittedWindows=693` 继续表示历史拟合记录，不是裁切后完整旧窗总数 |
| 代码与资源 | client typecheck、独立验证脚本 typecheck 通过；HTTP 清单 200 / `no-store`，HTTP 清单与实际 GLB 哈希和大小一致，9 张引用纹理全部存在 |
| 来源显示 | 中文实际 1264px、英文实际 484px 的 DOM 可见三栋原始链接、新立面说明及 2026-09-09 日期，无整页横向溢出；请求 390px 仍返回 484px，不计为小于 480px 验收 |
| 当前本地体积 | 25 份 `.blend` 合计 1,250,441,131 字节；25 份 GLB 合计 1,537,101,748 字节，均不含备份与外置纹理 |

本批数据验证来自新导出 GLB，WebRTC 已禁；无头环境 WebGL2 仍不可用，未完成网页 GPU 灯光、帧率或移动设备验收。Blender 夜间检查图仍有玻璃偏亮、铜顶欠曝，不能代表最终网页夜景。仍需继续江海关屋顶侧亭与其余格栅、和平饭店下部完整窗组、汇丰穹顶雕像和细雕、全组侧后立面、可靠尺寸及现场灯位。1:1 与电影级未通过。本批只本地提交脚本、来源、清单和文档，不 push，不配置 LFS、不上传重资产；保留其他 AI 的 WIP，未处理暂停的 GitHub Knip 问题。

## 2026-09-09 和平饭店临江窗带与底层拱窗

对照和平饭店实拍继续编辑现有上海工程，重建中央临江面七层共 63 扇窗、63 块竖向窗间饰板、两扇底层大拱窗、同心弧形与径向金属花格、浅方格饰纹。保留入口灯牌、门与雨棚、上部窗组及铜顶。照片来源、估算边界见[第七批参考档案](../../../../design/space/references/shanghai-landmarks.md#第七批和平饭店临江窗带与底层拱窗)。

完成三轮候选渲染：首轮发现上下窗带黑缝、入口上方旧窗与偏短饰板；第二轮清理旧窗、拉长饰板、收细框线并处理底部接缝；第三轮定位上部侧返面及顶部封口与墙皮相交，切除重叠面、重建连接条。保存后再次检查整栋日景（历史引用：`../.tmp/png/bund-peace-facade/saved-20-day.png`；当前路径不存在）、入口与花格（历史引用：`../.tmp/png/bund-peace-facade/saved-entrance-20-day-close.png`；当前路径不存在）和夜间窗带结构（历史引用：`../.tmp/png/bund-peace-facade/saved-20-night-close.png`；当前路径不存在），可见黑色矩形边线已消除。临时检查灯光与舞台不保存、不导出；后台低优先级、CPU 14 线程，没有操作用户桌面。

| 检查 | 本批结果 |
| --- | --- |
| Blender 保存 | `shanghai.blend` 117,358,098 字节，修订 `peace-riverfront-20260909`；前版 115,651,594 字节留为 `.blend1`，被修改网格保留非导出 ARCHIVE 副本 |
| 网页导出 | 307,041,008 字节，SHA-256 `fdcb344f9eaab55741d129530c4b2d965b4331103fb75d911ec2d94874213583`；增加 2,205,964 字节，9 张本地纹理复用 |
| 标识与范围 | 611 个原有具名稳定 ID 全保留，新增 4 个网格；裁切 2,836 个旧面，和平饭店上界保持 77 m，此为模型约束而非实测 |
| 新结构检查 | 实际 GLB 的 178 条射线全部通过：63 扇玻璃、63 块饰板、28 处窗带间石面、8 处下部接缝、8 处上部侧边及顶边补面、8 处拱窗玻璃与金属花格等；严格校验首次命中部件和深度，容差 0.025 m |
| 既有细部检查 | 环球开口 4 条、入口 11 条、凹廊 29 条、总会窗组 54 条、铜饰/柱槽/铜顶 71 条、上批立面 85 条全部通过 |
| 实际加载与绑定 | 537 网格、196 个夜景着色材质、95 组建筑属性、1 个时钟、1,200 个交通实例、12 艘船；金茂 88 层/51 网格、上海中心冠部保持，资源错误为空 |
| 石材与窗格 | 24 栋修订、73 个石材贴图/UV 网格通过；旧 `fittedWindows=693` 为历史拟合记录，不是剩余完整旧窗数量 |
| 代码与资源 | client typecheck 与独立验证脚本 typecheck 通过；HTTP 清单 200 / `no-store`，HTTP 清单、磁盘 GLB 的大小和哈希一致，9 张引用纹理存在 |
| 网页来源 | 中英文来源 DOM 均包含实拍链接、七层 63 扇窗说明与 2026-09-09 日期，无整页横向溢出；实际宽度 1264 / 484px，请求 390px 返回 484px，不计为小于 480px 验收 |
| 当前本地体积 | 25 份 `.blend` 合计 1,252,147,635 字节；25 份 GLB 合计 1,539,307,712 字节，不含备份与外置纹理 |

证据位于 `.tmp/png/bund-peace-facade/`，包含三轮候选、保存后渲染、保存日志、`runtime-verification.json`、`asset-verification.json` 和中英文来源 DOM 报告。使用既定安全无头浏览器且禁用 WebRTC；WebGL2 不可用，本批未完成网页 GPU 灯光、帧率或移动设备验收，也未重跑未修改的全部 25 场景。

夜间检查图仍有玻璃偏亮、铜顶欠曝；侧后立面、准确浮雕、可靠测绘尺寸和现场配光仍需完善，1:1 与电影级尚未通过。后续继续汇丰穹顶雕像与细雕、江海关屋顶侧亭和其余格栅、全组侧后立面及网页日夜近景，再处理分区和细节层级。本批只本地提交脚本、来源、清单及文档，不 push，不配置 LFS、不上传被忽略的 `.blend`、GLB 或纹理；保留其他 AI 的 WIP，未处理暂停的 GitHub Knip 问题。

## 2026-09-10 江海关屋顶侧亭与钟楼基座

本轮开始时磁盘主工程只有 495 个具名稳定 ID，此前精修仍在含 615 个 ID 的 `.blend1` 中。先分别保存 `pre-recovery-user.blend` 与 `pre-recovery-refined.blend` 到 `.tmp/png/bund-next/`，逐项比较共有对象变换，只有地面 `root/1` 的缩放改变；恢复精修源后保留该地面矩阵和用户 10 个 3D 视图设置。没有操作可见 Blender 窗口，用户无需打开软件。恢复证据为同目录 `source-comparison.json`、`recovery.json` 与日志，两份原始快照均保留。

在恢复后的源工程增量完成两处拱门侧亭、三角山花、壁柱、连续倒角檐口与齿饰，补五扇露台窗、平台和铁栏；清除钟楼基座两扇错误百叶，补两侧墩柱、九组饰框和托石。沿用本地九张纹理，保留已有四面时钟及灯具。实拍依据与三轮修正见[第八批参考档案](../../../../design/space/references/shanghai-landmarks.md#第八批江海关屋顶侧亭与钟楼基座)。

三轮候选逐张审阅，修正独立檐条转角断开、侧面法线和山花斜檐填面，并加深与旧亭体连接。保存后重新检查近景日景（历史引用：`../.tmp/png/bund-next/saved-13-day-close.png`；当前路径不存在）、整栋日景（历史引用：`../.tmp/png/bund-next/saved-wide-13-day.png`；当前路径不存在）和夜间结构（历史引用：`../.tmp/png/bund-next/saved-13-night-close.png`；当前路径不存在）。深处旧屋顶交接仍有暗缝，夜间钟楼基座存在生硬横向阴影，尚未通过完整视觉验收。后台渲染使用 CPU、14 线程和低优先级；临时舞台与灯光不保存、不导出。

| 检查 | 本批结果 |
| --- | --- |
| Blender 保存 | `shanghai.blend` 118,475,772 字节；修订 `customs-roof-20260910`，恢复后的 117,357,228 字节版本留为 `.blend1`；保存证据 `saved-author-roof.json` 与 `saved.log` |
| 标识与范围 | 原 615 个具名稳定 ID 全保留，新增 4 个网格；裁切 3,148 个旧面，原网格另有非导出 ARCHIVE；79.2 m 模型上界保留，不代表实测 |
| 网页导出 | 307,761,408 字节，SHA-256 `0963f6d17e2c6eff3ccad4c4ed5f7a6ca58cb0c105db8cc3b99b8e2c12e7e0f5`；较上批增加 720,400 字节 |
| 新结构检查 | 37 条实际 GLB 射线通过：双亭玻璃、拱肩、窗套、山花、转角与檐线，五扇露台窗、平台、钟楼墩柱、原百叶位置石面及九组饰框；首次命中部件与深度容差 0.025 m |
| 原有细部与运行 | 环球 4、入口 11、凹廊 29、总会窗组 54、铜饰/柱槽/铜顶 71、上部立面 85、和平饭店窗带 178 条射线均通过；541 网格、199 个夜景材质、95 组建筑属性、1 个时钟、1,200 交通实例及 12 艘船，资源错误为空 |
| 保留的楼栋 | 金茂 88 层/51 网格、上海中心冠部、24 栋外滩修订与 74 个石材贴图/UV 网格通过；`fittedWindows=693` 仍为历史记录 |
| 代码与资源 | client typecheck、验证脚本独立 typecheck、2 项打包测试及 Python 语法检查通过；首次 typecheck 遇开发服务器生成中的 validator，待页面编译结束后重跑通过；本地 HTTP 清单 200 / `no-store`，哈希和大小与磁盘一致，9 张纹理存在 |
| 来源与浏览器 | Playwright MCP 验证中英文来源链接与 2026-09-10 说明；两种语言实际 390px、文档宽 375px，无整页横向溢出；此次 WebGL2 可创建，但数据与射线检查不代表网页最终灯光、帧率或移动 GPU 验收 |
| 本地总量 | 25 份 `.blend` 合计 1,253,265,309 字节；25 份 GLB 合计 1,540,028,112 字节，不含备份和外置纹理 |

证据在 `.tmp/png/bund-next/`：候选及保存后渲染、`runtime-verification.json`、`asset-verification.json`、中英文 390px 来源截图和 DOM 报告。仅检查本轮变更的上海资源，未重跑其他 24 场景。后续继续屋顶深处接缝、钟面刻度、侧后立面与现场配光，再推进汇丰雕刻和整组立面；照片估算仍不能作为测绘 1:1 或电影级完成证明。本轮仅本地提交脚本、清单、来源和跟踪文档；LFS 与重资产上传仍暂缓，不 push，不处理暂停的 GitHub Knip 问题，保留其他 AI 的 WIP。
