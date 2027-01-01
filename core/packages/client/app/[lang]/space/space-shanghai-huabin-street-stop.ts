import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import type { Face } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import { box, pane } from './space-shanghai-huangpu-street-kit';
import { huabinBusStop as bus, huabinStreetLevel as level } from './space-shanghai-huabin-street-plan';
import type { Members } from './space-shanghai-tower-members';

type StopMaterials = Record<'iron'|'silver'|'roof'|'lamp'|'blue'|'white'|'green'|'sky', Members>;

// The road name is on two posts in the grass beyond the boarding area.
// The circular sign faces northbound traffic, at right angles to the name.
export function huabinStopFurniture(g: CityGeometry, font: Font, stop: Face, m: StopMaterials) {
  const { iron, silver, roof, lamp, blue, white, green, sky } = m;
  const { bin, nameplate } = bus;
  const { station:u, offset:d, span } = nameplate;
  for (const s of [-1,1]) {
    const p = u+s*span/2;
    silver.strut(stop(p,bus.turf,d),stop(p,2.952,d),.078,7);
    box(roof,stop,p,bus.turf+.04,d,.155,.08,.154);
  }
  box(silver,stop,u,2.76,d+.068,2.07,.682,.072);
  pane(blue,stop,u-1.011,u+1.011,2.547,3.076,d+.108);
  pane(white,stop,u-1.011,u+1.011,2.442,2.547,d+.108);
  printSign(g,stop,font,'龙吴路',[u,2.81,d+.12],.97,.312,white.material);
  for (const s of [-1,1])
    printSign(g,stop,font,s < 0 ? '北' : '南',[u+s*.808,2.8,d+.12],.151,.16,white.material);
  const round: Face = (x,y,v=0) => stop(bus.posts[1]+.103+v,y,bus.postEdge-x);
  box(roof,round,0,3.49,-.041,.19,.082,.072);
  const disc = (mat: Members, x: number, y: number, r: number, v: number, n = 18) => {
    const at = (i: number) => round(x+r*Math.cos(i*2*Math.PI/n),y+r*Math.sin(i*2*Math.PI/n),v);
    for (let i=0;i<n;i++) {
      if (v < 0) {
        mat.triangle(round(x,y,v),at(i+1),at(i));
        const front = (j: number) => round(x+r*Math.cos(j*2*Math.PI/n),y+r*Math.sin(j*2*Math.PI/n));
        mat.quad(at(i),at(i+1),front(i+1),front(i));
      } else mat.triangle(round(x,y,v),at(i),at(i+1));
    }
  };
  disc(silver,0,3.56,.361,-.012);
  disc(white,0,3.56,.361,0);
  disc(blue,0,3.56,.344,.008);
  pane(white,round,-.024,.024,3.548,3.735,.018);
  white.triangle(round(-.097,3.735,.018),round(.097,3.735,.018),round(0,3.828,.018));
  for (const x of [-.116,.116]) {
    disc(white,x,3.413,.081,.018,12);
    disc(blue,x,3.413,.056,.027,12);
  }
  const line = (a: number,b: number,c: number,h: number) => {
    const k = .012/Math.hypot(c-a,h-b), dx = k*(h-b), dy = k*(a-c);
    white.quad(round(a+dx,b+dy,.035),round(c+dx,h+dy,.035),round(c-dx,h-dy,.035),round(a-dx,b-dy,.035));
  };
  line(-.116,3.413,-.032,3.49);
  line(-.032,3.49,.009,3.414);
  line(.009,3.414,.085,3.488);
  line(.116,3.413,.071,3.534);
  line(-.032,3.49,.083,3.49);
  box(silver,round,0,3.088,-.013,.652,.182,.042);
  pane(white,round,-.312,.312,3.012,3.164,.016);

  // Twin metal bins immediately north of the shelters.
  box(iron,stop,bin.station,level+.467,bin.offset,.089,.934,bin.depth);
  box(roof,stop,bin.station,level+.039,bin.offset,.717,.078,.319);
  for (const s of [-1,1]) {
    const p = bin.station+s*.221;
    box(silver,stop,p,level+.428,bin.offset,.343,.684,.341);
    box(iron,stop,p,level+.823,bin.offset,.313,.105,.285);
    box(roof,stop,p,level+.899,bin.offset,.398,.052,bin.depth);
  }

  const reverse: Face = (x,y,v=0) => stop(-x,y,-v);
  for (const centre of bus.shelters) {
    box(iron,stop,centre,2.91,.46,5.82,.122,1.68);
    box(silver,stop,centre,2.996,.46,5.89,.055,1.72);
    box(lamp,stop,centre,2.828,1.033,4.97,.041,.062);
    for (const x of [-2.573,-.982,.982,2.573]) {
      box(iron,stop,centre+x,1.54,0,.116,2.703,.167);
      box(roof,stop,centre+x,level+.018,0,.182,.064,.257);
      iron.strut(stop(centre+x,2.637,.059),stop(centre+x,2.882,.815),.047);
    }
    for (const x of [-1.77,1.77]) {
      box(iron,stop,centre+x,1.459,0,1.567,2.223,.134);
      box(silver,stop,centre+x,1.451,0,1.424,2.083,.155);
    }
    box(iron,stop,centre,2.215,0,1.932,.805,.124);
    box(white,stop,centre,2.215,0,1.858,.735,.14);
    box(iron,stop,centre,.47,-.025,1.957,.071,.068);
    // Reproduce the green and white timetable divisions, omitting route
    // numbers, advertising copy and other indistinct small lettering.
    for (const s of [-1,1]) {
      const f = s > 0 ? stop : reverse;
      const a = s*(centre-1.77), b = s*(centre+1.77), c = s*centre;
      printSign(g,f,font,'龙吴路龙瑞路',[c,2.225,.091],1.45,.221,iron.material);
      pane(roof,f,c-.843,c+.843,1.926,1.948,.081);
      pane(sky,f,a-.688,a+.688,.434,2.469,.083);
      pane(blue,f,a-.688,a+.688,.434,.663,.093);
      pane(white,f,a-.64,a+.64,2.018,2.393,.093);
      printSign(g,f,font,'公交',[a,2.209,.107],.526,.212,blue.material);
      // The blue poster gets a neutral bus pictogram in place of an ad.
      pane(white,f,a-.334,a+.334,1.044,1.733,.097);
      white.quad(f(a+.334,1.733,.097),f(a+.242,1.791,.097),f(a-.242,1.791,.097),f(a-.334,1.733,.097));
      pane(blue,f,a-.274,a+.274,1.281,1.601,.108);
      pane(blue,f,a-.161,a+.161,1.667,1.709,.108);
      for (const side of [-1,1]) {
        const x = a+side*.238;
        pane(white,f,x-.066,x+.066,.938,1.044,.097);
        pane(blue,f,x-.052,x+.052,1.126,1.191,.108);
      }
      pane(roof,f,b-.688,b+.688,.434,2.469,.083);
      for (let i=0;i<3;i++) {
        const y = .457+i*.665;
        pane(white,f,b-.66,b+.66,y,y+.627,.093);
        pane(green,f,b-.66,b+.66,y+.432,y+.627,.102);
        pane(green,f,b-.66,b+.66,y,y+.04,.102);
        pane(roof,f,b-.591,b+.595,y+.278,y+.298,.102);
        for (let j=0;j<9;j++) {
          const x = b-.558+j*.139;
          pane(roof,f,x-.014,x+.014,y+.148,y+.278,.102);
        }
      }
    }
  }
}
