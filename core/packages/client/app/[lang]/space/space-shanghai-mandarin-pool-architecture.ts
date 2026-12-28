import { both, pi } from './space-bund-regent-interiors-kit';
import { type Pool, axis, end, south, north, high, left, right, header }
  from './space-shanghai-mandarin-pool-kit';

// Fold the wavering vein at paired slab joints. The same bookmatched stone
// appears behind the timepiece at the opposite end, on a much narrower bay.
export function bookmatch(k:Pool,w:number,h:number,n:number) {
  const {m,box,wall,patch}=k;
  wall(m.amber,-w*.5,w*.5,0,0,h,true,.41);
  const step=w/n;
  for(let j=0;j<n;j++){
    const x=(j-n*.5)*step;
    if(j)box(m.deck,x,h/2,.004,.012,h,.009);
    for(let r=0;r<3;r++) {
      for (const [i,offset,thickness] of [[0,.025,.012],[1,.088,.04],[2,.415,.018],[3,.788,.037]]){
        const mat=i===0||i===3?m.deck:m.shell;
        patch(mat,10,1,(u,v)=>{
          const t=j%2?1-u:u;
          const line=.78*t+.042*Math.sin(14*t+r)-.015*Math.sin(31*t);
          const lean=offset+line*(r%2?-.62:.72);
          const y=(r+.04+.94*(.5+.41*Math.sin(2.96*lean-1.32)))*h/3;
          return [x+step*u,y+v*thickness*(.76+.35*Math.sin(18*t+i)),.007+i*.0016];
        });
      }
    }
  }
  for (let j=1;j<3;j++)box(m.deck,0,j*h/3,.015,w,.009,.012);
  box(m.bronze,0,.041,.016,w,.082,.032);
  box(m.glow,0,h-.035,.012,w,.048,.025);
}

const ax=5.16,bx=32.19,az=axis-4.47,bz=axis+4.47;
const dx=(bx-ax)/10,dz=(bz-az)/3;
function coffer(k:Pool,i:number,j:number) {
  const {m,box,wall,plane,place}=k;
  const deep=(i+j)%2===1;
  const y=deep?3.912:3.704;
  const w=dx-.154,d=dz-.166;
  // White diffusers alternate with darker amber panels. The fine brass bars
  // subdivide each pane without reaching through to the neighbouring bay.
  const stone=(i+2*j)%4===1 || (j===1&&i%4===2);
  k.tone(stone?1.23:1.46,()=>plane(stone?m.amber:m.frost,-w/2,-d/2,w/2,d/2,y,false,.58));
  for (const s of both) {
    box(m.bronze,0,y-.019,s*d/6,w,.041,.021);
    box(m.bronze,s*w/6,y-.021,0,.021,.042,d);
    box(m.brass,0,y-.034,s*(d*.5-.024),w,.068,.048);
    box(m.brass,s*(w*.5-.023),y-.034,0,.046,.068,d-.103);
    wall(m.deck,-w*.5,w*.5,s*d*.5,high,y,s<0,1.32);
    place(s*w*.5,0,0,s*pi/2,()=>wall(m.deck,-d*.5,d*.5,0,high,y,true,1.43));
    box(m.glow,0,high+.107,s*(d*.5-.02),w-.017,.043,.026);
    box(m.brass,s*(w*.5-.024),high+.079,0,.048,.095,d-.062);
  }
}
function ceiling(k:Pool) {
  const {m,box,spot,plane,place}=k;
  plane(m.shell,0,south,ax,north,high,false);
  plane(m.shell,bx,south,end,north,high,false);
  plane(m.shell,ax,south,bx,az,high,false);
  plane(m.shell,ax,bz,bx,north,high,false);
  for(let i=0;i<=10;i++){
    const x=ax+dx*i;
    box(m.walnut,x,high-.014,axis,.154,.103,bz-az+.166);
    box(m.brass,x,high-.066,axis,.027,.011,bz-az+.133);
    if (i===10)continue;
    for(let j=0;j<=3;j++){
      const z=az+dz*j;
      box(m.walnut,x+dx/2,high-.012,z,dx-.152,.102,.166);
      box(m.brass,x+dx/2,high-.064,z,dx-.149,.009,.032);
      if(j<3)place(x+dx/2,0,z+dz/2,0,()=>coffer(k,i,j));
    }
    for (const z of [south+.808,north-.938,north-2.426])spot(x+dx*.5,high,z,.076);
  }
  for (const z of [south+.34,north-.42]){
    box(m.bronze,(ax+bx)/2,high-.023,z,bx-ax,.043,.182);
    for(let i=0;i<4;i++)box(m.dark,(ax+bx)/2,high-.05,z+(i-1.5)*.039,bx-ax-.03,.013,.023);
    for(let i=0;i<22;i++)box(m.brass,ax+.68+i*1.215,high-.061,z,.021,.016,.17);
  }
  for (const x of [.735,3.772,32.931]) for(let j=-3;j<=3;j++) spot(x,high,axis+j*1.77,.074);
}

