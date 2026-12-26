# Windows / macOS 宿主

`@cuberoot/desktop` 是同一份 Tauri 薄宿主，两端消费 `@cuberoot/app-ui`；系统窗口、BLE、认证、凭据与文件能力留在宿主。不要另建 Windows 或 macOS 产品页面。

先读[五端文档入口](../../../docs/product/apps/README.md)与[共享产品层](../../packages/app-ui/README.md)，再查本目录 `package.json`、`src/`、`src-tauri/` 的实现与权限。构建、签名、公证、安装和设备验收分平台记录在[路线图](../../../docs/product/apps/mobile-app-roadmap.md)。

命令从 `core/` 执行：`pnpm --filter @cuberoot/desktop typecheck` 验证宿主；`pnpm --filter @cuberoot/desktop build` 构建 Web 资产；`pnpm --filter @cuberoot/desktop tauri:build` 才构建原生应用。按实际变更选择检查，不把 Web 资产构建称为原生发行验收。发布前读[发布契约](../../../docs/contributing/release.md)。

Windows 商店采用 MSIX，入口为 `pnpm --filter @cuberoot/desktop store:check` / `build:store`；需要 Partner Center 真实包身份。配置、独立 Windows CI、未签名产物及会员支付边界见[上架基础](../../../docs/compliance/windows-store-submission.md)。官网 EXE 继续使用原发布流程。

## iPhone 和 iPad 触控板

官网下载的 Mac 版在 macOS 12 及以上提供「显示 → 触控板」。首次使用时允许「辅助功能」和局域网访问。在同一局域网内，打开魔方根的「工具 → 触控板」，选择电脑并核对两端配对码，或扫描 Mac 窗口中的限时二维码。用户可以在菜单栏或同一窗口暂停连接或忘记设备。Mac 最多记住八台设备，同一时间只允许一台控制。已配对的设备只在 Mac 端运行、未暂停且已解锁时恢复输入。

此版本只控制本机。原生接收器和工作台共用配对、重连与文字协议，网页无法发起配对或模拟输入。Mac App Store 的沙盒目标不编译接收器，也不显示该菜单。手机和平板使用同一个 iOS App 目标。确认输入的文字保留在移动端，新输入的内容复制到电脑剪贴板。仅当当前窗口含有获得焦点、可编辑且非密码的输入框时自动请求粘贴。

## Mac App Store

Mac App Store 和 Microsoft Store 分别使用[商店截图清单](../../../docs/compliance/app-store-screenshots/README.md)中的 Mac 和 Windows 组。Windows 送审另核对原始界面与配文要求。

Mac App Store 与 iOS 使用同一 App Store Connect 记录。商店构建走 `pnpm --filter @cuberoot/desktop build:mac-app-store`，使用 `me.cuberoot.app` 和 App Sandbox。本机需安装两个 macOS Rust 目标，`aarch64-apple-darwin` 和 `x86_64-apple-darwin`。官网桌面构建继续使用 `me.cuberoot.desktop`。商店首版沿用 iOS 已有的 AI 与在线内容限制，会员页使用 Apple 渠道视图。

