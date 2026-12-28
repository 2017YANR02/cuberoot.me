import { airHandler } from './space-shanghai-roofs';
import type { Face, Plan } from './space-shanghai-block';
import { cap, ceiling, east, foyer, north, office, pair, pitch, rows, south, spring, top, west, type Kit } from './space-shanghai-standard-chartered-kit';
import { characters, ribbonMark } from './space-shanghai-standard-chartered-signs';

// Five paired windows project beyond the flanks. In plan the stone end
// pier returns twice, with narrow glass slots turning each corner.
const run = 10.27, flank = 19.45, depth = 16.89, nose = 18.53;
const end = 9.51, edge = 15.83, width = 20.68;
export const plate: Plan = [
  [-run,-nose],[run,-nose],[run,-depth],[flank,-depth],[flank,-edge],[width,-edge],
  [width,edge],[flank,edge],[flank,depth],[run,depth],[run,nose],[-run,nose],
  [-run,depth],[-flank,depth],[-flank,edge],[-width,edge],[-width,-edge],[-flank,-edge],[-flank,-depth],[-run,-depth],
];

function windows(k: Kit, f: Face, x: number, w: number, out: number, lo: number, seed: number) {
  const { m, panel, sheet }=k, zw=out-.154, hi=cap-.14;
  sheet(m.pane,f,x,spring,zw,w,office,seed,4,2,rows-1);
  if (lo<spring) {
    sheet(m.clear,f,x,lo,zw,w,spring);
    for (let j=0;j<3;j++) {
      const h=lo+j*(spring-lo)/3;
      panel(m.sill,f,x,h+.254,zw-.07,w,.496,.127);
      panel(m.mullion,f,x,h+3.346,zw-.068,w,.122,.13);
    }
  }
  // The upper client suite uses real transparent panes. Short awning
  // panels and their stays sit below the sight line of a standing visitor.
  sheet(m.clear,f,x,office,zw,w,hi);
  for (const s of [-1,0,1]) {
    const u=x+s*w/2;
    panel(m.mullion,f,u,(hi+lo)/2,zw+.014,s?.071:.094,hi-lo,.116);
    panel(m.alloy,f,u,(hi+lo)/2,zw+.081,s?.028:.052,hi-lo,.029);
  }
  for (let j=lo<spring?-3:0; j<rows; j++) {
    const h=j<0 ? spring+j*(spring-foyer)/3 : spring+j*pitch;
    if (h<lo-.01) continue;
    // Frit, two horizontal drainage lips and the dark top gasket are
    // recessed behind the projecting caps of the centre mullion.
    sheet(m.sill,f,x,h+.026,zw+.018,w-.054,h+.539);
    sheet(m.mullion,f,x,h+.524,zw+.051,w-.023,h+.612);
    sheet(m.mullion,f,x,h+.129,zw+.043,w-.026,h+.192);
    if (j<rows-1) sheet(m.sill,f,x,h+3.203,zw+.029,w-.062,h+3.483);
    if ((seed+j*5)%11===0 && j<rows-1) {
      for (let a=0;a<5;a++) sheet(m.alloy,f,x-w*.244,h+2.387+a*.135,zw+.021,w*.45,h+2.46+a*.135);
    }
  }
  for (const s of pair) {
    const u=x+s*w*.25;
    panel(m.alloy,f,u,office+.938,zw-.072,w*.481,.073,.119);
    panel(m.mullion,f,u,office+.223,zw-.074,w*.478,.095,.118);
    for (const e of pair) {
      const dx=e*(w*.246-.077);
      m.alloy.strut(f(u+dx,office+.245,zw-.139),f(u+dx,office+.913,zw-.069),.031);
    }
  }
  panel(m.paint,f,x,office+.126,zw-.219,w+.046,.252,.417);
  panel(m.mullion,f,x,office+3.382,zw-.249,w+.027,1.113,.388);
  panel(m.sill,f,x,office+1.012,zw-.202,w-.07,.042,.052);
  panel(m.mullion,f,x,office+2.751,zw-.125,w-.019,.082,.172);
  // Vertical cuts through the window boards reveal the warm interior
  // surface of the thick piers, even at a grazing angle along the facade.
  for (const s of pair) panel(m.paint,f,x+s*(w/2+.041),(ceiling+office)/2,
    zw-.272,.105,ceiling-office,.532);
}

