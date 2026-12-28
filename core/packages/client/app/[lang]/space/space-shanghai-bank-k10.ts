import { block, front, length, offsetPoint, panel, type Face, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Shanghai General Hospital, Hongkou, the east end of the original wards.
// https://www.openstreetmap.org/way/177598824
// https://www.shanghai.gov.cn/cmsres/b3/b3e6a9619eb94821a25236d75ef6fa53/af9c0d0919329218a2933f0da41e9428.pdf#page=37
// https://docs.cn-healthcare.com/sharedoc/src_files/20210531/614c1464f3b047cda406b132d3a670da.pdf#page=50
// https://file.zhuyitai.com/ueditor/201711/20171124/720eadb893fd4607a1a83b26913cb2f4.png
// The hospital reports 38.6 m and 9,508 m² for the 1991 building. The
// 917 m² footprint and the south aerial suggest about ten storeys. Match
// the two dark upper ribbons, paired stacks, pale bands and roof profile
// of the shorter block to the right of the much taller Building 2.
// Floor pitch, entrance, rear stair, services and occupancy are estimates.
const hospital = 177598824;
const plinth = -.123, lobby = 3.84, floor = 3.425;
const ribbons = lobby+7*floor, roof = lobby+9*floor, height = 38.6;

function wards(lots:Lot, material:MaterialFactory) {
  const { g, group, finish, outline } = block('Shanghai General Hospital Hongkou Ward 1',[-1237,-259],lots,material);
  const ring = outline(hospital);
  if (ring.length!==14 || Math.abs(length(ring[2],ring[3])-58.95)>.1)
    throw new Error('Check the Ward 1 stepped east end and shared west edge');
  const m = {
    ivory: new Members(g,finish('ivory tile',0xd4d4c7,.04,.76,.085)),
    reveal: new Members(g,finish('cool grey reveals',0x909898,.06,.73,.058)),
    white: new Members(g,finish('porcelain slab edges',0xedece0,.07,.61,.131)),
    steel: new Members(g,finish('brushed metal',0x9aabae,.54,.42,.083)),
    shadow: new Members(g,finish('deep vent slots',0x26333e,.19,.64,.031)),
    glass: new Members(g,finish('blue grey glazing',0x40596a,.32,.22,.083)),
    green: new Members(g,finish('green roof housings',0x57817d,.32,.56,.057)),
    lit: new Members(g,finish('warm ward interiors',0xffd5a2,.09,.47,.825)),
    north: new Members(g,finish('cool ward interiors',0xc8e1ee,.13,.37,.685)),
    shade: new Members(g,finish('roller blinds',0xb0bfbf,.12,.49,.254)),
  };
  // Walk the original clockwise ring, measuring from its west corner on
  // the south elevation. Keep the six small steps of the Jiulong Road end.
  const side = (i:number) => {
    const a=ring[i], b=ring[(i+1)%ring.length], width=length(a,b);
    const basis = front(b,a);
    const f:Face = (s,y,d=0) => basis(s-width/2,y,d);
    return {f,width};
  };
  const box = (f:Face, part:Members, x:number,y:number,z:number,w:number,h:number,d:number) =>
    panel(g,f,[w,h,d],[x,y,z],part.material);
  return {g,group,ring,m,side,box};
}
type Wards = ReturnType<typeof wards>;

function sheet(f:Face,part:Members,x0:number,x1:number,y0:number,y1:number,d=0) {
  part.quad(f(x0,y0,d),f(x1,y0,d),f(x1,y1,d),f(x0,y1,d));
}

// A continuous apron with top and underside returns. The edges of the
// projecting slabs remain legible when the glazing is only a pixel high.
function ledge(f:Face,part:Members,x0:number,x1:number,y:number,h:number,tip:number,back=-.018) {
  sheet(f,part,x0,x1,y,y+h,tip);
  part.quad(f(x0,y,back),f(x1,y,back),f(x1,y,tip),f(x0,y,tip));
  part.quad(f(x0,y+h,tip),f(x1,y+h,tip),f(x1,y+h,back),f(x0,y+h,back));
  part.quad(f(x0,y,tip),f(x0,y+h,tip),f(x0,y+h,back),f(x0,y,back));
  part.quad(f(x1,y,back),f(x1,y+h,back),f(x1,y+h,tip),f(x1,y,tip));
}

function recess(f:Face,part:Members,l:number,r:number,b:number,t:number,back:number) {
  part.quad(f(l,b),f(l,b,back),f(l,t,back),f(l,t));
  part.quad(f(r,b,back),f(r,b),f(r,t),f(r,t,back));
  part.quad(f(l,b),f(r,b),f(r,b,back),f(l,b,back));
  part.quad(f(l,t,back),f(r,t,back),f(r,t),f(l,t));
}

function room({m}:Wards,f:Face,l:number,r:number,y:number,seed:number,lights:number,high=false) {
  const b=y+(high ? .669 : .866), t=y+(high ? 2.893 : 2.746);
  const code=(Math.imul(seed,0x45d9f3b)>>>16)%37;
  const occupied = code < (high ? 17 : 13);
  const pane = occupied ? (code%3 ? m.north : m.lit) : m.glass;
  const back=occupied ? -.925 : -.319;
  const pitch=(r-l)/lights;
  sheet(f,m.ivory,l,r,y,b);
  sheet(f,m.ivory,l,r,t,y+floor);
  recess(f,high ? m.shadow : m.reveal,l,r,b,t,back);
  sheet(f,pane,l,r,b,t,back);
  sheet(f,m.steel,l,r,b,b+.083,-.137);
  // Seat the transom ends inside their jambs even after float conversion.
  sheet(f,m.shadow,l-.012,r+.012,t-.452,t-.398,-.145);
  for (let i=1;i<lights;i++) {
    const u=l+pitch*i;
    sheet(f,m.steel,u-.029,u+.029,b,t,-.107);
  }
  if (occupied) {
    // The blind is near the exterior frame. Its return and a deeper
    // partition each cast a separate shadow inside the lit aperture.
    const x=(code%2 ? l+pitch : r-pitch);
    const hem = t-.37-.131*(code%6);
    sheet(f,m.shade,l,r,hem,t,-.264);
    m.shadow.quad(f(l,hem,-.264),f(l,hem,-.361),f(r,hem,-.361),f(r,hem,-.264));
    m.reveal.quad(f(x,b,-.23),f(x,b,back),f(x,t,back),f(x,t,-.23));
    sheet(f,m.reveal,x-.031,x+.031,b,t,-.23);
    sheet(f,m.shadow,l,x,b,b+.278,-.464);
    m.steel.quad(f(l,b+.278,-.464),f(x,b+.278,-.464),f(x,b+.278,back),f(l,b+.278,back));
  }
}

function south(e:Wards) {
  const {m,side,box}=e, {f,width}=side(2);
  const margin=.922, gap=1.224, pair=(width-2*margin-7*gap)/8;
  // Eight pairs of wards. The seven interrupting slots run down the
  // building rather than continuing into the two top storeys.
  for (let i=0;i<8;i++) {
    const l=margin+i*(pair+gap), r=l+pair, centre=(l+r)/2;
    sheet(f,m.ivory,centre-.186,centre+.186,lobby,ribbons);
    for (let k=0;k<7;k++) {
      const y=lobby+k*floor;
      room(e,f,l,centre-.186,y,41*k+2*i+1,3);
      room(e,f,centre+.186,r,y,41*k+2*i+2,3);
      ledge(f,m.white,l-.077,r+.077,y+.556,.256,.319);
      if (i===7) continue;
      const end=r+gap;
      if (k===0) {
        recess(f,m.reveal,r,end,lobby,ribbons,-.681);
        sheet(f,m.shadow,r,end,lobby,ribbons,-.681);
      }
      sheet(f,(k+i)%5 ? m.glass : m.shade,r-.013,end+.013,y+.621,y+2.883,-.46);
      ledge(f,m.reveal,r+.031,end-.031,y+.132,.196,-.121,-.704);
      for (let slot=0;slot<3;slot++)
        ledge(f,m.steel,r-.014,end+.014,y+.626+slot*.158,.054,-.085,-.277);
    }
    if (i<7) {
      for (const x of [r-.006,r+gap+.006])
        box(f,m.white,x,(ribbons+lobby)/2,.046,.136,ribbons-lobby+.012,.253);
    }
  }
  for (const l of [0,width-margin]) sheet(f,m.ivory,l,l+margin,lobby,ribbons);
  // Both clerestories extend over the lower piers with only thin
  // aluminium joints. Return the bright lip past the vertical channels.
  const edge=.651, pitch=(width-2*edge)/16;
  for (let k=0;k<2;k++) {
    const y=ribbons+k*floor;
    for (const x of [0,width-edge-.047]) sheet(f,m.ivory,x,x+edge+.047,y,y+floor);
    for (let j=0;j<16;j++) {
      const left=edge+j*pitch;
      room(e,f,left+.047,left+pitch-.047,y,521+79*k+j,3,true);
      if (j) box(f,m.steel,left,y+floor/2,-.024,.11,floor-.004,.136);
    }
    ledge(f,m.white,.045,width-.045,y+.284,.319,.415);
    ledge(f,m.steel,.078,width-.078,y+2.906,.096,.232);
  }
  ledge(f,m.white,0,width,roof-.272,.317,.574);
}

function returns(e:Wards) {
  const {ring,side,m,box}=e;
  // Service steps to the northeast, then the two long runs on the back.
  // The low west corner adjoins way/177597470 on edges 0 and 13.
  const groups=[2,2,0,1,0,1,0,1,0,0,4,0,5,1];
  ring.forEach((_,i) => {
    if (i===2) return;
    const {f,width}=side(i);
    const shared=i===0 || i===13;
    const n=groups[i];
    if (!n) {
      sheet(f,m.ivory,0,width,plinth,roof);
      for (const y of [lobby,ribbons,roof-.27])
        ledge(f,m.white,.042,width-.042,y,.148,.11);
      return;
    }
    const pitch=width/n, rear=i===10 || i===12, stair=i===7;
    const half=stair ? 1.15 : rear ? pitch*.381 : pitch*.236;
    const first=shared ? 3 : 0;
    if (first) {
      // Leave the unmodified annex its own wall in the shared joint.
      recess(f,m.reveal,0,width,plinth,lobby+first*floor,-.046);
      sheet(f,m.ivory,0,width,plinth,lobby+first*floor,-.046);
    }
    let edge=0;
    for (let j=0;j<n;j++) {
      const x=(j+.5)*pitch, l=x-half, r=x+half;
      sheet(f,m.ivory,edge,l,lobby+first*floor,roof);
      for (let k=first;k<9;k++) {
        const y=lobby+k*floor;
        if (stair) {
          sheet(f,m.reveal,l,r,y,y+.298);
          sheet(f,m.reveal,l,r,y+3.087,y+floor);
          recess(f,m.steel,l,r,y+.298,y+3.087,-.453);
          sheet(f,k%3===0 ? m.north : m.shade,l,r,y+.298,y+3.087,-.453);
          sheet(f,m.shadow,x-.045,x+.045,y+.298,y+3.087,-.152);
          sheet(f,m.shadow,l-.012,r+.012,y+1.616,y+1.686,-.202);
          ledge(f,m.white,l-.26,r+.26,y+.007,.211,.239);
        } else {
          room(e,f,l,r,y,2003+157*i+43*k+3*j,rear ? 3 : 2);
          if (!rear) ledge(f,m.white,l-.118,r+.118,y+.654,.164,.167);
        }
      }
      if (first===0) {
        sheet(f,m.reveal,edge,l,plinth,lobby);
        sheet(f,m.reveal,l,r,plinth,.905);
        sheet(f,m.reveal,l,r,3.076,lobby);
        recess(f,m.steel,l,r,.905,3.076,-.274);
        sheet(f,j%3===1 ? m.shade : m.glass,l,r,.905,3.076,-.274);
        box(f,m.steel,x,1.989,-.124,.1,2.189,.164);
      }
      edge=r;
    }
    sheet(f,m.ivory,edge,width,first===0 ? plinth : lobby+first*floor,roof);
    if (rear) {
      for (let k=0;k<9;k++) {
        const y=lobby+k*floor;
        ledge(f,m.white,0,width,y+.347,.211,.272);
        ledge(f,m.steel,.031,width-.031,y+2.812,.069,.132);
      }
    }
    if (!shared) box(f,m.white,width/2,lobby-.124,.048,width,.232,.218);
  });
}

function lobbyFront(e:Wards) {
  const {m,side,box}=e, {f,width}=side(2);
  // A shallow entry terrace fits between the old ward and the service
  // drive (way/177598835). Taper to the local -1.002 m ground plane.
  const a=4.24, b=14.96, centre=(a+b)/2;
  const from=.84, to=4.743;
  m.reveal.quad(f(a,plinth,from),f(a,-.357,to),f(b,-.357,to),f(b,plinth,from));
  m.reveal.quad(f(a,plinth,from),f(a,-.437,from),f(a,-.437,to),f(a,-.357,to));
  m.reveal.quad(f(b,-.357,to),f(b,-.437,to),f(b,-.437,from),f(b,plinth,from));
  box(f,m.ivory,centre,(plinth-.432)/2,.409,b-a+.077,plinth+.432,.899);
  const head=3.287;
  sheet(f,m.ivory,a,b,head,lobby);
  recess(f,m.reveal,a,b,plinth,head,-1.142);
  for (let j=0;j<8;j++) {
    const w=(b-a)/8, x=a+(j+.5)*w;
    sheet(f,j===3 || j===4 ? m.lit : m.north,x-w/2,x+w/2,plinth,head,-1.142);
    box(f,m.shadow,x,2.676,-.936,w-.011,.118,.473);
    if (j>0) box(f,m.steel,x-w/2,1.582,-.628,.084,3.427,.174);
  }
  for (const s of [-1,1]) {
    const x=centre+s*1.41;
    box(f,m.glass,x,1.236,-.444,1.403,2.729,.095);
    box(f,m.steel,x-s*.661,1.242,-.388,.073,2.744,.1);
    box(f,m.shade,x,1.091,-.386,1.415,.068,.068);
    const door=x-s*.504;
    box(f,m.steel,door,1.14,-.267,.059,.829,.053);
    for (const h of [.795,1.473])
      box(f,m.steel,door,h,-.332,.048,.049,.158);
    box(f,m.ivory,centre+4.971*s,1.335,2.558,.419,3.001,.478);
    box(f,m.steel,centre+4.971*s,-.032,2.558,.512,.794,.55);
  }
  box(f,m.shadow,centre,3.024,1.176,b-a+1.33,.294,3.458);
  box(f,m.white,centre,3.164,1.187,b-a+1.596,.206,3.606);
  box(f,m.north,centre,2.889,2.849,b-a+.928,.097,.083);
  for (let j=0;j<7;j++) box(f,m.lit,centre+(j-3)*1.38,2.875,1.294,.108,.062,1.996);
  // Day rooms east of the doors, with solid low walls behind the glass.
  for (const [l,r,n] of [[0,a,1],[b,width,9]]) {
    const pitch=(r-l)/n;
    for (let i=0;i<n;i++) {
      const start=l+pitch*i, x=start+pitch/2;
      const left=start+.39,right=start+pitch-.39;
      sheet(f,m.reveal,start,left,plinth,lobby);
      sheet(f,m.reveal,right,start+pitch,plinth,lobby);
      sheet(f,m.reveal,left,right,plinth,.518);
      sheet(f,m.reveal,left,right,3.184,lobby);
      recess(f,m.steel,left,right,.518,3.184,-.731);
      sheet(f,i%4===0 ? m.north : i%3===0 ? m.lit : m.glass,left,right,.518,3.184,-.731);
      sheet(f,m.reveal,left,right,.518,1.175,-.524);
      for (const u of [x-pitch*.144,x+pitch*.144])
        box(f,m.steel,u,1.853,-.229,.081,2.674,.143);
      box(f,m.shadow,x,2.611,-.193,right-left+.02,.084,.131);
    }
    ledge(f,m.white,l,r,lobby-.305,.265,.367);
  }
}

function plant(e:Wards) {
  const {m,side,box}=e, {f}=side(2);
  const deck=roof+.284;
  // Lift head on the wider rear step and a lower continuous service
  // housing running parallel to the top two bands of the ward.
  const top=height-.147;
  box(f,m.ivory,40.18,(deck+top)/2,-13.21,12.218,top-deck+.042,8.696);
  box(f,m.white,40.18,height-.091,-13.21,12.58,.182,8.953);
  for (let j=0;j<4;j++) {
    const x=35.72+j*2.97;
    box(f,m.shadow,x,36.593,-8.816,2.427,1.911,.124);
    for (let i=0;i<7;i++) box(f,m.steel,x,35.854+.247*i,-8.764,2.362,.076,.121);
  }
  box(f,m.reveal,28.75,deck+.475,-5.037,31.716,1.024,4.86);
  box(f,m.white,28.75,deck+1.022,-5.037,31.964,.142,5.111);
  for (let i=0;i<8;i++) {
    const x=15.072+3.884*i;
    box(f,m.steel,x,deck+1.202,-5.03,3.39,.276,4.301);
    for (let h=0;h<4;h++)
      box(f,m.shadow,x,deck+.174+.193*h,-2.597,3.352,.075,.073);
  }
  // Rounded green equipment covers visible over the western half of the roof.
  for (const x of [15.2,21.65]) {
    const point=(k:number,d:number) =>
      f(x+Math.cos(Math.PI*k/12)*2.21,deck+.318+Math.sin(Math.PI*k/12)*2.21,d);
    const a=-14.99, b=-9.017;
    box(f,m.reveal,x,deck+.143,(a+b)/2,4.692,.374,b-a+.295);
    for (let j=0;j<12;j++) {
      m.green.quad(point(j,a),point(j+1,a),point(j+1,b),point(j,b));
      m.green.triangle(f(x,deck+.318,b),point(j,b),point(j+1,b));
      m.green.triangle(f(x,deck+.318,a),point(j+1,a),point(j,a));
      for (const d of [a+.53,(a+b)/2,b-.53])
        m.steel.strut(point(j,d),point(j+1,d),.073);
    }
    box(f,m.shadow,x,deck+.959,b+.013,2.026,.897,.07);
    for (let k=0;k<4;k++) box(f,m.steel,x,deck+.613+.207*k,b+.042,2.176,.069,.074);
  }
  // The narrow east step carries the shorter vent cabinets. Keep the
  // outer two clear of the setback in the parapet and the lift head.
  for (let j=0;j<3;j++) {
    const x=47.12+j*2.72;
    box(f,m.reveal,x,deck+.091,-5.17,2.48,.225,3.53);
    box(f,m.steel,x,deck+.845,-5.17,2.245,1.336,3.134);
    box(f,m.shadow,x,deck+1.508,-5.17,1.955,.115,2.899);
    for (let i=0;i<9;i++)
      box(f,m.steel,x,deck+1.576,-6.478+i*.327,2.012,.056,.069);
  }
}

export const bankK10: ShanghaiSite = {
  key:'bankK10',
  ways:[hospital],
  build(lots,material) {
    const e=wards(lots,material);
    const {g,m,ring,group}=e;
    const closed=[ring[ring.length-1],...ring,ring[0]];
    const offset=(d:number) => ring.map((_,i)=>offsetPoint(closed,i+1,d));
    g.extrude({points:ring},-.438,plinth+.438,m.reveal.material);
    g.extrude({points:offset(-1.244)},plinth-.038,roof-plinth+.09,m.shadow.material);
    g.extrude({points:ring},roof,.284,m.reveal.material);
    g.extrude({points:offset(-.033),holes:[offset(-.243)]},roof+.256,.825,m.ivory.material);
    g.extrude({points:ring,holes:[offset(-.277)]},roof+1.063,.085,m.white.material);
    south(e);
    returns(e);
    lobbyFront(e);
    plant(e);
    for (const part of Object.values(m)) part.flush();
    return group();
  },
};
