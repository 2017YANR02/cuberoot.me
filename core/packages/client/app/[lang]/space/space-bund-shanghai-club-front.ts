import { CylinderGeometry } from 'three';
import { localFace, ribbon, type Face, type Plan } from './space-shanghai-block';
import { arc, cornice, pair, pi, pitch, rect, seq, shift, street, type Club, type Mat } from './space-bund-shanghai-club-kit';
import { casement, cut, drapery, garland, keyStone, rosette, scroll, stoneRail, uplight, type Bay } from './space-bund-shanghai-club-craft';

// Stop the bevels at the cut stones, including the small circular lights
// above the side gates. A joint crossing the glazing is obvious at eye level.
export function courses(k: Club, f: Face, w: number, holes: Plan[], levels: number[], z = 0) {
  for (const y of levels) {
    const edges = [-w / 2, w / 2];
    for (const hole of holes) {
      hole.forEach(([x0,y0],i) => {
        const [x1,y1] = hole[(i+1)%hole.length];
        if ((y0 > y) !== (y1 > y)) edges.push(x0 + (x1-x0)*(y-y0)/(y1-y0));
      });
    }
    edges.sort((a,b) => a-b);
    for (let i=0; i<edges.length; i+=2) {
      const a = edges[i]+.002, b = edges[i+1]-.002;
      if (b-a < .05) continue;
      k.skin(f,rect((a+b)/2,b-a,y-.022,y+.025),z+.007,k.m.reveal);
      ribbon(k.g,[f(a,y-.017,z+.008),f(b,y-.017,z+.008)],
        [f(a,y-.046,z+.036),f(b,y-.046,z+.036)],k.m.ivory);
    }
  }
}

export function basement(k: Club, f: Face, w: number, bright: boolean) {
  const { m, box, fillet, skin } = k;
  const bay = { x:0, w, lo:.655, hi:2.154 };
  casement(k,f,bay,0,.34,bright ? m.lit:m.pane,w>3 ? 5:3,3,[],.04,true);
  const bars = Math.ceil(w/.145);
  for (const i of seq(bars-1)) {
    const u = (i+1-bars/2)*w/bars;
    k.strip(f,u,1.41,-.098,.025,1.519,.039,m.iron,true);
  }
  for (const h of [.80,1.755,2.03]) k.strip(f,0,h,-.086,w,.037,.046,m.bronze,false);
  box(f,0,2.746,.045,w+.14,1.133,.146,m.ivory);
  skin(f,rect(0,w-.11,2.324,3.163),.123,m.reveal);
  const cartouche = Math.min(.91,w*.46);
  box(f,0,2.741,.138,cartouche,.499,.077,m.rim);
  box(f,0,2.741,.187,cartouche-.183,.315,.056,m.bronze);
  rosette(k,f,0,2.743,.215,.132);
  for (const s of pair) {
    const span = w/2-.133;
    const path: Plan = seq(11).map(i => {
      const t = i/10;
      return [s*(.144+(span-.144)*t),2.749+.322*Math.sin(2*pi*t-.88)];
    });
    fillet(f,path,.19,.074,.059,m.ivory);
    scroll(k,f,s*(span-.17),2.784,.238,.168,s,m.rim);
    if (w>3) {
      scroll(k,f,s*.75,2.674,.214,.242,-s,m.ivory);
      garland(k,f,[s*.52,3.085],[s*1.43,3.048],.204,.114,.137);
    }
  }
}

function dentils(k: Club, f: Face, w: number, z: number, y: number, n: number) {
  const pitch = w/n;
  for (const i of seq(n)) {
    const x = (i+.5)*pitch-w/2;
    k.box(f,x,y,z,.52*pitch,.191,.275,k.m.ivory);
    k.box(f,x,y+.094,z+.05,.574*pitch,.066,.257,k.m.rim);
  }
}

function entablature(k: Club, f: Face, w: number, back: number, centre: boolean) {
  const { m, box } = k;
  let lo = 17.043;
  const lintel = (hi: number, out: number, mat: Mat) => {
    box(f,0,(lo+hi)*.5,(out+back)/2,w,hi-lo,out-back,mat);
    lo = hi;
  };
  lintel(17.29,.12,m.rim);
  lintel(17.583,.039,m.ivory);
  lintel(17.705,.14,m.rim);
  lintel(18.323,.114,m.ashlar);
  lintel(18.429,.189,m.rim);
  lintel(18.536,.233,m.reveal);
  lintel(18.817,.201,m.ivory);
  lintel(18.956,.439,m.ivory);
  lintel(19.183,.499,m.rim);
  lintel(19.279,.538,m.ivory);
  dentils(k,f,w,.305,18.694,centre ? 33:11);
}

