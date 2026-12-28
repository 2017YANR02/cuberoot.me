import type { Font } from 'three/addons/loaders/FontLoader.js';
import { panel,planPoint,wordmark,type Face,type Plan,type Point } from './space-shanghai-block';
import { foyerLight } from './space-shanghai-gate-m-foyer-light';
import { reflectivePool } from './space-shanghai-glass';
import { factoryGrade as y } from './space-shanghai-gate-m-plan';
import { entranceHalf as e,vestibuleHalf as hall,setBack,innerWall,gardenHalf as garden,endWall,gardens,poolContour } from './space-shanghai-gate-m-porch-plan';
import type { MediaPortKit } from './space-shanghai-media-port-kit';
import type { Members } from './space-shanghai-tower-members';

// Hyatt, Shanghai Xuhui West Riverside, UC061 entrance P0079. The
// transom, lamp rows and colour-field panel are sighted on the door
// centreline. Depths of both foyers are estimates within the mapped lot.
// https://www.hyatt.com/urcove/en-US/uc061-urcove-shanghai-xuhui-west-riverside/gallery
const levels=[y+3.269,y+4.234,6.914];
type Part=Members;

function equipment(k:MediaPortKit,f:Face) {
  const box=(mat:Part,u:number,h:number,z:number,w:number,height:number,d:number)=>
    panel(k.g,f,[w,height,d],[u,h,z],mat.material);
  const rect=(mat:Part,u:number,z:number,w:number,d:number,h:number,up=true)=>{
    const a=u-w/2,b=u+w/2,p=z+(up?d:-d)*.5,q=z-(up?d:-d)*.5;
    mat.quad(f(a,h,p),f(b,h,p),f(b,h,q),f(a,h,q));
  };
  const wall=(mat:Part,u:number,p:number,q:number,h:number,top:number)=>{
    mat.quad(f(u,h,p),f(u,top,p),f(u,top,q),f(u,h,q));
  };
  return {box,rect,wall};
}
function logo(k:MediaPortKit,f:Face,font:Font,x:number,h:number,d:number,s:number,ink:Part){
  const type={weight:0,curveSegments:3,depth:.027*s};
  wordmark(k.g,f,font,'UrCove',[x,h,d],1.016*s,.193*s,ink.material,type);
  wordmark(k.g,f,font,'by HYATT',[x,h-.232*s,d],.548*s,.095*s,ink.material,type);
  for(const dir of [-1,1]){
    ink.strut(f(x+dir*.303*s,h-.234*s,d+.006),f(x+dir*.46*s,h-.234*s,d+.006),.014*s);
  }
}

// Large folded diamonds viewed through the clear opening. The joints
// between warm and cool facets follow the real hanging's uneven rhythm.
function hanging(k:MediaPortKit,f:Face) {
  const {m,finish,batch}=k;
  const {box}=equipment(k,f);
  const dyes=[[0x6d1a2f,.392],[0xda7372,.401],[0xe9a531,.511],[0xffdd87,.593],[0x83a865,.405]]
    .map(([col,glow],i)=>batch(foyerLight(finish('Gallery pigment '+i,col,.019,.79,glow))));
  const z=innerWall+.155,w=4.33,h=2.404,mid=y+1.797;
  box(m.copper,0,mid,z-.068,w+.049,h+.051,.122);
  const xs=[-1,-.731,-.52,-.412,-.294,-.093,.169,.423,.663,.863,1];
  const ys=[-1,-.743,-.418,-.087,.096,.391,.749,1];
  for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++) {
    const l=xs[i]*w/2,r=xs[i+1]*w/2,lo=mid+ys[j]*h/2,hi=mid+ys[j+1]*h/2;
    const v=f((l+r)/2,(lo+hi)/2,z+.008);
    const corners=[f(l,lo,z),f(r,lo,z),f(r,hi,z),f(l,hi,z)];
    const rim=i===0||i===xs.length-2;
    const band=i===2||i===3;
    for(let n=0;n<4;n++) {
      let tint=(n+i+j)%2?3:2;
      if(rim&&(n===1||n===3))tint=n===(i===0?3:1)?0:1;
      if(band&&n===(i===2?1:3))tint=4;
      if((j===0||j===6)&&n%2===0)tint=1;
      dyes[tint].triangle(corners[n],corners[(n+1)%4],v);
    }
  }
  for(const m of dyes)m.flush();
}

