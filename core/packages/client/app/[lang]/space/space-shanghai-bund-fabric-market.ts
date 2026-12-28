import { localFace, type Face } from './space-shanghai-block';
import { cuttingTable, sewingMachine, shadeCard, ties } from './space-shanghai-bund-fabric-counter';
import { doors, east, level, pi, postcardWall, shift, south, type Market } from './space-shanghai-bund-fabric-kit';
import { inscription } from './space-shanghai-bund-fabric-signs';
import { bolts, form, garments, hat, swatches } from './space-shanghai-bund-fabric-tailors';

const trades = {
  kelly: ['KELLY','167'],
  wuyue: ['WUYUE BESPOKE','256'],
  jack: ['JACK & CANDY','351'],
  milliner: ['HATS',''],
  silk: ['SILK',''],
  studio: ['TAILOR',''],
  shirts: ['SHIRTS',''],
};
type Trade = keyof typeof trades;

// Signs above secondary counters use a hanger or a dress silhouette. Only
// numbered shops with public references have a number on the light box.
function fascia(k:Market,f:Face,y:number,w:number,i:number,trade?:Trade) {
  const {m,facePanel,box,across}=k;
  const crest=i%3===0 ? m.wine : i%3===1 ? m.navy : m.ink;
  const dark=trade==='jack' || trade==='wuyue' || !trade && i%5===2;
  const paper=dark ? m.steel : m.box, ink=dark ? m.box : crest;
  facePanel(m.plaster,f,0,y+3.056,-.102,w,.468);
  box(m.steel,f,0,y+2.563,-.025,w-.021,.575,.198);
  facePanel(paper,f,0,y+2.56,.078,w-.084,.49);
  across(m.lamp,f,-w*.382,w*.382,y+2.258,-.033,.028);
  if (trade) {
    const [name,number]=trades[trade];
    inscription(k,ink,f,name,number ? -.294 : 0,y+2.565,.091,
      Math.min(w-(number ? .91 : .24),name.length*.19),.224);
    if (number) {
      facePanel(dark ? m.gold : m.wine,f,w*.5-.379,y+2.56,.087,.624,.466);
      inscription(k,dark ? m.ink : m.box,f,number,w*.5-.379,y+2.561,.101,.503,.183);
    }
    return;
  }
  const u=(i%3-1)*w*.19, p=(a:number,h:number)=>f(u+a,y+2.56+h,.089);
  if (i%2) {
    ink.quad(p(-.114,.15),p(.114,.15),p(.066,.032),p(-.066,.032));
    ink.quad(p(-.066,.017),p(.066,.017),p(.157,-.151),p(-.157,-.151));
    paper.triangle(f(u-.044,y+2.709,.095),f(u,y+2.638,.095),f(u+.044,y+2.709,.095));
  } else {
    for(const side of [-1,1]) {
      ink.quad(p(0,.051),p(side*.302,-.101),p(side*.296,-.13),p(0,.021));
    }
    facePanel(ink,f,u,y+2.442,.09,.594,.028);
    facePanel(ink,f,u,y+2.638,.089,.023,.084);
    facePanel(ink,f,u-.029,y+2.684,.09,.081,.019);
  }
  for(const side of [-1,1]){
    const a=side>0 ? u+.361 : -w/2+.16, b=side>0 ? w/2-.16 : u-.361;
    facePanel(ink,f,(a+b)/2,y+2.559,.087,b-a,.017);
  }
}

