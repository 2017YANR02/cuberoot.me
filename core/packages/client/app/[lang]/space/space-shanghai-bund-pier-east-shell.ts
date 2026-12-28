import { lettering, wordmark, type Plan } from './space-shanghai-block';
import { boarding, boxPlan, escalator, lobby, pair, roof, throatHalfWidth, type Edge, type Pier } from './space-shanghai-bund-pier-east-kit';
import type { Vec3 } from './space-state';

// Four transverse trusses divide the glazed roof over the south lobe.
// The saddle points of the two rows leave the covered lower hall visible.
const lightWell = { west:-12.99, east:-3.33, depth:3.052 };

function skylight(k: Pier) {
  const { m, stock, rod, disk } = k;
  const {west,east,depth:d} = lightWell;
  const span = east-west;
  const ledge = roof+.138;
  const at = (i:number,j:number,h=0):Vec3 => {
    const a = (i-6)/6, b = (j-4)/4;
    return [west+span*i/12,ledge+.398*(1-b*b)+.172*(1-a*a)+h,b*d];
  };
  for (let i=0;i<=12;i++) {
    for(let j=0;j<=8;j++) {
      if(i<12&&j<8) stock(m.skin).quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),
        i*span/12,j*d/4,(i+1)*span/12,(j+1)*d/4);
      const major = i%4===0, centre = j%4===0;
      if(j<8) {
        rod(at(i,j,.021),at(i,j+1,.021),major?.143:.041,major?m.alloy:m.frame,4,major?.131:.052);
        if(major) rod(at(i,j,-.257),at(i,j+1,-.257),.071,m.white,8);
        if(!i||i===12) stock(m.alloy).quad(at(i,j,-.037),at(i,j+1,-.037),
          [at(i,j+1)[0],roof-.03,at(i,j+1)[2]],[at(i,j)[0],roof-.03,at(i,j)[2]]);
      }
      if(i<12) {
        rod(at(i,j,.023),at(i+1,j,.023),centre?.129:.034,centre?m.white:m.frame,4,centre?.111:.053);
        if(!j||j===8) stock(m.steel).quad(at(i,j,-.037),at(i+1,j,-.037),
          [at(i+1,j)[0],roof-.03,at(i+1,j)[2]],[at(i,j)[0],roof-.03,at(i,j)[2]]);
      }
      if (major) {
        rod(at(i,j,-.25),at(i,j,-.021),.037,m.chrome,8);
        if(j<8) rod(at(i,j,j%2?-.251:-.042),at(i,j+1,j%2?-.042:-.251),.026,m.steel,6);
        if(centre) disk(at(i,j,.097),.053,.035,m.chrome,8);
      }
    }
  }
  // Green porcelain enamel lines the inside reveal beneath the daylight.
  for(const side of pair){
    const z=side*(d-.026);
    rod([west,roof-.212,z],[east,roof-.212,z],.073,m.green,4,.291);
    const x=side<0?west+.031:east-.031;
    rod([x,roof-.212,-d],[x,roof-.212,d],.074,m.green,4,.294);
    rod([west-.13,roof+.044,side*(d+.119)],[east+.13,roof+.044,side*(d+.119)],.214,m.steel,4,.097);
    rod([west-.05,roof-.409,side*(d+.025)],[east+.05,roof-.409,side*(d+.025)],.059,m.warm);
  }
}

