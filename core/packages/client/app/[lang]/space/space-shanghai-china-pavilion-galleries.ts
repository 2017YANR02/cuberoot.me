import type { Font } from 'three/addons/loaders/FontLoader.js';
import { localFace, panel, wordmark, type Plan } from './space-shanghai-block';
import { gallerySeat, hanging, sculpture, scroll } from './space-shanghai-china-pavilion-art';
import { glassRail, serviceStair, serviceCore, serviceCut } from './space-shanghai-china-pavilion-circulation';
import { levels, piers, rectangle, signs, south, wellCut, west, type Pavilion } from './space-shanghai-china-pavilion-kit';

function room(k: Pavilion, x: number, z: number, angle: number, y: number, w: number, d: number,
  h: number, index: number, pictures = 5) {
  const {m,g,plane,quad} = k, f=localFace(x,z,angle);
  const door=Math.min(2.51,w*.171), jamb=w/2-door, height=Math.min(3.71,h*.86);
  panel(g,f,[w+.265,h,.24],[0,y+h/2,-d/2],m.walls);
  for (const s of signs) {
    panel(g,f,[.212,h,d-.17],[s*w/2,y+h/2,0],m.walls);
    panel(g,f,[jamb,h,.25],[s*(door+jamb/2),y+h/2,d/2],m.walls);
    panel(g,f,[.081,height,.375],[s*door,y+height/2,d/2],m.bronze);
    panel(g,f,[.33,.187,d-1.23],[s*(w/2-1.53),y+h-.202,0],m.steel);
    panel(g,f,[.211,.042,d-1.45],[s*(w/2-1.53),y+h-.307,0],m.lamp);
    const [px,,pz]=f(s*w/2,0,0);
    const side=localFace(px,pz,angle+s*Math.PI/2);
    hanging(k,side,0,y,.114,3,d/3.51,Math.min(2.08,d*.177),index+2+s);
  }
  panel(g,f,[door*2,h-height,.25],[0,y+(h+height)/2,d/2],m.walls);
  panel(g,f,[door*2,.076,.39],[0,y+height,d/2],m.led);
  panel(g,f,[w-.12,.136,d-.25],[0,y+h-.055,0],m.walls);
  // Luminous membrane on a narrow frame below the acoustic ceiling.
  const underside=y+h-.159, across=w*.617, along=d*.562;
  const sheet=(a:number,b:number,v:number,t:number,offset:number,light:boolean) => {
    const z=underside+offset;
    quad(light?m.lamp:m.silver,f(a,z,v),f(b,z,v),f(b,z,t),f(a,z,t));
  };
  sheet(-across/2-.125,across/2+.125,-along/2-.125,along/2+.125,.013,false);
  for (let j=0;j<4;j++) for (let i=0;i<2;i++) {
    const u=(j-2)*across/4,v=(i-1)*along/2;
    sheet(u+.05,u+across/4-.05,v+.05,v+along/2-.05,0,true);
  }
  plane(f,-w/2,w/2,y+.01,y+.143,-d/2+.139,m.silver);
  for (const s of signs) {
    const u=s*(w/2-.124),a=-s*(d/2-.14);
    quad(m.silver,f(u,y+.01,a),f(u,y+.01,-a),f(u,y+.143,-a),f(u,y+.143,a));
  }
  panel(g,f,[w-4.12,.186,.49],[0,y+h-.191,-d/2+1.5],m.steel);
  panel(g,f,[w-4.52,.075,.388],[0,y+h-.301,-d/2+1.5],m.lamp);
  for (let i=0;i<pictures;i++) {
    const u=(i-(pictures-1)/2)*w/(pictures+.53);
    panel(g,f,[.258,.31,.299],[u,y+h-.472,-d/2+1.419],m.steel);
    plane(f,u+.104,u-.104,y+h-.595,y+h-.426,-d/2+1.26,m.lamp);
  }
  hanging(k,f,0,y,-d/2+.127,pictures,w/(pictures+.53),Math.min(2.43,w/(pictures+1)*.606),index);
  gallerySeat(k,f,0,y,-.74);
}

