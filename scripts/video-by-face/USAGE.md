# 抓比赛成绩

进入 `scripts/video-by-face/` 后运行以下命令。把示例替换为 cubing.com 直播网址中 `/live/` 后面的赛事标识。

```sh
uv run python fetch_competition.py Chengdu-Welcoming-Summer-2026 --dry-run
```

去掉 `--dry-run` 后，默认在 Mac 的 `~/Movies/魔方比赛` 或 Windows 的 `Z:\魔方比赛` 下建立 `<YYMMDD> <比赛英文名>/<选手>/<项目 轮次 成绩 avg>/attempts.txt`。用 `--out <目录>` 更改位置。重跑会更新成绩文件，保留旧轮次目录。

默认从仓库根目录的 `.local-data/video-by-face/person/` 加载名单，也可用 `--person <目录>`。每位选手一个文件夹，中文名前可加一个拼音首字母。可选的 `event.txt` 每行一个项目码，例如 `333`、`222`、`minx`。没有此文件时接受所有项目。

- `--events 333,222` 只处理指定项目。
- `--all-people` 为所有参赛者建目录。
- `--ignore-event-filter` 忽略个人项目过滤。
