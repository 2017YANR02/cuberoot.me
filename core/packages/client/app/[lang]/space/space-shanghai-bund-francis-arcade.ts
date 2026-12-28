import { localFace, type Face, type Plan } from './space-shanghai-block';
import { aisle, arc, branch, crossing, half, indexes, nave, north, pier, pi, piers, ring, signs, south, spring, transom, walls, type Workshop } from './space-shanghai-bund-francis-kit';

function pilaster(k:Workshop,s:number,z:number,stair:boolean) {
  const { box,m }=k;
  const x=s*pier;
  if (!stair) box(m.cream,x,4.29,z,2.26,7.922,2.26);
  // The foot and impost stop on both sides of the stair doorway.
  for(const [y,h,w,mat] of [
    [.37,.241,2.383,m.grey],[.626,.118,2.331,m.trim],
    [5.037,.147,2.346,m.grey],[5.184,.123,2.443,m.trim],
    [5.309,.076,2.505,m.grey],[8.112,.262,2.378,m.trim],
    [8.374,.481,2.484,m.cream],[8.851,.105,2.543,m.grey],
    [8.951,.123,2.691,m.trim],
  ] as const) {
    if(stair && y<7) {
      box(mat,x-1.107,y+h/2,z,.235,h,w);
      for (const t of signs) box(mat,x-.42,y+h/2,z+t*1.126,1.163,h,.156);
      box(mat,x+1.039,y+h/2,z,.222,h,w-.008);
    } else box(mat,x,y+h/2,z,w,h,w);
  }
  const f=localFace(s*nave,z,s*pi/2);
  box(m.cream,0,4.536,.121,.563,7.383,.291,f);
  box(m.trim,0,.846,.152,.764,.137,.503,f);
  box(m.grey,0,.672,.112,.881,.199,.543,f);
  box(m.cream,0,.478,.157,.954,.232,.673,f);
  box(m.grey,0,7.821,.194,.675,.108,.387,f);
  box(m.trim,0,8.111,.181,.891,.305,.59,f);
  for(const s of signs) {
    const p=(r:number):Plan=>indexes(12).map(i=>{
      const a=1.21-.636*i,h=r-.0083*i;
      return [s*(.319+h*Math.cos(a)),8.019+h*Math.sin(a)];
    });
    k.band(m.grey,f,p(.129),p(.162),.466,.067);
  }
}

function relief(k:Workshop,f:Face,w:number,z:number,count:number) {
  const { m,panel,band }=k;
  const pitch=w/count;
  // Lotus petals and paired round coins are drawn as shallow stone
  // reliefs in the frieze between the projecting capitals.
  for(const i of indexes(count)) {
    const u=pitch*(i-(count-1)/2);
    for (const s of signs) {
      if(i%2===0) {
        const x=u+s*.103;
        band(m.trim,f,ring(x,8.551,.151,8),ring(x,8.551,.097,8),z,0,true);
        panel(m.grey,f,[[x-.042,8.551],[x,8.605],[x+.042,8.551],[x,8.497]],z+.003,0);
      } else {
        for (let j=0;j<2;j++) {
          const dx=pitch*(.163+.227*j)*s;
          const y=8.729-j*.112;
          panel(m.trim,f,[[u,8.372],[u+.612*dx,8.523-.066*j],[u+dx,y],[u+dx*.273,y-.045]],z+.008*j,0);
        }
      }
    }
  }
}

function arcadeBay(k:Workshop,s:number,a:number,b:number) {
  const { box,panel,band,m }=k;
  const z=(a+b)/2;
  const f=localFace(s*pier,z,s*pi/2);
  const r=(b-a)/2-1.13;
  // Keep the gallery entrance over the stair clear up to the lintel.
  const upper=a===piers[4], sill=upper?7.514:transom;
  const outer=(d:number)=>arc(0,sill,r+d,transom+2.616-sill+d,16);
  const shape:Plan=[[-r,8.248],...outer(0),[r,8.248]];
  panel(m.cream,f,shape,-1.13,2.26);
  band(m.grey,f,outer(-.021),outer(.194),1.124,.076);
  band(m.trim,f,outer(.13),outer(.201),1.186,.059);
  band(m.trim,f,outer(.003),outer(.132),-1.219,.087);
  for (const [y,h,w,mat] of [
    [8.219,.079,2.439,m.trim],[8.286,.529,2.297,m.grey],[8.82,.096,2.42,m.trim],
    [8.912,.084,2.543,m.grey],[8.995,.123,2.627,m.trim],
  ] as const) box(mat,0,y+h/2,0,r*2+.102,h,w,f);
  relief(k,f,r*2-.239,1.179,Math.round(r*2/.687));
}

export function arcade(k:Workshop) {
  const { box,m,panel }=k;
  for (const s of signs) {
    for(const z of piers) pilaster(k,s,z,s===1 && z===piers[4]);
    for(const [a,b] of [[north-.527,piers[0]],[piers[0],piers[1]],[piers[2],piers[3]],
      [piers[3],piers[4]],[piers[4],south+.51]]) arcadeBay(k,s,a,b);
    for (const z of [crossing+branch,crossing-branch]) {
      const f=localFace(s*pier,z,z<crossing?0:pi);
      box(m.cream,0,4.624,.114,.58,7.022,.264,f);
      box(m.grey,0,.902,.113,.774,.295,.408,f);
      box(m.trim,0,8.036,.132,.826,.292,.415,f);
    }
    // The high barrel over each short arm starts beyond the transverse
    // pillars. Close the shoulder from the flat spring up to the barrel.
    const outer=half-walls;
    for(const t of signs) {
      const f=localFace(t*(outer+aisle)/2,crossing+s*branch,s<0?0:pi);
      const w=outer-aisle;
      box(m.trim,0,8.181,-.13,w,.142,.459,f);
      box(m.grey,0,8.553,-.16,w,.589,.358,f);
      box(m.trim,0,8.932,-.16,w,.213,.52,f);
      relief(k,f,w-.292,.046,8);
    }
    const f=localFace(s*nave,crossing,s*pi/2);
    const bb=arc(0,spring,branch,3.9,24);
    panel(m.cream,f,[[-branch,13.22],...bb,[branch,13.22]],-.064,.076);
    k.band(m.grey,f,arc(0,spring,branch-.103,3.824,24),bb,.017,.113);
  }
  // End elevations terminate flush with the nave vault.
  box(m.trim,0,8.527,north+.724,2*nave,.167,.199);
  box(m.grey,0,8.831,north+.772,2*nave+.029,.111,.232);
  box(m.trim,0,8.711,south-.766,2*nave,.195,.238);
  box(m.cream,0,8.928,south-.801,2*nave+.023,.209,.274);
}
