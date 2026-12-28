import * as THREE from 'three';
import { localFace, onFace, type Face, type Plan } from './space-shanghai-block';
import { both, pi, podium, west, type Westin } from './space-shanghai-bund-westin-kit';
import { courtGarden } from './space-shanghai-bund-westin-garden';
import type { Vec3 } from './space-state';

function moonGate(k: Westin) {
  const { g, m, drum, sheet, rect }=k;
  const arch=new THREE.Shape();
  arch.moveTo(-3.842,0);
  arch.lineTo(-3.842,4.86);
  arch.lineTo(3.842,4.86);
  arch.lineTo(3.842,0);
  arch.lineTo(3.04,0);
  arch.absarc(0,1.29,3.04,0,pi,false);
  arch.lineTo(-3.04,0);
  arch.closePath();
  const gate=new THREE.ExtrudeGeometry(arch,{depth:1.141,curveSegments:18,bevelEnabled:false});
  onFace(g,west,gate.translate(0,0,19.728),m.marble.material);
  const ring=new THREE.RingGeometry(3.047,3.216,36,1,0,pi);
  onFace(g,west,ring.translate(0,1.29,20.879),m.trim.material);
  for(const s of both) rect(m.trim,west,s*3.13,.645,20.886,.167,1.29,.055);
  // The two curved leaves rest at the sides. There is no invisible sheet
  // across the direction of travel, even within the revolving cylinder.
  for(const s of both) {
    for (let i=0;i<10;i++) {
      const point=(j:number,y:number):Vec3=>{
        const a=-.84+j*.168;
        return [-19.63+2.468*Math.sin(a),y,s*2.468*Math.cos(a)];
      };
      m.glass.quad(point(i,0),point(i,2.835),point(i+1,2.835),point(i+1,0));
      if (i%5===0 || i===9) {
        const j=i===9?10:i;
        m.bronze.strut(point(j,0),point(j,2.85),.062);
      }
      for (const y of [.088,2.69]) m.gold.strut(point(i,y),point(i+1,y),.067);
    }
    const leaf=localFace(-19.63,s*1.64,s*.083);
    sheet(m.glass,leaf,-1.399,1.399,.04,2.711,0);
    rect(m.gold,leaf,-.84,1.18,.032,.05,1.1,.073);
  }
  drum(m.bronze,-19.63,2.808,0,2.523,.191,2.521,32);
  drum(m.gold,-19.63,2.699,0,2.44,.046,2.441,32);
  drum(m.ivory,-19.63,2.659,0,2.34,.054,2.35,32);
  drum(m.bronze,-19.63,.012,0,2.508,.028,2.51,32);
  drum(m.court,-19.63,.026,0,2.418,.014,2.421,32);
  for (const d of both) {
    sheet(m.glass,west,Math.min(3.837*d,17.89*d),Math.max(3.837*d,17.89*d),0,6.65,19.84);
    for(let i=0;i<7;i++) {
      const z=d*(3.874+i*2.324);
      rect(m.steel,west,z,3.305,19.88,.041,6.608,.08);
      for (const h of [.36,3.265,6.18]) rect(m.steel,west,z,h,19.93,.109,.161,.041);
    }
  }
  sheet(m.glass,west,-3.851,3.851,4.847,6.635,19.842);
  // Glazed fanlight in the arch spandrel, above the rotating heads.
  const fan=new THREE.Shape();
  const r=3.061, a=Math.asin((2.855-1.29)/r);
  fan.absarc(0,1.29,r,a,pi-a,false);
  fan.closePath();
  onFace(g,west,new THREE.ShapeGeometry(fan,24).translate(0,0,19.847),m.glass.material);
}