function ionic(k: Club, x: number) {
  const { m, box, turn } = k;
  const z = -.563;
  box(street,x,8.389,z,1.243,.182,1.23,m.shaft);
  // Light entasis, fine drum seams and a rolled base. These are polished
  // granite shafts rather than the longitudinally fluted order next door.
  turn(street,x,z,[[.558,8.477],[.599,8.533],[.591,8.58],[.511,8.635],[.53,8.695],[.479,8.79],
    [.478,10.622],[.463,10.632],[.478,10.647],[.462,12.636],[.452,12.647],[.461,12.662],
    [.431,14.606],[.419,14.619],[.431,14.632],[.403,16.481],[.435,16.514],[.445,16.577],
    [.516,16.692],[.532,16.849]],m.shaft,17);
  box(street,x,16.842,z,1.035,.272,.824,m.shaft);
  box(street,x,16.978,z,1.227,.14,1.121,m.shaft);
  box(street,x,17.033,z,1.283,.059,1.178,m.ivory);
  for (const s of pair) {
    const bolster = new CylinderGeometry(.2,.2,1.067,14).rotateX(pi/2);
    k.g.add(bolster,m.shaft,[x+s*.427,16.743,z]);
  }
  for (const dir of pair) {
    const f = localFace(x,z+dir*.458,dir<0 ? pi:0);
    const leaf: Face = (x,y,d=0) => f(x,y,d-.212*Math.min(1,Math.max(0,(16.702-y)/.178)));
    for (const s of pair) {
      scroll(k,f,s*.427,16.743,.142,.196,s,m.shaft,dir>0 ? 24:12);
      garland(k,leaf,[s*.438,16.723],[s*.327,16.337],.031,.043,.116,m.shaft);
    }
    rosette(k,f,0,16.583,.041,.135,m.shaft);
    k.gem(f,0,16.356,-.018,.147,.263,.104,m.shaft);
  }
}

function ironBalcony(k: Club, f: Face) {
  const { m, box, fillet, beam } = k;
  const z = .123;
  for (const y of [8.396,9.277]) box(f,0,y,z,1.71,.067,.096,m.iron);
  box(f,0,9.328,z,1.734,.044,.118,m.bronze);
  for (const s of pair) {
    for (const x of [.741,.824]) box(f,s*x,8.865,z,.038,1.021,.056,m.iron);
    box(f,s*.81,9.395,z,.143,.126,.142,m.iron);
    beam(f,[-.72,8.842+.403*s,z],[.72,8.842-.403*s,z],.034,m.iron);
    for (const dx of [-.347,.347]) beam(f,[dx-.342*s,8.42,z-.012],[dx+.342*s,9.243,z-.012],.022,m.bronze);
    const edge = (t:number) => f(s*(.829+.599*t),9.264-.177*Math.sin(t*pi*.69),z-.737*t*t);
    for (const i of seq(5)) {
      const t = i/5;
      k.g.beam(edge(t),edge(t+1/5),.052,m.iron);
      if (i===0) continue;
      const p = edge(t);
      k.g.beam([p[0],8.31,p[2]],p,.03,m.iron);
    }
    box(f,s*1.421,8.747,z-.723,.061,.879,.061,m.iron);
  }
  fillet(f,arc(0,8.834,.099,.099,12,0,2*pi),z+.044,.035,.026,m.bronze);
  uplight(k,f,0,8.337,-.14,.37);
}

function pediment(k: Club, f: Face, rounded: boolean) {
  const { m, box, fillet } = k;
  for (const s of pair) {
    box(f,s*1.132,12.636,.14,.233,.594,.295,m.ivory);
    box(f,s*1.146,12.938,.201,.343,.165,.333,m.rim);
    box(f,s*1.148,13.059,.234,.482,.086,.393,m.ivory);
    box(f,s*.933,12.514,.067,.145,.418,.18,m.rim);
    scroll(k,f,s*1.131,12.659,.336,.126,s,m.ivory);
    k.gem(f,s*1.132,12.339,.257,.225,.311,.207,m.ivory);
  }
  keyStone(k,f,0,12.249,.085,.913,.812);
  const ped = (y:number, rise:number, z:number, d:number, mat:Mat) => {
    const line: Plan = rounded ? arc(0,12.442+y,1.552,1.496,14,.454,pi-.454)
      : [[-1.438,13.105+y],[0,13.105+y+rise],[1.438,13.105+y]];
    fillet(f,line,z,d,z+.01,mat);
  };
  ped(0,.779,.242,.22,m.ivory);
  ped(.138,.797,.339,.113,m.rim);
  ped(-.122,.746,.137,.074,m.reveal);
}

