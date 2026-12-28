import { front, length, localFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import { armchair, compass, lamp, library, lift, sofa, tulips } from './space-shanghai-bund-ocean-hotel-furniture';
import { hands, lobby as floor, pi, turn, wing, xy, yPlan, type Hotel } from './space-shanghai-bund-ocean-hotel-kit';

function liftHall(k: Hotel) {
  const {m,solid,light}=k;
  const top=floor+3.194;
  for (const side of hands) {
    const f=localFace(2.265*side,-.68,side*pi/2);
    solid(f,m.marble,0,floor+3.673,-1.128,8.225,7.395,2.217);
    solid(f,m.black,0,floor+1.559,.012,8.186,3.128,.051);
    for (const n of [-1,0,1]) {
      lift(k,turn(f,n*2.62,.036),floor,'1');
      solid(f,m.opal,2.62*n,top-.24,.371,1.716,.047,.091);
    }
    const x=side*3.365;
    solid(xy,m.black,x,floor+3.64,3.481,2.312,7.32,.154);
    solid(xy,m.brass,x,floor+1.414,3.574,.642,.781,.051);
    for (let j=0;j<6;j++) {
      const d=[.418,.341,.485,.292,.384,.44][j];
      solid(xy,m.black,x+(d-.48)*.5,floor+1.671-.102*j,3.608,d,.025,.019);
    }
    solid(f,m.walnut,0,top-.132,.246,8.243,.252,.532);
  }
  solid(xy,m.marble,0,floor+3.644,-4.872,9.089,7.357,.23);
  solid(xy,m.oak,0,floor+1.683,-4.731,3.614,3.347,.113);
  solid(xy,m.black,0,floor+1.638,-4.606,2.96,2.068,.195);
  // A three-sail relief faces the glass entrance down the lift gallery.
  for (let j=0;j<3;j++) {
    const x=.63*(j-1),a=floor+1.033;
    k.parts(m.brass).triangle([x-.389,a,-4.473],[x+.279,a+.044,-4.473],
      [x+.292,a+1.398-.38*Math.abs(j-1),-4.473]);
  }
  solid(xy,m.trim,0,floor+.882,-4.462,2.333,.053,.071);
  solid(xy,m.cream,0,top+.145,-.583,4.637,.346,8.407);
  solid(xy,m.black,0,top-.18,3.451,4.482,.395,.264);
  solid(xy,m.black,0,floor+5.211,3.396,4.542,4.163,.438);
  k.sign(xy,'LIFTS',[0,top+.143,3.628],1.119,.202,m.walnut,.04);
  for (const s of hands) {
    const h=top+.143;
    k.parts(m.walnut).triangle([s*.997,h-.074*s,3.658],[s*1.174,h-.074*s,3.658],[s*1.086,h+.078*s,3.658]);
  }
  for (let i=0;i<4;i++) {
    solid(xy,m.walnut,0,top-.069,2.791-2.151*i,3.593,.111,.156);
    for (const s of hands) {
      k.disc(xy,m.opal,s*.947,top-.051,2.091-2.071*i,.069,.066,.069,9);
      light([s*.947,top-.191,2.091-2.071*i],1.04);
    }
  }
  k.grid(xy,m.black,floor+.006,0,-.676,4.432,8.128,.713);
  compass(k,localFace(0,6.506,0),floor,1.545);
  for (const x of [-4.83,4.83]) {
    solid(xy,m.black,x,floor+3.649,5.616,.727,7.345,.746);
    solid(xy,m.brass,x,floor+.218,5.616,.773,.425,.773);
    solid(xy,m.opal,x,floor+4.88,6.009,.261,1.441,.088);
    solid(xy,m.walnut,x,floor+4.826,6.067,.047,1.507,.059);
    light([x,floor+4.88,6.192],2.193);
  }
  // The glazed vestibule opens left to the piano, right to reception.
  solid(xy,m.cream,0,floor+6.807,6.835,11.42,1.048,6.641);
  for (let i=0;i<6;i++)
    k.disc(xy,i%2===0 ? m.brass : m.opal,0,floor+4.111+i*.304,6.492,.371+i*.176,.322,.563+i*.176,24,true);
  k.disc(xy,m.opal,0,floor+3.954,6.492,.387,.066,.387,24);
  k.disc(xy,m.brass,0,floor+6.09,6.492,.035,.619,.035,8);
  light([0,floor+3.762,6.492],4.9);
}

// Geometric fretwork in front of an illuminated amber backing.
function counter(k: Hotel, f: Face, x: number) {
  const {m,solid,light,plane,parts}=k;
  const t=turn(f,x,1.661);
  solid(t,m.walnut,0,floor+.47,0,2.95,.964,.772);
  solid(t,m.black,0,floor+1.023,0,3.044,.146,.913);
  solid(t,m.opal,0,floor+.516,.387,2.77,.739,.021);
  for (let i=-3;i<=3;i++) {
    const u=i*.387;
    solid(t,m.walnut,u,floor+.529,.424,.038,.792,.064);
    for (const a of hands) for (let j=0;j<3;j++) {
      const h=floor+.206+.202*j;
      const p=t(u,h,.458),q=t(u+.13*a,h+.06,.458),r=t(u+.172*a,h+.181,.458);
      const v=t(u+.041*a,h+.145,.458);
      if (a===1) parts(m.walnut).quad(p,q,r,v);
      else parts(m.walnut).quad(p,v,r,q);
    }
  }
  solid(t,m.black,-.482,floor+1.118,-.089,.36,.036,.259);
  solid(t,m.black,-.482,floor+1.245,-.084,.068,.259,.087);
  solid(t,m.dark,-.482,floor+1.42,-.047,.622,.366,.081,.023,-.061);
  plane(t,m.blue,-.757,-.207,floor+1.29,floor+1.54,.01);
  solid(t,m.brass,.392,floor+1.117,.211,.576,.041,.136);
  solid(t,m.brass,.392,floor+1.204,.189,.541,.157,.038,0,-.156);
  light(t(0,floor+.54,.691),.632);
  light(t(0,floor+3.901,-.547),2.137);
}

function reception(k: Hotel) {
  const {m,grid,solid,light}=k;
  const f=wing(1),desk=turn(f,14.956,-8.123,pi/2);
  grid(f,m.claret,floor+.014,8.169,-7.744,7.934,12.094,.514);
  solid(desk,m.oak,0,floor+3.601,-.227,15.907,7.216,.381);
  for (const i of [-1,0,1]) {
    const x=4.371*i;
    solid(desk,m.marble,x,floor+2.941,.019,3.781,5.854,.147);
    for (const side of hands) {
      solid(desk,m.oak,x+side*1.757,floor+2.764,.561,.126,5.521,.963);
      solid(desk,m.opal,x+side*1.681,floor+2.894,.787,.046,5.146,.12);
    }
    solid(desk,m.oak,x,floor+5.462,.576,3.514,.111,.977);
    solid(desk,m.opal,x,floor+5.387,.827,3.391,.047,.172);
    for (let j=0;j<5;j++) {
      const b=floor+1.264+j*.77;
      solid(desk,m.brass,x,b+.322,.117,2.699,.039,.033,0,0,.179*(j%2===0?-1:1));
    }
    counter(k,desk,x);
  }
  for (const i of [-1.5,-.5,.5,1.5]) {
    const x=i*4.371;
    solid(desk,m.marble,x,floor+3.302,.429,.794,6.718,1.077);
    solid(desk,m.marble,x,floor+.944,1.281,.496,1.869,.475);
    solid(desk,m.brass,x,floor+1.916,1.281,.526,.056,.501);
    k.oval(desk,m.black,x,floor+2.297,1.281,.061,.365,.078,1);
    k.oval(desk,m.brass,x+.024,floor+2.628,1.281,.067,.091,.066,1);
  }
  const opposite=turn(f,3.035,-10.315,-pi/2);
  solid(opposite,m.cream,0,floor+3.647,-.174,9.69,7.332,.418);
  library(k,opposite,floor,3.263,4.229,7);
  for (const s of hands) {
    armchair(k,turn(opposite,1.067*s,1.29,s*.477),floor,m.cream);
    solid(f,m.cream,7.467+s*5.073,floor+5.821,-7.957,3.816,.593,15.506);
    solid(f,m.opal,7.467+s*3.078,floor+6.017,-7.957,.209,.138,15.637);
  }
  k.disc(opposite,m.brass,0,floor+.339,1.813,.181,.681,.063,12);
  k.disc(opposite,m.marble,0,floor+.717,1.813,.441,.078,.441,20);
  tulips(k,opposite,0,floor+.756,1.813,.84);
  solid(f,m.cream,7.467,floor+6.313,-8.004,15.866,.342,15.662);
  solid(f,m.oak,7.467,floor+6.106,-8.004,5.967,.183,15.073);
  solid(f,m.linen,7.467,floor+6.003,-8.004,2.516,.059,14.592);
  for (let i=0;i<10;i++) {
    const z=-1.544-1.433*i;
    k.disc(f,m.opal,7.467,floor+5.943,z,.102,.061,.102,10);
    light(f(7.467,floor+5.694,z),1.374);
    for (const s of hands) solid(f,m.brass,7.467+s*.568,floor+5.973,z,.051,.035,1.499,0,.0,s*.48);
  }
  solid(f,m.black,7.831,floor+3.63,-15.986,15.97,7.338,.27);
}

// Black grand piano, with an asymmetric bent rim, fallboard, keys,
// pedal lyre and a bench. Its curved side faces the lounge entrance.
function piano(k: Hotel, f: Face) {
  const {m,solid,g,parts}=k;
  const corners: Plan = [
    [-.775,.666],[.775,.666],[.775,.335],[.762,.104],[.644,-.102],[.395,-.27],
    [.242,-.451],[.142,-.868],[.078,-1.152],[-.104,-1.342],[-.386,-1.413],
    [-.611,-1.307],[-.732,-1.144],[-.775,-.911],
  ];
  for (const [x,z] of [[-.68,.55],[.68,.55],[-.34,-1.209]]) {
    solid(f,m.black,x,floor+.394,z,.089,.669,.089);
    k.disc(f,m.brass,x,floor+.055,z,.069,.093,.062,8);
  }
  const plan=corners.map(([x,z])=>planPoint(f,x,z));
  g.extrude({points:plan},floor+.682,.247,m.dark);
  g.extrude({points:plan},floor+.93,.019,m.brass);
  g.extrude({points:plan},floor+.951,.056,m.dark);
  solid(f,m.black,0,floor+.712,.747,1.536,.099,.237);
  solid(f,m.white,0,floor+.777,.741,1.418,.035,.216);
  for (let i=0;i<51;i++) {
    const x=-.695+.02725*i;
    if (![2,6].includes(i%7)) solid(f,m.dark,x,floor+.811,.704,.017,.036,.135);
    else k.plane(f,m.black,x-.002,x+.002,floor+.762,floor+.789,.851);
  }
  for (const s of hands) parts(m.brass).strut(f(.076*s,floor+.028,.413),f(.076*s,floor+.704,.415),.037);
  solid(f,m.black,0,floor+.096,.42,.244,.082,.155);
  for (const i of [-1,0,1]) solid(f,m.brass,i*.07,floor+.043,.494,.043,.03,.173);
  solid(f,m.black,0,floor+.474,1.432,.725,.128,.378,.046);
  for (const s of hands) for (const j of hands)
    solid(f,m.walnut,s*.291,floor+.219,1.438+j*.126,.053,.435,.053);
  k.contact(f(0,floor,-.079),.822,1.03);
}

// The red wall panels and white ceramic display are set behind
// the west seating group. Keep the round inlaid curves in the panel plane.
function salonWall(k: Hotel, f: Face) {
  const {m,solid,disc}=k;
  solid(f,m.oak,0,floor+2.897,-.172,11.992,5.823,.376);
  solid(f,m.walnut,0,floor+.945,.106,10.528,.533,.462);
  solid(f,m.marble,0,floor+1.237,.171,10.622,.063,.513);
  for (const s of hands) {
    const t=turn(f,2.622*s,0);
    solid(t,m.cinnabar,0,floor+3.086,.06,5.017,3.229,.112);
    for (const h of [1.474,4.699]) solid(t,m.opal,0,floor+h,.159,4.974,.044,.072);
    for (const d of hands) solid(t,m.brass,d*2.49,floor+3.081,.15,.033,3.241,.062);
    for (const j of [-1,0,1]) {
      disc(t,m.white,j*1.43,floor+1.436,.284,.117,.336,.202,10);
      disc(t,m.white,j*1.43,floor+1.657,.284,.202,.108,.118,10);
    }
    for (let j=0;j<3;j++) {
      const radius=1.248+.441*j;
      const point=(i:number,r:number)=> {
        const a=i*pi/40;
        return t(s*(-2.341+r*Math.cos(a)),floor+1.562+r*Math.sin(a),.123);
      };
      for (let i=0;i<20;i++)
        k.parts(j===1?m.brass:m.cream).quad(point(i,radius),point(i,radius+.043*s),
          point(i+1,radius+.043*s),point(i+1,radius));
    }
    k.light(t(0,floor+4.803,.677),1.813);
  }
}

function lounge(k: Hotel) {
  const {m,solid,grid,light}=k;
  const f=turn(wing(-1),-8.414,-7.909);
  salonWall(k,turn(f,-7.506,.224,-pi/2));
  grid(f,m.claret,floor+.017,0,0,12.57,11.81,.463);
  solid(f,m.oak,0,floor+3.629,-6.274,15.52,7.314,.393);
  solid(f,m.black,0,floor+2.83,-5.987,4.604,5.673,.172);
  for (let j=0;j<43;j++) solid(f,m.walnut,0,floor+.315+.119*j,-5.865,4.144,.041,.072);
  for (const s of hands) {
    library(k,turn(f,3.63*s,-6.06),floor,1.937,5.22,8);
    sofa(k,turn(f,s*4.834,-.804,s*pi/2),floor,2.979,m.wool);
    for (const n of hands)
      armchair(k,turn(f,s*2.433,-.817+.733*n,-s*pi/2+s*n*.21),floor,n===s?m.walnut:m.wool);
    const x=3.744*s;
    solid(f,m.walnut,x,floor+.207,-.812,.623,.334,1.067);
    solid(f,m.marble,x,floor+.419,-.812,.922,.11,1.561,.028);
    tulips(k,f,x,floor+.475,-.813,.779);
    k.contact(f(x,floor,-.812),.571,.788);
    for (const h of [-2.847,1.357]) {
      solid(f,m.black,s*4.884,floor+.296,h,.612,.556,.556);
      lamp(k,f,s*4.884,floor+.579,h,1.15);
    }
    solid(f,m.oak,0,floor+5.267,s*4.536-.424,11.29,.374,.421);
    solid(f,m.oak,5.442*s,floor+5.267,-.424,.426,.374,8.697);
    solid(f,m.brass,0,floor+5.477,s*4.019-.424,10.289,.161,.203);
    solid(f,m.brass,5.071*s,floor+5.477,-.424,.196,.161,7.997);
    for (let i=0;i<4;i++) {
      const z=-2.76+i*1.479;
      solid(f,m.brass,s*.739,floor+5.141,z,.043,1.264,.043);
      solid(f,m.opal,s*.739,floor+4.562,z,1.411,.923,1.374);
      solid(f,m.brass,s*.739,floor+4.097,z,1.418,.034,1.379);
      solid(f,m.opal,s*.739,floor+4.062,z,.584,.058,.557);
      light(f(.739*s,floor+3.998,z),2.117);
    }
  }
  solid(f,m.cream,0,floor+6.033,-.311,15.139,.626,15.246);
  solid(f,m.opal,0,floor+5.654,-.446,11.015,.151,9.04);
  solid(f,m.cream,0,floor+5.551,-.446,10.591,.122,8.652);
  piano(k,turn(f,.467,3.922,.681));
  // Suspended metal discs beside the piano, hung at staggered heights.
  for (let i=0;i<14;i++) {
    const x=-5.44+.582*i,z=4.377+.341*Math.sin(i*1.18),y=floor+3.346+.709*Math.sin(i*1.68);
    const r=.236+.093*Math.sin(4.531*i);
    k.parts(m.dark).strut(f(x,y,z),f(x,floor+5.936,z),.011);
    k.oval(f,m.black,x,y,z,r,r,.05,1);
    for (let j=0;j<6;j++) {
      const a=pi*j/6;
      k.parts(m.brass).strut(f(x,y,z+.046),f(x+.952*r*Math.cos(a),y+.952*r*Math.sin(a),z+.023),.014);
    }
  }
}

export function lobby(k: Hotel) {
  for (const i of [2,8]) {
    const a=yPlan[i],b=yPlan[i+1];
    k.solid(front(a,b),k.m.cream,0,floor+3.602,-.13,length(a,b),7.337,.264);
  }
  liftHall(k);
  reception(k);
  lounge(k);
}
