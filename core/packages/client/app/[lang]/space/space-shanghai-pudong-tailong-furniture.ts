import { localFace } from './space-shanghai-block';
import { office as floor, pi, sides, type Tailong } from './space-shanghai-pudong-tailong-kit';

// A shallow, concave back folds down at the shoulders to form armrests.
// The two chair sizes share an upholstered shell but have different bases.
export function seat(k: Tailong, x:number, z:number, yaw:number, club = false, warm = false) {
  const { m, cushion, drum, panel }=k;
  const f = localFace(x,z,yaw);
  const pad=warm?m.flax:m.moss;
  const r = club ? .421 : .291, d = club ? .405 : .259;
  const y = floor+(club ? .405:.458), height = club ? .519:.564;
  if(club) {
    drum(m.bronze,x,floor+.055,z,.271,.104,.273,16);
    drum(m.ink,x,floor+.202,z,.354,.216,.248,16);
  } else {
    m.ink.strut(f(0,floor+.075,0),f(0,y-.012,0),.068,7);
    for(let i=0;i<5;i++) {
      const a = pi*.4*i;
      const u=.293*Math.sin(a), v=.293*Math.cos(a);
      m.silver.strut(f(0,floor+.117,0),f(u,floor+.078,v),.043);
      const [px,,pz]=f(u,0,v);
      drum(m.ink,px,floor+.037,pz,.037,.071,.048,6);
    }
  }
  cushion(pad,x,y,z,r*1.87,club ? .203:.107,d*1.961,yaw,club?2.65:4.5,14);
  const n = club ? 14 : 10;
  const edge = (i:number,t:number,e:number) => {
    const q=(i/n-.5)*2;
    const a=q*(club?2.086:1.217);
    const top=height*(1-(club ? .453:.138)*q*q);
    const bend=t*(club ? .043:.072);
    return f((r+e)*Math.sin(a),y+(t*top)-.068, -(d+e+bend)*Math.cos(a));
  };
  const thick=club ? .079:.046;
  for(let i=0;i<n;i++) {
    const a=edge(i,0,0), b=edge(i,1,0), c=edge(i+1,1,0), d=edge(i+1,0,0);
    const e=edge(i,0,thick), g=edge(i,1,thick), h=edge(i+1,1,thick), j=edge(i+1,0,thick);
    pad.quad(a,b,c,d); pad.quad(j,h,g,e);
    pad.quad(b,g,h,c); pad.quad(a,d,j,e);
    if(i===0) pad.quad(a,e,g,b);
    if(i===n-1) pad.quad(d,c,h,j);
  }
  if (!club) for(const s of sides) {
    const u=s*.296;
    m.bronze.chain([f(u*.79,y-.041,.093),f(u,y+.207,.083),f(u,y+.205,-.183)],.033);
    panel(m.ink,f,u,y+.228,-.039,.051,.041,.312);
  }
}

export function porcelain(k: Tailong, x:number, y:number, z:number, handle = 1) {
  const { m,drum }=k;
  drum(m.plaster,x,y+.009,z,.078,.017,.063,10);
  drum(m.plaster,x,y+.064,z,.052,.094,.039,12);
  drum(m.bronze,x,y+.112,z,.053,.006,.053,12);
  drum(m.wood,x,y+.114,z,.043,.004,.044,10);
  m.plaster.chain([[x+handle*.047,y+.095,z],[x+handle*.071,y+.093,z],
    [x+handle*.076,y+.067,z],[x+handle*.068,y+.044,z],[x+handle*.043,y+.044,z]],.013,5);
}

export function teapot(k:Tailong,x:number,y:number,z:number) {
  const { m,drum }=k;
  drum(m.plaster,x,y+.063,z,.131,.121,.106,14);
  drum(m.plaster,x,y+.15,z,.078,.058,.13,14);
  drum(m.bronze,x,y+.181,z,.079,.008,.082,16);
  drum(m.plaster,x,y+.191,z,.047,.018,.077,12);
  drum(m.bronze,x,y+.213,z,.019,.026,.026,9);
  m.plaster.chain([[x+.086,y+.064,z],[x+.153,y+.117,z],[x+.176,y+.178,z],[x+.211,y+.182,z]],.048,8);
  m.bronze.chain([[x-.071,y+.159,z],[x-.157,y+.174,z],[x-.196,y+.137,z],
    [x-.193,y+.07,z],[x-.132,y+.04,z],[x-.099,y+.045,z]],.02,6);
}

export function taskLamp(k:Tailong,x:number,y:number,z:number) {
  const { m,drum } = k;
  drum(m.bronze,x,y+.018,z,.13,.033,.144,16);
  drum(m.ink,x,y+.208,z,.017,.36,.029,8);
  drum(m.white,x,y+.39,z,.185,.079,.175,14);
  drum(m.bronze,x,y+.473,z,.056,.094,.199,14);
  drum(m.ink,x,y+.53,z,.025,.023,.03,8);
}
