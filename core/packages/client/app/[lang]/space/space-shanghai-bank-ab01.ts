import { CylinderGeometry, IcosahedronGeometry, Vector3 } from 'three';
import { between, block, length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import { spanDeck } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';

// West garden of the east yacht lock, between the red cycle lane and the
// angled Huangpu promenade. Both pale paths and the open lawn along the
// lock show in the adjoining aerial tiles. Leave the dark apron to the east.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214189/439103
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439103
// https://www.gooood.cn/shanghai-north-bund-riverside-mountain-block-landscape-china-by-office-myp-inc-east-china-architectural-design-research-co-ltd.htm
// https://www.shhk.gov.cn/xwzx/002014/20181121/d590bc17-b6c4-4368-a8dd-df4528cad708.html
// Path widths, species, planter profiles and the division of the two
// colours of uplighting are inferred from the district landscape works.
const pos = (x:number,y:number,z:number): Vec3 => [x-906,y,z-205];
const jitter = (seed:number) => {
  const v = Math.sin(seed*83.189 + 14.725)*42571;
  return v-Math.floor(v);
};
const trails: Plan[] = [
  [[863.9,230.81],[863.87,228.21],[863.72,224.24],[863.12,221.48],
    [862.38,218.62],[862.38,215.29],[863.42,212.37],[864.62,209.62],
    [865.29,205.99],[865.14,203.63],[863.26,200.56],[861.57,197.36],
    [860.84,193.77],[861.13,190.28],[861.38,186.86]],
  [[876.32,230.97],[876.44,228.1],[876.57,224.48],[877.11,221.92],
    [878.12,219.65],[879.82,217.27],[880.32,214.49],[880.51,211.23],
    [880.62,207.87],[881.39,203.22],[881.52,199.79],[881.39,196.48],
    [879.62,193.74],[877.27,190.67],[874.53,187.15]],
];

export const bankAB01: ShanghaiSite = {
  key: 'bankAB01', ways: [], requires: [1322937147],
  build(lots, material) {
    const { g, finish, group } = block('Huishan west lock garden paths',[906,205],lots,material);
    const stone = new Members(g,finish('warm sawn granite',0xc1b79f,.041,.78,.142));
    const iron = new Members(g,finish('blackened steel',0x34403e,.49,.44,.062));
    const bark = new Members(g,finish('warm wood and bark',0x795a40,.041,.76,.194));
    const shade = new Members(g,finish('understorey',0x244938,.018,.88,.24));
    const green = new Members(g,finish('dark summer canopy',0x496e37,.022,.84,.38));
    const jade = new Members(g,finish('blue green backlight',0x417f70,.021,.88,.89));
    const lime = new Members(g,finish('yellow green front light',0x90ac51,.024,.85,.76));
    const tips = new Members(g,plantMaterial(finish('branch sprays',0xd5e7ac,.012,.79,.184)));
    const opal = new Members(g,finish('recessed amber lenses',0xffd394,.088,.34,2.02));

    // Surface elevations come from the 6.3 m cross slope of huishanEast.
    // Both paths land between the raised planting beds, clear of the rail.
    const grade = ([x,z]: Point) => {
      const line=234.2+(x-798.2)*2.3/79.2;
      return .057+.671*Math.min(1,Math.max(0,(z-line+12)/6.3));
    };
    function station(line:Plan, i:number, side:number, trim:number) {
      const a=offsetPoint(line,i,side);
      if (!trim || (i!==0 && i!==line.length-1)) return a;
      const b=offsetPoint(line,i===0?1:i-1,side);
      return between(a,b,trim/length(a,b));
    }
    for (const walk of trails) {
      const edge = (d:number, lift:number) => walk.map((_,i) => {
        const p=station(walk,i,d,lift*2);
        return pos(p[0],grade(p)+lift,p[1]);
      });
      spanDeck(g,stone.material,edge(-.773,0),edge(.773,0),.133);
      for (const s of [-1,1]) {
        spanDeck(g,iron.material,edge(s*.801-.035,.014),edge(s*.801+.035,.014),.119);
      }
      for (let i=1; i<walk.length-1; i++) {
        const l=offsetPoint(walk,i,-.75), r=offsetPoint(walk,i,.75);
        iron.strut(pos(l[0],grade(l),l[1]),pos(r[0],grade(r),r[1]),.018);
      }
    }

    // Model each tier as one section swept around the bend, with the
    // light tucked into the shadow below the slightly wider stone seat.
    function terrace(line: Plan) {
      const rail = (d:number, y:number) => line.map((_,i) => {
        const [x,z]=station(line,i,d,(.54-y)*.22);
        return pos(x,y,z);
      });
      const band = (m:Members, d0:number, d1:number, y:number, h:number) =>
        spanDeck(g,m.material,rail(d0,y),rail(d1,y),h);
      band(iron,-.176,.154,.292,.716);
      band(opal,.142,.203,.253,.139);
      band(bark,-.204,.224,.421,.146);
      band(stone,-.241,.274,.532,.14);
      for (let i=1; i<line.length; i++) {
        const a=line[i-1], b=line[i], dx=b[0]-a[0], dz=b[1]-a[1], w=length(a,b);
        const n=Math.ceil(w/.83);
        for (let j=0; j<n; j++) {
          const t=(j+.5)/n, r=.63+.33*jitter(j+i*26);
          const x=a[0]+dx*t+dz*.686/w, z=a[1]+dz*t-dx*.686/w;
          const leaf=new IcosahedronGeometry(1,0).scale(r,.51*r,r*.73).rotateY(x);
          g.add(leaf,j%5===1?green.material:shade.material,pos(x,.268,z));
        }
      }
    }
    terrace([[851.36,219.67],[853.09,221.44],[856.18,222.05],[860.63,221.98]]);
    terrace([[865.69,222.26],[868.36,222.76],[872.34,222.86],[874.11,221.91]]);
    terrace([[852.1,198.34],[854.03,198.74],[857.71,198.3],[858.62,197.74]]);
    terrace([[869.34,200.93],[872.53,201.36],[875.74,201.01],[878.22,199.77]]);

    for (const [path,i,d] of [[0,3,-1.36],[0,8,1.28],[1,5,1.36],[1,11,-1.28]]) {
      const [x,z]=offsetPoint(trails[path],i,d);
      const pole=(m:Members,top:number,base:number,lo:number,hi:number) =>
        g.add(new CylinderGeometry(top,base,hi-lo,8),m.material,pos(x,(lo+hi)/2,z));
      pole(iron,.07,.096,-.372,2.98);
      for (const side of [-1,1]) iron.strut(pos(x,2.83,z),pos(x+.243*side,3.87,z),.062,5);
      pole(opal,.404,.347,3.784,3.955);
      pole(iron,.467,.49,3.929,4.047);
    }

    // Sweep a tapered fork through its elbow. Sharing the middle ring
    // keeps the two branches joined even on tight upward turns.
    function twig(a:Vec3, b:Vec3, c:Vec3, angle:number) {
      const cross=new Vector3(-Math.sin(angle),0,Math.cos(angle));
      const up=new Vector3(...c).sub(new Vector3(...a)).cross(cross).normalize();
      const ring=(point:Vec3, radius:number) => Array.from({length:5},(_,i)=>{
        const t=i*Math.PI*2/5;
        return new Vector3(...point).addScaledVector(cross,Math.cos(t)*radius)
          .addScaledVector(up,Math.sin(t)*radius).toArray();
      });
      const start=ring(a,.063), elbow=ring(b,.041), end=ring(c,.019);
      for (let i=0; i<5; i++) {
        const j=(i+1)%5;
        bark.quad(start[i],start[j],elbow[j],elbow[i]);
        bark.quad(elbow[i],elbow[j],end[j],end[i]);
      }
    }

    // Irregular lobes, with an independent colour on the downward faces.
    // All six ribs meet at the tip. Avoid an equatorial seam where the two
    // light colours meet on the river side of a crown.
    function lobe(c:Vec3, radius:number, h:number, seed:number, upper:Members, under:Members) {
      const theta=jitter(seed)*6.28;
      const apex:Vec3=[c[0]+radius*.174,c[1]+h,c[2]-.14*radius];
      const base:Vec3=[c[0]-.11*radius,c[1]-h*.87,c[2]+.08*radius];
      const tier=(height:number, width:number, phase:number) => {
        const ring:Vec3[]=[];
        for (let i=0; i<6; i++) {
          const t=theta+i*Math.PI/3+phase;
          const r=radius*width*(.81+.3*jitter(seed+11*i+phase));
          ring.push([c[0]+Math.cos(t)*r,c[1]+h*(height+.22*jitter(seed+3*i)),c[2]+Math.sin(t)*r*.91]);
        }
        return ring;
      };
      const lower=tier(-.536,.868,0), belt=tier(-.063,1,.406), crest=tier(.504,.774,.174);
      for (let i=0; i<6; i++) {
        const j=(i+1)%6;
        under.triangle(base,lower[i],lower[j]);
        under.quad(lower[i],belt[i],belt[j],lower[j]);
        upper.quad(belt[i],crest[i],crest[j],belt[j]);
        upper.triangle(apex,crest[j],crest[i]);
      }
    }

    function tree(x:number,z:number,h:number,spread:number,id:number) {
      const fork=pos(x,h*.366,z);
      const radius=h*.021;
      g.add(new CylinderGeometry(radius*.58,radius,h*.419+.472,7),bark.material,pos(x,(h*.419-.472)/2,z));
      bark.strut(fork,pos(x+.234,h*.846,z-.143),radius*1.05,6);
      for (let i=0; i<11; i++) {
        const k=id*73+i*4.493, angle=id*.753+i*2.3996+.404*jitter(k);
        const run=spread*(.748-.058*i), dx=Math.cos(angle)*run, dz=Math.sin(angle)*run;
        const y=h*(.474+i*.039+.047*jitter(k+1));
        const tip=pos(x+dx,y,z+dz), mid=pos(x+dx*.63,y*.629+h*.113,z+dz*.508);
        twig(fork,mid,tip,angle);
        const r=spread*(.357+.227*jitter(k+2)), ry=Math.min(r*1.37,y-2.68);
        const side=(id+i)%4===1;
        const upper=i>6 ? green : side ? shade : jade;
        const underside=dz>0 && !side ? lime : i>6 ? shade : jade;
        lobe(tip,r,ry,k,upper,underside);
        // The packed Shanghai branch atlas resolves the outer leaf edge
        // close to the paths. The solid lobes carry the distant silhouette.
        for (let n=0; n<8; n++) {
          const a=angle+n*2.4, ax=Math.cos(a), az=Math.sin(a);
          const tilt=.22+1.03*jitter(k+4.19*n);
          const radius=r*(1.07+.23*jitter(k+n*.56));
          const end=(side:number, height:number):Vec3=>[
            tip[0]+radius*(ax*height-az*side),
            tip[1]+Math.min(ry*1.18,radius*tilt)*height,
            tip[2]+radius*(az*height+ax*side),
          ];
          tips.quad(end(-.315,.136),end(-.315,1),end(.315,1),end(.315,.136),.002,.995,.445,.005);
        }
      }
      // A narrow, shielded ground fitting at the foot of each trunk.
      const lamp=pos(x+.418,.113,z+.352);
      g.add(new CylinderGeometry(.213,.183,.273,8),iron.material,lamp);
      g.add(new CylinderGeometry(.163,.161,.047,8),opal.material,pos(x+.418,.252,z+.352));
    }
    const grove=[
      [854.63,193.65,9.83,3.35],[853.98,202.52,8.14,2.91],[853.18,211.82,9.31,3.12],
      [857.86,218.21,7.44,3.35],[867.96,215.81,8.54,3.27],[870.23,205.31,9.66,3.57],
      [874.12,194.92,8.76,3.36],[877.74,204.22,7.75,2.52],[878.24,209.31,8.03,2.51],
    ];
    // The narrow lawns stop before the fixed drains, bridge seating and
    // two raised landings. The trunks emerge from soil, outside the paving.
    const lawns:Plan[]=[
      [[851.33,193.38],[853.08,190.87],[856.72,190.78],[858.43,194.66],
        [857.38,198.01],[853.98,198.43],[852.09,198.17]],
      [[851.44,200.22],[855.72,200.31],[857.04,202.88],[855.34,206.75],
        [855.83,210.91],[860.47,214.62],[860.41,221.56],[853.48,220.93],[851.03,218.67]],
      [[866.04,212.16],[868.47,211.74],[870.19,216.58],[872.16,220.38],
        [871.77,222.42],[867.42,222.11],[865.21,221.53],[865.33,216.41]],
      [[867.88,204.46],[871.99,202.77],[873.46,206.94],[869.96,209.86],[867.42,208.76]],
      [[872.39,191.74],[875.94,192.47],[877.94,196.53],[877.16,199.78],
        [873.46,200.36],[871.95,197.54]],
      [[876.08,203.96],[878.82,202.45],[879.34,205.14],[879.09,211.83],
        [877.01,209.44],[875.97,206.63]],
    ];
    for (const lawn of lawns) {
      g.extrude({points:lawn.map(([x,z])=>[x-906,z-205])},-.123,.218,green.material);
    }
    grove.forEach(([x,z],i)=>{
      for (const d of [-1,1]) {
        const foliage=new IcosahedronGeometry(.39+.22*jitter(i+d),0).scale(1.28,.75,1.1).rotateY(i);
        g.add(foliage,d>0?shade.material:green.material,pos(x+d*.58,.286,z-.39));
      }
    });
    grove.forEach(([x,z,h,w],i)=>tree(x,z,h,w,i));
    for (const batch of [stone,iron,bark,shade,green,jade,lime,opal,tips]) batch.flush();
    return group();
  },
};
