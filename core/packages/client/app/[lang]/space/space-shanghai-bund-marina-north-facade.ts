import { localFace, wordmark, type Face } from './space-shanghai-block';
import { box, east, rear, skin, top, west, type Site, type Wing } from './space-shanghai-bund-marina-north-kit';

// The east wing projects beyond the line of the office glass. Its frame
// grows deeper at the top. Seen from the side there is daylight between
// the sunshades, not an orange wall connecting the glazing to the lip.
function riverFrame({m}: Site, w: Wing) {
  const W=w.right-w.left, first=w===west?0:1;
  const bottom=w.levels[first]-1.31, roof=top(w);
  const front=(y:number)=>w.face+w.rake*(y-bottom)/(roof-bottom);
  const f:Face=(x,y,d=0)=>[w.left+x,y,front(y)+d];
  const ink=1.16, head=roof-1.24, foot=bottom+1.17;
  // Thin facing tiles over a deeper return, with a gold inlay on both
  // edges. The day geometry stays visible when the night wash is off.
  for(const [a,b] of [[0,ink],[W-ink,W]]) {
    box(m.clay,a,b,bottom,roof,-.294,0,f);
    const d=a===0?1:-1;
    const x=a===0?0:W;
    for(const u of [x+d*.069,x+d*(ink-.069)]) {
      box(m.orange,u-.064,u+.064,bottom+.005,roof-.005,.009,.036,f,'posts');
    }
    skin(m.glow,f,a+.132,b-.132,bottom+.01,roof-.01,.042);
    for(let j=1;j<8;j++) {
      const u=a+j*ink/8;
      skin(m.red,f,u-.009,u+.009,bottom,roof,.008);
    }
    // Return the fly ribs into the fixed upright next to the window.
    const x0=w.left+a+.017, x1=w.left+b-.017;
    for(let j=first;j<w.levels.length;j++) {
      const y=w.levels[j], lo=j===first?bottom:y-1.19, hi=j===w.levels.length-1?roof:y+.026;
      const z=w.sash-.08;
      const t:Face=(u,h,v=0)=>[u,h,z+v*(front(h)-.262-z)];
      box(m.clay,x0,x1,lo+.005,hi-.005,0,1,t);
      for(let n=1;n<8;n++) {
        const y0=lo+(hi-lo)*n/8;
        const left=a===0?x0-.004:x1+.004;
        const span=front(y0)-w.sash-.301;
        const side=localFace(left,a===0?w.sash:front(y0)-.301,a===0?Math.PI/2:-Math.PI/2);
        skin(m.red,side,0,span,y0-.011,y0+.011,0);
      }
    }
    // The short vertical aluminium vanes stand free behind the inclined
    // frame, following the same pitch as the longer blades at the back.
    const xMid=(x0+x1)/2;
    for(let j=first;j<w.levels.length-1;j++) {
      const y=w.levels[j], high=w.levels[j+1]-1.18;
      const n=Math.max(1,Math.round((front(y)-w.sash-.4)/1.12));
      for(let k=0;k<n;k++) {
        const z=w.sash+(front(y)-w.sash-.364)*(k+.5)/n;
        box(m.silver,xMid-.366,xMid+.366,y,high,z-.037,z+.037,undefined,'posts');
      }
    }
  }
  for(const [a,b] of [[bottom,foot],[head,roof]]) {
    box(m.clay,ink,W-ink,a,b,-.29,0,f,'rails');
    for(let j=1;j<8;j++) {
      const y=a+(b-a)*j/8;
      skin(m.red,f,ink,W-ink,y-.009,y+.009,.006);
    }
    for(const y of [a+.069,b-.069])
      box(m.orange,ink,W-ink,y-.064,y+.064,.009,.036,f,'rails');
    skin(m.glow,f,ink,W-ink,a+.132,b-.132,.042);
    // The upper return doubles as an exposed ribbed soffit.
    const x0=w.left+ink, x1=w.right-ink, z=w.sash+.028;
    const span:Face=(x,y,d=0)=>[x,y,z+d*(front(y)-z-.274)];
    box(a===head?m.red:m.soffit,x0,x1,a+.005,b-.071,0,1,span,'rails');
    if(a===head) {
      for(let j=1;j<10;j++){
        const v=j/10;
        box(m.clay,x0,x1,a-.039,a+.012,v-.006,v+.006,span,'rails');
      }
    }
  }
}

