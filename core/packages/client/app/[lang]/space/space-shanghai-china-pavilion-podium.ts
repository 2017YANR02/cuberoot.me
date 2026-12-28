import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, panel, wordmark, type Face, type Plan } from './space-shanghai-block';
import { gardens, gardenLevel } from './space-shanghai-china-pavilion-garden';
import { glassRail } from './space-shanghai-china-pavilion-circulation';
import { rectangle, signs, south, west, type Pavilion } from './space-shanghai-china-pavilion-kit';

// The green shape on the city map (way/301866737) steps around the roof
// outline rather than the central court. Close the podium behind the four
// cores, inside the lines of Bocheng, Yuntai and Guozhan roads.
const gardenRoof: Plan = [
  [-44,-46],[-44,-96],[-35.9,-101.7],[21.1,-128.1],[84.1,-127.9],[101.3,-103],
  [101.2,-69.4],[129.4,-69.4],[142.2,-54.9],[141.9,-33.4],[162,-33.8],
  [198,6.8],[198,34.2],[94.7,95.7],[44,96],[44,-46],
];
const westBlock: Plan = [[-80,-83],[-44,-96],[-44,96],[-80,96]];
const verges: Plan = [[-90,-81],[-78,-87],[-44,-100],[22,-132],[85,-132],[202,4],
  [202,36],[99,97],[12,161],[-34,186],[-84,204],[-90,113]];

// Extruded silver blades rather than a flat metal sheet. The face is
// backed by a shadow gap, with the dark ground arcade set farther in.
function fins(k: Pavilion, face: Face, span: number, sill: number, pitch=.61) {
  const {g,m,plane,quad} = k;
  const a = span/2, n = Math.ceil(span/pitch), w = span/n, d = w*.215;
  plane(face,-a,a,sill,13.62,-.04,m.steel);
  plane(face,a,-a,sill,13.62,-.11,m.ribs);
  for (let i=0; i<n; i++) {
    const p = w*(i+.5)-a;
    plane(face,p-d,p+d,sill,13.62,.33,m.ribs);
    for (const s of signs) {
      const u = p+s*d, t = s>0 ? -.056 : .33, v = s>0 ? .33 : -.056;
      quad(m.silver,face(u,sill,t),face(u,13.62,t),face(u,13.62,v),face(u,sill,v));
    }
  }
  panel(g,face,[span,.15,.54],[0,13.677,.085],m.silver);
  panel(g,face,[span,.139,.61],[0,sill-.047,.083],m.ribs);
  if (sill<4) {
    plane(face,-a,a,0,sill,-.39,m.shade);
    plane(face,a,-a,0,sill,-.42,m.walls);
    quad(m.ribs,face(-a,sill,-.42),face(a,sill,-.42),face(a,sill,-.11),face(-a,sill,-.11));
    for (let u=-a+1.6; u<a; u+=4.46) plane(face,u-.062,u+.062,0,sill,-.366,m.silver);
  }
}

// Rectilinear raised folds in the silver screen echo the stacked seal
// script on the two terminal panels. The patterns are not transcriptions.
function relief({m,plane}: Pavilion, f: Face, centre: number, count: number) {
  for (let j=0; j<count; j++) {
    const x = centre+(j-(count-1)/2)*9.67;
    for (let r=0; r<9; r++) {
      const y = 3.46+r*1.06, cut = (r+3*j)%4;
      const a = x-4.2+(cut===1?1.03:0), b=x+4.2-(cut===3?1.03:0);
      plane(f,a,b,y-.17,y+.17,.395,m.steel);
      plane(f,a,b,y-.064,y+.144,.414,m.silver);
      const u = cut<2 ? a : b-.31;
      plane(f,u,u+.31,y+.17,y+.91,.395,m.steel);
      plane(f,u+.04,u+.245,y+.144,y+.903,.414,m.silver);
    }
  }
}

