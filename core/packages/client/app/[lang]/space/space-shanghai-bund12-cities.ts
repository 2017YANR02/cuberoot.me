import type { Point } from './space-shanghai-block';
import { inlay, type Inlay } from './space-shanghai-bund12-inlay';
import { oct, series, sides, type Kit } from './space-shanghai-bund12-kit';

// Order seen looking up from the lobby. London faces the Bund entrance.
// This follows the octagon sequence in Built Heritage, 2022,
// doi:10.1186/s43238-022-00067-9. Motifs are hand-drawn simplifications.
const names=['HONG KONG','SHANGHAI','TOKYO','NEW YORK','LONDON','PARIS','CALCUTTA','BANGKOK'];

function city(k:Kit,p:Inlay,i:number) {
  const {m}=k,{rect,stroke,fill,spot}=p;
  rect(m.aqua,1,-252,10,504,221);
  rect(m.blue,2,-252,10,504,89);
  fill(m.cream,3,[-252,186],[-212,183],[-191,198],[-157,194],[-142,181],[-68,175],[-83,166],[-184,173],[-252,169]);
  fill(m.cream,3,[58,191],[119,187],[149,196],[169,189],[180,195],[217,185],[252,187],[252,177],[122,173]);
  for(let j=0;j<8;j++) {
    const y=24+9*j;
    for(const s of sides) {
      rect(j%2?m.cream:m.aqua,3,s*139-56+(j%3)*8,y,34+13*(j%5),1.9);
      rect(m.ochre,3,s*182+(j%3)*5,y+3.4,28,1.1);
    }
  }
  const house=(x:number,w:number,h:number,body=m.ochre,roof=m.red,n=5) => {
    rect(body,4,x,101,w,h);
    fill(roof,5,[x-4,101+h],[x+6,112+h],[x+w-6,112+h],[x+w+4,101+h]);
    for (let j=0;j<n;j++) rect(m.ink,6,x+(j+.22)*w/n,106,w*.45/n,h*.66);
    rect(m.cream,6,x-2,98,w+4,4);
  };
  const tower=(x:number,h:number,w:number,spire=true) => {
    const t=101+h;
    rect(m.cream,5,x-w/2,101,w,h);
    for(const sign of sides)rect(m.ochre,6,x+sign*w*.35-1,103,2,h);
    rect(m.ink,6,x-w*.17,107,w*.34,h*.62);
    rect(m.red,6,x-w*.59,t-3,w*1.18,4);
    if(spire)fill(m.ink,7,[x-w*.48,t+1],[x,t+27],[x+w*.48,t+1]);
    else rect(m.cream,7,x-w*.44,t+1,w*.88,6);
  };
  const cupola=(x:number,y:number,r:number) => {
    spot(m.ink,5,x,y,r,r*.94,18);
    rect(m.cream,6,x-r-1,y-r,r*2+2,r+2);
    stroke(m.ochre,7,2,[x,y+1],[x+r*.14,y+r*.53],[x,y+r*.93]);
    rect(m.ink,7,x-2,y+r*.85,4,9);
    rect(m.cream,6,x-r-5,y-6,2*r+10,7);
  };
  const ship=(x:number,y:number,s:number) => {
    const v=(u:number,h:number):Point=>[x+u*s,y+h*s];
    fill(m.ink,8,v(-36,6),v(32,6),v(18,-3),v(-26,-3));
    stroke(m.ochre,9,1.6,v(0,3),v(0,46));
    fill(m.cream,9,v(-23,11),v(-3,42),v(-1,12));
    fill(m.red,9,v(2,44),v(22,19),v(27,10),v(2,14));
  };
  switch(i) {
    case 0: // Victoria Harbour, the Peak and a harbour junk.
      fill(m.leaf,3,[-252,100],[-252,136],[-209,159],[-175,143],[-103,202],[-45,143],[54,153],[138,177],[212,139],[252,156],[252,100]);
      for(const j of series(4))house(-243+j*42,41,16+j*5,m.cream,m.red,3);
      house(92,120,28,m.cream);tower(172,52,18);
      ship(-189,76,1.07);ship(166,55,.85);
      break;
    case 1: // The contemporary bank and the riverside Custom House.
      house(-218,115,40,m.cream,m.ink,7);cupola(-159,154,21);
      house(92,126,27,m.cream,m.ink,8);tower(161,80,28,false);
      spot(m.ink,8,161,169,9);spot(m.cream,9,161,169,7);
      stroke(m.ink,10,1.5,[161,175],[161,169],[166,166]);
      ship(-194,66,1.19);ship(119,67,.79);
      break;
    case 2: // Akasaka Palace and Fuji.
      fill(m.blue,3,[-252,99],[-252,127],[-192,156],[-148,197],[-124,195],[-99,166],[-51,141],[-9,103]);
      fill(m.cream,4,[-179,168],[-148,197],[-124,195],[-100,167],[-126,177],[-134,167],[-151,179]);
      house(68,177,38,m.cream,m.leaf,11);
      house(123,64,54,m.ochre,m.leaf);
      for(const x of [-219,-178,92,197,229])spot(m.leaf,7,x,110,15,21,9);
      break;
    case 3: // The city's dense early twentieth-century skyline.
      for(const s of sides)for(const j of series(7)){
        const x=(72+j*24)*s;
        tower(x,22+[24,16,58,8,41,20,12][j],21,j===2||j===4);
      }
      ship(178,67,.96);
      break;
    case 4: // Westminster on the Thames and St Paul's.
      house(-242,169,29,m.ochre,m.ink,13);
      for(const x of [-228,-206,-111,-93])tower(x,51,12);
      tower(-161,85,19);spot(m.cream,8,-161,175,6);spot(m.ink,9,-161,175,2);
      house(76,137,39,m.cream,m.ink,9);
      cupola(152,164,23);tower(101,48,11);tower(198,48,11);
      ship(201,67,.87);
      break;
    case 5: // Notre-Dame, Seine and a three-span bridge.
      house(-205,95,47,m.cream,m.ink,8);
      for(const x of [-194,-125])tower(x,72,26,false);
      spot(m.ink,7,-158,138,13);spot(m.ochre,8,-158,138,9);
      for(const j of series(4))house(68+j*36,34,21+j%3*7,m.ochre,m.ink,3);
      rect(m.cream,7,85,76,154,21);
      for(const x of [114,163,212])spot(m.blue,8,x,74,19,15,12);
      break;
    case 6: // Calcutta High Court.
      house(-227,158,35,m.red,m.ink,12);tower(-145,74,31);
      for(const x of [-215,-197,-92,-76])tower(x,43,12);
      house(77,131,37,m.cream,m.ink,8);
      ship(193,57,.89);
      break;
    case 7: // Stepped roofs of the palace and gilded stupas.
      for(const x of [-177,130,207]) {
        const s=x===-177?1.2:.76;
        for(const h of [109,127,145]) {
          const w=(173-h)*s*.73;
          fill(m.red,5,[x-w,h],[x-w*.4,h+11],[x,h+25],[x+w*.4,h+11],[x+w,h]);
          stroke(m.aureate,6,4,[x-w,h+5],[x-w*.81,h],[x+w*.81,h],[x+w,h+5]);
        }
        fill(m.aureate,7,[x-8,153],[x,161+s*36],[x+8,153]);
      }
      ship(-179,58,.89);
      break;
  }
}