// A display rail fixed to the side partitions with a shelf above. The rows
// alternate between garments, folded fabric and upright books of samples.
function stock(k:Market,f:Face,y:number,width:number,depth:number,i:number,clothRoom:boolean) {
  const {m,cloth,box,facePanel}=k, left=-width*.5, right=width*.5, rear=-depth+.282;
  const coatRow=!clothRoom && i%5!==2;
  if (coatRow) {
    garments(k,f,0,y,rear,width-.033,i,5+i%3);
    box(m.wood,f,0,y+2.121,rear,width-.048,.067,.455);
  } else {
    for(let n=0;n<4;n++) {
      const h=y+.411+n*.463;
      box(m.wood,f,0,h,rear,width-.034,.058,.482);
      for(let j=0;j<7;j++) {
        const u=left+(j+.5)*width/7;
        const shade=(j+3*n+i)%7, top=.231+.038*((n+j)%4);
        const x=width/7-.049;
        facePanel(cloth[shade],f,u,h+.022+top/2,rear+.204,x,top);
        facePanel(cloth[(shade+2)%7],f,u,h+.078,rear+.206,x,.013);
        m.taupe.quad(f(u-x/2,h+.022+top,rear+.204),f(u+x/2,h+.022+top,rear+.204),
          f(u+x/2,h+.022+top,rear-.184),f(u-x/2,h+.022+top,rear-.184));
      }
    }
  }
  const a=i%2===0 ? left+.429 : right-.429;
  box(m.wood,f,a,y+.442,-.469,.786,.884,.759);
  box(m.ivory,f,a,y+.895,-.469,.803,.038,.79);
  const base=cloth[(i+2)%7];
  facePanel(base,f,a,y+.516,-.085,.59,.51);
  for (let n=0;n<3;n++) {
    const u=a-.011*n, d=-.386-.03*(n%2), w=.643-.074*n, h=y+.917+n*.052;
    cloth[(i+3*n)%7].quad(f(u-w/2,h,d+.17),f(u+w/2,h,d+.17),f(u+w/2,h+.048,d+.17),f(u-w/2,h+.048,d+.17));
    cloth[(i+3*n)%7].quad(f(u-w/2,h+.048,d+.17),f(u+w/2,h+.048,d+.17),
      f(u+w/2,h+.048,d-.188),f(u-w/2,h+.048,d-.188));
  }
  if (coatRow) {
    const side=shift(f,-a/Math.abs(a)*(width*.5-.3),-1.229);
    const rail:Face=(u,h,d=0)=>side(d*Math.sign(a),h,-u*Math.sign(a));
    garments(k,rail,0,y,0,1.832,i+3,5);
    for(const u of [-.911,.911]) k.up(m.steel,rail,u,y,y+1.934,0,.035);
  } else {
    // Closely packed rolls show a curved hem even at the ends of the row.
    for(let n=0;n<8;n++) {
      const u=-a*.69+(n-3.5)*.141,h=y+1.142+.117*((n+2*i)%5),shade=cloth[(i+n*2)%7];
      const rim=(j:number,v:number)=>f(u+.069*Math.cos(j*pi/4),v,-.55+.069*Math.sin(j*pi/4));
      for(let j=0;j<4;j++) shade.quad(rim(j,y),rim(j+1,y),rim(j+1,h),rim(j,h));
      m.ivory.triangle(rim(0,h),rim(2,h),rim(4,h));
      m.ivory.triangle(rim(4,h),rim(6,h),rim(0,h));
    }
  }
}

