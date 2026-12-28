import { type Vec3 } from './space-state';
import { localFace, wordmark, type Face } from './space-shanghai-block';
import { court, ground, pair, type Arcade } from './space-shanghai-jin-mao-base-kit';
import { firstJamb, lastJamb } from './space-shanghai-jin-mao-base-openings';

export const axis = (firstJamb + lastJamb) / 2;
export const upper = -1.68, lower = 5.01;
export const lanes = [-3.9,-2.34,2.34,3.9].map(d => d+axis);
const rise = court-ground, run = lower-upper;

// A section through a continuous hand belt with two rolled ends. Each
// side is joined to the next at its tangent, including the return lip.
function belt(k: Arcade, z: number) {
  const { m, stock, rod } = k;
  const line: [number,number][] = [];
  const bend = (x: number, y: number, r: number, start: number, end: number, n: number) => {
    for (let j=0; j<=n; j++) {
      const t = start + (end-start)*j/n;
      line.push([x+r*Math.cos(t), y+r*Math.sin(t)]);
    }
  };
  const slope = Math.atan2(rise,run);
  const tangent = .86*Math.tan(slope/2);
  bend(lower+.712,ground+.693,.324,-Math.PI/2,Math.PI/2,12);
  bend(lower+tangent,ground+1.877,.86,-Math.PI/2,-Math.PI/2-slope,4);
  bend(upper-tangent,court+.157,.86,Math.PI/2-slope,Math.PI/2,4);
  bend(upper-.712,court+.693,.324,Math.PI/2,Math.PI*1.5,12);
  const ring = line.map(([x,y],i): Vec3[] => {
    const [a,b] = line[Math.max(0,i-1)];
    const [c,d] = line[Math.min(line.length-1,i+1)];
    const n = Math.hypot(c-a,d-b);
    return [[-.019,-.039],[.019,-.039],[.019,.039],[-.019,.039]].map(([t,w]) =>
      [x+(b-d)*t/n,y+(c-a)*t/n,z+w]);
  });
  for (let j=1; j<ring.length; j++) {
    const a=ring[j-1], b=ring[j];
    for (let i=0; i<4; i++) {
      const v=(i+1)%4;
      stock(m.grip).quad(a[i],a[v],b[v],b[i]);
    }
  }
  for (const [x,y] of [[lower+.712,ground],[upper-.712,court]]) {
    rod(m.inox,[x,y+.366,z],[x,y+.117,z],.073);
  }
  // The end glazing has a semicircular nose tucked into the continuous
  // belt. Subdivide just the ends, keeping the inclined panel planar.
  for (const [start,stop] of [[0,12],[22,34]]) {
    const [x,y] = line[start];
    for (let i=start; i<stop; i++) {
      const [u,v]=line[i], [a,b]=line[i+1];
      stock(m.clear).triangle([x,y+(start===0?.324:-.324),z],[u,v,z],[a,b,z]);
    }
  }
  const at = (x: number, y: number, h: number): Vec3 => [x,y+h,z];
  for (const [a,b,c,d] of [[lower+.712,ground,lower,ground],[lower,ground,upper,court],[upper,court,upper-.712,court]]) {
    stock(m.clear).quad(at(a,b,.166), at(a,b,.989), at(c,d,.989), at(c,d,.166), 0,0,Math.hypot(a-c,b-d),.823);
    rod(m.inox,at(a,b,.124),at(c,d,.124),.113,4,.233);
    rod(m.silver,at(a,b,.962),at(c,d,.962),.053,4,.038);
    rod(m.opal,at(a,b,.251),at(c,d,.251),.029,4,.022);
  }
}

