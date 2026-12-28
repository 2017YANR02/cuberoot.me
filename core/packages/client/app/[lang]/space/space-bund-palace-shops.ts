import { length, type Face, type Plan, type Point } from './space-shanghai-block';
import { annex, arc, axis, both, eastEnd, eastTower, line, north, rect, river, riverWidth, series, shift, side,
  span, westTower, type Aperture, type Mat, type Studio } from './space-bund-palace-kit';
import { bays, pediment, volute } from './space-bund-palace-elevations';
import { mainEntrance } from './space-bund-palace-entrance';

type Tenant = 'omega' | 'longines' | 'swatch';
function omega(k: Studio, f: Face, x: number, y: number, z: number, h: number, mat: Mat) {
  const contour=(r: number) => arc(x,y+.055*h,h*r,h*r,21,-1.046,Math.PI+1.046);
  k.skin(f,[...contour(.51),...contour(.398).reverse()],z,mat);
  for (const s of both) k.plane(f,x+s*.362*h,y-.421*h,y-.33*h,z+.002,.353*h,mat);
}

function mark(k: Studio, f: Face, brand: Tenant, x: number, y: number, z: number, w: number, color: Mat) {
  const { text, plane, skin, m }=k;
  if (brand==='omega') {
    omega(k,f,x,y+.114*w,z,.231*w,color);
    text(f,'OMEGA',x,y-.086*w,z,w,.177*w,color);
  } else if (brand==='swatch') {
    text(f,'swatch',x-.086*w,y,z,.811*w,.188*w,color);
    const a=x+w*.406, r=.079*w;
    plane(f,a,y-r,y+r,z,2*r,m.red);
    plane(f,a,y-r*.166,y+r*.166,z+.003,1.288*r,m.sign);
    plane(f,a,y-r*.641,y+r*.641,z+.006,.341*r,m.sign);
  } else {
    text(f,'LONGINES',x,y+.038*w,z,w,.121*w,color);
    for (const s of both) {
      for (let i=0; i<3; ++i) {
        const h=y-w*(.037+i*.014);
        const a=x+s*w*.031, b=x+s*w*(.222-i*.044);
        skin(f,[[a,h-.01*w],[a,h],[b,h],[b-s*.021*w,h-.01*w]],z,color);
      }
      skin(f,[[x-w*.034,y-w*(.058-s*.026)],[x+w*.034,y-w*(.058-s*.026)],[x,y-.058*w]],z+.003,color);
    }
  }
}

// Each shopfront has a revealed granite opening and a shallow cabinet behind
// plate glass. Only the plinths, watch graphics and display lights are modelled.
function timepiece(k: Studio, f: Face, x: number, y: number, z: number, r: number, seed: number) {
  const { m, oval, skin }=k;
  const light=seed!==5 && seed!==10;
  const ink=light?m.iron:m.linen;
  // The advertising image is a flat print behind the merchandise. Use
  // planar minute ticks so the dial reads at an angle, without tiny tubes.
  const radial=(dx: number,dy: number,from: number,to: number,w: number,d: number,mat: Mat)=>{
    const p=(u: number,t: number): [number,number]=>[x+r*(dx*u-dy*t),y+r*(dy*u+dx*t)];
    skin(f,[p(from,-w),p(from,w),p(to,w),p(to,-w)],z+d,mat);
  };
  oval(f,x,y,z,r*2.16,r*2.16,seed===10?m.red:m.brass,32);
  oval(f,x,y,z+.005,r*1.97,r*1.97,light?m.linen:m.iron,32);
  for (const i of series(12)) {
    const u=i*Math.PI/6;
    radial(Math.cos(u),Math.sin(u),i%3?.842:.755,.931,.024,.013,ink);
    for (const j of [1,2,3,4]) {
      const a=u+j*Math.PI/30;
      radial(Math.cos(a),Math.sin(a),.897,.935,.008,.013,ink);
    }
  }
  if (seed!==10) {
    omega(k,f,x,y+r*.497,z+.016,r*.15,ink);
    for (const s of both) {
      oval(f,x+s*r*.461,y,z+.011,r*.413,r*.413,m.brass,14);
      oval(f,x+s*r*.461,y,z+.015,r*.364,r*.364,light?m.show:m.carve,14);
      k.plane(f,x+s*r*.461,y,y+r*.168,z+.02,.013,m.pale);
    }
  }
  for (const s of both) {
    const u=s*.958+seed*.053, h=s<0?.568:.817;
    radial(Math.sin(u),Math.cos(u),-.112,h,.033,.027+s*.004,ink);
  }
  radial(-.667,-.745,-.067,.923,.011,.039,m.red);
  oval(f,x,y,z+.043,r*.156,r*.156,m.brass);
}