// Five bays, six shafts, and a recessed full-height room wall. The upper
// lights of the hall are triplets, separate from the arched attic windows.
export function portico(k: Club) {
  const { m, box, skin, slab } = k;
  const w = 22.04, f = shift(street,0,-2.245);
  box(street,0,8.193,-1.18,w,.234,2.87,m.ivory);
  for (const s of pair) box(street,s*11.07,12.71,-1.211,.169,8.826,2.378,m.ashlar);
  for (const i of seq(5)) {
    const x = (i-2)*pitch;
    const bay = shift(f,x);
    const door = { x:0,w:1.839,lo:8.382,hi:12.24 };
    const hole = cut(door).map(([u,y]): [number,number] => [u+x,y]);
    const holes = [hole];
    casement(k,bay,door,0,.262,m.glass,4,5,[],.035);
    drapery(k,bay,door,-.442,i);
    box(bay,0,11.074,-.059,door.w+.017,.173,.391,m.ivory);
    for (const s of pair) box(bay,s*.998,10.345,.037,.151,4.05,.158,m.ivory);
    box(bay,0,12.301,.041,2.19,.124,.171,m.ivory);
    box(bay,0,12.412,.102,2.036,.095,.221,m.rim);
    pediment(k,bay,i%2===0);
    ironBalcony(k,shift(street,x));
    for (let j=-1; j<=1; j++) {
      const upper = { x:x+j*1.096,w:.864,lo:14.527,hi:16.875 };
      holes.push(cut(upper));
      casement(k,f,upper,0,.173,(i*3+j)%4===0 ? m.pane:m.lit,2,4);
      box(f,upper.x,16.196,-.067,.877,.149,.289,m.ivory);
    }
    box(f,x,14.443,.097,3.474,.103,.241,m.rim);
    box(f,x,14.34,.043,3.473,.104,.162,m.ivory);
    const left = i===0 ? -w/2:x-pitch/2, right = i===4 ? w/2:x+pitch/2;
    skin(f,rect((left+right)/2,right-left,8.303,17.098),0,m.ashlar,holes,
      { x, y:8.408, span:1.08, reach:2.81 });
  }
  for (const i of seq(6)) ionic(k,(i-2.5)*pitch);
  entablature(k,street,w,-2.39,true);

  const upper = shift(street,0,-.266);
  for (const i of seq(5)) {
    const x = (i-2)*pitch;
    const attic: Plan[] = [];
    for (const j of [-1,0,1]) {
      const bay = { x:x+j*1.083,w:.807,lo:19.364,hi:21.467,rise:.418 };
      attic.push(cut(bay));
      const dark = (i===1 && j===-1) || (i===4 && j===0);
      casement(k,upper,bay,0,.239,dark ? m.pane:m.lit,2,4,[],.044);
      box(upper,bay.x,20.927,-.19,.817,.078,.093,m.iron);
    }
    const left = i===0 ? -w/2:x-pitch/2, right = i===4 ? w/2:x+pitch/2;
    skin(upper,rect((left+right)/2,right-left,19.216,22.157),0,m.ivory,attic,
      { x, y:19.335, span:1.1, reach:1.12 });
    uplight(k,street,x,19.281,.271);
  }
  for (let i=0; i<6; i++) {
    const x = (i-2.5)*pitch, axis = localFace(x,0,pi/2);
    const chamfer: Plan = seq(10).map(j => {
      const t = j/9;
      return [.306-.402*Math.sin(t*pi/2),19.732+1.511*(1-Math.cos(t*pi/2))];
    });
    slab(axis,[[-.303,19.258],[.306,19.258],...chamfer,[-.096,22.083],[-.303,22.083]],.294,-.294,m.ivory);
    box(street,x,22.047,-.098,.741,.185,.466,m.rim);
    box(street,x,22.671,-.123,.657,.755,.374,m.ivory);
    box(street,x,23.049,-.103,.792,.112,.441,m.rim);
  }
  box(street,0,22.155,-.197,w,.272,.57,m.ivory);
  box(street,0,22.338,-.134,w,.094,.64,m.rim);
  box(street,0,22.65,-.329,w,.53,.422,m.ashlar);
  box(street,0,22.968,-.295,w,.106,.542,m.rim);
  box(street,0,23.173,-.314,3.327,.416,.592,m.ivory);
  box(street,0,23.461,-.328,2.191,.184,.689,m.rim);
  box(street,0,23.624,-.332,.802,.183,.84,m.ivory);
}