function flight(k: Arcade, z: number) {
  const { m, stock, rod, slab } = k;
  const n=20, w=.573;
  const p = (x: number,y: number,d: number): Vec3 => [x,y,z+d];
  for (let j=0; j<n; j++) {
    const x=lower-run*j/n, u=lower-run*(j+1)/n, low=ground+rise*j/n, h=low+rise/n;
    stock(m.step).quad(p(x,low,w), p(x,low,-w), p(x,h,-w), p(x,h,w));
    stock(m.gold).quad(p(x,h,w), p(x,h,-w), p(x-.018,h,-w), p(x-.018,h,w));
    stock(m.inox).quad(p(x-.018,h,w), p(x-.018,h,-w), p(u,h,-w), p(u,h,w));
    for (const dir of pair) {
      const b=w*dir;
      stock(m.inox).triangle(p(x,h,b),p(dir>0?u:x,dir>0?h:low,b),p(dir>0?x:u,dir>0?low:h,b));
      const edge=b*.965;
      stock(m.gold).quad(p(x-.021,h+.002,edge+.009),p(x-.021,h+.002,edge-.009),
        p(u+.005,h+.002,edge-.009),p(u+.005,h+.002,edge+.009));
    }
  }
  // Folded stringers, illuminated skirts and clear inclined guards.
  for (const side of pair) {
    const at = (x: number, y: number, t: number): Vec3 => [x,y,z+side*t];
    const q = [at(lower,ground,.645), at(upper,court,.645), at(upper,court-.612,.645),
      at(lower,ground-.083,.645)];
    if (side<0) q.reverse();
    stock(m.inox).quad(q[0],q[1],q[2],q[3],0,0,run,.612);
    rod(m.silver,at(lower,ground+.085,.602),at(upper,court+.085,.602),.117,4,.237);
    for (const [x,h,s] of [[lower,ground,1],[upper,court,-1]]) {
      rod(m.inox,at(x,h+.075,.63),at(x+.82*s,h+.075,.63),.158,4,.149);
    }
    belt(k,z+.637*side);
  }
  stock(m.inox).quad(p(lower,ground-.083,-.645),p(lower,ground-.083,.645),
    p(upper,court-.612,.645),p(upper,court-.612,-.645));
  for (const [x,y,s] of [[lower,ground,1],[upper,court,-1]]) {
    slab(m.step,x+.47*s-.469,x+.47*s+.469,z-.58,z+.58,y+.012,.018);
    for (let i=-9; i<=9; i++) {
      const d=i*.059;
      rod(m.silver,p(x+.013*s,y+.014,d),p(x+.873*s,y+.014,d),.012,4,.006);
    }
  }
}

function lifts(k: Arcade) {
  const { g, font, m, box, rod } = k;
  const z=-4.81;
  box(m.bronze,1.873,2.706,z,3.698,4.777,4.572);
  box(m.granite,3.755,2.63,z,.08,4.627,4.582);
  box(m.inox,3.871,.445,z,.216,.25,4.626);
  for (const side of pair) {
    const c=z+side*1.013;
    box(m.joint,3.846,1.556,c,.166,2.48,1.599);
    for (const leaf of pair) {
      box(m.inox,3.922,1.535,c+leaf*.348,.074,2.405,.687);
      box(m.brass,4.022,1.595,c+leaf*.769,.217,2.553,.134);
    }
    box(m.brass,4.022,2.867,c,.217,.097,1.692);
    box(m.grip,3.96,3.117,c,.112,.216,.438);
    wordmark(g,localFace(4.028,c,-Math.PI/2),font,'1',[0,3.117,0],.082,.149,m.opal,{weight:0,depth:.01});
    rod(m.lamp,[4.143,2.817,c-.713],[4.143,2.817,c+.713],.036);
    for (let j=0; j<2; j++) box(m.silver,4.118,1.163+.149*j,z+.083*side,.058,.081,.087);
  }
  box(m.bronze,3.935,1.207,z,.347,.492,.374);
  box(m.joint,3.938,3.641,z,.583,.44,4.616);
  wordmark(g,localFace(4.239,z,-Math.PI/2),font,'LIFTS',[0,3.651,0],1.022,.192,m.opal,{depth:.024,weight:0});
  box(m.inox,3.971,4.533,z,.358,1.293,4.601);
  box(m.granite,2.11,5.769,z,4.184,1.363,4.688);
}

