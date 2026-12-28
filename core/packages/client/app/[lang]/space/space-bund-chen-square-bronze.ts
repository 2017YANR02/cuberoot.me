import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// Each profile is a horizontal slice of the casting, from sole to crown.
// Local +Z is the southern face of the dedication. The figure's left elbow
// is to the viewer's right. Width and depth are half dimensions in metres.
type Slice = [height: number, x: number, z: number, width: number, depth: number];
type Warp = (p: Vec3, angle: number, t: number) => Vec3;
const tau = Math.PI * 2;
const sides = [-1, 1];
const sq = (x: number) => x * x;
const bell = (x: number, centre: number, radius: number) => Math.exp(-sq((x - centre) / radius));
const clip = (x: number) => Math.min(1, Math.max(0, x));
const point = (v: Vec3) => new THREE.Vector3(...v);
const spin = (a: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);

function profile(rings: Slice[], k: number, t: number) {
  const i = Math.min(rings.length - 2, Math.floor(t)), u = t - i;
  const a = rings[i - 1] ?? rings[i], b = rings[i], c = rings[i + 1], d = rings[i + 2] ?? c;
  const delta = c[k] - b[k];
  const slope = (x: number) => x * delta <= 0 ? 0 : 2 * x * delta / (x + delta);
  return b[k] + delta * u * u * (3 - 2 * u) +
    u * (1 - u) * ((1 - u) * slope(b[k] - a[k]) - u * slope(d[k] - c[k]));
}

