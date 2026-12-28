import inscriptions from './space-shanghai-inscriptions.json';
import type { Face } from './space-shanghai-block';
import { windows } from './space-shanghai-bund-new-asia-facade';
import { bow, highRoof, lowRoof, nose, podium, signs, type NewAsia } from './space-shanghai-bund-new-asia-kit';

// The lower entrance, railings, hanging sign and upper lantern share one
// radial centre. The lettering faces the intersection rather than either
// street. Window heads and all shopfront frames remain on their own chords.
function curvedLift(k: NewAsia, y: number, h: number, inside: number, outside: number,
  mat: typeof k.m.cap, extent = 0) {
  const a=bow.from-extent, b=bow.to+extent;
  const points=[...bow.path(a,b,20,outside),...bow.path(b,a,20,inside)];
  k.g.extrude({points},y,h,mat);
}

function tracery(k: NewAsia, f: Face, width: number, y: number, out: number) {
  const {g,m,box}=k;
  const pitch=width/4;
  for (const dy of [-.412,.428]) box(f,[width,.036,.044],[0,y+dy,out],m.iron);
  for (let i=0;i<4;i++) {
    const x=width*((i+.5)/4-.5);
    box(f,[.036,.827,.036],[x-pitch/2,y,out],m.iron);
    for (const d of signs) {
      g.beam(f(x,y+.411,out),f(x+d*pitch*.443,y+.051,out),.023,m.iron);
      g.beam(f(x+d*pitch*.443,y+.051,out),f(x,y-.28,out),.024,m.iron);
    }
  }
}

function roundFront(k: NewAsia) {
  const {m,g,box,relief,sign,monogram}=k;
  const step=bow.to/4;
  for (let j=0;j<4;j++) {
    const f=bow.chord(j*step,(j+1)*step);
    const width=2*bow.radius*Math.sin(step/2);
    const w=j===0 || j===3 ? 1.375 : 1.49;
    windows(k,f,0,w,8,93+j,'bow');
    const pier=(width-w)/2;
    for (const d of signs) {
      const central = j===1 && d===1 || j===2 && d===-1;
      const x=d*(width-pier)/2;
      relief(f,pier+.026,highRoof-podium,[x,(podium+highRoof)/2,.008],.418,central?m.cap:m.brick);
      if (central) relief(f,.127,highRoof-podium-2.84,[x+d*.27,(podium+highRoof+2.84)/2,.076],.142,m.cap);
    }
    tracery(k,f,w,highRoof-1.187,-.148);
    // Sill lights under the steel window bars.
    box(f,[.66,.064,.097],[0,lowRoof+.648,.042],m.fascia);
    box(f,[.436,.095,.177],[0,podium+.075,.15],m.iron);
    box(f,[.392,.053,.139],[0,podium+.146,.15],m.neon);
  }
  curvedLift(k,podium+1.473,1.42,-.467,.058,m.base);
  curvedLift(k,podium+2.766,.12,.014,.123,m.cap);
  curvedLift(k,podium+2.52,.052,.042,.088,m.cap);
  for (const d of signs) {
    const f=bow.chord(bow.mid+(d-1)*.15375,bow.mid+(d+1)*.15375);
    relief(f,.123,1.143,[-d*1.463,podium+2.094,.182],.173,m.cap);
    g.beam(f(-d*1.445,podium+1.844,.19),f(-d*.888,podium+2.495,.176),.061,m.cap);
  }
  // The outer slab is a circular sector with a short straight return to
  // the narrower tower. The central volume continues down to the low roof.
  g.extrude({points:[...bow.arc(.046),bow.at(bow.mid,-9.61)]},highRoof-.143,.216,m.roof);
  box(nose,[7.72,3.304,6.019],[0,lowRoof+1.493,-5.619],m.base);
  curvedLift(k,highRoof-.726,1.838,-.308,.258,m.fascia,.022);
  curvedLift(k,highRoof-.771,.09,-.167,.317,m.iron,.026);
  curvedLift(k,highRoof+1.086,.096,-.17,.314,m.fascia,.026);
  sign(bow.point,'GOLDEN TULIP',[-.774,highRoof+.172,.298],10.32,.846);
  monogram(bow.point,5.206,highRoof+.172,.406,1.41);
}