function cornerBay(k: Club, f: Face, seed: number) {
  const { m, box } = k;
  // The two short returns of the oriel and the stone balustrade are raked
  // in plan. Vertical piers meet at the real mitres, clear of the glass.
  const w = 4.291, middle = 1.99;
  const parts: [Face,number][] = [[shift(f,0,.427),middle]];
  for (const s of pair) {
    const angle = Math.atan2(-s*.427,(w-middle)/2);
    const side: Face = (u,y,z=0) => f(s*(w+middle)/4+u*Math.cos(angle)-z*Math.sin(angle),
      y,.2135+u*Math.sin(angle)+z*Math.cos(angle));
    parts.push([side,Math.hypot((w-middle)/2,.427)]);
  }
  for (const [i,[front,span]] of parts.entries()) {
    const bay = {x:0,w:span-.225,lo:8.414,hi:12.749};
    k.skin(front,rect(0,span+.005,8.271,13.326),0,m.ivory,[cut(bay)]);
    casement(k,front,bay,0,.191,m.glass,i===0 ? 4:2,5);
    drapery(k,front,bay,-.319,i+seed,i!==seed%3 || i===0);
    box(front,0,11.489,-.024,bay.w+.014,.17,.349,m.ivory);
    box(front,0,13.256,.089,span,.142,.212,m.rim);
    stoneRail(k,front,span-.085,cornice,.156,i===0 ? 6:3);
    for (const s of pair) box(front,s*(span/2-.093),8.791,.109,.152,1.013,.288,m.ivory);
  }
  const strong = shift(f,0,.462);
  box(f,0,13.271,.207,4.294,.102,.525,m.ivory);
  keyStone(k,strong,0,12.716,.024,.746,.901);
  for (const s of pair) {
    k.beam(strong,[0,14.307,.063],[s*1.117,13.301,.063],.166,m.ivory,.25);
    k.beam(strong,[0,14.412,.12],[s*1.163,13.372,.12],.078,m.rim,.263);
    uplight(k,f,s*1.591,13.325,.313,.266);
  }
  box(f,0,8.235,.271,4.455,.16,1.045,m.ivory);
  uplight(k,f,0,8.313,.682,.406);
}

function atticGable(k: Club, f: Face, corner: Face, width: number) {
  const { m, skin, fillet } = k;
  const w = width/2;
  const outline: Plan = [[-2.43,19.225],[2.43,19.225],[2.43,22.424],[0,23.823],[-2.43,22.424]];
  const halfMoon = { x:0, w:4.051, lo:19.383, hi:21.552, rise:2.017 };
  const aperture = cut(halfMoon);
  skin(f,outline,0,m.ivory,[aperture],{ x:0, y:19.318, span:1.27, reach:1.284 });
  casement(k,f,halfMoon,0,.45,m.lit,8,4,[2,6]);
  fillet(f,arc(0,19.535,2.129,2.107,18),.096,.219,.154,m.rim);
  for (const s of pair) {
    const trim: Plan = [[0,23.823],[s*2.43,22.424],[s*w,22.424]];
    for (const [y,z,th] of [[-.101,.14,.201],[.118,.271,.199],[.264,.337,.091]])
      fillet(corner,trim.map(([u,h])=>[u,h+y]),z,th,z+.07,m.ivory);
    const x = s*2.891;
    const pool = { x, y:19.363, span:.621, reach:1.119 };
    skin(f,rect(s*(2.43+w)/2,w-2.43,19.225,22.424),0,m.ivory,[],pool);
    skin(f,rect(x,.758,19.682,22.225),.014,m.reveal);
    skin(f,rect(x,.664,19.726,22.125),.084,m.ashlar,[],pool);
    k.opening(f,rect(x,.664,19.726,22.125),.014,.084,m.ashlar);
    garland(k,f,[s*.11,22.553],[s*2.103,22.017],.108,.53,.315);
    garland(k,f,[s*2.122,22.004],[s*2.184,20.933],.098,.057,.242);
    for (const dy of [0,.783]) {
      for (const d of pair) scroll(k,f,x+d*.132,21.879-dy,.149,.154,d,m.rim);
      k.gem(f,x,21.602-dy,.156,.137,.543,.121,m.ivory);
    }
    rosette(k,f,x,20.218,.135,.23);
    uplight(k,f,s*2.691,19.291,.376);
  }
  keyStone(k,f,0,21.394,.078,1.002,1.419);
  garland(k,f,[-.672,22.581],[.672,22.581],.333,.324,.31);
}