function bays(k: Kit, f: Face, a: number, b: number, out: number, n: number,
  step: number, lo: number, seed: number) {
  const { m,panel,sheet }=k;
  const w=step*.545, axis=(a+b)/2;
  const pier=(l:number,r:number)=>{
    if (r<=l) return;
    panel(m.stone,f,(l+r)/2,(cap+lo)/2,out-.314,r-l,cap-lo,.628);
    panel(m.paint,f,(l+r)/2,(office+ceiling)/2,out-.651,r-l+.037,ceiling-office,.065);
    for (let j=0;j<rows;j+=2) {
      const h=spring+j*pitch+.027;
      sheet(m.rose,f,(l+r)/2,h,out+.017,r-l-.027,h+.081);
    }
  };
  let last=a;
  for(let i=0;i<n;i++) {
    const x=axis+step*(i-(n-1)*.5);
    pier(last,x-w/2);
    windows(k,f,x,w,out,lo,seed+2*i);
    last=x+w/2;
  }
  pier(last,b);
}

function corners(k: Kit, face: Face, side: number, normal: number, l: number, r: number,
  lo: number, seed: number) {
  const {m,panel,sheet}=k;
  const x=side*(l+r)/2, d=r-l;
  sheet(m.clear,face,x,lo,normal,d,spring);
  sheet(m.corner,face,x,spring,normal,d,office,seed,1,1,rows-1);
  sheet(m.clear,face,x,office,normal,d,cap);
  for (const t of [l,r]) panel(m.mullion,face,t*side,(lo+cap)/2,normal,.07,cap-lo,.098);
  panel(m.sill,face,x,office+.148,normal-.291,d+.071,.316,.628);
  panel(m.alloy,face,x,office+.976,normal-.142,d+.063,.061,.074);
  panel(m.mullion,face,x,ceiling+.536,normal-.291,d+.023,1.13,.622);
  for (let i=0;i<rows;i++) {
    const h=spring+i*pitch;
    sheet(m.mullion,face,x,h+.184,normal+.039,d,h+.447);
  }
}

function shaft(k: Kit) {
  const { m,panel,slab }=k;
  // The southeast side opens into the low triangular annex below the
  // fourth storey. No spurious strip of glass crosses the annex floor.
  for (const [i,f] of [south,north].entries()) {
    bays(k,f,-run,run,nose,5,3.712,spring,i*22);
    for (const s of pair) {
      const centre=s*(flank+run)*.5;
      bays(k,f,centre-(flank-run)/2,centre+(flank-run)/2,depth,2,3.71,foyer,48+16*i+4*s);
      const side=(s===1)!==(i===1)?east:west;
      const sign=s>0?-1:1;
      panel(m.stone,side,sign*(depth+nose)/2,(cap+spring)/2,run-.163,nose-depth+.018,cap-spring,.327);
      corners(k,f,s,edge,flank,width,foyer,100+i*10+s);
    }
  }
  for (const [i,f] of [west,east].entries()) {
    const lo=i===0?foyer:spring;
    bays(k,f,-end,end,width,5,3.405,lo,140+30*i);
    for (const s of pair) {
      const u=s*(end+edge)*.5;
      bays(k,f,u-(edge-end)/2,u+(edge-end)/2,width-.239,1,3.681,lo,196+12*i+s*3);
      panel(m.stone,f,s*end,(lo+cap)/2,width-.296,.169,cap-lo,.588);
      corners(k,f,s,flank,edge,depth,foyer,224+i*10+s);
      panel(m.stone,f,s*(edge-.162),(lo+cap)/2,width-.694,.287,cap-lo,1.091);
    }
  }
  // Shallow floor and shadow-box returns at the two walkable levels.
  const inside: Plan=plate.map(([x,z])=>[x-Math.sign(x)*.49,z-Math.sign(z)*.201]);
  slab(m.ink,inside,spring-.43,spring+.025);
  slab(m.maple,inside,office-.331,office);
  slab(m.paint,inside,ceiling,cap-.267);
}