function boutique(k: Studio, face: Face, a: Aperture, brand: Tenant, seed: number, door: boolean, logo: boolean) {
  const { box, m, plane, skin }=k;
  const { x,w,lo,hi,rise=0 }=a, f=shift(face,x);
  const omegaShop=brand==='omega', metal=omegaShop?m.brass:m.iron;
  const glassZ=-.192, signY=rise?3.081:omegaShop?3.219:3.318, bottom=signY-.467;
  const back=shift(f,0,-.813), r=w/2;
  const backdrop=brand==='swatch'?m.pale:omegaShop?m.show:m.shadow;
  if (rise) skin(back,line({...a,x:0}),0,backdrop);
  else plane(back,0,lo,hi,0,w,backdrop);
  for (const s of both) {
    box(f,s*(r-.073),(hi+lo-rise)/2,-.249,.128,hi-lo-rise,.187,metal);
    box(f,s*(r-.202),(bottom+.443)/2,-.246,.033,bottom-.443,.074,m.brass);
  }
  const spring=hi-rise;
  const transom=signY+.496;
  for (const y of rise?[transom]:[transom,transom+.096,spring-.052]) {
    box(f,0,y,-.203,w-.145,.072,.098,metal);
  }
  for (const i of series(omegaShop?5:3)) {
    const u=(i+1)/(omegaShop?6:4);
    const top=spring+rise*Math.sqrt(1-(2*u-1)**2);
    const y=transom;
    box(f,w*(u-.5),(top+y)*.5,-.203,omegaShop?.098:.062,top-y,.113,metal);
  }
  if (rise) skin(f,arc(0,spring,w/2,rise,12),-.471,m.glass[0]);
  else plane(f,0,transom+.031,spring-.047,-.471,w-.18,m.glass[0]);
  if (logo) {
    box(f,0,signY,-.294,w-.161,.936,.138,m.shadow);
    mark(k,f,brand,0,signY-(omegaShop?.06:0),-.205,Math.min(w*.74,omegaShop?1.986:2.278),
      omegaShop?m.red:m.sign);
  } else {
    plane(f,0,bottom,transom,-.364,w-.21,m.glass[0]);
    for (const u of [-.233,0,.233]) box(f,u*w,(bottom+transom)*.5,-.211,.046,transom-bottom,.092,metal);
  }
  box(f,0,bottom-.056,-.229,w-.13,.105,.191,metal);
  if (door) {
    const dh=bottom+.07;
    box(f,0,-.065,-.228,w+.027,.129,1.224,m.carve);
    box(f,0,.012,-.434,w*.84,.023,.367,m.shadow);
    for (const s of both) {
      const u=s*(w*.205);
      plane(f,u,.018,bottom,-.688,w*.396,m.glass[0]);
      for (const j of both) box(f,u+j*(w*.195-.013),dh/2,-.585,.059,dh,.091,metal);
      for (const y of [.117,bottom-.095]) box(f,u,y,-.591,w*.396,.132,.093,metal);
      box(f,s*.135,1.313,-.49,.041,.87,.065,m.brass);
      for (const y of [.966,1.676]) box(f,s*.135,y,-.53,.044,.043,.133,m.brass);
    }
    for (const s of both) plane(f,s*w*.454,.04,bottom,-.465,w*.077,m.oak);
  } else {
    plane(f,0,lo+.044,bottom,glassZ+.008,w-.196,m.clear);
    box(f,0,.773,-.478,w-.118,.317,.589,m.iron);
    box(f,0,.948,-.471,w-.159,.048,.532,m.pale);
    box(f,0,.988,-.469,w-.207,.036,.492,m.lamp);
    box(f,0,bottom-.115,-.487,w-.053,.104,.456,m.lamp);
    const ad=logo && (omegaShop?seed===5||!!rise:seed===10);
    if (ad) {
      const px=rise?-.127:seed===5?.168:-.28;
      const cy=rise?1.814:1.896;
      box(f,px,cy,-.677,1.273,1.539,.067,omegaShop?m.show:m.carve);
      const strap=seed===10?m.red:seed===5?m.oak:m.iron;
      plane(f,px,cy-.757,cy+.746,-.638,.519,strap);
      for (const s of both) plane(f,px+s*.219,cy-.752,cy+.741,-.635,.018,m.brass);
      timepiece(k,f,px,cy,-.624,rise?.466:.524,seed);
    }
    for (const i of series(3)) {
      const px=(i-1)*w*.287;
      if (ad && Math.abs(px)<.325) continue;
      const h=.138+.073*((i+seed)%3);
      box(f,px,1.006+h*.5,-.408,.362,h,.249,m.linen);
      box(f,px,1.047+h,-.422,.143,.122,.126,m.iron);
      const rim=brand==='swatch' && i!==1?m.red:m.gold;
      k.oval(f,px,1.087+h,-.346,.129,.129,rim,10);
      k.oval(f,px,1.087+h,-.34,.097,.097,(seed+i)%2?m.iron:m.linen,10);
      plane(f,px,1.085+h,1.122+h,-.334,.008,m.brass);
    }
    if (!ad) {
      const thread=brand==='swatch'?m.red:m.brass;
      for (const s of both) for (const u of [.162,.277,.392]) {
        plane(f,s*u*w,1.24,2.622,-.718,.018,thread);
      }
      mark(k,f,brand,0,2.101,-.687,.924,omegaShop?m.pale:brand==='swatch'?m.iron:m.sign);
    }
    box(f,0,lo-.045,.011,w+.186,.156,.266,m.carve);
  }
}

