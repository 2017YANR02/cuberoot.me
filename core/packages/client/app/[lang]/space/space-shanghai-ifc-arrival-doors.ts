import { front, length, type Face } from './space-shanghai-block';
import { box, collar, floor, pair, sheet, shift, type Arrival } from './space-shanghai-ifc-arrival-kit';

// The shell patch removes only the four two-triangle opaque panels on
// these faces. All original joints, sloping apron edges, head rails and
// canopy posts remain, including the different offsets of the two entries.
export function arrivalDoors(k: Arrival) {
  const { base, glassLine, m } = k;
  for (const i of [3,4,5,6]) {
    const a = glassLine[i], b = glassLine[i+1];
    const f=front(b,a), w=length(a,b), n=Math.round(w/1.51);
    const inner=f(0,0), edge=front(base[i+1],base[i]), outer=edge(0,0);
    const axis=f(1,0), normal=f(0,0,1);
    const offset=(outer[0]-inner[0])*(axis[0]-inner[0])+(outer[2]-inner[2])*(axis[2]-inner[2]);
    const back=(inner[0]-outer[0])*(normal[0]-inner[0])+(inner[2]-outer[2])*(normal[2]-inner[2]);
    const hasDoor=i===3 || i===6;
    const cuts = Array.from({length:n+1}, (_,j)=>w*(j/n-.5));
    if (hasDoor) cuts.push(offset-4.03,offset+4.03);
    cuts.sort((l,r)=>l-r);
    for (let j=1;j<cuts.length;j++) {
      const u=(cuts[j-1]+cuts[j])/2;
      const y=hasDoor && Math.abs(u-offset)<4.03 ? 3.449 : .16;
      sheet(m.glass,f,u,(9.274+y)/2,0,cuts[j]-cuts[j-1],9.274-y);
    }
    // Tuck the suspended ceiling behind the clerestory. The old deck
    // begins above it and the original bronze head remains outside.
    box(m.white,f,0,8.967,-.112,w-.129,.61,.178);
    box(m.smoke,f,0,8.64,-.084,w-.112,.046,.138);
    // Cast spider fittings on the room side of the mullions.
    for (let j=1;j<n;j++) {
      const u=w*(j/n-.5);
      for (const h of [3.81,6.48]) {
        for (const s of pair) {
          m.nickel.strut(f(u-.125,h+s*.112,-.036),f(u+.125,h-s*.112,-.036),.024,5);
        }
        box(m.smoke,f,u,h,-.032,.083,.087,.084);
      }
    }
    if (hasDoor) lock(k,edge,back,i===3);
  }
}

function lock(k: Arrival, f: Face, back: number, east: boolean) {
  const { m } = k;
  const grade = (east ? .094 : .072) + .005;
  const landing = back-.152, front = .768;
  const wide = 4.171;
  // Mesh the sill with the apron and the finish floor. Never use a glass
  // panel at the walking height of a bypass door, even as a reflection.
  m.stone.quad(f(-wide,floor,landing),f(-wide,grade,front),f(wide,grade,front),f(wide,floor,landing));
  for (const s of pair) {
    const sill=wide*s;
    const a=f(sill,grade,front), b=f(sill,floor,landing), c=f(sill,grade,landing);
    if (s>0) m.stone.triangle(a,c,b); else m.stone.triangle(a,b,c);
    box(m.nickel,f,4.056*s,1.814,(back+.42)/2,.083,3.37,.42-back);
    sheet(m.glass,shift(f,s*4.107,(back+.42)/2,s*Math.PI/2),0,1.827,0,.42-back,3.356);
    // Heads to the new inner drum and two full-height glazed side returns.
    sheet(m.glass,shift(f,s*4.052,back-1.426,s*Math.PI/2),0,1.801,0,2.849,3.184);
    box(m.smoke,f,s*4.053,1.788,back-2.835,.081,3.185,.081);
    box(m.nickel,f,s*4.059,.314,back-1.445,.088,.127,2.881);
    box(m.nickel,f,s*4.056,3.292,back-1.464,.092,.081,2.926);
    // Park both glass leaves just off the side, outside the walking line.
    const leaf=shift(f,s*3.969,back-2.856,s*1.507);
    const u=-s*.581;
    sheet(m.glass,leaf,u,1.685,0,1.162,2.888);
    for (const h of [.287,3.089]) box(m.nickel,leaf,u,h,0,1.166,.078,.063);
    for (const x of [0,2*u]) box(m.nickel,leaf,x,1.694,0,.042,2.81,.058);
    box(m.smoke,leaf,u,1.298,-.026,1.129,.035,.023);
    for (const h of [.974,1.699]) {
      box(m.nickel,leaf,u*1.84,h,.073,.037,.039,.151);
    }
    m.nickel.strut(leaf(u*1.84,.901,.147),leaf(u*1.84,1.788,.147),.033,7);
    box(m.nickel,f,s*2.678,1.771,back-2.847,.068,3.113,.087);
    sheet(m.glass,f,s*2.596,1.693,back-2.838,.11,2.88);
    box(m.nickel,f,s*2.678,1.812,back,.077,3.201,.093);
    for(const d of [-.31,-2.555]) {
      collar(m.black,f,3.333*s,3.198,back+d,.124,.055);
      collar(m.light,f,3.333*s,3.169,back+d,.083,.018);
    }
    drum(k,shift(f,s*1.323,back-1.436),s);
  }
  const end=back-3.456;
  box(m.mat,f,0,.216,(landing+end)/2,8.228,.014,landing-end);
  for (let j=0;j<24;j++) {
    box(m.shadow,f,0,.225,end+.124+j*.126,8.064,.004,.023);
  }
  for(const d of [landing,end]) box(m.nickel,f,0,.222,d,8.293,.014,.042);
  // The canopy already exists. This is its internal stainless lintel,
  // extending to the rear of the all-glass vestibule.
  box(m.smoke,f,0,3.39,back-1.377,8.224,.341,3.046);
  box(m.nickel,f,0,3.511,back-1.432,8.279,.104,3.044);
  for (const d of [back-2.918,back+.169]) box(m.nickel,f,0,3.283,d,8.198,.117,.095);
  box(m.nickel,f,0,1.784,back-2.859,.113,3.138,.087);
  for (const s of pair) {
    sheet(m.glass,f,s*2.025,3.167,back-2.84,3.933,.158);
    sheet(m.glass,shift(f,s*1.353,back-1.406,Math.PI/2),0,3.161,.011,2.879,.11);
  }
  if (east) address(k,f);
}

