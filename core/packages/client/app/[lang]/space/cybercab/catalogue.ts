import { tr } from '@/i18n/tr';
import type { Section } from './explorer';
import type { PartId } from './kit';

export function labels() {
  const names: Record<PartId,string> = {
    shell:tr({zh:'车身与轮拱',en:'Body and arches'}),
    roof:tr({zh:'车顶',en:'Roof'}),
    glass:tr({zh:'前风挡',en:'Windshield'}),
    front:tr({zh:'前舱盖与保险杠',en:'Hood and front fascia'}),
    tail:tr({zh:'车尾与行李舱',en:'Tail and trunk'}),
    leftDoor:tr({zh:'左侧蝴蝶门',en:'Left butterfly door'}),
    rightDoor:tr({zh:'右侧蝴蝶门',en:'Right butterfly door'}),
    lights:tr({zh:'前后灯组',en:'Lighting'}),
    cockpit:tr({zh:'仪表台',en:'Dashboard'}),
    display:tr({zh:'中控触屏',en:'Touchscreen'}),
    leftSeat:tr({zh:'左座与安全带',en:'Left seat and belt'}),
    rightSeat:tr({zh:'右座与安全带',en:'Right seat and belt'}),
    trim:tr({zh:'内衬与中控台',en:'Trim and console'}),
    chassis:tr({zh:'车架',en:'Frame'}),
    suspension:tr({zh:'悬架与转向',en:'Suspension and steering'}),
    brakes:tr({zh:'制动盘与卡钳',en:'Disc and caliper'}),
    tires:tr({zh:'轮胎',en:'Tire'}),
    rims:tr({zh:'轮辋与螺栓',en:'Rim and bolts'}),
    covers:tr({zh:'低风阻轮盖',en:'Aero cover'}),
    battery:tr({zh:'电池托盘与外壳',en:'Pack enclosure'}),
    cells:tr({zh:'圆柱电芯',en:'Cylindrical cells'}),
    charger:tr({zh:'充电接口',en:'Charge port'}),
    cooling:tr({zh:'冷却系统',en:'Cooling system'}),
    power:tr({zh:'逆变器',en:'Inverter'}),
    motor:tr({zh:'定子与三相绕组',en:'Stator and windings'}),
    rotor:tr({zh:'永磁转子',en:'Permanent magnet rotor'}),
    gears:tr({zh:'减速器与差速器',en:'Reduction and differential'}),
    shafts:tr({zh:'传动半轴',en:'Half shafts'}),
  };
  const titles: Record<Section,string> = {
    car:tr({zh:'整车',en:'Car'}), cabin:tr({zh:'座舱',en:'Cabin'}),
    frontWheel:tr({zh:'前轮',en:'Front wheel'}), rearWheel:tr({zh:'后轮',en:'Rear wheel'}),
    drive:tr({zh:'电驱',en:'Drive'}),pack:tr({zh:'电池',en:'Battery'}),frame:tr({zh:'底盘',en:'Chassis'}),
  };
  const details: Record<Section,string> = {
    car:tr({zh:'拖动旋转，滚动或双指缩放。点车上部件单独查看，点列表里的眼睛拆装部件。',
      en:'Drag to orbit. Scroll or pinch to zoom. Select a part to inspect it, or use the eye to remove it.'}),
    cabin:tr({zh:'双座空间没有方向盘和踏板。打开蝴蝶门，转到侧面看门铰链、杯架和安全带。',
      en:'Two seats, no steering wheel or pedals. Swing the doors up and orbit to see the hinges, cup holders and belts.'}),
    frontWheel:tr({zh:'215/60 R18。前轮负责驱动和转向。轮毂带动制动盘旋转，卡钳保持在支架上。',
      en:'215/60 R18. The front wheels steer and drive. The disc spins with the hub while the caliper stays on its mount.'}),
    rearWheel:tr({zh:'225/60 R21。后轮比前轮大。移开金色轮盖，能看到轮辋螺孔、气门和制动盘。',
      en:'225/60 R21. The larger rear wheel hides its bolts, valve and brake disc behind the gold aero cover.'}),
    drive:tr({zh:'逆变器给三相绕组供电，旋转磁场带动永磁转子。两级齿轮把转速降至 1/11，再由差速器和半轴驱动前轮。蓝橙色表示电流方向。',
      en:'Three-phase current creates a rotating field that spins the rotor. Two gear stages reduce speed 11 to 1 before the differential drives the front wheels. Blue and orange indicate current direction.'}),
    pack:tr({zh:'地板下的电芯向逆变器输出直流电。减速回收时，前轮反拖电机发电，电能回到电池。',
      en:'Underfloor cells supply DC to the inverter. During regeneration the front wheels drive the motor as a generator to recharge the pack.'}),
    frame:tr({zh:'车架承载座舱和电池。支柱、弹簧与摆臂控制车轮上下运动，半轴把扭矩送到前轮。',
      en:'The frame supports the cabin and pack. Struts, springs and control arms guide wheel travel. Half shafts carry torque to the front wheels.'}),
  };
  return {titles,names,details};
}

