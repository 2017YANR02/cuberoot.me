import { localFace, type Face } from './space-shanghai-block';
import { ceiling, pair, pi, type Kit } from './space-shanghai-bund03-kit';
import { gallerySouth } from './space-shanghai-bund03-cut';
import { riverWall } from './space-shanghai-bund03-shell';
import { print } from './space-shanghai-bund03-prints';

// Back-of-house doors and the short wall projecting north of the little
// store on the 2018 letting plan. No office or collection space is entered.
function leafPair(k: Kit, f: Face, w: number) {
  const { m, panel, rod } = k;
  const h=2.398;
  panel(m.iron,f,0,h/2,.025,w,h,.058);
  for (const s of pair) {
    panel(m.bone,f,s*(w/2+.043),h/2,.046,.088,h,.114);
    panel(m.chalk,f,s*w/4,h/2,.055,w/2-.013,h-.041,.055);
    panel(m.steel,f,s*.113,1.102,.091,.067,.361,.024);
    rod(m.steel,f(s*.113,1.241,.154),f(s*.113,.964,.154),.015);
    for (const y of [.983,1.228])
      rod(m.iron,f(s*.113,y,.098),f(s*.113,y,.154),.012);
    for (const y of [.174,1.089,h-.17])
      rod(m.steel,f(s*w/2,y,.089),f(s*w/2,y+.073,.089),.015);
  }
  panel(m.bone,f,0,h+.042,.046,w+.174,.086,.114);
  panel(m.steel,f,0,.008,.082,w-.008,.019,.161);
}

function rear(k: Kit) {
  const { m, box, panel }=k;
  for (const x of [5.924,20.485]) leafPair(k,localFace(x,gallerySouth,pi),1.637);
  const z=gallerySouth-1.423;
  const front=localFace(13.449,z,pi);
  box(m.chalk,13.449,ceiling/2,z+.075,9.354,ceiling,.15);
  panel(m.bone,front,0,.046,.011,9.354,.092,.029);
  for(const s of pair) {
    box(m.chalk,13.449+s*4.589,ceiling/2,z+.784,.176,ceiling,1.284);
    leafPair(k,localFace(13.449+s*4.677,z+.788,-s*pi/2),1.063);
  }
  // On the east return keep the door jamb between the end column and the
  // last public casement. The VIP room itself remains behind the partition.
  const near = 22.461, reach=riverWall(k.plan).wallX(near+.13)-24.79;
  const east=localFace(24.79+reach/2,near,pi);
  box(m.chalk,24.79+reach/2,ceiling/2,near+.061,reach,ceiling,.122);
  panel(m.bone,east,0,.051,.009,reach,.102,.027);
  box(m.chalk,24.867,ceiling/2,23.048,.154,ceiling,1);
  leafPair(k,localFace(24.79+reach-1.563,near,pi),1.431);
  print(k,front,-2.878,1.562,2.3,1.516,'tide',5);
  print(k,front,-.292,1.562,2.3,1.516,'tide',4);
  print(k,front,2.294,1.562,2.3,1.516,'tide',3);
  print(k,east,-2.503,1.591,2.563,1.894,'arc',4);
  print(k,east,1.452,1.563,1.226,2.052,'reed',3);
  print(k,east,3.217,1.563,1.226,2.052,'reed',6);
  print(k,east,4.982,1.563,1.226,2.052,'reed',8);
}