function lifts(k: Pavilion, y: number, ceiling: number) {
  const {m,box,g} = k;
  for (const x of piers) for (const z of piers) {
    if (x<0 && z<0 && y>=49.5) serviceCore(k,y,ceiling);
    else box(x-9.27,x+9.27,y-.017,ceiling+.014,z-9.27,z+9.27,m.walls);
    const f=localFace(x,z,z<0?0:Math.PI);
    for (const u of [-5.7,0,5.7]) {
      panel(g,f,[2.78,3.06,.088],[u,y+1.53,9.293],m.ink);
      for (const s of signs) panel(g,f,[1.12,2.657,.079],[u+s*.576,y+1.329,9.337],m.silver);
      panel(g,f,[.776,.092,.081],[u,y+2.823,9.337],m.led);
      panel(g,f,[.174,.456,.103],[u+1.627,y+1.16,9.338],m.steel);
    }
    panel(g,f,[18.46,.105,1.16],[0,y+3.41,9.752],m.ribs);
    panel(g,f,[16.74,.055,.324],[0,y+3.349,10.033],m.lamp);
  }
}

// The map labels gallery levels as 33, 41 and 49 m. Their section uses
// the 8.1 m structural increment. Preserve each actual stair opening.
function upperFloors(k:Pavilion, font:Font) {
  const {g,m,box}=k;
  const cuts:Plan[]=[wellCut,rectangle(1.55,9.45,-35.7,-32.5),
    rectangle(-9.45,-1.55,-39.5,-36.3),rectangle(-15.77,15.77,-15.77,15.77)];
  const storeys=[...levels,60.3];
  for (let j=0;j<4;j++) {
    const y=storeys[j],r=y+(j===3?1.93:2.7);
    const ceiling=j===3?67.03:storeys[j+1]-.77;
    const holes = j===3 ? [cuts[j],serviceCut] : [cuts[j]];
    g.extrude({points:rectangle(-r,r,-r,r),holes},y-.77,.77,j===3?m.granite:m.tile);
    lifts(k,y,ceiling);
    for (const s of signs) {
      // Linear luminous membranes flank the main paths. Keep the central
      // escalator and skylight clear all the way to the next floor.
      const x=j===3?16.87:s<0?14.85:14.93;
      const span=j===3?88:2*r-6;
      g.box([.91,.096,span],[s*x,ceiling-.042,0],m.lamp);
      for (const edge of signs) g.box([.073,.248,span],[s*x+.501*edge,ceiling-.118,0],m.silver);
    }
    if (j===3) continue;
    for (const s of signs) room(k,s*25.81,0,s*Math.PI/2,y,28.9,17.14,5.55,7*j+s,6);
    room(k,0,25.74,Math.PI,y,24.5,16.33,5.36,13+j,5);
    if (j===0) room(k,0,-23.65,0,y,24.47,13.6,5.41,9,5);
    // Floor numbers beside the lift bank in the northwest core.
    const f=localFace(-25.8,-25.8,-Math.PI/2);
    wordmark(g,f,font,String(Math.floor(y)),[-4.61,y+2.35,9.28],3.3,2.05,m.ink,{weight:0,curveSegments:2,depth:.047});
  }

  serviceStair(k);

  // Gallery 7 and the inner room of Gallery 7 on the middle floor.
  room(k,0,-11.16,Math.PI/2,41.4,16.8,23.63,5.372,19);
  room(k,0,6.06,-Math.PI/2,41.4,13.14,23.62,5.36,26);
  for (const s of signs) {
    gallerySeat(k,south,s*12.8,41.4,38.23);
    gallerySeat(k,west,s*11.8,41.4,39.11);
    gallerySeat(k,south,s*15.7,49.5,-43.23);
  }
  // The old cinema was opened up as a sunlit sculpture gallery in 2012.
  // A deep, ribbed well borrows light from the lantern in the roof.
  for (const s of signs) {
    box(15.76*s-.096,15.76*s+.096,59.3,59.58,-15.77,15.77,m.led);
    box(-15.66,15.66,59.302,59.57,15.76*s-.096,15.76*s+.096,m.led);
    for (let j=-8;j<=8;j++) {
      const t=j*1.73;
      box(t-.082,t+.082,59.45,69.08,s*15.707-.098,s*15.707+.098,m.ribs);
      box(s*15.707-.098,s*15.707+.098,59.45,69.08,t-.082,t+.082,m.ribs);
    }
    for (const x of [-10.67,10.67]) {
      gallerySeat(k,south,x,49.5,9.4*s,4.79);
      box(x-.074,x+.074,50.05,59.44,s*12.81-.054,s*12.81+.054,m.silver);
      box(x-.79,x+.79,49.5,50.08,s*12.81-.64,s*12.81+.64,m.walls);
      box(x-.21,x+.21,53.317,53.655,s*12.81-.21,s*12.81+.21,m.lamp);
    }
  }
  sculpture(k,.75,49.5,-.36,2.19);
  for (const s of signs) {
    sculpture(k,-8.37,49.5,s*5.48,.791,s<0?1:2);
    sculpture(k,8.38,49.5,s*5.39,.853,s<0?3:4);
  }
  scroll(k);

  // Observation and reception ring on the 60 m deck.
  for (const s of signs) {
    for (const z of piers) {
      const wall=localFace(s*35.07,z,-s*Math.PI/2);
      hanging(k,wall,0,60.3,.015,3,4.56,2.77,z>0?5:2);
    }
    for (const p of [-28,-11,11,28]) {
      g.box([3.11,.105,1.29],[s*41.09,61.068,p],m.wood);
      g.box([1.11,.768,.772],[s*41.09,60.674,p],m.steel);
      g.box([.924,.018,1.303],[s*41.09,61.126,p],m.underside);
      for (const t of signs) {
        gallerySeat(k,south,s*41.09,60.3,p+t*1.3,2.496);
        g.box([.046,4.273,.046],[s*41.09+t*.94,64.938,p],m.bronze);
        g.box([.489,.021,.356],[s*41.09+t*.925,61.129,p],m.paper);
      }
      g.box([2.64,.183,.298],[s*41.09,62.716,p],m.bronze);
      g.box([2.471,.076,.218],[s*41.09,62.604,p],m.lamp);
    }
  }
}

