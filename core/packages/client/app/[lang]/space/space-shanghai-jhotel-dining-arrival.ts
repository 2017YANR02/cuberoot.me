import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Studio } from './space-bund-regent-interiors-kit';
import { bay, ceiling, downlight, net, panel, type Finish } from './space-shanghai-jhotel-dining-plan';

function inscription(k: Studio, font: Font, title: string, y: number, z: number, height: number, tracking: number) {
  const letters = [...title];
  for (const [i,c] of letters.entries()) {
    if (c===' ') continue;
    if (!font.data.glyphs[c]) throw new Error('Missing J Hotel sign letter ' + c);
    // Flatten ink contours before placement. The font has nearly straight
    // Beziers whose microscopic facets collapse at tower precision.
    const outlines = font.generateShapes(c,height).map(shape => {
      const simplify = (path: THREE.Path) => {
        const points = path.getPoints(3);
        if (points[0].equals(points[points.length-1])) points.pop();
        return points.filter((p,j) => {
          const a = points[(j+points.length-1)%points.length], b = points[(j+1)%points.length];
          return Math.abs((p.x-a.x)*(b.y-p.y) - (p.y-a.y)*(b.x-p.x)) > .000025*a.distanceTo(b);
        });
      };
      const contour = new THREE.Shape(simplify(shape));
      contour.holes = shape.holes.map(h => new THREE.Path(simplify(h)));
      return contour;
    });
    const face = new THREE.ShapeGeometry(outlines);
    face.center();
    k.add(k.m.washed,face,tracking*(i-(letters.length-1)/2),y,z);
  }
}

// A brass ribbon on a stone pedestal. Its form is an interpretation of
// the restaurant's silk theme, not a measured or attributed artwork.
function foldedSilk(k: Studio) {
  const {m}=k;
  k.disc(m.piano,0,.039,0,.535,.078,.432,1,24);
  k.disc(m.gold,0,.114,0,.438,.079,.359,1,20);
  k.disc(m.shale,0,.593,0,.432,.88,.356,.903,20);
  k.disc(m.gold,0,1.042,0,.429,.028,.349,1,20);
  for (let i=0; i<3; i++) {
    const angle=i*2*Math.PI/3;
    k.place(0,1.063,0,angle,()=>{
      net(k, i===1 ? m.silver : m.gold, 46, 6, (t,v)=>{
        const s=t*Math.PI*2, phi=v*Math.PI*2;
        const y=.753*(1-Math.cos(s)), a=s+.54;
        const r=.496*Math.sin(s) + .041*(i-1);
        const u=.124*Math.cos(phi)*Math.sin(a)+.022*Math.sin(phi)*Math.cos(a);
        const z=.124*Math.cos(phi)*Math.cos(a)-.022*Math.sin(phi)*Math.sin(a);
        return [r + u*Math.sin(s), y+.002*i - .068*Math.sin(2*s)-u*Math.cos(s), z+.163*Math.sin(s*2)];
      });
    });
  }
}

export function host(k: Studio, font: Font) {
  const {m}=k;
  // Closed lift at the start of the walk. The open corridor and reception
  // desk are both on this side of the core, with no inter-floor teleport.
  bay(k,28.48,19.677,()=>{
    panel(k,m.walnut,0,1.666,0,2.086,3.324,.242);
    for(const x of [-.371,.371]) {
      panel(k,m.bronze,x,1.142,-.13,.733,2.274,.062);
      panel(k,m.gold,x,1.143,-.164,.684,2.249,.015);
      panel(k,m.bronze,x,1.143,-.174,.661,2.217,.013);
    }
    for(const x of [-.794,.794]) panel(k,m.gold,x,1.177,-.173,.102,2.346,.189);
    panel(k,m.gold,0,2.403,-.165,1.695,.121,.197);
    panel(k,m.smoke,0,2.187,-.201,.513,.143,.025);
    k.place(0,0,0,Math.PI,()=>inscription(k,font,'120',2.188,.216,.125,.105));
    panel(k,m.gold,.935,1.16,-.129,.113,.378,.037);
    for (const y of [1.081,1.226]) {
      k.add(m.glow,new THREE.CircleGeometry(.023,10).rotateY(Math.PI),.934,y,-.153);
    }
  });
  bay(k,32.84,25.557,()=>{
    panel(k,m.shale,0,.541,0,2.342,1.061,.616);
    panel(k,m.glow,0,.157,.321,2.339,.03,.039);
    panel(k,m.gold,0,.986,.319,2.398,.051,.042);
    panel(k,m.shell,0,1.086,0,2.439,.09,.729);
    for (const x of [-1.127,1.127]) panel(k,m.smoke,x,.54,.305,.094,.821,.048);
    inscription(k,font,'HEAVENLY JIN',.621,.316,.149,.152);
    panel(k,m.piano,.491,1.184,-.058,.17,.123,.12);
    k.box(m.smoke,.491,1.355,-.046,.41,.276,.024,0,.163);
    for(const y of [1.154,1.179,1.205]) panel(k,m.walnut,-.219,y,.106,.251,.025,.297);
    k.disc(m.aqua,-.914,1.293,-.068,.096,.326,.096,.57,12);
    for(let i=0;i<6;i++){
      const a=i*2.399963;
      const x=-.914+.168*Math.cos(a), z=-.068+.169*Math.sin(a), y=1.593+.034*i;
      k.rod(m.leaf,[-.914,1.442,-.068],[x,y,z],.011,.011,false);
      k.ball(i%2 ? m.satin : m.cabernet,x,y,z,.058,.088,.049,6,.29*a,.22);
    }
  });
  bay(k,28.34,23.464,()=>foldedSilk(k));
  downlight(k,28.34,23.464);
  downlight(k,32.84,25.557);
  downlight(k,28.48,20.389);
}

