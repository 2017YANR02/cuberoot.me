import * as THREE from 'three';
import { between, front, length, planPoint, roundedPlan, type Face, type Plan } from './space-shanghai-block';
import { pavedLot } from './space-shanghai-plaza';
import {
  at, axis, ground, guestBase, local, mapped, monogram, perimeter, point, railing,
  soffit, spline, wet, type Hotel,
} from './space-shanghai-w-hotel-kit';

function island(k: Hotel, f: Face, w: number, d: number, high: number, lit = false) {
  const { g, m, profile } = k;
  const edge = roundedPlan(f,w*.5,d*.5,3.8,16);
  g.extrude({points:edge},.178,high-.178,m.ink);
  profile(edge,high,[.013,-.06],[[.013,0,m.bronze]]);
  if (lit) profile(edge,.214,[.019,0],[[.019,.068,m.led]]);
  g.extrude({points:perimeter(edge,-.137)},high,.137,m.leaves);
  const n = Math.floor(w / .46);
  for (let i=0;i<n;i++) {
    const size = .247 + .082*Math.cos(i*6.83);
    const center = f((i-(n-1)*.5)*.441,high+.137,Math.sin(i*1.41)*d*.137);
    g.add(new THREE.IcosahedronGeometry(size,0).scale(1.43,.773,1.72),i%3 ? m.leaves : m.lime,center);
  }
}

function cycads(k: Hotel, f: Face, y: number) {
  const { disk, m, batch } = k;
  disk(f(0,y+.447),.421,.894,m.sand,10,.247);
  disk(f(0,y+.897),.364,.018,m.timber);
  for (let i=0;i<17;i++) {
    const frond=at(f,0,0,i*2.39996);
    const bend=i%3, h=1.51-bend*.117;
    const base=frond(0,y+.874), mid=frond(.243,y+h), end=frond(.542+.047*bend,y+h-.076*bend);
    const left=frond(.266,y+h-.037,-.124), right=frond(.266,y+h-.021,.116);
    const leaves=batch(i%4 ? m.leaves : m.lime);
    leaves.quad(mid,end,left,base);
    leaves.quad(mid,base,right,end);
  }
}

