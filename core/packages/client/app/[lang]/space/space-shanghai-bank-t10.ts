import { block, front, length, offsetPoint, panel, type Face, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Second row east of Lintong Road, south of Yulin Road.
// https://www.openstreetmap.org/way/307126051
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214184/439105
// Vantor WV03, 18 Apr 2025: long red tile ridge, small roof projections,
// pale SE elevation. No level count on this specific OSM house.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/17/53546/109776
// The visible SW end of the SE wall runs ~4–5 m from foot to eave in
// projection. Compare the neighbouring 188 m SDIC tower on the same
// scene (~85–90 m displacement). Estimate a 9–10 m eave and three floors.
// Stair spacing, enclosed balconies, equipment and lighting are inferred.
const way = 307126051;
const floors = 3, ground = -.086, floor = 3.135, cornice = ground + floors*floor, eave = cornice+.24;

function flats(lots: Lot, material: MaterialFactory) {
  const { g, outline, finish, group } = block('Lintong Road red tile flats',[1033,-141],lots,material);
  const ring = outline(way);
  if (ring.length!==4 || Math.abs(length(ring[0],ring[1])-44.98)>.12 || ring[1][0]>=ring[0][0])
    throw new Error('Check the Lintong Road end of the southeast elevation');
  const closed=[ring[3],...ring,ring[0]];
  const inset=(d:number)=>ring.map((_,i)=>offsetPoint(closed,i+1,d));
  const m = {
    wall: new Members(g,finish('pale stucco',0xe2dac4,.035,.85,.071)),
    base: new Members(g,finish('grey cement',0x92958e,.05,.83,.051)),
    trim: new Members(g,finish('painted casements',0xcbd4ce,.27,.53,.098)),
    iron: new Members(g,finish('ironwork',0x38414a,.34,.52,.037)),
    glass: new Members(g,finish('courtyard glazing',0x425867,.28,.23,.079)),
    amber: new Members(g,finish('living rooms',0xffce8f,.06,.49,.625)),
    cool: new Members(g,finish('kitchens and landings',0xc9ddd9,.11,.44,.461)),
    tile: new Members(g,finish('terracotta tiles',0xb25d43,.06,.77,.058)),
    cap: new Members(g,finish('tile laps and ridges',0x954831,.05,.82,.051)),
  };
  const side = (i:number) => {
    const a=ring[i], b=ring[(i+1)%4];
    return {f:front(a,b),width:length(a,b)};
  };
  const box = (f:Face,part:Members,x:number,y:number,z:number,w:number,h:number,d:number) =>
    panel(g,f,[w,h,d],[x,y,z],part.material);
  return {g,group,inset,m,side,box};
}
type Flats=ReturnType<typeof flats>;

function pane(f:Face,p:Members,l:number,r:number,b:number,t:number,d=0) {
  p.quad(f(l,b,d),f(r,b,d),f(r,t,d),f(l,t,d));
}

// Interior returns are continuous back to the window or the inner room.
function reveal(f:Face,p:Members,l:number,r:number,b:number,t:number,d:number,back:number) {
  p.quad(f(l,b,d),f(l,b,back),f(l,t,back),f(l,t,d));
  p.quad(f(r,b,back),f(r,b,d),f(r,t,d),f(r,t,back));
  p.quad(f(l,b,d),f(r,b,d),f(r,b,back),f(l,b,back));
  p.quad(f(l,t,back),f(r,t,back),f(r,t,d),f(l,t,d));
}

function casement(e:Flats,f:Face,x:number,w:number,b:number,t:number,light:Members,split=2) {
  const {m}=e,l=x-w/2,r=x+w/2;
  const d=light===m.glass ? -.212 : -.736;
  reveal(f,m.base,l,r,b,t,0,d);
  pane(f,light,l,r,b,t,d);
  m.trim.strut(f(l-.014,t-.311,-.085),f(r+.014,t-.311,-.085),.056);
  m.iron.strut(f(l-.014,b+.033,-.055),f(r+.014,b+.033,-.055),.062);
  for(const u of [l+.034,r-.034])
    m.trim.strut(f(u,b-.012,-.077),f(u,t+.013,-.077),.067);
  // Street-level security bars anchored into the masonry reveals.
  if(b<2) {
    const count=Math.floor(w/.193);
    for(let j=1;j<count;j++) {
      const u=l+j*w/count;
      m.iron.strut(f(u,b-.02,-.016),f(u,t+.021,-.016),.022);
    }
    m.iron.strut(f(l-.02,b+.436,-.016),f(r+.021,b+.436,-.016),.027);
  }
  for(let i=1;i<split;i++) {
    const u=l+w*i/split;
    m.trim.strut(f(u,b-.012,-.076),f(u,t+.015,-.076),.057);
  }
  if(light!==m.glass) {
    const u=l+w/split;
    m.base.quad(f(u,b,d),f(u,b,-.186),f(u,t,-.186),f(u,t,d));
    pane(f,m.trim,l,r,t-.43,t,-.283);
    pane(f,m.iron,l,u,b,b+.193,-.297);
  }
}

// The paired enclosed balconies sit either side of a common rainwater
// stack. Each upper sash is set in front of a deeper interior opening.
function balcony(e:Flats,f:Face,x:number,y:number,light:Members,seed:number) {
  const {m,box}=e,l=x-1.696,r=x+1.696;
  const b=y+.896,t=y+2.635,d=.628;
  pane(f,m.wall,l,r,y,b,d);
  pane(f,m.wall,l,r,t,y+floor,d);
  for (const u of [l,r]) {
    const wall=(v:number,h:number)=>f(u,h,v);
    const left=u===l ? 0 : d, right=d-left;
    m.wall.quad(wall(left,y),wall(right,y),wall(right,y+floor),wall(left,y+floor));
  }
  reveal(f,m.base,l,r,b,t,d,-.54);
  pane(f,light,l,r,b,t,-.54);
  box(f,m.trim,x,b-.016,.627,3.47,.106,.174);
  pane(f,m.iron,l-.014,r+.014,t-.336,t-.278,.554);
  pane(f,m.trim,l-.014,r+.014,b+.19,b+.235,.585);
  for(let i=1;i<5;i++) {
    const u=l+(r-l)*i/5;
    m.trim.strut(f(u,b-.014,.54),f(u,t+.015,.54),.063);
  }
  // Shutters and half-drawn curtains vary between neighbouring flats.
  const left=seed%2===0,u=left ? l+.704 : r-.704;
  if (seed%3!==0) {
    const hem=b+.18+(seed%5)*.215;
    pane(f,m.trim,left ? l : u,left ? u : r,hem,t,.221);
    m.base.quad(f(u,hem,.221),f(u,hem,-.54),f(u,t,-.54),f(u,t,.221));
  }
  if(light!==m.glass) {
    const c=x+.23*(seed%4-2);
    pane(f,m.iron,l,c,b,b+.265,-.174);
    m.base.quad(f(l,b+.265,-.174),f(c,b+.265,-.174),f(c,b+.265,-.54),f(l,b+.265,-.54));
  }
}

function condenser(e:Flats,f:Face,x:number,y:number) {
  const {m,box}=e;
  box(f,m.base,x,y-.295,.17,.953,.078,.462);
  box(f,m.trim,x,y,.189,.839,.531,.34);
  const l=x-.326,r=x+.19;
  reveal(f,m.iron,l,r,y-.193,y+.193,.383,.346);
  pane(f,m.iron,l,r,y-.193,y+.193,.383);
  for(let j=0;j<5;j++) {
    const h=y-.168+j*.077;
    m.base.quad(f(l,h,.408),f(r,h,.408),f(r,h+.035,.374),f(l,h+.035,.374));
  }
}

function courtyard(e:Flats) {
  const {m,side,box}=e,{f,width}=side(0),unit=width/6;
  for(let i=0;i<6;i++) {
    const mid=(i-2.5)*unit, hand=i%2 ? -1 : 1;
    const loggia=mid+hand*1.79,room=mid-hand*1.829;
    const l=loggia-1.696,r=loggia+1.696;
    const start=mid-unit/2, end=mid+unit/2;
    pane(f,m.wall,hand>0 ? r : start,hand>0 ? end : l,ground,cornice);
    pane(f,m.wall,hand>0 ? start : r,room-1.074,ground,cornice);
    pane(f,m.wall,room+1.074,hand>0 ? l : end,ground,cornice);
    box(f,m.base,loggia,ground-.094,.322,3.41,.21,.739);
    box(f,m.wall,loggia,cornice+.042,.292,3.47,.144,.829);
    for(let j=0;j<floors;j++) {
      const y=ground+floor*j, seed=(Math.imul(6*i+j+1,0x45d9f3b)>>>16)%47;
      const light=seed<14 ? m.amber : seed<19 ? m.cool : m.glass;
      balcony(e,f,loggia,y,light,seed);
      const b=y+.807,t=y+2.412;
      pane(f,m.wall,room-1.074,room+1.074,y,b);
      pane(f,m.wall,room-1.074,room+1.074,t,y+floor);
      casement(e,f,room,2.148,b,t,seed%4===1 ? m.amber : m.glass,3);
      box(f,m.base,room,b-.027,.026,2.234,.09,.206);
      if (seed%5<3) condenser(e,f,room+hand*.425,y+.411);
    }
  }
}

// Access is from the lane behind the flats. The half-landings sit below
// the adjacent kitchen windows, with their own narrow grey surrounds.
function stairs(e:Flats,f:Face,x:number) {
  const {box,m}=e;
  const b=ground,t=b+2.387;
  pane(f,m.base,x-1.386,x-.86,b,t);
  pane(f,m.base,x+.86,x+1.386,b,t);
  reveal(f,m.base,x-.86,x+.86,b,t,0,-.589);
  pane(f,m.glass,x-.86,x+.86,b,t,-.589);
  box(f,m.base,x,b-.169,.517,2.421,.354,1.188);
  box(f,m.base,x,b-.236,1.286,2.628,.206,.476);
  for (const offset of [-.82,0,.82])
    box(f,m.trim,x+offset,b+1.177,-.546,.075,2.359,.122);
  pane(f,m.iron,x-.86,x+.86,b,b+.528,-.46);
  pane(f,m.trim,x-.86,x+.86,b+1.92,b+2.007,-.464);
  pane(f,m.cool,x-.86,x+.86,b+2.007,t,-.48);
  for (const sign of [-1,1]) {
    box(f,m.iron,x+sign*.205,b+1.065,-.439,.042,.534,.358);
    box(f,m.wall,x+sign*1.01,b+1.263,.08,.254,2.564,.224);
    m.base.strut(f(x+sign*1.01,t-.571,.122),f(x+sign*1.01,t+.103,1.018),.13);
  }
  box(f,m.wall,x,t+.076,.546,2.565,.18,1.25);
  box(f,m.iron,x,t+.184,.602,2.601,.069,1.254);
  box(f,m.amber,x,t-.023,.687,.579,.054,.271);
  let bottom=t;
  for(let i=0;i<floors-1;i++) {
    const b=ground+(i+1)*floor+.043,top=b+1.84;
    pane(f,m.base,x-1.386,x+1.386,bottom,b);
    for(const sign of [-1,1]) pane(f,m.wall,x+sign*1.114-.272,x+sign*1.114+.272,b,top);
    casement(e,f,x,1.684,b,top,i%2 ? m.glass : m.cool,3);
    bottom=top;
  }
  pane(f,m.base,x-1.386,x+1.386,bottom,cornice);
}

function lane(e:Flats) {
  const {side,m}=e,{f,width}=side(2),unit=width/3;
  for(let i=-1;i<=1;i++) {
    const mid=unit*i;
    stairs(e,f,mid);
    for(const sign of [-1,1]) {
      const a=mid+sign*1.386,b=mid+sign*unit/2;
      const bath=mid+sign*2.736,kitchen=mid+sign*5.447;
      const l=Math.min(kitchen-.963,bath-.462),r=Math.max(kitchen+.963,bath+.462);
      pane(f,m.wall,Math.min(a,b),l,ground,cornice);
      pane(f,m.wall,r,Math.max(a,b),ground,cornice);
      pane(f,m.wall,Math.min(kitchen+.963,bath+.462),Math.max(kitchen-.963,bath-.462),ground,cornice);
      for(let j=0;j<floors;j++) {
        const y=ground+j*floor,code=(i*2+sign+4)*7+11*j;
        const b=y+.97,t=y+2.412;
        pane(f,m.wall,kitchen-.963,kitchen+.963,y,b);
        pane(f,m.wall,kitchen-.963,kitchen+.963,t,y+floor);
        casement(e,f,kitchen,1.926,b,t,code%5===1 ? m.cool : code%4===0 ? m.amber : m.glass);
        pane(f,m.wall,bath-.462,bath+.462,y,b+.507);
        pane(f,m.wall,bath-.462,bath+.462,t,y+floor);
        casement(e,f,bath,.924,b+.507,t,code%7===0 ? m.cool : m.glass,1);
      }
    }
  }
}

function ends(e:Flats) {
  const {m,box,side}=e;
  for(const i of [1,3]) {
    const {f,width}=side(i);
    pane(f,m.wall,-width/2,-3.465,ground,cornice);
    pane(f,m.wall,-2.105,2.105,ground,cornice);
    pane(f,m.wall,3.465,width/2,ground,cornice);
    for(const sign of [-1,1]) {
      const x=2.785*sign;
      for(let j=0;j<floors;j++) {
        const y=ground+floor*j,b=y+1.011,t=y+2.402;
        pane(f,m.wall,x-.68,x+.68,y,b);
        pane(f,m.wall,x-.68,x+.68,t,y+floor);
        casement(e,f,x,1.36,b,t,(j+i+sign)%4===0 ? m.amber : m.glass);
        box(f,m.base,x,b-.032,.035,1.454,.094,.19);
      }
    }
    box(f,m.base,0,ground+.191,.016,width,.391,.084);
  }
}

function mix(a:Vec3,b:Vec3,s:number):Vec3 {
  return [a[0]+s*(b[0]-a[0]),a[1]+s*(b[1]-a[1]),a[2]+s*(b[2]-a[2])];
}

function roof(e:Flats) {
  const {inset,m,side,box}=e,{f,width}=side(0);
  const peak=eave+2.498,run=width/2-5.684;
  const west=f(-run,peak,-6.376), east=f(run,peak,-6.376);
  const ridge=[east,west,west,east];
  const edge=inset(-.351).map<Vec3>(([x,z])=>[x,eave,z]);
  for(let i=0;i<4;i++) {
    const k=(i+1)%4;
    const l=edge[k],r=edge[i],s=ridge[k],t=ridge[i];
    // The last course at each hip is a triangle, not a collapsed quad.
    const courses=19;
    for(let j=0;j<courses;j++) {
      const a=j/courses, b=(j+.824)/courses,c=(j+1)/courses;
      const u=mix(l,s,b),v=mix(r,t,b);
      u[1]-=.018; v[1]-=.018;
      m.tile.quad(mix(l,s,a),mix(r,t,a),v,u);
      if(j===courses-1 && s===t) m.cap.triangle(u,v,s);
      else m.cap.quad(u,v,mix(r,t,c),mix(l,s,c));
    }
    m.cap.strut(l,s,.201,8);
    m.iron.strut(l,r,.152,6);
  }
  // Round barrel caps laid in individual courses on the long crest.
  for(let i=0;i<64;i++) {
    const a=mix(west,east,i/64),b=mix(west,east,(i+.847)/64),c=mix(west,east,(i+1)/64);
    m.tile.strut(a,b,.284,8);
    m.cap.strut(b,c,.284,8);
  }
  // Small capped stacks set into the rear slope, below the main ridge.
  for(const x of [-width/3,0,width/3]) {
    box(f,m.cap,x,eave+1.69,-8.56,1.397,1.22,1.151);
    box(f,m.iron,x,eave+2.365,-8.56,1.265,.162,1.042);
    box(f,m.tile,x,eave+2.507,-8.56,1.525,.149,1.326);
  }
}

function drainage(e:Flats) {
  const {side,m,box}=e;
  for(const i of [0,2]) {
    const {f,width}=side(i);
    const xs=i===0 ? [-width/3,0,width/3] : [-width/2+.38,-width/6,width/6,width/2-.38];
    for(const x of xs) {
      m.base.chain([f(x,eave,.345),f(x,cornice-.387,.106),f(x,ground+.222,.106),f(x,ground-.132,.314)],.113,6);
      for(let j=0;j<floors;j++)
        box(f,m.iron,x,ground+.51+floor*j,.068,.148,.058,.231);
    }
  }
}

export const bankT10: ShanghaiSite = {
  key:'bankT10',
  ways:[way],
  build(lots,material) {
    const e=flats(lots,material);
    const {g,group,m,inset}=e;
    g.extrude({points:inset(-.046)},-.423,ground+.423,m.base.material);
    g.extrude({points:inset(.997)},ground-.064,cornice-ground+.116,m.iron.material);
    g.extrude({points:inset(-.32)},cornice,eave-cornice,m.wall.material);
    courtyard(e);
    lane(e);
    ends(e);
    roof(e);
    drainage(e);
    for(const part of Object.values(m)) part.flush();
    return group();
  },
};

