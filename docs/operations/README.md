# 运维与发布

先读 contributing/release.md 的授权和发布契约，再按故障、监控、通知或远程接入进入手册；执行前核对真实 workflow 和 ops。

事实源：.github/workflows、ops/、API/服务配置；history 仅保留当时事件证据。

开始：[本专题入口](troubleshooting.md)。

## 生产服务器磁盘容量

维护者于 2026-12-03 确认：生产系统盘固定为 80 GiB。容量告警、统计导入失败和存储规划均须在现有容量内处理，禁止扩容，也不将扩容列为建议或备选方案。

盘点时用 `df` 读取文件系统已用和可用空间。需要目录小计时，将互不包含的目录一起交给一次 `du -xshc -- 目录…`，让跨目录硬链接只计一次。共享文件的块数归入先列出的目录；单独查询的目录大小不可直接相加。追查具体文件时，按设备号和 inode 分组，以实际分配块数计量；父目录、子目录和文件明细属于不同层次，汇总时只选一层。

## 分主题

- [auth](auth/README.md)
- [observability](observability/README.md)

## 文档与登记

- [Mac「跑打乱统计」快捷指令](mac-stats-shortcut.md)
- [Mac 断电与整机故障取证](mac-system-recorder.md)
- [CubeRoot production MCP](production-mcp.md)
- [2026-11-10 历史复盘来源恢复](recon-source-recovery-2026-11-10.md)
- [纪录与比赛通知：邮件及 Android / iOS 推送配置](record-notification-setup.md)
- [员工远程连接申请](remote-access-enrollment.md)
- [故障排除](troubleshooting.md)

## 历史依据

按需追溯决策、失败及验收限制；旧待办、状态和授权只适用于记录时点。

- [首页加载与双线路静态资源修复](history/homepage-loading-2026-11-08.md)
- [2026-11-10 双机同步发布与磁盘恢复](history/ops-release-2026-11-10.md)
- [全站首屏取数审计](history/perf-alg-index-and-api-tls.md)
- [重组件懒加载审计（three / cubing.js / maplibre）](history/perf-lazy-loading-audit.md)
- [CodeQL review — 2026-10-07](history/security-codeql-review-2026-10-07.md)
- [Dependency security review — 2026-10-07](history/security-dependency-review-2026-10-07.md)
- [Security review — 2026-10-27](history/security-review-2026-10-27.md)
- [2026-09-22—25 流量事件记录](history/traffic-incident-2026-09-22-25.md)
- [2026-09-22 `/zh/calc` traffic spike](history/traffic-incident-2026-09-22.md)
- [Vercel Firewall large-configuration write failure](history/vercel-firewall-support-2026-09-26.md)
