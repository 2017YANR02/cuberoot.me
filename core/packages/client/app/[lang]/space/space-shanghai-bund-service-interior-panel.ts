import * as THREE from 'three';
import type { Foyer, Frame } from './space-shanghai-bund-service-interior-kit';
import { sides } from './space-shanghai-bund-service-interior-kit';

// Original non-figurative relief, using the vertical format, colours and
// density of the backlit panel in the owner's 2023 photograph. The washes
// are clipped at pigment boundaries so adjacent shapes meet without decals.
type PigmentPoint = [x: number, y: number, value: number];
const width = 2.914, height = 8.631;
const hash = (i: number) => {
  const n = Math.sin(i*63.671 + 19.73)*23842.14547;
  return n - Math.floor(n);
};

function pigment(x: number, y: number) {
  const a = x+.248*Math.sin(4.83*y+1.78*x)+.093*Math.sin(13.6*y+3.981*x);
  const b = y+.318*x+.219*Math.cos(3.04*x+2.63*y)+.084*Math.cos(15.93*x+8.92*y);
  const veil = (u: number, v: number, w: number, h: number) => Math.exp(-(((a-u)/w)**2+((b-v)/h)**2));
  const stain = .328*veil(.53,1.47,1.79,.89) + .412*veil(-.84,2.2,1.053,1.435)
    + .345*veil(.438,4.483,2.39,2.01) + .38*veil(-.641,6.161,1.413,1.711)
    + .364*veil(.985,6.62,.89,.873) + .318*veil(-1.235,7.566,.761,.815);
  const curl = .095*Math.sin(8.51*b+2.043*Math.sin(7.548*a))+.068*Math.cos(10.541*a-3.406*b);
  const fold = .356*veil(.683,2.113,.446,.917) + .365*veil(-.697,5.224,.673,.564)
    + .175*veil(-.854,6.731,.943,.222) + .238*veil(.914,5.117,.431,.189);
  const jade = .482*veil(-.928,7.818,.852,.385) + .38*veil(.69,5.638,.513,.176)
    + .492*veil(.215,3.69,.331,.49) + .525*veil(.54,2.274,.251,.368);
  return .316 + stain + fold + curl + .06*Math.sin(25.81*b-7.2*a) - jade;
}

