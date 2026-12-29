import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, length, onFace, panel, removeCollinearCaps, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// East of the main alley at Huimin Road, the short interior row tapers
// towards Huimin Road. Use the actual front and rear boundaries throughout.
// https://www.openstreetmap.org/way/1371845609
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214185/439102
// https://www.shhk.gov.cn/xwzx/002006/20190508/7199b7c0-1af5-4569-b321-b3e6f25eeab3.html
// https://blog.sina.com.cn/s/blog_5d1bdf480102w2n8.html
// The district records blue-grey brick, timber floors and varied narrow
// stone portals. The photographed south entrance has red-brown casements,
// curved brick heads and small tiles. The aerial gives a dark russet roof
// and pale court edge. Four bays, reveals and carvings are interpretations,
// not an attribution of an individual address or of the old public arch.
type Cut = [centre: number, bottom: number, width: number, top: number];
type Mat = THREE.Material;
const way = 1371845609, bayCount = 4;
const court = 2.39, eaves = 7.34, apex = 9.56, curb = 2.866;
const pair = [-1, 1] as const;

export const bankU01: ShanghaiSite = {
  key: 'bankU01', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Jinyang Lane tapered east row', [837, -68], lots, material);
    g.group.position.y = -1.002;
    const [a, b, c, d] = outline(way);
    const span = length(a, b), half = span / 2, pitch = span / bayCount;
    const depth = (length(a,d) + length(b,c)) / 2, ridge = court + .485 * (depth - court);
    // Positive out faces the southeast. Carry the slight rotation of the
    // rear line into the gable loft, courtyard partitions and tiled slopes.
    const lane: Face = (u, y, out = 0) => {
      const t = .5 + u/span, h = -out/depth;
      const axis = (i: number) => (a[i] + (b[i]-a[i])*t)*(1-h) + (d[i] + (c[i]-d[i])*t)*h;
      return [axis(0), y, axis(1)];
    };
    const hall: Face = (u,y,z=0) => lane(u,y,z-court);
    const rear: Face = (u,y,z=0) => lane(-u,y,-depth-z);
    const brick = exteriorFinish(finish('pale grey bricks', 0x98a6a3, .044, .799, .118), 'brick');
    const arch = exteriorFinish(finish('red brick dressings', 0xa55c49, .051, .712, .121), 'brick');
    const clay = exteriorFinish(finish('russet clay tiles', 0x6e4940, .049, .819, .069), 'tile');
    const granite = heritageFinish(finish('dressed stone', 0xd7c8ae, .066, .715, .171), 'granite');
    const dark = heritageFinish(finish('black lacquer', 0x342520, .153, .428, .077), 'wood');
    const sash = heritageFinish(finish('red oxide paint', 0x773f32, .11, .546, .127), 'wood');
    const iron = finish('aged fittings', 0x927b5b, .51, .342, .128);
    const pane = heritageFinish(finish('cool reflections', 0x516673, .333, .191, .048), 'window');
    const amber = heritageFinish(finish('occupied rooms', 0xe3bb87, .152, .295, .772), 'window');
    const batten = new Members(g, dark), pipe = new Members(g, iron), roll = new Members(g, clay);
    const box = (f: Face, m: Mat, x: number, y: number, z: number, w: number, h: number, l: number) =>
      panel(g, f, [w,h,l], [x,y,z], m);

    function solid(f: Face, profile: Plan, z: number, thickness: number, m: Mat, holes: Cut[] = []) {
      const shape = new THREE.Shape(profile.map(([x,y]) => new THREE.Vector2(x,y)));
      for (const [x,lo,w,hi] of holes) {
        const cut = new THREE.Path();
        cut.moveTo(x-w/2,lo);
        cut.lineTo(x+w/2,lo);
        cut.lineTo(x+w/2,hi);
        cut.lineTo(x-w/2,hi);
        cut.closePath();
        shape.holes.push(cut);
      }
      const mesh = new THREE.ExtrudeGeometry(shape, {depth:thickness, bevelEnabled:false});
      removeCollinearCaps(mesh);
      onFace(g,f,mesh.translate(0,0,z),m);
    }
    function facade(f: Face, top: number, holes: Cut[]) {
      const l = half-.149;
      solid(f, [[-l,-.064],[l,-.064],[l,top],[-l,top]], -.224,.224,brick,holes);
    }
    function window(f: Face, [x,y,w,hi]: Cut, n: number, occupied: boolean) {
      const h = hi-y, cy = y+h/2;
      // Deep masonry reveal, back glazing, vertical leaves and high
      // transom. The bed and the gauged header both turn into the reveal.
      box(f, occupied ? amber : pane, x,cy,-.192,w+.025,h+.018,.052);
      for (let i=0;i<=n;i++) {
        const end = i===0 || i===n;
        box(f, end ? dark : sash, x+(i/n-.5)*w,cy,-.108,end ? .095 : .057,h+.021,.136);
      }
      for (const k of [0,.379,.737,1]) {
        box(f,sash,x,y+h*k,-.087,w+.028,k === .379 ? .031 : .068,.152);
      }
      box(f,granite,x,y-.047,-.021,w+.295,.126,.325);
      box(f,arch,x,hi+.122,.035,w+.353,.192,.112);
      box(f,granite,x,hi+.121,.074,.165,.226,.092);
      for (const s of pair) box(f,arch,x+s*(w/2+.084),y+.076,.011,.163,.145,.089);
    }

    // Segmental stone crowns with a red tympanum. Each voussoir is a
    // wedge following the arch, with a separately projected keystone.
    function portal(x: number, index: number) {
      const f: Face = (u,y,z=0) => lane(x+u,y,z);
      const rise = [.39,.472,.434,.355][index], radius = 1.124;
      const line = (t:number) => 2.824 + rise*(1-t*t);
      const top: Plan = [];
      for (let j=0;j<=12;j++) top.push([radius*(j/6-1),line(j/6-1)]);
      solid(f,[[-radius,2.772],...top,[radius,2.772]],-.216,.332,arch);
      for (let i=-4;i<=4;i++) {
        const v = (i-.498)/4.5, w = (i+.498)/4.5, key = i===0;
        const bottom = key ? .124 : .033, width = radius+.061;
        solid(f,[[v*radius,line(v)-bottom],[w*radius,line(w)-bottom],
          [w*width,line(w)+.111],[v*width,line(v)+.111]],-.162,key ? .386 : .336+(i%2)*.013,granite);
      }
      box(f,granite,0,.116,-.022,1.718,.249,.403);
      box(f,granite,0,2.655,-.013,1.978,.188,.397);
      box(f,dark,0,2.778,.042,2.265,.077,.316);
      for (const s of pair) {
        box(f,granite,s*.752,1.366,-.042,.213,2.53,.343);
        box(f,granite,s*.756,.364,-.026,.302,.488,.394);
        box(f,arch,s*.779,2.465,.022,.331,.198,.389);
        box(f,granite,s*.782,2.549,.039,.377,.084,.403);
        box(f,arch,s*.882,1.446,.003,.092,1.897,.11);
        // Deep double leaves and the two faceted metal ring pulls.
        box(f,dark,s*.328,1.398,-.129,.649,2.354,.138);
        for (const h of [.453,1.42,2.329]) box(f,sash,s*.325,h,-.038,.638,.075,.061);
        for (const u of [.073,.576]) box(f,dark,s*u,1.405,-.015,.065,2.164,.06);
        box(f,iron,s*.191,1.434,-.007,.124,.175,.086);
        const ring = new THREE.TorusGeometry(.087,.013,4,10);
        onFace(g,f,ring.translate(s*.191,1.346,.038),iron);
        const leaf: Plan = [[.111,2.862],[.381,2.865],[.62,2.934],[.371,2.922],[.214,3.019]];
        solid(f,leaf.map(([u,v])=>[s*u,2.866+(v-2.866)*rise/.415]),.103,.063,granite);
      }
      const boss = new THREE.CylinderGeometry(.079,.11,.072,10).rotateX(Math.PI/2);
      onFace(g,f,boss.translate(0,2.875+.224*rise,.145),granite);
    }
    const gates: Cut[] = [], halls: Cut[] = [], back: Cut[] = [];
    for (let j=0;j<bayCount;j++) {
      const x = (j+.5)*pitch-half;
      gates.push([x,.191,1.313,2.594]);
      portal(x,j);
      const lower: Cut = [x,.342,3.01,3.246], upper: Cut = [x,4.412,2.667,6.772];
      halls.push(lower, upper);
      window(hall,lower,5,j===2);
      window(hall,upper,4,j===0||j===3);
      // Split the painted upper casements at the meeting rail. A pair
      // of slatted shutters is folded against the masonry on each side.
      for (const sign of pair) {
        const outer = x+sign*1.743;
        box(hall,dark,outer,5.595,.036,.539,2.251,.119);
        for (const side of pair) box(hall,sash,outer+side*.231,5.593,.109,.089,2.316,.082);
        for (let k=0;k<10;k++) {
          const y = 4.621+.214*k;
          const slat = new THREE.BoxGeometry(.422,.124,.039).rotateX(-.427);
          onFace(g,hall,slat.translate(outer,y,.122),sash);
        }
      }
      const service: Cut = [x+1.104,.128,1.121,2.816];
      const kitchen: Cut = [x-.737,1.041,1.653,2.932];
      const stair: Cut = [x,4.491,2.059,6.563];
      back.push(kitchen, stair, service);
      window(rear,kitchen,2,j===1||j===2);
      window(rear,stair,3,j===3);
      box(rear,granite,service[0],.107,-.051,1.409,.225,.352);
      box(rear,dark,service[0],1.471,-.158,1.161,2.727,.113);
      box(rear,arch,service[0],2.906,.017,1.476,.173,.143);
      box(rear,j===1?amber:pane,service[0],2.146,-.089,.877,.946,.053);
      for (const k of [1.695,2.121,2.557]) box(rear,sash,service[0],k,-.043,.942,.058,.059);
      box(rear,iron,service[0]-.407,1.279,-.062,.093,.205,.138);
      // Gate wall coping returns end before the carved work.
      for (const s of pair) {
        const wall = pitch/2-.926;
        box(lane,granite,x+s*(.917+wall/2),.209,.031,wall,.384,.135);
        box(lane,arch,x+s*(.925+wall/2),.444,.019,wall-.01,.083,.092);
        const side = pitch/2-1.131;
        box(lane,arch,x+s*(1.122+side/2),curb-.026,-.084,side,.107,.335);
        box(lane,granite,x+s*(1.117+side/2),curb+.056,-.091,side+.006,.073,.38);
      }
    }
    facade(lane,curb,gates);
    facade(hall,eaves,halls);
    facade(rear,eaves,back);
    box(lane,granite,0,.043,-court/2,span-.223,.213,court+.021);
    // Courtyard walls stop at the hall and leave every court open to sky.
    for (let i=1;i<bayCount;i++) {
      const x = i*pitch-half;
      box(lane,brick,x,1.478,-court/2,.172,2.736,court-.27);
      box(lane,granite,x,2.887,-court/2,.221,.113,court-.199);
    }

    // Raised fire walls at the exposed gable ends. The brick cap follows
    // the two different pitches where the building narrows to the rear.
    for (const s of pair) {
      const f: Face = (u,y,z=0) => lane(s*(half+z),y,-s*u-depth/2);
      const u = (distance:number) => s*(distance-depth/2);
      const first = u(court-.013), last = u(depth+.017), crest = u(ridge);
      const outline: Plan = [[u(-.019),-.086],[last,-.086],[last,eaves+.258],
        [crest,apex+.258],[first,eaves+.258],[first,curb+.052],[u(-.019),curb+.052]];
      const cuts: Cut[] = [];
      for (const station of [court+2.814,depth-2.432]) {
        const upper: Cut = [u(station),4.723,1.38,6.598];
        cuts.push(upper);
        window(f,upper,2,s===-1 && station<ridge);
        if (s>0) {
          const lower: Cut = [u(station),1.208,1.461,3.092];
          cuts.push(lower);
          window(f,lower,2,station>ridge);
        }
      }
      solid(f,outline,-.212,.212,brick,cuts);
      const attic = u(ridge-.38);
      box(f,arch,attic,7.981,.048,1.198,1.269,.131);
      box(f,dark,attic,7.994,.117,.896,.95,.077);
      for (let i=-2;i<=2;i++) box(f,sash,attic,7.984+i*.169,.175,.975,.078,.091);
      box(f,granite,attic,7.424,.096,1.317,.132,.202);
      for (const y of [.351,3.851,7.098]) {
        box(f,arch,(first+last)/2,y,.033,depth-court,.155,.109);
      }
      // Rain-streaked end plinth and the iron straps at the floor joists.
      box(f,granite,(last+u(0))/2,.137,.036,depth-.073,.273,.109);
      for (let i=0;i<4;i++) {
        const x = u(court+1.323+i*3.374);
        box(f,iron,x,3.856,.091,.088,.446,.11);
        box(f,iron,x,3.856,.134,.33,.078,.065);
      }
      for (const x of [first+s*.173,last-s*.173]) {
        box(f,arch,x,eaves/2,.017,.264,eaves+.04,.103);
        for (let j=0;j<10;j++) box(f,arch,x,.624+.691*j,.062,.456,.137,.025);
      }
      solid(f,[[first-s*.046,eaves+.202],[crest,apex+.202],[last+s*.046,eaves+.202],
        [last+s*.046,eaves+.343],[crest,apex+.343],[first-s*.046,eaves+.343]],-.241,.293,arch);
    }

    // Each pitched roof has a solid soffit and an overhanging eave. Round
    // tile rolls run down the fall. The darker fascia supports the gutter.
    function cover(lo:number,hi:number,yl:number,yh:number) {
      const f: Face = (u,y,z=0) => lane(z,y,-u);
      solid(f,[[lo,yl-.185],[hi,yh-.185],[hi,yh],[lo,yl]],-half+.136,span-.272,clay);
      for (let i=1;i<62;i++) {
        const x = (i/62-.5)*(span-.369);
        roll.strut(lane(x,yl+.005,-lo),lane(x,yh+.005,-hi),.075,5);
      }
    }
    cover(court-.388,ridge,eaves+.031,apex+.099);
    cover(ridge,depth+.267,apex+.099,eaves+.067);
    batten.strut(lane(-half+.115,apex+.106,-ridge),lane(half-.115,apex+.106,-ridge),.217,8);
    for (const [f,d] of [[hall,.388],[rear,.267]] as const) {
      box(f,dark,0,eaves-.122,d-.014,span-.209,.171,.107);
      pipe.strut(f(-half+.194,eaves-.076,d+.057),f(half-.194,eaves-.076,d+.057),.115,7);
      for (const s of pair) {
        const x = s*(half-.482);
        pipe.chain([f(x,.201,.051),f(x,eaves-.514,.051),f(x,eaves-.067,d+.057)],.122,7);
        for (const y of [.662,3.482,6.614]) box(f,iron,x,y,.065,.173,.061,.204);
      }
      box(f,arch,0,3.826,.014,span-.311,.184,.089);
      box(f,granite,0,3.932,.046,span-.283,.092,.132);
    }
    batten.flush();
    pipe.flush();
    roll.flush();
    return group();
  },
};
