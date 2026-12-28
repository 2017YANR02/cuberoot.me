import * as THREE from 'three';
import { block, front, length, onFace, panel, scaled, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// East side of Zhoushan Road, facing the long row across the street.
// https://www.openstreetmap.org/way/496407719
// Hongkou's survey shows paired arched iron gates, grey brick, red joinery
// and short awnings on the two-storey street houses.
// https://www.shhk.gov.cn/qyfwy/030002/030002002/030002002005/20250327/611fcdac-aaa4-4244-b4bc-e90e5b292955.html
// Bay counts, attic profile, rear elevations and lighting are estimates.
const way = 496407719;

// Segmental arch from its spring line to the crown and back. Keeping the
// sample angles identical gives the brick header a continuous inner reveal.
function arch(x: number, spring: number, radius: number, rise: number): Plan {
  return Array.from({ length: 9 }, (_, i) => {
    const angle = i * Math.PI / 8;
    return [x+radius*Math.cos(angle), spring+rise*Math.sin(angle)];
  });
}

function profile(points: Plan) {
  return new THREE.Shape(points.map(([x,y]) => new THREE.Vector2(x,y)));
}

export const bankC09: ShanghaiSite = {
  key: 'bankC09',
  ways: [way],
  build(lots, material) {
    const { g, finish, outline, group } = block('Zhoushan Road east shophouses', [658.75,-276.9], lots, material);
    g.group.position.y = -1;
    const plan = outline(way);
    const brick = exteriorFinish(finish('grey brick', 0x8c8980, .02, .84, .088), 'brick');
    const archBrick = exteriorFinish(finish('burnt headers', 0x9d5340, .02, .78, .105), 'brick');
    const stone = exteriorFinish(finish('lime dressings', 0xd5c7ad, .02, .79, .142), 'dash');
    const timber = finish('red sash', 0x74332a, .09, .49, .084);
    const iron = finish('wrought iron', 0x292c30, .46, .49, .043);
    const shade = finish('shaded windows', 0x365061, .31, .25, .067);
    const warm = finish('inhabited rooms', 0xba8d5b, .14, .37, 1.13);
    const tile = exteriorFinish(finish('clay pantiles', 0x9c4e38, .04, .81, .087), 'tile');
    const canvas = finish('red canvas', 0xb52925, .018, .76, .176);
    const long = front(plan[0], plan[1]);
    const width = length(plan[0], plan[1]);

    // The rear yard is cut out of both the foundation and upper floor.
    const courses = scaled(plan,1.003,[4.2,-4.28]);
    g.extrude({ points: courses }, -.002, .387, stone);
    g.extrude({ points: plan }, .37, 7.25, brick);
    g.extrude({ points: courses }, 7.602, .166, stone);
    function relief(face: Face, shape: THREE.Shape, depth: number, offset: number, mat: THREE.Material) {
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
      // The two perforated walls bury their back caps in the masonry core.
      if (shape.holes.length) {
        const keep: number[] = [];
        const n = geo.getAttribute('normal');
        for (let i=0; i<n.count; i+=3) if (n.getZ(i)>-.99) keep.push(i,i+1,i+2);
        geo.setIndex(keep);
      }
      onFace(g, face, geo.translate(0,0,offset), mat);
    }

    function frontage(face: Face, span: number, count: number, main: boolean) {
      const pitch = (span-.56)/count;
      const lo = main ? .15 : .164, hi = main ? 7.644 : 7.637;
      const skin = profile([[-span/2,lo],[span/2,lo],[span/2,hi],[-span/2,hi]]);
      const box = (mat: THREE.Material, x: number, y: number, d: number, w: number, h: number, depth: number) =>
        panel(g, face, [w,h,depth], [x,y,d], mat);
      for (let i=0; i<count; i++) {
        const x = (i+.5-count/2)*pitch;
        const entry = main ? i%6 < 2 : i === 1;
        for (let floor=0; floor<2; floor++) {
          const gate = entry && !floor;
          const bottom = floor ? 4.65 : gate ? .245 : 1.04;
          const spring = floor ? 6.53 : gate ? 2.625 : 2.86;
          const rise = floor ? .305 : gate ? .846 : .489;
          const r = floor ? .799 : gate ? .89 : .86;
          const top = spring+rise;
          const curve = arch(x,spring,r,rise);
          skin.holes.push(profile([[x-r,bottom],[x+r,bottom],...curve]));
          const border = arch(x,spring,r+.142,rise+.16);
          const inner = arch(x,spring,r-.025,rise-.025);
          relief(face,profile([...border,...inner.reverse()]),.115,.19,archBrick);
          const lit = ((i*7+floor*11+(main ? 2 : 6))%13)<5;
          const sash = gate ? iron : main && !floor && (i===2 || i===3) ? stone : timber;
          // A room back inside each punched opening, then the glazing bars.
          const glass = new THREE.PlaneGeometry(2*r+.088,top-bottom+.095);
          onFace(g,face,glass.translate(x,(bottom+top)/2,.062),!gate && lit ? warm : shade);
          if (!gate && lit && i%3) {
            const blind = new THREE.PlaneGeometry(r+.032,spring-bottom+.03);
            onFace(g,face,blind.translate(x+(i%2 ? 1 : -1)*r/2,(bottom+spring)/2,.074),shade);
          }
          box(sash, x,spring-.043,.105,2*r+.052,.092,.114);
          box(sash, x,(bottom+spring)/2,.111,.059,spring-bottom+.026,.132);
          if (gate) {
            // Paired metal leaves, lower kick plates and a radial fanlight.
            const fan = new THREE.PlaneGeometry(2*r+.02,rise+.064);
            onFace(g,face,fan.translate(x,spring+rise/2,.079),i%3 ? warm : shade);
            box(iron,x,.56,.109,2*r+.046,.52,.118);
            box(stone,x,top+.083,.274,.152,.199,.099);
            for (const s of [-1,1]) {
              box(iron,x+s*.436,1.601,.141,.042,1.71,.079);
              box(stone,x+s*.114,1.269,.192,.032,.288,.074);
              for (const turn of [-1,1]) {
                const bar = (dx: number, h: number) => new THREE.Vector3(x+s*.436+turn*dx,h,.171+turn*.005);
                const scroll = new THREE.CubicBezierCurve3(
                  bar(0,.76), bar(1.168,1.34), bar(-1.168,2.01), bar(0,2.591));
                onFace(g,face,new THREE.TubeGeometry(scroll,8,.021,3),iron);
              }
            }
            for (let j=2; j<=6; j++) {
              const [u,v] = border[j];
              g.beam(face(x,spring-.016,.115),face(u,v,.115),.035,iron);
            }
            box(stone,x,.088,.412,2*r+.07,.18,.865);
            box(stone,x,.202,.275,2*r+.051,.134,.639);
          } else {
            box(stone,x,bottom-.046,.196,r*2+.29,.115,.305);
            box(sash,x,spring-.631,.094,r*2+.047,.045,.087);
            if (!floor) {
              for (const s of [-1,1]) box(sash,x+s*r*.54,(bottom+spring)/2,.093,.043,spring-bottom+.025,.101);
            } else if (main && (i===3 || i===12 || i===17)) {
              const shutter = new THREE.BoxGeometry(.57,1.797,.056).rotateY(-.46);
              onFace(g,face,shutter.translate(x+.556,5.586,.286),timber);
              for (let j=0; j<5; j++) {
                const slat = new THREE.BoxGeometry(.493,.048,.046).rotateY(-.46);
                onFace(g,face,slat.translate(x+.543,4.966+j*.314,.314),archBrick);
              }
            }
          }
        }
        if (i && (i%2 === 0 || entry)) {
          const u = x-pitch/2;
          box(brick,u,1.641,.232,.259,2.858,.205);
          box(stone,u,.32,.265,.335,.539,.252);
          box(stone,u,2.809,.25,.357,.151,.265);
        }
      }
      relief(face,skin,.249,-.018,brick);
      // Vary the returns by a few millimetres for the corner lap.
      const lap = main ? 0 : .005;
      box(stone,0,3.89,.161,span+.107,.211+lap,.378);
      box(archBrick,0,4.051,.185,span+.091,.125+lap,.302);
      box(stone,0,7.496,.169,span+.095,.156+lap,.411);
      if (!main) return;
      // Vertical rainwater leaders below the continuous iron eaves.
      for (const n of [2,8,14,18]) {
        const x=(n-count/2)*pitch-.208;
        g.beam(face(x,.21,.383),face(x,8.627,.383),.091,iron,.091,true);
        for (const y of [.633,3.477,6.389]) box(iron,x,y,.288,.123,.057,.249);
      }
      // Cloth shades project over selected window pairs, leaving the
      // wrought-iron entrances and the centre of the street clear.
      for (const i of [2, 10, 14]) {
        const x = (i+1-count/2)*pitch;
        const sheet = new THREE.BoxGeometry(2*pitch-.07,.068,.909).rotateX(.218);
        onFace(g,face,sheet.translate(x,3.59,.622),canvas);
        box(canvas,x,3.421,1.043,2*pitch-.082,.166,.048);
        for (const s of [-1,1]) {
          const u = x+s*(pitch-.196);
          g.beam(face(u,3.187,.19),face(u,3.478,1.049),.044,iron);
        }
      }
    }
    frontage(long,width,20,true);
    frontage(front(plan[7],plan[0]),length(plan[7],plan[0]),6,false);

    // Narrow service windows on the lane and the three returns of the
    // back court. Follow the survey rather than squaring off the notch.
    for (let j=1; j<=6; j++) {
      const a=plan[j], b=plan[j+1], face=front(a,b), span=length(a,b);
      const n = Math.max(1,Math.floor(span/3));
      panel(g,face,[span-.01,.126+.006*(j%2),.143],[0,3.904,.047],stone);
      if (j>1) panel(g,face,[span-.027,.29+.007*(j%2),.149],[0,7.842,-.094],brick);
      for (let i=0; i<n; i++) {
        const x=(i+.5-n/2)*span/n;
        for (const y of [1.982,5.657]) {
          panel(g,face,[1.356,1.85,.078],[x,y,.029],timber);
          panel(g,face,[1.218,1.71,.049],[x,y,.075],(j+i+Math.floor(y))%3 ? shade : warm);
          panel(g,face,[.048,1.761,.055],[x,y,.111],timber);
          panel(g,face,[1.5,.126,.239],[x,y-.927,.083],stone);
        }
      }
    }

    // The ridge runs along Zhoushan Road. A lower roof behind the ridge
    // leaves the two service terraces and recessed court open to the sky.
    const end = front(plan[7],plan[0]);
    const roof = profile([[-8.703,8.574],[-8.703,8.777],[-3.147,10.322],
      [2.53,7.884],[2.53,7.7],[-3.147,10.103]]);
    relief(end,roof,width+.198,-width-.095,tile);
    relief(end,profile([[-8.27,7.736],[-8.27,8.735],[-3.147,10.219],[2.383,7.736]]),width-.02,-width+.009,stone);
    panel(g,long,[width+.231,.169,.197],[0,10.289,-5.127],archBrick);
    panel(g,long,[width+.213,.161,.158],[0,8.622,.393],iron);
    for (const x of [-16.541,-9.456,9.456,16.541]) {
      // Narrow party walls with coping following both roof pitches.
      g.beam(long(x,8.797,.352),long(x,10.357,-5.116),.18,stone,.139);
      g.beam(long(x,10.356,-5.112),long(x,7.946,-10.728),.18,stone,.139);
      panel(g,long,[.168,.99,.204],[x,8.218,.014],brick);
    }
    // Compact paired attic lights in the centre of the low roof line.
    for (const x of [-1.168,1.168]) {
      relief(long,profile([[x-.984,8.659],[x+.984,8.659],[x+.984,9.452],[x,10.006],[x-.984,9.452]]),2.193,-2.335,stone);
      panel(g,long,[1.238,.789,.094],[x,9.024,-.121],timber);
      panel(g,long,[1.077,.658,.056],[x,9.022,-.054],shade);
      panel(g,long,[.054,.725,.055],[x,9.025,-.007],timber);
      for (const s of [-1,1]) {
        const cap = new THREE.BoxGeometry(1.243,.115,2.228+s*.011).rotateZ(-s*.512);
        onFace(g,long,cap.translate(x+s*.515,9.746,-1.183),tile);
      }
    }
    for (const x of [-19,-10,8,17]) {
      panel(g,long,[.79,1.231,.682],[x,8.31,-12.8],brick);
      panel(g,long,[.91,.149,.821],[x,8.931,-12.8],stone);
      panel(g,long,[.564,.045,.453],[x,9.013,-12.8],iron);
    }
    return group();
  },
};
