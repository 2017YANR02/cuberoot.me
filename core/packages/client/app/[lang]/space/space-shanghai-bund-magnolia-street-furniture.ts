import type { Material } from 'three';
import type { Face, Point } from './space-shanghai-block';
import { pivot, rounded } from './space-bund-avenues-signs-kit';
import { heads } from './space-bund-avenues-signs-signals';
import { both, pavement, type Street } from './space-shanghai-bund-magnolia-street-kit';

function roadName(k:Street,f:Face,zh:string,en:string) {
  const {m}=k;
  k.batch(m.alloy).strut(f(0,.166),f(0,2.681),.094,8);
  k.batch(m.graphite).strut(f(0,.173),f(0,.562),.151,8);
  m.plate(f,[1.51,.452,.065],.031,[0,2.876,0],m.alloy);
  for (const sign of both) {
    const p=pivot(f,0,2.876,sign*.034,sign<0?Math.PI:0);
    m.ink(p,rounded(1.496,.44,.027),[0,0,0],m.white);
    m.ink(p,rounded(1.483,.288,.024,0),[0,.07,.002],m.blue);
    m.print(p,zh,.888,.16,[0,.074,.005],m.white);
    m.print(p,en,.927,.075,[0,-.145,.004],m.rubber);
    for(const dir of both) {
      const x=sign*dir*.624;
      m.print(p,dir>0?'东':'西',.105,.096,[x,.067,.005],m.white);
      m.print(p,dir>0?'E':'W',.108,.089,[x,-.147,.004],m.rubber);
    }
  }
}

// The shared sign font has 川 and 旅 but lacks 顺. Draw just the missing
// right radical in local sign coordinates. No second font or atlas.
function lushun(k:Street,f:Face,spacing:number,ink:Material) {
  const {m}=k;
  m.print(f,'旅',spacing*.9,spacing*.9,[-spacing,0,0],ink);
  m.print(f,'川',spacing*.342,spacing*.832,[-spacing*.278,0,0],ink);
  m.print(f,'路',spacing*.877,spacing*.897,[spacing,0,0],ink);
  function stroke(points:Point[]) {
    m.ink(f,points.map(([u,v])=>[u*spacing,v*spacing] as Point),[0,0,0],ink);
  }
  stroke([[-.056,.398],[.451,.398],[.451,.319],[.237,.319],[.201,.222],[.398,.222],
    [.398,-.239],[.322,-.239],[.322,.151],[.053,.151],[.053,-.236],[-.027,-.236],
    [-.027,.222],[.115,.222],[.14,.319],[-.056,.319]]);
  stroke([[.148,.091],[.231,.091],[.222,-.137],[.193,-.237],[.12,-.348],[-.06,-.466],
    [-.112,-.396],[.066,-.286],[.134,-.179]]);
  stroke([[.251,-.226],[.463,-.402],[.402,-.461],[.202,-.283]]);
}

function busBoard(k:Street,f:Face) {
  const {m,north}=k;
  m.plate(f,[1.429,1.764,.135],.053,[0,1.598,0],m.graphite);
  m.ink(f,rounded(1.365,1.694,.041),[0,1.598,.071],m.white);
  m.ink(f,rounded(1.362,.417,.036,0),[0,2.234,.075],m.teal);
  m.print(f,north?'东长治路':'东大名路',.653,.148,[-.253,2.294,.08],m.white);
  lushun(k,pivot(f,.341,2.294,.08),.164,m.white);
  m.print(f,north?'E. Changzhi Rd. / Lushun Rd.':'E. Daming Rd. / Lushun Rd.',1.161,.062,[0,2.114,.08],m.white);
  m.print(f,'上海公交',.49,.101,[-.314,1.882,.075],m.teal);
  m.print(f,'BUS STOP',.474,.084,[.304,1.878,.075],m.teal);
  if(north) {
    // Westbound service has changed since the municipal interchange
    // survey. Identify the metro connection without fixing a bus direction.
    m.ink(f,rounded(.501,.486,.063),[-.37,1.362,.076],m.teal);
    m.print(f,'12',.403,.24,[-.37,1.361,.08],m.white);
    m.print(f,'换乘',.294,.127,[.237,1.551,.076],m.teal);
    m.print(f,'12号线',.622,.147,[.237,1.352,.076],m.dark);
    m.print(f,'METRO LINE 12',.642,.063,[.237,1.172,.076],m.teal);
  } else {
    const routes=[['37','长治路闵行路'],['135','白渡桥'],['868','白渡桥']];
    for(const [j,[line,next]] of routes.entries()) {
      const p=pivot(f,0,1.77-.263*(j+.5),.076);
      m.ink(p,rounded(.507,.239,.016),[-.372,0,0],m.lime);
      m.print(p,line,.397,.153,[-.372,0,.004],m.dark);
      m.print(p,'下一站',.246,.072,[.238,.061,0],m.teal);
      m.print(p,next,.626,.092,[.238,-.061,0],m.dark);
    }
  }
  m.ink(f,rounded(1.248,.14,.02),[0,.868,.075],m.teal);
  m.print(f,'请自觉遵守乘车秩序',.93,.09,[0,.868,.08],m.white);
  for(const x of both) m.box(f,[.076,.64,.091],[x*.587,.488,0],m.graphite);
}