function envelope(k: Pavilion) {
  const {g,m,plane,box} = k;
  g.extrude({points:verges},-.41,.396,m.flags);
  // The southwest corner of the site is open to the old main staircase.
  g.extrude({points:gardenRoof},12.36,gardenLevel-12.36,m.flags);
  g.extrude({points:gardenRoof},-.155,.155,m.tile);
  g.extrude({points:westBlock},-.173,.173,m.tile);
  g.extrude({points:westBlock},8.243,.757,m.flags);
  g.extrude({points:rectangle(-44,44,-46,46),holes:[rectangle(-32,-24.7,-11,-7)]},8.28,.72,m.granite);
  box(-44,44,-.23,0,-46,46,m.tile);
  // North and east external perimeter. The west and south recesses face
  // the open court and are faced separately to retain the through doors.
  for (let i=1; i<gardenRoof.length-2; i++) {
    const a = gardenRoof[i], b = gardenRoof[i+1];
    const view = front(a,b), span=length(a,b);
    fins(k,view,span,2.69,i===13 ? .447 : .88);
    if (i===13) relief(k,view,2.75,2);
  }
  const [nw,ne,se,sw] = westBlock;
  fins(k,front(nw,ne),length(nw,ne),2.69);
  fins(k,front(se,sw),length(se,sw),2.69,.434);
  relief(k,front(se,sw),5.65,2);
  for (const [a,b] of [[-83,-22.5],[22.5,96]]) {
    const f = front([-80,b],[-80,a]);
    fins(k,f,b-a,2.69,.437);
    relief(k,f,-7.55,2);
  }
  fins(k,front([-80,22.5],[-80,-22.5]),45,9.55,.38);
  // Recessed low roofs of the west arm and its two square service rooms.
  for (const [a,b] of [[-81,-17],[-14,17],[20,54],[57,93]]) {
    if (a>=20) {
      box(-78,-46,8.997,12.707,a,b,m.ribs);
      // The western service roofs read as warm, almost flush panels
      // behind the tall screens in the above-street photograph.
      box(-77.87,-46.13,12.692,12.815,a+.12,b-.12,m.granite);
      for (let i=1;i<=4;i++) {
        const x=-78+6.399*i;
        k.floor(x-.038,x+.038,a+.12,b-.12,12.828,m.silver);
        k.floor(-77.81,-46.19,a+(b-a)*i/5-.04,a+(b-a)*i/5+.04,12.833,m.silver);
      }
      for (const x of [-72,-63.6,-55.2]) {
        const z=a+2.15;
        box(x-2.72,x+2.72,12.804,12.97,z-1.03,z+1.03,m.ribs);
        for (let j=-4;j<=4;j++) {
          k.floor(x-2.48,x+2.48,z+j*.196-.066,z+j*.196+.066,12.98,m.steel);
        }
      }
    }
    else {
      for (const u of [-77.8,-46.3]) box(u-.21,u+.21,8.986,13.01,a,b,m.ink);
      for (const u of [a,b]) box(-77.74,-46.21,8.996,13.013,u-.19,u+.19,m.ribs);
      for (let x=-76; x<-47; x+=1.66) box(x,x+.066,9.012,9.178,a,b,m.silver);
    }
  }
  box(-80,-79.46,9,13.63,-83,95.91,m.steel);
  box(-44.5,-44.04,9,13.62,-95.68,95.76,m.ribs);
  box(-79.85,-44.48,9,13.62,95.49,95.91,m.ribs);
  // Daylight at the sides of the +9 square. The gallery intersects this
  // open terrace at the mid-level landings of the exposed escalators.
  box(-44,44,0,gardenLevel,-46.23,-46.02,m.ribs);
  box(44,44.28,0,13.05,-46,-5.9,m.ribs);
  box(44,44.28,0,13.05,5.9,96,m.ribs);
  box(44,44.28,8,13.05,-5.9,5.9,m.ribs);
  box(43.997,44.46,13.05,gardenLevel-.01,-45.95,14.5,m.ribs);
  box(43.997,44.46,13.05,gardenLevel-.01,19.5,96,m.ribs);
  box(-44.32,-43.996,0,8.252,-95.83,-16.5,m.walls);
  box(-44.32,-43.996,0,8.252,16.5,96,m.walls);
  for (const s of signs) {
    const x=s*44;
    for (const z of [-12.55,12.55]) {
      g.box([.41,8.28,.58],[x,4.14,z],m.silver);
    }
  }
  plane(south,-44,44,0,8.28,45.93,m.steel);
  plane(south,44,-44,0,8.28,45.909,m.walls);
}