// The two central LG1 flights require a separate opening through
// terrain and paving. Keep the entire apron on grade until then.
function centreDisplay(k: Arcade) {
  const { g, font, m, box, rod, slab } = k;
  const end=1.517;
  box(m.joint,(upper+end)/2,2.071,axis,end-upper,3.505,2.963);
  box(m.inox,end+.025,2.064,axis,.051,3.49,2.99);
  box(m.grip,end+.075,2.016,axis,.114,2.729,1.966);
  box(m.port,end+.151,2.016,axis,.042,2.582,1.819);
  for (let j=0; j<12; j++) {
    const h=1.376+j*.114;
    const w=.644-.028*Math.floor(j*.65);
    rod(j%3===2 ? m.opal : m.brass, [end+.181,h,axis-w], [end+.181,h,axis+w], .021,4,.034);
  }
  rod(m.brass,[end+.181,2.635,axis],[end+.181,2.993,axis],.032);
  box(m.bronze,(upper+end)/2,3.984,axis,end-upper+.037,.353,3.037);
  box(m.inox,end+.016,3.766,axis,.178,.177,3.023);
  box(m.lamp,end+.103,3.656,axis,.063,.06,2.431);
  const face=localFace(end+.181,axis,-Math.PI/2);
  wordmark(g,face,font,'J-LIFE',[0,.991,0],.966,.169,m.opal,{depth:.017,weight:0});
  slab(m.step,end+.011,5.81,axis-1.434,axis+1.434,.334,.047);
  for (const side of pair) {
    const z=axis+side*1.43;
    rod(m.inox,[end+.041,.377,z],[5.809,.377,z],.137,4,.112);
    rod(m.opal,[end+.042,.439,z],[5.79,.439,z],.04,4,.019);
    box(m.brass,end+.096,2.101,axis+1.24*side,.106,3.15,.107);
  }
  for (let j=0;j<12;j++) {
    const v=end+.353+j*.342;
    rod(m.inox,[v,.336,axis-1.36],[v,.336,axis+1.36],.018,4,.004);
  }
}

// Franshion's 2008 annual report p.36 shows the metal soffit curving
// across the stair axis, with transverse joints. Fit the arc to the
// existing headroom and register the joints with the five light bays.
const ceiling = 6.475, lightPitch = 1.864, lightStart = 2.669;
function curvedSoffit({ m, stock }: Arcade) {
  const half = 1.684, sag = .19, radius = (half*half+sag*sag)/(2*sag);
  const arc = Array.from({ length: 17 }, (_, i) => {
    const z = (i-8)*half/8;
    return { z: axis+z, y: 6.215+radius-Math.sqrt(radius*radius-z*z) };
  });
  // Fold both shoulders out to the original brass edging at ±1.755 m.
  const hem = (z: number) => ({ z: axis+z, y: 6.417 });
  const profile = [hem(-1.779),hem(-1.731),...arc,hem(1.731),hem(1.779)];
  const section = (x: number, lift: number) => profile.map(({y,z}): Vec3 =>
    [x, Math.min(ceiling,y+lift), z]);
  const start = lightStart-lightPitch/2, end = 11.319;
  let a = section(start, .3);
  function fold(x: number, lift: number, finish: typeof m.inox) {
    const b = section(x,lift);
    const edge = b.length-1;
    for (let i=0; i<edge; i++) {
      const trim = (i===0 || i===edge-1) && finish===m.inox;
      stock(trim ? m.brass : finish).quad(a[i],b[i],b[i+1],a[i+1],a[i][2],0,a[i+1][2],
        Math.hypot(x-a[i][0], b[i][1]-a[i][1]));
    }
    if (x > a[0][0]) {
      const top = ([u,,z]: Vec3): Vec3 => [u,ceiling,z];
      stock(m.silver).quad(top(a[0]),top(b[0]),b[0],a[0]);
      stock(m.silver).quad(a[edge],b[edge],top(b[edge]),top(a[edge]));
    }
    a = b;
  }
  fold(start,0,m.silver);
  for (let j=1; j<5; j++) {
    const x = start+j*lightPitch;
    fold(x-.024,0,m.inox);
    fold(x-.015,.022,m.silver);
    fold(x+.015,.022,m.joint);
    fold(x+.024,0,m.silver);
  }
  fold(end,0,m.inox);
  fold(end,.3,m.silver);
}

// The fine warm rim and deep centre mullion are visible above the
// escalators in the 2010 report (p.23). Mitre the folds at all corners.
function fascia({ m, stock }: Arcade, sign: Face) {
  const rim = (inset: number, depth: number) => {
    const w = 4.76-inset, h = .4265-inset;
    return [sign(-w,6.035-h,depth),sign(w,6.035-h,depth),
      sign(w,6.035+h,depth),sign(-w,6.035+h,depth)];
  };
  let a = rim(0,-.05);
  function fold(inset: number, depth: number, finish: typeof m.bronze) {
    const b = rim(inset,depth);
    for (let i=0; i<4; i++) {
      const j=(i+1)%4;
      stock(finish).quad(a[i],a[j],b[j],b[i]);
    }
    a=b;
  }
  fold(.018,.023,m.bronze);
  fold(.042,.023,m.brass);
  fold(.055,-.008,m.bronze);
  fold(.083,-.008,m.joint);
  stock(m.grip).quad(a[0],a[1],a[2],a[3]);
}