function head(k:Kit,p:Inlay,x:number,y:number,scale:number,right:boolean,layer:number) {
  const {m}=k,{fill,stroke,spot}=p;
  const pt=(u:number,v:number):Point=>[x+scale*(right?u:-u),y+scale*v];
  spot(m.ink,layer,x,y+3*scale,16*scale,19*scale,12);
  fill(m.skin,layer+1,pt(-8,7),pt(8,12),pt(12,6),pt(13,2),pt(17,-2),pt(13,-4),pt(12,-10),pt(9,-13),pt(2,-12),pt(4,-21),pt(-10,-21),pt(-7,-10),pt(-11,-4));
  fill(m.ochre,layer+2,pt(-8,5),pt(2,12),pt(10,9),pt(13,6),pt(11,15),pt(-1,19),pt(-12,15),pt(-17,4),pt(-13,-8),pt(-10,-13),pt(-4,-4));
  stroke(m.ink,layer+3,1.7*scale,pt(4,4),pt(10,3));
  stroke(m.red,layer+3,1.2*scale,pt(9,-6),pt(14,-6));
  stroke(m.cream,layer+4,1.46*scale,pt(-11,11),pt(-3,16),pt(7,13));
  spot(m.aureate,layer+4,...pt(-4,-5),2.33*scale,3.23*scale,6);
}