// Short notes point to features that can be found on each isolated part.
export function partNote(id:PartId) {
  switch (id) {
    case 'shell':return tr({zh:'从车底向上看轮拱内衬。后轮直径较大，后轮拱也留出了更大的空间。',en:'Look up inside the arches. The rear pair allow more clearance for the larger wheels.'});
    case 'roof':return tr({zh:'车顶向后逐渐收低。旋转到内侧可以看到前柱的饰板和风挡密封边。',en:'Turn the tapering roof over to see the A-pillar trim and windshield seals.'});
    case 'glass':return tr({zh:'弯曲的前风挡沿两侧 A 柱向上收窄，顶端接入车顶。',en:'The curved windshield narrows between the A-pillars as it meets the roof.'});
    case 'front':return tr({zh:'翻到正面看横向灯带的安装缝、中央摄像头和下方进风口。',en:'Look head-on for the light bar seam, center camera and lower intake.'});
    case 'tail':return tr({zh:'从后方看尾门的折线与牌照槽，再转到内侧查看行李舱。',en:'Find the tail crease and plate recess, then rotate to the luggage compartment.'});
    case 'leftDoor':case 'rightDoor':return tr({zh:'开门时留意前柱旁的倾斜转轴。内侧能看到扬声器、拉杆和门锁。',en:'Watch the angled hinge beside the front pillar. The speaker, latch and release are on the inside.'});
    case 'lights':return tr({zh:'前后灯带沿车身两端延伸。转到侧面，可以看到示廓灯与灯罩的厚度。',en:'Rotate to the side to see the marker lamps and the depth of the light bar lenses.'});
    case 'cockpit':return tr({zh:'横贯座舱的仪表台保留了出风口和装饰条，前方没有方向盘和踏板。',en:'Follow the vent and accent strip across the dashboard. The cabin has no steering wheel or pedals.'});
    case 'display':return tr({zh:'乘车时这里显示车速、档位、行驶距离与附近道路。地图直接使用上海场景的路网。',en:'On a ride the screen shows speed, gear, distance and nearby streets from the Shanghai scene.'});
    case 'leftSeat':case 'rightSeat':return tr({zh:'观察头枕和靠背之间的包边、座面缝线与安全带。转到下方可见座椅滑轨。',en:'Inspect the piping, stitching and belt. Orbit below the cushion to find the seat rails.'});
    case 'trim':return tr({zh:'从上方看两个杯槽、抓片与中控台，再转到屏幕下方找充电接口。',en:'Look down into the cup holders and retaining tabs, then under the display for the charging ports.'});
    case 'chassis':return tr({zh:'两根纵梁由横梁连接。中间的平坦区域留给电池包，前端支承电驱总成。',en:'Crossmembers join the longitudinal rails. The center accommodates the battery and the nose supports the drive unit.'});
    case 'suspension':return tr({zh:'摆臂控制车轮运动轨迹，弹簧承受载荷，减振器抑制弹簧反复跳动。',en:'Control arms guide the wheel, springs support the load and dampers limit repeated bouncing.'});
    case 'brakes':return tr({zh:'点运转看制动盘随轮毂转动。橙色卡钳固定在支架上，刹车时两侧摩擦片夹紧盘面。',en:'Run the hub to see the disc rotate while the orange caliper stays fixed. Pads squeeze the disc to slow it.'});
    case 'tires':return tr({zh:'放大胎侧可读到规格。前两组数字分别表示胎宽和扁平比，R 后的数字是轮辋直径，单位为英寸。',en:'Zoom into the sidewall. The first two values are tire width and aspect ratio. The number after R is rim diameter in inches.'});
    case 'rims':return tr({zh:'五个螺孔把轮辋固定到轮毂上。转到轮辐背面，可看到充气气门和安装面。',en:'Five bolt holes locate the wheel on the hub. Inspect the valve and mounting face behind the spokes.'});
    case 'covers':return tr({zh:'外面是低风阻的金色圆盘。翻到背面，观察加强筋、卡扣和气门避让口。',en:'The smooth gold disc reduces drag. Behind it are reinforcing ribs, clips and a notch for the valve.'});
    case 'cells':return tr({zh:'圆柱电芯组成电池组。放电时化学能转化为电能，回收制动时电能重新储存。排列方式为示意。',en:'The cells convert chemical energy into electricity and store energy during regeneration. Their arrangement is illustrative.'});
    case 'battery':return tr({zh:'电池托盘和边框支承电芯。车底布置可以降低整车重心。',en:'The tray and perimeter frame support the cells. Underfloor placement lowers the center of gravity.'});
    case 'charger':return tr({zh:'沿橙色高压线追踪后部直流接口到电池包的连接。',en:'Follow the orange high-voltage cables from the rear DC port toward the pack.'});
    case 'cooling':return tr({zh:'冷却液把电池和电驱产生的热量送到换热器。放大查看前端散热片与管路。',en:'Coolant carries heat from the pack and drive unit to the heat exchanger. Inspect the fins and hoses at the front.'});
    case 'power':return tr({zh:'逆变器把电池直流电转换成三相交流电。回收制动时，功率器件让电能反向流回电池。',en:'The inverter turns battery DC into three-phase AC. During regeneration it routes electrical power back to the pack.'});
    case 'motor':return tr({zh:'三相绕组依次通电，磁场沿定子内侧旋转。点运转，蓝色和橙色表示相反的电流方向。',en:'Three-phase current creates a rotating field inside the stator. Select Run to see opposite current directions in blue and orange.'});
    case 'rotor':return tr({zh:'转子里的永磁体跟随旋转磁场运动。轴端将扭矩传给第一级小齿轮。',en:'Permanent magnets follow the rotating magnetic field. The shaft delivers torque to the first pinion.'});
    case 'gears':return tr({zh:'示意齿轮的两级齿数分别为 18 带 54 和 18 带 66。电机转 11 圈，直行时前轮转 1 圈。',en:'The cutaway uses 18 to 54 teeth and 18 to 66 teeth. Eleven motor revolutions give one wheel revolution in a straight line.'});
    case 'shafts':return tr({zh:'差速器允许左右前轮在转弯时以不同转速行驶。半轴两端的等速万向节在转向时仍能传递扭矩。',en:'The differential lets the front wheels turn at different speeds. Constant-velocity joints carry torque as the wheels steer.'});
  }
}