// Silver strips on the front and individual terracotta courses elsewhere.
// Horizontal rods over the joint screen the backs of the operable sashes.
function spandrel({m}: Site,f:Face,span:number,y:number,silver:boolean) {
  const lo=y-1.156, hi=y+.046;
  box(silver?m.pale:m.red,0,span,lo,hi,-.192,.007,f,'rails');
  if(silver){
    for(const h of [lo+.039,hi-.063])
      box(m.silver,0,span,h,h+.036,.011,.06,f,'rails');
    for(let i=1;i<14;i++) {
      const x=i*span/14;
      skin(m.silver,f,x-.012,x+.012,lo+.074,hi-.064,.012);
    }
  }else{
    for(let i=0;i<9;i++) {
      const h=lo+i*(hi-lo)/9;
      skin(m.clay,f,0,span,h+.011,h+.122,.049);
      skin(m.red,f,0,span,h+.122,h+.144,.048);
    }
    for(const h of [.15,.297,.444])
      box(m.clay,0,span,y+h-.033,y+h+.033,.171,.237,f,'rails');
  }
}

function windows(site:Site,w:Wing,f:Face,span:number,bays:number,seed:number,
  silver=false,first=w===east?1:0) {
  const {m}=site;
  const pitch=span/bays, base=w.levels[first], cap=top(w);
  for(let j=first;j<w.levels.length;j++) {
    const y=w.levels[j];
    if (j===w.levels.length-1) {
      box(silver?m.pale:m.clay,0,span,y-1.142,y-.011,-.194,.008,f,'rails');
      if(!silver)for(let n=0;n<7;n++)
        skin(m.red,f,0,span,y-1+n*.132,y-.979+n*.132,.013);
      continue;
    }
    const h=w.levels[j+1]-1.132;
    spandrel(site,f,span,y,silver);
    skin(silver?m.office:m.fins,f,0,span,y-.004,h+.014,-.108,seed,seed+j,bays);
    for(let i=0;i<bays;i++) {
      // One in three narrow lights has a second, visibly inset lower sash.
      if((i+seed)%3!==1)continue;
      const lo=i*pitch+.055, hi=(i+1)*pitch-.058;
      skin(m.charcoal,f,lo,hi,y+.739,y+.88,-.061);
      skin(m.charcoal,f,lo+.064,lo+.094,y+.844,h,-.086);
      skin(m.charcoal,f,hi-.094,hi-.066,y+.844,h,-.086);
      box(m.pale,lo,hi,y+.778,y+.841,-.111,.022,f,'rails');
      for(const x of [lo+.036,hi-.036]) {
        box(m.silver,x-.031,x+.031,y+.836,h,-.103,-.012,f,'posts');
      }
      if((i*7+j*3+seed)%11===1) {
        const vent:Face=(x,v,z=0)=>f(x,v,z+.247*(h-v)/(h-y-.85));
        skin(m.fins,vent,lo+.074,hi-.074,y+.878,h-.031,-.054,seed+i,seed+j);
        box(m.silver,lo+.061,hi-.061,y+.84,y+.907,-.067,-.007,vent);
      }
    }
  }
  for(let i=0;i<=bays;i++) {
    const u=i*pitch, thick=i%3===0||i===bays;
    const r=silver?.035:thick?.077:.04;
    const x=Math.max(r,Math.min(span-r,u));
    box(thick?m.pale:m.silver,x-r,x+r,base-1.12,cap-.025,-.154,
      silver?.073:thick?.446:.254,f,'posts');
    if(thick&&!silver)
      box(m.silver,x-.051,x+.051,base-1.108,cap-.042,.438,.477,f,'posts');
    if(!thick&&!silver) {
      // White tie straps are proud of all three horizontal sunshades.
      for(const y of w.levels.slice(first,-1))
        box(m.pale,x-.028,x+.028,y-1.134,y+.486,.242,.286,f,'posts');
    }
  }
}

