import { lettering, localFace, type Face, type Plan } from './space-shanghai-block';
import { both, hall, north, pi, type TomsonCentre } from './space-shanghai-tomson-centre-kit';
import type { Vec3 } from './space-state';

// The brushed gold blade is gently bowed in plan, with three rolled
// edges above the soffit. Letters sit in tangent planes along that curve.
const r = 21.7;
const blade: Face = (u,y,d=0) => [-(r+d)*Math.sin(u/r),y,-9.25-(r+d)*Math.cos(u/r)];
const bladeWidth = 7.42;
const soffit = 5.192;

function signs(s: TomsonCentre) {
  const {g, m, font, label} = s;
  label(m.gold,blade,'TOMSON CENTRE',[0,5.807,.075],10.676,.636,.122);
  for (const x of [-3.24,-1.08,1.08,3.24]) {
    for (const delta of [-.25,.25]) {
      m.ink.strut(blade(x+delta,6.17,-.145),blade(x+delta,7.01,-.145),.056);
      m.ink.strut(blade(x+delta,6.17,-.631),blade(x+delta,6.81,-.145),.044);
    }
  }
  // The subset font lacks the first two characters. Trace the raised
  // channel sections in the photograph, without changing the city font.
  const trace = (u: number, path: Plan, width=.112) => {
    const face = localFace(...[blade(u,0)[0],blade(u,0)[2],pi-u/r] as const);
    const p = path.map(([x,y]):Vec3=>face(x*.62,6.809+y*.552,.009));
    for(let i=1;i<p.length;i++) {
      const a=p[i-1],b=p[i],delta=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
      const l=Math.hypot(...delta);
      const dx=(path[i][0]-path[i-1][0])*.62,dy=(path[i][1]-path[i-1][1])*.552;
      const at=(k:number,t:number,out:number):Vec3=>face(path[k][0]*.62-t*dy*width/(2*l),6.809+path[k][1]*.552+t*dx*width/(2*l),out);
      const u0 = at(i-1,-1,.094), u1 = at(i,-1,.094), u2 = at(i,1,.094), u3=at(i-1,1,.094);
      const v0 = at(i-1,-1,-.139), v1 = at(i,-1,-.139), v2 = at(i,1,-.139), v3=at(i-1,1,-.139);
      m.gold.quad(u0,u1,u2,u3); m.brass.quad(v3,v2,v1,v0);
      m.brass.quad(u0,v0,v1,u1); m.brass.quad(u3,u2,v2,v3);
      m.brass.quad(v0,u0,u3,v3); m.brass.quad(u1,v1,v2,u2);
    }
  };
  const t=-3.24,c=-1.08;
  trace(t,[[-.875,.934],[-.58,.666]]);
  trace(t,[[-.978,.393],[-.616,.184]]);
  trace(t,[[-.565,-.14],[-.877,-.917]],.134);
  trace(t,[[-.312,.293],[-.312,.934],[.706,.934],[.706,.293],[-.312,.293]],.103);
  trace(t,[[-.31,.608],[.698,.608]],.084);
  trace(t,[[-.541,.071],[.945,.071]],.102);
  trace(t,[[-.092,.087],[-.283,-.25],[-.625,-.472]],.114);
  trace(t,[[-.293,-.223],[.818,-.223],[.754,-.793],[.64,-.924],[.411,-.923]],.119);
  trace(t,[[.099,-.245],[-.132,-.631],[-.463,-.812]],.103);
  trace(t,[[.478,-.251],[.252,-.694],[-.001,-.948]],.103);
  trace(c,[[.841,.86],[-.795,.86],[-.795,-.835],[.92,-.835]],.134);
  trace(c,[[-.784,.299],[.655,.299],[.655,-.294],[-.795,-.294]],.133);
  trace(c,[[-.05,.854],[-.05,.314]],.13);
  trace(c,[[-.05,-.293],[-.05,-.799]],.13);
  lettering(g,blade,font,'中心',[2.16,6.814,-.123],4.32,1.194,m.gold.material,.215);
}

