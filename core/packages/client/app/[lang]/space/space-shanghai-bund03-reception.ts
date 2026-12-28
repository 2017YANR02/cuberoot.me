import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { lettering, localFace } from './space-shanghai-block';
import { ceiling, origin, pair, pi, type Kit, type Mat } from './space-shanghai-bund03-kit';
import { eastWall } from './space-shanghai-bund03-shell';

// Four opposed passenger lift doors are shown between grids 12 and 13.
// They are closed. A continuous stone floor leads through the open fire
// doors to the reception counter and then east into the exhibition space.
function lifts(k: Kit, font: Font) {
  const { g,m,box,panel,sheet,disc,rod } = k;
  for (const s of pair) {
    box(m.green,s*1.42,.003,8.288,.065,.012,5.81);
    box(m.brass,s*1.36,.006,8.293,.012,.009,5.796);
    const side=localFace(s*1.675,8.292,s*pi/2);
    panel(m.bone,side,0,.083,.02,5.79,.166,.052);
    panel(m.marble,side,0,3.013,.057,5.798,.396,.128);
    panel(m.brass,side,0,2.807,.116,5.801,.028,.082);
    for (const u of [-1.161,1.161]) {
      panel(m.iron,side,u,1.274,.046,1.707,2.55,.112);
      for (const t of pair) {
        panel(m.brass,side,u+t*.783,1.253,.134,.126,2.507,.088);
        panel(m.steel,side,u+t*.749,1.236,.183,.023,2.484,.044);
        panel(m.steel,side,u+t*.352,1.244,.107,.695,2.464,.024);
        panel(m.brass,side,u+t*.354,1.257,.128,.031,2.415,.021);
        for (const y of [.189,2.279]) {
          panel(m.bone,side,u+t*.353,y,.124,.669,.018,.012);
        }
      }
      panel(m.brass,side,u,2.553,.13,1.697,.102,.109);
      panel(m.black,side,u,2.692,.048,.699,.163,.121);
      sheet(m.shade,side,u,2.693,.111,.038,.11);
      for (const t of pair) {
        const v = u+t*.19;
        for (const hand of pair) rod(m.shade,side(v,2.693+.036*t,.116),
          side(v+hand*.043,2.693-.026*t,.116),.009,4);
      }
      panel(m.iron,side,u,.006,.145,1.439,.014,.348);
      for (const v of [.096,.146,.201,.246]) sheet(m.steel,side,u,.012,v,1.408,.007);
    }
    panel(m.iron,side,0,1.185,.071,.167,.489,.146);
    for (const h of [1.09,1.26]) {
      rod(m.brass,side(0,h,.14),side(0,h,.163),.044,12);
      panel(m.shade,side,0,h,.164,.041,.021,.011);
    }
    // Brass panic rails and hinges on the open leaves.
    box(m.white,s*.954,1.257,4.893,.061,2.507,.896);
    box(m.brass,s*.91,1.055,4.896,.046,.058,.701);
    for (const z of [4.572,5.221]) box(m.iron,s*.893,1.057,z,.034,.094,.051);
    for (const h of [.14,1.4,2.35]) disc(m.brass,[s*.98,h,5.259],.04,.161,.04,8);
    box(m.brass,s*1.01,1.283,5.267,.071,2.57,.042);
  }
  box(m.white,0,3.66,8.307,3.379,.113,5.926);
  for (const z of [6.323,8.313,10.287]) {
    disc(m.brass,[0,3.584,z],.213,.049,.205,16);
    disc(m.lamp,[0,3.55,z],.172,.031,.174,16);
  }
  const end = localFace(0,11.245,pi);
  panel(m.green,end,0,1.696,.036,1.808,3.393,.104);
  panel(m.iron,end,0,1.805,.093,.994,1.281,.062);
  lettering(g,end,font,'3',[0,1.805,.134],.526,.655,m.brass,.036);
  box(m.brass,0,2.572,5.27,2.064,.076,.043);
}