function figures(k:Kit,p:Inlay,i:number) {
  const {m}=k,{fill,stroke,spot,rect}=p;
  const gown=[m.red,m.cream,m.ochre,m.aqua,m.red,m.cream,m.aqua,m.ochre][i];
  const wrap=[m.cream,m.red,m.leaf,m.leaf,m.blue,m.blue,m.red,m.leaf][i];
  for(const sign of sides) {
    const at=(u:number,v:number):Point=>[sign*u,v];
    const robe=sign<0?m.red:m.cream;
    fill(m.ink,12,at(42,24),at(74,76),at(83,107),at(114,111),at(138,75),at(156,63),at(167,26));
    fill(robe,13,at(63,27),at(79,74),at(79,103),at(106,109),at(124,76),at(133,64),at(150,28));
    fill(m.ochre,14,at(74,32),at(93,67),at(106,103),at(97,54),at(103,28));
    fill(m.deep,14,at(122,37),at(115,77),at(135,51),at(142,31));
    stroke(m.skin,14,10,at(95,99),at(82,74),at(47,97));
    spot(m.skin,15,...at(46,98),6,5,8);
    head(k,p,sign*99,120,.864,sign<0,16);
    stroke(m.aureate,18,2.9,at(148,37),at(125,54),at(113,74));
  }
  // Halo, stepped dais, figure, contrasting mantle and folds.
  spot(m.aureate,19,0,172,37,37,22);
  spot(m.ochre,20,0,172,31,31,21);
  rect(m.ink,18,-70,13,140,14);
  rect(m.aureate,19,-64,21,128,5);
  fill(m.ink,20,[-66,27],[-41,56],[-32,118],[-47,149],[-22,164],[7,162],[36,155],[50,135],[32,94],[42,43],[67,27]);
  fill(gown,21,[-58,27],[-32,51],[-24,103],[-39,142],[-26,151],[21,155],[36,138],[25,99],[39,47],[56,27]);
  fill(wrap,22,[-46,30],[-29,95],[28,145],[33,134],[20,103],[-5,84],[-14,58],[-18,30]);
  fill(m.ochre,22,[7,31],[4,74],[22,91],[24,58],[37,30]);
  fill(m.ink,23,[-19,142],[-5,104],[17,134],[-2,119]);
  stroke(m.cream,23,3.2,[-35,46],[-19,84],[19,124]);
  stroke(m.aureate,24,3,[18,89],[17,62],[25,29]);
  stroke(m.aureate,24,5,[-29,95],[0,92],[26,104]);
  head(k,p,0,171,1.086,i===0||i===1||i===3||i===6,25);
  const arm=(a:Point,b:Point,c:Point)=>{
    stroke(m.ink,24,15,a,b,c);
    stroke(m.skin,25,11,a,b,c);
    spot(m.skin,26,...c,7,6,8);
  };
  if(i===1) { // Shanghai, hand to brow and a ship's wheel.
    arm([-24,146],[-53,170],[-3,185]);
    stroke(m.aureate,30,4,[-8,185],[23,178]);
    spot(m.ochre,24,64,69,26,26,20);spot(m.ink,25,64,69,21,21,20);
    for(let j=0;j<8;j++)stroke(m.aureate,26,3,[64,69],[64+33*Math.cos(oct*j),69+33*Math.sin(oct*j)]);
    spot(m.ochre,27,64,69,6);
    arm([30,143],[57,125],[65,97]);
  } else if(i===4) { // London, crested helmet, trident and lion.
    arm([-27,144],[-51,117],[-68,147]);
    arm([30,140],[42,90],[75,72]);
    stroke(m.aureate,27,5,[-68,35],[-68,196]);
    stroke(m.aureate,27,4,[-81,183],[-78,166],[-58,166],[-55,183]);
    fill(m.aureate,30,[-14,181],[-20,194],[9,194],[20,184],[-3,186]);
    fill(m.red,31,[-9,192],[9,204],[29,198],[34,192],[10,196]);
    spot(m.ochre,29,71,51,22,23,12);spot(m.skin,30,71,52,16,15,8);
    fill(m.ink,31,[65,53],[77,53],[71,46]);
    for(const s of sides)spot(m.ink,31,71+s*7,59,2.4,2,6);
  } else if(i===3) { // New York.
    arm([-28,143],[-52,165],[-58,191]);
    arm([27,145],[42,102],[24,93]);
    fill(m.aureate,30,[-64,183],[-70,205],[-49,205],[-55,183]);
    fill(m.red,31,[-69,206],[-62,226],[-59,217],[-48,225],[-49,206]);
    for(let j=-2;j<=2;j++)fill(m.aureate,32,[6*j-5,184],[16*j,205-3*Math.abs(j)],[6*j+5,184]);
  } else {
    arm([-26,145],[-55,103],[-73,121]);
    arm([27,143],[55,112],[35,88]);
    if(i===7) {
      stroke(m.aureate,28,4,[-73,102],[-73,182]);
      for(let j=0;j<5;j++)for(const s of sides)fill(m.leaf,29,[-73,128+9*j],[-73+16*s,140+9*j],[-73+9*s,129+9*j]);
    } else if(i===6) {
      spot(m.ink,27,-72,138,18);spot(m.aqua,28,-72,138,15);spot(m.cream,29,-77,143,6);
    } else if(i===0) {
      stroke(m.ink,26,4,[-71,103],[-71,193]);
      fill(m.blue,27,[-71,193],[-115,182],[-118,148],[-71,160]);
      for (const t of [0,1])stroke(m.cream,28,4,[-71,191-30*t],[-117,151+29*t]);
      stroke(m.red,29,5,[-94,185],[-94,157]);stroke(m.red,30,5,[-71,175],[-117,165]);
    } else {
      // Tokyo and Paris feature a volume and inscribed tablet.
      fill(m.ink,27,[-82,120],[-43,113],[-46,76],[-86,87]);
      fill(m.cream,28,[-78,115],[-47,110],[-49,83],[-82,91]);
      for(let j=0;j<3;j++)stroke(m.ochre,29,2,[-75,109-j*6],[-53,104-j*6]);
    }
  }
}