function featured(k:Market,f:Face,y:number,w:number,depth:number,i:number,shop:Trade) {
  const {m,cloth,box,across,facePanel}=k, rear=-depth+.303;
  function mounted(side:number,offset:number):Face {
    return (u,h,d=0)=>f(side*(w*.5-d),h,offset+side*u);
  }
  if(trades[shop][1] || shop==='silk') {
    // Track heads hang behind the shop fascia. A fitting chart and sample
    // book turn onto the side returns instead of flattening the back wall.
    across(m.steel,f,-w*.5,w*.5,y+2.49,-.659,.046);
    for(const s of [-1,1]) {
      const u=w*.298*s;
      k.up(m.steel,f,u,y+2.265,y+2.509,-.659,.032);
      box(m.steel,f,u,y+2.228,-.659,.162,.166,.173);
      box(m.lamp,f,u,y+2.127,-.659,.151,.036,.164);
    }
    const p=mounted(1,-depth*.556);
    box(m.wood,p,0,y+1.611,.031,1.059,1.33,.062);
    facePanel(m.ivory,p,0,y+1.611,.065,.994,1.272);
    const template=cloth[(i+1)%7];
    const point=(u:number,v:number)=>p(u,y+v,.071);
    template.quad(point(-.316,1.359),point(-.266,1.721),point(-.051,1.745),point(-.025,1.3));
    template.quad(point(-.266,1.721),point(-.351,1.984),point(-.117,2.051),point(-.051,1.745));
    m.taupe.triangle(point(.038,1.313),point(.026,2.051),point(.155,1.899));
    m.taupe.quad(point(.195,1.351),point(.21,1.94),point(.397,1.976),point(.346,1.323));
    for(let n=0;n<5;n++) facePanel(cloth[(n+i)%7],p,(n-2)*.163,y+1.133,.074,.134,.147);
    if(shop!=='silk')shadeCard(k,mounted(-1,-depth*.522),0,y+.186,.027,i);
  }
  const rearRail=()=> {
    garments(k,f,0,y,rear,w,i,7,true);
    box(m.steel,f,0,y+2.009,rear,w-.002,.042,.489);
    across(m.lamp,f,-w*.39,w*.39,y+1.956,rear+.226,.036);
  };
  function raised(b:number,style:number,x:number,d:number) {
    box(m.wood,f,x,y+.045,d,.619,.09,.506);
    form(k,f,x,y+.09,d,style,cloth[b]);
  }
  switch(shop) {
    case 'kelly':
      rearRail();
      // The photographed small shop has the qipao on the right, shirts at
      // the back and the more formal menswear clustered to the left.
      raised(6,0,-1.102,-.408);
      raised(5,1,-.46,-.924);
      raised(2,2,1.108,-.341);
      ties(k,f,.92,y,-1.63,i,m.wood);
      box(m.wood,f,-1.023,y+.452,-1.78,.979,.904,.659);
      swatches(k,f,-1.02,y+.905,-1.78,i);
      break;
    case 'wuyue':
      rearRail();
      raised(1,0,-1.281,-.425);
      raised(5,0,-.63,-1.14);
      cuttingTable(k,f,.943,y,-.528);
      ties(k,f,1.408,y,-1.52,3,m.steel);
      break;
    case 'jack':
      // Pinboard behind four suits in contrasting cuts. Abstract paper
      // prints evoke the photograph wall without using visitors' likenesses.
      box(m.wood,f,0,y+1.53,rear,w-.104,1.546,.071);
      for(let n=0;n<27;n++) {
        const a=(n%9-4)*.342,v=y+1.096+.424*Math.floor(n/9),t=.12*Math.cos(2.328*n);
        const paper:Face=(u,h,d=0)=>f(a+u*Math.cos(t)-h*Math.sin(t),v+u*Math.sin(t)+h*Math.cos(t),rear+.052+d);
        facePanel(m.ivory,paper,0,0,0,.31,.366);
        facePanel(cloth[(n+1)%7],paper,0,.019,.005,.265,.278);
        facePanel(m.taupe,paper,-.048,-.025,.01,.091,.168);
        facePanel(m.ink,paper,.05,-.036,.01,.072,.136);
      }
      raised(5,0,-1.338,-.53);
      raised(1,1,-.635,-1.16);
      raised(0,0,.573,-1.107);
      raised(6,0,1.29,-.42);
      sewingMachine(k,f,-.977,y,-2.137);
      break;
    case 'milliner':
      rearRail();
      for (const side of [-1,1]) {
        const x=side*(w*.5-.514);
        box(m.steel,f,x,y+.917,-.706,.82,1.834,.054);
        for (let n=0;n<4;n++) {
          const v=y+.392+.417*n;
          box(m.wood,f,x,v,-.488,.858,.042,.401);
          for(const j of [-1,1]) hat(k,f,x+j*.211,v+.021,-.478,cloth[(2*n+j+3+side)%7]);
        }
      }
      break;
    case 'silk':
      for(const side of [-1,1]) {
        bolts(k,f,side*.993,y,-.375,7,i+(side+1)*2);
        bolts(k,f,side*.993,y,-1.021,7,i+(side+1)*2+3);
        shadeCard(k,f,side*.789,y,-depth+.032,i+side+2);
        // Hung scarves fold under a horizontal rail. Give each panel its
        // own selvedge, a contrasting band and an uneven fringe.
        const g=mounted(side,-2.224);
        across(m.gold,g,-.804,.804,y+2.301,.134,.031);
        for(const u of [-.794,.794]) m.steel.strut(g(u,y+2.301),g(u,y+2.301,.145),.019);
        for(let n=0;n<4;n++) {
          const x=(n-1.5)*.389, b=cloth[(i+side+3*n)%7];
          const l=x-.18,r=x+.18, hem=y+.382+.155*((n+1)%3);
          const at=(u:number,v:number)=>g(u,v,.146+.05*(1-(v-hem)/(y+2.297-hem)));
          b.quad(at(l,hem),at(r,hem),at(r,y+2.297),at(l,y+2.297));
          facePanel(m.gold,g,x,hem+.079,.201,.357,.018);
          for(let j=0;j<7;j++) {
            const a=l+j*.052;
            b.triangle(at(a,hem),at(a+.049,hem),at(a+.024,hem-.103-.013*(j%2)));
          }
        }
      }
      break;
    case 'studio':
      rearRail();
      sewingMachine(k,f,-1.02,y,-.693);
      cuttingTable(k,f,.774,y,-1.221);
      break;
    case 'shirts':
      rearRail();
      raised(0,1,-1.026,-.587);
      ties(k,f,-.496,y,-1.492,3,m.steel);
      ties(k,f,1.094,y,-.52,1,m.taupe);
      break;
  }
}