function lantern(k: NewAsia) {
  const {m,g,box,pane,relief}=k;
  const h=highRoof;
  const f=nose;
  // Split stone fins flare at the parapet; the two shadowed lights are
  // recessed behind the grille on the original 1930s corner tower.
  box(f,[6.79,5.91,5.88],[0,h+2.866,-5.28],m.base);
  box(f,[5.976,5.608,2.58],[0,h+2.716,-2.77],m.cap);
  for (const d of signs) {
    const x=d*.834;
    box(f,[1.432,4.135,.312],[x,h+2.795,-1.347],m.iron);
    pane(f,1.259,3.966,[x,h+2.763,-1.181],m.night);
    box(f,[1.255,.124,.127],[x,h+3.088,-1.146],m.iron);
    tracery(k,(u,y,out)=>f(u+x,y,out),1.31,h+2.113,-1.086);
    for (const a of signs) {
      g.beam(f(x+a*.681,h+1.137,-1.068),f(x+a*.563,h+4.87,-1.068),.112,m.cap,.13);
    }
    box(f,[1.631,4.977,1.23],[d*2.334,h+2.333,-1.555],m.brick);
    box(f,[.413,3.579,.185],[d*2.334,h+2.446,-.896],m.cap);
    box(f,[.105,3.313,.086],[d*2.334,h+2.453,-.759],m.base);
    relief(f,.884,.165,[d*2.334,h+4.451,-.743],.247,m.cap);
    for (let i=0;i<3;i++) {
      const dx=d*(3.111+i*.23);
      box(f,[.281,4.395-i*.29,1.303],[dx,h+2.308-i*.145,-2.006-i*.329],m.brick);
    }
    // Lateral window pairs and parapet plaques on the lantern returns.
    for (const depth of [-4.14,-6.532]) {
      box(f,[.112,3.368,1.328],[d*3.377,h+2.64,depth],m.iron);
      box(f,[.087,3.152,1.148],[d*3.412,h+2.64,depth],m.night);
      box(f,[.117,.13,1.164],[d*3.445,h+3.601,depth],m.cap);
    }
  }
  box(f,[.301,5.557,.62],[0,h+3.204,-1.248],m.cap);
  box(f,[6.253,1.044,.541],[0,h+5.358,-1.365],m.cap);
  for (let i=-2;i<=2;i++) {
    relief(f,.074,1.312,[i*.281,h+5.417,-1.028],.091,m.base,'jamb');
  }
  box(f,[6.59,.156,7.433],[0,h+5.934,-4.742],m.cap);
}

function lattice(k: NewAsia) {
  const {m,g,box,sign}=k;
  const f=nose, base=highRoof+6.021;
  // Visible open-backed ironwork and a narrow lightning rod. Historic
  // metal letterforms are part of the building, independent of UI locale.
  for (const d of signs) {
    for (const z of [-2.044,-3.459]) {
      box(f,[.099,6.492,.098],[d*1.746,base+3.199,z],m.iron);
    }
    for (let i=0;i<4;i++) {
      const y=base+.225+i*1.501;
      g.beam(f(d*1.74,y,-3.459),f(d*1.74,y+1.502,-2.044),.061,m.iron);
      g.beam(f(d*1.74,y,-2.044),f(d*1.74,y+1.502,-3.459),.051,m.iron);
      box(f,[.067,.055,1.42],[d*1.74,y,-2.744],m.iron);
    }
    g.beam(f(d*1.736,base+3.178,-3.48),f(d*2.087,base,-6.621),.093,m.iron);
  }
  for (let i=0;i<=8;i++) {
    const y=base+.193+.757*i;
    box(f,[3.558,.065,.083],[0,y,-2.037],m.iron);
    box(f,[3.521,.051,.062],[0,y,-3.465],m.iron);
    if (i%2===0 && i<8) for (const d of signs) {
      g.beam(f(d*1.729,y,-3.446),f(0,y+1.512,-3.446),.047,m.iron);
    }
  }
  sign(f,'新',[0,base+4.947,-1.99],3.425,2.837,m.neon,.118);
  sign(f,inscriptions.bundNewAsia[1],[0,base+1.869,-1.99],3.399,2.593,m.neon,.118);
  box(f,[.042,2.861,.042],[0,base+6.66,-2.129],m.roof);
}

export function crown(k: NewAsia) {
  roundFront(k);
  lantern(k);
  lattice(k);
}
