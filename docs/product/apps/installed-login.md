# CubeRoot 安装端登录配置与验收

2026-12-22 本地接入。网站应用与原生移动应用使用各自的授权配置。已有网站凭据、小程序凭据、微信支付和支付宝支付配置原样保留。以下项目先核对现有应用，缺少时再创建。本文不记录密钥。

## 已登录 App 绑定第三方账号

从「我的」绑定 WCA，或在「账号与安全」选择第三方账号。原生授权和登录共用平台能力，绑定接口只向当前账号添加已验证身份。用户取消后停止，设备没有相应能力时才打开浏览器。

浏览器中的 CubeRoot 提示跟随发起请求的 App 语言。第三方授权成功后，支持自动返回的 App 会尝试直接打开确认框。若浏览器拦截唤起，点「返回 CubeRoot」。在 App 内核对第三方身份和目标账号，再点「确认绑定」。Google 网页授权需要先点击按钮打开选择窗口。未声明回执支持的旧客户端仍需在网页核对目标账号并点「继续」。

自动返回只使用允许的 App 地址，携带一次性回执，不携带第三方令牌、网站会话或 App 私有凭据。只有发起账号同时持有 App 私有凭据和本次回执，才能读取待绑定身份并确认。浏览器已有的 CubeRoot 登录状态保持不变。App 私有确认凭据只保留在内存，10 分钟内单次有效。App 被系统回收、切换账号或请求失效时，从 App 重新发起。

## 开放平台待办