function order({ box, m, disc, turn, panel, quad }: Kit) {
  for (const [i,x] of [-4.182,-1.568,1.485,4.132].entries()) {
    const width = (i===0 || i===3) ? .254 : .492;
    box(m.chalk,x,1.87,.824,width,3.74,.195);
    box(m.bone,x,.09,.938,width+.061,.18,.106);
    for(const [j,[y,h,d,w]] of [
      [3.39,.068,.236,.061],[3.467,.082,.276,.072],[3.573,.141,.303,.141],
      [3.685,.054,.316,.221],[3.753,.074,.355,.265],
    ].entries()) box(j%2?m.chalk:m.white,x,y,.817+d*.295,width+w,h,d);
    for (let t=-2;t<=2;t++)
      box(m.white,x+t*width*.184,3.623,1.093,.039,.073,.045);
  }
  for (const s of pair) {
    const z=2.605+s*1.447;
    const point: [number,number,number] = [3.986,0,z];
    turn(m.white,point,[[.161,0],[.161,.154],[.135,.187],[.116,.268],[.107,3.024],
      [.124,3.092],[.132,3.126],[.132,3.153],[.149,3.191],[.197,3.215]],16);
    box(m.white,3.975,3.279,z,.384,.132,.511);
    box(m.chalk,3.946,3.381,z,.437,.084,.573);
    box(m.white,3.943,3.46,z,.509,.076,.651);
    disc(m.bone,[3.986,.195,z],.147,.021,.147,14);
    // Each door swings back along the reveal, leaving a 1.77 m passage.
    box(m.white,3.708,1.313,2.605+s*.924,.907,2.617,.057);
    box(m.brass,4.151,1.337,2.605+s*.985,.096,2.679,.048);
    box(m.steel,3.317,1.134,2.605+s*.889,.041,.223,.026);
    box(m.brass,3.359,1.187,2.605+s*.84,.132,.029,.071);
    for (const h of [.163,1.353,2.45]) {
      disc(m.brass,[4.119,h,2.605+s*.943],.034,.136,.033,9);
    }
  }
  const f = localFace(eastWall-.103,2.605,pi/2);
  panel(m.bone,f,0,2.694,.012,2.14,.069,.059);
  // Segmental plaster arch and return-air register above the east portal.
  const arc = (i: number,d: number) => {
    const a = (i/24-.5)*1.382;
    return f((2.392+d)*Math.sin(a),1.68+(2.392+d)*Math.cos(a),.128+d);
  };
  for(let i=0;i<24;i++) quad(m.white,arc(i,0),arc(i+1,0),arc(i+1,.094),arc(i,.094));
  panel(m.bone,f,0,3.619,.023,1.076,.185,.068);
  for(let j=0;j<6;j++) panel(m.iron,f,0,3.555+j*.026,.063,1.046,.009,.017);
  for(const [h,w,d] of [[4.21,.141,.133],[4.326,.243,.201]]) {
    for(const s of pair) {
      box(m.chalk,4.168*s,h,3.042,w,d,4.536);
      box(m.chalk,0,h,3.042+s*2.162,8.22,d,w);
    }
  }
  for(const x of [-1.749,1.749]) box(m.chalk,x,4.249,3.035,.254,.265,4.38);
  box(m.white,0,4.266,3.741,8.301,.254,.18);
  for (const x of [-3.064,-1.146,1.146,3.064]) {
    for (const z of [1.685,3.082,4.493]) {
      disc(m.brass,[x,ceiling-.036,z],.082,.046,.073,10);
      disc(m.lamp,[x,ceiling-.066,z],.051,.021,.051,10);
    }
  }
}

function flowers(k: Kit, x: number, z: number, bottom: number) {
  const { m, turn, rod, g, quad, ball } = k;
  turn(m.green,[x,bottom,z],[[.007,.001],[.107,.001],[.135,.032],[.096,.24],[.093,.303],
    [.108,.335],[.099,.344],[.088,.315],[.083,.238]],14);
  for (let j=0;j<9;j++) {
    const a = 2.39996*j, co=Math.cos(a), si=Math.sin(a);
    const r = .12+.11*(1+Math.cos(1.741*j));
    const y = bottom+.548+.472*(1+Math.sin(j*1.836))/2;
    const px=x+co*r, pz=z+si*r;
    rod(m.moss,[x+.04*co,bottom+.204,z+.04*si],[px,y,pz],.005,5,.003);
    const span=(t:number,sign:number) => {
      const d=.051 + t*(.156+(.041*j % .075));
      const cross=si*sign*Math.sin(t*pi)*.051;
      const u=x + co*d - cross, v=z + si*d + co*sign*Math.sin(t*pi)*.051;
      return [u,bottom+.328+.17*Math.sin(t*1.73)+t*.057*(j%3),v] as [number,number,number];
    };
    for(let j=0;j<5;++j) {
      const lo=.01+j*.195, hi=lo+.195;
      quad(m.moss,span(lo,-1),span(hi,-1),span(hi,1),span(lo,1));
    }
    ball(m.flax,[px,y,pz],[.036,.021,.036],7);
    for(let p=0;p<5;++p) {
      const t=a+2*pi*p/5;
      const geo = new THREE.SphereGeometry(1,6,4).scale(.034,.047,.013)
        .rotateX(.684).rotateY(t);
      g.add(geo,j%3?m.white:m.flax,[px+.051*Math.sin(t),y+.018,pz+.051*Math.cos(t)]);
    }
  }
}