function porteCochere(k: Hotel, ring: Plan) {
  const { m, batch, pane, box, disk } = k;
  // The bronze canopy passes from the end of the crescent through the
  // concave link and sweeps around the north-west corner of the mall.
  const inner = spline([ring[49],ring[46],ring[42],ring[38],ring[33],local([-667.4,298.1]),
    local([-662.9,302.2]),local([-665.2,309.8]),local([-665.5,316]),local([-664.5,322.6])],36,false);
  const outer = spline(([
    [-702.2,292.6],[-698.6,298.3],[-692,301.7],[-684.5,302.86],[-679.3,304.15],
    [-675.9,306.3],[-674.47,309.77],[-674.3,314.1],[-673.47,319.67],[-672.7,325.6],
  ] as Plan).map(local),36,false);
  const layer = (s: number) => outer.map((q, i) => between(inner[i],q,s));
  // Skin corresponding ribs directly. Triangulating the whole boomerang
  // would introduce zero-area triangles along the long straight inner runs.
  const skin = batch(m.bronze);
  for (let i=1; i<inner.length; i++) {
    const a=inner[i-1], b=inner[i], c=outer[i], d=outer[i-1];
    skin.quad(point(a,5.401),point(d,5.401),point(c,5.401),point(b,5.401));
    skin.quad(point(a,5.24),point(b,5.24),point(c,5.24),point(d,5.24));
    pane(a,b,5.24,5.401,m.bronze);
    pane(c,d,5.24,5.401,m.bronze);
    if (i===1) pane(d,a,5.24,5.401,m.bronze);
    if (i===inner.length-1) pane(b,c,5.24,5.401,m.bronze);
  }
  const bands = [0,.274,.543,.847,.94,1];
  for (const s of bands) {
    const path=layer(s);
    batch(m.gold).chain(path.map(p=>point(p,5.091)),.106,4,false,.307);
    batch(m.ink).chain(path.map(p=>point(p,4.944)),.12,4,false,.038);
    if (s===1 || s===.94) batch(m.led).chain(path.map(p=>point(p,5.259)),.047);
  }
  for (let i=0;i<=36;i+=2) {
    batch(m.bronze).strut(point(inner[i],5.104),point(outer[i],5.104),.108,4,.264);
    if(i%4===0) for (const s of [.399,.766]) {
      disk(point(between(inner[i],outer[i],s),5.198),.116,.099,m.opal,8);
    }
  }
  const mouth=front(ring[41],ring[43]);
  const width=length(ring[41],ring[43]);
  // Two sliding leaves are parked in their side pockets. The adjacent drum
  // has two curved side screens and the three leaves of a revolving door.
  box(mouth,[width+.37,.219,.63],[0,3.684,0],m.gold);
  for (const s of [-1,1]) {
    box(mouth,[.124,3.369,.287],[s*(width*.5-.061),1.895,0],m.bronze);
    const a = s*(width*.5-.474);
    pane(planPoint(mouth,a+s*.397,.086),planPoint(mouth,a-s*.397,.086),ground,3.575,m.clear);
    box(mouth,[.043,3.365,.082],[a-s*.401,1.891,.086],m.gold);
    box(mouth,[.03,.996,.057],[a-s*.282,1.266,.166],m.bronze);
    cycads(k,at(mouth,s*6.15,1.37),.211);
  }
  box(mouth,[3.48,.009,2.92],[0,.215,1.611],m.charcoal);
  const drum=front(ring[38],ring[40]),radius=1.522;
  disk(drum(0,3.55),radius+.056,.196,m.gold,26);
  disk(drum(0,1.884),.069,3.349,m.silver,8);
  const post = (t: number,y: number,r=radius) => drum(r*Math.cos(t), y, r*Math.sin(t));
  for (let j=0;j<2;j++) for(let i=0;i<8;i++){
    const a=j*Math.PI-.879+i*.2198,b=a+.2198;
    const p=post(a,ground),q=post(b,ground);
    batch(m.clear).quad(p,post(a,3.451),post(b,3.451),q);
    batch(m.gold).strut(post(a,.282),post(b,.282),.088,4,.097);
    if (i===0 || i===7) batch(m.gold).strut(p,post(a,3.451),.045);
  }
  for (let j=0;j<3;j++) {
    const t=.227+j*Math.PI*2/3;
    batch(m.clear).quad(drum(0,ground),drum(0,3.451),post(t,3.451,1.46),post(t,ground,1.46));
    batch(m.ink).strut(post(t,.218,1.46),post(t,3.451,1.46),.051);
    batch(m.gold).strut(post(t,1.253,.059),post(t,1.253,1.464),.063);
  }
  const surface = mapped(-691.42,306.21,.317);
  const pool=roundedPlan(surface,6.35,1.967,2,32);
  k.g.extrude({points:pool},.181,.206,m.ink);
  k.g.extrude({points:perimeter(pool,-.084)},.387,.027,m.mirror);
  batch(m.led).chain(perimeter(pool,.016).map(p=>point(p,.25)),.042,4,true,.072);
  // A low plinth and staggered bright glass ribs pick up the cut-glass
  // construction of the colour-changing monument in the drop-off.
  const letter=at(surface,-1.04,-.117,.743);
  monogram(k,letter,.432,3.914,3.23,.481,m.ruby);
  for (const s of [-1,1]) {
    box(letter,[.369,.079,.641],[s*.97,.439,0],m.ink);
    for (const v of [-.248,.248]) {
      batch(m.pink).chain([letter(s*1.644,3.613,v),letter(s*.954,.995,v),letter(0,3.087,v)],.071,4,false,.024);
    }
  }
}

