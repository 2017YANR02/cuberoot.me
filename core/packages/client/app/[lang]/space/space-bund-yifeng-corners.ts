import * as THREE from 'three';
import {
  front, length, lettering, onFace, ribbon, wordmark, type Face, type Plan, type Point,
} from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { ground, offset, pair, range, type Yifeng } from './space-bund-yifeng-masonry';

export function yifengCorners(site: Yifeng) {
  eastOriel(site);
  westTower(site);
}

// Hanging oriel at the party wall with Jardine. Its corbel starts above
// the first floor, tapering down through a series of plaster rolls. The
// gilded inscription faces the approach from the Bund, off the window axis.
function eastOriel({ g, m, font, plane, mould, box, key }: Yifeng) {
  const r = 1.789;
  const axis = plane(2.083,-.173);
  const circle: Face = (u,y,d=0) => axis((r+d)*Math.sin(u/r),y,(r+d)*Math.cos(u/r));
  const circumference = Math.PI * 2 * r;
  const ring = (profile: Plan, mat: THREE.Material) => mould(circle,circumference,0,profile,mat,44);
  ring([[-1.625,6.913],[-1.196,6.913],[-1.085,6.969],[-1.024,7.045],[-1.018,7.151],
    [-.875,7.151],[-.789,7.203],[-.709,7.305],[-.709,7.444],[-.601,7.444],
    [-.512,7.528],[-.446,7.64],[-.446,7.779],[-.301,7.779],[-.222,7.855],
    [-.16,8.018],[-.16,8.115],[-.069,8.115],[.034,8.202],[.107,8.353],
    [.116,8.53],[.151,8.53],[.168,8.598],[.168,8.678],[.119,8.678],[.119,8.751]],m.stone);
  ring([[.108,8.749],[.187,8.778],[.205,8.827],[.205,8.921],[.024,8.947],[.024,9.092]],m.white);
  ring([[.023,8.963],[.126,8.963],[.126,9.01],[0,9.096]],m.shadow);
  g.add(new THREE.CircleGeometry(.18,16).rotateX(Math.PI/2),m.shadow,axis(0,6.914));
  const mid = .794, w = 2.079;
  const glass = offset(circle,mid);
  const shell = offset(circle,mid+circumference/2);
  mould(shell,circumference-w,0,[[0,9.061],[0,17.427]],m.red,35);
  mould(glass,w,0,[[0,9.058],[0,9.833]],m.red,10);
  mould(glass,w,0,[[0,12.513],[0,13.903]],m.red,10);
  mould(glass,w,0,[[0,16.536],[0,17.427]],m.red,10);
  for (const level of [0,1]) {
    const sill = level ? 13.903 : 9.833, head = level ? 16.536 : 12.513;
    const across = (y: number, z: number, rise = 0) => range(13).map(i =>
      glass(w*(i/12-.5),y-rise*(i/6-1)**2,z));
    const camber = level ? 0 : .222;
    if (camber) {
      ribbon(g,across(head,0,camber),across(head,-.237,camber),m.reveal);
      ribbon(g,across(head+.042,.017),across(head,.017,camber),m.red);
    }
    const top = across(head,-.227,camber);
    ribbon(g,top,across(sill,-.227),m.windows[level ? 1 : 0],(u,v) => [v,1-u/w]);
    for (const s of pair) {
      const edge = s*w/2;
      box(glass,edge+s*.023,(head+sill)/2,-.128,.053,head-sill,.271,m.reveal);
      box(glass,edge-s*.044,(head+sill-camber)/2,-.195,.085,head-sill-camber-.024,.105,m.dark);
    }
    mould(glass,w+.082,sill,[[-.243,-.014],[.101,-.014],[.101,.079],[-.215,.079]],m.stone,12);
    mould(glass,w,head-.838,[[-.24,0],[-.128,0],[-.128,.07],[-.24,.07]],m.dark,12);
    box(glass,0,(sill+head-.838)/2,-.173,.044,head-sill-.837,.079,m.dark);
    if (level) mould(glass,w+.263,head,[[-.242,0],[.068,0],[.096,.062],[.096,.222],[0,.222]],m.stone,12);
    else key(glass,head,1.15);
  }
  ring([[0,16.971],[.078,17.02],[.143,17.066],[.143,17.186],[0,17.216]],m.brick);
  ring([[0,17.214],[.117,17.214],[.189,17.288],[.189,17.379],[.092,17.427],[0,17.427]],m.stone);
  ring([[0,17.427],[0,18.296]],m.red);
  ring([[0,18.051],[.114,18.122],[.114,18.247],[0,18.247]],m.stone);
  ring([[0,18.281],[.084,18.281],[.163,18.375],[.163,18.45],[.251,18.456],
    [.251,18.559],[.226,18.61],[-.114,18.61]],m.white);
  g.add(new THREE.CircleGeometry(r-.09,44).rotateX(-Math.PI/2),m.zinc,axis(0,18.604));
  for (const u of [-1.941,.225,2.245]) {
    box(circle,u,18.67,.071,.277,.148,.137,m.zinc);
    box(circle,u,18.664,.143,.225,.102,.021,m.light);
  }
  const sign = offset(circle,-.998);
  for (const s of pair) box(sign,s*.543,13.025,.022,.063,7.74,.095,m.brick);
  mould(sign,1.156,16.611,[[.006,-.032],[.068,-.032],[.071,.044],[.007,.044]],m.red,8);
  for (const i of range(10)) box(sign,(i-4.5)*.108,16.528,.036,.057,.112,.084,m.brick);
  for (const [i,letter] of [...labels.bundYifeng].entries())
    lettering(g,sign,font,letter,[0,16.094-i*.714-(i>1 ? .222 : 0),.071],.664,.531,m.brass,.05);
  const [first,last] = labels.bundYifengEn.split(' ');
  for (const [i,text] of [first,last].entries())
    wordmark(g,sign,font,text,[0,12.156-i*.262,.075],.936,.198,m.brass,
      { slant:.42, depth:.041, weight:0, spacing:.004 });
}

