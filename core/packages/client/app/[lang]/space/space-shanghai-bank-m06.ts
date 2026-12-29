import { block, front, length, panel, planPoint, wall, type Face, type Lot, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Haimen Road opposite Xiahai Temple. The February 2020 panoramas show
// shops and five residential floors, with three paired south loggias.
// https://map.baidu.com/?panotype=street&pid=0900030012200217141828921HH&heading=30&pitch=10
// https://map.baidu.com/?panotype=street&pid=0900030012200217141835547HH&heading=50&pitch=10
// https://map.baidu.com/?panotype=street&pid=0900030012200220155353159HH&heading=140&pitch=10
// The shell and grey roof are still legible on the 2025-04-18 WV03 image.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107090/219547
// https://www.openstreetmap.org/way/1344500334 lists no measured height.
// Keep the street corner and yard survey. Estimate depths and storey pitch,
// with the south balcony noses on the outline and the wall behind them.
const way = 1344500334;
const grade = -.37, shops = 3.57, rise = 2.91, roof = shops+5*rise;
const setback = 1.24, endWall = 11.9;

function palette(lots: Lot, material: MaterialFactory) {
  const site = block('Haimen Road corner flats', [394,-399], lots, material);
  const { g, finish } = site;
  const cream = exteriorFinish(finish('Ivory render',0xefe7cf,.02,.71,.085),'dash');
  const ochre = exteriorFinish(finish('Butter yellow render',0xe4c381,.028,.66,.077),'dash');
  const salmon = exteriorFinish(finish('Apricot render',0xcc9471,.03,.68,.064),'dash');
  const frame = finish('Aluminium trim',0xbabbb4,.42,.34,.067);
  const dark = finish('Bronze casements',0x4b4743,.37,.41,.028);
  const blue = finish('Turquoise shopfronts',0x268baa,.17,.44,.23);
  const lamp = finish('Shop lights',0xffdaa6,.035,.43,1.71);
  const glazing = curtain(finish('Apartment panes',0x587384,.375,.233,.003),'apartment');
  const retail = curtain(finish('Street glazing',0x446273,.41,.227,.004),'entrance');
  const members = {
    glass:new Members(g,glazing), foyer:new Members(g,retail), metal:new Members(g,frame),
    bronze:new Members(g,dark),
  };
  const plan = site.outline(way);
  if (plan.length!==8 || Math.abs(length(plan[0],plan[1])-50.58)>.12 ||
    Math.abs(length(plan[7],plan[0])-59.58)>.12 || plan[7][0]>=plan[0][0]) {
    throw new Error('Check Haimen Road corner survey before fitting the south loggias');
  }
  const face = (i: number) => front(plan[(i+1)%plan.length],plan[i]);
  const span = (i: number) => length(plan[i],plan[(i+1)%plan.length]);
  const pigment = (level: number) => level===0 ? salmon : level===4 ? cream : ochre;
  return { ...site, ...members, members, cream, ochre, salmon, frame, dark,
    blue, lamp, plan, face, span, pigment };
}
type Kit = ReturnType<typeof palette>;

function body(k: Kit) {
  const { g, plan, face, span, cream, ochre, salmon } = k;
  const south=face(0), left=endWall-span(0)/2, right=span(0)/2;
  const points: Plan = [plan[0],planPoint(south,left),planPoint(south,left,-setback),
    planPoint(south,right-1.02,-setback),planPoint(south,right-1.02),...plan.slice(1)];
  const outside=points.slice().reverse();
  g.extrude({points},grade,shops-grade,cream);
  wall(g,outside,shops,shops+rise,salmon);
  wall(g,outside,shops+rise,roof-rise,ochre);
  wall(g,outside,roof-rise,roof-.093,cream);
  g.extrude({points},roof-.093,.093,k.frame);

  // A light coping follows the stepped roof. Service stacks stand back
  // from each street edge, aligned with the two separate flights of bays.
  for (let i=0; i<points.length; i++) {
    const a=points[i], b=points[(i+1)%points.length], f=front(b,a), w=length(a,b);
    panel(g,f,[w,.41,.168],[0,roof+.19,-.072],cream);
    panel(g,f,[w+.044,.069,.275],[0,roof+.416,-.065],k.frame);
  }
  for (const [i,count,start,stop] of [[0,4,endWall+1.42,span(0)-2],[7,5,2.15,span(7)-2.16]]) {
    const f=face(i);
    for (let n=0; n<count; n++) {
      const x=start+(stop-start)*n/(count-1)-span(i)/2;
      panel(g,f,[1.33,1.34,1.26],[x,roof+.65,-3.52],cream);
      panel(g,f,[1.59,.149,1.55],[x,roof+1.38,-3.52],ochre);
      for (let j=0; j<3; j++) sheet(k.bronze,f,roof+.73+.158*j,roof+.84+.158*j,x-.42,x+.42,-2.882);
    }
  }
}

// Slightly recessed panes use the project apartment shader. One UV cell
// covers each sash so adjacent kitchens and living rooms light independently.
function sash(k: Kit,f: Face,u: number,y: number,w: number,h: number,out: number,
  bays: number,seed: number,level: number) {
  const { glass, metal, bronze }=k;
  const l=u-w/2,r=u+w/2,top=y+h;
  // Four bevels connect each window to the wall or balcony closure.
  const bl=f(l,y,out+.032), br=f(r,y,out+.032), tl=f(l,top,out+.032), tr=f(r,top,out+.032);
  const a=f(l-.08,y-.071,out-.014), b=f(r+.08,y-.071,out-.014);
  const c=f(r+.08,top+.073,out-.014), d=f(l-.08,top+.073,out-.014);
  bronze.quad(a,bl,tl,d);
  bronze.quad(br,b,c,tr);
  metal.quad(tl,tr,c,d);
  bronze.quad(a,b,br,bl);
  sheet(glass,f,y,top,l,r,out+.032,seed,level,seed+bays,level+1);
  for (let j=1;j<bays;j++) {
    const x=l+w*j/bays;
    sheet(metal,f,y-.023,top+.018,x-.025,x+.025,out+.036);
  }
  sheet(metal,f,top-.337,top-.291,l,r,out+.039);
  metal.quad(f(l-.083,y-.027,out-.012),f(l-.083,y-.027,out+.149),
    f(r+.083,y-.027,out+.149),f(r+.083,y-.027,out-.012));
  sheet(metal,f,y-.097,y-.027,l-.083,r+.083,out+.149);
}

// In the street photographs the open and enclosed halves share a slab,
// a central party wall and a deep solid parapet. Keep each half distinct.
function loggia(k: Kit,f: Face,u: number,w: number,level: number,seed: number,split: boolean,corner=0) {
  const { g, cream, frame, bronze, pigment }=k;
  const y=shops+level*rise, left=u-w/2, d=1.318;
  const halves=split?2:1;
  panel(g,f,[w,.157,d+.039],[u,y+.041,d/2-.008],cream);
  panel(g,f,[w,.76,.142],[u,y+.47,d-.091],pigment(level));
  if (level===4) panel(g,f,[w+.094,.172,d+.213],[u,roof-.058,d/2-.038],cream);
  for (let j=0;j<=halves;j++) {
    const x=left+(w/halves)*j;
    if (corner && (j===0 ? -1 : 1)===corner) {
      // The outermost Haimen stacks wrap around the gable, with a
      // short rail on the open floors and glazing on the enclosed ones.
      const side: Face=(a,b,c=0)=>f(x+corner*c,b,d/2-corner*a);
      panel(g,f,[.115,.76,d-.106],[x,y+.47,d/2-.066],pigment(level));
      panel(g,f,[.119,rise-.113,.126],[x,y+rise/2+.039,d-.079],cream);
      if (level===4 || (corner<0 && level!==0)) {
        sash(k,side,0,y+.91,1.09,rise-1.03,0,2,seed+33,level);
      } else {
        bronze.strut(side(-.62,y+1.04),side(.62,y+1.04),.046);
        for (const t of [-.48,0,.48]) bronze.strut(side(t,y+.84),side(t,y+1.045),.023);
      }
    } else {
      panel(g,f,[.116,rise-.126,d-.012],[x,y+rise/2+.047,d/2-.013],pigment(level));
    }
  }
  for (let j=0;j<halves;j++) {
    const x=left+w*(j+.5)/halves, width=w/halves-.102;
    const code=(seed+13*j+3*level)%11;
    const open=corner ? (level===0 || (corner>0 && level!==4)) : [0,2,5,9].includes(code);
    if (open) {
      sheet(bronze,f,y+.074,y+rise-.032,x-width/2,x+width/2,.017);
      sash(k,f,x,y+.2,width-.36,2.32,.022,3,seed+3*j,level);
      bronze.strut(f(x-width/2-.018,y+1.038,d-.06),f(x+width/2+.018,y+1.038,d-.06),.047);
      for (let post=1;post<6;post++) {
        const a=x+width*(post/6-.5);
        bronze.strut(f(a,y+.818,d-.06),f(a,y+1.047,d-.06),.023);
      }
    } else {
      sash(k,f,x,y+.898,width-.023,rise-1.015,d-.119,4,seed+4*j,level);
      panel(g,f,[width,.098,.17],[x,y+.855,d-.084],frame);
    }
  }
  if (level===0 || level===3) panel(g,f,[w+.074,.075,.195],[u,y+.142,d-.049],k.ochre);
}

// The south gable is solid apart from three narrow lights per floor.
// A separate band of paired loggias begins behind its right-hand return.
function southWing(k: Kit) {
  const f=k.face(0), w=k.span(0), left=endWall-w/2;
  const recess: Face=(u,y,d=0)=>f(u,y,d-setback);
  const pitch=(w-endWall-1.02)/3;
  for (let level=0;level<5;level++) {
    const y=shops+level*rise;
    for (let j=0;j<3;j++) {
      sash(k,f,-w/2+2.29+j*3.39,y+.809,1.203,1.578,0,2,6*j,level);
      const c=left+(j+.5)*pitch;
      loggia(k,recess,c,7.87,level,32+j*12,true);
      for (const s of [-1,1]) sash(k,recess,c+s*5.019,y+.782,1.31,1.624,0,2,121+4*j+s,level);
    }
  }
  for (const x of [-w/2+.34,left-.437]) panel(k.g,f,[.217,roof-shops,.12],[x,(roof+shops)/2,.038],k.cream);
  for (let j=0;j<3;j++) {
    const c=left+(j+.5)*pitch;
    for (const s of [-1,1]) {
      const x=c+s*4.081;
      panel(k.g,recess,[.123,roof-shops,.168],[x,(roof+shops)/2,.058],k.frame);
    }
    sash(k,recess,c,grade+.9,5.57,1.97,0,5,184+5*j,8);
  }
  for (let j=0;j<3;j++) sash(k,f,-w/2+2.29+j*3.39,grade+1.02,1.386,1.845,0,2,9+j*2,7);
}

function street(k: Kit) {
  const { g, frame, dark, cream, ochre, blue, lamp }=k;
  const f=k.face(7), w=k.span(7), pitch=w/4;
  for (let j=0;j<4;j++) {
    const x=(j-1.5)*pitch;
    for (let level=0;level<5;level++) {
      const y=shops+level*rise;
      for (const s of [-1,1]) {
        const corner=(j===0 && s<0)||(j===3 && s>0) ? s : 0;
        loggia(k,f,x+s*5.158,4.39,level,201+j*17+s*5,false,corner);
        sash(k,f,x+s*1.56,y+.758,2.117,1.671,0,3,263+j*8+s*3,level);
        // Shallow screened condenser shelves next to the window rails.
        if ((j+level+s)%3!==0) {
          const u=x+s*2.104;
          panel(g,f,[.982,.529,.462],[u,y+.44,.206],k.pigment(level));
          for (let n=0;n<4;n++) sheet(k.bronze,f,y+.269+n*.097,y+.309+n*.097,u-.391,u+.391,.446);
        }
      }
    }
    panel(g,f,[.129,roof-shops,.141],[x,(roof+shops)/2,.049],frame);
  }
  // Single-storey shops sit under the balcony line, divided by pilasters.
  // Retain the observed blue and ivory bands without assigning a tenant.
  const span=w/14;
  for (let j=0;j<14;j++) {
    const x=(j-6.5)*span, width=span-.31;
    const fascia=j>=5&&j<10 ? blue : j>10 ? ochre : cream;
    const entry=j===1||j===4||j===7||j===10||j===12;
    panel(g,f,[span-.014,.838,.66],[x,3.036,.312],fascia);
    panel(g,f,[span-.023,.139,.848],[x,2.604,.405],dark);
    // Two roller shutters towards the Kunming Road end break up the
    // luminous band along the pavement.
    if (j===2 || j===3) {
      panel(g,f,[width+.231,2.94,.147],[x,grade+1.468,.067],j===2?frame:blue);
      for (let strip=0;strip<21;strip++) {
        const h=grade+.109+strip*.137;
        sheet(k.bronze,f,h,h+.021,x-width/2-.074,x+width/2+.074,.146);
      }
      continue;
    }
    const lo=entry?grade+.102:grade+.482;
    sheet(k.foyer,f,lo,2.547,x-width/2,x+width/2,.058,j*4,0,j*4+4,1);
    for (let n=-1;n<=1;n++) {
      panel(g,f,[.069,2.58-lo,.128],[x+n*width*.25,(2.58+lo)/2,.053],dark);
    }
    for (const y of [lo,2.04,2.524]) panel(g,f,[width+.055,.074,.151],[x,y,.055],frame);
    if (entry) {
      panel(g,f,[width+.081,.112,.648],[x,grade+.048,.29],frame);
      panel(g,f,[2.337,.052,.122],[x,2.526,.561],lamp);
      for (const s of [-1,1]) {
        const a=x+s*.136;
        k.metal.chain([f(a,.595,.04),f(a,.595,.193),f(a,1.229,.193),f(a,1.229,.04)],.036);
      }
    }
  }
  for (let j=0;j<=14;j++) {
    const x=(j-7)*(w-.31)/14;
    panel(g,f,[.337,2.955,.361],[x,grade+1.461,.166],j>=5&&j<=10?blue:cream);
  }
}

function courtyard(k: Kit) {
  // Stair lights on the return walls face the machine works across the lane.
  for (let i=1;i<=6;i++) {
    const f=k.face(i), w=k.span(i), n=[0,3,11,12,3,3,6][i];
    for (let j=0;j<n;j++) {
      const u=((j+.5)/n-.5)*w;
      const stair=(i===2||i===3)&&j%4===1;
      for (let level=0;level<5;level++) {
        const h=shops+rise*level;
        sash(k,f,u,h+(stair?-.236:.863),stair?1.07:j%3===1?1.97:1.38,
          stair?1.977:1.497,0,stair?1:2,337+i*33+2*j,level);
      }
      if (stair) {
        panel(k.g,f,[1.794,.188,.97],[u,2.676,.461],k.ochre);
        panel(k.g,f,[1.164,.058,.107],[u,2.563,.49],k.lamp);
        sheet(k.foyer,f,grade+.045,2.517,u-.75,u+.75,.031,j,0,j+2,1);
        panel(k.g,f,[.079,2.9,.115],[u,1.068,.037],k.dark);
        panel(k.g,f,[1.684,.113,.579],[u,grade+.043,.25],k.frame);
      } else {
        sash(k,f,u,grade+1.218,1.693,1.553,0,2,3*i+2*j,7);
      }
    }
    for (const h of [shops+.084,roof-rise+.072]) {
      panel(k.g,f,[w,.108,.148],[0,h,.038],k.cream);
    }
  }
}

export const bankM06: ShanghaiSite = {
  key:'bankM06', ways:[way],
  build(lots, material) {
    const k=palette(lots,material);
    body(k);
    southWing(k);
    street(k);
    courtyard(k);
    for (const batch of Object.values(k.members)) batch.flush();
    return k.group();
  },
};