export function keystones(k: Studio, f: Face, a: Aperture, z: number, outer: number) {
  const { m, skin }=k;
  const { x,w,hi,rise=0 }=a;
  const y=hi-rise, n=w<1.5?5:7;
  const radius=w/2;
  const q=(i: number) => {
    const u=Math.PI*i/n;
    return [x-radius*Math.cos(u),y+rise*Math.sin(u)] as const;
  };
  for (const i of series(n)) {
    const [l,b]=q(i), [r,c]=q(i+1);
    const u=(i/n-.5)*outer*2, v=((i+1)/n-.5)*outer*2;
    const y0=hi+(i===0?.329:.627), y1=hi+(i===n-1?.329:.627);
    const shape: Plan=[[l+.011,b-.015],[x+u+.018,y0],[x+v-.018,y1],[r-.011,c-.015]];
    skin(f,shape,z,m.carve,[],.038,true);
  }
}

function cornerDisplay(k: Studio, f: Face, w: number, i: number, west: boolean) {
  const { skin, box, plane, m }=k;
  const a={x:0,w:Math.min(w*.465,1.11),lo:.689,hi:3.99,rise:.504};
  skin(f,rect(0,w,-.713,6.002),0,m.ashlar,[line(a)],.347);
  keystones(k,f,a,.041,Math.min(w*.47,1.288));
  const display=west?m.show:m.carve;
  skin(f,line(a),-.319,m.shadow);
  plane(f,0,.766,3.11,-.278,a.w-.062,display);
  if (i===1 && !west) timepiece(k,f,.067,1.975,-.256,.389,i);
  else mark(k,f,west?'swatch':'omega',0,2.486,-.243,a.w*.622,west?m.sign:m.rebate);
  plane(f,0,.756,3.313,-.151,a.w-.054,m.clear);
  box(f,0,.626,.031,a.w+.306,.149,.196,m.carve);
  for (const x of [-.444,.444]) box(f,x*a.w,1.985,-.161,.045,2.588,.066,m.iron);
  if (west && i===1) {
    box(f,0,4.93,.048,w-.027,.716,.169,m.carve);
    mark(k,f,'swatch',0,4.898,.149,w*.868,m.shadow);
  }
}