function checkIn(k: Pavilion, font: Font) {
  const {g,m,box} = k;
  // The gate centreline remains clear from Shangnan Road through to the
  // main 0 m corridor. A separate bank turns to the +9 escalator.
  for (const s of signs) {
    for (const z of [1.74,4.29,6.84]) {
      g.box([1.984,.923,.36],[-60.52,.462,s*z],m.silver);
      g.box([1.881,.082,.379],[-60.52,.951,s*z],m.ink);
      g.box([.34,.027,.243],[-61.11,1.006,s*z],m.led);
    }
    const z=s*16.32;
    box(-67.02,-35.04,0,8.295,z-.112,z+.112,m.walls);
    for (const u of [-62.2,-54.3,-46.4,-38.5]) {
      g.box([.62,8.317,.62],[u,4.13,z*.966],m.silver);
    }
  }
  for (let j=0;j<9;j++) {
    const x=-64.5+j*5.4;
    const spans=x>-32.5 && x< -24.2 ? [[-15.77,-11.04],[-6.96,15.77]] : [[-15.77,15.77]];
    for (const [a,b] of spans) {
      box(x-.408,x+.408,8.162,8.274,a,b,m.silver);
      box(x-.316,x+.316,8.104,8.179,a+.12,b-.12,m.lamp);
    }
  }
  // Information counter with a lowered end, terminals and a wall display.
  box(-48.78,-47.64,.004,.978,5.99,13.94,m.chinaBlue);
  box(-48.93,-47.47,.956,1.073,5.91,14.04,m.granite);
  box(-48.86,-47.63,0,.768,4.52,6,m.walls);
  box(-48.959,-48.777,.121,.179,6,13.94,m.led);
  for (const z of [7,9.9,12.8]) {
    g.box([.157,.33,.15],[-48.11,1.216,z],m.steel);
    g.box([.12,.516,.754],[-48.087,1.504,z],m.ink);
    g.box([.022,.451,.69],[-48.151,1.504,z],m.chinaBlue);
  }
  box(-45.53,-45.21,0,5.18,5.88,14.28,m.steel);
  box(-45.58,-45.511,1.88,4.89,6.113,14.043,m.paper);
  // Floor keys and simplified gallery plans above the reception desk.
  for (const [u,value] of ['0','33','41','49'].entries()) {
    const z=7.174+1.917*u;
    const ink=u%2===0?m.reds[1]:m.chinaBlue;
    g.box([.028,.637,1.648],[-45.593,4.238,z],ink);
    wordmark(g,west,font,value,[z,4.24,45.612],u===0?.291:.586,.421,m.lamp,{weight:0,curveSegments:2,depth:.021});
    k.plane(west,z-.819,z+.819,2.13,3.699,45.609,m.granite);
    const dot=(x:number,t:number,w:number,h:number,active=false) => {
      const centre=z+x;
      k.plane(west,centre-w/2,centre+w/2,t-h/2,t+h/2,active?45.646:45.629,active?ink:m.steel);
    };
    for (const s of signs) {
      for (const v of signs) dot(s*.449,2.91+v*.429,.272,.261);
      dot(s*.477,2.91,.24,.392,u===1);
    }
    dot(0,3.38,.396,.198,u===0);
    dot(0,2.44,.512,.192,u===3);
    if (u===2) {
      dot(0,2.782,.439,.182,true);
      dot(0,3.044,.439,.176,true);
    } else dot(0,2.905,.429,.399,true);
  }
  wordmark(g,west,font,'INFO',[9.965,.585,48.792],1.471,.369,m.paper,{weight:0,curveSegments:2,depth:.039});
  sculpture(k,-31.82,0,6.644,1.35,3);
  for (const x of [-31.6,-17.64,17.64,31.6]) gallerySeat(k,south,x,0,11.631);
}

