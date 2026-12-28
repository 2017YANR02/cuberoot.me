# 西岸滨江标牌与夜景导视审计

审计日期为 2026-12-27。范围是当前工作区内西岸滨江、油罐、穹顶、艺术中心、龙腾大道和机坪导视模块。本文只记录缺口，不接入中央场景注册表，也不改变现有标牌数据。

## 已有且可直接复用

| 区域 | 现有文字 | 来源 | 夜间材质 |
| --- | --- | --- | --- |
| 油罐 5 临草坪立面 | `TANK 油罐艺术中心` | `space-xuhui-entrances.ts` | `light`，可见度已经足够 |
| 油罐入口花园 | `TANK`、`上海油罐艺术中心`、`SHANGHAI` | `space-xuhui-garden.ts` | `chalk`，偏日间字形 |
| 西岸穹顶 | `WEST BUND DOME`、`西岸穹顶艺术中心` | `space-xuhui-dome-bays.ts` | `beacon`，已有夜间高亮 |
| 西岸梦中心 | `GATE M`、`西岸梦中心`、楼号 | `space-xuhui-dome-mall-three.ts`、`space-xuhui-dome-mall-court.ts` | `light-box`，已有灯箱 |
| 星扬西岸中心 | `LUMINA`、`星扬西岸中心` | `space-xuhui-lumina-entries.ts` | `light`，已有发光字 |
| 龙腾大道 | `龙腾大道`、`LONGTENG AVE` | `space-xuhui-roadside.ts` | `reflector`，按交通标牌反光处理，不是自发光 |
| 徐汇滨江水岸指示牌 | `WEST BUND`、`徐汇滨江` | `space-xuhui-riverfront.ts` | `chalk`，偏日间字形 |
| 西岸美术馆 | `WEST BUND`、`MUSEUM`、`西岸美术馆` | `space-shanghai-west-museum-wings.ts` | `print`，依赖立面环境光 |
| 西岸艺术中心门廊 | `A`、`西岸艺术中心` | `space-shanghai-west-art-centre-gables.ts` | `underside`，依赖门廊照明 |

## 可见缺口

1. 当前独立模块只在油罐 5 的 stage 立面生成了 `TANK 油罐艺术中心`，没有发现油罐 1 至 4 同级的临草坪识别字。入口花园的三行字仍是 `chalk`，在雨夜或逆光机位里会退到背景。若影片需要远景识别，优先给入口花园的底板加一条很窄的暖白反射槽，保留字形和位置，不把整面墙做成发光广告。
2. 徐汇滨江两个水岸指示牌的 `WEST BUND` 和 `徐汇滨江` 也是 `chalk`。它们目前适合白天步行机位，夜景中只有红色 `signal` 顶条和周边灯具。可在牌面背后补低亮度的暖白边缘灯，保持 `chalk` 正面材质，避免远处出现过曝白板。
3. 西岸美术馆三行字使用 `print`，西岸艺术中心门廊两行字使用 `underside`。两处都没有独立字面发光层。建筑洗墙存在时可读，阴雨且低照度时容易丢失中文行。建议先复用现有立面洗墙，只有实拍确认仍不可读时，再为中文行增加窄幅 `light` 轮廓。
4. 机坪和机场通道的中英文牌已覆盖 `机坪入口`、`直升机坪`、`作业车辆出口`、`西岸美术馆`、`广场`、`慢行` 和 `紧急出口`。这些牌由 `wayfindingSign` 或 `warningPlacard` 生成，正面使用 `chalk` 或 `signal`。它们是安全导视，夜景应优先保持反光或受灯照亮，不应改成品牌式自发光。
5. 龙耀路和龙兰路只在交通灯牌参数中作为中文路名出现，龙腾大道有独立中英路牌。若镜头从西岸梦中心向南扫过道路，建议补同规格的 `龙耀路 / LONGYAO RD.` 和 `龙兰路 / LONGLAN RD.` 反向牌面。当前模块已有 `longyao`、`longlan` 文案，可以直接复用，仍不需要新增全局文案键。

## 夜景处理边界

- 现有 `beacon`、`light` 和 `light-box` 是真正的夜间发光材质。它们适合穹顶、油罐 5、星扬西岸中心和西岸梦中心。
- `reflector` 表示交通牌反光，不应当在夜景审图里误判为自发光缺失。
- `chalk`、`print` 和 `underside` 目前不会单独形成可见的字面光源。补光时只给背板或字边加窄带，避免把导视牌变成屏幕。
- 本审计没有改动 `space-shanghai-signs.ts`、`space-shanghai-inscriptions.json`、中央场景或 UI，也没有新增模块注册项。

## 建议接片顺序

1. 先验证油罐入口花园和两块水岸指示牌在雨夜机位的可读性。
2. 仍不足时只补局部暖白边缘灯，优先独立西岸模块，避免改共享材质。
3. 道路扫描镜头需要地名时复用 `longyao` 和 `longlan`，保持与 `LONGTENG AVE` 同一牌式。
