import * as THREE from 'three';
import { oval } from './space-bund-regent-interiors-kit';
import { type Studio, both, pi, print, slabTop, trim } from './space-shanghai-shimao-river-home-kit';

function tap(k: Studio, x: number, y: number, z: number) {
  const { m, disc, tube } = k;
  disc(m.silver, x, y + .033, z, .029, .066, .029, .73, 10);
  tube(m.silver, [[x,y+.04,z],[x,y+.164,z],[x,y+.217,z+.045],
    [x,y+.214,z+.144],[x,y+.186,z+.173]], .014, 9);
  for (const s of both) {
    disc(m.silver, x+s*.111,y+.033,z,.032,.061,.032,.567,9);
    trim(k,m.silver,x+s*.127,y+.072,z,.072,.015,.018);
    disc(m.wenge,x+s*.111,y+.084,z,.008,.009,.008,1,7);
  }
}

function vanity(k: Studio, main: boolean) {
  const { m, turn, disc } = k;
  const w = main ? 2.231 : .852, half = w / 2, centres = main ? [-.516, .516] : [0];
  trim(k, m.wenge, 0,.485,.289,w-.096,.465,.529);
  const n = main ? 4 : 2;
  for (let i=0;i<n;i++) {
    const x = ((i+.5)/n-.5)*(w-.084);
    trim(k, m.walnut, x,.528,.565,(w-.084)/n-.009,.523,.029);
    trim(k, m.silver, x,.753,.585,.243,.027,.026);
  }
  k.slab(m.shell,[[-half,.016],[half,.016],[half,.621],[-half,.621]],
    .792,.076,centres.map(u=>oval(.264,.171,24,u,.362)));
  for (const x of centres) {
    turn(m.satin,x,0,.362,[[.276,.869],[.258,.874],[.249,.859],[.222,.795],[.17,.754],[.044,.732],[.021,.732]],.65,24);
    disc(m.silver,x,.732,.362,.026,.012,.026,1,12);
    tap(k,x,.868,.112);
  }
  trim(k, m.wenge, 0,1.627,.027,w,1.527,.041);
  // Only this one plane uses the shared planar reflector.
  k.add(main ? m.spa : m.silver, new THREE.PlaneGeometry(w-.066,1.052),0,1.613,.054);
  for (const s of both) {
    const x = s*(half-.014);
    trim(k, m.shale, x,1.622,.055,.067,1.531,.04);
    trim(k, m.glow, x,1.644,.084,.028,.731,.021);
  }
  trim(k,m.wick,0,2.197,.08,w-.167,.021,.033);
  disc(m.aqua, half-.115,.964,.373,.047,.191,.047,.841,10);
  disc(m.silver, half-.115,1.082,.373,.014,.058,.014,1,8);
  trim(k,m.silver,half-.115,1.116,.39,.016,.011,.048);
  if (main) {
    disc(m.satin,-.939,.93,.26,.067,.124,.067,.972,14);
    disc(m.wenge,-.939,.991,.26,.057,.006,.057,1,14);
    for (const s of both)
      k.rod(m.silver,[-.941,.949,.25],[-.943+s*.04,1.124,.284],.016,.009,false);
    for (let i = 0; i < 2; i++) k.box(m.silk, .009,.903+.053*i,.404,.249,.054,.217,.018);
  }
}

function towelRail(k: Studio, width: number) {
  const { m, rod } = k;
  for (const s of both) {
    rod(m.silver, [s*width/2,1.539,0],[s*width/2,1.539,.214],.024);
    rod(m.silver, [s*width/2,1.371,0],[s*width/2,1.371,.169],.021);
  }
  for (const z of [.043,.097,.15,.207])
    rod(m.silver, [-width/2,1.54,z],[width/2,1.54,z],.014);
  rod(m.silver, [-width/2,1.37,.16],[width/2,1.37,.16],.021);
  // Fold the towel back around the lower rail with the back hem shorter.
  const geo = new THREE.PlaneGeometry(1, 1, 14, 12);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u=p.getX(i), v=.5+p.getY(i), t=Math.max(0,Math.min(1,(v-.333)*3));
    const wave=.008*Math.cos(27*u+3*v);
    p.setXYZ(i, u*width*.624,
      1.368 + .021*Math.sin(pi*t) - Math.max(0,.333-v)*1.44 - Math.max(0,v-.666)*1.15,
      .162 + .021*Math.cos(pi*t) + wave);
  }
  geo.computeVertexNormals();
  k.add(m.silk, geo);
  trim(k,m.linen,0,.95,.201,width*.599,.018,.004);
}

function toilet(k: Studio) {
  const { m, box, turn, disc }=k;
  box(m.satin,0,.499,.122,.391,.451,.207,.038);
  disc(m.silver,0,.729,.132,.034,.014,.024,1,10);
  turn(m.satin,0,0,.389,[[.139,.013],[.123,.146],[.142,.247],[.186,.329],[.196,.391],[.185,.42],[.158,.42],[.143,.357]],1.43,16);
  disc(m.silk,0,.429,.389,.192,.036,.274,1,20);
  disc(m.satin,0,.454,.389,.198,.029,.279,.983,20);
  trim(k,m.silver, .309,.654,.079,.023,.027,.15);
  trim(k,m.silver, .379,.654,.151,.143,.017,.018);
  k.add(m.silk,new THREE.CylinderGeometry(.057,.057,.104,12).rotateZ(pi/2),.384,.654,.152);
}