function regionalHalls(k:Pavilion) {
  const {g,m,box}=k;
  // The east wing has a transverse hall and a long north-south spine.
  // Gallery 20 has a mezzanine, reached from the open end of its stair.
  for (const s of signs) {
    const x=s<0?49.7:54.55;
    box(x-.62,x+.62,12.174,12.388,-81,81,m.lamp);
    for (const z of [-76,-52,-28,-12,12,28,52,76]) {
      g.box([.79,12.379,.79],[x,6.179,z],m.ribs);
      g.box([.984,.281,.984],[x,.141,z],m.steel);
    }
  }
  room(k,76.75,-26.46,0,0,37.79,37.03,7.9,7,8);
  room(k,115.58,-23.16,0,0,36.74,30.6,7.88,21,8);
  room(k,19.7,-73.8,-Math.PI/2,0,50.54,49.22,7.6,38,11);
  room(k,74.85,-71.27,Math.PI/2,0,45.61,35.03,7.61,22,9);
  room(k,118.1,27.6,Math.PI,0,30.69,38.1,7.46,25,7);
  room(k,158.7,23.8,Math.PI/2,0,31.43,48.11,7.51,24,8);
  room(k,71.71,64.74,Math.PI/2,0,43.58,28.12,7.62,29,8);
  // Split floor of the gallery of artists. The opening starts well down
  // the flight to preserve headroom on the way up as well as down.
  const cuts=rectangle(64,71,16,19.4);
  g.extrude({points:rectangle(58,99,10,39),holes:[cuts]},4.52,.48,m.tile);
  for (const z of [12.3,36.7]) for (let i=0;i<4;i++) {
    g.box([.55,4.57,.55],[60.23+12.1*i,2.269,z],m.walls);
  }
  for (let j=0;j<30;j++) {
    const x=59.6+j*.38;
    box(x,x+.38,0,(j+1)/6,16.21,19.19,m.granite);
  }
  for (const z of [16,19.4]) glassRail(k,[59.6,0,z],[71,5,z]);
  glassRail(k,[64,5,16],[64,5,19.4]);
  glassRail(k,[58,5,10],[99,5,10]);
  glassRail(k,[58,5,39],[99,5,39]);
  glassRail(k,[58,5,10],[58,5,39]);
  glassRail(k,[99,5,10],[99,5,39]);
  for (const y of [0,5]) {
    room(k,85.9,24.54,Math.PI/2,y,23.88,20.38,3.83,23+y,6);
    sculpture(k,65.824,y,29.24,.876,y===0?2:4);
  }
  for (const z of [-30.6,30.6]) gallerySeat(k,west,z,0,-52,3.96);
  for (let j=0;j<6;j++) {
    g.box([16.2,.15,.51],[51+18*j,12.301,0],m.lamp);
    for (const s of signs) g.box([1.13,12.366,1.13],[55+18*j,6.175,s*6.85],m.walls);
  }
  sculpture(k,137,0,.57,1.78,1);
  // Reserve the rear parts of the podium for non-public spaces.
  box(-6.63,44,0,12.36,-101.62,-101.28,m.walls);
  box(-43.98,-6.52,0,12.334,-46.55,-46.27,m.walls);
  box(-6.67,-6.39,0,12.284,-101.35,-46.21,m.walls);
}

export function galleries(k:Pavilion,font:Font) {
  checkIn(k,font);
  lifts(k,0,8.28);
  regionalHalls(k);
  upperFloors(k,font);
}