| 平台 | 要办理的事项 | 配置完成的标志 |
| --- | --- | --- |
| [微信开放平台](https://open.weixin.qq.com/) | 在已有网站应用和小程序所在的开放平台账号下，核对移动应用及微信登录权限。登记 iOS、Android 和鸿蒙信息，按平台允许的包名和签名分别处理 | 同一微信在网站、小程序、移动应用返回同一 UnionID。各端可取得移动应用 AppID 和 AppSecret |
| [Google Auth Platform](https://console.cloud.google.com/auth/clients?project=project-f1300a56-30f8-42e7-8ca) | 在项目号 `610247022671` 内已创建 OAuth 客户端 CubeRoot iOS，Bundle ID 填 `me.cuberoot.app`，Team ID 填 `R25HL7AXXK` | 公开 Client ID 和回调 Scheme 已内置于 iOS Info.plist。保留现有 Web 客户端作为服务端受众。Android 各证书注册见 [Mobile README](../../../core/apps/mobile/README.md#android-oauth-registrations) |
| [Apple Developer](https://developer.apple.com/account/resources/identifiers/list) | 核对 `me.cuberoot.app` 的 Sign in with Apple、Associated Domains、Mac App Store 配置和签名描述文件。保留现有网站 Services ID 与主 App 的关联 | iOS 签名包有 Apple 登录和关联域名，Mac App Store 包有 Apple 登录，旧用户在各端回到相同账号 |
| [抖音移动应用](https://developer.open-douyin.com/mobileapp/awgb1xioj8gdihjx/indexpage) | 上海魔方根科技有限公司「魔方根」已登记 iOS、官网 Android 和华为 Android。基础资料已送审，未开启自动上线。移动应用的 `user_info` 和同主体识别已开通 | 核实网站应用主体与权限，用同一测试账号确认网站和移动端返回相同 AlliedID、登录后 UID 一致，再启用生产配置 |
| [支付宝开放平台](https://open.alipay.com/) | 现有网页登录授权保持不变，仅在回调失败时检查登记地址和权限 | 回调为 `https://cuberoot.me/auth/social/callback`。允许从浏览器继续，手机唤起失败有网页入口 |
| WCA、QQ、微软、华为账号、运营商 | WCA 沿用网站 OAuth。QQ 沿用关闭配置。没有新增微软、华为账号或本机号码一键登录 | 不需要新建客户端 |

### 抖音登录交接

- [开发设置](https://developer.open-douyin.com/mobileapp/awgb1xioj8gdihjx/setting/develop-info?tabType=platform)中三端共用公开 Client Key `awgb1xioj8gdihjx`。iOS 用该值配置 `DOUYIN_MOBILE_IOS_ID` 和 URL Scheme。官网 Android 和华为 Android 登记的证书 MD5 均为 `f2bf2974bb8b450305154a07df54ecd7`。Play 和调试签名未登记，继续走浏览器。
- 网站登录使用 `aw3x3fstoo4tx97m`。创建移动应用的账号下未列出该网站应用，不能据此判断主体相同或不同。网页回调保留 `https://cuberoot.me/auth/social/callback/` 的末尾斜杠。测试时先核实网站应用的归属及同主体权限，避免把两个账号错误关联。

### 平台登记值

- iOS 和 iPadOS 共用 `me.cuberoot.app`。微信 Universal Link 使用 `https://cuberoot.me/auth/wechat/ios/`，保留末尾斜杠。Associated Domains 使用 `applinks:cuberoot.me` 和 `webcredentials:cuberoot.me`。Apple 的应用标识为 `R25HL7AXXK.me.cuberoot.app`。
- 官网 Android 和 Play 包名都是 `me.cuberoot.app`。华为 Android 包名为 `me.cuberoot.app.huawei`。调试包是 `me.cuberoot.app.debug`。分别按最终分发证书登记。Play 可能有多套签名，使用 [Play 签名证书](https://play.google.com/console/u/1/developers/6323828446405834634/app/4976362312165645983/keymanagement)，不能用上传证书代替。某渠道的包名或证书未获支持时，保持该渠道浏览器登录。
- 鸿蒙正式 bundleName 为 `me.cuberoot.app`，Ability 为 `EntryAbility`。开发版 `me.cuberoot.app.dev` 不代表正式版。微信后台如要求 App ID、指纹或其他签名信息，以实际鸿蒙签名资料为准。
- Mac App Store 使用 `me.cuberoot.app`。官网 macOS 和 Windows 使用已有浏览器授权，不需要另建第三方应用。

## 配置交接

只需要在平台取得对应的公开 ID 和服务端密钥。密钥不发聊天，不进入 Git、App、网页、日志或构建参数。如需本地留存，只放项目根目录已忽略的 `.password.md`。生产环境由服务端单独注入。

| API 环境变量前缀 | 对应平台 |
| --- | --- |
| `WECHAT_MOBILE_IOS`、`WECHAT_MOBILE_ANDROID`、`WECHAT_MOBILE_HUAWEI`、`WECHAT_MOBILE_HARMONY` | 微信 iOS、Android 通用、华为 Android、鸿蒙 |
| `DOUYIN_MOBILE_IOS`、`DOUYIN_MOBILE_ANDROID`、`DOUYIN_MOBILE_HUAWEI` | 抖音 iOS、Android 通用、华为 Android |

每个前缀分别追加 `_ID` 和 `_SECRET`。微信填移动应用 AppID 和 AppSecret，抖音填移动应用 Client Key 和 Client Secret。后台允许多端共用同一移动应用时，对应变量可使用同一组值。网站应用的 ID 不得当成移动端 ID。只有服务端成对配置后才返回公开 ID。抖音未取得 AlliedID、微信未取得 UnionID 时停止本次原生登录，避免用单应用 OpenID 创建重复账号。

## 构建与上线

1. 先更新 API 和网站。检查 `/v1/auth/providers` 的 `nativeSocial` 和 `https://cuberoot.me/.well-known/apple-app-site-association`。后者应无重定向、返回 JSON，内容只允许指定微信回跳路径和本站密码关联。上线前让浏览器回退保持可用。
2. iOS 默认使用 CubeRoot iOS，切换客户端时才传 `GOOGLE_IOS_CLIENT_ID`。微信和抖音按需提供公开值 `WECHAT_MOBILE_IOS_ID`、`DOUYIN_MOBILE_IOS_ID`。从项目根目录执行 `python3 core/apps/mobile/scripts/prepare-ios-login.py`，将打印出的路径通过 `-xcconfig` 传给该次 App 的 xcodebuild。每次构建重新生成，勿修改原始 Info.plist。Google 反向 URL Scheme 自动生成。配置微信或抖音时实际设备构建同时链接两款 SDK，只有配置匹配的渠道能发起登录。模拟器不加载这两款库。微信和抖音未配置时走浏览器回退。
3. Android 在已登记的发行渠道构建时添加 Gradle 参数 `-PnativeSocialLogin=true`。此选项同时编入微信和抖音 SDK。未登记的渠道保持默认关闭。官网与 Play 共用服务端 Android 配置，若签名兼容性不同，按渠道分别选择构建参数。
4. 鸿蒙执行 ohpm 安装依赖，重建共享网页资源后再构建正式签名 HAP。macOS 使用已有 `mac-app-store` feature 和商店签名流程。五端均须使用最新共享网页资源重新打包。
5. 核对最终包的 SDK 清单、隐私声明、签名权限和自动初始化行为，未授权前不触发第三方登录。开发包、商店包和真实账号验收分别记录。

## 最少验收项目

- 浏览器已有 A，App 发起第三方登录时选择 WCA 或其他 B。可确认使用 A，或明确退出网页账号后换号。确认前、授权中和返回时切换账号，错误账号不得获得 App 会话或完成绑定。
- 已绑定、未知身份验证旧号、明确创建、冲突拒绝、取消、重试、过期、重复回调、切换登录方式后旧回调、冷启动与后台恢复分别检查。原生 SDK 请求在进程被回收后需要重新发起。
- 同一账号分别从手机、桌面、网站、小程序登录，检查 UID、会员和已有数据。微信未安装、缺少 Google 服务、支付宝未安装和支付宝跨浏览器回调均需单测。检查浏览器未登录和已登录其他账号两种情况。绑定必须由发起请求的 App 账号确认，浏览器会话不能被替换。
- 检查短信和邮箱验证码建议、密码管理器保存和再次填入、退出和重启。系统是否显示建议取决于系统权限、平台和用户设置。

参考 [Google iOS 接入](https://developers.google.com/identity/sign-in/ios/start-integrating)、[抖音 Android 授权](https://developer.open-douyin.com/docs/resource/zh-CN/dop/develop/sdk/mobile-app/permission/android/permission-develop-guide)、[抖音 iOS 授权](https://developer.open-douyin.com/docs/resource/zh-CN/dop/develop/sdk/mobile-app/permission/ios/permission-develop-guide)、[抖音同主体识别](https://developer.open-douyin.com/forum/bulletin/post/66cc335a35b300bc8853e910)和 [Apple 对 Developer ID 的说明](https://developer.apple.com/forums/thread/793244)。