function procession(k: Arcade) {
  const { g, font, m, box, rod } = k;
  // Warm latticed soffit underneath the black J-Life fascia, as in the
  // ground-level podium view in the owner's 2008 and 2010 photography.
  const x=.94;
  box(m.bronze,x,6.035,axis,1.408,.853,9.52);
  const sign = localFace(x+.754,axis,-Math.PI/2);
  fascia(k,sign);
  wordmark(g,sign,font,'J-LIFE',[0,6.142,0],2.094,.317,m.opal,{depth:.034,weight:0});
  // The shared sign subset omits 活. Make that one character with cut
  // strips in the same 147 mm channel as the seven neighbouring letters.
  const pitch=.226;
  wordmark(g,sign,font,'金茂时尚生',[-1.5*pitch,5.842,0],5*pitch,.147,m.chalk,{depth:.021,weight:0,curveSegments:2});
  wordmark(g,sign,font,'中心',[3*pitch,5.842,0],2*pitch,.147,m.chalk,{depth:.021,weight:0,curveSegments:2});
  const stroke=(u:number,v:number):Vec3=>sign(1.5*pitch+u*.078,5.842+v*.078,.014);
  for (const [a,b,c,d] of [
    [-.88,.81,-.57,.54],[-.97,.27,-.62,.03],[-.96,-.86,-.56,-.25],
    [-.35,.61,.88,.87],[-.476,.188,1.02,.188],[.25,.742,.25,-.189],
    [-.247,-.166,.799,-.166],[-.223,-.15,-.223,-.939],[.778,-.15,.778,-.939],[-.24,-.816,.8,-.816],
  ]) rod(m.chalk,stroke(a,b),stroke(c,d),.013,4,.015);
  box(m.opal,x,5.582,axis,1.396,.054,9.482);
  for (let j=0; j<=32; j++) {
    const z=axis+(j-16)*.294;
    const mullion = j%8===0;
    rod(m.bronze,[x-.702,5.546,z],[x+.698,5.546,z],mullion ? .081 : .024,4,mullion ? .106 : .033);
    if (mullion) rod(m.brass,[x-.702,5.491,z],[x+.698,5.491,z],.058,4,.008);
  }
  for (let j=0; j<5; j++) rod(m.bronze,[x-.67+j*.334,5.543,axis-4.742],[x-.67+j*.334,5.543,axis+4.742],.029);
  for (const dir of pair) {
    const z=axis+dir*4.747;
    box(m.inox,.319,3.409,z,.466,6.164,.156);
    box(m.joint,.621,3.411,z,.158,6.138,.135);
    rod(m.lamp,[.721,.479,z],[.721,5.587,z],.043);
  }
}

export function arrival(k: Arcade) {
  const { m, box, rod, deck, slab } = k;
  deck(m.stone,[[0,-7.2],[11.4,-7.3],[11.5,11],[0,11]],ground,.318);
  for (const z of [-6.91,-2.484,7.183,10.691]) rod(m.bronze,[.087,.322,z],[11.368,.322,z],.048,4,.005);
  for (const x of [6.419,11.117]) rod(m.bronze,[x,.322,-7.134],[x,.322,10.827],.066,4,.006);
  slab(m.inox,.026,11.379,-7.195,10.982,ceiling+.118,.118);
  curvedSoffit(k);
  for (const dir of pair) {
    const z=axis+dir*2.537;
    for (let j=0; j<5; j++) {
      const x=lightStart+j*lightPitch;
      box(m.joint,x,6.448,z,1.736,.089,.37);
      box(m.opal,x,6.391,z,1.628,.047,.292);
      for (let t=0; t<4; t++) box(m.bronze,x+(t-1.5)*.387,6.36,z,.021,.022,.314);
    }
  }
  lifts(k);
  for (const z of lanes) flight(k,z);
  centreDisplay(k);
  procession(k);
}