function entrance(k:Pier) {
  const { g, m, map, font, box, glass, rod, plate } = k;
  const {face:f,width} = map.portals[0];
  const span = width-.07;
  // The park path arrives on a shallow stone landing. The two sliding
  // leaves sit in pockets outside the free central opening.
  plate(f,-2.16,2.16,-.092,1.965,lobby-.012,.278,m.stone);
  box(f,[2.51,.021,.26],[0,lobby-.004,.013],m.chrome);
  for(const side of pair) {
    const x = side*1.644;
    box(f,[.151,3.216,.225],[side*2.072,lobby+1.608,0],m.alloy);
    box(f,[.096,2.789,.104],[side*1.172,lobby+1.3945,.105],m.frame);
    glass(f,x-.446,x+.446,lobby+.112,2.614,.101);
    for(const y of [.124,1.16,2.701]){
      box(f,[.923,y===1.16?.059:.094,.091],[x,lobby+y,.114],y===1.16?m.white:m.chrome);
    }
    rod(f(side*1.283,lobby+.81,.184),f(side*1.283,lobby+1.423,.184),.033,m.chrome,8);
    for(const h of [.843,1.392])
      rod(f(side*1.283,lobby+h,.11),f(side*1.283,lobby+h,.191),.026,m.chrome);
    box(f,[.072,.124,.205],[side*1.735,lobby+3.258,.009],m.ink);
    rod(f(side*1.766,lobby+4.235,.067),f(side*1.766,lobby+3.229,1.592),.042,m.chrome,8);
    rod(f(side*1.76,lobby+3.162,.029),f(side*1.76,lobby+3.162,1.773),.087,m.frame);
  }
  box(f,[span,.341,.229],[0,lobby+2.947,.007],m.alloy);
  box(f,[span+.48,.103,1.783],[0,lobby+3.166,.794],m.steel);
  box(f,[span+.52,.147,.143],[0,lobby+3.166,1.679],m.alloy);
  box(f,[span-.21,.029,.061],[0,lobby+3.106,1.57],m.warm);
  box(f,[.386,.116,.092],[0,lobby+2.782,.133],m.black);
  glass(f,-width/2,width/2,lobby+3.144,1.281);
  // Bring the sign out to the canopy lip so that the canopy never masks
  // the gate number when approached at walking height.
  box(f,[3.583,.693,.187],[0,lobby+3.549,1.654],m.ink);
  lettering(g,f,font,'2号口',[-.707,lobby+3.558,1.749],1.277,.393,m.light,.024);
  wordmark(g,f,font,'GATE 2',[.848,lobby+3.545,1.749],1.139,.238,m.light,{weight:0,depth:.014});
  box(f,[.018,.39,.018],[.06,lobby+3.55,1.746],m.gold);
  for(let i=-5;i<=5;i++)
    box(f,[.021,.009,1.094],[i*.162,lobby-.008,1.04],m.steel);
}

// Where the bridge cuts the wall, omit the spandrel upstand too.
// A low aluminium sill left across that door traps the walking camera.
function facade(k:Pier,e:Edge,portal:number|undefined,index:number) {
  const { m, rod, glass, box, stock } = k;
  const { face:f,width:w } = e;
  const a=-w/2,b=w/2;
  const joint=(u:number,h:number,H:number,d:number,offset:number,mat:typeof m.frame) =>
    rod(f(u,h,offset),f(u,H,offset),d,mat);
  const stripe=(bottom:number,top:number,mat:typeof m.frame,out=0) => {
    stock(mat).quad(f(a,bottom,out),f(b,bottom,out),f(b,top,out),f(a,top,out),0,bottom,top-bottom,w);
  };
  const bar=(y:number,gauge:number,h:number,out:number,mat:typeof m.frame) =>
    rod(f(a,y,out),f(b,y,out),gauge,mat,4,h);
  const bays=Math.max(1,Math.round(w/1.463));
  const gate=portal===1||portal===2;
  const service=e.mid[1]<-6.36;
  if(portal!==0) {
    stripe(.025,.571,m.steel);
    bar(.577,.155,.071,.019,m.alloy);
    glass(f,a,b,.59,4.133,0,m.skin);
    bar(3.208,.064,.051,-.013,m.frame);
    bar(3.191,.032,.019,-.07,m.chrome);
    if(service) {
      // The landward service tail has a denser aluminium sunscreen.
      for(let i=0;i<13;i++) bar(.784+i*.286,.099,.123,.108,m.alloy);
    }
  }
  const fascia=gate?boarding-.017:boarding+.183;
  stripe(4.694,fascia,m.alloy,.008);
  bar(4.721,.137,.084,0,m.frame);
  bar(4.87,.118,.023,-.052,index%3?m.warm:m.white);
  bar(5.421,.089,.04,.019,m.steel);
  if(!gate) {
    bar(boarding+.164,.123,.063,.024,m.chrome);
    glass(f,a,b,boarding+.18,3.527,0,m.skin);
    bar(boarding+.764,.051,.038,-.037,m.frame);
  }else{
    const opening=throatHalfWidth[portal];
    for(const side of pair){
      const u0=side*opening,u1=side*b;
      glass(f,Math.min(u0,u1),Math.max(u0,u1),boarding,2.858,0,m.skin);
      box(f,[.134,2.873,.252],[u0,boarding+1.437,0],m.frame);
      box(f,[.071,2.839,.037],[u0,boarding+1.42,-.141],m.chrome);
    }
    box(f,[w,.231,.297],[0,boarding+2.906,.025],m.alloy);
    glass(f,a,b,boarding+3.011,.707,0,m.skin);
  }
  stripe(9.422,roof+.018,m.alloy,.011);
  bar(9.446,.181,.062,0,m.frame);
  bar(roof+.012,.2,.072,0,m.chrome);
  if(!service&&w>.46)bar(9.58,.087,.041,-.036,m.warm);
  for (let i=0;i<bays;i++){
    const x=a+w*i/bays;
    const visible=i===0||!gate;
    if(portal!==0||i===0)joint(x,.185,4.805,.082,-.003,m.frame);
    if(visible)joint(x,boarding+.046,9.491,.089,-.016,m.frame);
    joint(x,4.747,fascia,.017,.017,m.steel);
    joint(x,9.446,roof+.017,.015,.019,m.steel);
    if(w>.894 && !gate && portal!==0) {
      joint(x,.602,4.688,.033,.05,m.chrome);
      joint(x,boarding+.21,9.423,.032,.052,m.chrome);
    }
  }
}

