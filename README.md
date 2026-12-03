<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./core/packages/client/public/icons/CubeRoot-mark-dark.svg">
  <img src="./core/packages/client/public/icons/CubeRoot-mark.svg" width="112" alt="">
</picture>

# [CubeRoot](https://cuberoot.me/en)

English · [简体中文](./README.zh-CN.md)

[![Main branch tests](https://img.shields.io/github/actions/workflow/status/2017YANR02/cuberoot.me/test.yml?branch=main&event=push&label=CI&style=flat-square)](https://github.com/2017YANR02/cuberoot.me/actions/workflows/test.yml?query=branch%3Amain+event%3Apush)
[![Website status](https://img.shields.io/website?url=https%3A%2F%2Fcuberoot.me&style=flat-square&label=website)](https://cuberoot.me/en)
[![License](https://img.shields.io/github/license/2017YANR02/cuberoot.me?style=flat-square&color=97CA00)](./LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/2017YANR02/cuberoot.me?style=flat-square&color=007ec6)](https://github.com/2017YANR02/cuberoot.me/stargazers)

</div>

<!-- about:start (node scripts/sync-readme-about.mjs) -->
CubeRoot brings AI and smart cubes together in a speedcubing platform for enthusiasts and competitors. Tutorials and algorithms cover a range of puzzles, from beginner lessons to advanced techniques. An interactive cube simulator helps users understand how each move works and explore different solving methods. An online timer, scramble generator, and targeted drills support daily practice. Competition reconstructions show how competitors solved a puzzle, move by move, so users can compare approaches. The competition section brings together World Cube Association (WCA) schedules, results, rankings, and records to help users plan which events to enter and follow how performance changes over time.
<!-- about:end -->

[Cubing Lean](./research/cubing-lean/README.md) collects machine-checked proofs about cube diameter and the Rubik’s Cube group. [Contribute a proof or review a model](./research/cubing-lean/CONTRIBUTING.md).

## Local development

Use the Node.js version in [`.node-version`](./.node-version) and the pnpm version in [`core/package.json`](./core/package.json).

**First-time setup on macOS or Windows** (from the repository root)

```sh
cd core
pnpm install --frozen-lockfile
pnpm setup:local
```

**Start CubeRoot** from any directory in a new terminal.

```sh
cuberoot
```

On Linux, run `pnpm install --frozen-lockfile` in `core/`, then `pnpm --filter @cuberoot/client dev`. Open [127.0.0.1:3000](http://127.0.0.1:3000/).

The local app uses the production API by default.

[Setup guide](./docs/contributing/local-setup.md) · [Development and checks](./docs/contributing/development.md) · [Contributing](./CONTRIBUTING.md)

## Architecture

| Area | Where to look |
| --- | --- |
| Web | [`core/packages/client`](./core/packages/client/README.md) · Next.js |
| API | [`core/apps/api`](./core/apps/api/README.md) · Hono and PostgreSQL |
| Apps | [App platform guide](./docs/product/apps/README.md) · mobile, desktop, and mini programs |
| Solvers | [`solver/`](./solver/README.md) · Rust and WebAssembly |
| Data | [`core/jobs/`](./core/jobs/) · WCA statistics and data pipelines |

[Documentation index](./docs/README.md)

## Star history

<a href="https://www.star-history.com/?repos=2017YANR02%2Fcuberoot.me&amp;type=date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=2017YANR02/cuberoot.me&amp;type=date&amp;legend=top-left&amp;theme=dark">
    <img src="https://api.star-history.com/chart?repos=2017YANR02/cuberoot.me&amp;type=date&amp;legend=top-left&amp;theme=light" alt="CubeRoot GitHub stars over time">
  </picture>
</a>

## Credits

[Open-source acknowledgments](https://cuberoot.me/en/support)

## License

[GNU GPL v3](./LICENSE). Vendored components retain their original licenses.