// The street end bays turn the corner, carrying the balustrades, large
// thermal windows, carved devices and entablature into the adjoining lanes.
export function endWing(k: Club, f: Face, width: number, outerEnd: number, riverside: boolean) {
  const { m, box, skin } = k;
  // Carry the coping to the corner on a mitre. This closes the cut end of
  // every gable band when looking down the lane from above.
  const corner: Face = (x,y,z=0) => f(x+(outerEnd*x>width/2-.01 ? outerEnd*z:0),y,z);
  const low = rect(0,3.721,.655,2.154);
  const dining: Bay = { x:0,w:3.646,lo:3.61,hi:7.126,rise:1.787 };
  const lower = [low,cut(dining)];
  skin(f,rect(0,width,-.187,7.998),0,m.ashlar,lower,
    { x:0,y:-.826,span:6.531,reach:1.266 });
  basement(k,f,3.721,riverside);
  courses(k,f,width,[rect(0,3.773,.6,3.482),cut(dining)],[1.349,2.127,2.897,3.672,4.467,5.238,6.022,6.803,7.581]);
  box(corner,0,.292,.027,width,.604,.151,m.base);
  casement(k,f,dining,0,.369,m.glass,8,5,[2,6]);
  const drape = (riverside ? 8:5)+outerEnd;
  drapery(k,f,dining,-.541,drape,!riverside,riverside ? outerEnd<0 : outerEnd>0);
  box(corner,0,5.237,.031,width,.164,.241,m.ivory);
  for (let i=0; i<9; i++) {
    const lo = pi*i/9+.007, hi = pi*(i+1)/9-.007;
    k.slab(f,[...arc(0,5.339,1.834,1.814,2,lo,hi),...arc(0,5.339,2.147,2.127,2,hi,lo)],
      .091,-.046,m.ivory);
  }
  keyStone(k,f,0,7.092,.063,.808,.708);
  box(corner,0,7.926,.019,width,.218,.398,m.ivory);
  box(corner,0,8.1,.031,width,.13,.496,m.rim);
  box(corner,0,8.2375,.072,width,.145,.595,m.ivory);
  const top = { x:0,w:4.181,lo:15.035,hi:17.005 };
  const pier = (width-4.413)/2;
  skin(f,rect(0,4.413,8.301,17.146),0,m.ashlar,[rect(0,4.286,8.337,13.218),cut(top)]);
  courses(k,f,width,[rect(0,4.413,8.302,17.144)],seq(14).map(i=>8.914+i*.595));
  casement(k,f,top,0,.265,m.lit,8,4,[2,6]);
  box(f,0,14.968,.072,4.342,.124,.237,m.rim);
  cornerBay(k,f,drape);
  entablature(k,corner,width,-.317,false);
  for (const s of pair) {
    const x = s*2.873;
    skin(f,rect(s*(width-pier)/2,pier,8.301,17.146),0,m.ashlar,[],
      { x, y:8.446, span:.572, reach:2.028 });
    uplight(k,f,x,8.315,.219,.256);
    box(f,x,17.824,.208,.759,1.512,.302,m.ivory);
    box(f,x,17.837,.374,.411,.827,.072,m.reveal);
    scroll(k,f,x,18.435,.518,.228,s,m.rim);
    for (const d of pair) garland(k,f,[x+d*.37,18.274],[x+d*.302,16.865],.427,.017,.247);
    garland(k,f,[x,17.237],[x,15.592],.144,.032,.248);
  }
  atticGable(k,f,corner,width);
}
