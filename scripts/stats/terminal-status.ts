/** A single view of the daily pipeline for Terminal and CubeRoot Dev. Percentages belong to the named task. */
const steps = ['', '准备', '三阶统计', '其他项目', '汇总', '三阶最优解', '整理结果', '发布'];
const tasks: Record<string, [number, string]> = {
  'publish:baseline-sync': [1, '同步上次结果'], 'build-analyzers': [1, '准备计算程序'], 'prepare-config': [1, '检查配置'],
  stages: [2, '全部阶段'], std: [2, '标准'], half_xcross: [2, '半槽'], daisy: [2, '小花'], first_layer: [2, '底层'],
  '222': [2, '2×2×2 砖'], '223': [2, '2×2×3 砖'], eo: [2, 'EO'], pseudo: [2, '伪十字'], pair: [2, '基态'],
  pseudo_pair: [2, '伪基'], f2leo: [2, 'F2LEO'], pseudo_f2leo: [2, '伪 F2LEO'], roux: [2, '桥式'],
  eoline: [2, 'EOLine'], dr: [2, 'DR'], f2b: [2, 'F2B'],
  puzzles: [3, '整理数据'], 'puzzles:solve': [3, '计算步数'], pyraminx: [3, '金字塔'], skewb: [3, '斜转'], clock: [3, '魔表'],
  'SQ1 WCA': [3, 'SQ1 比赛打乱'], 'SQ1 常规': [3, 'SQ1 常规'], 'SQ1 slash': [3, 'SQ1 斜切'], 'SQ1 slash MITM': [3, 'SQ1 斜切补算'],
  'SQ1 并行': [3, 'SQ1 难题复算'], 'SQ1 高 TT': [3, 'SQ1 难题补算'],
  'no-bar': [3, '无连色'], 'build-stage-json': [4, '阶段数据'], '分布 wca': [4, '步数分布'],
  '分布 xcross_2_col_10f': [4, '双色 XCross 分布'], '首次出现 wca': [4, '首次出现'],
  十字样例: [4, '十字样例'], 比赛阶段表: [4, '比赛阶段表'],
  '333opt': [5, '更新结果'], 'example-shards': [6, '打乱示例'], 'recent-events': [6, '各项目近期打乱'],
  'recent-333': [6, '三阶近期打乱'], 'recent-home': [6, '首页近期打乱'], 'length-opt': [6, '最优步数'],
  bundle: [6, '打包数据'], 'scramble-steps': [6, '整理步数'],
  publish: [7, '同步数据'], 'publish:mirror': [7, '比赛数据'], 'publish:steps': [7, '分阶段统计'],
  'publish:optimal-333': [7, '三阶最优解'], 'publish:optimal-puzzle': [7, '其他项目最优解'],
  'publish:release': [7, '统计文件'], 'publish:static': [7, '网站数据'], 'static:manifest': [7, '检查本地文件'],
  'static:transfer': [7, '上传文件'],
};

const downloads: [RegExp, string][] = [
  [/查询/, '检查更新'], [/下载/, '下载比赛数据'], [/清单/, '读取文件列表'], [/解压 Scrambles/, '解压打乱'],
  [/解压 Competitions/, '解压比赛数据'], [/已完成统计/, '读取历史结果'], [/扫描/, '查找新打乱'],
];

export function createStatsStatus() {
  let step = 1;
  let pending = 0;
  let uploading = false;
  let partial = false;
  let published = false;
  let current = '1/7 准备  检查启动条件';
  const show = (index: number, name: string, percent = '') => {
    step = index;
    current = [`${index}/7 ${steps[index]}`, name, percent].filter(Boolean).join('  ');
  };
  const update = (line: string) => {
    if (/^\[统计待完成\]|^\[统计警告\].*待解/.test(line)) partial = true;
    if (line.startsWith('[取数]')) {
      if (line.includes('中断')) return;
      const label = downloads.find(([pattern]) => pattern.test(line))?.[1] ?? '读取比赛数据';
      return show(2, label, line.match(/\d+(?:\.\d+)?%/)?.[0]);
    }
    if (line.startsWith('=== stages: 增量取数')) return show(2, '检查更新');
    if (line.startsWith('=== stages: std_analyzer')) return show(2, '标准', '0%');
    if (line.startsWith('=== stages: 幂等同步')) return show(2, '保存结果');
    if (line.startsWith('=== 333opt:') && line.includes('续解')) return show(5, '计算新增打乱', '0%');
    if (/^统计(?:完成|产物已生成)/.test(line)) return show(6, '检查完整性');
    const egg = /^\[Egg \d+G\] .*pending=(\d+)/.exec(line);
    if (egg) pending = Number(egg[1]);
    const count = /^\[(Egg \d+G|audit)\] (?:complete: )?(\d+)\/(\d+)/.exec(line);
    if (count) {
      const audit = count[1] === 'audit';
      const total = audit ? +count[3] : pending;
      const remaining = +count[3] - +count[2];
      if (total && remaining >= 0 && remaining <= total) {
        show(audit ? 7 : 5, audit ? (uploading ? '核验发布结果' : '比对线上文件') : '计算新增打乱',
          Math.floor(100 * (total - remaining) / total) + '%');
      }
      return;
    }
    const event = /^\[进度\] (.+?)(?: (第 \d+\/\d+ 批|恢复上批))? (开始|\d+(?:\.\d+)?%)(?: |$)/.exec(line);
    if (!event) return;
    const [, key, batch, value] = event;
    if (!Object.hasOwn(tasks, key)) return;
    const [index, label] = tasks[key];
    const percent = value === '开始' ? '0%' : value;
    if (key === '222' && !batch && step === 3) return show(3, '二阶', percent);
    if (key === 'static:transfer') uploading = true;
    if (key === 'publish' && value === '100%') published = true;
    show(index, [label, batch === '第 1/1 批' ? '' : batch].filter(Boolean).join(' '), percent);
  };
  return {
    update,
    get current() { return current; },
    get completed() { return published ? '7/7 已发布  100%' + (partial ? '（部分待解）' : '') : ''; },
  };
}