function drum({m}: Arrival, f: Face, s: number) {
  const r=1.251;
  for(const side of pair) {
    const p=(a: number,y: number)=>f(side*r*Math.cos(a),y,r*Math.sin(a));
    // Bent laminated side panels leave opposing real openings.
    for (let j=0;j<12;j++) {
      const a=(j-6)*.136, b=a+.136;
      m.glass.quad(p(a,.254),p(a,3.116),p(b,3.116),p(b,.254));
      for (const y of [.282,3.084]) m.nickel.strut(p(a,y),p(b,y),.045,4,.076);
    }
    for(const a of [-.816,0,.816]) m.nickel.strut(p(a,.24),p(a,3.125),.037,6);
  }
  collar(m.smoke,f,0,3.142,0,1.291,.174,32);
  collar(m.nickel,f,0,3.036,0,1.284,.052,32);
  collar(m.black,f,0,3.002,0,.22,.047);
  collar(m.nickel,f,0,1.608,0,.063,2.801,12);
  for(let j=0;j<3;j++) {
    const leaf=shift(f,0,0,j*2*Math.PI/3+s*.274);
    sheet(m.glass,leaf,.633,1.625,0,1.152,2.721);
    for(const y of [.312,2.937,1.216]) box(m.nickel,leaf,.643,y,0,1.169,y===1.216?.036:.071,.036);
    box(m.black,leaf,1.209,1.612,0,.032,2.723,.031);
  }
}

function address(k: Arrival, f: Face) {
  const { m, sign } = k;
  box(m.nickel,f,0,3.378,.65,8.891,.411,.14);
  box(m.light,f,0,3.378,.729,8.809,.361,.036);
  sign(f,-.941,3.375,.749,'TWO INTERNATIONAL FINANCE CENTRE',6.067,.197,m.black);
  sign(f,2.878,3.375,.749,'国金中心二',1.188,.201,m.black);
  // The last cast character on the lightbox is absent from sign-font.
  // Model the thin strokes individually without changing the shared font.
  const stamp=shift(f,3.606,.751);
  const stroke=(u:number,v:number,x:number,y:number) => {
    m.black.strut(stamp(u,3.375+v),stamp(x,3.375+y),.012,4);
  };
  for (const x of [-.08,-.022]) stroke(x,.104,x,-.045);
  for (const y of [.068,-.05]) stroke(-.103,y,.002,y);
  for (const y of [.033,-.004]) stroke(-.077,y,-.019,y);
  stroke(-.067,-.061,-.097,-.097); stroke(-.04,-.061,-.012,-.092);
  stroke(.031,.09,.028,-.036); stroke(.028,-.036,.008,-.098);
  stroke(.026,.094,.093,.094); stroke(.09,.094,.09,-.094);
  for(const y of [.033,-.023]) stroke(.03,y,.087,y);
  stroke(.09,-.094,.066,-.094);
}
