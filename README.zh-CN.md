<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./core/packages/client/public/icons/CubeRoot-mark-dark.svg">
  <img src="./core/packages/client/public/icons/CubeRoot-mark.svg" width="112" alt="">
</picture>

# [魔方根 CubeRoot](https://cuberoot.me/zh)

[English](./README.md) · 简体中文

[![主分支测试状态](https://img.shields.io/github/actions/workflow/status/2017YANR02/cuberoot.me/test.yml?branch=main&event=push&label=CI&style=flat-square)](https://github.com/2017YANR02/cuberoot.me/actions/workflows/test.yml?query=branch%3Amain+event%3Apush)
[![官网状态](https://img.shields.io/website?url=https%3A%2F%2Fcuberoot.me&style=flat-square&label=website)](https://cuberoot.me/zh)
[![许可证](https://img.shields.io/github/license/2017YANR02/cuberoot.me?style=flat-square&color=97CA00)](./LICENSE)
[![GitHub 星标数](https://img.shields.io/github/stars/2017YANR02/cuberoot.me?style=flat-square&color=007ec6)](https://github.com/2017YANR02/cuberoot.me/stargazers)

</div>

<!-- about:start (node scripts/sync-readme-about.mjs) -->
魔方根（CubeRoot）是融合AI与智能魔方的速拧学习与训练平台，面向魔方爱好者与竞速选手的综合性网站，提供魔方教学、专项训练、还原复盘及赛事数据查询服务。网站从入门到进阶，收录各种魔方项目的教程和公式，结合交互式魔方模拟器，帮助用户理解还原原理、掌握不同解法。在线计时、打乱生成与专项训练工具可用于日常练习。选手复盘则呈现实际比赛中的还原步骤，便于对照分析不同解法。赛事栏目汇集世界魔方协会（WCA）的比赛信息、选手成绩、排名与纪录，方便用户查询赛程、规划参赛并了解各项目的竞技水平与发展趋势。
<!-- about:end -->

[Cubing Lean](./research/cubing-lean/README.md) 收录了关于魔方直径和魔方群的形式化证明。欢迎[贡献证明或审阅模型](./research/cubing-lean/CONTRIBUTING.md)。

## 本地开发

Node.js 版本见 [`.node-version`](./.node-version)，pnpm 版本见 [`core/package.json`](./core/package.json)。

**macOS / Windows 首次配置**（在仓库根目录运行）

```sh
cd core
pnpm install --frozen-lockfile
pnpm setup:local
```

**启动魔方根**时，打开新终端，在任意目录运行

```sh
cuberoot
```

Linux 用户在 `core/` 目录运行 `pnpm install --frozen-lockfile`，再运行 `pnpm --filter @cuberoot/client dev`，然后打开 [127.0.0.1:3000](http://127.0.0.1:3000/)。

本地开发默认连接线上 API。

[环境配置](./docs/contributing/local-setup.md) · [开发与验证](./docs/contributing/development.md) · [参与贡献](./CONTRIBUTING.md)

## 项目结构

| 模块 | 代码与文档 |
| --- | --- |
| 网页 | [`core/packages/client`](./core/packages/client/README.md) · Next.js |
| API | [`core/apps/api`](./core/apps/api/README.md) · Hono 和 PostgreSQL |
| 应用 | [应用平台指南](./docs/product/apps/README.md) · 移动端、桌面端和小程序 |
| 求解器 | [`solver/`](./solver/README.md) · Rust 和 WebAssembly |
| 数据 | [`core/jobs/`](./core/jobs/) · WCA 统计与数据处理 |

[文档目录](./docs/README.md)

## 星标增长曲线

<a href="https://www.star-history.com/?repos=2017YANR02%2Fcuberoot.me&amp;type=date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=2017YANR02/cuberoot.me&amp;type=date&amp;legend=top-left&amp;theme=dark">
    <img src="https://api.star-history.com/chart?repos=2017YANR02/cuberoot.me&amp;type=date&amp;legend=top-left&amp;theme=light" alt="CubeRoot 的 GitHub 星标数随时间的变化">
  </picture>
</a>

## 致谢

[开源项目致谢](https://cuberoot.me/zh/support)

## 许可证

[GNU GPL v3](./LICENSE)。仓库收录的第三方组件沿用各自的许可证。
