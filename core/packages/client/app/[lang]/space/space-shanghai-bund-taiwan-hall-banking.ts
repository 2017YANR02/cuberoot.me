import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { at, axis, both, counter, gallery, grid, pitch, tau, turn, type Hall } from './space-shanghai-bund-taiwan-hall-kit';

// Closed bronze display door exposed by the 2025 conservation work. All
// fittings are shallow surface reliefs on the public side of this wall.
function vault(k: Hall) {
  const { m, panel, sheet, disc, bar } = k;
  const f = at(axis[4], 12.932, Math.PI);
  const centre = .013;
  panel(f, 0, 1.994, -.463, 4.91, 3.988, .924, m.marble);
  for (const s of both) {
    panel(f, s * 2.328, 1.928, 1.536, .147, 3.856, 3.16, m.marble);
    panel(f, s * 2.24, .107, 1.55, .052, .213, 3.077, m.nero);
  }
  panel(f, 0, .105, .033, 4.652, .211, .069, m.nero);
  panel(f, 0, 1.152, .085, 3.323, 2.304, .164, m.bronze);
  for (const s of both) {
    panel(f, s * 1.05, 1.151, .169, .976, 2.03, .031, m.rim);
    panel(f, s * 1.05, 1.152, .191, .951, 2.006, .023, m.bronze);
    for (let i = 0; i < 6; i++) {
      disc(f, s * 1.59, .159 + i * .396, .191, .039, m.rim, 10, .027);
      disc(f, s * 1.59, .159 + i * .396, .195, .027, m.bronze, 8);
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * .366;
    disc(f, x, 2.229, .191, .04, m.rim, 10, .028);
    disc(f, x, 2.229, .198, .03, m.bronze, 8);
  }
  panel(f, 0, 1.105, .189, 1.198, 2.195, .066, m.rim);
  panel(f, centre, 1.096, .242, 1.107, 2.118, .107, m.bronze);
  panel(f, .333, 1.151, .356, .172, 1.889, .117, m.rim);
  panel(f, .315, 1.147, .386, .139, 1.877, .092, m.bronze);
  for (const s of both) {
    const y = 1.149 + s * .828;
    panel(f, .353, y, .368, .582, .194, .117, m.bronze);
    panel(f, .582, y, .321, .133, .265, .289, m.rim);
    panel(f, .579, y, .447, .093, .218, .063, m.bronze);
    for (const v of [.231, .931]) disc(f, s * .465, 1.103 + s * v, .332, .019, m.gold, 8, .036);
    for (const t of both) {
      const x = t * .467;
      const v = 1.137 + s * .464;
      panel(f, x, v, .317, .278, .069, .059, m.rim);
      bar(f(x, v-.102, .361), f(x,v+.102,.361), .056, m.gold, 8);
      disc(f,x,v,.406,.041,m.bronze,9,.069);
    }
  }
  for (const s of both) {
    const y = 1.123 + s * .37;
    panel(f,-.086,y,.345,.684,.047,.081,m.rim);
    disc(f,-.242,y,.421,.084,m.bronze,14,.104);
  }
  disc(f,-.237,1.109,.379,.162,m.rim,20,.093);
  disc(f,-.237,1.109,.437,.142,m.gold,20,.061);
  disc(f,-.237,1.109,.455,.109,m.bronze,19,.022);
  disc(f,-.237,1.109,.49,.036,m.rim,12,.048);
  for (let i=0; i<16; ++i) {
    const a=tau*i/16;
    disc(f,-.237+.123*Math.cos(a),1.109+.123*Math.sin(a),.441,.007,m.rim,6);
  }
  // The dark return-air panel above the exhibit uses a diagonal metal mesh.
  sheet(f,0,3.63,.014,4.498,.28,m.rim);
  for (let i=0;i<36;i++) for (const s of both) {
    const x=(i-17.5)*.12;
    const y=3.63;
    k.parts(m.bronze).quad(f(x-.084,y-s*.118,.021), f(x-.072,y-s*.118,.021),
      f(x+.084,y+s*.118,.021), f(x+.072,y+s*.118,.021));
  }
  const plaque = at(grid[4], gallery-.3, Math.PI);
  sheet(plaque,0,1.839,.009,.432,.221,m.frost);
  sheet(plaque,0,1.749,.012,.429,.036,m.leaf);
  disc(plaque,-.129,1.866,.012,.044,m.leaf,16);
  disc(plaque,-.129,1.866,.015,.030,m.frost,16);
  disc(plaque,-.129,1.866,.018,.021,m.leaf,12);
  k.print(plaque,'存款保险',.043,1.862,.013,.204,.044,m.ebony);
}

export function bench(k: Hall, f: Face, x: number, base: number, z: number, count: number, width: number) {
  const { m, panel, parts } = k;
  const step = width / count;
  panel(f,x,base+.078,z,width-.059,.151,.67,m.ebony);
  // Two rounded, gently sloped upholstered cushions per seat with a dark seam.
  function pad(cx: number, y: number, d: number, w: number, h: number, depth: number, lean = 0) {
    let last: Vec3[] = [];
    for (const [rise, inset] of [[0,.038],[.043,.008],[h-.044,.009],[h,.047]]) {
      const rx=w/2-inset, rz=depth/2-inset;
      const row: Vec3[] = [];
      for (const [u,t] of [[-rx+.04,-rz],[rx-.04,-rz],[rx,-rz+.04],[rx,rz-.04],
        [rx-.04,rz],[-rx+.04,rz],[-rx,rz-.04],[-rx,-rz+.04]]) row.push(f(cx+u,y+rise,d+t-rise*lean));
      if (last.length) for (let i=0;i<8;i++) {
        const n=(i+1)%8;
        parts(m.linen).quad(last[i],row[i],row[n],last[n]);
      }
      last=row;
    }
    for (let j=1;j<7;j++) parts(m.linen).triangle(last[0],last[j+1],last[j]);
  }
  for (let i=0;i<count;i++) {
    const u=x+(i+(1-count)/2)*step;
    pad(u,base+.122,z,step-.012,.329,.827);
    pad(u,base+.419,z-.274,step-.016,.366,.249,.189);
  }
}

function stool(k: Hall, f: Face, x: number, z: number) {
  const { m, spin, bar } = k;
  const [u,,v] = f(x,0,z);
  spin(u,0,v,[[.204,.002],[.209,.035],[.099,.067],[.042,.136],[.029,.194],[.027,.671],
    [.106,.712],[.163,.713]],m.steel,10);
  spin(u,0,v,[[.123,.69],[.207,.706],[.227,.749],[.211,.792],[.017,.799]],m.hide,10);
  bar(f(x-.158,.293,z), f(x+.158,.293,z),.022,m.steel,5);
  for (const s of both) bar(f(x+s*.143,.293,z),f(x,.417,z),.017,m.steel);
}

export function monitor(k: Hall, f: Face, x: number, y: number, z: number, keyboard = true) {
  const { m, panel, sheet } = k;
  panel(f,x,y+.017,z,.317,.028,.194,m.ebony);
  panel(f,x,y+.136,z,.067,.222,.059,m.ebony);
  panel(f,x,y+.302,z+.051,.506,.306,.054,m.ebony);
  sheet(f,x,y+.309,z+.081,.474,.264,m.screen);
  sheet(f,x+.204,y+.165,z+.081,.013,.008,m.opal);
  if (keyboard) {
    panel(f,x,y+.019,z+.299,.382,.033,.155,m.ebony);
    for (let i=0;i<5;i++) panel(f,x,y+.038,z+.24+i*.028,.351,.009,.02,m.hide);
    panel(f,x-.274,y+.019,z+.309,.064,.04,.107,m.hide);
  }
}

function teller(k: Hall) {
  const { m, panel, sheet, print, disc } = k;
  const f = at(axis[5], gallery, Math.PI);
  const width = pitch-.569;
  panel(f,0,1.966,-2.967,width+.304,3.938,.166,m.marble);
  panel(f,0,.526,.006,width,1.052,.575,m.nero);
  panel(f,0,1.079,.232,width,.096,.461,m.nero);
  panel(f,0,1.03,-.676,width,.086,.878,m.walnut);
  for (const s of both) panel(f,s*(width/2-.067),.512,-.758,.109,1.024,.634,m.walnut);
  panel(f,0,3.178,0,width,.927,.263,m.marble);
  panel(f,0,2.779,.126,width,.407,.171,m.bronze);
  panel(f,0,2.567,.171,width,.067,.132,m.rim);
  for (let i=0; i<3; ++i) {
    const x=(i-1)*width/3;
    const w=width/3;
    for (const s of both) panel(f,x+s*(w/2-.021),1.827,.17,.055,1.414,.125,m.rim);
    sheet(f,x,1.823,.16,w-.061,1.371,m.clear);
    panel(f,x,1.11,.31,.466,.05,.284,m.steel);
    panel(f,x,1.142,.368,.379,.018,.145,m.rim);
    disc(f,x,1.706,.179,.094,m.bronze,14,.023);
    for (const j of [-1,0,1]) sheet(f,x,1.706+j*.028,.181,.105,.013,m.ebony);
    print(f,String(i+1),x-.373,2.787,.216,.112,.183,m.white);
    print(f,'Cash Service Window',x+.119,2.767,.218,.759,.067,m.white);
    monitor(k,turn(f,x,-.675,Math.PI),.306,1.073,0,false);
    stool(k,f,x,.798);
  }
  for (let i=0;i<3;i++) panel(f,0,3.493+i*.054,.142,width,.024,.046,m.rim);
}

function counters(k: Hall) {
  const { m, box, sheet } = k;
  const sign = at(0,counter+.317,0);
  const width = pitch-.573;
  for (let i = 0; i < axis.length; i++) {
    const x=axis[i];
    const mat=i<3 ? m.nero : m.verde;
    box(x,.517,counter-.224,width,1.036,.764,mat);
    box(x,1.043,counter-.123,width+.02,.122,.908,m.nero);
    box(x,.969,counter+.169,width-.206,.031,.03,m.opal);
    box(x,.046,counter+.169,width,.082,.029,m.ebony);
    for (const s of both) sheet(sign,x,.537+s*.142,-.157,width-.244,.009,m.rim);
    for (const s of both) {
      box(x+s*1.127,.741,counter-1.005,2.16,.069,.918,m.marble);
      for (const t of both) box(x+s*1.127+t*.906,.36,counter-1.015,.108,.724,.731,m.walnut);
      monitor(k,at(x+s*1.12,counter-1.097,Math.PI),0,.776,-.269,false);
    }
    if (i<3) {
      for (const s of both) {
        const u=x+s*1.114;
        box(u,1.323,counter-.193,2.202,.447,.036,m.frost);
        box(u,1.561,counter-.193,2.223,.038,.059,m.steel);
        box(u+s*1.102,1.327,counter-.193,.028,.493,.052,m.rim);
      }
      box(x,1.329,counter-.461,.045,.508,.675,m.steel);
      k.print(sign,String(3-i),x-1.68,1.333,-.49,.112,.179,m.rim);
      k.print(sign,'CHINA MERCHANTS BANK',x-1.121,1.324,-.49,.853,.068,m.ebony);
    } else {
      for (const offset of [-1.47, 0, 1.47]) stool(k,sign,x+offset,.512);
    }
  }
  for (const x of [grid[0]-.436,grid[6]+.037]) {
    box(x,.519,4.56,.711,1.038,1.345,m.nero);
    box(x,1.057,4.56,.74,.077,1.417,m.nero);
  }
  const u = grid[3]+.082, v = grid[6]-.14, z = 7.15;
  k.parts(m.bronze).quad([u,.002,z], [u,.002,z+.035], [v,.002,z+.035], [v,.002,z]);
}

function machines(k: Hall) {
  const { m, panel, sheet } = k;
  const f = at(axis[2],12.122,Math.PI);
  for (let i=0;i<3;i++) {
    const x=(i-1)*1.087;
    const mat=i===2 ? m.ebony : i ? m.steel : m.frost;
    panel(f,x,.128,0,.716,.254,.658,m.ebony);
    panel(f,x,.69,0,.766,1.089,.714,mat);
    panel(f,x,.978,.41,.734,.093,.246,m.steel);
    panel(f,x,.692,.369,.533,.503,.019,m.frost);
    panel(f,x,1.384,-.09,.754,.498,.508,mat);
    panel(f,x,1.347,.179,.606,.42,.046,m.rim);
    sheet(f,x,1.347,.207,.544,.356,m.screen);
    for (const v of [1.289,1.344,1.399]) sheet(f,x-.047,v,.209,.332,.013,m.frost);
    panel(f,x,.853,.379,.341,.047,.019,m.rim);
    panel(f,x,1.041,.411,.266,.046,.177,m.ebony);
  }
  bench(k,at(axis[3],10.549,Math.PI),0,0,0,4,3.212);
}

function screens(k: Hall) {
  const { m, panel, sheet } = k;
  for (const x of [axis[0],axis[1]]) {
    const f=at(x,11.679,Math.PI);
    panel(f,0,1.973,-.048,pitch-.093,3.949,.225,m.marble);
    panel(f,0,.121,.074,pitch-.073,.241,.151,m.nero);
    for (const i of [-1,0,1]) {
      const u=i*1.497;
      for (const [v,h] of [[1.264,1.821],[2.994,.788]]) {
        panel(f,u,v,.088,1.039,h,.089,m.nero);
        sheet(f,u,v,.138,.973,h-.061,m.screen);
        for (let j=-5;j<=5;j++) sheet(f,u+j*.081,v,.143,.018,h-.059,m.ebony);
        const count=Math.floor(h/.1);
        for (let j=1;j<count;j++) sheet(f,u,v+h*(j/count-.5),.147,.973,.011,m.rim);
      }
      panel(f,u,2.267,.099,1.239,.076,.137,m.relief);
    }
  }
}

export function banking(k: Hall) {
  vault(k);
  counters(k);
  screens(k);
  teller(k);
  machines(k);
}
