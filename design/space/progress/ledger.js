// 项目进度的当前快照。修改后执行 node design/space/progress/sync.mjs，同步跟踪文档。
// 已通过的项目必须记录版本、验收边界和可定位的实测材料。其他设备不纳入本轮分母。
(() => {
  const batch = 'reviews/routes/scene-7ca75b4f7d1d-5101674829-rt-48f0a8bb48b6/evidence/';
  const test = (id, state, title, detail, next, evidence, image, gallery) =>
    ({ id, state, title, detail, next, evidence, image, gallery });
  const group = (id, priority, title, goal, tasks) => ({ id, title, priority, goal, tasks });
  const district = (id, state, detail, next, tasks, review) => ({
    id, state, detail, next, tasks, ...review,
  });
  const field = (id, photo, caption) => ({
    evidence: 'reviews/district30/' + id + '.json',
    photo: 'reviews/district30/field/' + photo + '.jpg',
    caption: 'MacBook Pro 分区实测，' + caption,
  });
  const riverView = (run, scene, caption) => ({
    photo: 'reviews/banks31/' + run + '/' + scene + '-day.jpg',
    caption: 'MacBook Pro 实机取景，' + caption,
  });
  const rideViews = (mode, title) => ({
    title, scene: 'regentEntrance', mode,
    shots: [['follow', '跟随'], ['pov', '第一人称（POV）']].map(([view, label]) => ({
      label, key: mode + '-' + view, source: 'reports/povbank05/' + mode + '-' + view + '.png',
    })),
  });

  globalThis.huangpuProgress = {
    updated: '2027-01-01 10:00',
    edition: '7c',
    goal: '网页和独立版各从地图进入任一分区，连续移动 15 分钟。跨区、换乘、入水上岸、进楼和读档时，不出现卡死、穿模或跳层。晴天和雨夜都能看清、听清。',
    application: '分区用本机开发版复测，日常版尚未更新',
    // Issues can be reproduced in a specific build, in a replay or in a diagnostic session.
    scope: {
      '本地网页局部实测': ['pov'],
      '7c 网页实测': ['grip', 'landing', 'swim', 'switch', 'brake', 'curb', 'office', 'glass', 'camera'],
      '7c 离线复演': ['save'],
      '7b 未通过': ['rain'],
      '7c 文件核对': ['signature', 'source', 'network'],
      '7c 独立版诊断': ['sound', 'handoff'],
      'MacBook 网页分区实测': ['park', 'aircars', 'rail', 'waterline', 'bend', 'lights', 'moire'],
    },
    stages: {
      pass: ['已验收', '指定范围已实测通过', '🟢'],
      ready: ['待验收', '已有功能或模型，等待本轮实测验收', '🟡'],
      doing: ['进行中', '更新时处于制作、核对或测试阶段', '🔵'],
      fix: ['待修复', '已复现问题，修复后需要实测', '🔴'],
    },
    groups: [
      group('move', 'P0', '步行与水陆切换', '从空中落到地面，走过坡道和路缘，再跳入江中游回岸边。', [
        test('park', 'pass', '油罐花径跳层', '7c 同源资源，花径上下层实测脚高分别为 −0.73 米和 2.80 米，走出第一步无 3.53 米跳层。',
          '从 70 米高切回步行、旧档恢复、再次刷新与相邻贴墙点。', 'reviews/district30/xuhuiTanks.json'),
        test('aircars', 'pass', '龙华停车区碰撞', '7c 同源资源，三个车位都能挡住迎面走来的角色，侧移后能绕行。',
          '网页实走三个车位，控制器在 30、60、120 Hz 下复核。', 'reviews/district30/xuhuiAirfield.json'),
        test('rail', 'pass', '上岸后向右穿栏', '7c 同源资源，短按两次右移均在栏前停下。长按起跳、入水、攀岸后又走出 2.24 米。',
          '网页转角 1,275 帧未穿栏。相邻低草地及末段另在 30、60 Hz 复测。', 'reviews/district30/rail/summary.json'),
        test('grip', 'pass', '双手撑岸和落地', '网页 7c 已复核 36 张原图和六段共 616 帧攀岸画面。未发现掌心、表带与袖口互穿或脱节。',
          '只验攀岸过程。右移碰撞与水面反射单列。', 'reviews/marina/grip/post-7b/swrt01-review.json', 'coast7c', 'swrt01'),
        test('landing', 'pass', '西岸六个落点', '网页 7c 从无人机切到步行，六个指定点都能前进。原本卡在墙边的一个点已连续走出 1.25 米。',
          '通过范围仅限指定六点。相邻草地的跳层另列。', 'reviews/collision/landing-live-7ca75b4f7d1d-lc03-edge/', 'n329pair', 'lc03'),
        test('swim', 'pass', '八条入水和返岸路线', '网页 7c 白天实测 3,587 帧，八条路线都能游回岸上并站稳。越栏时鞋底离栏杆 7.48 厘米。',
          '覆盖动作连续性。水面倒影和手型另验。', 'reviews/swim-camera/rail7b20w01.md', 'coast7c', 'rail7b20w01'),
      ]),
      group('drive', 'P0', '驾驶与路网', '七种出行方式共用输入规则，车辆受阻能停，松开和换向时镜头可控。', [
        {
          ...test('pov', 'ready', '骑车、摩托车与无人机视角',
            '在速度旁选「跟随」或「POV」，也可以按 V。三种模式分别记忆。中英文网页已验证切换、刷新和模拟避障。下图取自丽晶酒店门前的局部模型，点击图片可放大，点击车型可进入场景。',
            '完整上海场景、实体手柄和 Mac 独立版仍待复验。', 'reports/pov-views.md'),
          comparisons: [rideViews('bike', '骑车'), rideViews('motorcycle', '摩托车'), rideViews('drone', '无人机')],
        },
        test('camera', 'fix', '拖拉机贴墙镜头', '6R 前方受阻时，车身只动了约一毫米，镜头却在相邻画面间移动 3.69 米。',
          '核对障碍物前后的跟车视角，避免穿墙和镜头突然切换。', 'reviews/driving/pedalhold01-review/README.md'),
        test('switch', 'pass', '网页换乘与松键', '7c 网页重新采集了按键、指针和切换目标，已通过方向键按住时切换车辆与松键检查。',
          '仅覆盖网页。独立版失活、换乘和反向拖动另验。', batch + 'reviews/controls/steer7c02/result.json', 'switch', 'steer7c02'),
        test('fresh', 'doing', '独立版输入与反向接管', '正检查按住方向键换乘，随后松键、反向按键或拖动时的响应。', '输入不得残留，切换后第一次反向操作应立即生效。', 'reviews/controls/31-world/README.md'),
        test('inspect', 'ready', '车辆拆装与座舱', '汽车、赛车、拖拉机和摩托车已有拆解视图，旧版独立环境曾检查三款车，未覆盖摩托车。',
          '在本版逐项拆开、装回，复核仪表和导航方向。', 'reviews/showroom/release-look7b/README.md'),
        test('boats', 'ready', '轮船和靠岸换乘', '游船和货船已有可操控模型与拆解入口。此前测试可停船切回步行。',
          '在当前版本核对两船切换、制动、入水及上岸。', 'ship-ui1/states.json'),
        test('brake', 'pass', '两款车四次贴墙制动', '网页 7c 的 6R 和 U9 正向、倒车各一次。贴墙后直到松开制动的 380 帧保持驻车，换向后能驶离。',
          '验证车辆状态和位移。拖拉机镜头问题单列。', 'reviews/driving/pedalhold01-review/README.md', 'pedal7c', 'pedalhold01'),
        test('curb', 'pass', '骑车过坎与台阶', '网页 7c 山东中路前进、倒出过坎时，俯仰峰值从 4.81° 降到 0.87° 和 0.88°，未反复回摆。',
          '通过低速过坎的俯仰检查。窗台等背景的反向位移还要补拍连续画面。', 'reviews/comfort/curb02-independent.md', 'curb02', 'curb02'),
      ]),
      group('speed', 'P0', '性能与稳定性', '网页和独立版分别测满 15 分钟有效移动，转场、后台和暂停不计入。', [
        test('handoff', 'fix', '从摩托车切到公司时中断', '7c 从摩托车高转速切入公司时，独立版诊断程序连续 15 秒没有收到响应并中止。尚未确定日常游玩是否同样卡住。',
          '先分开确认两个场景，再复测同一次运行中的切换、画面响应与声音释放。', 'reviews/sonic/world7d/partial-7c.json'),
        test('rain', 'fix', '独立版雨夜流畅度', '上一轮 7b 步行帧间隔的第 95 百分位为 55 毫秒，汽车平均 29.90 帧／秒，未达标。',
          '复测步行、骑车、开车。平均至少 30 帧／秒，95% 的帧不超过 50 毫秒。', 'reviews/native/post-7b/cadence7b.md'),
        test('web15', 'ready', '网页连续游玩 15 分钟', '旧记录的 911.89 秒包含转场与暂停，无法作为有效移动满 15 分钟的证据。',
          '连续覆盖七种模式，记录切区、长帧和内存，排除暂停时间。', 'web-long2/stats.json'),
        test('mac15', 'ready', '独立版连续游玩 15 分钟', '旧轮持续输入 881.49 秒。连续切站时还曾触发内存保护，保留中断结果。',
          '有效平移需满 900 秒，本轮安排 965 秒运动以留出转向时间。保留转向和内存记录，不能触发保护中断。', 'reviews/native/post-7b/README.md'),
        test('start', 'ready', '冷启动与首屏', '已有首屏加载预算和旧版本的性能基线。上轮结果不代替当前包。',
          '独立版首屏可操作时间不超过 7.5 秒。额外记录网页首次加载、重访和跨区。', 'profile6/space-performance.md'),
      ]),
      group('world', 'P0', '城市建筑与资源', '近景、远景和碰撞使用同一批城市资源，每个地标能追溯到实景依据。', [
        test('quay', 'doing', '北外滩码头与楼群', '岸墙、码头和塔冠已有模型。近岸平台下方还有空隙，远景楼群与裙房需要再核对。',
          '修补临水平台，按近岸与对岸机位复拍，检查接地、夜景轮廓和步行碰撞。', 'reviews/crystal/board-districts.md', 'northBund'),
        test('fronts', 'doing', '外滩街角立面', '已对照申报馆削角门面和黄浦体育馆的实景资料，标注了门窗、立柱和百叶位置。',
          '在正式场景内复原门面，再从街边和驾驶席对照。尺寸估算须保留说明。', 'reviews/press-scene/README.md'),
        test('far', 'doing', '河岸建筑与远景', '两岸有了可探索的地标，船厂门牌、后滩木平台和部分楼高仍靠照片或图纸估算。',
          '逐区核查近景、对岸天际线和临江倒影，记录缺少实测尺寸的部分。', 'reviews/crystal/board-districts.md', 'lujiazui'),
        test('restore', 'ready', '独立版更新包', '独立测试包已经生成。常用的魔方空间应用仍保留原版。',
          '实玩验收后更新日常入口，核对签名、场景版本与存档。', 'reviews/package/post-7c/baseline.json'),
        test('source', 'pass', '同源资产与分片', '7c 本机逐件核对 1,260 份资源、18,948 个网格和 1,229 个分片，未发现来源不一致。',
          '这一项验证文件和清单，建筑还原度按地区单独检查。', batch + 'manifest-verified/receipt.json'),
        test('signature', 'pass', 'Mac 测试包签名', '7c 独立测试包的签名和 2,964 份离线文件已核对。',
          '只验证当前测试包，不代替日常入口实玩。', 'reviews/package/post-7c/baseline.json'),
      ]),
      group('entry', 'P1 / P2', '地图、存档与探索', '从地图选定地点，进楼、换区、重试和重新打开后仍能继续游玩。', [
        test('save', 'fix', '强退后天气回滚', '新天气已写入布局，但旧会话尚未更新时，强退再打开可能恢复到原来的天气。',
          '覆盖写入中断、旧档和正常重开，确保位置与天气都保留。', 'reviews/keyboard/office7c/save-weather/README.md'),
        test('atlas', 'doing', '地图分区切换', '历史网页测试覆盖中英文入口。旧独立版完成了 9 处中文图钉，第 10 处前触发内存保护。',
          '分别核实两端进入正确地点、画面就绪、放大定位和返回地图。', 'reviews/atlas/7b/partial.json'),
        test('recovery', 'ready', '暂停、设置与场景恢复', '已接入暂停、声音、画质、控制偏好、加载重试与安全回退。仍需核对失活与图形恢复。',
          '暂停后重新打开，检查机位、音量、画质、控制偏好和方向键，确认没有黑屏。', 'reviews/atlas-recovery/RETRY-7C.md'),
        test('journal', 'ready', '足迹、路线与相册', '已能在本机记录足迹、前往地标和保存照片。',
          '跨区后重开，核对足迹、机位和本地照片。', 'journal2/result.json'),
        test('office', 'pass', '进入我的公司 406', '网页 7c 中英文各走七站，经过重试、刷新和后退，三次返回办公室都加载了 400 个网格。不会被送回黄浦江。',
          '只验证双语网页入口。室内尺寸仍为视频估算，独立版另验。', 'reviews/keyboard/office7c/web-proof.json', 'office-7c', 'office406'),
      ]),
      group('light', 'P1', '光照、水面与天气', '同一处景物经得起移动、缩放、日夜切换和贴水观察。', [
        test('waterline', 'pass', '出水时倒影拉长', '7c 同源资源，转身入水，露头首帧重新计算倒影，与当前镜头误差为 0 毫米。旧画面的竖向拉丝未再出现。',
          '晴天白昼转身跳水，复核跨出水线前后两帧及攀岸画面。', 'reviews/district30/water/field.md'),
        test('moire', 'pass', '前滩窗格闪烁', '7c 同源资源，跟踪 90 处窗格。横转往返的相邻帧对比变化减少约 25%，推拉往返减少约 19%。',
          '晶耀前滩 T5 晴天、自适应画质，四个方向各 11 对相邻画面。推进时保留约 89% 的原移动对比度。', 'reviews/district30/moire/local10/gate.json'),
        test('weather', 'doing', '沿岸多时段审图', '已有沿江机位的日、暮、夜、雨、雾对照。旧图不能代替当前全路线复验。',
          '复查江面亮斑、幕墙、水线、植被和夜景反射，标明机位、天气与版本。', 'stills1/audit.json', 'bund'),
        test('glass', 'pass', 'U9 车窗与仪表', '网页 7c 六个机位各拍晴日、晴夜和雨夜，共 18 张。挡风玻璃反射更清楚，仪表与中控取样保持一致。',
          '通过静帧对照。行驶中的稳定性和帧率另验。', 'reviews/shade/u9x/sd06-review.md', 'u9rain7c', 'sd06'),
      ]),
      group('traffic', 'P1', '车流与声音', '交通遵守信号，风声、引擎、脚步和水声随位置与速度自然切换。', [
        {
          ...test('bend', 'pass', '拾步街转弯与路缝', '7c 同源资源，补齐弯道和路口漏缝，消除重叠路面的雨夜横纹。驾驶席晴天和雨夜各通过约 24.5 米，路面高度连续。',
            '六个俯视机位，四处加拍雨夜。拾步街进弯实驾，车流控制器另验停车、转弯和合流。', 'reviews/district30/pudongRiverfront.json'),
          comparisons: [
            { title: '拾步街路面', scene: 'dongchangFerry', mode: 'orbit', shots: [
              { key: 'day-before', label: '补缝前', source: 'reviews/district30/field/road03/shibu-car-day.jpg' },
              { key: 'day-after', label: '补缝后', source: 'reviews/district30/field/road06/shibu-car-day.jpg' },
            ] },
            { title: '陆家嘴环路雨夜照明', scene: 'dongchangFerry', mode: 'orbit', shots: [
              { key: 'night-before', label: '修复前', source: 'reviews/district30/field/road05/ring-junction-rain.jpg' },
              { key: 'night-after', label: '修复后', source: 'reviews/district30/field/road06/ring-junction-rain.jpg' },
            ] },
          ],
        },
        test('sound', 'doing', '独立版 21 种声音', '7c 独立版静音诊断确认 17 种内部音频信号，实际听感仍需检查。摩托高转速只在中断前观察到，另有三种室内声待测。',
          '核对高转速、室内环境、冷柜和室内脚步声，再确认换乘后能正常释放。', 'app/sonic-7mgi6f/check-LIbvvE/review.log'),
        test('lights', 'pass', '红绿灯停车和放行', '7c 同源资源，东昌路、富城路和拾步街附近六盏灯的 18 张实拍符合车流时钟。16 次停车均停在白线前约 30 厘米。',
          '八条停止线共 36 次越线均为绿灯。拾步街进口另验排队与让行，该进口没有实体白线。', 'reviews/district30/shibu/result.json'),
        test('network', 'pass', '东昌路和富城路接通', '7c 在原有 4,517 段上接入六段支路，已在本机核对方向、入口、出口和截短位置。',
          '通过路网数据核对。实际行车与信号灯单独验收。', 'qa/systems18.log'),
      ]),
    ],
    // 地点的验收边界与功能不同。单个机位通过不代表整片建筑通过。
    districts: [
      district('northBund', 'doing', '塔冠、码头和临江平台可从对岸取景。', '修整平台底部和临水接缝，核对夜间远景密度。', ['quay', 'weather']),
      district('magnolia', 'pass', '复拍幕墙、入口、楼冠与观景台。模型外圈 319.72 米，中央台面 320.36 米，保留 320 米高度依据。', '白玉兰主塔日夜外观、顶层轮廓和南入口。北外滩码头另计。', ['quay', 'weather'], field('magnolia', 'plaza01/whiteMagnoliaCrown-night', '楼冠和观景台夜景')),
      district('bund', 'doing', '外滩近景和路面已接入，本轮继续核对街角两座建筑。', '复核申报馆门窗、黄浦体育馆百叶和人行道视线。', ['fronts', 'curb', 'glass']),
      district('lujiazui', 'doing', '金茂大厦三个入口有独立灯光，核心塔楼已能近距离观察。', '核对入口投光、幕墙高光和三座塔楼的远近切换。', ['far', 'weather', 'lights']),
      district('pudongRiverfront', 'pass', '修复拾步街转弯缺口、雨夜路面横纹与路口灯色。富都平台上岸后连续右移能被栏杆挡住，跳水露头时倒影随视角更新。', '东昌路、富城路、拾步街与陆家嘴环路的车流，晴天和雨夜驾驶，亲水平台入水、返岸与右移。', ['network', 'bend', 'lights', 'swim', 'grip', 'rail', 'waterline'], field('pudongRiverfront', 'water02/sd-turn-jump-open', '转身跳水后露头首帧')),
      district('yuGarden', 'pass', '进入湖心亭时先对准茶室门口。桥面双向各走约 97 米，34 处栏杆均有阻挡。独立测试进程在桥上折返，退出再开后位置和朝向一致。', '网页地图入口、昼夜水面与步行。另用 7c 独立运行时测试豫园分区跨进程读档，未测整城。', ['weather', 'atlas'], field('yuGarden', 'garden01/yuGardenLake-night', '九曲桥与湖心亭夜景')),
      district('jingan', 'pass', '从世界地图进入山门，第一段实走 2.49 米。三条门道和 25 级台阶做了往返检查，四处实墙均能阻挡。', '山门入口、金顶屋檐、昼夜照明与步行落点。', ['atlas', 'weather'], field('jingan', 'temple01/jinganTempleGate-night', '静安寺山门夜景')),
      district('shiliupu', 'doing', '丹凤路门洞环线实走 77 米，回民小学门前约 55 米。陆家宅支路替换 10 个原轮廓，方浜中路补 24 段店面，已查看聚奎街西口及方浜中路。', '从聚奎街西口沿店面实走，再核对后排屋顶和支弄交界。丹凤阁和起凤旧址待补。', ['atlas', 'far', 'weather'], riverView('panorama43b', 'shiliupuFangbangRoad', '方浜中路沿街')),
      district('dongjiadu', 'doing', '中华路实走约 93 米，国货路店前约 83 米，普育菜市场一线约 225 米。已调整小南门站 1 号口的两块站牌和下行踏步，复查了夜景和国货路行道树。', '实走改过的小南门站下行台阶，核对院落、幼儿园外墙和沿街净空。地下站厅未开放。', ['atlas', 'far', 'weather'], riverView('atlasStreet43', 'dongjiaduGuohuoWalk', '国货路沿街')),
      district('bansongyuan', 'doing', '已看飞轮广场、活水公园步道和鱼鳞塘床。已查看设计中心、渡口与桥下球场。', '复核长廊与亲水平台通行，核对沿街旧厂房外墙。', ['atlas', 'far', 'weather'], riverView('panorama30', 'bansongLivingWater', '活水公园亲水步道')),
      district('jiangnan', 'doing', '世博连廊及两端楼梯实走约 650 米。复核了三号船坞、远望一号、工业博物馆与局门路。海外滩新增 16 组，查看了缤纷城入口及中庭天幕。', '在网页从打浦路走到江滨路。上层连桥目前仅供远观，天幕和部分屋面按参考图估算。', ['atlas', 'far', 'weather'], riverView('panorama43b', 'jiangnanBinfenAtrium', '缤纷城中庭')),
      district('laobaidu', 'doing', '浦城路、浦电路、张家浜沿街已逐段走过。浦南加油站实走约 74 米。张家浜、仁恒、茂兴新增 14 组，已查看仁恒临街入口。', '从塘桥新路北门实走茂兴院落，复查沿街低层立面和仁恒骑楼转角净空。', ['atlas', 'far', 'weather'], riverView('panorama43b', 'laobaiduYanlordView', '仁恒广场')),
      district('tangqiao', 'doing', '塘桥渡口至江边实走 70 米，塘桥新路 87 号沿街实走 90 米，已核对门牌和自行车停靠区。', '核对后院两座配楼的楼高和入口，实走小路。', ['atlas', 'far', 'weather'], riverView('panorama33b', 'tangqiaoBureauFront', '塘桥新路沿街')),
      district('nanmatou', 'doing', '两条高架道各走约 592 米，另骑行 592 米。南栈入水、游回和翻栏上岸通过。本轮查看了南浦大桥下砖房、步道和北坡。', '按最新坡道复走桥上和桥下，确认三条车道不再受阻。轻量回退仍使用旧坡。', ['atlas', 'far', 'weather'], riverView('panorama43b', 'nanmatouBrickFront', '南浦大桥下步道')),
      district('huabin', 'doing', '华滨家园已接入 12 处楼体，南门、东环和西侧分别实走 527、652、139 米。平福路桥头台阶、过桥和罗城路步桥分别走通约 114、147、171 米。已查看中恒苑门和长桥入口。', '实走中恒苑北门和龙瑞路内院，复查桥西岸空地、停车带与小区窗带。罗城路以西还有简化住宅。', ['atlas', 'far', 'weather'], riverView('panorama43a', 'huabinGardenZhongEntry', '平福路中恒苑门前')),
      district('expo', 'pass', '北广场、入口柱廊和卢浦大桥逐一切换。日夜两次都能看清桥拱，入口和门廊没有缺面。', '展馆门前、柱廊、卢浦大桥日夜远景，不含周边楼群。', ['weather', 'far'], field('expo', 'expo01/expoExhibitionEaves-day', '展览馆柱廊与桥体')),
      district('houtan', 'pass', '已校正木栈道和 15 号望江驿脚下的高度。复测北侧与中廊贴地，东段最大误差约 1.1 厘米。', '内塘木平台、柳岸、南侧草坡和望江驿中廊、侧坡。', ['far', 'weather'], field('houtan', 'park01/bankAH02-day', '内塘木栈道')),
      district('qiantan', 'pass', 'T5 横转和推拉的窗格闪烁均下降。T3 按规划许可保留 75.8 米，与另一版设计剖面相差 9.9 米，竣工高度仍待核实。', 'T5 自动画质下的四段运动、T3 高度依据和三个角度、晶耀前滩日夜实拍。', ['moire', 'far', 'weather'], field('qiantan', 't302/bankE10-day', '晶耀前滩日间外观')),
      district('xuhuiAirfield', 'pass', '从车道正对三辆车前进，都在车前停下。横移后继续前进约 2.96 米，能正常绕车。', '龙华机场三个车位步行碰撞、侧向绕行和相邻落点。', ['aircars', 'landing'], field('xuhuiAirfield', 'cars05/N27B-stop', '龙华停车位正面拦停')),
      district('puxiRiverfront', 'doing', '跑道、步道和亲水区域均可进入。', '沿岸连续走一遍，确认栏杆、路缘、出水后的回岸动作。', ['landing', 'weather']),
      district('xuhuiTanks', 'pass', '无人机切到步行后，低层和高层的第一步都保持原高度。旧档刷新后落点一致，贴墙处能走出。', '花径上下层、近墙旧存档、相邻停车位。已深陷墙内的旧档仍需按 R 回到路面。', ['park', 'landing', 'aircars'], field('xuhuiTanks', 'top01/upper-stop', '花径上层步行')),
      district('alibaba', 'doing', 'X5 栋 406 室网页重试、刷新和后退均已复验。', '复测独立版进楼、室内声与园区对岸夜景。房间尺寸为视频估算。', ['office', 'save', 'handoff', 'sound']),
      district('westBundDream', 'pass', '补齐石铺地和坡板间的步行接缝。波浪栈道往返约 363 米无卡停。向江面跳出仍能入水。', '从地图进入江畔，切换一号楼、四号楼和夜景。步道往返另以三种帧率复测。', ['atlas', 'weather'], field('westBundDream', 'atlas04/westBundDreamWalk-day', '梦中心江畔步道')),
      district('westBundMediaPort', 'pass', '修正北侧和西侧路缘落差。三处入口往返无卡停，台阶步行和背光窗格已复拍。', '地图进入台阶、三处街道交界、黄昏幕墙和夜间全景。', ['atlas', 'weather'], field('westBundMediaPort', 'atlas10/westBundMediaSteps-dusk', '西岸传媒港背光台阶')),
    ],
    deferred: ['iPhone 和 iPad', '安卓及其他移动设备', '独立触屏与实体手柄'],
  };
})();
