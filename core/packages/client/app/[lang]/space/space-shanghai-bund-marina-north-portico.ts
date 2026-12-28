import { length, localFace, type Face, type Plan } from './space-shanghai-block';
import { axis, box, east, plaza, portal, rear, skin, stairHead as head, street, west,
  type Site } from './space-shanghai-bund-marina-north-kit';

const soffitW=west.levels[0]-1.302;
const soffitE=east.levels[0]-1.245;
const coreL=19.04, coreR=45.16;

// Glazing in the two private ground-floor bays follows the chamfers in
// the plaza plan. Their closed doors are separate from the atrium opening.
function bay({m}: Site, plan:Plan, ceiling:number, door:number) {
  for(let i=0;i<plan.length-1;i++){
    const a=plan[i], b=plan[i+1], span=length(a,b);
    const f=localFace(...a,Math.atan2(b[1]-a[1],b[0]-a[0]));
    const n=Math.max(1,Math.round(span/1.46));
    skin(m.entry,f,0,span,plaza+.042,ceiling,.001,17*i,19,n);
    for(const h of [plaza+.139,plaza+3.187,ceiling-.16])
      box(m.charcoal,0,span,h-.06,h+.06,-.078,.093,f,'rails');
    for(let j=0;j<n;j++) {
      const x=span*j/n;
      box(m.silver,x-.049,x+.049,plaza,ceiling,-.092,.082,f,'posts');
    }
    box(m.stone,0,span,plaza-.019,plaza+.117,-.08,.097,f,'rails');
    if (i===door) {
      const x=span/2;
      const y=plaza+2.933;
      for(const u of [x-1.329,x,x+1.329]) {
        box(m.nickel,u-.051,u+.051,plaza+.014,y,.088,.205,f);
      }
      box(m.nickel,x-1.376,x+1.376,y,y+.111,.09,.219,f);
      box(m.charcoal,x-1.399,x+1.399,y+.116,y+.226,.082,.181,f);
      for(const d of [-1,1]) {
        const u=x+.162*d;
        m.nickel.chain([f(u,plaza+.818,.146),f(u,plaza+.818,.328),
          f(u,plaza+1.724,.328),f(u,plaza+1.724,.146)],.036,6);
      }
    }
  }
}

function pilotis({m,column}:Site) {
  const col=(x:number,z:number,top:number,r:number)=>{
    column(m.nickel,x,z,plaza+.147,top-.102,r,20);
    column(m.charcoal,x,z,plaza+.118,plaza+.147,r-.049);
    column(m.stone,x,z,plaza-.009,plaza+.118,r+.037);
    column(m.silver,x,z,top-.102,top+.01,r+.063,20);
    for(const y of [plaza+1.244,plaza+2.662,top-.544])
      column(m.steel,x,z,y-.009,y+.009,r+.006,20);
  };
  for(const x of [2.02,11.09,17.98,25.02]) col(x,-2.334,soffitW,.476);
  for(const x of [38.12,45.02,52.16,61.38]) col(x,3.583,soffitE,.546);
  col(1.572,-11.77,soffitW,.476);
  col(38.12,-4.132,soffitE,.526);
  // The inner pair of columns tracks the two atrium side walls.
  for(const z of [-18.86,-27.89]) {
    col(25.02,z,soffitW,.444);
    col(38.12,z,soffitE,.481);
  }
  for(const z of [-4.32,-13.35,-22.38]) col(63.47,z,soffitE,.511);
  // Downlights sit in dark cutouts, between the panel joints.
  const lamps=(top:number,z:number,left:number,right:number,n:number)=>{
    for(let i=0;i<n;i++) {
      const x=left+(right-left)*(i+.5)/n;
      column(m.charcoal,x,z,top-.035,top+.011,.127,10);
      column(m.lamp,x,z,top-.048,top-.033,.086,10);
    }
  };
  for(const z of [-1.14,-4.94,-8.31]) lamps(soffitW,z,.15,26.84,10);
  for(const z of [6.29,2.22,.64]) lamps(soffitE,z,36.94,64.04,10);
  for(let i=0;i<8;i++) lamps(soffitE,-2.22-i*3.64,62.95,64.86,1);
}