function belt({m}:Site) {
  const {left:L,right:R,sash,face,levels}=east;
  const base=levels[0], high=levels[1]-1.284;
  const lo=base-1.245;
  box(m.soffit,L+.009,R-.009,lo,base-.017,rear,face);
  box(m.clay,L,R,lo+.012,base+.028,face-.117,face+.022);
  const band=localFace(L,face,0);
  for(let i=1;i<21;i++) {
    const x=i*(R-L)/21;
    skin(m.red,band,x-.013,x+.013,lo+.019,base+.011,.025);
  }
  for(const y of [lo+.079,base-.033])
    box(m.silver,L+.016,R-.016,y-.016,y+.016,face+.014,face+.032);
  for(const x of [L,R]) {
    box(m.clay,x-.042,x+.042,lo+.019,base+.012,rear+.003,face-.087);
    box(m.silver,x-.055,x+.055,base+.015,base+.079,rear+.02,face-.103);
  }
  const faces:[Face,number,number][]=[
    [localFace(L+.772,sash,0),R-L-1.544,20],
    [localFace(R-.772,sash,-Math.PI/2),sash-rear-.21,28],
    [localFace(L+.772,rear+.21,Math.PI/2),sash-rear-.21,28],
    [localFace(R-.772,rear+.21,Math.PI),R-L-1.544,20],
  ];
  for (const [i,[f,span,bays]] of faces.entries()) {
    skin(m.office,f,0,span,base-.024,high+.023,-.006,i*35,42,bays);
    for(let j=0;j<=bays;j++) {
      const u=span*j/bays;
      box(m.silver,u-.039,u+.039,base-.023,high+.021,-.063,.11,f,'posts');
    }
  }
  for(const [f,width] of [
    [localFace(L+.088,face-.103,0),R-L-.176],
    [localFace(L+.772,face-17.713,Math.PI),.684],
    [localFace(R-.088,face-17.713,Math.PI),.684],
    [localFace(R-.088,face-.103,-Math.PI/2),17.61],
    [localFace(L+.088,face-17.713,Math.PI/2),17.61],
  ] as const) {
    skin(m.clear,f,0,width,base+.034,base+1.125,.009);
    box(m.nickel,0,width,base+1.106,base+1.169,-.044,.044,f);
    const count=Math.ceil(width/1.44);
    for(let i=0;i<count;i++) {
      const x=i*width/count;
      box(m.silver,x-.023,x+.023,base-.032,base+1.113,-.037,.039,f,'posts');
    }
  }
}

export function envelope(site:Site) {
  const {g,m,font}=site;
  belt(site);
  for(const w of [west,east]) {
    const {left:L,right:R,sash,levels}=w;
    const W=R-L, depth=sash-rear;
    const low=levels[w===east?1:0]-1.31;
    // A continuous slab over the open pilotis, with the lobby recessed
    // separately. The glass is behind the face of each of the sun fins.
    box(m.soffit,L+.018,R-.018,low+.008,low+.374,rear+.014,sash+.045);
    const f=localFace(L,sash,0);
    windows(site,w,f,W,21,w===west?5:33,true);
    windows(site,w,localFace(R,sash,-Math.PI/2),depth,w===west?24:27,w===west?63:93);
    windows(site,w,localFace(R,rear,Math.PI),W,21,w===west?128:154);
    windows(site,w,localFace(L,rear,Math.PI/2),depth,w===west?24:27,w===west?181:216);
    riverFrame(site,w);
    if (w===east) {
      const y=top(w)-2.54;
      for(const h of [y-.62,y+.655]) box(m.charcoal,5.28,10.13,h-.027,h+.027,.061,.217,f);
      wordmark(g,f,font,'PIL',[7.7,y,.19],4.51,1.94,m.letters.material,
        {depth:.111,weight:.009,spacing:.045,slant:.086,curveSegments:4});
    }
  }
}
