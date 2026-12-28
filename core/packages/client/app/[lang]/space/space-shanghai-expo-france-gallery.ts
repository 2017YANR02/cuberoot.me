import { localFace } from './space-shanghai-block';
import { courtyard, firstRamp, ground, lapRise, rampWidth, type France } from './space-shanghai-expo-france-kit';

// One continuous return through the exhibition, from the top landing
// beside the lifts to the low point at 2F. The public accounts describe
// the descent but do not give its pitch. Keep turns and stairs level.
export function galleries(k: France) {
  const { m, panel, box, plate, print } = k;
  const d = rampWidth;
  const corners = [
    [19.2,27.9,-23.1,-14.4], [19.2,27.9,18,26.7],
    [-24.9,-16.2,18,26.7], [-24.9,-16.2,-23.1,-14.4],
  ];
  for (let i=0; i<4; i++) {
    const { f,length }=courtyard[i];
    const l=-length/2, r=-l;
    const ceiling=i===3 ? 18.462 : 16.632;
    panel(m.plaster,f,0,(ceiling+4.494)/2,-d-.089,length-.001,ceiling-4.494,.218);
    for (let lap=0; lap<2; lap++) {
      const y=firstRamp+lap*lapRise+i*lapRise/4;
      const flat=(u:number)=>y+(u-l)*lapRise/(4*length);
      const p=(u:number,h:number,z:number)=>f(u,flat(u)+h,z);
      // Slab winding is significant to the pedestrian floor probe.
      m.deck.quad(p(l,0,-d),p(l,0,-.094),p(r,0,-.094),p(r,0,-d), l,-d,r,0);
      m.sheet.quad(p(l,-.281,-.094),p(l,-.281,-d),p(r,-.281,-d),p(r,-.281,-.094));
      m.plaster.quad(p(l,0,-.094),p(l,-.281,-.094),p(r,-.281,-.094),p(r,0,-.094));
      m.frame.strut(p(l,.094,-d+.021),p(r,.094,-d+.021),.046,4,.194);
      m.frame.strut(p(l,.958,-.393),p(r,.958,-.393),.046);
      for (let j=0; j<=9; j++) {
        const u=l+length*j/9;
        m.frame.strut(p(u,.006,-.393),p(u,.953,-.393),.043);
      }
      // Exposed white ducts, tracks and suspended luminaires. The upper
      // runs step down from the high north service strip to the lower roof.
      const trackY=(u:number)=>lap===0?flat(u)+4.014:ceiling-.778;
      const beam = (u: number,z:number,h=0) => f(u,trackY(u)+h,z);
      for (const z of [-1.824,-5.426]) {
        m.frame.strut(beam(l,z),beam(r,z),.076);
        m.milk.strut(beam(l,z,-.047),beam(r,z,-.047),.035);
      }
      m.sheet.strut(beam(l,-7.179,.286),beam(r,-7.179,.286),.427,4,.268);
      for (let j=0;j<7;j++) {
        const u=l+(j+.5)*length/7;
        m.sheet.strut(beam(u,-.187,.389),beam(u,-d,.389),.103,4,.24);
        for (const z of [-1.824,-5.426]) {
          m.frame.strut(beam(u,z,lap===0?.513:.781),beam(u,z,-.131),.029);
          if (i===3 && lap===1 && j===6 && z<-4) {
            // The angled end fitting shares its axis with the 4F light.
            m.dark.strut(beam(u,z,-.109),[16.452,17.417,-19.877],.122,6);
            m.lamp.strut([16.452,17.417,-19.877],[16.424,17.397,-19.884],.114,6);
            continue;
          }
          m.dark.strut(beam(u,z,-.109),beam(u,z-.143,-.319),.122,6);
          m.lamp.strut(beam(u,z-.142,-.318),beam(u,z-.167,-.348),.114,6);
        }
      }
      // Neutral exhibit wall. These panels and seats do not presume a
      // particular temporary loan or its date.
      const x=lap===1?7.62:-6.12, h=flat(x);
      if (lap===0 || i!==3) {
        panel(i%2 ? m.rose : m.sage,f,x,h+1.758,-8.622,3.057,2.512,.133);
        print(m.plaster,f,'0'+(8-(lap*4+i)),x,h+2.208,-8.543,1.18,.87);
        for (let j=0;j<3;j++) panel(m.plaster,f,x-.106*j,h+1.246-j*.126,-8.543,1.881-j*.212,.037,.026);
      }
      const u=-x, t=flat(u);
      panel(m.oak,f,u,t+.484,-5.792,3.487,.116,.707);
      for (const a of [-1.349,1.349]) {
        const rise=flat(u+a)-t;
        panel(m.dark,f,u+a,t+.208+rise/2,-5.792,.101,.445-rise,.573);
      }
    }
    const [x0,x1,z0,z1]=corners[i];
    for (let j=0;j<=(i===0?2:1);j++) {
      const h=firstRamp+lapRise*(j+i/4);
      plate(m.deck,x0,x1,z0,z1,h,.278);
      const ceiling=i===0 ? 18.447 : 16.616;
      const y=Math.min(h+4.392,ceiling-.031);
      for (const z of [z0+1.601,z1-1.599]) box(m.lamp,(x0+x1)/2,y,z,5.832,.056,.092);
    }
    if (i>0) {
      const x=i===1 ? x1 : x0, z=i===3 ? z0 : z1;
      box(m.plaster,x,10.584,(z0+z1)/2,.152,12.217,d-.002);
      box(m.plaster,(x0+x1)/2,10.584,z,d-.002,12.217,.148);
      for (const side of [-1,1]) {
        m.sheet.strut([x0+4.35,4.543,z],[x0+4.35+side*3.563,8.549,z-(i===3?-.212:.212)],.196);
      }
    }
  }
  // Terminal walls close the void under the last descent and the drop
  // beyond its upper start. The second landing directly joins both runs.
  box(m.plaster,19.214,6.95,-18.75,.177,5.136,8.692);
  box(m.plaster,23.55,16.541,-14.386,8.699,4.237,.17);
  stairs(k);
}

