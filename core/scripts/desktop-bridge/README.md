# CubeRoot Dev 文件传输

完整工作台的界面和 Mac 共享文件夹传输在 ../file-transfers.swift，由「安装 CubeRoot Dev.command」与 ../desktop-devices.swift 一同编译。分享版用同一组件和单独的 SwiftUI 入口，构建时用 SHARE 隔离个人桥接与传输记录。运行 zsh core/scripts/build-share.command 绝对输出目录（须为已存在的空目录），在生成的 App 旁附上分享版使用说明和拖放自测页面。该构建只使用本地签名，未公证，不含内部工作台。

本目录的桥接代码仅供原有专用有线工作站维护，依赖已部署的 CubeRoot Display、当前用户的 SSH 别名和已配置的 Mac mini SMB 环境。不要把这里的连接设置和程序打包给客户。安装器会重启本机服务，必须先确认没有传输、投屏或跨屏指针活动。修改前备份两端现有版本。

Windows 接收器仍是原本的桌面联动程序，须在 .NET Framework 4.x 下以 /reference:System.IO.Compression.dll /target:winexe /optimize+ /codepage:65001 编译 CubeRootCross.cs。先在已配对的 Windows 上备份、验证并更新原 CubeRootCross 登录任务使用的二进制，保持普通用户交互会话。Mac 端 install-agent.py 只适用于已有 Display.app 的工作站。不要单独升级任一端的传输协议。

### 第三屏与 Mini 的快速切换

Pro 的安装器通过 build-display.sh 编译 FastDisplay，依赖 Homebrew 的 jpeg-turbo 和 libdeflate。保留原有 CubeRoot Display.app 的签名。按需模式使用单路连接。快速模式配套更新工作台、agent.py、FastDisplay、Windows 接收器和 Mini 的签名程序。Windows 的 .Mini 管道沿用当前用户的访问控制，只在选中 Mini 且获授权时回传前台键鼠。旧接收器仅显示画面。

切到 Mini 时，工作台同时持有 standby.lock 和 project.lock。主通道的模式 12 关闭第三屏输入，并让接收器通知 Mini 发完整帧。收到绘制回执、确认虚拟屏已移除后才能启用 Mini 键鼠。Mini 视频通道经 mini-input 协商后，10 表示只看，11 表示允许前台键鼠。两者都带 Mini 光标。切回时先释放鼠标，再激活预备进程创建的第三屏。仅持有 project.lock 时仍独占投屏，禁止反向共享和第三屏同时运行。检查两次往返，确认待命时能关掉开关、断开后不会保留隐形桌面。last-mini、last-third 和 last-pointer 分别记录最近的画面回执或指针通道就绪耗时，不记录屏幕或按键内容。

Windows 端解码、拼接、显示都必须指定像素源矩形和目标矩形。DrawImageUnscaled 会依据图像的 DPI 改变实际绘制尺寸。Mini 的 72 DPI JPEG 和无损 PNG 可能带有不同的 DPI。升级后用四角和分块边界带标记的图验证 1080p 及非 16∶9 窗口。连接目录的 display.txt 只记录最近一次首帧的画布、屏幕、窗口、客户区和绘制范围。

文件夹在内部用 ZIP 传输，路径逐段验证，目标写入隐藏临时副本再改名。仅接受本次拖动建立的一次性文件标识。传输状态和暂停控制通过当前用户 Application Support 中的 Transfers 目录协调。其中包含本地文件路径，请勿一同分发。