export function arrivalCourt(k: Hotel, ring: Plan) {
  const { g, m, outline, batch, box, pane } = k;
  const bridge=outline(520206090);
  const groundPlan:Plan=[
    [-664.5,322.6],[-693.2,337.6],[-728.2,273.4],[-729.6,268.1],[-728.1,264.5],
    [-725.3,262.1],[-652,215],[-644.7,237.5],[-642.7,246.3],[-638,251.5],
    [-633,255.8],[-628.1,258.2],[-616.9,259.9],[-609.1,258.8],[-607.8,261],
    [-605.9,267],[-608.9,271.5],[-614.7,274.3],[-623.3,271.7],[-631.8,272.2],
    [-644.2,277.1],[-647.4,279],[-651.8,281.7],[-655.8,285.7],[-660.2,293.1],
    [-662.9,302.2],[-666.2,308.6],
  ];
  pavedLot(g,groundPlan.map(local),m.paving,.18,mapped(-688,301,.25),6);
  const curb = spline([ring[49],ring[45],ring[40],ring[33],bridge[1],bridge[2],local([-665.7,313.4]),local([-664.5,322.6])],24,false);
  const walk = spline(([
    [-701.6,292.73],[-697.1,297.61],[-687.23,300.182],[-677.41,301.516],
    [-670.8,304.16],[-669.19,309.02],[-669.15,315.06],[-668.2,324.52],
  ] as Plan).map(local),24,false);
  g.extrude({points:[...curb,...walk.slice().reverse()]},.181,.029,m.sand);
  batch(m.led).chain(walk.map(p=>point(p,.213)),.028,4,false,.016);
  // Control the small recess at the northern tip with its mapped extra lot.
  const wing = [...outline(1318376931).slice(0,6),...ring.slice(1,5)];
  g.extrude({points:wing},ground-.029,11.95,m.vent);
  g.extrude({points:perimeter(wing,.053)},12.131,.163,m.silver);
  for(let i=0;i<5;i++) {
    const a=wing[i],b=wing[i+1],f=front(a,b),w=length(a,b);
    for(const level of [.31,6.31]) {
      box(f,[w,.683,.128],[0,level+.46,.057],m.blue);
      box(f,[w,.139,.333],[0,level+1.029,.16],m.silver);
    }
    const n=Math.ceil(w/1.836);
    for (let j=1;j<n;j++) box(f,[.05,11.84,.09],[(j/n-.5)*w,6.14,.062],m.silver);
  }
  const apron = perimeter(ring,.024), lining = perimeter(ring,-.16);
  g.extrude({points:ring},.176,.034,m.porcelain);
  // At the first three floor plates the bridge replaces the south skin.
  // At grade the entire underpass remains visible from the street.
  for (let i=0;i<ring.length;i++) {
    const j=(i+1)%ring.length;
    const entry=(i>=38&&i<40)||(i>=41&&i<43);
    const linked=i>=13 && i<33;
    const service=i>=59 && i<76;
    const a=ring[i],b=ring[j];
    const glazed=i>=34&&i<54;
    if (entry) pane(a,b,3.565,ground+6,m.clear);
    else pane(a,b,ground,ground+6,glazed?m.clear:m.frit,i,0,i+1,1);
    if (!glazed) pane(lining[j],lining[i],ground,ground+6,service?m.timber:m.frit,i,0,i+1,1);
    if (!linked) {
      pane(lining[j],lining[i],ground+6,soffit,service?m.timber:m.frit,i,1,i+1,4);
      pane(a,b,ground+6,guestBase-.085,service?m.silver:m.frit,i,1,i+1,4);
    }
    if(i!==39&&i!==42) batch(glazed?m.bronze:m.ink).strut(point(apron[i],ground),point(apron[i],linked?6.1:guestBase),.107,4,.133);
  }
  for (let i=1;i<4;i++) {
    const course=[...ring.slice(33),...ring.slice(0,14)];
    k.profile(course,ground+6*i,[0,-.581],[[.331,-.531,m.ink],[.331,-.374,m.silver],
      [.207,.537,m.blue],[0,.546,m.silver]],false);
  }
  porteCochere(k,ring);
  island(k,mapped(-683.05,319.68,1.067),12.8,2.144,.62,true);
  island(k,mapped(-706.42,298.45,1.06),8.32,2.13,.591,true);
  island(k,mapped(-720.73,272.34,1.067),7.73,2.066,.596);
  island(k,mapped(-695.71,252.21,-.498),20.63,3.578,.689);
  island(k,mapped(-679.74,243.83,-.498),9.62,3.54,.689);
  island(k,mapped(-642.98,265.71,-.28),13.3,2.97,.637);
  for (const [x,z] of [[-720.7,272.3],[-703.33,256.3],[-695.7,252.2],[-688.7,248.5],[-679.7,243.8],[-643,265.7]]) {
    const tree=mapped(x,z);
    k.disk(tree(0,2.391),.094,3.426,m.timber,7,.169);
    for (let i=0;i<6;i++) {
      const a=at(tree,0,0,i*2.397);
      const p=a(1.209,4.313+(i%3)*.66);
      batch(m.timber).strut(tree(0,2.547),p,.096,5);
      g.add(new THREE.IcosahedronGeometry(1.33+i*.061,0).scale(1.14,1.105,1.07),i%3?m.leaves:m.lime,p);
    }
  }
}

