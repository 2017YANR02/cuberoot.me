import * as THREE from 'three';
import { localFace, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import { arc, arch, at, indices, landingZ, line, lobby, second, sides, type Metropole } from './space-shanghai-bund-metropole-kit';
import type { Elevations } from './space-shanghai-bund-metropole-facade';
import { furnishing, type Furniture } from './space-shanghai-bund-metropole-furnishing';
import { cylPlant } from './space-shanghai-bund-metropole-entry';

const ceil=second-.157;
const wallAt=-7.77;
const lift=localFace(0,wallAt,0);

function liftLobby(k: Metropole,e: Elevations) {
  const {m,box,plane,label,strap}=k;
  const holes:Plan[]=[];
  for (const i of [-1,0,1]) {
    const x=i*2.502;
    holes.push(arch(x,lobby+.024,1.578,lobby+3.161,.789,18));
    const f=at(lift,x,0);
    box(f,0,lobby+1.351,-.385,1.724,2.719,.111,m.nero);
    // A real inset door and metal fanlight occupy each marble arch.
    for (const s of sides) {
      box(f,s*.349,lobby+1.133,-.294,.673,2.249,.058,m.sash);
      plane(f,s*.349,lobby+1.153,-.258,.621,2.071,m.brass);
      plane(f,s*.349,lobby+1.152,-.249,.563,2.012,m.sash);
      plane(f,s*.349,lobby+1.273,-.231,.022,1.599,m.brass);
    }
    box(f,0,lobby+2.308,-.219,1.489,.104,.123,m.brass);
    k.relief(f,arch(0,lobby+2.344,1.569,lobby+3.157,.79),-.24,0,m.taupe);
    for (const j of indices(9)) {
      const t=(j+1)*Math.PI/10;
      strap(f,[0,lobby+2.359],[.681*Math.cos(t),lobby+2.361+.713*Math.sin(t)],-.221,.017,m.sash);
    }
    k.relief(f,arch(0,lobby+2.35,.464,lobby+2.612,.232),-.183,0,m.nero);
    label(f,''+(i+2),0,lobby+2.45,-.177,.092,.135,m.brass);
  }
  e.screen(lift,7.651,lobby,ceil,holes,m.ivory,.337);
  for (const s of sides) {
    const c=at(lift,1.251*s,0);
    k.lights(c,0,ceil-.219,.248);
    k.cyl(c,0,ceil-.044,.249,.088,.091,.052,m.glow,10);
    box(c,0,lobby+1.51,.041,.531,1.975,.087,m.nero);
    box(c,0,lobby+1.51,.044,.273,2.344,.091,m.nero);
    box(c,0,lobby+1.464,.095,.205,.547,.046,m.brass);
    box(c,0,lobby+1.551,.123,.145,.162,.026,m.blue);
    label(c,'1',0,lobby+1.551,.149,.041,.085,m.wick);
    for (const j of [-1,1]) k.relief(c,[[-.053,lobby+1.343+j*.052],[0,lobby+1.343+j*.101],[.053,lobby+1.343+j*.052]],.128,0,m.nero);
  }
}

function floorPattern(k: Metropole) {
  const {m,box,deck}=k;
  const z=-5.142;
  const base=lobby+.005;
  for (const s of sides) {
    for (const r of [1,.653]) {
      const x=s*r*2.491,w=r*1.871;
      deck([[.014*s,z-w],[.84*x,z],[.014*s,z+w],[x,z]],base,m.nero);
    }
    box(line,0,base-.002,z+s*2.218,5.899,.005,.068,m.nero);
    box(line,s*3.172,base-.002,z,.082,.005,3.919,m.nero);
    box(line,s*3.172,base-.001,z,.111,.006,.324,m.nero);
    for (const d of sides) {
      box(line,s*2.942,base-.0025,z+d*2.085,.07,.005,.311,m.nero);
      box(line,s*3.064,base-.002,z+d*1.954,.247,.004,.069,m.nero);
    }
  }
}

// Black flared capitals wrap the square marble piers. Each face has a
// rising brass reveal, following the S-curve of the upper brackets.
function capital(k: Metropole,x: number,z: number) {
  const {m,box,bar}=k;
  k.contact(line,x,lobby,z,.691,.701);
  box(line,x,(lobby+ceil)/2,z,.599,ceil-lobby,.601,m.ivory);
  box(line,x,lobby+.148,z,.684,.256,.687,m.ivory);
  box(line,x,lobby+.277,z,.657,.05,.659,m.brass);
  box(line,x,ceil-.08,z,1.054,.161,1.054,m.nero);
  for (const j of indices(4)) {
    const f=localFace(x,z,j*Math.PI/2);
    const contour: Plan=[[lobby+.285,.305],[lobby+.543,.374],[ceil-1.11,.386],
      [ceil-.773,.401],[ceil-.479,.493],[ceil-.303,.588],[ceil-.143,.714]];
    const edge=(s:number)=>contour.map(([y,d])=>f(s*(.102+.302*(d-.315)),y,d));
    ribbon(k.g,edge(1),edge(-1),m.nero);
    for (const s of sides) {
      const profile=edge(s);
      const back=contour.map(([y,d])=>f(s*(.102+.302*(d-.315)),y,.293));
      if (s===1) ribbon(k.g,back,profile,m.nero);
      else ribbon(k.g,profile,back,m.nero);
    }
    for (let n=1;n<contour.length;n++) {
      const [y0,v0]=contour[n-1],[y1,v1]=contour[n];
      bar(f,[0,y0,v0+.003],[0,y1,v1+.003],.016,m.brass);
    }
  }
}

function reception(k: Metropole,furn: Furniture) {
  const {m,box,plane,strap,bar}=k;
  const desk=localFace(-8.431,-4.362,-Math.PI/2);
  k.contact(desk,0,lobby,0,4.666,.87);
  box(desk,0,lobby+.523,0,4.66,1.038,.875,m.nero);
  box(desk,0,lobby+1.064,0,4.751,.071,.959,m.nero);
  box(desk,0,lobby+.127,.441,4.668,.046,.061,m.brass);
  for (const i of [-1,0,1]) {
    const x=i*1.541;
    for (const n of indices(3)) {
      const high=lobby+.937-n*.132, w=.771-n*.122;
      const low=lobby+.169+n*.021;
      for (const s of sides) {
        strap(desk,[x+s*w,low],[x,high],.453+.001*n,n?.02:.042,m.brass);
      }
    }
    for (const s of sides) {
      strap(desk,[x+s*.272,lobby+.938],[x+s*.756,lobby+.465],.45,.022,m.brass);
      strap(desk,[x+s*.292,lobby+.947],[x+s*.761,lobby+.947],.451,.027,m.brass);
      strap(desk,[x+s*.716,lobby+.94],[x+s*.716,lobby+.69],.45,.027,m.brass);
    }
    for (const j of indices(3)) plane(desk,x,lobby+.213+.068*j,.464,.584-j*.13,.024,m.brass);
    const pc=at(desk,x,.077,.074*i);
    box(pc,0,lobby+1.122,0,.286,.044,.195,m.nero);
    box(pc,0,lobby+1.19,0,.036,.131,.044,m.brass);
    box(pc,0,lobby+1.361,0,.417,.238,.039,m.nero);
    box(pc,0,lobby+1.36,.024,.052,.049,.022,m.brass);
  }
  const backing=localFace(-10.582,-4.362,-Math.PI/2);
  for (const j of [-1,0,1]) {
    furn.print(backing,j*1.55,lobby+1.942,.029,.937,1.843,j);
    k.lights(backing,j*1.55,lobby+3.231,.554);
    for (const s of sides) box(backing,j*1.55+s*.624,lobby+1.881,.049,.08,2.283,.079,m.ivory);
  }
  for (const j of indices(5)) {
    box(backing,0,lobby+3.007+.064*j,.051+j*.013,4.661+.147*j,.048,.046,m.ivory);
  }
  furn.flowers(desk,-1.966,lobby+1.103,-.083,.93);
  for (const s of sides) {
    const x=s*2.213;
    bar(desk,[x,lobby+1.102,0],[x,lobby+1.521,0],.027,m.brass);
    box(desk,x,lobby+1.546,0,.275,.174,.171,m.glow);
    k.lights(desk,x,lobby+1.535,0);
  }
}

function settee(k: Metropole, furn: Furniture) {
  const {m,box,oval,cyl}=k;
  const f=localFace(-5.737,.18,Math.PI-.319);
  k.contact(f,0,lobby,0,3.422,.833);
  box(f,0,lobby+.008,.63,3.733,.012,2.394,m.taupe);
  for (const s of sides) {
    box(f,s*1.779,lobby+.016,.63,.028,.006,2.261,m.wood);
    box(f,0,lobby+.015,.63+s*1.11,3.542,.006,.029,m.wood);
    for (let j=0;j<28;j++) {
      const x=(j-13.5)*.117;
      box(f,x,lobby+.017,.63+s*1.036,.054,.006,.089,m.cream);
    }
  }
  box(f,0,lobby+.209,-.029,3.473,.361,.859,m.wood);
  const back=indices(21).map((i):Point=>{
    const t=(i-10)*Math.PI/20;
    return [1.786*Math.sin(t),-.561*Math.cos(t)];
  });
  const edge=(y:number, r:number)=>back.map(([x,z])=>f(x*r,y,z*r));
  ribbon(k.g,edge(lobby+.033,1),edge(lobby+.891,1),m.wood);
  ribbon(k.g,edge(lobby+.891,1),edge(lobby+.891,.845),m.taupe);
  ribbon(k.g,edge(lobby+.891,.845),edge(lobby+.289,.845),m.linen);
  for (const i of [-1,0,1]) {
    furn.cushion(f,i*1.106,lobby+.433,.097,1.091,.147,.815,m.taupe);
    furn.cushion(f,i*1.074,lobby+.687,-.309+.091*Math.abs(i),1.082,.476,.179,m.linen,-.14);
  }
  for (const s of sides) {
    furn.cushion(f,s*1.178,lobby+.656,-.014,.391,.396,.206,m.plum,-.257,s*.084);
    const t=at(f,s*.716,1.202);
    k.contact(t,0,lobby,0,.492,.488);
    cyl(t,0,lobby+.104,0,.327,.283,.172,m.wood);
    cyl(t,0,lobby+.311,0,.132,.133,.237,m.brass);
    cyl(t,0,lobby+.451,0,.414,.414,.044,m.ivory);
    if (s===1) furn.flowers(t,0,lobby+.48,0,.713);
    else {
      oval(t,0,lobby+.514,0,.226,.059,.15,m.taupe);
      furn.glass(t,.237,lobby+.476,.02,m.blue);
    }
  }
}

function barStool(k:Metropole, f:Face) {
  const {m,cyl,box,bar}=k;
  k.contact(f,0,lobby,0,.449,.398);
  // The polished foot and the padded back follow the same rounded U.
  const bend:Plan=indices(11).map((j):Point=>[.242*Math.cos(j*Math.PI/10),.059+.188*Math.sin(j*Math.PI/10)]);
  const points:Plan=[[.242,-.171],...bend,[-.242,-.171]];
  const edge=(h:number,d:number)=>points.map(([x,z])=>f(x*d,lobby+h,z*d));
  for (const sign of sides) {
    bar(f,[sign*.242,lobby+.013,-.171],[sign*.242,lobby+.994,-.171],.021,m.brass);
    bar(f,[sign*.236,lobby+.014,.09],[sign*.236,lobby+.749,.09],.018,m.brass);
  }
  for (let i=1;i<points.length;i++) {
    const [x,z]=points[i-1],[u,v]=points[i];
    bar(f,[x,lobby+.014,z],[u,lobby+.014,v],.023,m.brass);
  }
  box(f,0,lobby+.312,-.17,.501,.028,.026,m.brass);
  cyl(f,0,lobby+.752,0,.251,.228,.092,m.plum,12);
  ribbon(k.g,edge(.771,1),edge(.996,1),m.plum);
  ribbon(k.g,edge(.995,.89),edge(.783,.89),m.plum);
  ribbon(k.g,edge(.997,1),edge(.997,.89),m.brass);
  ribbon(k.g,edge(.979,1.018),edge(.999,1.018),m.brass);
}

function barLounge(k: Metropole,furn: Furniture) {
  const {m,box,cyl,plane,bar}=k;
  const f=localFace(10.565,-2.21,Math.PI/2);
  k.contact(f,0,lobby,1.852,5.578,.756);
  box(f,0,lobby+1.737,.035,5.643,3.423,.166,m.wood);
  for (const j of [-1,0,1]) {
    const x=1.736*j;
    k.lights(f,x,lobby+2.441,.554);
    box(f,x,lobby+2.211,.146,1.644,1.937,.062,m.nero);
    plane(f,x,lobby+2.215,.185,1.562,1.834,m.blue);
    for (const s of sides) {
      bar(f,[x-.721,lobby+2.222-s*.866,.218],[x+.721,lobby+2.222+s*.866,.218],.033,m.brass);
    }
    for (const i of indices(3)) {
      const y=lobby+1.29+.642*i;
      box(f,x,y,.312,1.666,.058,.367,m.brass);
      box(f,x,y+.031,.381,1.585,.024,.111,m.glow);
      for (const n of indices(5)) {
        const u=x+(n-2)*.277,h=.184+.043*((n+i)%3);
        const mat=[m.leaf,m.plum,m.cream,m.sash,m.blue][(n+i+j+2)%5];
        cyl(f,u,y+h/2+.049,.324,.046,.067,h,mat,6);
        cyl(f,u,y+h+.09,.324,.022,.025,.084,m.brass,6);
        plane(f,u,y+.132,.392,.076,.084,m.linen);
      }
    }
  }
  box(f,0,lobby+.546,1.852,5.578,1.092,.756,m.nero);
  box(f,0,lobby+1.109,1.858,5.756,.089,.925,m.ivory);
  for (const s of sides) {
    box(f,0,lobby+.554+s*.143,2.243,5.583,.026,.052,m.brass);
    box(f,s*1.721,lobby+.511,2.26,.032,.417,.021,m.brass);
    box(f,s*2.672,lobby+2.188,.16,.211,1.75,.157,m.nero);
    cyl(f,s*2.67,lobby+2.213,.297,.076,.076,.581,m.glow,12);
    for (const d of sides) {
      cyl(f,s*2.67,lobby+2.214+d*.295,.298,.096,.096,.072,m.brass,10);
      box(f,s*1.025,lobby+.554+d*.227,2.264,1.374,.03,.022,m.brass);
      box(f,s*(1.029+d*.684),lobby+.554,2.265,.032,.447,.023,m.brass);
      box(f,s*2.827,lobby+.553+d*.139,1.854,.068,.036,.753,m.brass);
    }
  }
  for (const i of indices(12)) {
    const a=i*Math.PI/12, b=(i+1)*Math.PI/12;
    for (const r of [.194,.293])
      k.strap(f,[r*Math.cos(a),lobby+.36+r*Math.sin(a)],[r*Math.cos(b),lobby+.36+r*Math.sin(b)],2.285,.022,m.brass);
    k.strap(f,[0,lobby+.356],[.169*Math.cos(a),lobby+.356+.169*Math.sin(a)],2.279,.015,m.brass);
  }
  // Coffee machine, counter cards and the framed drinks list.
  box(f,-1.979,lobby+1.341,1.737,.691,.369,.414,m.sash);
  box(f,-1.979,lobby+1.386,1.96,.64,.206,.041,m.nero);
  box(f,-1.979,lobby+1.522,1.742,.683,.036,.46,m.brass);
  box(f,-1.979,lobby+1.201,1.979,.722,.047,.173,m.ivory);
  box(f,-.73,lobby+1.324,1.949,.575,.346,.049,m.brass);
  plane(f,-.73,lobby+1.328,1.979,.521,.293,m.nero);
  k.label(f,'METROPOLO',-.73,lobby+1.397,1.987,.416,.045,m.cream);
  for (let j=0;j<3;j++) {
    plane(f,-.758,lobby+1.339-j*.053,1.989,.209,.012,m.taupe);
    plane(f,-.56,lobby+1.339-j*.053,1.988,.043,.016,m.cream);
  }
  for (const j of indices(7)) {
    const u=.752*(j-3);
    for (const s of sides) {
      box(f,u+s*.212,lobby+.545,2.278,.021,.345,.022,m.brass);
    }
    barStool(k,at(f,u,2.821));
    if (j>=3&&j<6) furn.glass(f,u,lobby+1.155,2.025,j===4?m.blue:m.plum);
  }
  box(f,0,lobby+.19,2.352,5.527,.04,.044,m.brass);
  furn.sideTable(localFace(5.722,.081,0),lobby,.392);
  for (const s of sides) furn.chair(localFace(5.665+s*.979,.112,s*1.818),lobby,m.plum);
  furn.glass(line,5.683,lobby+.55,.154,m.blue);
  furn.flowers(f,2.345,lobby+1.158,1.83,1.094);
}

export function hall(k: Metropole,e: Elevations) {
  const {m,box}=k, furn=furnishing(k);
  liftLobby(k,e);
  // No room geometry crosses the service facades. The two ends meet the
  // inner west and south returns under the columns of the stepped tower.
  for (const s of sides) {
    const mid=(ceil+lobby)/2, h=ceil-lobby;
    k.contact(line,s*5.191,lobby,wallAt,10.412,.127);
    k.contact(line,s*10.504,lobby,-1.521,.193,12.472);
    box(line,s*7.236,mid,wallAt-.122,6.846,h,.248,m.cream);
    box(line,s*7.228,lobby+.153,wallAt+.017,6.829,.193,.043,m.nero);
    box(line,s*10.718,mid,-1.533,.258,h,12.711,m.cream);
    box(line,s*10.564,lobby+.148,-1.536,.075,.182,12.47,m.wood);
    box(line,s*2.972,mid,-.566,1.56,h,2.199,m.cream);
    for (const x of [3.74,5.75,7.43,8.57]) {
      const [,z]=arc(x);
      // A narrow interior lining covers the mitre at each bent reveal.
      box(line,s*(x+.074),mid,z-.197,.247,h,.319,m.cream);
    }
    for (const z of [-7.136,-2.137]) capital(k,s*3.449,z);
    const niche=at(lift,s*6.973,0);
    box(niche,0,lobby+1.825,.015,3.962,3.051,.032,m.taupe);
    furn.print(niche,0,lobby+1.919,.047,1.277,1.418,s);
    for (const d of sides) {
      box(niche,d*1.966,lobby+1.655,.065,.078,2.727,.091,m.ivory);
      for (const i of indices(3)) {
        box(niche,d*(1.914-i*.093),lobby+3.018+i*.113,.068,.188,.172,.097,m.ivory);
      }
      box(niche,d*.661,lobby+.469,.29,.093,.857,.452,m.nero);
      box(niche,d*.661,lobby+.161,.29,.151,.242,.487,m.brass);
    }
    box(niche,0,lobby+3.348,.067,3.371,.071,.089,m.ivory);
    box(niche,0,lobby+.913,.307,1.811,.058,.537,m.nero);
    furn.flowers(niche,0,lobby+.944,.312,.758);
    k.lights(niche,0,lobby+2.89,.563);
    k.contact(niche,0,lobby,.291,1.426,.486);
    for (const n of indices(3)) {
      const x=s*(3.996+1.589*n);
      const z=arc(x)[1]-.403;
      furn.curtain(localFace(x,z,Math.PI+s*.426),0,0,lobby+.041,ceil-.16,n===1?.41:.51);
    }
    cylPlant(k,line,s*4.37,lobby,-6.821,.326);
  }
  const front=landingZ-.021, back=wallAt+.074;
  const lobbyTiles=new THREE.PlaneGeometry(20.862,front-back,68,23).rotateX(-Math.PI/2);
  k.g.add(lobbyTiles,m.ivory,[0,lobby+.002,(front+back)/2]);
  floorPattern(k);
  for (const j of [-1,0,1]) {
    const x=j*6.844;
    furn.cove(localFace(x,-4.896,0),6.517,5.36,ceil);
    furn.chandelier(line,x,ceil,-4.79,j===0?1.247:1.029);
  }
  reception(k,furn);
  settee(k,furn);
  barLounge(k,furn);
}