function relief(k: Foyer, f: Frame) {
  const {m} = k;
  const palette = [m.celadon,m.pearl,m.blush,m.coral,m.sienna,m.plum];
  const edges = [-Infinity,.247,.41,.668,.87,1.052,Infinity];
  const batches = palette.map(() => [] as number[]);
  const cols = 23, rows = 70;
  function vertex(i: number, j: number): PigmentPoint {
    const key = (cols+1)*j+i;
    const x = width*((i+(i && i<cols ? (hash(2*key)-.5)*.59 : 0))/cols-.5);
    const y = height*(j+(j && j<rows ? (hash(2*key+1)-.5)*.59 : 0))/rows;
    return [x,y,pigment(x,y)];
  }
  function clip(p: PigmentPoint[], t: number, above: boolean): PigmentPoint[] {
    const path: PigmentPoint[] = [];
    for (let i=0;i<p.length;i++) {
      const a=p[i], b=p[(i+1)%p.length];
      if ((a[2]>=t)===above) path.push(a);
      if ((a[2]>=t)===(b[2]>=t)) continue;
      const k = (t-a[2])/(b[2]-a[2]);
      path.push([a[0]+k*(b[0]-a[0]), a[1]+k*(b[1]-a[1]), t]);
    }
    return path;
  }
  function triangle(a: PigmentPoint, b: PigmentPoint, c: PigmentPoint) {
    const low = Math.min(a[2],b[2],c[2]), high = Math.max(a[2],b[2],c[2]);
    for (const [i,batch] of batches.entries()) {
      if (edges[i]>high || edges[i+1]<=low) continue;
      const polygon = clip(clip([a,b,c],edges[i],true),edges[i+1],false);
      for (let n=1;n<polygon.length-1;n++) {
        const u=polygon[0], v=polygon[n], w=polygon[n+1];
        const cross = (v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0]);
        if (cross<.000001) continue;
        for (const [x,y,value] of [u,v,w]) batch.push(x,y,.089+value*.007);
      }
    }
  }
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const a=vertex(i,j), b=vertex(i+1,j), c=vertex(i+1,j+1), d=vertex(i,j+1);
    if (hash(i+23*j)>.5) { triangle(a,b,c); triangle(a,c,d); }
    else { triangle(a,b,d); triangle(b,c,d); }
  }
  for (const [i,xyz] of batches.entries()) {
    if (!xyz.length) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(xyz.length*2/3),2));
    geo.computeVertexNormals();
    f.add(palette[i],geo);
  }
  // Thin streaks of leaf and ink follow the diagonal washes. Each clipped
  // pigment region has a solid lightbox face behind it at the same extent.
  for (let j=0;j<27;j++) for (let i=0;i<9;i++) {
    const key = i+9*j+703;
    const u = width*((i+.33+.29*hash(key))/9-.5), h = height*(j+.45+.158*hash(-key))/27;
    const mat = [m.gold,m.pearl,m.plum,m.celadon,m.sienna][Math.floor(hash(key+104)*5)];
    const a = .055+.092*hash(6*key), b = .006+.023*hash(3*key);
    if (pigment(u,h)<.41 || Math.abs(u)+a>width/2 || h+a>height || h-a<0) continue;
    const angle = -.658+.46*Math.sin(h*2.14-u*1.43)+.515*hash(-key);
    const stroke = new THREE.Shape();
    stroke.moveTo(-a,-b*.4);
    stroke.quadraticCurveTo(-a*.22,b*.986,a,b*.319);
    stroke.lineTo(a*.43,-b*.567);
    stroke.quadraticCurveTo(0,-b*1.068,-a,-b*.4);
    const geo = new THREE.ShapeGeometry(stroke,3);
    f.add(mat,geo.rotateZ(angle),u,h,.101);
  }
}

function barrier({ m, gallery, contact }: Foyer) {
  const stations = [-1.962,-.688,.688,1.962];
  for (const [i,x] of stations.entries()) {
    const post = gallery.place(x,0,1.121);
    contact(post.at(0,0,0),.246,.237);
    post.disc(m.ink,0,.009,0,.131,.018,16);
    post.lathe(m.gold,0,0,[[.141,.013],[.141,.025],[.132,.035],[.082,.041],[.046,.053],
      [.032,.078],[.026,.087],[.023,.115],[.022,.746],[.032,.765],[.033,.82],[.023,.831]],16);
    post.disc(m.umber,0,.778,0,.034,.013,14);
    post.oval(m.gold,0,.855,0,.042,.044,.042,12);
    if (!i) continue;
    const span=x-stations[i-1];
    post.tube(m.umber,[[-span+.066,.784,0],[-span*.756,.62,0],[-span/2,.561,0],
      [-span*.244,.62,0],[-.066,.784,0]],.014,19,false,7);
    for (const [u,s] of [[-span,1],[0,-1]]) {
      post.add(m.gold,new THREE.TorusGeometry(.021,.006,5,12),u+.042*s,.795,0);
      post.bar(m.gold,[u+.055*s,.794,0],[u+.128*s,.74,0],.036);
    }
  }
}

export function artWall(k: Foyer) {
  const { gallery:f, m } = k;
  f.box(m.umber,0,4.47,.023,3.148,8.923,.071);
  f.box(m.pearl,0,4.47,.064,3.093,8.874,.039);
  f.box(m.diode,0,4.47,.08,2.964,8.71,.012);
  for (const side of sides) {
    f.box(m.gold,side*1.556,4.471,.067,.018,8.883,.057);
    f.box(m.chrome,side*1.481,4.47,.085,.013,8.739,.042);
    f.box(m.diode,side*1.509,4.47,.087,.035,8.688,.016);
    f.box(m.gold,0,4.47+side*4.372,.083,2.973,.019,.046);
  }
  f.box(m.dark,0,.048,.063,3.232,.094,.196);
  relief(k,f.place(0,4.47-height/2,0));
  barrier(k);
}