export function pavilion(k:Pier) {
  const {map,slab,m,g,rod} = k;
  const {start,end,gap} = escalator;
  const {west,east,depth:d} = lightWell;
  const stairwell = boxPlan(start-.191,end,-gap,gap);
  const sky = boxPlan(west,east,-d,d);
  const cap = (y:number,depth:number,mat:typeof m.alloy,holes:Plan[]) =>
    slab(map.contour,y,depth,mat,holes);

  cap(lobby,.29,m.floor,[]);
  cap(boarding,.391,m.floor,[stairwell]);
  cap(roof-.077,.286,m.plaster,[sky]);
  cap(roof,.081,m.roof,[sky]);
  map.panels.forEach((segment,i)=>facade(k,segment,map.openings.get(i),i));
  entrance(k);
  skylight(k);
  // Ceiling lining beneath the upper-floor edge, recessed at the portals.
  for (const [i,{face:f,width:w}] of map.panels.entries()){
    const n = map.openings.get(i);
    const x = w/2;
    const line = (a:number,b:number,h:number,d:number,r:number,mat:typeof m.frame) =>
      rod(f(a,h,r),f(b,h,r),.141,mat,4,d);
    line(-x,x,5.026,.67,-.055,m.plaster);
    if(n!==0) line(-x,x,.421,.272,-.049,m.alloy);
    if(n!==1&&n!==2) line(-x,x,boarding+.086,.193,-.049,m.chrome);
    line(-x,x,9.561,.239,-.047,m.plaster);
  }
  // The dark roof has a visible expansion seam between the two lobes.
  const joint:Plan=[[-1.251,-15.74],[4.281,-4.23],[5.325,5.889]];
  for(let j=1;j<joint.length;j++){
    const a=joint[j-1],b=joint[j];
    rod([a[0],roof+.011,a[1]],[b[0],roof+.011,b[1]],.078,m.steel,4,.038);
  }
  // Compact plant sits over the landward end of the lift core.
  for (const j of [0,1]) {
    const x=11.835+j*1.312,z=1.274;
    g.box([1.101,.116,1.82],[x,roof+.057,z],m.black);
    g.box([1.016,.623,1.721],[x,roof+.397,z],m.alloy);
    g.box([.942,.064,1.662],[x,roof+.71,z],m.steel);
    for (const s of pair) {
      k.disk([x,roof+.739,z+s*.404],.339,.064,m.frame,20);
      for(let i=-3;i<=3;i++) {
        const r=Math.sqrt(.337**2-(i*.079)**2);
        rod([x-r,roof+.774,z+s*.404+i*.079],[x+r,roof+.774,z+s*.404+i*.079],.017,m.chrome);
      }
    }
    rod([x-.42,roof+.206,z-.762],[x-.42,roof+.131,-.341],.081,m.steel,8);
    rod([x-.42,roof+.146,-.341],[x-.42,roof-.054,-.341],.081,m.steel,8);
    k.disk([x-.42,roof+.023,-.341],.115,.052,m.steel,10);
  }
}