function canopy(s: TomsonCentre) {
  const {m, slab, box, disc} = s;
  const rim: Plan = [];
  for (let i=0;i<=28;i++) {
    const a = (i/14-1)*bladeWidth;
    const [x,,z]=blade(a,0,-.052);
    rim.push([x,z]);
    if (i===28) continue;
    const b=a+bladeWidth/14;
    m.brass.quad(blade(a,soffit),blade(b,soffit),blade(b,6.21),blade(a,6.21));
    for(const y of [5.237,5.315,5.393,6.191]) {
      m.gold.strut(blade(a,y,.025),blade(b,y,.025),.058,4,.064);
    }
    if(i%4===0) m.ink.strut(blade(a,5.416,.004),blade(a,6.179,.004),.014);
  }
  const span=r*Math.sin(bladeWidth/r);
  slab(m.sill,[...rim,[-span,-21.45],[span,-21.45]],6.182,6.182-soffit-.037);
  // Four recessed gold light wells and alternating brushed metal tiles.
  for(let j=0;j<12;j++)for(let i=0;i<20;i++){
    const x=(i-9.5)*.697, z=-29.795+(j+.5)*.677;
    const a=Math.abs(x);
    if (a>1.01 && a<4.135 && ((j>=2&&j<=4)||(j>=6&&j<=8)))continue;
    const b=(i+j)%2?m.steel:m.sill;
    b.quad([x-.346,soffit,z-.334],[x+.346,soffit,z-.334],[x+.346,soffit,z+.334],[x-.346,soffit,z+.334]);
    if ((j===1||j===9||j===5) && i%3===1) {
      disc(m.ink,x,soffit-.012,z,.087,.024,8);
      disc(m.lamp,x,soffit-.029,z,.061,.018,8);
    }
  }
  for (const side of both) {
    const x=side*2.788;
    for (const j of [3.5,7.5]){
      const z=-29.795+j*.677;
      box(m.brass,x,5.161,z,2.77,.172,2.016);
      box(m.lamp,x,5.067,z,2.53,.04,1.821);
      for(const dz of [-.793,-.656,.656,.793]) box(m.gold,x,5.031,z+dz,2.642,.063,.035);
      box(m.gold,x,5.039,z,.049,.05,1.947);
    }
    for(const z of [-29.141,-23.164]){
      const a=side*5.44;
      box(m.ink,a,hall+.152,z,1.464,.304,1.529);
      disc(m.red,a,(hall+.3+soffit)/2,z,.527,soffit-hall-.302,20);
      for (let i=1;i<=4;i++)disc(m.sand,a,hall+.301+i*.799,z,.532,.031,20,.532,false);
      disc(m.brass,a,soffit-.051,z,.677,.126,18,.555);
    }
  }
  signs(s);
}

function entrance(s: TomsonCentre) {
  const {m, box, disc, plate} = s;
  const D=21.98;
  const top=hall+2.594;
  for (const side of both) {
    const cx=side*2.19;
    // Both breakout doors are parked to the sides, leaving two genuine
    // clear openings, surrounded by the curved fixed leaves of each drum.
    for (const reverse of both) {
      for (let i=0; i<6; i++){
        const p=(q:number,y:number):Vec3=>{
          const a=(q-3)*.226;
          return [cx+reverse*1.453*Math.cos(a),y,-D+1.453*Math.sin(a)];
        };
        m.clear.quad(p(i,hall),p(i,top),p(i+1,top),p(i+1,hall));
        for(const y of [hall+.083,hall+1.123,top-.03])m.brass.strut(p(i,y),p(i+1,y),.054);
        if(i===0||i===3||i===5){
          const j=i===5?6:i;
          m.brass.strut(p(j,hall),p(j,top),.075);
        }
      }
      box(m.clear,cx+reverse*1.031,hall+1.27,-D,.02,2.54,1.729);
      for(const y of [hall+.077,top-.06])box(m.gold,cx+reverse*1.031,y,-D,.047,.073,1.754);
    }
    disc(m.brass,cx,top+.107,-D,1.507,.245,28);
    disc(m.gold,cx,top+.199,-D,1.526,.034,28,1.526,false);
    const x=side*4.747;
    box(m.brass,x,3.032,-D,.191,4.464,.23);
    box(m.brass,side*3.601,hall+1.28,-D,.091,2.56,.131);
    // A side passage in addition to each circular door.
    for (const y of [hall+.101,hall+1.136]) box(m.gold,side*4.562,y,-D+.44,.057,.061,.824);
    box(m.clear,side*4.562,hall+1.32,-D+.44,.026,2.56,.859);
    for (let i=0;i<6;i++){
      const x=side*(4.83+(i+.5)*1.598);
      plate(m.clear,north,x-.799,x+.799,hall,5.387,D);
      plate(m.leaf,north,x-.799,x+.799,hall+1.149,hall+1.201,D+.003);
      box(m.steel,x+side*.799,3.114,-D,.028,4.523,.047);
    }
    plate(m.clear,north,cx-1.371,cx+1.371,top+.251,5.41,D);
    box(m.steel,side*.5,3.148,-D,.74,4.627,.107);
    plate(m.clear,north,side*4.178-.544,side*4.178+.544,top,5.41,D);
    box(m.brass,side*4.186,top,-D,1.169,.084,.153);
  }
  box(m.gold,0,3.116,-D,.412,4.591,.27);
}

export function tomsonPortal(s: TomsonCentre) {
  entrance(s);
  canopy(s);
}