// Emblems flank the inscriptions. Their relief is only centimetres high.
// Motifs are deliberately simplified to remain legible from the floor.
function badge(k:Kit,p:Inlay,i:number,sign:number) {
  const {m}=k;
  for(let j=0;j<2;j++) {
    const x=sign*(130+j*68),y=245;
    const at=(u:number,v:number):Point=>[x+u,y+v];
    const crest=(scale:number)=>[at(-11*scale,9*scale),at(11*scale,9*scale),at(9*scale,-4*scale),
      at(0,-10*scale),at(-9*scale,-4*scale)];
    p.fill(m.aureate,35,...crest(1));
    p.fill([m.blue,m.cream,m.red,m.leaf][(j+i+(sign>0?2:0))%4],36,...crest(.83));
    switch(i) {
      case 0: case 4:
        p.stroke(m.cream,37,2,at(-7,5),at(6,-4));
        p.stroke(m.cream,37,2,at(7,5),at(-6,-4));
        p.stroke(m.red,38,2.5,at(-7,1),at(7,1));
        p.stroke(m.red,38,2.5,at(0,-6),at(0,6));
        break;
      case 1:
        // Wheel and anchor of the waterfront.
        p.spot(m.ink,37,x,y+2,4.3,4.3,10);
        p.spot(m.aureate,38,x,y+2,2.7,2.7,8);
        p.stroke(m.aureate,38,1.6,at(-5,-1),at(0,-5),at(5,-1));
        p.stroke(m.aureate,38,1.6,at(0,1),at(0,-5));
        break;
      case 2:
        for(const t of series(8)) {
          p.fill(m.aureate,37,at(0,1),at(6*Math.sin(t*oct),1+6*Math.cos(t*oct)),
            at(6*Math.sin(t*oct+.44),1+6*Math.cos(t*oct+.44)));
        }
        p.spot(m.red,38,x,y+1,2.4,2.4,7);
        break;
      case 3: case 6:
        p.fill(m.cream,37,...series(10).map(t=>{
          const r=t%2?2.55:6;
          return at(r*Math.sin(t*Math.PI/5),r*Math.cos(t*Math.PI/5)+1);
        }));
        break;
      case 5:
        p.fill(m.aureate,37,at(-1,-1),at(-3,4),at(0,7),at(3,4),at(1,-1),at(0,-6));
        for(const s of sides)p.fill(m.aureate,38,at(0,-2),at(4*s,4),at(7*s,2),at(5*s,0),at(4*s,2));
        p.rect(m.cream,39,x-4,y-2,8,1.4);
        break;
      default:
        p.fill(m.cream,37,at(-6,1),at(-4,5),at(4,5),at(7,4),at(5,-2),at(1,-2),at(-2,0),at(-4,-4));
        p.stroke(m.cream,38,1.7,at(6,2),at(5,-4),at(3,-4));
    }
  }
}

export function cityPanel(k:Kit,i:number) {
  const {m}=k,b=k.radial(i*oct,6.946);
  const p=inlay(k,(u,v,d)=>b.pos(u*.01052,10.024+v*.01053,.011+d*.0014));
  p.rect(m.ink,0,-262,0,524,267);
  city(k,p,i);
  figures(k,p,i);
  p.rect(m.aureate,33,-256,230,512,31);
  p.rect(m.ink,34,-251,233,502,24);
  const word=names[i];
  p.label(m.cream,35,word,0,245,word.length*15.7,15.22);
  for(const sign of sides) {
    badge(k,p,i,sign);
    p.stroke(m.aureate,33,3,[sign*252,228],[sign*252,8],[0,8]);
  }
  p.flush();
}
