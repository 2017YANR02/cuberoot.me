# CubeRoot Dev 文件传输

完整工作台的界面和 Mac 共享文件夹传输在 ../file-transfers.swift，由「安装 CubeRoot Dev.command」与 ../desktop-devices.swift 一同编译。分享版用同一组件和单独的 SwiftUI 入口，构建时用 SHARE 隔离个人桥接与传输记录。运行 zsh core/scripts/build-share.command 绝对输出目录（须为已存在的空目录），在生成的 App 旁附上分享版使用说明和拖放自测页面。该构建只使用本地签名，未公证，不含内部工作台。

本目录的桥接代码仅供原有专用有线工作站维护，依赖已部署的 CubeRoot Display、当前用户的 SSH 别名和已配置的 Mac mini SMB 环境。不要把这里的连接设置和程序打包给客户。安装器会重启本机服务，必须先确认没有传输、投屏或跨屏指针活动。修改前备份两端现有版本。

Windows 接收器仍是原本的桌面联动程序，须在 .NET Framework 4.x 下以 /reference:System.IO.Compression.dll /target:winexe /optimize+ /codepage:65001 编译 CubeRootCross.cs。先在已配对的 Windows 上备份、验证并更新原 CubeRootCross 登录任务使用的二进制，保持普通用户交互会话。Mac 端 install-agent.py 只适用于已有 Display.app 的工作站。不要单独升级任一端的传输协议。

文件夹在内部用 ZIP 传输，路径逐段验证，目标写入隐藏临时副本再改名。仅接受本次拖动建立的一次性文件标识。传输状态和暂停控制通过当前用户 Application Support 中的 Transfers 目录协调。其中包含本地文件路径，请勿一同分发。