// Flat, open-faced neon signs with strokes from the city's sign subset.
// Everything hangs from the ceiling inside the four-storey void.
function neonLane(k: Hotel) {
  const { m, batch, g, font } = k;
  const road = (f: Face, high: number, name: string, size: number, paint: THREE.Material) => {
    for (const [i,c] of [...name].entries()) {
      const geo = new THREE.ShapeGeometry(font.generateShapes(c,1),3);
      geo.computeBoundingBox();
      const bounds = geo.boundingBox!, span = bounds.getSize(new THREE.Vector3());
      geo.center().scale(size/span.x, size/span.y, 1);
      const [x,,z]=f(0,0), [u,,v]=f(1,0);
      g.add(geo.rotateY(-Math.atan2(v-z,u-x)),paint,f(0,high-i*size*1.212));
    }
    for (const u of [-.39,.39]) {
      batch(m.ink).strut(f(size*u,high-size*name.length*1.22),f(size*u,soffit),.016);
    }
  };
  const facing = (u: number, v: number, yaw: number) => at(axis,u,v,Math.PI/2+yaw);
  road(facing(-13.57,6.65,-.05),9.67,'东大名路',.723,m.ruby);
  road(facing(-12.11,10.84,.04),8.04,'外滩',.717,m.opal);
  road(facing(-9.88,7.92,.212),13.339,'黄浦江',.847,m.opal);
  road(facing(-6.28,9.996,.31),19.68,'东方明珠',.933,m.ruby);
  road(facing(-4.96,6.8,-2.28),21.41,'南京路',.743,m.opal);
  road(facing(-5.8,11.88,-1.4),18.2,'淮海路',.696,m.opal);
  // Suspended wire drawings recall the hanging laundry, signs and motifs
  // of the lanes. Keep each color and each elevation on its own suspension.
  for (let i=0;i<12;i++) {
    const f=facing(-13.81+(i%4)*2.71,5.64+((i*5.78)%6.91),i*.836);
    const y=7.431+(i*4.038)%13.535;
    const paint=batch(i%3?m.ruby:m.opal);
    batch(m.silver).strut(f(0,y+.623),f(0,soffit),.012);
    if(i%3===0) {
      const shirt:Plan=[[-.261,.5],[-.557,.426],[-.889,.09],[-.616,-.14],[-.439,.035],[-.439,-.612],
        [.439,-.612],[.439,.035],[.616,-.14],[.889,.09],[.557,.426],[.261,.5],[.121,.352],[-.121,.352]];
      paint.chain(shirt.map(([u,h])=>f(u,y+h)),.032,4,true);
      paint.chain([f(-.52,y+.425),f(0,y+.665),f(.52,y+.425)],.024);
    } else if(i%3===1) {
      for (const r of [.482,.626]) paint.chain(Array.from({length:16},(_,j)=>
        f(Math.cos(j*Math.PI/8)*r,y+Math.sin(j*Math.PI/8)*r)),.027,4,true);
      paint.chain([f(-.27,y+.177),f(.167,y+.177),f(.167,y-.114),f(-.183,y-.114),f(-.183,y-.287)],.03);
    } else {
      paint.chain([f(-.693,y+.225),f(.693,y+.225),f(.346,y-.404),f(-.346,y-.404)],.032,4,true);
      paint.chain([f(-.226,y-.49),f(.226,y-.49)],.032);
      for (const s of [-1,1]) paint.strut(f(.127*s,y+.256),f(.453+s*.084,y+.932),.024);
    }
  }
  // The suspended dragon and a pair of helical lanterns are visible from
  // both the lift side and the street lobby. All tubes clear the gallery.
  const dragon = facing(-7.413,8.412,.137);
  const wire = (points: Plan, lit: boolean, width: number) => {
    batch(lit ? m.opal : m.ruby).chain(points.map(([u,h])=>dragon(u,9.723+h,.019*Number(lit))),width);
  };
  wire([
    [-.979,.793],[-1.143,.529],[-1.758,.392],[-1.895,.137],[-1.727,-.116],[-1.089,.092],
    [-1.317,-.24],[-1.62,-.335],[-1.318,-.536],[-.816,-.427],[-.564,.007],
    [-.32,.526],[.206,1.137],[.726,1.37],[1.126,1.295],[1.376,.99],[1.236,.367],
    [.784,-.283],[.514,-.91],[.673,-1.467],[1.043,-1.569],[1.636,-1.148],[1.4,-1.738],
    [.778,-2.418],[.151,-2.515],[-.338,-2.184],[-.704,-1.604],[-.731,-.973],
    [-.313,-.235],[.47,.561],[.473,.824],[.223,.74],[-.052,.379],[-.359,-.187],
    [-.934,-.733],[-1.451,-.768],
  ],false,.053);
  wire([[-1.146,.544],[-1.675,.823],[-1.276,.801],[-1.499,1.079],[-.946,.92],
    [-.477,1.652],[-.544,1.063],[-.123,1.197],[-.71,.601],[-.98,.799]],true,.047);
  wire([[-1.192,.422],[-.886,.37],[-1.018,.245],[-1.192,.422]],true,.05);
  wire([[-1.738,.254],[-2.027,.478],[-2.209,.974],[-2.095,1.174]],false,.034);
  wire([[-1.724,.069],[-2.206,-.491],[-2.136,-1.056],[-1.853,-1.284]],false,.034);
  wire([[.712,1.331],[1.394,1.724],[1.212,1.309],[1.666,1.201],[1.382,.96],
    [1.669,.643],[1.267,.597],[1.483,.2],[1.156,.281],[1.246,-.149],[.77,-.29]],true,.039);
  for (const u of [-1.064,.728]) batch(m.ink).strut(dragon(u,u<0?10.506:11.075),dragon(u,soffit),.021);
  for(const s of [-1,1]) {
    const lamp = facing(-5.28+s*.877,8.71+2.532*s,.691);
    const y=s>0?13.08:15.435;
    batch(m.silver).strut(lamp(0,y+1.303),lamp(0,soffit),.013);
    const turn=Array.from({length:57},(_,j)=>{
      const r=.636-.38*(j/28-1)**2;
      return lamp(r*Math.cos(j*.561),y+(j-28)*.046,r*Math.sin(j*.561));
    });
    batch(s>0?m.ruby:m.opal).chain(turn,.054);
    batch(m.silver).strut(turn[56],lamp(0,y+1.318),.028);
  }
  const truss = facing(-8.2,11.52,-.186);
  for (const s of [-1,1]) batch(m.ruby).strut(truss(s*.406,5.532),truss(s*.406,22.978),.046);
  for (let i=0;i<14;i++) {
    const y=5.532+i*1.239;
    batch(i%2?m.opal:m.ruby).chain([truss(-.403,y),truss(.403,y),truss(-.403,y+1.231)],.026);
  }
}