function crown(k: Kit) {
  const { m,box,panel,slab,text,round,print }=k;
  const fascia=cap+3.19, head=top-2.34;
  slab(m.stone,plate,cap-.141,cap+3.025);
  slab(m.rose,plate,cap+3.026,cap+3.127);
  box(m.satin,0,(head+fascia)/2,0,39.24,head-fascia+.16,34.18);
  box(m.stone,0,head+.606,0,39.13,1.221,34.105);
  for (const [i,f] of [south,north,west,east].entries()) {
    const wide=i<2;
    const out=wide?17.09:19.62, full=wide?39.24:34.18, half=wide?run:end;
    const ledge=(wide?nose:width)-out+.16;
    const back=wide?depth:width;
    panel(m.stone,f,0,fascia+.535,out+ledge*.461,half*2,1.214,ledge+.1);
    panel(m.rose,f,0,fascia+1.155,out+ledge*.465,half*2+.06,.071,ledge+.17);
    for (const s of pair) {
      for (let j=0;j<(wide?2:1);j++) {
        const x=s*(wide?12.998+j*3.71:12.67);
        panel(m.vent,f,x,cap+1.443,back+.034,1.994,2.594,.17);
        for (let row=0;row<4;row++)
          panel(m.stone,f,x,cap+.498+row*.682,back+.143,2.025,.193,.294);
      }
    }
    const span=wide?21.64:18.06;
    if (i===0) text(m.blue,f,'Standard Chartered',[.657,head-1.935,out+.016],span,1.982,.205);
    else print(m.blue,f,'Standard Chartered',[.657,head-1.935,out+.056],span,1.982);
    characters(k,m.blue,f,[span/2-3.29,head-4.109,out+.025],1.423,1.872,false,.192);
    ribbonMark(k,f,[span/2+3.251,head-3.019,out+.019],4.917,.218);
    panel(m.stone,f,0,top-.612,out-.253,full-.121,1.186,.411);
    panel(m.alloy,f,0,top-.049,out-.247,full-.037,.098,.489);
  }
  // Inset roof plant kept below the coping. Service gantry, vents,
  // inspection rail and exhaust fans are estimated from oblique views.
  const roof=head+1.214;
  box(m.vent,0,roof+.036,0,38.212,.089,33.106);
  box(m.sill,0,roof+.227,0,9.84,.461,14.856);
  for (const s of pair) {
    airHandler(k.g,south,10.782*s,roof+.081,-6.2,6.54,.72,3.45,m.sill.material,m.vent.material);
    for (let i=0; i<3; i++) {
      const z=1.21+i*3.553;
      box(m.sill,s*10.91,roof+.382,z,5.404,.606,2.902);
      box(m.vent,s*10.91,roof+.702,z,4.914,.077,2.68);
      for (let j=0;j<5;j++) box(m.alloy,s*10.91,roof+.765,z+(j-2)*.575,4.934,.064,.118);
    }
    box(m.alloy,0,roof+.236,s*13.512,32.131,.142,.471);
    box(m.sill,16.033*s,roof+.211,0,.36,.121,27.373);
    for(const e of pair) round(m.red,18.87*s,16.46*e,roof+.064,roof+1.038,.142,.189,8);
  }
}

export function charteredShaft(k: Kit) {
  shaft(k);
  crown(k);
}