1. 用 `pnpm --filter @cuberoot/desktop build:mac-app-store` 生成通用 `.app`，打包这一步跳过本地正式签名。
2. 用 `pnpm --filter @cuberoot/desktop build:mac-app-store-package --app "$MAC_APP" --dir "$RELEASE_DIR"` 打包。传入 `.app` 和尚未创建的发行目录，均使用绝对路径。构建如使用 APNs 生成的签名权限，打包时加 `--entitlements` 并传入构建用的同一份 plist。脚本在原包副本上准备 Xcode 归档，由 Apple 云签应用和安装包。导出后核对两层签名、沙盒权限、版本和构建号，将 `.pkg` 和校验记录保存在发行目录。[Apple 云端签名](https://developer.apple.com/videos/play/wwdc2021/10204/)
3. 用 `node scripts/apple-asc.mjs --profile CubeRoot builds upload --app 6816632957 --pkg "$RELEASE_DIR/CubeRoot.pkg" --version <版本> --build-number <构建号> --wait` 上传。版本和构建号取自发行目录的 `release.json`。关联 `MAC_OS` 版本草稿，按实际加密算法和发售地区填写加密出口信息，核对 Mac 截图及资料，再从 `core/` 用 `node scripts/apple-review.mjs --platform MAC_OS --version <版本> --build-number <构建号> --profile CubeRoot` 预检，获授权时加 `--confirm` 正式送审。[Apple 加密出口说明](https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption/)

### macOS 订阅与沙盒构建

Mac App Store 版复用 `me.cuberoot.app` 下的个人会员订阅组 `22424056` 和自动续费月卡、年卡。现有账号权益和服务端验单可跨 iOS 与 macOS 使用。两项商品首次随 iOS 1.0.2 送审，待商品批准后供正式销售。Mac 端可以先进行开发和沙盒验收，支持内购的 Mac 新版本走独立审核。[Apple 商品跨平台配置](https://developer.apple.com/help/app-store-connect/configure-in-app-purchase-settings/overview-for-configuring-in-app-purchases/) · [当前进度](../../../docs/product/apps/mobile-app-roadmap.md#2026-11-24-mac-app-store-订阅接入)

- **原生入口**。Mac App Store 构建沿用「我的」和 `InstalledAppHost.appleMembership`。Swift StoreKit 2 负责商品、购买、恢复、交易更新和管理订阅。Rust 命令要求 macOS、`mac-app-store` 编译特性与主窗口。Mac 和 iOS 共享账号校验及服务端验签流程，验单成功后才调用 `finish()`。嵌入页只收到商品和操作结果。
- **系统兼容**。购买与 `AppStore.sync()` 从 macOS 12 开放。macOS 15.2 及以上使用 `purchase(confirmIn: NSWindow, …)`。订阅管理打开 [Apple 订阅入口](https://apps.apple.com/account/subscriptions)。
- **沙盒**。使用已在 Apple 开发者账户注册的 Mac 和匹配 `me.cuberoot.app` 的 `MAC_APP_DEVELOPMENT` 描述文件。专用构建要求 macOS 13 及以上、Apple Development 签名和嵌入的开发描述文件。它使用独立的 CubeRoot 钥匙串会话、后端 Sandbox 路由与测试账号白名单，并只接受已验证的 Apple Sandbox 交易。正式商店构建使用上节命令。[Apple 沙盒测试说明](https://developer.apple.com/documentation/StoreKit/testing-in-app-purchases-with-sandbox)

在 `core/` 运行以下命令。将变量值设为本机 Mac 开发描述文件的绝对路径。

```sh
mac_iap_profile=/absolute/path/to/Mac-Development.provisionprofile
mac_iap_config="$(node -e 'console.log(JSON.stringify({bundle:{macOS:{files:{"embedded.provisionprofile":process.argv[1]}}}}))' "$mac_iap_profile")"
pnpm --filter @cuberoot/desktop build:mac-iap-sandbox --config "$mac_iap_config"
```

打开生成的 `CubeRoot Sandbox.app`，用白名单中的 CubeRoot 测试账号进入「我的 → 订阅会员」。先核对月卡、年卡和本地化价格。Apple 首次要求登录时使用 Sandbox Apple Account，确认系统显示 Sandbox 测试环境后再确认购买。两项商品分别核对 Apple 交易、CubeRoot 权益和恢复后到期时间，另验收切换 CubeRoot 账号后原交易归属及同账号 iOS ↔ Mac 恢复。

## Windows 发布工作

等待公司核验时，可从 `core/` 运行 `pnpm --filter @cuberoot/desktop store:materials --online`，检查公开链接/套餐并导出双语商店草稿、审核备注及空白身份模板；不加 `--online` 则仅离线准备。源文件在 `store/`，产物在 `.local-data/windows-store/materials-<unique>/`；它不生成 Windows 截图、正式身份或安装包，也不上传商店。`store:materials:check` 只校验不写文件。

## 桌面系统消息

桌面宿主复用 App 的账号消息箱、设备绑定、退出撤销与点击校验。WNS 或 APNs 将横幅交给操作系统，用户点击后回到登录账号的消息列表。实际配置的 provider 必须与构建渠道和签名一致。

- macOS 在 Apple Developer 为商店包 `me.cuberoot.app` 或官网包 `me.cuberoot.desktop` 启用 Push Notifications 后，取得匹配的 Mac 描述文件。用 `node scripts/macos-push-config.ts store /path/to/profile`（官网版传 `direct`）生成本次签名构建的额外 `--config` 值。脚本从描述文件取实际 APNs 环境，并保留该渠道已有 entitlements。安装后用 `codesign -d --entitlements :- /path/to/CubeRoot.app` 核对 `com.apple.developer.aps-environment`。[Apple 帐号与 APNs 注册说明](https://developer.apple.com/documentation/usernotifications/registering-your-app-with-apns)
- Windows 关闭进程后的接收使用有包身份的 MSIX。先配置 Windows App Runtime 1.8（含 push 所需的 Singleton 包），并完成微软的 PFN 与 Entra 应用映射。构建环境提供 `WINDOWS_PUSH_APP_ID`（Entra Application/client ID），`WINDOWS_PUSH_REMOTE_ID`（WNS 通道的 Entra remote GUID），`WINDOWS_APP_SDK_METADATA`（Microsoft.WindowsAppSDK.Foundation 1.8 NuGet 包的 metadata 目录）和 Windows SDK 的 `cppwinrt.exe`（可用 `CPPWINRT_EXE` 指定路径）。原有 `build:store` 会生成 Windows App Runtime 依赖和推送 COM 类声明；凭据仍由服务端保存。官网无包身份的 EXE 未接入关闭进程后的系统推送。[微软 WNS 桌面注册与后台送达要求](https://learn.microsoft.com/en-us/windows/apps/develop/notifications/push-notifications/push-quickstart)
