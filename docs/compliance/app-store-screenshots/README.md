# CubeRoot 商店截图

iOS 另有 [2027-01-02 iPhone Duo 增补清单](2027-01-02/manifest.csv)和 [SHA-256](2027-01-02/SHA256SUMS)。使用独立的 `APP_IPHONE_DUO` 组，每种语言 5 张 2007 × 2853 RGB PNG。依次为半折计时、合拢横竖屏、展开公式库、比赛和教程。普通 iPhone 图组继续保留。各形态共用 Duo 组，参见[苹果截图规范](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)。[1.0.12 后台核对记录](../mobile-store-submission.md#2027-01-02-ios-1012-补充-iphone-duo-截图北京时间)。

下次提审、更新商店页面或发布时，优先使用 [2026-12-26 双语截图](2026-12-26/)。9 组共 120 张 PNG 已随 Git 保存。该批次交接时尚未上传。历史版本的上传记录只适用于对应版本。

## 找到本次要用的图片

从 [manifest.csv](2026-12-26/manifest.csv) 按 `platform` 和 `locale` 选出一组，按 `order` 升序取图。`file` 相对于清单所在目录。简体中文用 `zh-Hans`，英语用 `en-US`。后台语言代码以实际条目为准，例如 Windows 的 `zh-CN` 对应 `zh-Hans`。仅处理本次授权的渠道和语言。

| 商店和设备 | 目录 | 每种语言 | 宽 × 高（像素） |
| --- | --- | ---: | ---: |
| App Store，iPhone | [iPhone](2026-12-26/iPhone/) | 8 | 1320 × 2868 |
| App Store，13 英寸 iPad 竖屏 | [iPad](2026-12-26/iPad/) | 8 | 2064 × 2752 |
| App Store，Apple Watch 原始截图 | [Watch](2026-12-26/Watch/) | 4 | 422 × 514 |
| Mac App Store | [Mac](2026-12-26/Mac/) | 7 | 2560 × 1600 |
| Google Play 手机 | [Android](2026-12-26/Android/) | 8 | 1296 × 2592 |
| 国内 Android 通用版 | [Android-CN](2026-12-26/Android-CN/) | 5 | 1080 × 1920 |
| 华为应用市场，Android | [Huawei-Android](2026-12-26/Huawei-Android/) | 5 | 450 × 800 |
| 华为应用市场，原生鸿蒙 | [HarmonyOS](2026-12-26/HarmonyOS/) | 8 | 1296 × 2592 |
| Microsoft Store，Windows | [Windows](2026-12-26/Windows/) | 7 | 2160 × 1350 |

可在仓库根目录离线核对文件完整性，下面的例子列出原生鸿蒙中文组。上传时直接使用仓库中的 PNG，无需寻找拍摄电脑或解压本地素材包。

```sh
cd docs/compliance/app-store-screenshots/2026-12-26
shasum -a 256 -c SHA256SUMS
printf '%s\n' HarmonyOS/zh-Hans/*.png
```

## 核对内容和顺序

- 八张版依次为 WCA 比赛真题计时、逐手复盘、分段分析、WCA 统计、公式库总览、赛历、拟真竞速魔方、三阶教程。第 4 张的「74 项统计」等数字在提审时与实际功能核对。第 5 张保留公式库总览，第 7 张展示自研引擎和可选型号。
- Mac 和 Windows 依次使用八张版的 1、3、4、5、6、7、8，文件已重新编号为 01–07。Windows 首图已按 16∶10 重拍。配文见 [Windows 文案](../../../core/apps/desktop/store/listing.json)，按[该渠道的截图复核要求](../windows-store-submission.md#审核备注截图与候选包证据)区分宣传设计与原始界面。
- 国内 Android 和华为 Android 依次使用八张版的 1、2、4、5、7，已编号为 01–05。原生鸿蒙单独选八张版。不要混用三个目录。
- Apple Watch 依次为三阶计时、二阶打乱预览、单次分析、三维魔方。前两张已用新版重拍。只用 `Watch` 目录的四张原图。iPad 本轮为竖屏，不混入旧横屏。
- 鸿蒙第 7 张来自临时测试包的模拟器实拍。正式应用修复见 `3cd58a8bcf`，仅在鸿蒙宿主恢复 WebGL 视口。已用正式包名、release 模式的未签名 HAP 在 nova 16 Pro 模拟器验证基础魔方、GAN 16 UI、面板缩放、转层、回放和计时页 3D 预览。真机尚未验证。提审时确认候选包包含修复，在真机复核型号与显示效果。

## 提审时执行

1. 先回读目标应用、版本、现有截图、语言、设备槽位和编辑状态。按当次授权更新可编辑版本。遇到审核中的版本，不为换图自行撤审。仅发布已有获批版本时，先确认素材是否还能修改。
2. 按上表核对后台当时接受的尺寸、数量、语言、方向、配文和实拍要求。对照候选包检查功能、品牌和示例数据，尤其是手表二阶预览、统计数量与拟真魔方。若有出入，只重拍或调整受影响的图片，再更新清单和校验值。保留原有商店素材及顺序记录，避免误删其他设备或语言的图片。
3. 上传后逐语言、逐设备回读处理状态、数量、首图、顺序和裁切。记录渠道、版本、构建号、使用的素材目录和未处理项。按[商店送审和发布规则](../README.md)分别确认提审、审核和上线状态。商店宣传截图、权限证明、IAP 审核图和 Google Play 置顶大图各有用途，不能相互代用。

## 本地留档与旧版

Mac mini 项目内的 `.local-data/store-20261226/all-v3/index.html` 可预览整套设计，`CubeRoot-Store-v3.zip` 同时含预览材料。只有其 `masters/` 与本批次 PNG 对应。`watch-preview/` 的 8 张手表宣传图、`web-option/` 的 2 张网页候选图、缩略图和旧预览均不在上传清单内。原始拍摄文件在同目录的 `raw/`。鸿蒙问题复现及正式包验证记录分别在 `.local-data/store-20261226/harmony-diagnostic/index.html` 和 `.local-data/store-20261226/harmony-app-check/index.html`。

[2026-11-23](2026-11-23/) 与 [2026-12-03](2026-12-03/) 目录供历史核对。下次更新截图从本页当前批次开始。换批次时同步更新本页入口、渠道说明、对应配文及校验值。
