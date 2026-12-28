import { localFace, type Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { both, highEaves, lowEaves, moduleY, pi, plinth, towerE, towerN, towerS, towerW,
  west, wingE, wingN, wingS, type Kit } from './space-shanghai-bund-linjiang-kit';

// Make the arch out of jambs and extrados. The recessed pane stops at the
// arc. On 4F the rectangle below it is clear down to the real floor slab.
export function arch(k: Kit, f: Face, mid: number, span: number, width: number, base: number, sill: number,
  spring: number, rise: number, top: number, col: number, glass: Members, panes: number,
  options: { baseStone?: boolean; clearFrom?: number; mullions?: number[]; keys?: boolean } = {}) {
  const { m, pane } = k;
  const glaze = -.25, a=mid-width/2, b=mid+width/2;
  const skin = options.baseStone ? m.blocks : m.shell;
  const deep = options.clearFrom !== undefined ? -.39 : glaze-.015;
  const band = options.clearFrom === undefined ? sill : options.clearFrom;
  const n=12, mullion=.061;
  const arc = (u: number) => spring+rise*Math.sqrt(Math.max(0,1-((u-mid)*2/width)**2));
  const last = 101+col;
  for (const s of both) {
    const x = mid+s*width/2;
    pane(skin,f,s<0 ? mid-span/2 : b,s<0 ? a : mid+span/2,base,top,0);
    m.grey.quad(f(x,sill,0),f(x,spring,0),f(x,spring,deep),f(x,sill,deep));
    pane(m.frame,f,x-mullion,x+mullion,sill,spring,glaze+.047);
  }
  if (sill>base) pane(skin,f,a,b,base,sill,0);
  m.grey.quad(f(a,sill,deep),f(a,sill,0),f(b,sill,0),f(b,sill,deep));
  if (band > sill) pane(m.blue,f,a,b,sill,band,glaze,last,21,panes,(band-sill)/3.44);
  pane(glass,f,a,b,band,spring,glaze,last,24,panes,(spring-band)/3.44);
  for (const h of [sill+.045,spring-.045,...(options.mullions??[])]) {
    pane(m.frame,f,a,b,h-.048,h+.048,glaze+.068);
  }
  const crown = (t:number, d:number, off=0):Vec3 =>
    f(mid-(width/2+off)*Math.cos(t*pi),spring+(rise+off)*Math.sin(t*pi),d);
  for (let i=0; i<n; i++) {
    const l=i/n,r=(i+1)/n;
    const q0=crown(l,0), q1=crown(r,0);
    const x0=mid-width*.5*Math.cos(l*pi), x1=mid-width*.5*Math.cos(r*pi);
    skin.quad(q0,q1,f(x1,top),f(x0,top));
    m.grey.quad(q0,crown(l,deep),crown(r,deep),q1);
    m.frame.quad(crown(l,glaze+.051),crown(r,glaze+.051),crown(r,glaze+.051,-.096),crown(l,glaze+.051,-.096));
    if (options.keys) {
      const outer = i===5||i===6 ? .54 : .427;
      const u=l+.002,v=r-.002;
      m.blocks.quad(crown(u,.06,.012),crown(v,.06,.012),crown(v,.123,outer),crown(u,.123,outer));
      m.grey.quad(crown(u,.123,outer),crown(v,.123,outer),crown(v,0,outer),crown(u,0,outer));
    }
    const u0=last+(x0-a)*panes/width, u1=last+(x1-a)*panes/width;
    const v0=24+(q0[1]-band)/3.44,v1=24+(q1[1]-band)/3.44;
    // Split the two vanishing end quads into triangles so the weld never
    // merges a corner of the arch with itself.
    const bottom=24+(spring-band)/3.44;
    if (i>0) glass.triangle(f(x0,spring,glaze),crown(r,glaze),crown(l,glaze),u0,bottom,u1,v1,u0,v0);
    if (i<n-1) glass.triangle(f(x0,spring,glaze),f(x1,spring,glaze),crown(r,glaze),u0,bottom,u1,bottom,u1,v1);
  }
  for (let i=1; i<panes; i++) {
    const u=a+i*width/panes;
    pane(m.frame,f,u-mullion*.5,u+mullion*.5,sill,arc(u)-.039,glaze+.046);
  }
}

// The repeated sections share reveals between storeys. Horizontal rows are
// explicit geometry, with a separate thermal break across the paired lights.
function windows(k: Kit, f: Face, centre: number, pitch: number, count: number, column: number,
  pattern: 'pair'|'central'|'strip'|'service'|'blind') {
  const { m, pane } = k;
  const l=centre-pitch/2,r=centre+pitch/2,top=plinth+count*moduleY;
  if (pattern==='blind') {
    pane(m.shell,f,l,r,plinth,top,0);
    return;
  }
  const pair = pattern==='pair', emph = pattern==='central';
  const span = pattern==='service'?1.26:Math.min(pitch*.801, emph?5.49:4.84);
  const left=centre-span*.5, right=centre+span*.5;
  pane(m.shell,f,l,left,plinth,top,0);
  pane(m.shell,f,right,r,plinth,top,0);
  const tallBay=(i:number) => emph && i%4!==0;
  for (const x of [left,right]) {
    m.grey.quad(f(x,plinth),f(x,top),f(x,top,-.234),f(x,plinth,-.234));
  }
  if (pair) pane(m.shell,f,centre-.195,centre+.195,plinth,top,-.041);
  for (let j=0; j<count; j++) {
    const y = plinth+j*moduleY;
    const sill = tallBay(j) ? y+.064 : y+.831;
    const head = tallBay(j) ? y+moduleY-.053 : y+2.564;
    const face = emph && tallBay(j) ? m.blue : m.window;
    pane(m.shell,f,left,right,y,sill,-.013);
    pane(m.shell,f,left,right,head,y+moduleY,-.013);
    m.grey.quad(f(left,sill,-.234),f(left,sill,.046),f(right,sill,.046),f(right,sill,-.234));
    m.grey.quad(f(left,head,-.23),f(left,head,-.013),f(right,head,-.013),f(right,head,-.23));
    pane(face,f,left,right,sill,head,-.224,column,j+3*((column+1)%13),pair?4:emph?3:pattern==='service'?1:3,1);
    pane(m.frame,f,left,right,head-.089,head,-.16);
    pane(m.frame,f,left,right,sill,sill+.074,-.157);
    pane(m.frame,f,left,right,head-.548,head-.497,-.153);
    if (pattern==='service') continue;
    for (const s of both) {
      const x=centre+span*s*(pair?.25:1/6);
      pane(m.frame,f,x-.033,x+.033,sill,head,-.177);
    }
  }
}

type Side = {
  f: Face;
  width: number;
  bays: number;
  high?: boolean;
  centre?: boolean;
  offset: number;
  holes: number[];
  blade?: boolean;
};

// Above the two rows of arched heads are genuine open rectangles, with
// coping, visible sills and a roof deck below. Do not fill them with glass.
function elevation(k: Kit, s: Side) {
  const { f,width,bays,high,offset,holes,centre,blade }=s;
  const { m,pane,rect }=k;
  const pitch=width/bays, cap=high?highEaves:lowEaves;
  const spring = cap+(high?4.54:2.58);
  const head = cap+(high?6.82:4.78), crest=head+4.43;
  for(let n=0;n<bays;n++){
    const mid = (n+.5)*pitch-width/2;
    const accent = centre && n===Math.floor(bays/2);
    const solid = blade && n!==Math.floor(bays/2);
    windows(k,f,mid,pitch,high?16:14,offset+n*5,
      solid?'blind':blade?'service':accent?'central':high?'strip':'pair');
    if(solid||blade) {
      pane(m.shell,f,mid-pitch/2,mid+pitch/2,cap,head,0);
      if(!solid) pane(m.window,f,mid-.55,mid+.55,cap+.79,cap+2.53,.017,offset,31);
    } else {
      const span=Math.min(5.42,pitch*(accent?.79:.665));
      arch(k,f,mid,pitch,span,cap,cap+.47,spring+(accent?3.44:0),1.31,
        accent ? crest : head,offset+n*3,m.window,accent?3:2,
        {mullions: [cap+1.98,...(high?[cap+3.41]:[]),...(accent?[cap+5.1,cap+6.83]:[])]});
      if (accent) continue;
    }
    if (holes.includes(n)) {
      const opening=pitch-.89;
      for (const dir of both) rect(m.shell,f,mid+dir*(pitch-.443)/2,(head+crest)*.5,-.202,.443,crest-head-.006,.404);
      rect(m.shell,f,mid,head+.302,-.221,opening+.008,.604,.442);
      rect(m.shell,f,mid,crest-.268,-.221,opening+.008,.536,.442);
      rect(m.grey,f,mid,head+.615,-.194,opening-.02,.046,.506);
      pane(m.amber,f,mid-opening*.43,mid+opening*.43,head+.634,head+.704,-.024);
    } else rect(m.shell,f,mid,(head+crest)/2,-.173,pitch-.005,crest-head,.346);
  }
  rect(m.grey,f,0,crest+.067,-.169,width+.047,.134,.485);
  rect(m.shell,f,0,plinth+.17,.036,width-.043,.34,.184);
  for(let i=1;i<bays;i++){
    const x=i*pitch-width/2;
    rect(m.grey,f,x,(plinth+cap)/2,.014,.038,cap-plinth-.61,.027);
  }
}

export function linjiangFaces(k: Kit) {
  const { m, box, rect, pane }=k;
  const towerX=(towerW+towerE)/2, towerZ=(towerN+towerS)/2;
  const wide=towerE-towerW, long=towerS-towerN;
  const broad=wingE-west, tail=wingS-wingN;
  const sideFront=localFace((west+wingE)/2,wingN,pi);
  const northFront=localFace(towerX,towerN,pi);
  const eastFront=localFace(towerE,towerZ,-pi/2);
  const little=4.28;
  elevation(k,{f:northFront,width:wide,bays:3,high:true,centre:true,offset:11,holes:[0,2]});
  elevation(k,{f:eastFront,width:long,bays:5,high:true,centre:true,offset:31,holes:[0,1,3,4]});
  elevation(k,{f:localFace(towerX,towerS,0),width:wide,bays:3,high:true,centre:true,offset:58,holes:[0,2]});
  // Short side visible on the left of the cylinder and above the lower roof.
  const short = 8.78;
  const side=localFace(towerW,towerN+short/2,pi/2);
  elevation(k,{f:side,width:short,bays:3,high:true,blade:true,offset:83,holes:[1]});
  const tailFace=localFace(towerW,(towerN+short+towerS)/2,pi/2);
  const tailWidth=towerS-towerN-short;
  pane(m.shell,tailFace,-tailWidth/2,tailWidth/2,plinth,highEaves+6.88,0);
  rect(m.shell,tailFace,0,highEaves+9,-.166,tailWidth-.011,4.49,.332);
  rect(m.grey,tailFace,0,highEaves+11.308,-.164,tailWidth,.134,.437);
  const street=localFace((west+wingE-little)/2,wingN,pi);
  elevation(k,{f:street,width:broad-little,bays:4,offset:94,holes:[0,1,3]});
  elevation(k,{f:localFace((west+wingE)/2,wingS,0),width:broad,bays:5,offset:122,holes:[0,1,4]});
  const blade=localFace(west,(wingS+wingN)/2,pi/2);
  elevation(k,{f:blade,width:tail,bays:3,offset:150,blade:true,holes:[0,2]});
  // The paired end wall slots mark the two separate stairs.
  for(const x of [-5.13,4.93]){
    rect(m.grey,blade,x,plinth+27,.062,.67,54.13,.144);
    for(let j=0;j<14;j++)pane(m.window,blade,x-.288,x+.288,plinth+j*moduleY+.816,plinth+j*moduleY+2.348,.158,164,j);
  }
  const joint=(towerW-wingE);
  const service=localFace(wingE-little*.5,wingN,pi);
  windows(k,service,0,little,14,174,'service');
  rect(m.shell,service,0,lowEaves+1.79,-.25,little,3.58,.5);
  rect(m.shell,service,0,lowEaves+7.67,-.244,little,.65,.488);
  for(const d of both)rect(m.shell,service,d*(little*.5-.251),lowEaves+5.49,-.256,.5,3.8,.512);
  pane(m.shell,sideFront,-broad/2-joint,-broad/2,plinth,lowEaves+1.74,0);
  const rear=localFace(wingE+joint/2,wingS,0);
  windows(k,rear,0,joint,14,177,'service');
  pane(m.shell,rear,-joint/2,joint/2,lowEaves,lowEaves+1.84,0);
  // Cut off the full lower roof at its own parapet. The wing above it is
  // screened from the rear by a shallow service enclosure.
  box(m.grey,(west+towerW)*.5,lowEaves+1.78,(wingS+wingN)*.5,towerW-west,.26,tail);
  box(m.grey,towerX,highEaves+6.695,towerZ,wide-.034,.25,long-.051);
  box(m.grey,(west+wingE)*.5,lowEaves+4.596,(wingS+wingN)*.5,broad-.046,.368,tail-.048);
  box(m.shell,wingE-.166,lowEaves+6.503,(wingS+wingN)*.5,.331,5.421,tail-.018);
}