function row(k:Market,floor:number,left:number,right:number,z:number,back:number,n:number,
  offset:number,shops:Record<number,Trade>={}) {
  const {m,facePanel,up}=k, y=level[floor], depth=Math.abs(z-back);
  const f=z>back ? localFace(left,z,0) : localFace(right,z,pi), w=(right-left)/n;
  facePanel(m.plaster,f,(right-left)/2,y+1.645,-depth,right-left,3.29);
  for (let j=0;j<=n;j++) {
    const u=j*w;
    m.plaster.quad(f(u,y),f(u,y,-depth),f(u,y+3.29,-depth),f(u,y+3.29));
    up(m.steel,f,u,y,y+3.29,.002,.067);
    if(j===n) break;
    const p=shift(f,u+.5*w);
    fascia(k,p,y,w,j+offset,shops[j]);
    if(shops[j]) featured(k,p,y,w,depth,j+offset,shops[j]);
    else stock(k,p,y,w,depth,j+offset,floor===2);
  }
}

// Glazed street bays have their own lit reveals and window dressing. Neither
// of the two through doors has a plane or a back panel across the opening.
function windows(k:Market,f:Face,entry:number,total:number,count:[number,number]) {
  const {m,cloth,facePanel,box,across}=k, y=level[0];
  let id=f===south ? 0 : 14;
  for(const [lo,hi,n,dir] of [[0,entry-2.59,count[0],1],[entry+2.59,total,count[1],-1]]) {
    const pitch=(hi-lo)/n;
    const side=dir===1 ? hi : lo, between=side+dir*.98;
    facePanel(m.taupe,f,(lo+hi)/2,y+1.645,-2.739,hi-lo,3.29);
    facePanel(m.steel,f,side+dir*.49,y+1.645,-1.415,.981,3.29);
    m.wood.quad(f(between,y,-1.414),f(between,y,-3.401),f(between,y+3.29,-3.401),f(between,y+3.29,-1.414));
    for(let i=0;i<=n;i++) {
      const a=lo+pitch*i;
      if (!(a===0 && f===south || i===n && f===east && hi===total)) {
        m.wood.quad(f(a,y),f(a,y,-2.741),f(a,y+3.29,-2.741),f(a,y+3.29));
      }
      if(i===n)break;
      const u=a+pitch*.5;
      garments(k,f,u,y,-2.478,pitch-.129,id,5);
      box(m.wood,f,u,y+.071,-.574,pitch-.161,.142,.946);
      across(m.lamp,f,a+.169,a+pitch-.169,y+2.929,-.519,.064);
      if([5,8,10,11,12,15,16,17].includes(id)) {
        form(k,f,u-.488,y+.142,-.554,id%3,cloth[(id+1)%7]);
        form(k,f,u+.481,y+.142,-.597,(id+1)%3,cloth[(id+4)%7]);
      } else {
        box(m.wood,f,u,y+.47,-.615,.859,.656,.602);
        swatches(k,f,u,y+.798,-.615,id,4);
        for (const s of [-1,1]) {
          const v=u+s*pitch*.314;
          facePanel(cloth[(id+2+s)%7],f,v,y+1.24,-.67,.473,1.672);
          facePanel(m.gold,f,v,y+1.24,-.666,.461,.016);
          k.up(m.steel,f,v,y+.144,y+2.203,-.701,.041);
          across(m.gold,f,v-.284,v+.284,y+2.09,-.671,.031);
        }
      }
      id++;
    }
  }
  const upper=f===south ? 38.52 : 58.83;
  const d=upper-(f===south ? 40.6 : 61);
  for (const side of [-1,1]) box(m.steel,f,entry+1.586*side,y+1.645,d,.083,3.29,.136);
  across(m.lamp,f,entry-.897,entry+.897,y+3.061,d,.057);
}