function porch(k: Westin) {
  const { m, box, drum, oval, slab }=k;
  // A shallow curve in plan, not a barrel vault. Each unequal rafter
  // reaches the outer edge of the flat glazed roof from a wall bracket.
  const edge=(z:number)=>-22.25-1.954*(1-(z/18.85)**2);
  const bow=(z:number)=>-22.77-15.84*Math.sqrt(Math.max(0,1-(z/15.6)**2));
  const curve = (i:number, y:number): Vec3 => {
    const z=18.85*(i/10-1);
    return [edge(z),y,z];
  };
  const soffit: Plan=[[-19.51,-18.85],[-19.51,18.85]];
  for (let i=20;i>=0;i--) soffit.push([edge(18.85*(i/10-1)),18.85*(i/10-1)]);
  slab(m.walnut,soffit,6.626,.224);
  const foot=[...soffit];
  foot[0]=[-19.815,-18.85]; foot[1]=[-19.815,18.85];
  for (const [base,h] of [[6.826,1.028],[10.63,1.86],[18.46,podium-18.46]]) slab(m.stone,foot,base,h);
  for (let i=0;i<20;i++) {
    for(const [b,t] of [[7.847,10.641],[12.483,18.472]]) {
      m.glass.quad(curve(i,b),curve(i,t),curve(i+1,t),curve(i+1,b));
      m.steel.strut(curve(i,b),curve(i,t),.079);
      m.bronze.strut(curve(i,t-.111),curve(i+1,t-.111),.138);
    }
    m.trim.strut(curve(i,21.513),curve(i+1,21.513),.482,4,.948);
  }
  for(let i=0;i<40;i++) {
    const a=-pi/2+pi*i/40,b=-pi/2+pi*(i+1)/40;
    const p=(t:number,front:boolean):Vec3=>{
      const z=15.6*Math.sin(t);
      return [front?bow(z):edge(z),12.288,z];
    };
    m.glass.quad(p(a,false),p(b,false),p(b,true),p(a,true));
    m.steel.strut(p(a,true),p(b,true),.209,4,.567);
  }
  for(let i=-10;i<=10;i++) {
    const z=i*1.476, x=edge(z);
    m.steel.strut([x,7.277,z],[bow(z),12.136,z],.218,4,.498);
    m.steel.strut([x,12.127,z],[bow(z),12.127,z],.11,4,.208);
    box(m.bronze,x-.079,7.264,z,.198,.531,.356);
  }
  for(let i=0;i<8;i++) {
    const x=-24.6-i*1.795;
    const w=15.6*Math.sqrt(1-((x+22.77)/15.84)**2);
    m.steel.strut([x,12.202,-w],[x,12.202,w],.081,4,.175);
  }
  for(let i=-9;i<=9;i++) {
    const z=i*1.476;
    const x=edge(z)-.36;
    box(m.lamp,x,12.087,z,.516,.201,.188);
    box(m.lamp,-21.085,6.593,z,.316,.08,.119);
    if (i%2===0) m.lamp.strut([x,12.023,z],[bow(z)+.183,12.023,z],.067);
  }
  for (const s of both) for (const t of [4.628,13.88]) {
    const z=s*t, x=edge(z)+.997;
    drum(m.trim,x,3.17,z,.689,6.385,.728,20,true);
    drum(m.gold,x,6.353,z,.994,.574,.687,20);
    drum(m.bronze,x,.175,z,.764,.332,.785,20);
    for(let j=1;j<6;j++) drum(m.steel,x,1.025*j,z,.732-.006*j,.023,.736-.006*j,20,true);
  }
  for (const z of [-9.24,0,9.24]) {
    const y=z===0?5.553:5.201;
    drum(m.ivory,-21.567,6.57,z,1.613,.107,1.497,20);
    drum(m.bronze,-21.567,(6.52+y)/2,z,.032,6.52-y);
    oval(m.bronze,-21.567,y,z,.87,1.036,.87,14);
    for (const h of [-.498,-.082,.334]) {
      const r=.852-.312*h*h;
      drum(m.lamp,-21.567,y+h,z,r,.051,r,18,true);
    }
  }
}

function beacons(k: Westin) {
  const { m, box, drum, sign }=k;
  for(const s of both) {
    const x=-40.7,z=s*8.2;
    box(m.black,x,.266,z,3.254,.555,3.222);
    drum(m.white,x,3.663,z,1.253,6.343,1.269,24);
    drum(m.glass,x,3.714,z,1.302,6.412,1.323,24,true);
    for(const y of [.55,2.653,4.781,6.873]) drum(m.steel,x,y,z,1.333,.044,1.333,24,true);
    for(let i=0;i<6;i++) {
      const a=i*pi/3,u=x+1.315*Math.sin(a),v=z+1.315*Math.cos(a);
      m.steel.strut([u,.56,v],[u,6.882,v],.039);
    }
    const face:Face=(u,y,out=0)=>[x+(1.336+out)*Math.cos(u/1.336),y,z-(1.336+out)*Math.sin(u/1.336)];
    sign(m.bronze,face,'THE WESTIN',[0,4.143,0],1.955,.253);
    sign(m.bronze,face,'BUND CENTER',[0,3.813,0],1.56,.126);
    sign(m.bronze,face,'SHANGHAI',[0,3.574,0],1.116,.116);
  }
  const f=localFace(-40.22,17.81,.079);
  k.rect(m.black,f,0,1.494,0,4.517,2.924,.317);
  sign(m.white,f,'THE WESTIN',[0,2.286,.177],3.482,.422);
  sign(m.white,f,'BUND CENTER',[0,1.649,.177],2.687,.23);
  sign(m.white,f,'SHANGHAI',[0,1.237,.177],1.743,.152);
  // The shared sign font has no 威 or 汀. The other six glyphs and the
  // two hand-drawn characters keep the same tracking as the street nameplate.
  const glyphs: Record<string, number[][]> = {
    威:[[.86,.77,.19,.77,.19,.37,.101,.11],[.61,.93,.692,.45,.811,.161,.919,.097,.939,.248],
      [.91,.633,.76,.341,.528,.088],[.767,.926,.871,.825],[.256,.633,.579,.633],
      [.39,.594,.283,.324,.561,.133],[.509,.462,.431,.237,.211,.091],[.189,.466,.627,.466]],
    汀:[[.11,.893,.268,.764],[.064,.63,.216,.528],[.092,.128,.272,.419],
      [.311,.806,.937,.806],[.688,.801,.688,.15,.627,.103,.473,.109]],
  };
  [...'上海威斯汀大饭店'].forEach((letter,i)=>{
    const u=(i-3.5)*.363;
    if (!glyphs[letter]) {sign(m.white,f,letter,[u,.633,.176],.264,.252);return;}
    for(const stroke of glyphs[letter]) {
      const points:Vec3[]=[];
      for(let j=0;j<stroke.length;j+=2)
        points.push(f(u+(stroke[j]-.5)*.271,.633+(stroke[j+1]-.5)*.267,.184));
      m.white.chain(points,.018);
    }
  });
}

export function hotelCourt(k: Westin) {
  const { m, span, box }=k;
  span(m.court,-45.6,-19.71,-.196,0,-45.47,44.39);
  for (let j=-6;j<=6;j++) box(m.black,-30.801,.001,3.262*j,11.413,.014,.234);
  for(const x of [-25.417,-36.28]) box(m.black,x,.006,0,.233,.015,41.525);
  for(const z of [-20.697,20.697]) box(m.black,-30.836,.007,z,10.697,.016,.181);
  moonGate(k);
  porch(k);
  courtGarden(k);
  beacons(k);
}
