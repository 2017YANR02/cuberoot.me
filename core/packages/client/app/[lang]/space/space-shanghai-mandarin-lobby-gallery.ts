import type { Vec3 } from './space-state';
import { tau, sides, type Fixture, type Lobby } from './space-shanghai-mandarin-lobby-kit';

const { sin, cos, abs, PI } = Math;
const noise = (x: number, y: number) => {
  const a = sin(121.135*x + 217.08*y) * 32476.347;
  return a - Math.floor(a);
};

// Miao Tong's forest runs along the public lobby. The mosaic is modelled
// as clusters of tesserae, with the branch structure continuous across
// colour batches. The bar on the other side has its own smaller composition.
function forest(k: Lobby, f: Fixture, width: number, height: number, nx: number, ny: number) {
  const { m, batch } = k;
  const trees = Array.from({ length: Math.ceil(width/1.56) }, (_, i) => ({
    root: (i + .5 + .51 * (noise(i,3)-.5)) * 1.56,
    lean: .65 * (noise(i,4)-.52),
    bend: .57 * (noise(i,23)-.37),
    trunk: .075 + .236*noise(i,95),
    crown: .26 + .31*noise(i,43),
  }));
  const w = width/nx, h = height/ny;
  for (let row=0; row<ny; row++) {
    const v = (row+.5)/ny, y = row*h+.154;
    const grove = trees.map(t => ({ ...t, line: t.root+t.lean*v+t.bend*sin(6*v+t.root) }));
    for (let col=0; col<nx; col++) {
      const u=(col+.5)*w, x=u-width/2;
      let wood=0;
      for (const t of grove) {
        if (abs(u-t.line)>2.8) continue;
        const stem = abs(u-t.line)/(t.trunk*(1.17-.813*v));
        wood = Math.max(wood, 1.62-stem);
        for (const dir of sides) {
          const tip = (v-t.crown-.083*dir)*height;
          if (tip<0 || tip>2.55) continue;
          const reach = dir*(.87*tip+.19*sin(2.7*tip+t.root)*tip);
          const branch = abs(u-t.line-reach)/(.166-.053*tip);
          wood = Math.max(wood, 1.42-branch);
        }
      }
      const fleck = noise(col+.72,row), cloud = noise(Math.floor(col/2), Math.floor((row+.1)/2));
      const pool = .5+.22*sin(1.63*u+7*v)+.11*cos(2.57*u-11*v)+.18*cos(7.63*v-.58*u);
      const mineral = .54*sin(.516*u-3.26*v)+.55*cos(.29*u+1.2*v);
      const light = pool+.36*(fleck-.39)+.28*(cloud-.47)+.12*v;
      const color = wood>.68+.51*fleck ? (fleck>.64 ? m.bronze : m.ebon)
        : wood>.26+.42*fleck ? (mineral>.2 ? m.green : m.rosewood)
        : mineral>.33-.12*cloud ? (light>.9 ? m.citrine : light>.71 ? m.mint : light>.42 ? m.fern : m.green)
        : light>.99 ? m.ivory : light>.82 ? m.citrine : light>.58 ? m.ochre
        : light>.37 ? m.russet : light>.21 ? m.umber : m.bronze;
      const x0=x-w*.49, x1=x+w*.49, y1=y+h*.976, z=.009+.009*noise(col,row*.79);
      const a=f.p(x0,y,z), b=f.p(x1,y,z+.006*(fleck-.46));
      const c=f.p(x1,y1,z+.005*(cloud-.5)), d=f.p(x0,y1,z);
      const reflect=.61+.38*noise(7+col,19+row), gleam=.015+.258*fleck**8;
      batch(color).quad(a,b,c,d,reflect,-gleam,reflect,-gleam);
    }
  }
}

// Angled wedding-band luminaires. The facets, inboard light channel and
// suspension wires are independent of the viewer and remain legible at night.
function chandelier(k: Lobby, f: Fixture, r: number, level: number, tilt: number) {
  const { m, batch } = k;
  const n = r>1.8 ? 84 : r>1.2 ? 64 : 44;
  const p = (i: number, radial: number, h: number) => {
    const a = (i%n)*tau/n, z = sin(a)*(r+radial);
    return f.p(cos(a)*(r+radial), level+h*cos(tilt)-z*sin(tilt), z*cos(tilt)+h*sin(tilt));
  };
  for (let i=0; i<n; i++) {
    const shade = i%3===0 ? m.crystal : i%2===0 ? m.glow : m.amber;
    const tooth = i%2===0 ? .016 : -.013;
    const track = (i: number, offset: number) => [
      p(i,-.085,-.075), p(i,-.054,-.138), p(i,.067,-.138),
      p(i,.111+offset,-.076), p(i,.111+offset,.078),
      p(i,.078,.132), p(i,-.085,.132),
    ];
    const a = track(i,tooth), b = track(i+1,-tooth+.003);
    const bands = [m.brass,m.glow,m.crystal,shade,m.brass,m.nickel,m.amber];
    for (let j=0;j<bands.length;j++) {
      const t = (j+1)%bands.length;
      batch(bands[j]).quad(a[j], a[t], b[t], b[j]);
    }
    if (i%(n/4)===0) {
      const bottom=p(i,0,.131), top: Vec3 = [bottom[0],7.72,bottom[2]];
      batch(m.nickel).strut(bottom,top,.012);
      batch(m.bronze).strut(top,[top[0],top[1]-.035,top[2]],.138,8);
    }
    if (i%12===0) k.lamp(p(i,0,.152));
  }
}