function seat(k:Street,f:Face) {
  const {m}=k;
  for(const v of [-.181,-.061,.059,.179])m.box(f,[2.146,.063,.107],[0,.668,v],m.oak);
  for(const y of [.856,.987])m.box(f,[2.146,.106,.063],[0,y,-.218],m.oak);
  for(const side of both) {
    const u=side*.813;
    m.box(f,[.076,.44,.419],[u,.423,.004],m.alloy);
    m.box(f,[.062,.424,.069],[u,.818,-.242],m.graphite);
    m.box(f,[.051,.054,.386],[u,.881,-.014],m.alloy);
    m.box(f,[.051,.204,.061],[u,.78,.149],m.alloy);
  }
}

function stop(k:Street) {
  const {north,m,batch,light}=k;
  const axis=k.road(north?'westbound':'daming'),s=north?258.9:62.7;
  const f=axis.face(s,north?-8.325:-12.912);
  const frame=batch(m.graphite);
  // Open front and end bays, offset rear glazing, and a clear strip for
  // passengers between the seats and the kerb even at the narrower stop.
  for(const u of [-5.16,-2.58,0,2.58,5.16]) {
    frame.strut(f(u,.173),f(u,2.962),.13);
    frame.strut(f(u,2.389),f(u,2.85,1.091),.062);
    frame.strut(f(u,2.86,-.316),f(u,2.86,1.992),.117);
    m.box(f,[.217,.192,.231],[u,.314,0],m.alloy);
    if(u>5)continue;
    const a=u+.064,b=u+2.516;
    const glass=batch(m.glass);
    glass.quad(f(a,.489),f(b,.489),f(b,2.601),f(a,2.601));
    glass.quad(f(a,2.949,-.22),f(a,2.949,1.92),f(b,2.949,1.92),f(b,2.949,-.22));
    for(const y of [.471,2.631])frame.strut(f(a,y),f(b,y),.048);
    m.box(f,[2.197,.031,.045],[u+1.29,2.84,1.83],m.lamp);
    m.box(f,[2.443,.035,.018],[u+1.29,1.226,0],m.white);
    m.box(f,[2.443,.035,.018],[u+1.29,1.299,0],m.white);
  }
  for(const v of [-.261,1.963])m.box(f,[10.556,.137,.09],[0,2.944,v],m.graphite);
  m.box(f,[10.547,.056,.045],[0,2.975,2.026],m.teal);
  busBoard(k,pivot(f,-3.87,0,.177));
  for (const u of [-1.29,1.29,3.87])seat(k,pivot(f,u,0,.484));
  light.shade(f(0,pavement,.735),7.21,2.871,axis.angle(s),.68);
  for(const u of [-3.7,0,3.7])light.lamp(f(u,pavement,1.775),3.86,1.33);
}

// The centre lane changes direction on Lüshun Road. Show a single phase
// with opposing indications on the two sides of the same overhead board.
function laneControl(k:Street) {
  const {m}=k;
  const f=k.road('lushun').face(156.247);
  const beam=k.batch(m.graphite);
  beam.strut(f(0,.161,5.58),f(0,6.359,5.58),.198,8);
  beam.strut(f(0,6.204,5.58),f(0,6.204,-4.01),.179);
  beam.strut(f(0,5.804,5.58),f(0,6.188,3.437),.127);
  for(const lane of [-1,0,1]) {
    const panel=pivot(f,0,5.824,lane*2.972,Math.PI/2);
    m.box(panel,[.876,.826,.208],[0,0,0],m.alloy);
    for(const sign of both) {
      const p=pivot(panel,0,0,sign*.108,sign>0?0:Math.PI);
      m.ink(p,rounded(.812,.771,.048),[0,0,0],m.rubber);
      if((lane>=0)===(sign>0)) {
        m.ink(p,[[-.061,.271],[.061,.271],[.061,-.055],[.183,.076],[.262,-.004],[0,-.286],
          [-.262,-.004],[-.183,.076],[-.061,-.055]],[0,0,.004],m.go);
      } else {
        m.ink(p,[[-.255,.176],[-.176,.255],[0,.08],[.176,.255],[.255,.176],[.08,0],
          [.255,-.176],[.176,-.255],[0,-.08],[-.176,-.255],[-.255,-.176],[-.08,0]],[0,0,.004],m.stop);
      }
    }
  }
}

export function streetFurniture(k:Street) {
  const {m,road}=k;
  const {traffic,warning,pedestrian}=heads(k.signs);
  function signal(f:Face,reach:number) {
    k.batch(m.graphite).strut(f(0,.168),f(0,6.046),.193,8);
    k.batch(m.alloy).strut(f(0,.218),f(0,.679),.274,8);
    traffic(f,reach,'plain');
  }
  stop(k);
  if(k.north) {
    const n=road('westbound');
    roadName(k,n.face(236.53,-8.187),'东长治路','Changzhi Rd. (E)');
    signal(n.face(200.12,-6.41,Math.PI),6.56);
    signal(n.face(405.88,-6.41,Math.PI),6.56);
    for (const s of [234.017,436.44,616.09]) {
      const f=n.face(s,-6.714);
      k.batch(m.alloy).strut(f(0,.151),f(0,3.154),.112,7);
      pedestrian(f);
    }
    return;
  }
  const d=road('daming');
  for(const side of both) {
    const p=d.face(135.95-side*4.61,side*7.593,side>0?Math.PI:0);
    warning(pivot(p,0,pavement,0));
    signal(d.face(135.95+side*5.246,side*7.58,side<0?Math.PI:0),4.59);
  }
  roadName(k,d.face(145.192,-7.782),'东大名路','Daming Rd. (E)');
  const c=road('changzhi');
  signal(c.face(231.56,6.716),6.642);
  signal(c.face(431.78,6.716),6.642);
  laneControl(k);
}