function westGate(k: Pavilion, font: Font) {
  const {m,g,box,plane} = k;
  // 153 Shangnan Road. The middle bay of the sliding doors stays clear.
  for (const s of signs) {
    const edge = s*22.48;
    box(-80,-67.02,0,9.568,edge-.185,edge+.185,m.ribs);
    g.box([.99,9.58,.93],[-79.53,4.79,s*11.73],m.ribs);
    for (const a of [0,1]) {
      const z = s*(a ? 17.15 : 7.35), width = a ? 10.43 : 8.68;
      plane(west,z-width/2,z+width/2,.063,8.27,67.13,m.glass);
    }
    for (let j=1;j<=8;j++) {
      g.box([.184,8.24,.104],[-67.19,4.12,s*j*2.8],m.steel);
    }
    g.box([.266,3.26,.135],[-67.44,1.63,s*2.81],m.silver);
    g.box([.087,1.238,.045],[-67.54,1.39,s*3.15],m.bronze);
    for (const z of [1.18,1.331]) plane(west,s<0?-22.4:3,s<0?-3:22.4,z,z+.042,67.209,m.paper);
    for (let i=0;i<8;i++) {
      const u = s*(6.42+2.09*i);
      g.box([.19,.949,.19],[-86.55,.475,u],m.silver);
      g.box([.197,.075,.197],[-86.55,.783,u],m.led);
    }
  }
  for (const h of [3.19,5.91,8.15]) box(-67.32,-66.99,h,h+.13,-22.6,22.6,m.steel);
  plane(west,-2.8,2.8,3.29,8.17,67.13,m.glass);
  box(-76.92,-67.18,3.25,3.59,-7.3,7.3,m.steel);
  box(-77.02,-76.84,3.32,3.54,-7.33,7.33,m.reds[1]);
  for (const z of [-6.95,-3.57,0,3.57,6.95]) g.box([9.15,.049,.088],[-72.05,3.236,z],m.lamp);
  box(-87.36,-86.21,0,1.98,-21.5,-11.6,m.granite);
  box(-87.49,-86.14,0,.31,-21.61,-11.49,m.steel);
  wordmark(g,west,font,'上海美术馆',[-16.55,1.373,87.375],6.9,.816,m.reds[2],{depth:.056,weight:0,curveSegments:2});
  wordmark(g,west,font,'SHANGHAI ART MUSEUM',[-16.55,.639,87.373],6.34,.265,m.steel,{depth:.038,weight:0,curveSegments:2});
  // Raised guard lodge and the open telescoping fence to either side.
  box(-86.59,-82.81,0,.204,11.9,17.2,m.granite);
  box(-86.43,-83.09,.201,1.22,12.22,16.98,m.steel);
  box(-86.37,-83.16,1.21,2.69,12.27,16.93,m.glass);
  box(-86.89,-82.52,2.67,2.94,11.8,17.42,m.ink);
  for (const x of [-86.36,-83.18]) for (const z of [12.31,14.68,16.93]) {
    g.box([.092,1.55,.092],[x,1.97,z],m.silver);
  }
  for (const s of signs) {
    for (const h of [.24,1.15]) g.box([.128,.085,10],[-88.3,h,s*10.5],m.silver);
    for (let j=0;j<=16;j++) g.box([.052,1.18,.052],[-88.3,.59,s*(5.5+.625*j)],m.steel);
  }
}

function greatStair(k: Pavilion) {
  const {g,m,box,plane,floor} = k;
  // Completion report: 72 m wide, 76 granite treads. Four intermediate
  // pauses spread the flight between the square and +9 platform.
  const breaks = [15,30,46,61], start = 96, tread = (start-46-4*1.97)/76;
  let z = start;
  for (let j=0; j<76; j++) {
    const y = 9*(j+1)/76;
    const run = tread + (breaks.includes(j+1)?1.97:0);
    floor(-36,36,z-run,z,y,m.granite);
    plane(south,-36,36,y-9/76,y,z,m.flags);
    floor(-35.96,35.96,z-.055,z-.006,y+.003,m.silver);
    z-=run;
  }
  for (const s of signs) {
    const inner = s<0?front([-43.84,46],[-43.84,96]):front([43.84,96],[43.84,46]);
    const cap = s<0?13.62:13.92;
    plane(inner,-25,25,0,cap,.052,m.steel);
    for (let j=0;j<112;j++) {
      const u=-25+50*(j+.5)/112;
      plane(inner,u-.17,u+.17,0,cap,.134,m.ribs);
    }
    panel(g,inner,[50,.121,.245],[0,cap,.077],m.silver);
    panel(g,inner,[50,.061,.13],[0,cap-.134,.123],m.led);
    const x = 36.29*s;
    const startFoot = [x,.252,start], top = [x,9.252,46];

    const min = Math.min(x,s*44), max = Math.max(x,s*44);
    box(min,max,0,8.94,46.04,46.35,m.flags);
    for (const side of signs) {
      const u = x+side*.278;
      const p = side<0 ? startFoot : top, q=side<0 ? top : startFoot;
      k.quad(m.flags,[u,0,p[2]],[u,p[1],p[2]],[u,q[1],q[2]],[u,0,q[2]]);
    }
    g.beam([x,.251,start],[x,9.251,46],.575,m.granite,.155);
    g.beam([x,.962,start],[x,9.962,46],.092,m.ruby);
    for (let j=0; j<=20; j++) {
      g.box([.075,.748,.076],[x,.625+9*j/20,96-50*j/20],m.steel);
    }
    for (const dx of [37.3,42.7]) g.beam([s*dx,.074,95.9],[s*dx,9.075,46],.083,m.led);
    // Sloped shallow water flanking the steps, between stone gutter walls.
    k.quad(m.pool,[min,9,46],[min,.039,96],[max,.039,96],[max,9,46]);
    g.box([.3,.22,7.53],[s*40.1,.118,99.88],m.granite);
  }
  // Garden access, with a gap in the parapet at the upper landing.
  const run=8.88/28;
  for (let i=0;i<28;i++) {
    const x=35.12+run*i, high=(i+1)*(gardenLevel-9)/28;
    box(x,x+run,8.993,9+high,14.55,19.45,m.granite);
  }
  for (const z of [14.52,19.48]) glassRail(k,[35.12,9,z],[44,gardenLevel,z]);
}

export function podium(k: Pavilion, font: Font) {
  envelope(k);
  westGate(k,font);
  greatStair(k);
  gardens(k,gardenRoof);
}