const stairLeft=4.736, stairRight=10.177, landing=6.716, start=12.116;

function stairs(k: Hotel) {
  const { m, batch, box } = k;
  const w=(stairRight-stairLeft)*.5;
  for (let floor=0;floor<3;floor++) {
    const y=ground+floor*6;
    box(axis,[w*2,.295,2.516],[(stairLeft+stairRight)*.5,y+2.8525,landing-1.258],m.porcelain);
    const turn = (u:number,v:number) => planPoint(axis,u,v);
    railing(k,[turn(stairLeft+.034,landing),turn(stairLeft+.034,4.26),
      turn(stairRight-.034,4.26),turn(stairRight-.034,landing)],y+3,1.008);
    for (let run=0;run<2;run++) {
      const u=stairLeft+w*(run+.5);
      const top=y+3*run;
      const sign=run===0?-1:1;
      const step=(i: number) => run===0?start-i*.3:landing+i*.3;
      for(let i=0;i<18;i++) {
        const z=step(i+.5), h=top+(i+1)/6;
        box(axis,[w-.056,.18,.301],[u,h-.09,z],m.porcelain);
        batch(m.led).strut(axis(u-w*.49,h-.035,z-sign*.153),axis(u+w*.49,h-.035,z-sign*.153),.018,4,.027);
      }
      // Continuous cheek and sloped soffit below the individual treads.
      for (const s of [-1,1]) {
        const off=u+s*(w*.5-.08);
        const metal=batch(m.bronze);
        metal.strut(axis(off,top+1,step(0)),axis(off,top+4,step(18)),.054);
        for (let i=0;i<=18;i+=3) metal.strut(axis(off,top+i/6,step(i)),axis(off,top+1+i/6,step(i)),.038);
      }
      batch(m.silver).strut(axis(u,top-.109,step(0)),axis(u,top+2.891,step(18)),w-.05,4,.2);
    }
  }
  for (const u of [stairLeft+.207, stairRight-.207]) {
    box(axis,[.32,soffit-ground,.32],[u,(ground+soffit)/2,4.494],m.bronze);
  }
  for(let level=1;level<=3;level++) {
    const high=ground+6*level;
    const p=(x:number,z:number)=>planPoint(axis,x,z);
    const path=[p(stairLeft,start),p(stairLeft,4.2),p(stairRight,4.2),p(stairRight,start)];
    // At the top only the first run ends at a void. Leave the second
    // run open to the reception level, including its full landing width.
    if(level===3) path.unshift(p(stairLeft+w,start));
    railing(k,path,high);
  }
}

