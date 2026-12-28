import { localFace, type Face } from './space-shanghai-block';
import { lifts, monitor, salon, swivel } from './space-shanghai-century-finance-fittings';
import { back, bow, head, office, pair, pi, south, type CenturyKit } from './space-shanghai-century-finance-kit';

// The high floor is a representative fit-out. No internal survey or private
// office plan is embedded. Both long faces have real window openings here.
function partitions(k: CenturyKit) {
  const { m, box, band, tile } = k;
  const h = head-office;
  const screen = (f: Face, left: number, right: number) => {
    band(m.clear, f, left, right, office, head);
    const cells = Math.ceil((right-left)/1.688);
    for (let i = 0; i <= cells; i++) {
      const u = left+(right-left)*i/cells;
      m.alloy.strut(f(u,office), f(u,head), .069);
    }
    for (const d of [.046,1.018,1.191,h-.06]) {
      tile(d < .1 || d > 3 ? m.seal : m.white, f, (left+right)/2, office+d, 0,
        right-left, d < .1 || d > 3 ? .096 : .024, .087);
    }
  };
  const east = localFace(14.27,0,pi/2);
  screen(east,4.258,6.62);
  screen(east,8.913,bow(14.27));
  screen(localFace(0,4.258,0),0,3.184);
  // Align the transom with the upper return above the pocketed door.
  band(m.clear, east, 6.62,8.913,office+2.512,head);
  tile(m.alloy,east,7.764,office+2.498,0,2.331,.114,.173);
  tile(m.walnut,east,6.549,office+h/2,0,.229,h,.188);
  tile(m.bronze,east,8.943,office+h/2,0,.089,h,.126);
  tile(m.seal,east,6.143,office+1.43,-.113,.397,.267,.098);
  tile(m.screen,east,6.143,office+1.43,-.166,.363,.236,.016);
  box(m.walnut, 8.722, office+h/2, 4.258, 11.116, h, .227);
  box(m.stone, 7.536, office+.334, 4.667, 6.46, .662, .581);
  box(m.marble, 7.536, office+.688, 4.664, 6.52, .061, .639);
  box(m.seal, 7.536, office+1.936, 4.453, 3.681, 1.984, .211);
  band(m.screen,south,5.773,9.299,office+1.033,office+2.846,4.563);
  for (let i = 0; i < 5; i++) {
    const y = office+1.326+i*.301;
    band(m.alloy,south,5.918,9.101,y,y+.014,4.571);
    band(m.lamp,south,6.092+i*.614,6.415+i*.614,office+1.194,y+.051,4.589);
  }
  for (let i = 0; i < 22; i++) {
    const u = 5.973+i*.145;
    const trend = (t: number) => office+1.619+.038*t+.174*Math.sin(.87*t)+.059*Math.cos(2*t);
    m.night.strut([u,trend(i),4.607],[u+.145,trend(i+1),4.607],.023);
  }
  for (const x of [4.511,10.568]) {
    box(m.bronze,x,office+h/2,4.393,.087,h,.096);
    box(m.night,x+.102,office+1.87,4.394,.042,2.219,.037);
  }
}