function bottle(k: Studio, x: number, y: number, z: number, m: Finish, h: number) {
  k.turn(m, x,y,z, [[.041,0],[.04,h*.61],[.018,h*.79],[.018,h]],1,5);
  k.add(k.m.washed,new THREE.CylinderGeometry(.043,.043,h*.281,5,1,true),x,y+h*.343,z);
  k.disc(k.m.gold,x,y+h,z,.019,.03,.019,1,5);
}

export function bar(k: Studio) {
  const {m} = k;
  bay(k,126.38,19.825,()=>{
    panel(k,m.walnut,0,1.742,.067,3.361,3.48,.314);
    panel(k,m.aqua,0,1.871,-.101,3.208,2.116,.059);
    for(const x of [-1.5,-.506,.506,1.509]) panel(k,m.gold,x,1.911,-.237,.029,2.263,.209);
    for(let j=0;j<3;j++){
      const y=1.162+.547*j;
      panel(k,m.gold,0,y,-.284,3.141,.056,.334);
      panel(k,m.glow,0,y-.031,-.369,3.102,.032,.068);
      for(let i=0;i<12;i++)bottle(k, (i-5.5)*.248,y+.025,-.272,[m.ochre,m.aqua,m.walnut,m.leaf][(i+j)%4],.32+.063*Math.cos(i*8+j));
    }
    panel(k,m.bronze,0,.464,-.244,3.185,.918,.42);
    panel(k,m.shell,0,.954,-.287,3.245,.071,.563);
    panel(k,m.walnut,0,.528,-1.539,3.396,1.056,.631);
    panel(k,m.aqua,0,.586,-1.868,3.381,.913,.049);
    panel(k,m.glow,0,.161,-1.903,3.405,.03,.046);
    for (let i=-18;i<=18;i++) panel(k,m.bronze,.091*i,.616,-1.899,.027,.796,.023);
    panel(k,m.gold,0,1.054,-1.538,3.498,.052,.858);
    panel(k,m.shell,0,1.115,-1.538,3.532,.083,.91);
    for (const x of [-1.133,-.381,.381,1.133]) {
      k.disc(m.bronze,x,.036,-2.351,.223,.072,.223,.791,10);
      k.disc(m.gold,x,.403,-2.351,.039,.695,.039,1,6);
      k.ring(m.bronze,x,.313,-2.351,.171,.011,.171,false,10);
      panel(k,m.gold,x,.312,-2.351,.329,.022,.025);
      k.disc(m.walnut,x,.711,-2.351,.229,.076,.229,1,13);
      k.disc(m.cabernet,x,.786,-2.351,.234,.127,.234,.953,13);
      panel(k,m.silk,x,1.163,-1.736,.163,.012,.205);
      k.disc(m.silver,x-.184,1.166,-1.655,.054,.016,.054,1,8);
      k.disc(m.glass,x-.184,1.221,-1.655,.035,.108,.035,1.179,8);
      k.disc(m.gold,x,2.869,-1.579,.013,1.327,.013,1,6);
      k.disc(m.glow,x,2.107,-1.579,.118,.244,.118,.354,12);
    }
  });
  downlight(k,126.38,20.656,ceiling);
}
