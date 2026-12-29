import type { FleetModel, PartId, XYZ, parts } from './kit';

type Text = { zh: string; en: string };
type Part = {
  id: PartId;
  group: 'shell' | 'cab' | 'drive' | 'frame' | 'wheels';
  name: Text;
  detail: Text;
  offset: XYZ;
};

// Key each model separately. A part shared by both kits can have different
// functions, mounting points and clearances. Object order is the workshop order.
type ModelIds<Prefix extends 'u9' | 't'> =
  (typeof parts)[Extract<keyof typeof parts, `${Prefix}-${string}` | 'wheels'>][number];
type Info = Omit<Part, 'id'>;

function item(group: Part['group'], offset: XYZ, zh: string, en: string, zhDetail: string, enDetail: string): Info {
  return { group, offset, name: { zh, en }, detail: { zh: zhDetail, en: enDetail } };
}

// BYD, U9 Xtreme technical notes and the U9 body and cabin:
// https://www.byd.com/us/news-list/Fresh-record-for-YANGWANG-U9-Xtreme-now-the-fastest-electric-hypercar-at-Nordschleife
// https://www.byd.com/us/news-list/The-fastest-gets-faster-YANGWANG-U9-Xtreme-tops-500km-h-to-set-new-global-speed-record-Abu-Dhabi
// https://www.yangwangauto.com/u9-detail-page
const u9x = {
  nose: item('shell', [0, .96, -1.28], '前舱盖与前围', 'Hood and front fascia',
    '车头的开口把迎面气流引向散热器。', 'Openings in the nose channel air to the radiators.'),
  splitter: item('shell', [0, -.22, -1.67], '前铲', 'Front splitter',
    '前铲把气流分到上下两侧，减少高速行驶时车头上浮。', 'The splitter divides the airflow above and below its edge to reduce front lift at speed.'),
  headlights: item('shell', [0, 1.68, -1.76], '前灯组', 'Headlights',
    '主灯照亮前路，两侧的放射状灯带勾出车头轮廓。', 'The main beams light the road. Strips fan out on either side to outline the nose.'),
  flanks: item('shell', [-2.4, 2.02, 0], '车身侧围', 'Body sides',
    '轮拱给车轮留出活动空间，侧面的曲面引导气流绕过车身。', 'The arches leave room for wheel travel. Curved panels guide air along the sides.'),
  doors: item('shell', [2.94, 1.84, .18], '蝶翼门', 'Butterfly doors',
    '门扇绕前端的斜轴向外上方翻起，露出低矮的座舱。', 'Each door swings up and out around an angled front hinge to open the low cockpit.'),
  mirrors: item('shell', [0, 1.35, -.64], '外后视镜', 'Side mirrors',
    '镜座固定在门上，开门时后视镜和侧窗一起向上翻起。', 'The mirrors mount on the doors and rise with the side windows as the doors open.'),
  windscreen: item('shell', [0, 2.09, -2.36], '前后风挡', 'Windshield and rear glass',
    '前风挡引导气流爬升到车顶，后风挡沿着车顶向车尾倾斜。', 'The windshield directs air over the roof. The rear glass slopes down toward the tail.'),
  canopy: item('shell', [0, 2.42, .09], '座舱顶盖', 'Canopy',
    '顶盖在座椅后方向下收窄，引导气流滑向车尾。', 'The roof tapers behind the seats to guide air down toward the tail.'),
  deck: item('shell', [0, .99, 1.26], '后舱盖与后围', 'Rear deck and fascia',
    '后舱盖覆盖后轴上方的电驱系统，尾端衔接后围。', 'The deck covers the rear drive units and meets the fascia at the tail.'),
  tailLights: item('shell', [0, 1.61, 1.8], '后灯组', 'Rear lights',
    '尾灯标出车尾的位置，制动时刹车灯亮起，提醒后车减速。', 'The tail lamps mark the rear of the car. The brake lights signal when it slows down.'),
  wing: item('shell', [0, 1.96, 1.23], '天鹅颈尾翼', 'Swan-neck rear wing',
    '弯曲的支架从上方吊住翼面，让下方气流顺畅通过，产生下压力。', 'Curved mounts hold the wing from above, leaving the underside clear for airflow that generates downforce.'),
  diffuser: item('shell', [0, -.22, 1.66], '后扩散器', 'Rear diffuser',
    '向上张开的通道让车底气流在车尾逐渐减速，帮助维持车底低压。', 'The widening channels slow air as it exits at the rear, helping keep pressure low under the car.'),

  dash: item('cab', [0, .76, -.8], '仪表台', 'Dashboard',
    '仪表中央显示车速，左侧显示挡位。右侧正值表示驱动功率占比，负值表示回收功率占比。', 'Speed is in the center and gear on the left. On the right, positive percentages show drive power and negative ones show regenerative power, each relative to its own maximum.'),
  wheel: item('cab', [-1.1, .97, -.23], '方向盘', 'Steering wheel',
    '转动方向盘，前轮就会偏转。下方的平边给驾驶员的腿部留出空间。', 'Turning the wheel angles the front tires. The flat bottom leaves more legroom.'),
  console: item('cab', [1.66, .7, .06], '中控台与屏幕', 'Center console and display',
    '中控屏显示电机转速，俯视图同步显示前轮转向和车门开合。', 'The display shows motor speed. Its overhead view tracks the front wheels and doors as they move.'),
  seats: item('cab', [0, 1.63, .15], '运动座椅与安全带', 'Sport seats and belts',
    '靠背和坐垫两侧向内包裹，过弯时托住肩背和大腿。', 'Raised side bolsters support the torso and thighs as the car corners.'),
  trim: item('cab', [0, 1.06, .21], '座舱内衬与踏板', 'Cabin trim and pedals',
    '驾驶席脚下从左到右是歇脚板、制动踏板和加速踏板。加减速时，右侧两块踏板会随之动作。', 'From left to right are the footrest, brake and accelerator. The two pedals move as the car brakes or accelerates.'),

  battery: item('drive', [0, -2.19, 0], '电池包壳体', 'Battery enclosure',
    '壳体在座舱下方支承和保护电芯，电池靠近地面有助于降低重心。', 'The enclosure protects the cells beneath the seats. This position lowers the center of gravity.'),
  modules: item('drive', [0, -1.89, 0], '刀片电芯', 'Blade cells',
    '成排的长电芯向电驱系统供电，减速时还能储存回收的电能。', 'Rows of long cells power the motors and store energy recovered during braking.'),
  inverters: item('drive', [-2.18, .28, 0], '逆变器', 'Inverters',
    '逆变器把电池的直流电变成交流电，通过调节电流控制电机扭矩。', 'The inverters convert battery DC to AC and regulate current to control motor torque.'),
  motors: item('drive', [0, -.48, 0], '电机外壳与定子', 'Motor housings and stators',
    '四台电机各驱动一个车轮。固定的定子绕组通电后产生旋转磁场。', 'Each wheel has its own motor. Current in the stationary windings creates a rotating magnetic field.'),
  rotors: item('drive', [0, -.48, -.44], '电机转子', 'Motor rotors',
    '转子跟随磁场在定子内部旋转，轴端带动减速器的齿轮。', 'Each rotor spins inside its stator and drives the reduction gears through its shaft.'),
  reduction: item('drive', [0, -.48, .45], '减速器', 'Reduction gears',
    '剖面中，小齿轮带动大齿轮，中间轴反向旋转。经过两级减速，输出轴转得更慢，扭矩更大。', 'In this cutaway, the small gears drive larger ones. The middle shaft spins in reverse. Two stages reduce speed and increase torque.'),
  coolant: item('drive', [0, -.89, 0], '液冷系统', 'Liquid cooling system',
    '冷却液沿管路循环，把电池和电机的热量带到前后两组散热器。', 'Coolant carries heat from the battery and motors to radiators at the front and rear.'),

  tub: item('frame', [0, -.025, 0], '碳纤维单体壳', 'Carbon fiber monocoque',
    '座舱本身就是承力结构，连接前后车架，抵抗过弯时的车身扭转。', 'The cabin forms a structural shell that links the front and rear frames and resists twisting in turns.'),
  subframes: item('frame', [0, -1.49, 0], '前后副车架', 'Front and rear subframes',
    '副车架固定电驱和悬架，把车轮传来的力分散到车身上。', 'The subframes carry the motors and suspension and spread wheel loads into the body.'),
  arms: item('frame', [0, -2.08, .03], '悬架控制臂', 'Suspension arms',
    '车轮上下跳动时，控制臂绕连接点摆动，限定车轮的运动轨迹。', 'As the wheels rise and fall, the arms pivot at their mounts to guide each wheel along its path.'),
  dampers: item('frame', [2.45, .48, 0], '云辇-X 主动悬架', 'DiSus-X active suspension',
    '四个车轮的悬架可独立调节，减轻刹车时的点头和过弯时的侧倾。', 'Independent adjustments at each wheel limit nose dive under braking and body roll in turns.'),
  shafts: item('frame', [0, -.4, -.44], '传动半轴', 'Half shafts',
    '半轴把减速器的扭矩传给轮毂。两端的关节能随悬架运动改变角度。', 'Half shafts carry torque from the gears to the hubs. Joints at each end flex as the suspension moves.'),

  // The viewer also moves each wheel corner out along its local X direction.
  frontTires: item('wheels', [0, .1, -1.18], '前轮半热熔胎', 'Front semi-slicks',
    '前胎随转向改变朝向，胎面与路面之间的侧向力让车身转弯。', 'The front tires steer. Sideways force at their contact patches turns the car.'),
  frontRims: item('wheels', [0, .25, -.43], '前轮圈', 'Front rims',
    '轮圈固定轮胎边缘，轮辐把轮胎受到的力传到轮毂。', 'The rim seats the tire beads. The spokes transfer loads from the tire to the hub.'),
  rearTires: item('wheels', [0, .1, 1.18], '后轮半热熔胎', 'Rear semi-slicks',
    '加速时后轮载荷增大，大面积橡胶胎面在干燥路面上提供抓地力。', 'Acceleration shifts load to the rear. Broad tread blocks grip dry pavement.'),
  rearRims: item('wheels', [0, .25, .43], '后轮圈', 'Rear rims',
    '后轮圈随轮毂旋转，通过与胎圈的接触带动轮胎。', 'Each rear rim spins with its hub and drives the tire through contact with the beads.'),
  hubs: item('wheels', [0, .7, 0], '轮毂与紧固件', 'Hubs and fasteners',
    '轮毂连接半轴和轮圈，紧固件把轮圈压紧在安装面上。', 'Each hub connects a half shaft to a wheel. Fasteners clamp the wheel against the hub face.'),
  brakes: item('wheels', [0, -.28, 0], '碳陶制动盘与卡钳', 'Carbon ceramic brakes',
    '制动盘随车轮转动，卡钳留在支架上。刹车时，摩擦片从两侧夹紧盘面。', 'The disc spins with the wheel while the caliper stays on its mount. The pads squeeze both faces to slow the disc.'),
} satisfies Record<ModelIds<'u9'>, Info>;