function stairs(k: France) {
  const { m, box, plate, panel, print }=k;
  box(m.sheet,19.117,9.292,-25.651,.132,18.226,5.182);
  box(m.plaster,23.592,9.293,-27.488,8.752,18.231,.138);
  box(m.sheet,27.983,9.289,-25.389,.152,18.228,4.601);
  const lifts = localFace(27.936,-18.778,Math.PI/2);
  panel(m.plaster,lifts,0,9.307,0,8.737,18.167,.151);
  const levels = [ground,firstRamp,firstRamp+lapRise,firstRamp+lapRise*2];
  for (let floor=0;floor<4;floor++) {
    const low=levels[floor];
    for (const u of [-1.556,1.556]) {
      panel(m.dark,lifts,u,low+1.465,.106,2.299,2.936,.091);
      for (const side of [-1,1]) panel(m.frame,lifts,u+side*.478,low+1.334,.174,.946,2.642,.065);
      panel(m.recess,lifts,u,low+2.801,.165,.692,.171,.041);
      panel(m.lamp,lifts,u,low+2.799,.205,.124,.08,.026);
    }
    panel(m.brass,lifts,0,low+1.314,.115,.24,.582,.054);
    panel(m.milk,lifts,0,low+1.374,.154,.1,.122,.03);
    print(m.dark,lifts,'0'+(floor+1),3.627,low+1.761,.091,.895,.892);
    if (floor>0) plate(m.deck,19.2,21,-27.42,-23.099,low,.266);
    if (floor===3) {
      box(m.plaster,24.446,16.428,-23.138,6.909,4.217,.103);
      continue;
    }
    const high=levels[floor+1],step=(high-low)/28,run=4.4/14;
    plate(m.deck,25.4,27.918,-27.421,-23.1,low+14*step,.29);
    for (const up of [true,false]) {
      const x=up?21:25.4, sign=up?1:-1, z=up?-24.194:-26.315, base=up?low:low+14*step;
      for (let j=0;j<14;j++) {
        const end=base+(j+1)*step;
        box(m.deck,x+sign*(j+.5)*run,end-.13,z,run+.003,.26,2.019);
        box(m.dark,x+sign*(j+.038)*run,end-.018,z,run*.063,.029,2.014);
      }
      for (const dz of [-.95,.95]) {
        m.frame.strut([x,base+.033,z+dz],[x+sign*4.4,base+14*step+.033,z+dz],.132,4,.312);
        m.dark.strut([x,base+1.123,z+dz],[x+sign*4.4,base+14*step+1.123,z+dz],.058);
        for (const j of [0,4,9,13]) {
          const a=x+sign*(j+.5)*run;
          m.frame.strut([a,base+(j+.216)*step,z+dz],[a,base+(j+.52)*step+1.117,z+dz],.049);
        }
      }
    }
    box(m.lamp,27.856,low+4.1,-25.271,.112,.08,2.915);
    box(m.plaster,26.689,low+1.017,-23.092,2.487,1.98,.126);
  }
}