function tub(k: Studio) {
  const { m, place, disc } = k;
  place(11.111,0,1.756,0, () => {
    // Open well, not a white disk over a solid top. Jets and overflow
    // follow the elliptical return, above the shallow dished floor.
    k.slab(m.tile, [[-1.423,-.636],[1.403,-.636],[1.403,.604],[-1.423,.604]],
      0,.574,[oval(1.074,.476,32)]);
    k.turn(m.satin,0,0,0,[[1.107,.575],[1.092,.598],[1.048,.603],[1.024,.579],
      [.983,.514],[.922,.349],[.836,.223],[.743,.165],[.543,.14],[.024,.135]],.442,32);
    disc(m.silver,0,.138,0,.037,.012,.037,1,14);
    for (const s of both) for (const a of [-.77,-.25,.25,.77]) {
      const x=.951*Math.sin(a), z=.417*Math.cos(a)*s;
      k.rod(m.silver,[x,.427,z],[x*.958,.427,z*.95],.052);
      k.rod(m.piano,[x*.978,.427,z*.97],[x*.951,.427,z*.936],.029);
    }
    k.rod(m.silver,[0,.493,-.441],[0,.493,-.41],.074);
    for (const x of [-1.191,-1.048,-.905]) disc(m.silver,x,.584,.408,.029,.019,.029,1,10);
    place(1.242,0,-.103,pi/2, () => tap(k,0,.574,0));
    trim(k,m.shell,0,.551,.606,2.78,.047,.026);
  });
  k.place(12.499,0,2.024,pi/2, () => print(k,0,1.362,0,.514,.596,true));
  k.place(9.684,0,2.16,-pi/2, () => towelRail(k,.881));
}

function shower(k: Studio, w: number, d: number) {
  const { m, place, disc, rod, tube }=k;
  slabTop(k,m.shell,0,.044,d/2,w,d,.043);
  trim(k,m.shale,0,.045,d-.095,w-.157,.007,.046);
  trim(k,m.silver,0,.051,d-.095,w-.179,.005,.011);
  // Short fixed screen, clear walk-in opening and wall-mounted handset.
  const fixed = w > 1.2 ? d - .828 : d;
  place(w/2,0,fixed/2,pi/2, () => {
    k.pane(0,1.129,0,fixed,2.171);
    for (const y of [.064,2.215]) trim(k,m.silver,0,y,0,fixed,.029,.026);
    trim(k,m.silver,fixed/2,1.133,0,.027,2.187,.029);
  });
  if(w > 1.2) {
    k.pane(-w/2+.264,1.129,d,.528,2.171);
    trim(k,m.silver,-w/2+.264,2.215,d,.528,.027,.024);
    trim(k,m.silver,-w/2+.526,1.124,d,.022,2.161,.025);
  }
  rod(m.silver,[.02,2.199,0],[.02,2.199,d*.437],.027);
  disc(m.silver,.02,2.168,d*.437,.147,.036,.147,1,16);
  for(let j=0;j<9;j++) disc(m.piano,.02+.091*Math.cos(2*pi*j/9),2.145,
    d*.437+.091*Math.sin(2*pi*j/9),.007,.014,.007,1,5);
  trim(k,m.silver,0,1.028,.064,.346,.055,.084);
  rod(m.silver,[.228,.969,.087],[.228,1.926,.087],.022);
  rod(m.silver,[.22,1.594,.113],[.201,1.784,.192],.032);
  rod(m.silver,[.201,1.788,.179],[.201,1.768,.204],.092);
  tube(m.silver, [[.132,1.017,.09],[.016,.718,.126],[.136,.554,.177],
    [.292,.834,.17],[.222,1.589,.113]],.009,12);
  trim(k,m.shell,-.239,1.463,.104,.368,.023,.177);
  for (const s of both) {
    disc(s>0?m.aqua:m.ochre,-.234+s*.068,1.556,.105,.041,.172,.035,.955,8);
    disc(m.piano,-.234+s*.068,1.655,.105,.026,.028,.026,1,8);
  }
}

export function bathrooms(k: Studio) {
  k.place(9.679,0,2.829,-pi/2, () =>
    k.add(k.m.tile,new THREE.PlaneGeometry(3.747,2.67,9,7),0,1.337,0));
  tub(k);
  k.place(12.514,0,3.672,pi/2, () => vanity(k,true));
  k.place(9.685,0,3.407,-pi/2, () => toilet(k));
  k.place(11.837,0,6.662,pi, () => shower(k,1.332,1.589));
  // Second bathroom and powder room sit between dining and the rear rooms.
  k.place(.703,0,9.404,0, () => shower(k,1.075,1.069));
  k.place(1.858,0,9.414,0, () => toilet(k));
  k.place(.165,0,11.086,-pi/2, () => vanity(k,false));
  k.place(3.149,0,9.412,0, () => toilet(k));
  k.place(4.392,0,10.674,pi/2, () => vanity(k,false));
  k.place(2.571,0,10.75,-pi/2, () => towelRail(k,.644));
}