// The river entrance belonged to the hotel before the Omega boutique. Its
// panelled double leaf and scroll cartouches are separate from the shop glass.
function omegaPortal(k: Studio, a: Aperture) {
  const { skin, m, box, oval, plane, text }=k;
  const f=shift(river,a.x), r=a.w/2, spring=a.hi-a.rise!;
  const arch={ ...a,x:0 };
  skin(f,line(arch),-.949,m.shadow);
  // Three risers from the pavement (-.10) to the bottom of the leaves
  // (+.175). Extend the top tread into the recessed timber threshold.
  const riser=.275/3;
  for (let i=0;i<3;++i) {
    const tread=i===2?.471:.284;
    box(f,0,-.1+(i+.5)*riser,.238-i*.284-tread*.5,a.w+.04,riser,tread,m.pale);
  }
  for (const s of both) {
    const u=s*r/2;
    box(f,u,1.405,-.801,r-.017,2.46,.178,m.oak);
    for (const y of [.829,2.001]) {
      box(f,u,y,-.702,r-.247,.913,.049,m.iron);
      box(f,u,y,-.667,r-.359,.817,.063,m.oak);
    }
    for (const i of series(7)) oval(f,s*.089,.35+i*.337,-.664,.041,.041,m.brass,8);
    for (const y of [.323,1.417,2.483]) {
      plane(f,u,y-.042,y+.042,-.655,.966,m.iron);
      for (const i of series(6)) oval(f,u+(i-2.5)*.155,y,-.651,.034,.034,m.brass,7);
    }
    box(f,s*.119,1.336,-.566,.046,.382,.144,m.brass);
    const x=s*1.779;
    box(f,x,1.262,.151,.996,2.785,.413,m.carve);
    box(f,x,.228,.243,1.026,.562,.315,m.pale);
    for (const y of [.558,2.112,2.516]) box(f,x,y,.221,1.108,.095,.409,m.pale);
    for (const i of series(11)) plane(f,x+(i-5)*.087,2.173,2.446,.368,.039,m.rebate);
    const panel=rect(x,.821,1.058,2.044);
    skin(f,panel,.369,m.ashlar,[rect(x,.749,1.094,2.007)],.04,true);
    oval(f,x,1.567,.376,.782,.888,m.pale,18);
    oval(f,x,1.567,.394,.484,.609,m.iron,18);
    mark(k,f,'omega',x,1.567,.399,.352,m.brass);
    for (const j of both) {
      for (const t of both) {
        volute(k,f,x+j*.284,1.567+t*.302,.427,.122,j*t,m.carve);
        volute(k,f,x+j*.12,1.567+t*.374,.398,.105,-j*t,m.pale);
      }
      oval(f,x+j*.327,1.567,.407,.077,.152,m.carve,8);
      skin(f,[[x+j*.323,1.495],[x+j*.374,1.596],[x+j*.435,1.564],[x+j*.35,1.409]],.427,m.pale);
    }
    box(f,x,3.535,.133,.452,1.969,.352,m.carve);
    for (let j=-3; j<=3; ++j) plane(f,x+j*.052,2.665,4.39,.318,.023,m.rebate);
    for (const y of [2.621,4.408,4.481,4.588]) box(f,x,y,.239,.612,.059,.393,m.pale);
  }
  skin(f,[[-2.23,2.47],[-2.23,4.72],[2.23,4.72],[2.23,2.47],
    ...arc(0,spring,r,a.rise!,18).reverse()],.105,m.carve,[],.121,true);
  for (const [i,t] of [.011,.099,.187].entries()) {
    const y=spring;
    const A=arc(0,y,r+t,a.rise!+t,18), B=arc(0,y,r+t+.088,a.rise!+t+.088,18);
    skin(f,[...A,...B.reverse()],.239+i*.059,i===0?m.pale:m.carve,[],.153,true);
  }
  skin(f,[[-.091,a.hi-.048],[-.239,4.689],[.239,4.689],[.091,a.hi-.048]],.456,m.pale,[],.221,true);
  for (const s of both) {
    box(f,s*.923,4.37,.126,1.126,.058,.103,m.pale);
    box(f,s*1.461,3.778,.126,.059,1.17,.109,m.pale);
    for (const i of series(5)) {
      const y=4.009+.119*i;
      skin(f,[[0,y-.094],[s*.126,y-.045],[s*(.091+.019*i),y+.099],[s*.044,y+.016]],.463+i*.006,m.carve);
    }
  }
  box(f,0,2.565,-.613,a.w,.165,.483,m.iron);
  skin(f,arc(0,2.682,1.109,1.076,16),-.828,m.oak);
  skin(f,[...arc(0,2.682,1.014,.957,16),...arc(0,2.682,.976,.92,16).reverse()],-.791,m.brass);
  oval(f,0,3.085,-.729,.519,.464,m.iron,16);
  oval(f,0,3.085,-.722,.414,.359,m.oak,16);
  for (const s of both) volute(k,f,s*.478,3.036,-.65,.226,s,m.brass);
  box(f,0,4.969,.139,4.527,.779,.351,m.carve);
  box(f,0,4.986,.335,2.759,.419,.059,m.ashlar);
  for (const y of [4.632,5.327]) box(f,0,y,.249,4.73,.104,.448,m.pale);
  for (const s of both) {
    omega(k,f,s*1.024,4.976,.391,.276,m.gold);
    oval(f,s*1.886,4.98,.381,.227,.227,m.iron,12);
    oval(f,s*1.539,4.98,.362,.235,.235,m.rebate,12);
    oval(f,s*1.539,4.98,.369,.179,.179,m.carve,12);
    volute(k,f,s*1.539,4.98,.38,.073,s,m.pale);
  }
  text(f,'OMEGA',0,4.977,.39,1.495,.222,m.gold,.018);
  pediment(k,f,0,5.378,.349,4.653,.907,'peak',m.carve);
  pediment(k,river,a.x,10.241,.212,3.571,.686,'scroll');
  for (const s of both) {
    for (const [u,y] of [[1.453,6.181],[1.59,10.326]]) {
      const x=s*u;
      box(f,x,y-.147,.137,.311,.445,.306,m.terra);
      box(f,x,y,.207,.392,.081,.487,m.carve);
      k.drum(f,x,.246,y+.024,y+.392,.154,m.brass,.104,7);
      k.drum(f,x,.246,y+.382,y+.537,.119,m.brass,.043,7);
      oval(f,x,y+.296,.384,.145,.139,m.rebate,9);
      oval(f,x,y+.312,.392,.092,.099,m.lamp,9);
    }
  }
  const plate=shift(river,-1.153);
  box(plate,0,1.654,.016,.48,.213,.049,m.pale);
  plane(plate,0,1.681,1.758,.047,.463,m.red);
  text(plate,'中山东一路',0,1.72,.052,.341,.048,m.sign);
  text(plate,'19',0,1.609,.052,.148,.087,m.iron);
}