function tideStone(k: Lobby, station: number) {
  const { m, batch } = k, f = k.frame(1.31, station, -PI/2);
  k.contact(f,2.44,.692);
  f.box(m.ebon,0,.045,0,2.38,.09,.674);
  f.turned(m.slate,[[1.398,.0815],[1.562,.4005],[1.49,.4615]],24,.312);
  for (let i=0;i<4;i++) {
    const r=.349+i*.193;
    const ripple=(j: number, radius: number) =>
      f.p(-.169+radius*cos(tau*j/27),.4625,.35*radius*sin(tau*j/27));
    for (let j=0;j<27;j++) {
      batch(m.nickel).quad(ripple(j,r-.006),ripple(j+1,r-.006),
        ripple(j+1,r+.006),ripple(j,r+.006));
    }
  }
}

// The smaller sculpture in front of the forest fans outward from a dark
// pedestal. The folded glass ribbons change depth as they turn upwards.
function glassFan(k: Lobby) {
  const { m, batch } = k, f=k.frame(1.45,19.35,-PI/2);
  k.contact(f,3.012,.973);
  f.box(m.ebon,0,.113,0,2.91,.222,.914);
  f.box(m.brass,0,.203,0,2.952,.03,.941);
  f.box(m.slate,0,.437,0,3.011,.452,.975);
  f.disc(m.ebon,0,.693,0,.338,.083,.27,16,.72);
  f.disc(m.bronze,0,1.053,0,.105,.643,.076);
  for (let i=0;i<18;i++) {
    const spread=(i-8.5)/8.5, a=1.224*spread;
    const radius=1.32+.22*cos(4.72*spread)+.24*sin(6.17*spread);
    const blade=(j: number, side: number, depth = 0) => {
      const u=j/10, ang=a+.227*sin(u*4.12-2*spread)+side*(.064+.045*u);
      return f.p((.13+u*radius)*sin(ang),1.091+(.13+u*radius)*cos(ang),
        .21*sin(u*5.9+spread*4.11)+.041*side+.019*(i%2)+.035*(1-side*side)+depth);
    };
    for (let j=0;j<10;j++) {
      const left=blade(j,-1), right=blade(j,1), top=blade(j+1,1), end=blade(j+1,-1);
      const middle=blade(j,0), next=blade(j+1,0);
      batch(m.crystal).quad(left,middle,next,end);
      batch(i%4===0 ? m.nickel : m.crystal).quad(middle,right,top,next);
      batch(m.nickel).quad(blade(j,-1,-.012),blade(j+1,-1,-.012),
        blade(j+1,1,-.012),blade(j,1,-.012));
      if(j===9) batch(m.brass).strut(top,end,.019);
    }
  }
}

export function gallery(k: Lobby) {
  const { m, frame }=k;
  const f=frame(.17,19.35,-PI/2);
  f.box(m.bronze,0,3.72,-.225,28.41,7.44,.45);
  f.box(m.slate,0,.081,.01,28.448,.163,.112);
  f.box(m.amber,0,6.764,.041,28.36,.034,.132);
  f.box(m.ebon,0,7.126,.018,28.422,.669,.113);
  f.box(m.brass,0,6.822,.091,28.441,.065,.102);
  forest(k,f,28.35,6.54,186,43);
  const bar=frame(-.281,19.35,PI/2);
  forest(k,bar,13.91,3.93,92,26);
  bar.box(m.limestone,0,5.025,.081,13.978,1.872,.161);
  for (const side of sides) {
    f.box(m.brass,side*14.2,3.724,-.23,.064,7.449,.594);
    bar.box(m.rosewood,side*10.548,2.96,.037,7.125,5.92,.071);
    for(let j=0;j<18;j++) {
      const x=side*(7.196+j*.385);
      bar.box(m.burl,x,2.96,.097,.089,5.92,.066);
    }
    bar.box(m.brass,side*6.96,2.071,.092,.088,4.136,.137);
  }
  glassFan(k);
  for(const d of [9.31,29.58]) tideStone(k,d);
  for(const [x,d,r,h,t,az] of [
    [4.89,7.19,1.858,5.15,-.201,.47], [5.66,11.96,2.062,5.82,.291,1.02],
    [4.65,13.57,1.087,4.43,-.239,.188], [4.84,17.94,1.729,5.276,.216,.37],
    [5.33,23.39,2.284,5.826,-.282,.421], [4.157,24.16,1.267,4.28,.191,1.433],
    [4.77,28.6,1.819,5.041,.177,1.618], [5.75,32.56,1.604,5.665,-.279,.108],
  ]) chandelier(k,frame(x,d,az),r,h,t);
}