function boardroom(k: CenturyKit) {
  const { m, box, pot } = k;
  const x = 7.53, z = 10.321;
  box(m.walnut,x,office+.759,z,2.346,.092,6.311);
  box(m.bronze,x,office+.697,z,2.288,.041,6.192);
  box(m.leather,x,office+.813,z,.561,.019,6.002);
  for (const s of pair) {
    box(m.walnut,x,office+.346,z+s*2.039,1.607,.708,.273);
    box(m.bronze,x,office+.051,z+s*2.039,1.656,.1,.333);
    box(m.bronze,x+s*.339,office+.81,z,.026,.017,6.169);
    for (let i = 0; i < 4; i++) {
      const v = z+(i-1.5)*1.487;
      swivel(k,localFace(x+s*1.643,v,s*pi/2),office);
      box(m.leather,x+s*.812,office+.816,v,.517,.022,.68);
      box(m.white,x+s*.786,office+.842,v+.029,.367,.039,.471);
      m.seal.strut([x+s*.735,office+.868,v-.173],[x+s*.724,office+.868,v+.191],.019);
      box(m.seal,x+s*.249,office+.852,v,.147,.067,.337);
      m.seal.strut([x+s*.25,office+.86,v],[x+s*.396,office+1.107,v],.027);
      box(m.vermilion,x+s*.396,office+1.109,v,.05,.057,.048);
    }
    for (const d of pair) {
      m.bronze.strut([x+s*.86,head,z+d*2.877],[x+s*.86,office+2.677,z+d*2.877],.03);
    }
    m.bronze.strut([x-.87,office+2.68,z+s*2.877],[x+.87,office+2.68,z+s*2.877],.129);
    m.lamp.strut([x-.788,office+2.613,z+s*2.877],[x+.788,office+2.613,z+s*2.877],.111,4,.065);
    m.bronze.strut([x+s*.86,office+2.68,z-2.938],[x+s*.86,office+2.68,z+2.938],.129);
    m.lamp.strut([x+s*.86,office+2.613,z-2.938],[x+s*.86,office+2.613,z+2.938],.111,4,.065);
  }
  swivel(k,localFace(x,z-3.693,0),office);
  swivel(k,localFace(x,z+3.693,pi),office);
  for (const [u,v] of [[2.28,6.253],[12.827,5.597],[12.893,14.453],[1.933,17.51]]) pot(u,office,v,1.404);
}

function workspace(k: CenturyKit) {
  const { m, box, pot, cylinder } = k;
  const z = 8.67;
  for (let row = 0; row < 4; row++) {
    const x = 20.12 + row*8.31;
    box(m.white,x,office+.728,z,5.417,.074,1.662);
    box(m.textile,x,office+.983,z,5.35,.448,.078);
    box(m.seal,x,office+.654,z,5.16,.114,.274);
    for (const s of pair) {
      box(m.alloy,x+s*2.482,office+.349,z,.102,.694,1.39);
      box(m.seal,x+s*2.482,office+.048,z,.174,.089,1.5);
      const v = z+s*.228, yaw = s > 0 ? 0 : pi;
      for (let i = 0; i < 3; i++) {
        const u = x+(i-1)*1.782;
        monitor(k,localFace(u,v,yaw),office+.764,(i+row+s)%3 !== 0);
        swivel(k,localFace(u+.034*Math.sin(row+i),z+s*(1.312+.152*Math.sin(i+row)),yaw+pi+.154*Math.sin(u)),office);
        box(m.steel,u-.604,office+.794,v+s*.28,.239,.057,.32);
      }
      const h = head-.503, r = z+s*.529;
      for (const d of pair) {
        m.seal.strut([x+d*1.934,head,r],[x+d*1.934,h,r],.027);
      }
      box(m.alloy,x,h,r,4.91,.105,.162);
      box(m.lamp,x,h-.063,r,4.876,.046,.131);
    }
    box(m.walnut,x+3.133,office+.466,z,.626,.934,1.715);
    for (const dz of [-.549,0,.549]) {
      box(m.white,x+3.451,office+.447,z+dz,.059,.842,.527);
      box(m.bronze,x+3.486,office+.717,z+dz,.052,.087,.196);
    }
    pot(x+3.125,office+.945,z-.384,.563);
    for (let j = 0; j < 5; j++) {
      box(j%2 ? m.carpet : m.textile,x+3.12,office+1.115,z+.077+j*.097,.317,.361,.074);
    }
  }
  for (const x of [16.526,25.062,33.598,42.134,50.67]) {
    cylinder(m.alabaster,x,(office+head)/2,3.795,.271,head-office,12);
    cylinder(m.bronze,x,office+.089,3.795,.291,.183,12);
    box(m.seal,x,head-.05,8.575,.23,.105,8.973);
    box(m.lamp,x,head-.094,8.575,.126,.043,8.855);
  }
  box(m.white,31.344,head-.086,1.021,33.578,.18,4.886);
  for (const v of [-.765,2.812]) {
    box(m.seal,31.344,head-.201,v,33.359,.119,.27);
    box(m.lamp,31.344,head-.266,v,33.196,.041,.148);
  }
}