// Two circular doors are drawn at the marina entrance on the plaza
// plan. The drum has curved fixed sides and four leaves at rest. Keep
// the straight passage between the drums open in the walking scene.
function revolving({m,column}:Site,f:Face,side:number,floor:number,head:number) {
  const u=side*2.699, r=1.128;
  const [x,,z]=f(u,0);
  const lo=floor+.023, high=head-.16;
  column(m.stone,x,z,floor-.012,lo,r+.029,28);
  column(m.nickel,x,z,high,head+.021,r+.071,28);
  column(m.charcoal,x,z,high-.025,high+.012,r+.043,28);
  column(m.nickel,x,z,lo-.005,high,.083,12);
  const pt=(ang:number,y:number,radius=r)=>f(u+radius*Math.cos(ang),y,radius*Math.sin(ang));
  for(const base of [0,Math.PI]) {
    const arc=Math.PI*.254, n=8;
    for(let k=0;k<n;k++) {
      const a=base-arc+2*arc*k/n, b=a+2*arc/n;
      m.clear.quad(pt(a,lo),pt(a,high),pt(b,high),pt(b,lo));
      for(const y of [lo+.053,lo+1.048,high-.063]) {
        m.nickel.strut(pt(a,y),pt(b,y),y===lo+1.048?.032:.081,4);
      }
    }
    for(const a of [base-arc,base,base+arc])
      m.nickel.strut(pt(a,lo),pt(a,high),.036,6);
  }
  for(let j=0;j<4;j++) {
    const a=j*Math.PI/2+Math.PI*.24;
    const end=r-.082;
    m.clear.quad(pt(a,lo+.048,.056),pt(a,high-.06,.056),pt(a,high-.06,end),pt(a,lo+.048,end));
    for(const y of [lo+.092,lo+1.044,high-.082])
      m.silver.strut(pt(a,y,.075),pt(a,y,end),.052);
    m.nickel.strut(pt(a,lo+.063,end),pt(a,high-.061,end),.057);
  }
}

// Fold the central leaves back to the jambs. No plate spans the path.
function entrance(site: Site, f:Face, floor:number, end:number, width:number) {
  const {m}=site;
  const head=floor+3.112;
  const edge=width/2;
  for (const sign of [-1,1]) {
    const range=(a:number,b:number):[number,number]=>sign===1?[a,b]:[-b,-a];
    const u=sign*1.521;
    const [a,b]=range(1.521,edge);
    const onQuay=floor===plaza;
    if(onQuay) {
      revolving(site,f,sign,floor,head);
    } else {
      skin(m.clear,f,a,b,floor+.026,head+.015,0);
      for(const h of [floor+.073,floor+1.14,head-.058])
        box(h===floor+1.14?m.silver:m.nickel,a,b,h-.026,h+.032,-.033,.049,f,'rails');
    }
    for(const v of onQuay?[1.521,edge-.063]:[1.521,2.722,edge-.063]) {
      const [lo,hi]=range(v-.058,v+.058);
      box(m.nickel,lo,hi,floor,head+.081,-.11,.108,f,'posts');
    }
    // Narrow metal stiles at the door leaf, jamb, top and bottom shoes.
    const moving:Face=(x,y,d=0)=>f(u+sign*(d-.111*x),y,.093-x);
    skin(m.clear,moving,0,1.361,floor+.07,head-.059,.007);
    for(const v of [0,1.36]) box(m.nickel,v-.034,v+.034,floor+.019,head-.012,-.034,.034,moving);
    for(const h of [floor+.067,head-.065])
      box(m.nickel,.029,1.332,h-.046,h+.046,-.032,.032,moving,'rails');
    const handle=(v:number,z:number)=>moving(1.179,floor+v,z);
    m.steel.chain([handle(.712,0),handle(.712,-.131),handle(1.766,-.131),handle(1.766,0)],.043,8);
  }
  box(m.nickel,-edge,edge,head,head+.181,-.139,.142,f);
  box(m.charcoal,-2.95,2.95,head+.185,head+.272,.074,.19,f);
  box(m.lamp,-2.76,2.76,head-.022,head+.012,-.108,-.052,f);
  skin(m.clear,f,-edge,edge,head+.159,end,-.018);
  for(const x of [-edge+.04,-2.681,-1.373,0,1.373,2.681,edge-.04])
    box(m.silver,x-.036,x+.036,head+.167,end,-.083,.083,f,'posts');
  box(m.stone,-1.53,1.53,floor-.014,floor+.012,-.38,.389,f);
  for(let j=0;j<9;j++) {
    const d=-.304+.074*j;
    box(m.nickel,-1.498,1.498,floor+.011,floor+.017,d,d+.018,f,'rails');
  }
}

function lifts({m}:Site, f:Face, z0:number, z1:number, top:number) {
  const gap=(z1-z0)/2;
  for(let j=0;j<2;j++) {
    const mid=z0+(j+.5)*gap, lo=mid-1.063, hi=mid+1.063;
    box(m.stone,lo-.17,hi+.17,plaza,plaza+2.97,.002,.169,f);
    for (const side of [-1,1]) {
      const x=mid+side*1.033;
      box(m.nickel,x-.056,x+.056,plaza+.01,plaza+2.82,.168,.382,f);
      const v=mid+side*.49;
      box(m.steel,v-.483,v+.483,plaza+.012,plaza+2.742,.167,.214,f);
      box(m.silver,v-.017,v+.017,plaza+.039,plaza+2.735,.211,.221,f);
    }
    box(m.nickel,lo-.028,hi+.028,plaza+2.795,plaza+2.873,.157,.382,f);
    box(m.charcoal,mid-.231,mid+.231,plaza+2.991,plaza+3.146,.132,.239,f);
    box(m.lamp,mid-.047,mid+.047,plaza+3.068,plaza+3.085,.239,.244,f);
    box(m.lamp,lo+.028,hi-.028,top-.032,top-.011,.988,1.079,f);
  }
  const x=z0+gap;
  box(m.nickel,x-.096,x+.096,plaza+.83,plaza+1.56,.01,.145,f);
  for(const y of [1.11,1.336]) box(m.charcoal,x-.046,x+.046,plaza+y-.046,plaza+y+.046,.139,.152,f);
}