// The west drum is polygonal. The first faces follow the surviving OSM
// corner, the return is hidden in the main roof. Mitred offsets keep the
// pale strings continuous above the differently angled reveals.
function westTower(site: Yifeng) {
  const { g, ring, xz, m, box, sheet, band, carve, mould, sash, mitred, strings, opening, portal } = site;
  const centre: Point = [117.859,-2.474], radius = 3.218;
  const corners: Plan = ring.slice(8,14);
  for (const k of range(6)) {
    const a = (k*30+135)*Math.PI/180;
    corners.push([centre[0]+radius*Math.sin(a),centre[1]+radius*Math.cos(a)]);
  }
  function facet(a: Point, b: Point) {
    return { side: front(xz(...b),xz(...a)), w: length(a,b) };
  }
  // Meter coordinates for the common heritage fixture. Reverse the
  // vertical axis here because these little lamps are aimed upwards.
  function uplight(f: Face, geo: THREE.BufferGeometry, y: number, depth: number) {
    const { position, normal, uv } = geo.attributes;
    for (let i=0; i<position.count; i++) {
      if (normal.getZ(i)>.99) uv.setXY(i,256+position.getX(i),256+y-position.getY(i));
    }
    onFace(g,f,geo,m.red);
    box(f,0,y,depth,.258,.081,.145,m.zinc);
    box(f,0,y+.043,depth,.198,.018,.11,m.light);
  }
  for (const [i,a] of corners.entries()) {
    const { side:f, w } = facet(a,corners[(i+1)%corners.length]);
    const rim=mitred(corners,i);
    if (i < 5) {
      if (i === 0) sheet(f,0,11.534,0,w,13.068,m.brick);
      else for (const level of [0,1,2]) sash(f,w,level,48+i,Math.min(w*.295,.458),m.red);
      box(f,-w/2+.083,13.011,.035,.137,7.794,.113,m.brick);
      strings(mitred(ring,8+i),w);
    }
    // Meet the top of each wall exactly. Overlapping quads here would
    // leave alternating lit and unlit pixels below the stone moulding.
    const spring = i===0 ? 18.068 : i<5 ? 18.08 : 17.907;
    const wall = new THREE.PlaneGeometry(w,20.513-spring).translate(0,(spring+20.513)/2,0);
    if (i<6) uplight(f,wall,18.283,.108);
    else onFace(g,f,wall,m.red);
    band(rim,w,18.153,.162,.164,m.stone);
    band(rim,w,20.322,.128,.171,m.stone);
    mould(rim,w,20.438,[[0,-.082],[.202,-.082],[.257,.023],[.331,.023],[.331,.137],[0,.137]],m.white);
    if (i >= 7) continue;
    const h = 19.319;
    onFace(g,f,new THREE.CircleGeometry(.451,24).translate(0,h,.027),m.windows[0]);
    onFace(g,f,new THREE.TorusGeometry(.474,.063,6,24).translate(0,h,.061),m.shadow);
    onFace(g,f,new THREE.TorusGeometry(.524,.073,6,24).translate(0,h,.104),m.white);
    const extent = w/2-.548;
    for (const s of pair) band(offset(rim,s*(.548+extent/2)),extent,h,.085,.076,m.stone);
  }
  const top = site.plane(...centre);
  g.add(new THREE.CylinderGeometry(3.201,3.424,.182,12,Math.PI/12),m.stone,top(0,20.626));
  g.add(new THREE.SphereGeometry(3.078,32,10,0,Math.PI*2,0,Math.PI/2).scale(1,.49,1),m.stone,top(0,20.656));
  g.add(new THREE.CylinderGeometry(.023,.046,.598,8),m.zinc,top(0,22.4));
  g.add(new THREE.SphereGeometry(.082,8,5),m.brass,top(0,22.226));
  for (const i of range(8)) {
    const a = Math.PI/4*i;
    const curve = new THREE.TorusGeometry(3.096,.023,4,10,Math.PI/2).scale(1,.49,1);
    g.add(curve.rotateY(a),m.shadow,top(0,20.656));
  }

  // Chamfer across two of the narrow facets at pavement level. The
  // carved stucco panel curves over the two-leaf door below the tower.
  const {side: door, w: doorW} = facet(ring[10],ring[12]);
  opening(door,doorW,.05,4.964,ground+.061,3.052,.921,.132,.524,m.stone,m.red);
  box(door,0,ground+.032,-.144,1.976,.117,.794,m.coping);
  for (const s of pair) {
    box(door,s*.599,1.315,-.456,.061,2.146,.093,m.dark);
    box(door,s*.281,1.31,-.487,.527,2.082,.049,m.white);
    box(door,s*.048,1.242,-.409,.026,.346,.041,m.bronze);
    box(door,s*1.22,.4,.028,.571,.625,.146,m.granite);
    box(door,s*1.223,.755,.056,.58,.082,.164,m.coping);
    for (let i=0;i<6;i++) box(door,s*1.216,1.116+i*.357,.006,.576,.035,.022,m.joint);
  }
  box(door,0,2.391,-.447,1.262,.069,.109,m.dark);
  const bow: Face = (x,y,z=0) => door(x,y,z+.298-.108*x*x);
  const underside: Face = (x,y,z=0) => bow(x,y-.066*x*x,z);
  mould(underside,doorW+.041,3.25,[[-.344,.004],[.032,.004],[.038,.087],[.018,.114],
    [.018,.362],[.083,.372],[.096,.418],[.129,.481],[.134,.548],[-.303,.548]],m.stone,18);
  mould(underside,doorW+.072,3.649,[[.048,-.019],[.108,-.019],[.136,.045],[.104,.077]],m.white,18);
  mould(bow,doorW+.112,4.111,[[.004,-.572],[.019,-.352],[.019,.541],[-.312,.563]],m.stone,16);
  mould(bow,doorW+.275,4.711,[[0,-.1],[.089,-.1],[.16,-.024],[.226,0],[.226,.096],[.029,.096]],m.white,12);
  for (const s of pair) {
    box(door,s*1.338,4.214,.227,.317,.752,.43,m.white);
    box(door,s*1.338,4.597,.261,.427,.154,.525,m.stone);
    for (const x of [-.084,0,.084]) box(door,s*1.338+x,4.27,.448,.042,.429,.047,m.stone);
    const spiral = new THREE.TorusGeometry(.123,.046,6,14);
    onFace(g,door,spiral.translate(s*1.339,3.911,.479),m.stone);
    for (const i of range(10)) {
      const u = (i+.5)/10;
      const leaf = new THREE.IcosahedronGeometry(.14,0).scale(.721,1.143,.687).rotateZ(s*(u-.48));
      g.add(leaf,i%2 ? m.stone : m.white,bow(s*(.266+u*.942),4.167-.198*Math.sin(Math.PI*u),.109));
    }
  }
  carve(door,[[-.319,4.322],[-.235,3.922],[0,3.832],[.235,3.922],[.319,4.322]],.248,.264,m.white);
  onFace(g,door,new THREE.TorusGeometry(.162,.054,6,16).translate(0,4.106,.537),m.stone);
  g.add(new THREE.SphereGeometry(.097,10,6).scale(1,1,.565),m.white,door(0,4.106,.526));
  for (const i of [8,9]) {
    const f=mitred(ring,i), w=length(ring[i],ring[i+1]);
    sheet(f,0,2.533,0,w,4.934,m.red);
    band(f,w,.422,.592,.09,m.granite);
    band(f,w,.766,.084,.115,m.coping);
    band(f,w,1.57,.091,.1,m.stone);
    for (const h of [1.98,2.44,2.903,3.367]) band(f,w,h,.036,.011,m.joint);
  }
  const cap = ring.slice(8,14).map(([x,z]) => xz(x+.008*(119-x),z-.008*(.643+z)));
  g.extrude({points:cap},4.899,.213,m.stone);
  for (const i of [13,14,15,16]) {
    const {side,w} = facet(ring[i],ring[(i+1)%ring.length]);
    const trim=mitred(ring,i);
    // Skirtings meet on the mitre. Keep recessed shop glazing parallel
    // to its own opening even at the short diagonal return.
    const f:Face=(x,y,z=0)=>Math.abs(Math.abs(x)-w/2)<1e-6 ? trim(x,y,z) : side(x,y,z);
    if (i===13) {
      sheet(f,0,9.075,0,w,17.988,m.red);
      band(f,w,.409,.612,.087,m.granite);
    } else if (i===14) {
      portal(f,w,47);
      sheet(f,0,11.534,0,w,13.068,m.red);
      for (const s of pair) box(f,s*(w/2-.409),12.967,.063,.262,7.453,.139,m.brick);
      for (const h of [9.306,16.633]) box(f,0,h,.046,w-.728,.147,.132,m.brick);
    } else if (i===15) {
      portal(f,w,48);
      upstairsReturn(f,w,15);
    } else {
      const bay = offset(f,-1.038), solid = offset(f,(w-2.076)/2);
      portal(bay,w-2.076,49,false,.562,.546);
      upstairsReturn(bay,w-2.076,16);
      sheet(solid,0,9.075,0,2.076,17.988,m.red);
      band(solid,2.076,.413,.611,.092,m.granite);
      band(solid,2.076,1.581,.097,.13,m.stone);
      for (const h of [1.98,2.44,2.903,3.367]) band(solid,2.076,h,.037,.021,m.joint);
    }
    strings(trim,w);
  }
  function upstairsReturn(f: Face, w: number, i: number) {
    for (const k of [0,1,2]) sash(f,w,k,i,i===15 ? .661 : .419);
  }
  // Two preserved western chimney stacks, stepped red brick shoulders
  // and dark inset flues. Neither stands on the neighbouring new wing.
  for (const [u,z,w,h] of [[119.694,-6.844,2.035,21.91],[120.136,-13.169,2.617,22.12]]) {
    const f=site.plane(u,z,-Math.PI/2);
    uplight(f,new THREE.BoxGeometry(w,h-17.411,1.114).translate(0,(h+17.411)/2,0),18.322,.598);
    for (const s of pair) box(f,s*(w/2-.094),h-1.812,.573,.177,3.551,.151,m.brick);
    box(f,0,h-.708,0,w+.152,.154,1.291,m.stone);
    box(f,0,h-.535,0,w+.209,.199,1.368,m.reveal);
    box(f,0,h-.275,0,w+.3,.321,1.455,m.brick);
    box(f,0,h-.052,0,w+.442,.13,1.531,m.red);
    for (const k of [-1,0,1]) box(f,k*w*.302,h+.019,0,w*.238,.019,.812,m.dark);
  }
}