export function amberLobby(k:MediaPortKit,f:Face,span:number,font:Font){
  const {m,finish,batch,strip}=k,{box,rect,wall}=equipment(k,f);
  const [h,,top]=levels,r=span*.5,half=2.863;
  const lining=batch(foyerLight(finish('Warm limestone',0xe0d4be,.053,.616,.242)));
  const spots=batch(foyerLight(finish('Square fixtures',0xfff3de,.02,.353,.885)));
  const enamel=batch(foyerLight(finish('Tangerine enamel',0xc86a2c,.248,.277,.313)));
  const opal=batch(foyerLight(finish('Translucent opal',0xeeeae0,.071,.519,.359)));
  const bronze=batch(foyerLight(finish('Anodised amber',0xb77039,.55,.292,.153)));
  // Inward-facing planes, so the wall behind the open door also reads
  // from inside the lobby without rendering overlapping sheets of glass.
  strip(opal,f,-hall,hall,y,h,innerWall);
  strip(m.copper,f,-hall,hall,y,y+.094,innerWall+.033);
  const depth=setBack-innerWall;
  rect(opal,0,setBack-depth/2,2*hall,depth,h,false);
  rect(lining,0,innerWall/2,2*hall,-innerWall,y+.019);
  hanging(k,f);
  box(m.sill,0,h-.078,(setBack+innerWall)/2,.092,.134,depth-.168);
  for(let j=-2;j<=2;j++){
    const u=j*1.845;
    box(m.sign,u,h-.027,innerWall+.511,1.626,.05,.107);
    if(j!==0)box(m.sign,u,h-.028,-3.367,1.407,.05,.068);
  }
  for(const s of [-1,1]){
    wall(lining,s*hall,s===1?setBack:innerWall,s===1?innerWall:setBack,y,h);
    const center=s*(hall+e)/2;
    box(opal,center,(h+y)/2,setBack+.087,hall-e,h-y,.155);
    box(enamel,s*(half+e)/2,(h+y)/2,setBack+.346,half-e,h-y,.357);
    box(bronze,s*(half+e)/2,y+.123,setBack+.542,half-e,.187,.039);
    strip(m.glass,f,Math.min(s*e,s*2.558),Math.max(s*e,s*2.558),y+.056,h-.22,-.107);
    for(const u of [s*e,s*2.558])box(m.copper,u,(h+y)/2,-.124,.041,h-y,.076);
    for(const v of [y+.049,h-.377])box(m.sill,s*(2.558+e)/2,v,-.112,2.558-e,.054,.068);
    box(enamel,s*(half-.167),(h+y)/2,-.063,.339,h-y,.612);
    box(m.copper,s*half,(h+y)/2,.081,.047,h-y,.357);
    const w=r-half,mid=s*(half+w/2);
    box(opal,mid,(h+y)*.5,-.129,w,h-y,.231);
    const n=Math.round(w/1.62);
    for(let i=1;i<n;i++)box(m.sill,s*(half+w*i/n),(h+y)/2,.004,.021,h-y,.042);
    for(const v of [y+.067,y+2.085,h-.049])box(m.sill,mid,v,.01,w,.022,.04);
    for(let i=0;i<3;i++){
      const u=s*(half+1.52+i*2.37);
      box(m.sign,u,h-.012,2.83,.094,.046,.094);
    }
    // Recessed lighting at either side of the lower canopy.
    box(m.dark,mid,h+.166,1.855,w,.322,3.89);
    box(m.sign,mid,h+.044,3.786,w,.047,.077);
  }
  box(m.base,3.725,y+1.646,.03,1.618,.47,.052);
  logo(k,f,font,3.725,y+1.744,.068,.968,spots);
  for(const j of [-1,1]){
    box(bronze,j*1.866,h-.249,-.087,1.34,.111,.027);
    box(opal,j*1.867,h-.197,.051,1.37,.022,.015);
    box(opal,j*1.19,y+1.286,-.044,.019,2.409,.018);
  }
  box(enamel,0,h+.119,1.691,half*2,.276,4.235);
  box(enamel,0,h-.111,-.099,half*2,.25,.647);
  box(m.copper,0,h-.049,.236,half*2,.081,.027);
  for(let i=0;i<8;i++)for(let j=0;j<4;j++){
    const u=(i-3.5)*.544,d=.718+j*.814;
    box(bronze,u,h-.053,d,.156,.065,.156);
    rect(spots,u,d,.103,.103,h-.087,false);
  }
  // Inset threshold, stone flags and the two frame outlines in the paving.
  rect(m.base,0,.305,4.496,1.059,y+.032);
  for(let i=-4;i<=4;i++)rect(m.sill,i*.486,.314,.006,.956,y+.034);
  rect(lining,0,2.555,5.166,3.411,y+.014);
  for(const s of [-1,1]) {
    rect(bronze,2.608*s,2.536,.069,3.549,y+.017);
    rect(m.base,1.118*s,2.537,.012,3.39,y+.019);
  }
  rect(bronze,0,4.317,5.29,.111,y+.016);
  box(m.dark,0,h+.26,1.846,span,.153,3.991);
  strip(m.reveal,f,-r,r,h+.104,top,-.021);
  const n=Math.round(span/1.444);
  for(let i=0;i<n;i++){
    const u=-r+i*span/n;
    const l=u+span/n;
    strip(m.glass,f,u,l,h+.34,top,.054);
    m.dark.strut(f(u,h+.34,.091),f(u,top,.091),.094);
    m.timber.strut(f(u+.082,h+.389),f(u+.082,top-.11),.146,4,.084);
  }
  for(const mat of [enamel,opal,bronze,lining,spots])mat.flush();
}

