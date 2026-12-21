# FTO 图式校验

在 `core/` 运行[校验器](../check-fto.mts)。网站也可以单题检查。FTO 公式库首页的「公式校验工具」直接打开 Ts0。其他情况可以在公式详情页底展开「用这张图校验公式」，选 EIF 或 CIF，输入完整做法。程序会显示起手图和执行结果。换一条备选时，校验器跟随播放器所选的公式。

```bash
pnpm --filter @cuberoot/client check:fto
pnpm --filter @cuberoot/client check:fto --case tcp/Ts0 --alg "H S" --cif
pnpm --filter @cuberoot/client check:fto --case lbt/LBT-12
pnpm --filter @cuberoot/client check:fto --sources --report
```

- 默认复查记录的图、公式、三维模型、识别提示和教程，检查[迁移文件](../../../../apps/api/migrations/0424_verified_fto_stages.sql)与本次资料一致。日常运行无需原件、数据库或网络。
- `--case` 用公式集和显示编号选题。省略 `--alg` 时检查首选做法。输入默认按 EIF 解释，`--cif` 接受原表的转体、双层、组合记号及括号。要连同起手和收尾一起输入。将第一例的 `H S` 改为 `H`，应输出 `FAIL` 并以非零状态退出。
- `--sources` 需要 Poppler 的 `pdftotext` 和 `pdftoppm`，逐一核对 [20 个原件的摘要](SHA256SUMS)、图上的色块、公式及其位置。默认原件目录为项目根目录的 `.local-data/fto/2026-12-19/`，可用 `--archive /绝对路径` 指定其他目录。原件仅在本地审校时使用。
- `--report` 在上述默认目录写入 `audit.html`、`audit.md` 与 `audit.json`。直接打开网页文件即可离线对照起手和结果，按题号、识别码、公式或来源查找，分开看已收录、合并和略去的记录。原件链接指向同目录的材料。用 `--sources --report` 生成包含版本对照的完整报告。
- `--installed http://localhost:3000` 可与全量检查一起使用。只读 `/v1/alg/sets/fto/` 下的 `catalog` 和八个公式集，检查顺序、编号、起手、配图标记、公式及来源。也可传入存有同名 JSON 响应的目录。
- 在本地预览尚未发布的数据时，把核对通过的八个公式集和 `catalog.json` 放在项目根目录的 `.local-data/alg-preview/fto/`，启动常用的 3000 开发站。仅 FTO 目录和公式读取使用这份快照，新题的 ID 仅供预览。移走该目录并重启开发站即可恢复默认接口。开发站显式选择了[本地 API](../../../../apps/api/scripts/README.md) 或指定了 API 地址时，以该配置为准。
- `--write` 仅用于生成本次尚未应用的 0424 数据文件，不执行 SQL。已发布的迁移保持原样，后续修订另建迁移。核对旧库时使用 0121 的记录和 0157、0159 的起手修正。更新原有情况会检查旧值，保留编号、名称、分组和进度关联。

## 看什么才算通过

| 公式集 | 独立依据 | 达标条件 |
| --- | --- | --- |
| L2C | 《FTO后二中心公式》两张六边形及外缘棱色 | 把少数色拼成可收尾的 4-2，或完成两个中心，同时保留已有角组 |
| LBT、COLBT | 《FTO-LBT-2026-beta4》《FTO-COLBT》标出的角和两枚中心 | 选中的三块归位并保留已完成部分，COLBT 还检查三个顶角朝向 |
| 1LP | 《一图流速通FTO-1LP-4.0》的九枚黄色贴片 | 到达 6c 且能衔接 TCP，保护其他贴片 |
| TCP | 《一图流速通FTO-TCP-5.0》、Hakuken's TCP 和独立的 1L3T T 组 | 三处连色、蓝色中心和两侧连色可读出题号，执行后八面各自同色 |
| 1L3T | 《FTO-L3T 2.8》逐题彩图、2026 beta6.2 观察图与命名图 | 分别复算黄色形状、中心和角的排列，执行后八面各自同色 |
| PF、TL、LT | 旧库与后继阶段的首题起手 | PF 到 TL，TL 到 LT，LT 还原 |

[贴片检查](verify.ts)从原图标注和阶段约束出发。[三维检查](geometry.ts)对每个实体块执行动作，从位置和朝向读回 72 枚贴片的去向。[缩略图检查](visibility.ts)栅格化网站实际使用的 SVG，检查遮挡和颜色。检查还会逐题交换配图、逐式反转首个非转体动作，验证能否拒绝错误。

原件仅画出一部分颜色时，动画取一种满足条件的合法补全。第三角的四种选法按选手讲解，用 LBT-12、16、32、40 在同一局面重建。[教程检查](lesson.ts)按实际播放时间线核对起手、焦点和每段结果。公式正确性与换手偏好分别判断。

## 版本与来源

- 同一局面用 72 枚贴片和允许的视角对齐。18 个 TCP 情况和 1L3T 的 T 组共用同一批做法，两处保留原有链接。Os0 和 1LP 6c 只作参考。
- 同题的等价动作合并出处。LBT 按原表建议略去橙底和第 4 页。同样的贴片去向优先保留较短的手法。TCP 和 1L3T 略去比同题最短做法多至少三步的备选，展开简写后计步，转体不计。
- 图式不符的原式和需要额外起手的旧式分别记录。早期 L3T 版本用于复查，不把每次印刷都算作新的题目。校验原件时对已知异常逐一断言，遇到新的差异会报错。
- 记号按《一图流速通FTO-符号体系2.0》转换。另参考 [LowCubes](https://www.lowcubes.com/fto)、[Zach Wegner 的 LBT](https://zwegner.github.io/cubing/fto/lbt-algs.html)、[1L3T](https://zwegner.github.io/cubing/fto/1l3t.html) 及 [Edd Dibley 的 TCP](https://docs.google.com/document/d/16KaLlxaUujgYbCgs-QNCbJbA1Tgc23VsbgMrOhl8gig/edit)。
