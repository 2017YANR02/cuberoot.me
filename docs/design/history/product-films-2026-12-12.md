# 魔方根三支产品宣传片制作记录

2026-12-11 至 12 日制作。下表记录本轮交付版，目录相对 Mac mini 上的仓库根目录。Git 只保存这份记录和索引，影片、素材与可编辑工程留在本地。

| 产品与片名 | 时长 | 本地目录 | 主要画面 |
| --- | --- | --- | --- |
| [视频复盘](../../product/recon/video-recon-submit-tracker.md)《每一步》 | 23.5 秒 | `.local-data/video-recon-film-03/` | 从 2.939 秒的比赛实拍切入，展示识别出的 44 步。用四分之一倍速对照手部动作、实况魔方和步骤高亮，再演示合成 MP4。 |
| [拍照查公式](../../product/cubing/cube-photo-lookup.md)《一拍即得》 | 30 秒 | `.local-data/photo-lookup-film-04/` | 一张三阶照片返回 OLL、CMLL、COLL、ZBLL 四类结果。选中 ZBLL S-F4 演示复原，接二阶 EG-1 S+2 和四阶 PPLL Ca。 |
| [魔方根模拟器](../sim-realistic-puzzle-sources.md)《机械律动》 | 28 秒 | `.local-data/mechanics-film-02/` | 12 款模型展示转层与拆解。魔表从四针切到九针联动，三阶连做 `R U R' U'` 后展开、合拢。片尾用「魔方根模拟器」。 |

## 制作与核对

三支片均取用 CubeRootJS 的拟真模型，用 Swift、Metal 和 FFmpeg 渲染合成，横竖版分别构图。中文标题用宋体 Songti SC，公式沿用网站复盘的 Roboto Mono 500 和直撇号（U+0027）。配乐与转动拟音按镜头节奏编写。

- **视频复盘**用两段实际复盘的转动和时间数据驱动画面，两次回放均核对了最终六面。2.939 秒是现场计时器读数，分段用时按识别出的动作计算。原片在 `~/Documents/Sync/test/video-recon/`。
- **拍照查公式**用 Blender 将同一个三阶状态置于日光书桌、暖灯、冷光计时垫和夜间键盘四个场景。前三张由 YOLO 辅助识别，夜间照片由 CV 直接命中，四张均返回同一组公式。检测框、点位和网格取自实际识别记录。片中 **92.8%** 来自另一次[离线评测](../../../core/scripts/cube-photo-eval/README.md)。40 组状态各用 8 种光照。对 320 张合成图逐张验证指定类别返回的第一条公式，297 张通过。该数字仅适用于这批样本，明细见 `制作工程/hybrid/study.json`。
- **模拟器**让金字塔、斜转、Square-1、五魔方和 FTO 沿各自转轴完成一步，再从转后位置拆开。转层动画见 `制作工程/turns.py` 和 `制作工程/mechanics.py`。Blender 文件保留独立的分件检查场景。

## 查找与续改

各目录的 `成片/` 收录横竖版 4K 60 fps MP4、封面和纯配乐 WAV，`成片/轻量版/` 收录 1080p 预览。12 份视频均已完整解码核对。续改先看各自的 `制作说明.md`，再进入 `制作工程/`。

视频复盘用 `review.sh` 预览，`finish-revision.sh` 会复用第二版音轨，需保留同级的 `video-recon-film-02/`。另外两片各附 `镜头清单.md` 和制作工程 ZIP，可在解压副本中用 `bash replay.sh proof` 查看分镜。对外发布前另行核对实拍素材、出镜人物和字体的宣传用途授权。