// A shallow mirror basin and a slatted soffit wrap around four supports
// on the arrival side. The central strip is open all the way to the sign.
export function poolCourt(k:MediaPortKit,f:Face,span:number,font:Font) {
  const {batch,finish,m,strip,slab}=k,{box,rect,wall}=equipment(k,f);
  const pool=batch(reflectivePool(finish('Water curtain',0x182630,.616,.318,.099)));
  const flagsMat=batch(foyerLight(finish('Grey paving',0xb5afa7,.145,.519,.166)));
  const grid=batch(foyerLight(finish('Graphite grille',0x57514d,.275,.658,.067)));
  const spots=batch(foyerLight(finish('Soffit spots',0xfef1d8,.028,.471,.79)));
  const porcelain=batch(foyerLight(finish('Sandstone lining',0xf3e9d3,.047,.651,.421)));
  const leaf=batch(foyerLight(finish('Jasmine',0x396330,.041,.759,.116)),true);
  const tip=batch(foyerLight(finish('Golden sedge',0x93a945,.022,.812,.139)),true);
  const [,h,top]=levels,r=span/2,depth=-endWall;
  const at=([x,z]:Point):Point=>planPoint(f,x,z);
  const flags=(plan:Plan,lo:number,hi:number)=>slab(m.dark,plan.map(at),lo,hi);
  rect(grid,0,.874-depth*.5,garden*2,depth+1.748,h,false);
  for(const s of [-1,1]){
    const half=(r-garden)/2,mid=(r+garden)/2*s;
    wall(m.timber,s*garden,s>0?0:endWall,s>0?endWall:0,y,h);
    const n=Math.max(1,Math.round(half*1.29));
    strip(m.shop,f,mid-half,mid+half,y,h,-.138,5,8,n,5);
    for(let i=0;i<=n;i++) {
      const u=mid-half+2*half*i/n;
      box(m.sill,u,(y+h)/2,-.007,.137,h-y,.309);
      if(i%3===1)box(m.sign,u,y+1.943,.157,.055,1.457,.034);
    }
    for(let j=0;j<4;j++){
      const u=(4.682+j*1.467)*s;
      box(m.copper,u,y+1.821,endWall+.114,.082,3.237,.29);
    }
  }
  box(m.reveal,0,(top+h)/2,0,span,top-h,.17);
  box(m.sill,0,h+.147,.081,2*garden,.283,3.467);
  const blades=Math.floor(span/.687);
  for(let j=0;j<=blades;j++) {
    const u=r-span*j/blades;
    m.rib.strut(f(u,h+.119,.197),f(u,top,.197),.485,4,.113);
  }
  wall(m.dark,-garden,1.724,0,h,h+.27);
  wall(m.dark,garden,0,1.724,h,h+.27);
  strip(porcelain,f,-garden,garden,y,h,endWall);
  strip(m.base,f,-garden,garden,y,y+.156,endWall+.03);
  // Limestone courses, side grille and the backlit opening off to the right.
  for(let j=0;j<9;j++) {
    const v=y+.227+j*.446;
    strip(m.sill,f,-6.03,5.912,v,v+.014,endWall+.009);
    for(let i=-3;i<=3;i++){
      const u=i*1.712+(j%2?.511:0);
      strip(m.sill,f,u,u+.013,v,Math.min(v+.446,h),endWall+.009);
    }
  }
  strip(m.reveal,f,-6.267,-3.756,y+.49,h-.254,endWall+.324);
  for(let j=0;j<=17;j++)box(porcelain,-6.27+j*.149,(y+h)/2+.117,endWall+.423,.067,h-y-.696,.165);
  strip(spots,f,3.471,7.342,y+.417,h-.254,endWall+.328);
  for(let j=0;j<=6;j++)box(m.sill,3.471+j*.645,(y+h)/2+.081,endWall+.366,.044,h-y-.628,.074);
  logo(k,f,font,-.22,y+2.956,endWall+.052,2.336,m.reveal);
  wordmark(k.g,f,font,'SHANGHAI  XUHUI  WEST  RIVERSIDE',[-.226,y+1.684,endWall+.053],
    4.23,.121,m.base.material,{spacing:.331,weight:0,curveSegments:2,depth:.022});
  // Keep the high-frequency ceiling lines in the material. Model the
  // widely spaced rails and the small recessed lights in the gaps.
  for(let i=-7;i<=7;i++){
    const u=i*1.413;
    m.base.strut(f(u,h-.028,endWall),f(u,h-.028,1.74),.041,4,.063);
    if(Math.abs(i)%2===1)for(let j=0;j<6;j++){
      const z=-.071-j*2.376;
      box(spots,u+.116,h-.035,z,.104,.068,.094);
    }
  }
  rect(flagsMat,0,-depth/2,garden*2,depth+.031,y+.015);
  for(let j=0;j<=9;j++)rect(m.sill,0,-j*1.337,garden*2,.013,y+.021);
  for(let j=-6;j<=6;j++)rect(m.sill,j*1.423,-depth/2,.014,depth,y+.022);
  for(const [n,bed] of gardens.entries()){
    const [u,z,w,d]=bed;
    const xz=at([u,z]);
    const outer=poolContour(bed),inner=poolContour(bed,.958);
    const top=y+.337-.078*(n%2);
    flags(outer,y,top);
    k.cap(pool,inner.map(at),inner.map(()=>top+.016));
    const island=poolContour(bed,.386);
    flags(island,top+.019,top+.155);
    k.drum(porcelain,xz,top+.124,h+.039,.558,20);
    k.drum(m.dark,xz,top+.153,top+.224,.61,20);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12+n;
      const x=Math.cos(a),v=Math.sin(a),dx=x*w*.31,dz=v*d*.31;
      const height=.47+.36*Math.sin(4.82*i+n);
      for(const sign of [-1,1]){
        const base=f(u+dx,top+.142,z+dz);
        const mid=f(u+dx+.197*x-.061*v*sign,top+.267+height*.842,z+dz+.157*v+x*.061*sign);
        const end=f(u+dx+.354*x+.154*v*sign,top+.16+height,z+dz+.391*v-.154*x*sign);
        const last=f(u+dx+.514*x+.189*v*sign,top+.036+height*.963,z+dz+.416*v-.211*x*sign);
        const blade=i%3?leaf:tip;
        blade.triangle(base,mid,end);
        blade.triangle(mid,last,end);
      }
      if(i%3===1)continue;
      const reach=2.78+.859*Math.sin(10.451*i+n);
      const point=(t:number)=>{
        const r=.718+.089*Math.sin(6.112*t+n+i),theta=a+t*.521+.09*Math.sin(t*12.72+i);
        return f(u+r*Math.cos(theta),h-reach*t,z+r*Math.sin(theta));
      };
      let prev=point(0);
      for(let j=1;j<=16;j++){
        const t=j/16,s=j%2?1:-1;
        const p=point(t),[a,b,c]=p;
        leaf.strut(prev,p,.009);
        prev=p;
        const tilt=1.14*i+6.874*j;
        const dx=.188*s*Math.cos(tilt),dz=.188*s*Math.sin(tilt),down=.108+.071*(1.+Math.sin(j*4.51+i));
        const blade=j%5?leaf:tip;
        const end:[number,number,number]=[a+dx,b-down,c+dz];
        blade.triangle(p,[a+.73*dx+.31*dz,b-.304*down,c+.718*dz-.32*dx],end);
        blade.triangle(p,end,[a+.61*dx-.35*dz,b-.57*down,c+.562*dz+.33*dx]);
      }
    }
    for(let i=0;i<9;i++){
      const a=i*Math.PI/4.5;
      rect(spots,u+.91*Math.cos(a),z+.87*Math.sin(a),.097,.111,h-.014,false);
    }
    for(let i=0;i<20;i++) {
      const a=i*Math.PI/10;
      const x=u+1.038*Math.cos(a),v=z+1.072*Math.sin(a);
      if((x-u)**2/(w*w)+(v-z)**2/(d*d)>.79)continue;
      m.glass.strut(f(x,h,v),f(x,top+.025,v),.017);
    }
  }
  for(const part of [pool,porcelain,leaf,tip,grid,flagsMat,spots])part.flush();
}
