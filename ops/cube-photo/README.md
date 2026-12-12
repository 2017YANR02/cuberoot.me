# 拍照查公式的云端检测

网站在用户点按「云端增强」时调用 `POST https://api.cuberoot.me/v1/alg/photo/detect`。每张照片都需单独点按。普通识别和本地增强不调用此接口。状态恢复和公式验解见[拍照查公式](../../docs/product/cubing/cube-photo-lookup.md)。

## 接口

- 请求体为单帧 WebP、JPEG 或 PNG 二进制，使用对应的 Content-Type。最大 512 KiB，宽、高各 16 至 640 像素。按原始像素坐标计算，不按 EXIF 旋转。前端从分析像素重新编码，不发送原文件、Cookie 或授权头。
- 成功时返回 `{box, stickers}`。框为左、上、右、下的像素坐标，未检出时为 `null`。色块为至多 128 个 `{x, y, color, score}`，颜色为英文小写。坐标相对传入的缩略图。检测不读取用户身份、历史照片或公式库。
- 格式不匹配或尺寸无效返回 400，超出字节上限返回 413，不支持的媒体返回 415。每个 IP 每分钟 12 次，允许短时突发，超限返回 429。正在处理其他图片时返回 503，不排队。推理超过 8 秒返回 504，浏览器含网络的总时限为 15 秒。浏览器取消后丢弃结果，已进入原生推理的请求在实际完成前仍占用槽位。
- Nginx 对该路径关闭请求缓冲、响应缓冲和缓存。服务不落盘、不记录请求体或检测结果，关闭 Sharp 缓存。网关保留常规访问日志，不要把图片或敏感内容放在网址里。

## 运行与部署

独立的 Node 24 服务只监听 `127.0.0.1:3076`，不进入 Hono、聊天附件或数据库流程。服务使用共享单帧检测器和 ONNX Runtime CPU 执行器，启动时核对模型清单、两个模型的 SHA-256 并各打开一个会话。授权和来源见[上游说明](../../core/packages/client/lib/video-recon/README.md)。本地构建仅需在本目录运行以下命令。

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm typecheck
pnpm build
pnpm test
```

提供已核准的同版本模型目录 `PHOTO_MODELS` 时，测试还会对两个模型分别执行一次推理，再处理一帧。测试仅使用合成输入。服务从工作目录的 `models/` 读取文件。

生产环境使用 Linux。服务启动时，先用全零输入分别预热定位和色块模型，再加载随包编译的 Node-API 模块锁定当前进程已有映射中的驻留页，最后开始监听。无需循环推理。部署时检查 `VmLck`，预热或锁定失败将触发回滚。此设置仅作用于该服务，不更改主机换出策略。

`LimitMEMLOCK=2G` 用于容纳 V8 等组件的虚拟地址预留。使用 `MCL_CURRENT | MCL_ONFAULT`，未访问的预留页不会被强制读入。用 cgroup 实际内存用量检查物理内存占用，不能以 `VmLck` 代替。排查首次请求慢时同时检查该进程的 `VmSwap` 和主缺页次数。

- [专用工作流](../../.github/workflows/deploy_cube_photo.yml) 在 Linux 上取固定提交的权重、运行测试、打包 CPU 依赖和 Node，部署至 `/opt/cuberoot-photo`。独立依赖锁避免向网页或主 API 引入原生推理库。
- [systemd 单元](../systemd/cuberoot-photo.service) 使用动态用户、单并发、95% 单核配额和 768 MiB 内存上限。主机可用内存小于 1.5 GiB 时不激活新版本。健康检查仅在本机开放，使用 `curl -fsS http://127.0.0.1:3076/healthz`。健康检查未通过时自动恢复上一版单元和程序，首次安装则停用服务。部署保留上一版目录和单元 `/opt/cuberoot-photo/previous.service`。
- 如需人工回退，先核对上一版单元中的 WorkingDirectory 和该版本目录仍存在，恢复至 `/etc/systemd/system/cuberoot-photo.service`，依次运行 daemon-reload、reset-failed、restart 并复核健康检查。网关由[独立部署](../../.github/workflows/deploy_nginx.yml)维护。
