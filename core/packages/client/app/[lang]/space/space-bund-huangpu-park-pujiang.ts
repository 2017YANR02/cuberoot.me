import * as THREE from 'three';
import { ribbon, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { heritageFinish } from './space-bund-heritage-finish';
import { heroesFinish } from './space-bund-heroes-finish';
import { huangpuParkFinish } from './space-bund-huangpu-park-finish';
import { frame, seed, tau, type ParkKit } from './space-bund-huangpu-park-kit';

// Pujiang Tide (1994). The bronze is 11 m wide and 8 m high on a 2 m
// red granite plinth. Hand modelled from front and back photographs. The
// triangular openings between the figure, billows and breaker stay open.
type Section = [x:number,y:number,z:number,halfWidth:number,halfDepth:number];
function sculpture(k:ParkKit, front:Face) {
  const {g,box,finish}=k;
  const cast=huangpuParkFinish(finish('Pujiang Tide bronze',0x78765f,.581,.437,.126),'bronze');
  const ruby=heritageFinish(finish('red granite pedestal',0x934f40,.115,.52,.089),'granite');
  box(front,0,.16,0,3.148,.45,2.42,ruby);
  box(front,0,.943,0,3.049,1.149,2.321,ruby);
  box(front,0,1.766,0,3.065,.477,2.354,ruby);
  box(front,0,1.522,0,3.039,.022,2.314,k.dark);
  const f:Face=(x,h,z=0)=>front(x,2+h,z);

  const shell=(p:number[],uv:number[],faces:number[])=>{
    const mesh=new THREE.BufferGeometry();
    mesh.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    mesh.setIndex(faces);
    mesh.computeVertexNormals();
    g.add(mesh,cast);
  };

  // Each tapered section follows the gesture of the casting. Projecting
  // one axis into its front plane makes folds keep their orientation as
  // the trailing fabric turns from horizontal to nearly vertical.
  function sweep(row:Section[],around=10,steps=2,fold=0) {
    const count=(row.length-1)*steps;
    const spine=new THREE.CatmullRomCurve3(row.map(([x,y,z])=>new THREE.Vector3(x,y,z)),false,'catmullrom',.35);
    const p:number[]=[],uv:number[]=[],faces:number[]=[];
    for(let i=0;i<=count;i++) {
      const t=i/count;
      const center=spine.getPoint(t),v=spine.getTangent(t);
      const a=new THREE.Vector3(v.y,-v.x,0).normalize();
      const b=new THREE.Vector3().crossVectors(a,v);
      const j=Math.min(row.length-2,Math.floor(i/steps)),s=i/steps-j;
      const w=THREE.MathUtils.lerp(row[j][3],row[j+1][3],s);
      const d=THREE.MathUtils.lerp(row[j][4],row[j+1][4],s);
      for(let u=0;u<around;u++) {
        const angle=tau*u/around;
        const reach=1+fold*(.62*Math.cos(3*angle+5*t)+.38*Math.sin(5*angle-4*t));
        const q=center.clone().addScaledVector(a,w*reach*Math.cos(angle))
          .addScaledVector(b,d*reach*Math.sin(angle));
        p.push(...f(q.x,q.y,q.z)); uv.push(u/around,t);
        const index=i*around+u,next=i*around+(u+1)%around;
        if(i<count) faces.push(index,index+around,next,next,index+around,next+around);
        if(i===0) faces.push((count+1)*around,index,next);
        if(i===count) faces.push((count+1)*around+1,next,index);
      }
    }
    for(const i of [0,row.length-1]) {
      p.push(...f(row[i][0],row[i][1],row[i][2])); uv.push(.5,.5);
    }
    shell(p,uv,faces);
  }

  // Vertical cross sections of the two large folded sheets. The upper
  // return of the cloth stands proud of the recessed fold beneath it.
  function sheet(sections:[x:number,lower:number,upper:number,z:number,depth:number][]) {
    const profile=[[0,-.167],[.032,.124],[.166,.46],[.32,.39],[.496,.777],
      [.582,.818],[.68,.658],[.729,.33],[.771,.274],[.814,.434],[.975,.588],
      [1,.193],[.952,-.547],[.696,-.916],[.521,-.967],[.328,-.828],[.074,-.646]];
    const n=profile.length,count=sections.length;
    const p:number[]=[],uv:number[]=[],faces:number[]=[];
    for(const [i,[x,low,high,z,d]] of sections.entries()) {
      for(const [j,[t,s]] of profile.entries()) {
        const h=low+(high-low)*t;
        const twist=.187*Math.cos(x*1.543+3*t);
        p.push(...f(x,h,z+d*(s+twist)));uv.push(x,h);
        const a=i*n+j,b=i*n+(j+1)%n;
        if(i+1<count)faces.push(a,a+n,b+n,a,b+n,b);
        if(!i)faces.push(n*count,a,b);
        if(i===count-1)faces.push(n*count+1,b,a);
      }
    }
    for(const i of [0,count-1]) {
      const [x,low,high,z]=sections[i];
      p.push(...f(x,(low+high)/2,z));uv.push(x,(low+high)/2);
    }
    shell(p,uv,faces);
  }

  // A forked wave wraps behind the shoulders. Faceted crests break toward
  // the onlooker on the left and carry the swept folds of the flag at right.
  sheet([[-2.449,.681,1.531,-.389,.471],[-1.839,.236,1.736,-.187,1.228],
    [-1.286,-.027,1.923,.165,1.218],[-.462,-.036,2.394,.127,1.25],
    [.428,-.029,1.973,.147,1.18],[1.353,-.016,1.576,.214,1.136],
    [1.904,.344,1.69,.135,.784],[2.512,.776,1.886,-.307,.731],
    [3.044,1.141,2.491,-.662,.469]]);
  sweep([[-.8,.381,-.605,1.121,.666],[-2.864,1.975,-.982,.977,.989],
    [-3.54,3.63,-1.151,.883,.714],[-3.489,5.054,-.948,1.22,.866],
    [-2.57,5.89,-.731,.607,.86],[-1.493,5.922,-.616,.405,.733],
    [-.907,5.79,-.466,.144,.146]],12,2,.202);
  sheet([[-5.028,5.493,5.677,-.817,.22],[-4.536,4.814,5.926,-.763,.742],
    [-4.066,3.996,6.091,-.657,.848],[-3.273,4.634,6.419,-.53,1.016],
    [-2.376,4.861,6.528,-.562,.957],[-1.931,5.496,6.677,-.417,.888],
    [-1.426,5.861,6.516,-.132,.653],[-.887,5.974,6.552,.028,.336]]);
  sweep([[.12,.612,-.291,1.115,.92],[2.08,1.71,-.751,1.193,.986],
    [3.07,2.745,-.718,1.339,.88],[3.144,3.893,-.823,1.76,.86],
    [3.68,5.42,-.94,1.158,.751],[4.41,6.971,-.941,.868,.575],
    [4.695,7.54,-.797,.24,.281]],14,2,.158);
  sheet([[-1.126,7.23,7.391,.826,.103],[-.566,6.983,7.399,.565,.237],
    [.192,6.702,7.487,.291,.479],[1.261,6.242,7.618,.013,.74],
    [1.954,5.996,7.742,-.14,.907],[2.754,5.479,7.789,-.277,1.023],
    [3.328,4.746,7.878,-.371,1.253],[4.078,4.377,7.973,-.567,1.491],
    [4.562,4.539,7.939,-.474,1.364],[4.916,4.973,7.543,-.459,1.123],
    [5.49,5.379,7.162,-.336,.917],[5.962,5.867,6.873,-.284,.678]]);
  sheet([[.056,3.791,4.491,-.396,.397],[.886,3.46,4.733,-.358,.574],
    [1.786,3.236,4.604,-.192,.652],[2.67,3.317,4.921,-.216,.738],
    [3.577,3.213,5.361,-.194,.918],[4.37,3.912,5.678,-.237,.796],
    [5.11,4.468,5.529,-.298,.673],[5.479,4.967,5.581,-.296,.229]]);
  for(let i=0;i<3;i++) {
    const y=i*.321;
    sweep([[-1.887,1.477-y,.252,.043,.045],[-.984,1.76-y,.866,.176,.171],
      [.249,1.404-y,1.014-.08*i,.193,.123],[1.502,.899-y,.647,.088,.114],
      [2.077,.749-y*.39,.236,.027,.045]],7,2,.211);
  }

  // Braced legs with a bent leading knee and a longer trailing stride.
  sweep([[-1.482,.87,1.065,.215,.267],[-1.451,1.431,1.232,.292,.278],
    [-1.489,1.98,1.336,.362,.373],[-1.607,2.344,1.432,.296,.323],
    [-1.552,2.602,1.411,.339,.399],[-1.08,3.012,1.029,.429,.486],
    [-.457,3.487,.724,.449,.502],[-.224,3.788,.628,.359,.374]],13,2,.139);
  sweep([[-2.114,.877,1.606,.086,.137],[-1.971,.914,1.644,.144,.283],
    [-1.606,.961,1.408,.204,.351],[-1.257,1.083,1.127,.182,.226]],10,2);
  sweep([[1.859,.829,.863,.172,.317],[1.404,1.592,.785,.309,.346],
    [.932,2.047,.734,.369,.339],[.79,2.252,.841,.314,.339],
    [.57,2.939,.746,.47,.414],[.287,3.471,.617,.485,.487],
    [.175,3.752,.665,.364,.431]],13,2,.174);
  sweep([[1.493,.739,.781,.194,.182],[1.846,.767,.879,.237,.235],
    [2.12,.798,.92,.138,.214],[2.23,.802,.971,.069,.116]],9);
  // Flattened pleats converge on the bend in the leg. Cuffs, the ridge
  // of each boot and a shallow folded belt close the silhouette.
  for(let i=0;i<3;i++) {
    const t=.142*i;
    sweep([[-1.814,2.08+t,1.528,.034,.039],[-1.507,1.896+t,1.672,.083,.042],
      [-1.236,1.915+t,1.494,.074,.064],[-1.164,2.181+t,1.415,.028,.044]],7,1,.124);
    sweep([[.647,1.759+t,.827,.038,.034],[1.129,1.838+t,1.069,.086,.061],
      [1.325,1.722+t,.881,.042,.039]],7,1,.113);
  }
  sweep([[-1.665,1.012,1.312,.028,.029],[-1.763,1.789,1.532,.039,.032],
    [-1.869,2.368,1.539,.041,.047],[-1.503,3.124,1.149,.055,.039],
    [-.631,3.644,.772,.041,.026]],7,2);
  sweep([[1.81,.842,1.102,.031,.047],[1.541,1.482,1.088,.042,.061],
    [.934,2.435,1.166,.057,.066],[.717,3.081,1.104,.061,.067],
    [.387,3.627,1.028,.047,.055]],7,2);
  sweep([[-.069,3.211,.681,.233,.319],[-.106,3.572,.735,.679,.46],
    [-.066,3.942,.702,.556,.402],[.014,4.264,.694,.492,.363],
    [.049,4.751,.717,.602,.453],[.09,5.132,.746,.77,.478],
    [.09,5.376,.73,.75,.399],[.072,5.571,.683,.269,.211]],16,2,.046);
  sweep([[-.061,3.723,.699,.636,.527],[-.047,3.841,.705,.616,.511],
    [-.031,3.927,.704,.605,.46]],14,1,.037);
  box(f,-.059,3.829,1.201,.216,.148,.072,cast);
  sweep([[.077,5.283,.741,.325,.294],[.066,5.579,.762,.201,.235],
    [.05,5.792,.793,.205,.201]],10);

  // Raised right hand, outstretched left arm and cuffs, all in the same
  // casting as the diagonal folds. Fingertips close over the fabric.
  sweep([[-.323,5.199,.703,.306,.343],[-.608,5.402,.772,.298,.299],
    [-.743,5.84,.821,.214,.235],[-.89,6.271,.907,.177,.181],
    [-.984,6.608,.886,.222,.239],[-1.078,7.075,.859,.127,.134]],11,3,.058);
  sweep([[.466,5.189,.717,.301,.353],[.893,5.269,.657,.294,.311],
    [1.423,5.234,.617,.219,.22],[1.756,5.203,.583,.168,.193],
    [2.147,5.29,.501,.206,.192],[2.642,5.456,.294,.123,.14]],11,3,.059);
  sweep([[-1.087,6.986,.86,.166,.154],[-1.136,7.226,.901,.216,.193],
    [-1.112,7.427,.801,.148,.107]],10);
  sweep([[2.536,5.417,.349,.157,.163],[2.732,5.553,.285,.22,.181],
    [2.875,5.691,.048,.134,.14]],10);
  for(let i=0;i<4;i++) {
    const x=-1.254+i*.084,y=5.412+i*.08;
    sweep([[x,7.205,1.027,.033,.03],[x+.014,7.367,.999,.056,.067],
      [x+.027,7.443,.866,.039,.043]],7,1);
    sweep([[2.659,y,.426,.04,.046],[2.799,y+.025,.423,.054,.064],
      [2.897,y+.076,.262,.038,.042]],7,1);
  }
  for(const side of [-1,1]) {
    sweep([[.063,4.985,1.113,.048,.021],[.066+side*.254,5.068,1.053,.157,.086],
      [.083+side*.531,5.174,.97,.159,.076],[.1+side*.714,5.273,.879,.072,.048]],10,2);
    sweep([[side*.462,3.949,.787,.022,.032],[side*.49,4.533,.937,.079,.047],
      [side*.7,4.881,.943,.051,.076],[side*.789,5.183,.824,.021,.019]],7,2);
    sweep([[.049,4.84,1.143,.028,.027],[.072+side*.224,5.302,1.118,.079,.069],
      [.073+side*.297,5.465,.921,.091,.067],[.08+side*.202,5.551,.752,.037,.047]],8,2);
    sweep([[side*.087,3.89,1.132,.036,.033],[side*.107,4.311,1.068,.073,.061],
      [side*.088,4.649,1.148,.043,.051],[.054,4.879,1.133,.029,.023]],7,2);
  }
  sweep([[-.853,5.948,.837,.237,.274],[-.834,5.991,.839,.281,.272],
    [-.866,6.095,.877,.226,.21]],9,1,.084);
  sweep([[1.261,5.238,.623,.266,.256],[1.368,5.23,.62,.27,.279],
    [1.424,5.227,.619,.241,.211]],9,1,.06);
  sweep([[-1.016,7.199,1.024,.057,.054],[-1.042,7.317,1.039,.074,.053],
    [-1.157,7.354,1.067,.039,.049]],7,2);

  // The face turns slightly toward the raised hand. Flattened planes for
  // the jaw, brows and the bridge of the nose catch the light at a distance.
  sweep([[-.012,5.623,.981,.129,.16],[.027,5.728,.913,.224,.259],
    [.064,5.921,.862,.269,.295],[.087,6.178,.824,.294,.294],
    [.104,6.351,.81,.199,.215],[.123,6.395,.797,.084,.094]],14,2,.054);
  sweep([[.181,5.916,.683,.211,.126],[.136,6.156,.733,.315,.245],
    [.083,6.314,.881,.307,.293],[.051,6.436,.866,.193,.209],
    [-.045,6.465,.929,.061,.085]],13,2,.134);
  sweep([[-.077,5.893,1.113,.062,.063],[-.063,5.941,1.18,.059,.102],
    [-.047,6.101,1.122,.034,.068]],8);
  for(const s of [-1,1]) {
    sweep([[-.044,6.091,1.118,.046,.042],[s*.127-.018,6.113,1.117,.055,.062],
      [s*.203+.008,6.07,1.077,.026,.022]],7);
    sweep([[.07+s*.244,5.869,.842,.031,.039],[.07+s*.271,5.964,.848,.052,.074],
      [.07+s*.262,6.048,.881,.035,.049]],7);
  }
  sweep([[-.152,5.797,1.117,.014,.018],[-.068,5.794,1.17,.031,.038],
    [.062,5.787,1.161,.019,.016]],7);
}

// Way 160033726 describes the *round flowerbed*, not the statue. In
// photographs the bronze is set well behind it, with a smaller bank of
// flowers at its feet. The two globes on each stem light the southern view.
export function pujiangTide(k:ParkKit) {
  const {g,pale,metal,dark,glow,soil,hedge,finish,post,rail,light,box}=k;
  const f=frame(-1212.66,1160.08,.17);
  const back=frame(-1209.58,1142.25,.17);
  sculpture(k,back);
  const rad=8.916;
  post(f(0,-.063),rad+.734,.176,pale,rad+.734,96);
  post(f(0,.097),rad+.673,.031,soil,rad+.673,96);
  for(let i=0;i<132;i++) {
    const a=tau*i/132;
    const p=f((rad+.355)*Math.cos(a),.142,(rad+.355)*Math.sin(a));
    const rot=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-a-.17);
    g.add(new THREE.BoxGeometry(.561,.04,.362),i%7===3?k.slate:pale,p,rot);
  }
  for(const s of [-1,1]) {
    const x=s*5.627;
    post(f(x,.092,-7.894),.068,3.276,metal,.044);
    rail(f(x-.412,3.328,-7.894),f(x+.412,3.328,-7.894),.081,.077,metal);
    for(const side of [-1,1]) {
      const u=x+.214*side;
      post(f(u,3.361,-7.894),.045,.223,metal,.092);
      g.add(new THREE.SphereGeometry(.196,10,6),glow,f(u,3.728,-7.894));
      post(f(u,3.767,-7.894),.203,.049,metal,.182,10);
    }
    light.lamp(f(x,0,-7.894),8.16,.343);
  }
  for(const [u,v] of [[0,9.25],[9.25,0],[-9.25,0],[0,-9.25]]) {
    box(f,u,.51,v,.104,.83,.127,dark);
    box(f,u,.819,v,.122,.045,.141,glow);
    light.lamp(f(u,0,v),3.588,.316);
  }

  // Curving bands of red salvia and marigold are common in the Bund's
  // seasonal displays. A continuous low dome carries the mass of planting.
  // The lighter individual blooms use the memorial's radial corolla UVs.
  const red=huangpuParkFinish(finish('salvia',0x9e1d27,.018,.83,.093),'flowers');
  const yellow=huangpuParkFinish(finish('marigold',0xb29029,.018,.83,.077),'flowers');
  const flowers=[0xffd43c,0xe22221].map((color,i)=>({
    m:heroesFinish(finish('corollas '+i,color,.014,.807,.14),'bloom'),
    xyz:[] as number[],uv:[] as number[],
  }));
  const rand=seed(117307);
  function carpet(face:Face,r:number,depth:number,z0:number,base:number,h:number,n:number,mixed:boolean) {
    // Follow the centre of the planted curve with the mesh itself. Each
    // transverse section joins its two neighbours at the same stem line,
    // including in the neutral PBR export without the web shader.
    const split=(v:number)=>.367*Math.sin(v*3.06-.46)-.077+.018*Math.sin(v*22.6);
    const tint=(u:number,v:number)=>!mixed||Math.abs(u/Math.sqrt(1-v*v)-split(v))<.218;
    const p=(u:number,v:number,y=0)=>{
      const q=Math.sqrt(1-v*v);
      const crest=mixed?.102*Math.max(0,q-4.7*Math.abs(u-q*split(v))):0;
      return face(u*r,base+y+h*(1-u*u-v*v)+crest+
        .018*Math.sin(u*24.2+v*27.1)*Math.sin(v*21.3),z0+depth*v);
    };
    const bands=mixed?4:2;
    const coords=[[],[]] as [number[],number[]];
    const west:Vec3[]=[],east:Vec3[]=[];
    let previous:Vec3[]=[];
    for(let j=0;j<=n;j++) {
      const a=j*Math.PI/n,v=-Math.cos(a),q=Math.sin(a);
      const span=[-1,split(v)-.218,split(v)+.218,1];
      const current:Vec3[]=[];
      for(let i=0;i<=3*bands;i++) {
        const b=Math.min(2,Math.floor(i/bands));
        const u=q*THREE.MathUtils.lerp(span[b],span[b+1],i/bands-b);
        current.push(p(u,v));
        if(!i||!j)continue;
        const xyz=coords[+(!mixed||i>bands&&i<=2*bands)];
        if(j<n)xyz.push(...previous[i-1],...current[i-1],...current[i]);
        if(j>1)xyz.push(...previous[i-1],...current[i],...previous[i]);
      }
      west.push(current[0]);east.push(current[3*bands]);
      previous=current;
    }
    const root=([x,,z]:Vec3):Vec3=>[x,.041,z];
    ribbon(g,west,west.map(root),hedge);
    ribbon(g,east.map(root),east,hedge);
    for(const [index,xyz] of coords.entries()) {
      if(!xyz.length)continue;
      const mesh=new THREE.BufferGeometry(),uv:number[]=[];
      for(let i=0;i<xyz.length;i+=3)uv.push(xyz[i],xyz[i+2]);
      mesh.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      mesh.computeVertexNormals();
      g.add(mesh,index?red:yellow);
    }
    const count=mixed?956:131;
    for(let i=0;i<count;i++) {
      const a=i*2.39996+rand()*.04,d=Math.sqrt((i+rand())/count)*.991;
      const u=d*Math.cos(a),v=d*Math.sin(a);
      const batch=flowers[+tint(u,v)];
      const c=p(u,v,-.024+rand()*.026),size=.062+rand()*.068,t=rand()*tau;
      const edge=(j:number)=>{
        const angle=t+tau*j/6,q=j%2?.72:1;
        const x=q*Math.cos(angle),z=q*Math.sin(angle);
        batch.xyz.push(c[0]+x*size,c[1]+.027+size*(.406*q-.25*(x*u+z*v)),c[2]+z*size);
        batch.uv.push(.5+.5*x,.5+.5*z);
      };
      for(let j=0;j<6;j++) { batch.xyz.push(...c);batch.uv.push(.5,.5);edge(j+1);edge(j); }
    }
  }
  carpet(f,rad,rad,0,.337,.933,34,true);
  carpet(back,3.48,2.87,3.06,.331,.316,16,false);
  for(const {xyz,uv,m} of flowers) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    m.side=THREE.DoubleSide;
    g.add(geo,m);
  }
}