function hanging(k: Kit) {
  const { m, panel }=k;
  // Temporary freestanding white walls between the permanent piers.
  function wall(x:number,z:number,heading:number,width:number,h=3.082) {
    const cen=localFace(x,z,heading);
    const depth=.216;
    panel(m.iron,cen,0,.03,0,width-.06,.06,depth-.056);
    panel(m.chalk,cen,0,(h+.058)/2,0,width,h-.058,depth);
    const outward = (s:number) => {
      const [u,,v]=cen(0,0,s*depth/2);
      const face=localFace(u,v,heading+(s<0?pi:0));
      panel(m.bone,face,0,.09,.004,width-.015,.066,.018);
      return face;
    };
    return [outward(1),outward(-1)];
  }
  const [a,b]=wall(10.017,4.789,0,2.625);
  print(k,a,-.114,1.563,1.483,1.623,'arc',1);
  print(k,b,-.096,1.573,1.45,1.978,'reed',9);
  const [c,d]=wall(14.787,4.789,0,5.806,3.27);
  print(k,c,-.173,1.636,4.623,2.124,'estuary',7);
  for(let i=-1;i<=1;i++) print(k,d,i*1.573,1.608,1.233,2.19,'reed',i+3,i===1);
  const [e,f]=wall(22.515,4.462,-1.251,3.886,3.295);
  print(k,e,0,1.611,2.717,2.038,'tide',3);
  print(k,f,0,1.591,2.945,1.643,'estuary',10);
  const [h,l]=wall(21.147,9.426,0,5.803);
  print(k,h,-1.121,1.54,1.407,1.97,'reed',5);
  print(k,h,1.128,1.54,1.407,1.97,'reed',7);
  print(k,l,-.146,1.604,4.392,1.866,'estuary',2);
  const [i,j]=wall(31.76,16.906,pi/2,5.023,3.169);
  print(k,i,-.128,1.632,3.67,2.183,'estuary',5);
  print(k,j,-1.16,1.582,1.747,1.746,'arc',1);
  print(k,j,.946,1.582,1.747,1.746,'arc',2);
  const [o,p]=wall(28.706,5.05,-.217,2.317,2.948);
  print(k,o,0,1.555,1.377,1.484,'arc',4);
  print(k,p,0,1.555,1.365,1.93,'reed',4);
  const west=localFace(4.3465,23.534,-pi/2);
  print(k,west,2.119,1.623,2.326,1.617,'tide',6);
  print(k,west,6.569,1.585,3.156,1.986,'estuary',3);
  print(k,west,11.121,1.613,1.835,1.835,'arc',3);
  for (let i=0;i<3;i++) print(k,west,14.876+i*1.547,1.604,1.225,1.837,'reed',i+1,i===2);
}

// A lacquered metal loop on stone. Roll both edges of the plate around
// a small bevel. The brass bob is hung from the undercut at its crown.
function loop({ m, disc, quad, rod, ball }: Kit) {
  const x=16.148,z=11.978, f=localFace(x,z,1.244);
  disc(m.iron,[x,.041,z],.866,.082,.866,36);
  disc(m.basalt,[x,.145,z],.895,.133,.896,36);
  disc(m.marble,[x,.257,z],.909,.093,.9,36);
  const steps=60;
  const bands = [[1,.068],[.985,.092],[.754,.092],[.733,.069],[.733,-.069],[.754,-.092],
    [.985,-.092],[1,-.068]] as const;
  const materials = [m.brass,m.vermilion,m.vermilion,m.dark,m.vermilion,m.vermilion,m.brass,m.vermilion];
  const pt = (i:number,j:number) => {
    const a=2*pi*i/steps, [r,v]=bands[j];
    const s=Math.sin(a), c=Math.cos(a);
    const u=.856*r*s-.182*(1-c)+.136*s*s;
    const h=.298+1.198*(1-c*r);
    return f(u,h,v+.242*s+.023*Math.cos(3*a));
  };
  for (let i=0;i<steps;++i) for(let j=0;j<bands.length;j++) {
    const t=(j+1)%bands.length;
    quad(materials[j],pt(i,j),pt(i+1,j),pt(i+1,t),pt(i,t));
  }
  const thread = (y:number) => f(-.338,y,-.021);
  rod(m.iron,thread(2.403),thread(1.696),.006,6);
  ball(m.brass,thread(1.492),[.231,.229,.231],20);
  disc(m.black,thread(1.722),.037,.025,.03,10);
  for(const s of pair) rod(m.iron,f(s*.106,.3,s*.034),f(s*.106,.414,s*.034),.029,8);
}

// The rounded ends and inset underframes let the concrete continue under
// the seats. Leave a generous clear path along both rows of columns.
function benches({ m, rounded, rod, box }: Kit) {
  for (const [x,z] of [[13.904,9.465],[28.351,14.078],[34.337,18.622]]) {
    const length=x<20?2.7:1.804;
    rounded(m.iron,[x,.403,z],[length,.116,.649],.054);
    rounded(m.basalt,[x,.436,z],[length-.022,.094,.638],.043);
    box(m.dark,x,.329,z,length-.10,.067,.57);
    for (const s of pair) {
      const u=x+s*(length/2-.19);
      rod(m.iron,[u,.034,z-.238],[u,.034,z+.238],.029,9);
      for (const t of pair) rod(m.iron,[u,.027,z+t*.232],[u,.317,z+t*.232],.03,9);
      box(m.brass,u,.305,z,.073,.026,.528);
    }
  }
}

export function exhibition(k: Kit) {
  rear(k);
  hanging(k);
  loop(k);
  benches(k);
}