function reception(k: Hotel) {
  const { box, m, batch, disk } = k;
  // Four-facet folded steel tiles behind the two bronze welcome desks.
  const wall = at(axis,-7.28,14.841,-.056);
  box(wall,[10.42,4.591,.274],[0,wet+2.3,0],m.porcelain);
  for (let r=0;r<4;r++) for(let c=0;c<11;c++) {
    const u=(c-5)*.764, y=wet+.694+r*.841;
    const tip=wall(u+.214*Math.sin(r+c*59),y+.21*Math.cos(2*c-r),.37+.112*Math.sin(5*c+r));
    const vertices=[wall(u-.382,y-.42,.139),wall(u+.382,y-.42,.139),wall(u+.382,y+.42,.139),wall(u-.382,y+.42,.139)];
    for(let i=0;i<4;i++) {
      batch((i+c*r)%4===0?m.bronze:m.gold).triangle(vertices[i],vertices[(i+1)%4],tip);
    }
  }
  box(wall,[10.35,.448,.43],[0,wet+4.767,0],m.bronze);
  box(wall,[9.95,.059,.077],[0,wet+4.521,.179],m.led);
  for (const u of [-2.26,2.26]) {
    const desk=at(wall,u,2.36,u*.051);
    box(desk,[3.456,.984,.938],[0,wet+.492,0],m.gold);
    box(desk,[3.564,.105,1.053],[0,wet+1.006,0],m.bronze);
    box(desk,[3.341,.035,.025],[0,wet+.098,.473],m.led);
    batch(m.gold).chain([desk(-1.233,wet+1.063),desk(-1.233,wet+1.545),desk(-.646,wet+1.536)],.032,6);
    box(desk,[.254,.078,.098],[-.713,wet+1.489,0],m.opal);
    box(desk,[.316,.026,.206],[.719,wet+1.069,.074],m.ink);
    box(desk,[.053,.17,.055],[.719,wet+1.159,.086],m.bronze);
    box(desk,[.556,.372,.047],[.719,wet+1.328,.112],m.ink);
    box(desk,[.502,.319,.011],[.719,wet+1.328,.087],m.blue);
    for (const v of [-.157,.179]) box(desk,[.17,.038,.124],[-1.009,wet+1.074,v],m.ivory);
  }
  // Cross-shaped gold light wells in the white ceiling.
  for(const [u,v,yaw,w] of [[-6.4,15.97,.385,8.65],[-5.45,17.55,-1.16,5.75],
    [1.862,15.444,-.357,7.231],[3.63,18.635,.814,5.574]]) {
    const well = at(axis,u,v,yaw);
    box(well,[w,.101,1.023],[0,soffit-.086,0],m.gold);
    for (const s of [-1,1]) box(well,[w,.041,.038],[0,soffit-.146,s*.472],m.led);
  }
  for (const u of [-15.45,15.797]) {
    disk(axis(u,wet+2.705,12.972),.587,5.41,m.porcelain,16);
    disk(axis(u,wet+.112,12.972),.609,.224,m.gold,16);
  }
}