// Keep separate normals on the two end discs. A shared rim at the centre
// would smooth the sharp junction of the shoe sole or the coat hem.
function casting(g: CityGeometry, metal: THREE.Material, dark: THREE.Material, base: number, yaw: number) {
  const at: Vec3 = [0, base, 0];
  const rot = spin(yaw);
  function cast(geo: THREE.BufferGeometry, mat: THREE.Material) {
    // The weight is over one leg. The shoulder of the bent arm rises
    // towards the elbow while the relaxed shoulder falls away.
    const p=geo.getAttribute('position');
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      const shoulder=bell(y,3.904,.694);
      const gait=clip(y/2.49);
      const push=.09*bell(y,3.051,.874)+.026*bell(y,2.282,.621);
      p.setXYZ(i,x-.054*gait+.027*shoulder,y+x*(.084*shoulder+.022*bell(y,2.61,.467)),
        z+push+.122*clip(x)*shoulder);
    }
    geo.computeVertexNormals();
    g.add(geo,mat,at,rot);
  }
  function loft(rings: Slice[], around: number, steps = 2, warp?: Warp, mat = metal, focus = 0) {
    const xyz: number[] = [], uv: number[] = [], index: number[] = [];
    const levels = (rings.length - 1) * steps;
    for (let j = 0; j <= levels; j++) {
      const t = j / steps;
      const y = profile(rings, 0, t), x = profile(rings, 1, t), z = profile(rings, 2, t);
      const w = profile(rings, 3, t), d = profile(rings, 4, t);
      for (let i = 0; i < around; i++) {
        const raw = i * tau / around, a = raw - focus * Math.sin(raw);
        const p: Vec3 = [x + Math.sin(a) * w, y, z + Math.cos(a) * d];
        xyz.push(...(warp ? warp(p, a, j / levels) : p));
        uv.push(i / around, j / levels);
        const k = j * around + i, n = j * around + (i + 1) % around;
        if (j) index.push(k - around, n - around, k, k, n - around, n);
      }
    }
    for (const j of [0, levels]) {
      const centre = xyz.length / 3;
      const c = new THREE.Vector3();
      const rim = xyz.slice(3 * j * around, 3 * (j + 1) * around);
      for (let i = 0; i < around; i++) c.add(new THREE.Vector3().fromArray(rim, i * 3));
      xyz.push(...c.divideScalar(around).toArray(), ...rim);
      uv.push(.5, .5);
      for (let i = 0; i < around; i++) {
        const a = tau * i / around, k = centre + i + 1, n = centre + (i + 1) % around + 1;
        uv.push(.5 + .5 * Math.sin(a), .5 + .5 * Math.cos(a));
        index.push(centre, j ? k : n, j ? n : k);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(index);
    cast(geo,mat);
  }
  function oval(c: Vec3, size: Vec3, mat = metal, turn = 0, segments = 12) {
    const geometry = new THREE.SphereGeometry(1, segments, Math.max(5, Math.ceil(segments * .58)));
    geometry.scale(...size).rotateZ(turn).translate(...c);
    cast(geometry,mat);
  }
  function cord(line: Vec3[], radius: number, mat = metal, cuts = 6, sides = 5) {
    const curve = new THREE.CatmullRomCurve3(line.map(point));
    const geometry = new THREE.TubeGeometry(curve, cuts, radius, sides);
    cast(geometry,mat);
  }
  // A folded patch follows the shape of the casting, with the perimeter
  // tucked into the underlying surface. Extra edge samples keep the seam
  // sharper than the broad centre of the cloth.
  function cloth(w:number,h:number,pointAt:(u:number,v:number)=>Vec3,mat=metal) {
    const xyz:number[]=[],uv:number[]=[],index:number[]=[];
    const station=(i:number,n:number)=>.5-.5*Math.cos(i*Math.PI/n);
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++) {
      const u=station(i,w),v=station(j,h),k=j*(w+1)+i;
      xyz.push(...pointAt(u,v));
      uv.push(u,v);
      if(i&&j)index.push(k-w-2,k-w-1,k,k-w-2,k,k-1);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(index);
    cast(geo,mat);
  }
  return { loft, oval, cord, cloth, metal, dark };
}
type Cast = ReturnType<typeof casting>;

function trousers({ loft, cord, dark }: Cast) {
  for (const s of sides) {
    const footX = .362 * s, footZ = s > 0 ? .101 : -.048;
    const turn = s * (s > 0 ? .257 : .321);
    const boot: Warp = ([x, y, z], a) => {
      const u = x * (1 + .136 * Math.cos(a) + .036 * Math.cos(a * 6));
      return [footX + u * Math.cos(turn) + z * Math.sin(turn), y, footZ + z * Math.cos(turn) - u * Math.sin(turn)];
    };
    loft([[-.009,0,.105,.164,.433],[.025,0,.105,.176,.444],[.061,0,.109,.178,.44],
      [.072,0,.11,.174,.433]], 24, 1, boot, dark);
    loft([[.058,0,.112,.174,.438],[.091,0,.109,.184,.436],[.137,0,.09,.183,.403],
      [.192,0,.018,.174,.319],[.265,0,-.044,.164,.23],[.332,0,-.056,.146,.185]], 24, 2, boot);
    // Pressed front creases continue to the breaks over the two shoes.
    const rings: Slice[] = [
      [.115,footX,footZ-.028,.217,.281],[.179,footX,footZ-.049,.229,.273],
      [.234,footX,footZ-.058,.223,.261],[.329,.363*s,footZ-.061,.225,.253],
      [.57,.36*s,footZ-.063,.221,.242],[1.06,.352*s,footZ-.035,.247,.246],
      [1.31,.333*s,footZ+.004,.256,.262],[1.46,.324*s,footZ+.02,.267,.26],
      [1.592,.311*s,footZ+.028,.26,.28],[1.81,.303*s,footZ+.019,.275,.296],
      [2.28,.293*s,footZ-.081,.31,.33],[2.59,.275*s,-.075,.328,.337],
    ];
    loft(rings, 32, 2, ([x,y,z], a) => {
      const k = Math.cos(a - s * .11), f = Math.pow(Math.abs(k), 15);
      const fold = .031 * Math.cos(a * 4 + .35) + .016 * Math.sin(a * 9 + y * 3);
      const breakAtShoe = bell(y, .26 + .067 * Math.cos(a), .074);
      const crease = (.058 * f + fold * .58) * k;
      return [x + .011 * Math.sin(a*6+y) + .023 * breakAtShoe * Math.sin(a),
        y + .064 * Math.cos(a) * bell(y,.115,.096), z + crease + .041 * breakAtShoe * k];
    });
    const cut = [.29,.5,.91,1.27,1.47,1.62,1.95,2.29].map(y => {
      const t = rings.findIndex(p => p[0] >= y), p = rings[t-1], q = rings[t];
      const f = (y-p[0])/(q[0]-p[0]);
      return [p[1]+(q[1]-p[1])*f+s*(p[3]+(q[3]-p[3])*f),y,p[2]+(q[2]-p[2])*f-.07] as Vec3;
    });
    cord(cut, .006, dark, 13);
  }
}

function tunic({ loft, cord, cloth, oval, dark }: Cast) {
  // The high, full chest and swept shoulders are a single loft. A folded
  // cloth edge escapes the lower block on the side of the hanging coat.
  const rings: Slice[] = [
    [2.304,.007,-.026,.682,.49],[2.408,.005,-.021,.683,.479],
    [2.56,.006,-.018,.668,.465],[2.91,.01,-.012,.654,.464],
    [3.13,.012,.014,.636,.454],[3.36,.015,.031,.601,.452],
    [3.52,.02,.047,.612,.444],[3.78,.012,.063,.676,.46],
    [4.02,.008,.07,.734,.417],[4.18,.004,.06,.748,.369],
    [4.261,-.005,.044,.677,.337],[4.337,-.018,.043,.421,.256],
    [4.393,-.019,.049,.202,.185],
  ];
  const warp: Warp = ([x,y,z],a) => {
    const c = Math.cos(a), s = Math.sin(a), gather = bell(y,3.298+s*.232,.126);
    const front = Math.pow(Math.max(0,c),10);
    return [x+.015*Math.sin(a*7+y)*s-.041*gather*s,
      y+(.021*Math.sin(a*6-.45)-.026*front-.009*c)*bell(y,2.33,.181)+.019*s,
      z+(.016*Math.sin(a*9+y*.4)+.008*Math.cos(a*15+y*2)-.034*gather)*c+
        .018*front+.049*s*s*c];
  };
  loft(rings,48,2,warp);
  // Evaluate the same warped surface as the coat loft at a target (x,y).
  // Two corrections suffice at the small displacements used for the folds.
  const axis = (u:number,y:number,d=0):Vec3 => {
    let x=u,h=y,p:Vec3=[x,h,0];
    for(let j=0;j<3;j++) {
      const next=rings.findIndex(r=>r[0]>=h);
      const i=next<0?rings.length-2:Math.max(0,next-1);
      const t=i+clip((h-rings[i][0])/(rings[i+1][0]-rings[i][0]));
      const cx=profile(rings,1,t), z=profile(rings,2,t);
      const a=Math.asin(Math.max(-.997,Math.min(.997,(x-cx)/profile(rings,3,t))));
      p=warp([x,h,z+profile(rings,4,t)*Math.cos(a)],a,0);
      x+=u-p[0];h+=y-p[1];
    }
    return [u,y,p[2]+d];
  };
  const tuck=(u:number,v:number,du:number,dv:number)=>
    clip(Math.min(u/du,(1-u)/du,v/dv,(1-v)/dv));
  cloth(8,32,(u,v)=>axis(.105*u-.059,2.305+2.009*v,
    -.024+.043*tuck(u,v,.039,.005)+.006*(1-u)));
  cord(Array.from({length:21},(_,i)=>axis(-.054,2.309+i*.099,.017)),.005,dark,27);
  for(const y of [2.655,3.005,3.349,3.69,3.995,4.199]) {
    const [x,,z]=axis(.006,y,.028);
    oval([x,y,z],[.029,.029,.017]);
    oval([x,y,z+.013],[.011,.01,.006],dark,0,8);
  }
  for(const s of sides)for(const upper of [false,true]) {
    const centre=(upper?.369:.408)*s, w=upper?.327:.344, h=upper?.322:.419;
    const y=upper?3.931:3.079;
    const patch=(x:number,b:number,depth:number)=>axis(centre+x,y+b+.092*s*x,depth);
    cloth(12,12,(u,v)=>{
      const t=u-.5, width=w*(.949+.018*v);
      const bottom=-h+.086*t*t;
      const edge=tuck(u,v,.044,.038);
      return patch(width*t,bottom*(1-v),-.017+edge*(.044+.013*bell(t,.029,.214)+
        .005*Math.sin(t*11+v*3)));
    });
    cloth(12,8,(u,v)=>{
      const t=u-.5, width=w*(1.02+.021*v);
      const bottom=-.076+.119*t*t;
      return patch(width*t,bottom*(1-v)+.032*v,-.014+
        tuck(u,v,.097,.193)*(.058+.012*bell(t,.071,.417)+.015*(1-v)));
    });
    oval(patch(.008,-.031,.078),[.018,.018,.011]);
  }
  loft([[4.26,-.025,.076,.253,.267],[4.342,-.023,.089,.269,.259],
    [4.429,-.022,.081,.259,.263],[4.452,-.022,.081,.25,.258]],32,1,
    ([x,y,z],a)=>[x,y-.072*Math.pow(Math.max(0,Math.cos(a)),6),z]);
  for(const s of sides) {
    // The collar folds forward as it descends to the two points.
    cloth(12,8,(u,v)=>{
      const a=s>0?u:1-u;
      const x=.011+.235*a+.076*(1-v)*(1-a);
      const y=4.225+.087*a+(.144-.031*a)*v;
      const z=.411-.129*a-.073*v+.023*Math.sin(Math.PI*a);
      return [s*x,y,z-.028+.046*tuck(u,v,.092,.157)];
    });
  }
}

function sleeves({loft,oval,cord,metal}: Cast) {
  // Right sleeve and open fist. Leave a real space between the curled
  // fingertips and the thumb as in the low-angle photographs.
  loft([[2.218,-1.081,.091,.131,.135],[2.257,-1.077,.081,.145,.145],
    [2.407,-1.04,.05,.151,.152],[2.702,-.986,-.012,.189,.192],
    [3.015,-.936,-.048,.205,.2],[3.19,-.921,-.085,.209,.223],
    [3.424,-.841,-.048,.211,.218],[3.791,-.741,.003,.215,.233],
    [4.09,-.658,.031,.216,.214],[4.229,-.616,.06,.159,.144],
    [4.26,-.597,.057,.099,.087]],28,2,
    ([x,y,z],a)=>[x+.018*Math.sin(5*a+7*y),y+.049*Math.sin(a),
      z+.02*Math.cos(5*a+y)-.061*bell(y,3.01-.14*Math.sin(a),.059)]);
  loft([[1.988,-1.141,.148,.121,.132],[2.043,-1.13,.158,.135,.13],
    [2.139,-1.101,.131,.128,.117],[2.255,-1.072,.095,.101,.108]],18,2);
  for(let i=0;i<4;i++) {
    const z=.264-.065*i,x=-1.216-.011*Math.sin(i*1.2),h=1.863+.013*i;
    cord([[x+.019,2.053,z-.014],[x-.019,h+.071,z],[x,h+.01,z],[x+.071,h,z-.009],
      [x+.106,h+.037,z-.012]],.038,metal,8,7);
    oval([x+.102,h+.04,z-.012],[.037,.047,.038],metal,0,8);
  }
  cord([[-1.107,2.116,.225],[-1.047,2.031,.27],[-1.049,1.952,.279]],.052,metal,7,8);
  oval([-1.05,1.952,.279],[.051,.057,.051]);

  // The other sleeve doubles back at the raised elbow. Broad diagonal
  // ridges continue from the shoulder across to the point of the elbow.
  loft([[3.454,1.178,-.085,.119,.143],[3.565,1.238,-.082,.217,.197],
    [3.671,1.202,-.063,.277,.243],[3.737,1.124,-.046,.356,.265],
    [3.873,.955,.011,.361,.247],[4.009,.797,.041,.315,.236],
    [4.211,.663,.06,.242,.219],[4.292,.581,.068,.142,.115],
    [4.309,.535,.057,.094,.053]],32,2,
    ([x,y,z],a)=>[x-.005*Math.cos(a*5),y,
      z+Math.cos(a)*(.017*Math.sin(7*a+6*y)+.026*Math.sin(37*y+10*x)+.038*bell(y,4.168-.34*x,.036))]);
  loft([[3.037,.674,.295,.108,.113],[3.108,.709,.282,.159,.137],
    [3.229,.803,.243,.186,.203],[3.345,.919,.154,.263,.234],
    [3.529,1.134,-.009,.278,.232],[3.681,1.29,-.123,.17,.113]],26,2);
  oval([.661,3.122,.283],[.126,.125,.14]);
  for(let i=0;i<4;i++) {
    const y=3.173-i*.038;
    cord([[.683,y,.391],[.593,y-.011,.396],[.548,y-.043,.374]],.024,metal,5,6);
  }
}

function overcoat({ loft }: Cast) {
  // A broad sheet from the crook of the left arm hangs behind both
  // the hip and the bent arm. The folded-back sleeve ends much higher.
  loft([[.824,.553,-.511,.393,.187],[.921,.568,-.536,.437,.199],
    [1.184,.612,-.608,.478,.238],[1.412,.693,-.634,.497,.277],
    [1.689,.773,-.637,.508,.278],[2.029,.797,-.548,.467,.283],
    [2.373,.826,-.369,.399,.289],[2.649,.839,-.235,.371,.284],
    [2.911,.892,-.149,.345,.257],[3.187,.912,-.084,.294,.23],
    [3.408,.946,-.046,.235,.192],[3.521,.972,.003,.127,.125]],40,2,
    ([x,y,z],a,t)=>{
      const fold=.072*Math.sin(a*6+.46*y)+.017*Math.cos(11*a+.69*y);
      const arc=.364*(x-.197)+.014*Math.cos(3*a+.6);
      return [x+.067*Math.sin(a)*Math.cos(a*4+.83*y)*(1-t),y+arc*(1-clip((t-.13)*1.89)),
        z+Math.cos(a)*fold*(.67+.33*clip(t*4.))*(1-t*t)-.037*bell(y,1.64,.64)];
    });
  loft([[2.232,.993,.218,.099,.108],[2.309,1.004,.219,.187,.187],
    [2.667,1.017,.216,.203,.221],[2.954,1.012,.211,.234,.268],
    [3.19,.969,.155,.273,.302],[3.334,.958,.111,.259,.321],
    [3.427,.956,.07,.225,.285],[3.464,.96,.074,.169,.232]],32,2,
    ([x,y,z],a,t)=>[x+.019*Math.sin(a)*Math.sin(4*a+y),y+.061*Math.cos(a-.6)*(1-t),
      z+Math.cos(a)*((.014+.018*clip(4*t))*Math.sin(6*a+.51*y)+.083*bell(y,3.167-.616*(x-1),.087)+.044*bell(y,2.528+.62*(x-1),.088))]);
}

function portrait({ loft, oval, cord, metal, dark }: Cast) {
  // A slight turn towards the river, set against the square shoulders.
  // The brow, eye sockets, nasolabial fold and chin are modelled in the
  // surface itself. The closed mouth is a pair of narrow cast ridges.
  const angle=.319, dx=-.039, dz=.058;
  const at = (x:number,y:number,z:number):Vec3 => [
    dx + x*Math.cos(angle) + z*Math.sin(angle),y+.015*clip((4.9-y)*3.4)-.056*z,
    dz + z*Math.cos(angle) - x*Math.sin(angle)+.056*(y-4.754),
  ];
  loft([[4.311,-.024,.077,.197,.174],[4.437,-.025,.099,.198,.191],
    [4.516,-.021,.083,.211,.221],[4.609,-.023,.087,.221,.215]],22);
  const head:Slice[]=[
    [4.396,0,.163,.056,.076],[4.418,0,.129,.131,.128],[4.45,0,.083,.172,.192],
    [4.49,0,.052,.212,.212],[4.548,0,.022,.242,.243],[4.62,0,.005,.26,.256],
    [4.686,0,.002,.272,.27],[4.756,0,-.005,.28,.274],[4.814,0,-.012,.278,.287],
    [4.879,0,-.014,.273,.303],[4.936,0,-.018,.269,.298],
    [4.994,0,-.027,.254,.274],[5.054,0,-.029,.219,.244],[5.103,0,-.027,.16,.181],
    [5.137,0,-.043,.095,.121],[5.147,0,-.045,.056,.066],
  ];
  // Concentrate samples over the face, especially the vermilion border
  // and narrow lids. The folds, brows, mouth, nose and nostrils all belong
  // to this one surface rather than separate floating pieces of metal.
  const fine:Slice[]=[];
  const counts=[2,3,4,8,12,7,12,10,6,4,3,3,2,2,1];
  for(let i=0;i<counts.length;i++) {
    for(let j=0;j<counts[i];j++) {
      const at=i+j/counts[i];
      fine.push([profile(head,0,at),profile(head,1,at),profile(head,2,at),profile(head,3,at),profile(head,4,at)]);
    }
  }
  fine.push(head[head.length-1]);
  loft(fine,104,1,([x,y,z],a)=>{
    const u=Math.abs(x), f=clip(2*Math.cos(a)), v=y-.018*x;
    const cheek=bell(u,.153,.074)*bell(v,4.69,.062);
    const cheekbone=bell(u,.193,.069)*bell(v,4.733,.091);
    const jaw=bell(v,4.507,.071)*bell(u,.124,.118);
    const chin=bell(v,4.455,.046)*bell(u,0,.089);
    const muzzle=bell(u,.018,.106)*bell(v,4.586,.051);
    const crease=bell(u,.079+(4.657-v)*.469,.011)*bell(v,4.587,.088);
    const philtrum=bell(u,0,.011)*bell(v,4.607,.027);
    const lipY=4.558-.011*sq(u/.126)+.003*bell(u,.023,.017);
    const lips=1-clip((u-.078)/.048);
    const lip=lips*(.013*bell(v,lipY+.012,.011)+.017*bell(v,lipY-.014,.012)-
      .018*bell(v,lipY,.006)-.008*bell(v,lipY-.034,.012));
    const mouthEnd=bell(u,.107,.011)*bell(v,4.549,.017);
    const nose=.057*bell(x,0,.044)*bell(v,4.753,.108)+
      .082*bell(x,0,.049)*bell(v,4.681,.041)+.022*bell(x,0,.021)*bell(v,4.648,.016);
    const wing=.043*bell(u,.055,.025)*bell(v,4.66,.022)-
      .029*bell(u,.041,.013)*bell(v,4.644,.009);
    const brow=4.824+.011*bell(u,.09,.081)-.098*(u-.101);
    const arch=.041*bell(u,.107,.087)*bell(v,brow,.038)-
      .013*bell(u,.117,.105)*bell(v,brow+.032,.013);
    const fold=.008*bell(u,.029,.011)*bell(v,4.853,.041);
    const eye=bell(u,.108,.082)*bell(v,4.77,.038);
    const lidY=4.752+.009*bell(u,.117,.051)+.033*(u-.085);
    const shape=1-clip((Math.abs(u-.112)-.03)/.048);
    const lids=shape*(.016*bell(v,lidY+.012,.013)-.023*bell(v,lidY-.003,.006)+
      .013*bell(v,lidY-.013,.012)-.011*bell(v,lidY+.028,.011));
    const ridge=bell(u,.119,.071)*bell(v,4.722+1.24*sq(u-.103),.011);
    const furrow=.005*bell(v,4.908+.013*Math.cos(17*x),.012)*bell(u,.06,.147);
    const front=.029*cheek+.017*cheekbone+.026*jaw+.023*chin+.027*muzzle-
      .017*crease-.007*philtrum+lip-.01*mouthEnd+nose+wing+arch-fold-
      .032*eye+lids-.014*ridge-furrow;
    return at(x+.002*Math.sin(a*9+y*16),y+.001*Math.sin(a*11),z+f*front+.003*Math.sin(7*a+y*18));
  },metal,.584);
  for(const s of sides) {
    const eye=(x:number,y:number,z:number)=>at(x*s,y,z);
    oval(eye(.269,4.697,-.016),[.05,.102,.068],metal,s*.112);
    oval(eye(.306,4.713,-.002),[.017,.057,.036],dark,s*.09);
    cord([eye(.285,4.615,.001),eye(.309,4.665,-.041),eye(.307,4.775,-.038),
      eye(.294,4.787,.023),eye(.288,4.746,.037)],.012,metal,10,5);
  }
  // Short swept-back hair with a receding hairline. Start below the
  // scalp, lift to the combed ridges and close the crown at full height.
  const crown=(a:number,t:number):Vec3=>{
    const c=Math.cos(a),s=Math.sin(a);
    const front=Math.max(0,c),forehead=.253*Math.pow(front,.63);
    const edge=4.77+forehead+.046*bell(Math.abs(s),.61,.222)*front
      -.012*bell(Math.abs(s),.171,.277)*front-.119*Math.pow(Math.max(0,-c),2);
    const h=edge+(5.177-edge)*Math.sin(t*1.521);
    const r=Math.sqrt(1-sq((Math.max(4.854,h)-4.854)/.324));
    const comb=a-.523*t-.082*Math.sin(3*a)*t;
    const ripple=(.007*Math.sin(comb*24)+.005*Math.cos(comb*31))*(1-t*t);
    const embed=.042*(1-clip(t*9));
    return at((.29*r+ripple-embed)*s-.012*t,h,-.021+(.316*r+ripple-embed)*c-.018*t);
  };
  loft(Array.from({length:19},(_,i):Slice=>[i,0,0,1,1]),102,1,(_,a,t)=>crown(a,t),metal);
  for(let i=0;i<35;i++){
    const a=tau*i/35;
    const line=Array.from({length:8},(_,j)=>crown(a+.372*j/7,.058+j*.109));
    cord(line,.0031,dark,9,5);
  }
}

export const plinthHeight = .324;
export function chenBronze(g: CityGeometry, metal: THREE.Material, dark: THREE.Material, base: number) {
  const cast = casting(g, metal, dark, base + plinthHeight, -.225);
  trousers(cast);
  tunic(cast);
  sleeves(cast);
  overcoat(cast);
  portrait(cast);
}
