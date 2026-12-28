import { localFace, planPoint, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import { arch, at, indices, landingZ, line, lobby, pitch, portal, riser, second, sides, street, type Metropole } from './space-shanghai-bund-metropole-kit';
import type { Elevations } from './space-shanghai-bund-metropole-facade';
import { brand } from './space-shanghai-bund-metropole-signs';

function steps(k: Metropole) {
  const {m,box,g,jiangxi,fuzhou,deck}=k;
  const curb:Plan=[planPoint(jiangxi.f,-jiangxi.span/2,2.54),planPoint(jiangxi.f,jiangxi.span/2-.35,2.54),
    [-12.361,7.986],[-11.35,8.319],[-10.37,8.278],[-8.06,7.878],[-5.738,7.542],
    [-3.132,7.348],[0,7.287],[3.132,7.348],[5.738,7.542],[8.06,7.878],[10.36,8.121],
    [11.136,7.952],[11.771,7.619],planPoint(fuzhou.f,-fuzhou.span/2+.413,1.736),
    planPoint(fuzhou.f,fuzhou.span/2,1.736)];
  deck([...curb,...k.rear.slice().reverse()],street,m.paving);
  ribbon(g,curb.map(([x,z])=>[x,street,z]),curb.map(([x,z])=>[x,.002,z]),m.black);
  for (let j=1;j<curb.length;j++) {
    const a=curb[j-1],b=curb[j];
    k.bar(line,[a[0],.154,a[1]],[b[0],.154,b[1]],.119,m.granite);
  }
  // Two flights, interrupted by the full-width dark landing. Small
  // overlaps are below the visible nosing and keep the stair watertight.
  for (const j of indices(4)) {
    const front=2.465-.343*j;
    const w=7.371-.48*j;
    const level=street+(j+1)*riser;
    box(line,0,level-.079,(front+.309)/2,w,.158,front-.309,m.black);
    box(line,0,level-.023,front+.002,w+.017,.037,.027,m.roof);
  }
  for (const j of indices(5)) {
    const front=.494-j*.338, edge=landingZ-.007;
    const level=street+(j+5)*riser;
    box(line,0,level-.078,(front+edge)/2,4.446,.156,front-edge,m.black);
    box(line,0,level-.021,front+.001,4.419,.029,.029,m.roof);
  }
  for (const s of sides) {
    const x=3.943*s;
    cylPlant(k,line,x,street,2.146,.364);
  }
}

export function cylPlant(k: Metropole,f: Face,x: number,y: number,z: number,r: number) {
  const {m,cyl,oval}=k;
  k.contact(f,x,y,z,r*1.15,r*1.15);
  cyl(f,x,y+r*1.08,z,r*.949,r*.672,r*2.157,m.cream,8);
  cyl(f,x,y+r*2.176,z,r*.874,r*.871,r*.053,m.wood,8);
  cyl(f,x,y+r*2.443,z,r*.106,r*.148,r*.565,m.sash,7);
  oval(f,x,y+r*2.81,z,r*1.11,r*.803,r*1.09,m.leaf);
  for (const j of indices(7)) {
    const a=j*2.39996;
    oval(f,x+Math.cos(a)*r*.728,y+r*(2.85+.188*Math.cos(3*a)),z+r*.709*Math.sin(a),
      r*.473,r*.513,r*.408,m.leaf,6);
  }
}

// Two cast bronze lanterns, each with an octagonal basket and a tapered
// lower light. The sunburst in the soffit remains visible through the bays.
function basket(k: Metropole,x: number) {
  const {m,cyl,bar,lights}=k;
  const f=localFace(x,-.302,0);
  const y=4.027, a=.307;
  cyl(f,0,4.478,0,.021,.026,.287,m.steel,8);
  cyl(f,0,y+.035,0,a*.802,a*.874,.084,m.wick,8);
  cyl(f,0,y-.106,0,a*.848,.084,.221,m.glow,8);
  cyl(f,0,y-.031,0,a*.94,a*.895,.046,m.steel,8);
  cyl(f,0,y-.266,0,.063,.019,.134,m.brass,8);
  lights(f,0,y-.111,0);
  for (const j of indices(8)) {
    const t=j*Math.PI/4,u=Math.sin(t)*a,v=Math.cos(t)*a;
    bar(f,[0,y+.339,0],[u,y+.068,v],.02,m.steel);
    bar(f,[u,y+.068,v],[.915*u,y-.049,.915*v],.024,m.steel);
    bar(f,[.915*u,y-.049,.915*v],[0,y-.271,0],.019,m.steel);
    bar(f,[u,y+.068,v],[a*Math.sin(t+.7854),y+.068,a*Math.cos(t+.7854)],.023,m.steel);
  }
}

function vestibule(k: Metropole) {
  const {m,box,cyl,bar,plane}=k;
  const f=localFace(0,-1.442,0);
  box(f,0,4.182,-.034,4.522,.935,.219,m.wood);
  box(f,0,4.19,.089,4.149,.653,.083,m.glow);
  for (const j of indices(6)) {
    const x=(j-2.5)*.667;
    box(f,x,4.182,.139,.046,.648,.043,m.steel);
    for (const s of sides) bar(f,[x,4.182,.142],[x+s*.31,4.482,.142],.024,m.steel);
  }
  box(f,0,3.651,.089,4.524,.165,.332,m.wood);
  for (const j of indices(21)) box(f,(j-10)*.209,3.638,.261,.084,.082,.044,m.sash);
  for (const s of sides) {
    const x=1.548*s;
    box(f,2.151*s,2.563,0,.164,2.104,.264,m.wood);
    box(f,.933*s,2.581,.029,.139,2.133,.324,m.steel);
    box(f,x,1.733,0,1.123,.43,.183,m.wood);
    box(f,x,3.491,.016,1.146,.158,.205,m.sash);
    plane(f,x,2.672,0,1.124,1.508,m.glass);
    for (const r of sides) {
      box(f,x,2.679+r*.611,.036,1.112,.035,.041,m.brass);
      box(f,x+r*.397,2.675,.038,.034,1.476,.039,m.brass);
      for (const sign of sides) {
        const u=x+r*.485,v=2.672+sign*.68;
        for (const d of sides) bar(f,[u-.063,v-d*.059,.046],[u+.064,v+d*.061,.046],.018,m.sash);
      }
    }
  }
  // Side leaves folded open, with the curved sidelights left and right.
  // The central aisle stays clear all the way to the marble lift lobby.
  const rot=localFace(0,-2.077,0);
  for (const s of sides) k.contact(rot,s*.957,lobby,0,.183,1.337);
  cyl(rot,0,3.716,0,1.163,1.168,.258,m.wood,28);
  cyl(rot,0,3.579,0,1.151,1.154,.038,m.brass,28);
  cyl(rot,0,3.549,0,1.019,1.023,.032,m.cream,28);
  for (const s of sides) {
    const rim:Plan=indices(9).map(j=>[s*1.117*Math.cos((j-4)*.166),1.117*Math.sin((j-4)*.166)]);
    ribbon(k.g,rim.map(([x,z])=>rot(x,lobby+.022,z)),rim.map(([x,z])=>rot(x,3.563,z)),m.glass);
    for (const j of [0,4,8]) {
      const [x,z]=rim[j];
      box(rot,x,2.54,z,.071,2.068,.081,m.sash);
    }
    for (const j of indices(8)) for (const y of [lobby+.061,3.484]) {
      const [x,z]=rim[j],[u,v]=rim[j+1];
      bar(rot,[x,y,z],[u,y,v],.081,m.wood);
    }
    const leaf=at(rot,s*.831,0,s*Math.PI/2);
    box(leaf,0,2.527,0,1.271,1.958,.033,m.glass);
    for (const d of sides) {
      box(leaf,.624*d,2.533,0,.063,1.998,.105,m.wood);
      box(leaf,0,2.533+d*.948,.017,1.213,.083,.097,m.wood);
    }
    box(leaf,0,2.463,.094,1.165,.032,.053,m.brass);
    box(leaf,0,1.697,.036,1.193,.225,.055,m.sash);
  }
  for (const s of sides) {
    basket(k,s*1.469);
    box(line,s*2.164,4.632,-.449,.106,.071,1.794,m.brass);
  }
  box(line,0,4.672,-.443,4.36,.045,1.958,m.glow);
  for (const j of indices(11)) {
    const x=(j-5)*.389;
    for (const s of sides) bar(line,[x,4.639,.136],[x+s*.192,4.639,.421],.022,m.steel);
  }
}

function stoneDoors(k: Metropole) {
  const {m,box,relief,label,strap}=k;
  for (const s of sides) {
    const pier=localFace(2.97*s,portal,0);
    box(pier,0,2.346,-.144,1.532,4.692,.324,m.granite);
    box(pier,0,1.216,.048,1.536,2.429,.131,m.black);
    box(pier,0,1.593,.119,.87,1.691,.046,m.black);
    for (const d of sides) {
      box(pier,d*.464,1.593,.156,.053,1.698,.06,m.sash);
      for (const j of indices(3))
        box(pier,d*(.062+.069*j),2.458,.227-.02*j,.068,.874-.136*j,.154,m.steel);
    }
    box(pier,0,2.471,.252,.086,1.02,.18,m.sash);
    // Incised rosettes continue the inward curl of the upper capitals.
    for (const t of sides) for (const u of [.359,.591]) {
      const curl=indices(19).map((j):Point=>[t*(u+.0053*j*Math.cos(j*.493)),2.246+.0053*j*Math.sin(j*.493)]);
      for (let j=1;j<curl.length;j++) strap(pier,curl[j-1],curl[j],.149,.012,m.roof);
    }
    if (s===1) label(pier,'江西中路180号',0,1.734,.156,.58,.069,m.brass);
    else {
      label(pier,'Central Kiangsi Rd.',0,1.759,.156,.683,.055,m.brass);
      label(pier,'No. 180',0,1.678,.156,.256,.056,m.brass);
    }
    const shaft=localFace(.739*s,portal,0);
    box(shaft,0,1.598,-.094,.246,1.665,.338,m.black);
    box(shaft,0,3.578,-.088,.254,2.296,.301,m.granite);
    box(shaft,0,2.417,-.083,.267,.113,.35,m.black);
    box(line,s*2.235,2.726,-.469,.093,3.889,1.981,m.granite);
    box(line,s*2.217,1.609,-.487,.11,1.64,1.997,m.black);
  }
  for (const x of [-1.482,0,1.482]) for (const s of sides) {
    const f=localFace(x+s*.522,portal+.049,0);
    for (const j of indices(3)) box(f,s*.028*j,4.319-.119*j,-.086,.138-.027*j,.521+.232*j,.182,m.brass);
    relief(f,indices(12).map(i=>[.098*Math.cos(i*Math.PI/6),4.475+.098*Math.sin(i*Math.PI/6)]),.011,.031,m.brass);
    const spiral=indices(17).map((i):Point=>[.004*i*Math.sin(i*.49),4.476+.004*i*Math.cos(i*.49)]);
    for (let j=1;j<spiral.length;j++) strap(f,spiral[j-1],spiral[j],.046,.011,m.sash);
  }
  vestibule(k);
}

function marquee(k: Metropole) {
  const {m,box,bar,lights}=k;
  const f=localFace(0,portal,0);
  box(f,0,4.85,1.136,7.486,.245,2.393,m.sash);
  box(f,0,4.818,2.342,7.523,.316,.117,m.sash);
  box(f,0,4.977,1.147,7.572,.037,2.469,m.roof);
  for (const n of indices(8)) {
    for (const j of indices(2)) box(f,(n-3.5)*.906,4.716,.613+j*1.105,.826,.044,1.026,m.glow);
  }
  for (const s of sides) {
    for (const j of indices(3)) box(f,s*2.823,4.773+j*.086,2.405,1.693,.036,.028,m.brass);
    lights(f,1.672*s,4.485,1.274);
    for (const x of [s*.766,s*3.276]) {
      box(f,x,6.394,.042,.146,.185,.105,m.steel);
      bar(f,[x,6.395,.059],[x,4.974,2.141],.041,m.steel,true);
      box(f,x,4.992,2.142,.109,.167,.149,m.sash);
    }
  }
  brand(k,at(f,0,2.391),4.983,.523,false);
}

export function entry(k: Metropole,e: Elevations) {
  const {m,box,plane,strap}=k;
  steps(k);
  stoneDoors(k);
  marquee(k);
  const f=localFace(0,portal,0);
  const openings:Plan[]=[];
  for (const j of [-1,0,1]) {
    const x=j*1.47;
    openings.push(arch(x,5.273,1.196,7.611,.598));
    plane(f,x,6.476,-.214,1.216,2.433,m.window);
    for (const s of sides) {
      box(f,x+s*.574,6.164,-.191,.056,1.794,.061,m.steel);
      strap(f,[x,7.007],[x+s*.395,7.437],-.165,.039,m.steel);
    }
    box(f,x,7.014,-.159,1.196,.056,.059,m.steel);
    box(f,x,6.159,-.167,.043,1.751,.052,m.sash);
    box(f,x,5.466,-.122,1.186,.405,.079,m.sash);
  }
  e.screen(f,7.48,4.624,second+pitch+.267,openings,m.granite,.219,m.cream);
  for (const s of sides) {
    k.uplight(f,s*2.871,4.979,.006,1.586,3.07,m.granite);
    box(f,s*2.871,5.017,.14,.39,.072,.118,m.steel);
    box(f,s*2.871,5.059,.131,.305,.018,.083,m.glow);
  }
  box(f,0,8.262,.102,7.532,.426,.252,m.ornament);
  e.frieze(f,7.491,8.258,.235,.361);
  box(f,0,8.009,.09,7.556,.091,.298,m.fin);
  box(f,0,8.593,-.068,7.594,.105,.716,m.granite);
  for (const n of indices(6)) {
    const x=(n-2.5)*1.463;
    box(f,x,8.186,.174,.161,.767,.166,m.fin);
    box(f,x,8.227,.278,.072,1.131,.112,m.ornament);
    box(f,x,8.691,.113,.151,.164,.184,m.steel);
    box(f,x,8.804,.072,.167,.103,.164,m.letters);
  }
}
