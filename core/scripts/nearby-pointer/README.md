# CubeRoot 跨屏控制

打开 CubeRoot Dev 的「屏幕共享 → 屏幕 → 跨屏控制」，看到「正在等待连接」后保持面板打开。若已停止等待或已有连接，点「添加电脑」。另一台电脑打开 Windows 小程序，或在同一版 CubeRoot Dev 中选择「允许控制这台 Mac」。输入控制方的局域网 IPv4 地址。双方核对六位码后，接收方允许本次操作，控制方再确认并选择方向。每次配对请求有效两分钟。超时可重新点连接。关闭面板或点「停止等待」会停止接收新请求，不影响已连接的电脑。

每条外边可分配一台电脑，最多四台。鼠标移过边缘进入对方主屏，沿原边返回。键盘、文件、剪贴板和画面都不传输。控制方按 Control + Esc 可断开所有连接。接收方点停止或关闭窗口可退出。不自动重连。

Windows 窗口最上方显示本机局域网 IPv4 地址。打开时优先显示 Wi-Fi 地址，填写 Mac 地址后优先显示系统为该目标选择的网卡地址。连接失败时，可直接截取包含双方地址和错误信息的窗口。

网络需要能从接收方访问控制方的 TCP 48736。无线客户端隔离可能阻止同一 Wi-Fi 上的两台电脑互通。程序不负责转发。

## Windows x64 本地构建

在本目录执行以下命令。打包时附上 Go、x/crypto 和 x/sys 的许可证。不要打包工作站配置。

```sh
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath -ldflags="-H=windowsgui" -o "$TMPDIR/CubeRootPointer.exe" .
```

控制方与 Mac 接收方见 ../workspace-routing/NearbyPointer.swift。协议复用 TrackpadChannel 的临时会话，使用独立的 CubeRootPointer1 标识，不接受触控板的恢复凭据或文字输入消息。