// John Deere 6R mid-frame models, controls, AutoPowr and rear implements:
// https://www.deere.com/assets/pdfs/common/products/tractors/jd1448-6r-brochure-2021.pdf
// https://www.deere.com/assets/pdfs/common/qrg/6r-my22-row-tractors-6r-165-6r-185.pdf
const tractor = {
  bonnet: item('shell', [0, 1.61, -.97], '发动机罩', 'Engine hood',
    '长机罩覆盖纵向排列的六个气缸，隔开机舱和外界的泥水。', 'The long hood shields the inline six-cylinder engine from mud and spray.'),
  grille: item('shell', [0, .42, -1.24], '进气格栅', 'Front grille',
    '风扇把空气从格栅吸入散热器，网孔挡住较大的草叶和杂物。', 'The fan draws air through the grille to the radiator. The mesh catches leaves and larger debris.'),
  headlights: item('shell', [0, 1.07, -1.66], '车头灯', 'Headlights',
    '机罩前端的灯组照亮前方道路。', 'Lights at the front of the hood illuminate the road ahead.'),
  weights: item('shell', [0, -.62, -1.04], '前配重', 'Front ballast',
    '后悬挂提起重农具时，前配重帮助前轮压住地面，保持转向能力。', 'When the hitch lifts a heavy implement, ballast keeps weight on the front tires so they can steer.'),
  exhaust: item('shell', [1.17, .34, -.26], '排气立管', 'Exhaust stack',
    '立管沿驾驶室右前柱向上延伸，把发动机废气排到高处。', 'The stack beside the right front cab pillar routes engine exhaust upward.'),
  tanks: item('shell', [0, -.98, .24], '柴油箱与尿素箱', 'Fuel and DEF tanks',
    '大油箱给发动机供油，蓝盖小箱装的是处理尾气用的车用尿素溶液。', 'The large tank supplies diesel. The smaller tank with the blue cap holds diesel exhaust fluid.'),
  steps: item('shell', [0, .14, .08], '登车踏板', 'Access steps',
    '踏板从两轮之间逐级升到门槛，方便进出高位驾驶室。', 'Steps between the wheels lead up to the raised cab entrance.'),
  fenders: item('shell', [0, 1.03, -.04], '前后挡泥板', 'Fenders',
    '挡泥板顺着轮胎弧面延伸，拦住胎纹甩起的泥土和碎石。', 'Curved guards above the tires catch mud and stones thrown by the tread.'),
  tailLights: item('shell', [0, 1.1, 1.6], '后灯组', 'Rear lights',
    '左右灯组标出车尾宽度，制动时向后方车辆发出提示。', 'The lamps outline the width of the tractor and signal braking to traffic behind.'),

  cab: item('cab', [0, 2.06, .75], '驾驶室骨架', 'Cab frame',
    '地板和立柱支承门窗与顶棚，把驾驶位置抬到后桥上方。', 'The floor and pillars support the doors, windows and roof, placing the operator above the rear axle.'),
  glass: item('cab', [0, 2.07, 2.91], '玻璃门与风挡', 'Glass doors and windows',
    '两侧玻璃门绕后缘的铰链向外打开，前后风挡方便驾驶员观察作物和农具。', 'The glass doors swing outward on rear hinges. Front and rear windows give a view of crops and implements.'),
  roof: item('cab', [0, 2.53, .75], '顶棚与工作灯', 'Roof and work lights',
    '顶棚四周的工作灯照亮作业区域。顶部的卫星接收机用于定位。', 'Work lights around the roof illuminate the field. The satellite receiver on top provides positioning data.'),
  mirrors: item('cab', [0, 1.42, -.53], '外后视镜', 'Side mirrors',
    '长支臂把镜面伸到驾驶室外侧，方便越过宽大的后轮观察农具。', 'Long arms extend the mirrors past the cab for a view beyond the wide rear tires.'),
  dash: item('cab', [0, .54, -.28], '转向柱与立柱仪表', 'Steering column and display',
    '右前立柱上显示发动机转速和行驶速度。变速箱能让两者分别变化。', 'The display on the right front pillar shows engine and ground speed. The transmission lets them vary independently.'),
  wheel: item('cab', [0, .69, .18], '方向盘', 'Steering wheel',
    '转动方向盘时，液压转向系统推动前轮偏转。', 'Turning the steering wheel directs hydraulic pressure to angle the front wheels.'),
  seats: item('cab', [.09, .48, .47], '悬浮座椅', 'Suspension seat',
    '座椅底座能上下伸缩，缓冲田间颠簸。右手边的操纵台跟着座椅一起移动。', 'The suspension under the seat cushions bumps in the field. The right-hand console moves with the seat.'),
  console: item('cab', [2.19, .62, .25], '右侧操纵台', 'Right-hand console',
    '驾驶员用右手操纵农具，屏幕上的俯视图显示前轮转角和后悬挂的升降。', 'The operator controls the implement with the right hand. The display tracks steering angle and hitch height.'),
  pedals: item('cab', [0, .19, -.77], '踏板组', 'Foot controls',
    '左侧是离合器踏板，中间并排的两块是制动踏板，右侧是加速踏板。', 'The clutch pedal sits on the left, the paired brake pedals in the middle and the accelerator on the right.'),

  block: item('drive', [0, .12, -.14], '直六缸体', 'Inline-six block',
    '六个气缸沿车身前后排成一列。缸壁引导活塞上下运动。', 'Six cylinders run in line from front to rear. Their walls guide the pistons up and down.'),
  head: item('drive', [0, .79, -.16], '气缸盖', 'Cylinder head',
    '缸盖封住气缸上端，进排气门按顺序开启，让新鲜空气进入、废气排出。', 'The head closes the cylinders. Timed valves admit fresh air and release exhaust gases.'),
  pistons: item('drive', [-.84, .34, -.22], '活塞与连杆', 'Pistons and rods',
    '燃烧产生的高压气体推动活塞下行，连杆把推力传给曲轴。', 'Expanding gases push each piston down. Its connecting rod transfers that force to the crankshaft.'),
  crank: item('drive', [-1.07, -1, -.74], '曲轴与飞轮', 'Crankshaft and flywheel',
    '连杆推着曲柄转动。曲轴后端的大飞轮靠惯性减小每次做功之间的转速波动。', 'The rods push on offset crankpins to turn the shaft. The heavy flywheel smooths out speed changes between power strokes.'),
  intake: item('drive', [-1.78, .95, -.46], '进气系统', 'Air intake',
    '空气经过滤芯除去田间尘土，再沿进气管进入发动机。', 'A filter removes field dust before air travels through the intake to the engine.'),
  turbo: item('drive', [.71, .26, -.18], '涡轮增压器', 'Turbocharger',
    '废气推动涡轮，带动同轴的压气机把更多空气压入气缸。从进气口能看到旋转的叶轮。', 'Exhaust spins a turbine that drives the compressor on the same shaft. The spinning compressor wheel is visible through the inlet.'),
  radiator: item('drive', [0, .04, -.72], '散热器', 'Radiator',
    '发动机的冷却液流过细管，穿过散热片的空气把热量带走。', 'Hot coolant flows through narrow tubes. Air passing through the fins carries away the heat.'),
  cvT: item('drive', [.04, .36, .16], 'AutoPowr 无级变速箱', 'AutoPowr transmission',
    '剖面里的行星齿轮一边自转，一边绕中心齿轮转动。变速箱连续调节传动比，保持作业速度。', 'The planet gears spin as they orbit the central gear. The transmission varies its ratio smoothly to hold ground speed.'),
  prop: item('drive', [0, -1.18, .05], '前桥传动轴', 'Front drive shaft',
    '纵向传动轴从变速箱伸向前桥，接通前轮驱动时把扭矩传到前轮。', 'This shaft runs forward from the transmission and carries torque to the front axle when front drive is engaged.'),
  pto: item('drive', [0, -.99, 1.96], '后动力输出轴与牵引杆', 'Rear PTO and drawbar',
    '护罩下方的花键轴旋转，给农具提供动力。更低处的牵引杆用来连接拖车。', 'The splined shaft under the guard spins to power an implement. The drawbar below it connects a trailer.'),

  frame: item('frame', [0, -.26, 0], '全车架', 'Full frame',
    '两根纵梁连接前后桥，承受发动机、驾驶室和农具传来的载荷。', 'Two long rails link the axles and carry loads from the engine, cab and implements.'),
  axles: item('frame', [0, -1.08, 0], '前后车桥', 'Front and rear axles',
    '车桥支承车身，桥内的差速器允许左右车轮在转弯时以不同速度旋转。', 'The axles support the tractor. Their differentials let the inner and outer wheels turn at different speeds in a bend.'),
  hydraulics: item('frame', [0, .92, 1.7], '提升油缸与液压接口', 'Lift cylinders and couplers',
    '压力油推动油缸伸缩，通过连杆升降后悬挂。上方的成对接口连接农具油管。', 'Hydraulic cylinders move the linkage to raise or lower the hitch. The paired couplers above accept implement hoses.'),
  ballast: item('frame', [0, 0, 2.15], '900 kg 后配重', '900 kg rear weight',
    'Q-Bloq 铸铁配重用三根销轴连接后悬挂。分别装上和卸下配重试车，比较加速时间和制动距离。', 'Three pins secure the Q-Bloq weight to the rear hitch. Compare acceleration times and braking distances with and without the weight.'),
  hitch: item('frame', [0, -.12, 1.19], '后置三点悬挂', 'Rear three-point hitch',
    '两根下拉杆和一根上拉杆连接农具。下拉杆抬起时，农具随之离地。', 'Two lower links and one top link attach the implement. Raising the lower links lifts it off the ground.'),

  frontTires: item('wheels', [0, .12, -1.57], '前轮农业胎', 'Front tractor tires',
    '前轮负责转向，接通前轮驱动后，凸起的胎纹也能抓住土壤向前牵引。', 'The front tires steer. When front drive is engaged, their raised lugs also bite into soil for traction.'),
  frontRims: item('wheels', [0, .34, -.12], '前轮圈', 'Front rims',
    '前轮圈固定轮胎，随转向节偏转，同时绕轮轴旋转。', 'The rims hold the front tires and pivot with the steering knuckles as they spin.'),
  rearTires: item('wheels', [0, .12, 1.73], '后轮农业胎', 'Rear tractor tires',
    '大直径后轮把载荷分散到较大面积上，人字形胎纹向后推土，带动车身向前。', 'The large rear tires spread the load. Their angled lugs push against the soil to move the tractor forward.'),
  rearRims: item('wheels', [0, .34, .12], '后轮圈', 'Rear rims',
    '宽轮圈支承后胎，两侧的轮缘把胎圈固定在轮辋上。', 'Wide rims support the rear tires. The flanges hold the tire beads in place on both sides.'),
  hubs: item('wheels', [0, 1.19, 0], '轮毂与紧固件', 'Hubs and fasteners',
    '轮毂把车桥的动力传给轮圈，一圈紧固件把车轮固定在轮毂上。', 'Each hub passes torque from the axle to the wheel. A ring of fasteners secures the wheel to the hub.'),
  brakes: item('wheels', [0, -.49, 0], '多片式制动器', 'Multi-disc brakes',
    '剖面里，旋转的摩擦片与固定的隔片交替排列。刹车时，整叠摩擦片和隔片压紧，车轮减速。', 'The cutaway shows rotating discs alternating with fixed plates. Pressing them together slows the wheels.'),
} satisfies Record<ModelIds<'t'>, Info>;