export function portico(site:Site) {
  const {m,floor}=site;
  pilotis(site);
  bay(site,[[coreL,rear+.43],[.68,rear+.43],[.68,-18.5],[7.83,-11.3],
    [15.28,-11.3],[17.62,-9.12],[coreL,-9.12],[coreL,portal]],soffitW,3);
  bay(site,[[coreR,portal],[coreR,-1.02],[57.68,-1.02],[62.4,-5.74],
    [62.4,rear+.43],[coreR,rear+.43]],soffitE,1);

  // The elevator banks face the glazed spine. Keep service rooms and
  // workspaces behind them closed. The lower entrance shares the steps.
  for (const left of [true,false]) {
    const x0=left?coreL:east.left, x1=left?west.right:coreR;
    const h=left?soffitW:soffitE;
    const x=left?coreL:coreR;
    const f=localFace(x,0,left?-Math.PI/2:Math.PI/2);
    const low=left?17.6:-26.56;
    box(m.marble,x-.104,x+.104,plaza-.01,h,rear+.19,portal);
    for(let j=0;j<13;j++) {
      const u=(left?1:-1)*(7.62+2.09*j);
      box(m.stone,u-.012,u+.012,plaza+.195,h-.046,.108,.119,f);
    }
    const u0=left?-portal:rear+.19, u1=left?-rear-.19:portal;
    // Recessed lighting under the ceiling and a continuous reveal above
    // the stone skirting. The central elevator surround sits in front.
    box(m.stone,u0,u1,plaza+.003,plaza+.158,.106,.136,f);
    box(m.steel,u0,u1,plaza+.159,plaza+.198,.108,.123,f);
    box(m.soffit,u0,u1,h-.136,h+.007,.101,.886,f);
    box(m.steel,u0,u1,h-.153,h-.134,.751,.884,f);
    box(m.lamp,u0+.09,u1-.09,h-.147,h-.129,.547,.677,f);
    lifts(site,f,low,low+8.96,h);
    const pane=(z:number,dir:number)=>{
      const l=localFace(dir===1?x0:x1,z,dir===1?0:Math.PI);
      const w=x1-x0;
      skin(m.clear,l,0,w,plaza,h,.014);
      const n=6;
      for(let i=0;i<=n;i++){
        const a=i*w/n;
        box(m.silver,a-.042,a+.042,plaza,h,-.067,.081,l,'posts');
      }
      for (const y of [plaza+.092,plaza+3.12,h-.12])
        box(m.silver,0,w,y-.053,y+.053,-.045,.084,l,'rails');
    };
    pane(portal,1);
    pane(rear+.19,-1);
    const limit=left?27.385:36.915;
    const a=left?x0+.1:limit, b=left?limit:x1-.1;
    floor([[a,rear+.2],[b,rear+.2],[b,portal],[a,portal]],plaza+.014,m.tile);
    const edge=left?west.right-1.37:east.left+1.37;
    box(m.stone,edge-.079,edge+.079,plaza+.01,plaza+.018,rear+.231,portal-.042);
    const outer=left?west.right-.19:east.left+.19;
    box(m.nickel,outer-.128,outer+.128,h-.106,h+.011,rear+.197,portal+.002);
    box(m.lamp,outer-.035,outer+.035,h-.117,h-.099,rear+.212,portal-.008);
    for(let j=0;j<8;j++) {
      const z=rear+2.14+j*3.417;
      for(const x of [a+1.77,b-1.6]) {
        site.column(m.charcoal,x,z,h-.03,h+.014,.15,10);
        site.column(m.lamp,x,z,h-.037,h-.026,.109,10);
      }
    }
  }
  floor([[27.385,head],[36.915,head],[36.915,portal],[27.385,portal]],plaza+.014,m.tile);
  for(const z of [portal-.443,head+.017])
    box(m.steel,27.51,36.79,plaza+.007,plaza+.019,z-.014,z+.014);
  entrance(site,localFace(axis,portal,0),plaza,soffitW,east.left-west.right);
  entrance(site,localFace(axis,rear+.19,Math.PI),street,soffitW,east.left-west.right);
  // The trench is a little wider than the atrium above it. Close only the
  // two returns at each side of the lower door, never the opening.
  for (const [lo,hi] of [[27.4,west.right],[east.left,36.9]])
    box(m.stone,lo,hi,street-.011,plaza+.047,rear+.132,rear+.247);
}