// Rough-cut blocks and backlit lower screens on the sunbed side.
function panels(k:Pool) {
  const {m,box,wall,patch}=k;
  const pitch=end/11;
  wall(m.shell,0,end,0,0,high);
  for(let i=0;i<11;i++) {
    const x=(i+.5)*pitch;
    box(m.deck,x,.91,.062,pitch-.25,1.82,.127);
    box(m.glow,x,.948,.134,pitch-.357,1.59,.022);
    for(const s of both) {
      box(m.brass,x+s*(pitch*.5-.121),.918,.122,.043,1.836,.135);
      box(m.walnut,x,.943+s*.81,.137,pitch-.224,.054,.106);
    }
    // Small diamond grille strips are flush with the light diffuser.
    for(let j=-6;j<=6;j++)for(const s of both) {
      const half=pitch*.5-.182,o=.272*j;
      const a=Math.max(-.77,(-half-o)/.486),b=Math.min(.77,(half-o)/.486);
      if(a>=b) continue;
      patch(m.bronze,1,1,(u,v)=>{
        const h=a+(b-a)*v;
        return [x+o+.486*h+(u-.5)*.039,.944+s*h,.15+.003*s];
      },s<0);
    }
    for(let r=0;r<7;r++) {
      const len=pitch-.147;
      const p=.27+.453*(.5+.5*Math.sin(i*1.93+r*3.83));
      const y=1.854+.193*r;
      const depth=.043+.018*Math.cos(i*11.56+r*6.95);
      box(m.shell,x+len*(p-1)/2,y+.093,depth*.5,len*p-.008,.183,depth);
      box(m.shell,x+len*p/2,y+.093,depth*.547,len*(1-p)-.007,.183,depth*1.094);
    }
    box(m.brass,x,1.808,.085,pitch-.124,.057,.182);
    box(m.glow,x,3.218,.052,pitch-.156,.035,.03);
  }
  for(let i=0;i<=11;i++) {
    const x=i*pitch;
    box(m.shell,x,high/2,.131,.142,high,.263);
    box(m.brass,x,high/2,.266,.018,high-.021,.014);
  }
}
function gallery(k:Pool) {
  const {m,box,wall}=k;
  const wing=(a:number,b:number,open:boolean,count:number)=>{
    if (open) {
      box(m.frost,(a+b)/2,header/2,-.072,b-a,header,.13);
      box(m.walnut,(a+b)/2,header+.003,-.044,b-a,.109,.17);
    } else wall(m.amber,a,b,0,0,header);
    const d=(b-a)/count;
    for(let i=0;i<count;i++) {
      const x=a+(i+.5)*d;
      box(m.brass,x,header/2,.089,.047,header,.16);
      box(m.bronze,x+.017,header/2,.174,.025,header,.016);
    }
    box(m.walnut,(a+b)/2,.089,.094,b-a,.178,.221);
    box(m.glow,(a+b)/2,header-.077,.079,b-a,.054,.139);
  };
  wing(0,10,false,41);
  wing(10,15.96,true,23);
  wing(23.35,27.55,true,16);
  wing(27.55,end,false,24);
  box(m.shell,end/2,(high+header)/2,-.033,end,high-header,.172);
  box(m.brass,end/2,header-.028,.054,end,.076,.125);
  for (const x of [.126,3.861,6.92,10,12.918,15.96,left,right,23.35,25.52,27.55,30.49,33.31]){
    box(m.amber,x,high/2,.006,.231,high,.42);
    box(m.brass,x,header-.021,.013,.253,.122,.433);
    box(m.bronze,x,.07,.013,.254,.14,.436);
  }
}
export function architecture(k:Pool) {
  ceiling(k);
  k.place(end,0,axis+.835,pi/2,()=>bookmatch(k,north-south,high,8));
  // Positive local Z faces the central pool. The short return at the far end
  // hides the soffit line behind the illuminated north wall.
  k.place(end,0,north,pi,()=>panels(k));
  k.place(0,0,south,0,()=>gallery(k));
}