export function market(k:Market) {
  const {m,facePanel}=k, y=level[0];
  for (const j of [0,1,2]) {
    const height=level[j];
    row(k,j,24,34,21.1,17.68,3,j*6+3,j===0 ? {2:'milliner'} : {});
    row(k,j,47.92,57.6,21.1,17.68,3,j*4+2,j===0 ? {0:'kelly'} : {});
    const wall=j===1 ? postcardWall : 47.92;
    for (const [x,s] of [[34,-1],[wall,1]]) {
      facePanel(m.plaster,localFace(x,16.37,s*pi/2),0,height+1.645,0,2.62,3.29);
    }
    facePanel(m.wood,localFace(24,22.59,-pi/2),0,height+1.645,0,2.98,3.29);
    if (j!==0) {
      facePanel(m.wood,localFace(57.6,22.59,pi/2),0,height+1.645,0,2.98,3.29);
      row(k,j,24,57.6,24.08,27.74,9,j*9+2,j===1 ? {4:'wuyue'} : {3:'silk'});
    }
    if (j<2) facePanel(m.plaster,localFace(34,15.06,0),(wall-34)/2,height+1.645,0,wall-34,3.29);
    else row(k,2,34,47.92,15.06,11.64,4,13,{2:'jack'});
  }
  // Two internal cross aisles and the southern approach lead to the same
  // escalator bank as the east entrance. The other rows close at end units.
  for (const [a,b,n] of [[24,37.77,4],[41.03,57.6,5]]) {
    row(k,0,a,b,24.08,27.78,n,n+7,a===24 ? {0:'shirts'} : {});
    row(k,0,a,b,31.55,27.84,n,n*2,a===24 ? {} : {0:'studio'});
    row(k,0,a,b,34.54,37.74,n,n*3);
  }
  for(const [x,s] of [[37.77,-1],[41.03,1]]) {
    const f=localFace(x,27.814,s*pi/2);
    for (const u of [-1.826,1.826]) shadeCard(k,f,u,y,.031,s+3+(u>0?1:0));
    facePanel(m.wood,f,0,y+1.645,0,.061,3.29);
  }
  for(const x of [24,57.6]) facePanel(m.wood,localFace(x,33.045,pi/2),0,y+1.645,0,2.99,3.29);
  windows(k,south,doors.south,51.2,[11,3]);
  windows(k,east,doors.east,30.8,[2,7]);
}