export function storefronts(k: Studio) {
  const { m, skin, box, course }=k;
  const holes: Plan[]=[];
  const doors: Aperture[]=[];
  for (const [i,x] of bays.entries()) {
    const brand=i<6?'omega':i<8?'longines':'swatch';
    const door=[4,6,9].includes(i);
    const w=i<6?2.964:i<8?3.548:3.026;
    const a={x,w,lo:door?-.136:.546,hi:4.66};
    holes.push(line(a));
    if (door) doors.push(a);
    boutique(k,north,a,brand,i,door,i>=6 || [1,3,5].includes(i));
  }
  const porch=mainEntrance(k);
  holes.push(...porch.map(l=>line(l)));
  for (const l of porch.slice(1)) keystones(k,north,l,.041,1.17);
  doors.push(porch[0]);
  skin(north,rect(span*.5,span,-.713,6.002),0,m.ashlar,holes,.831,false,m.carve);
  const gate={x:2.11,w:2.405,lo:-.17,hi:3.928,rise:1.204};
  const shop={x:-3.16,w:3.146,lo:.588,hi:4.103,rise:.482};
  skin(river,rect(0,riverWidth,-.713,6.002),0,m.ashlar,[line(gate),line(shop)],.973,false,m.carve);
  keystones(k,river,shop,.046,2.37);
  boutique(k,river,shop,'omega',8,false,true);
  omegaPortal(k,gate);

  // Sweep a single granite plinth around each corner, terminating on the
  // actual jambs. Individual sill blocks would overlap at the angled joints.
  function foot(edge: Plan) {
    const profile: Plan=[[.056,-.539],[.056,.253],[.079,.266],[.079,.312],
      [.041,.318],[.041,.339],[.068,.348],[.068,.419],[-.008,.447]];
    course(edge,0,profile,m.carve,false);
    for (const s of both) {
      const i=s<0?0:edge.length-2, f=side(edge[i],edge[i+1]);
      const d=length(edge[i],edge[i+1])*.5;
      const cap: Face=(u,y,z=0)=>f(s*(d+z),y,-s*u);
      skin(cap,[[-.008,-.539],...profile].map(([z,y])=>[-s*z,y]),0,m.carve);
    }
  }
  const gateEdge=(s: number): Point=>{
    const [x,,z]=river(gate.x+s*(gate.w/2+.022),0);
    return [x+axis,z-8.5];
  };
  foot([eastEnd,gateEdge(-1)]);
  let edge: Plan=[gateEdge(1),...eastTower];
  for (const l of doors.sort((a,b)=>a.x-b.x)) {
    foot([...edge,[l.x-l.w/2-.022,0]]);
    edge=[[l.x+l.w/2+.022,0]];
  }
  foot([...edge,...westTower,annex[1]]);
  for (const tower of [eastTower,westTower]) {
    for (const [i,p] of tower.slice(1).entries()) {
      const f=side(tower[i],p), w=length(tower[i],p);
      cornerDisplay(k,f,w,i,tower===westTower);
    }
  }
  const end=side(annex[0],annex[1]), w=length(annex[0],annex[1]);
  const work={ x:.33,w:3.06,lo:.544,hi:4.033,rise:.491 };
  skin(end,rect(0,w,-.713,6.002),0,m.ashlar,[line(work)],.488);
  keystones(k,end,work,.045,2.324);
  skin(end,line(work),-.403,m.glass[0]);
  for (const x of [-.67,.33,1.33]) box(end,x,2.139,-.323,.085,3.171,.132,m.iron);
  course(annex,4.76,[[.01,-.089],[.073,-.052],[.073,.048],[.01,.089]],m.carve);
  // Stop the string course at the ornate doorway instead of passing it
  // through the corbel brackets or the glass canopy.
  for (const s of both) {
    const w=s===1?span-axis-5.139:axis-5.139;
    box(north,axis+s*(5.139+w*.5),4.771,.071,w,.112,.161,m.carve);
  }
}