function vitrine({ m, box, quad, sheet }: Kit, x: number, z: number) {
  const width=.953, depth=.614, y=.781;
  box(m.black,x,.359,z,width-.073,.714,depth-.059);
  box(m.white,x,.744,z,width,.075,depth);
  for (const s of pair) {
    box(m.steel,x,y+.014,z+s*.299,width,.029,.017);
    box(m.iron,x+s*.464,y+.019,z,.022,.036,depth-.032);
    const f=localFace(x,z,s>0?0:pi);
    sheet(m.glass,f,0,y+.17,.3,width-.024,.341);
    const side=localFace(x,z,-s*pi/2);
    sheet(m.glass,side,0,y+.17,.466,depth-.016,.337);
    for (const h of pair) {
      box(m.steel,x+s*.466,y+.172,z+h*.3,.012,.345,.012);
    }
    const paper=s>0?m.celadon:m.flax;
    box(paper,x+s*.225,y+.024,z,.327,.051,.416);
    box(m.white,x+s*.225,y+.055,z,.307,.019,.396);
    box(m.ocean,x+s*.225,y+.066,z-.047,.22,.006,.243);
    box(m.brass,x+s*.225,y+.069,z+.123,.184,.004,.011);
  }
  quad(m.glass,[x-.473,y+.342,z-.302],[x-.473,y+.342,z+.302],
    [x+.473,y+.342,z+.302],[x+.473,y+.342,z-.302]);
}

function desk(k: Kit, font: Font) {
  const { g,m,box,rod,panel,rounded } = k;
  const z=1.896;
  box(m.black,-.156,.044,z,3.44,.092,.594);
  box(m.white,-.156,.465,z,3.568,.778,.719);
  panel(m.steel,origin,-.156,.844,z,3.592,.03,.726);
  box(m.white,-.156,.872,z,3.635,.034,.758);
  for(const s of pair) {
    box(m.bone,-.156+s*.584,.471,z+.36,.007,.74,.004);
    vitrine(k,-.156+s*2.533,z+.038);
  }
  for(const [i,pigment] of [m.ocean,m.white,m.vermilion,m.flax,m.celadon].entries()) {
    const x=.044+i*.303;
    box(m.white,x,.914,z+.055,.272,.048,.378);
    box(pigment,x,.941,z+.055,.283,.008,.385);
    box(i%2?m.black:m.white,x,.947,z+.141,.19,.005,.017);
  }
  // The open visitor book sits between the counter and the flowers.
  for(const s of pair) {
    const q=new THREE.BoxGeometry(.208,.031,.314).rotateZ(s*.064);
    g.add(q,m.white,[-1.284+s*.102,.913,z+.046]);
  }
  rod(m.iron,[-1.415,.948,z+.061],[-1.321,.947,z+.13],.009,7);
  flowers(k,-.724,z+.055,.89);
  rounded(m.iron,[-1.154,.602,1.195],[.501,.11,.397],.05);
  rounded(m.iron,[-1.154,.811,1.002],[.485,.415,.086],.039);
  for(const s of pair) for(const t of pair)
    rod(m.steel,[-1.154+s*.201,0,1.195+t*.141],[-1.154+s*.184,.572,1.195+t*.125],.017);
  // The branding is suspended from two rods above the counter. The SGA
  // abbreviation fits the shipped inscription font without adding glyphs.
  lettering(g,origin,font,'SGA',[1.037,2.942,2.134],1.279,.361,m.iron,.041);
  for (const s of pair) {
    rod(m.iron,[1.037+s*.582,3.132,2.133],[1.037+s*.582,4.358,2.133],.007,5);
    box(m.brass,1.037+s*.582,4.36,2.133,.046,.034,.047);
  }
  box(m.iron,1.037,3.11,2.133,1.248,.029,.031);
}

function seating({ m, box, g, ball }: Kit) {
  // The pair of burnished pebble seats and the round work on the south
  // wall follow the reception photograph on page 5.
  for(const [i,x] of [1.887,2.843].entries()) {
    ball(m.iron,[x,.243,4.797],[.498,.246,.384],16);
    ball(m.bone,[x,.397,4.769],[.415,.153,.339],14);
    const y=1.172;
    box(m.bone,x,y,5.24,.889,.678,.076);
    box(m.white,x,y,5.189,.821,.617,.027);
    box(i?m.celadon:m.flax,x,y,5.173,.689,.479,.009);
  }
  const round = (mat: Mat, r: number, z: number) => {
    const geo = new THREE.CircleGeometry(r,32).rotateY(pi);
    g.add(geo,mat,[2.413,2.365,z]);
  };
  round(m.white,.735,5.234);
  round(m.ocean,.676,5.218);
  g.add(new THREE.CircleGeometry(.312,24).rotateY(pi),m.vermilion,[2.493,2.512,5.211]);
  for (let i=0;i<5;++i) box(m.flax,2.391,2.228-.065*i,5.19,1.134-.096*i,.032,.016);
}

export function reception(k: Kit, font: Font) {
  if (![...'SGA3'].every(ch => font.data.glyphs[ch])) throw Error('Missing SGA inscription glyph');
  lifts(k,font);
  order(k);
  desk(k,font);
  seating(k);
}