export function catalogue(model: FleetModel): Part[] {
  return Object.entries({ u9x, tractor }[model]).map(([id, info]) => ({ id: id as PartId, ...info }));
}

type Cutaway<Id extends PartId = PartId> = {
  name: Text;
  ids: Id[];
  view: XYZ;
  running: boolean;
  unit?: boolean;
};

// Directions point from the assembled selection to the camera. Keep the
// section faces open to the viewer without displacing the moving parts.
export function cutaways(model: FleetModel): Cutaway[] {
  if (model === 'u9x') return [
    // The front stator window faces up and forward, clear of the inverter.
    { name: { zh: '绕组与转子', en: 'Windings and rotors' },
      ids: ['motors', 'rotors'], unit:true, view: [-.55, .36, -1], running: true },
    { name: { zh: '两级齿轮啮合', en: 'Two-stage gearing' },
      ids: ['reduction', 'rotors'], unit:true, view: [-.62, .32, -.9], running: true },
    { name: { zh: '轮毂与制动盘', en: 'Hubs and brake discs' },
      ids: ['brakes', 'hubs', 'arms', 'dampers'], view: [-1, .34, .19], running: true },
    { name: { zh: '刀片电池剖面', en: 'Blade Battery cutaway' },
      ids: ['battery', 'modules'], view: [1, 1.65, -.58], running: false },
  ] satisfies Cutaway<keyof typeof u9x>[];

  return [
    // Omit the block so that all six rods stay visible through a full stroke.
    { name: { zh: '直六曲轴与连杆', en: 'Inline-six crank and rods' },
      ids: ['pistons', 'crank'], view: [1, .13, -.12], running: true },
    { name: { zh: '配气与喷油', en: 'Valves and injection' },
      ids: ['head', 'pistons', 'crank'], view: [1, .12, 0], running: true },
    // The air filter assembly carries the hose over the compressor inlet.
    { name: { zh: '缸盖与涡轮增压器', en: 'Cylinder head and turbo' },
      ids: ['head', 'turbo'], view: [.39, .085, -1], running: true },
    // The transmission casing has a window on the right side.
    { name: { zh: '无级变速与传动轴', en: 'AutoPowr and drive shaft' },
      ids: ['cvT', 'prop'], view: [1, .105, -.36], running: true },
    { name: { zh: '三点悬挂与动力输出', en: 'Three-point hitch and PTO' },
      ids: ['hitch', 'hydraulics', 'pto'], view: [.47, .12, 1], running: true },
    { name: { zh: '后配重与挂点', en: 'Weight and anchors' },
      ids: ['ballast','hitch','hydraulics'], view: [1,.26,.72], running: false },
  ] satisfies Cutaway<keyof typeof tractor>[];
}