export function skyLobby(k: Hotel, ring: Plan) {
  const { g, m, box, disk, batch, pane } = k;
  const voidPlan=roundedPlan(at(axis,-7.123,8.997),8.652,4.63,5.6,26);
  const stairsHole:Plan=[planPoint(axis,stairLeft,4.2),planPoint(axis,stairRight,4.2),
    planPoint(axis,stairRight,start),planPoint(axis,stairLeft,start)];
  // One continuous four-storey atrium. The pointed end on the west stays
  // open at street level. The glass lifts and transverse bridges are visible
  // from both the drop-off and the W level.
  for (let floor=1;floor<4;floor++) {
    const y=ground+6*floor;
    g.extrude({points:ring,holes:[voidPlan,stairsHole]},y-.482,.482,m.porcelain);
    railing(k,[...voidPlan,voidPlan[0]],y);
    const inner=perimeter(voidPlan,-.036);
    for(let i=0;i<inner.length;i++) {
      const a=inner[i],b=inner[(i+1)%inner.length];
      pane(b,a,y-.477,y-.017,m.ink);
      if (i<3||i>=23) pane(b,a,y+.017,y+5.342,m.ink);
    }
    batch(m.ruby).chain(inner.map(p=>point(p,y-.145)),.057,4,true,.055);
    batch(m.bronze).chain(inner.map(p=>point(p,y-.473)),.091,4,true,.026);
  }
  g.extrude({points:ring},soffit,guestBase-soffit,m.ivory);
  g.extrude({points:voidPlan},soffit-.061,.062,m.ink);
  for(const [u,v] of [[-19,4.64],[-19,13.24],[-2.12,3.36],[-4.92,14.86],[13.37,11.79],[13.37,4.3]]) {
    disk(axis(u,ground+8.98,v),.454,17.96,m.porcelain,13);
    disk(axis(u,ground+.199,v),.469,.397,m.bronze,13);
  }
  const lifts=at(axis,-9.58,1.413);
  box(lifts,[10.21,23.439,.252],[0,11.929,-1.144],m.ink);
  for(const u of [-3.265,0,3.265]) {
    const a = planPoint(lifts,u-1.538,1.081), b = planPoint(lifts,u+1.538,1.081);
    pane(a,b,ground,soffit,m.clear);
    for (const d of [-1.48,1.48]) box(lifts,[.108,23.418,.109],[u+d,11.925,1.142],m.bronze);
    for (let i=0;i<4;i++) {
      const y=ground+i*6;
      box(lifts,[2.933,.24,2.075],[u,y+.043,0],m.ink);
      box(lifts,[3.063,.239,.194],[u,y+3.516,1.129],m.gold);
      box(lifts,[.382,.063,.034],[u,y+3.516,1.235],m.opal);
      box(lifts,[.039,3.334,.062],[u,y+1.732,1.111],m.silver);
      for(const s of [-1,1]) box(lifts,[.052,3.303,.054],[u+s*1.207,y+1.733,-.92],m.ruby);
    }
  }
  stairs(k);
  neonLane(k);
  reception(k);
  const service=at(axis,-22.693,5.213,1.56);
  box(service,[4.927,.947,1.028],[0,.69,0],m.bronze);
  box(service,[5.101,.071,1.112],[0,1.191,0],m.porcelain);
  box(service,[4.89,.036,.039],[0,.357,.524],m.led);
  for (const u of [-1.541,1.477]) {
    box(service,[.259,.024,.182],[u,1.237,-.141],m.bronze);
    box(service,[.537,.347,.062],[u,1.415,-.16],m.ink);
  }
  for (const u of [-17.127,-14.675,-12.23,-9.851]) {
    const bench=at(axis,u,17.142);
    box(bench,[2.293,.294,.892],[0,.433,0],m.charcoal);
    box(bench,[2.34,.139,.957],[0,.65,0],m.violet);
    box(bench,[2.34,.598,.166],[0,.909,.399],m.violet);
    disk(bench(.041,.531,-1.423),.43,.053,m.oak);
    disk(bench(.041,.369,-1.423),.041,.299,m.bronze);
    disk(bench(.041,.244,-1.423),.246,.04,m.ink);
  }
}