function windowRooms(k: CenturyKit) {
  const { m, box, cylinder, pot } = k;
  salon(k,9.663,office,-2.71);
  salon(k,52.599,office,10.918,pi/2);
  salon(k,58.629,office,-3.64);
  // Partly lowered blinds leave a six-metre view towards the north bank.
  for (const [x,w,h] of [[5.284,2.309,1.188],[14.891,2.785,1.647],[52.45,2.695,1.239],
    [60.378,2.272,1.02],[10.116,6.807,.382]]) {
    box(m.white,x,head-.081,back+.288,w+.038,.172,.212);
    box(m.marble,x,head-.102-h/2,back+.326,w,h,.038);
    box(m.alloy,x,head-.117-h,back+.326,w+.044,.059,.061);
  }
  for (const [a,b] of [[4.12,16.37],[49.08,61.28]]) {
    box(m.marble,(a+b)/2,office+.236,back+.279,b-a,.167,.446);
    box(m.walnut,(a+b)/2,office+.138,back+.227,b-a,.263,.281);
    m.alloy.strut([a,office+.876,back+.374],[b,office+.876,back+.374],.055,8);
    for (let i = 0; i <= 4; i++) {
      const u = a+i*(b-a)/4;
      m.alloy.strut([u,office+.291,back+.367],[u,office+.879,back+.367],.041,8);
    }
  }
  for (const x of [5.932,13.394,54.991,62.337]) {
    const z = -4.341;
    cylinder(m.bronze,x,office+.047,z,.234,.084,10);
    m.bronze.strut([x,office+.061,z],[x,office+1.819,z],.043,8);
    cylinder(m.lamp,x,office+1.789,z,.209,.469,12,.358);
  }
  for (const [x,z] of [[3.164,-4.943],[16.321,-4.791],[1.671,2.63],[16.48,11.836],
    [44.747,1.08],[50.123,5.929],[55.16,14.137],[63.633,-5.056]]) pot(x,office,z,1.318);
  // Walnut reference shelf and tea counter behind the east workstations.
  box(m.walnut,46.389,office+1.352,-5.865,7.055,2.71,.539);
  for (let i = 0; i <= 4; i++) {
    box(m.marble,46.389,office+.814+i*.461,-5.481,7.134,.057,.576);
  }
  for (let j = 0; j < 6; j++) {
    const x = 43.051+j*1.338;
    box(m.walnut,x,office+1.749,-5.431,.059,1.878,.441);
    if (j === 5) continue;
    box(m.walnut,x+.669,office+.395,-5.486,1.318,.782,.361);
    box(m.bronze,x+.669,office+.631,-5.297,.356,.041,.043);
    for (let i = 0; i < 7; i++) {
      const tier = (i+j)%4;
      const book = i%3 === 0 ? m.carpet : (j%2 ? m.textile : m.seal);
      const height = .246 + .103*Math.abs(Math.cos(i+j*2.6));
      box(book,x+.152+i*.165,office+.843+tier*.461+height/2,-5.418,.146,height,.298);
    }
  }
  box(m.walnut,46.39,office+.503,-2.883,6.23,1.012,.846);
  box(m.marble,46.39,office+1.03,-2.883,6.317,.082,.913);
  for (const x of [44.281,46.39,48.499]) {
    cylinder(m.bronze,x,office+.366,-1.982,.082,.731,8);
    cylinder(m.stone,x,office+.039,-1.982,.277,.074,10);
    cylinder(m.leather,x,office+.753,-1.982,.283,.095,12);
  }
  const bar = office+1.074;
  box(m.seal,44.167,bar+.222,-2.869,.687,.453,.534);
  box(m.alloy,44.167,bar+.394,-2.527,.693,.153,.252);
  box(m.seal,44.167,bar+.038,-2.538,.656,.068,.272);
  for (const x of [43.968,44.342]) {
    cylinder(m.bronze,x,bar+.313,-2.485,.04,.103,8);
    cylinder(m.white,x,bar+.141,-2.485,.078,.138,8,.054);
  }
  box(m.stone,47.246,bar+.019,-2.896,1.073,.047,.496);
  for (const x of [46.896,47.114,47.332,47.55]) {
    cylinder(m.white,x,bar+.109,-2.916,.077,.128,8,.061);
  }
  pot(48.921,bar,-2.943,.713);
  for (const x of [5.756,10.941,44.366,48.312,56.754,60.513]) {
    box(m.lamp,x,head-.046,-3.519,.227,.098,4.961);
  }
}

export function centuryOffice(k: CenturyKit) {
  lifts(k,true);
  partitions(k);
  boardroom(k);
  workspace(k);
  windowRooms(k);
}
