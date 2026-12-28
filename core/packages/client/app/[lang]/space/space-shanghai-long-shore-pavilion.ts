import { type Point, between, length } from './space-shanghai-block';
import { ring } from './space-xuhui-kit';
import { grade, deck } from './space-shanghai-long-shore-survey';
import { type Shore, up, angle } from './space-shanghai-long-shore-kit';

// Anonymous three-storey pavilion immediately south of the hopper.
// Preserve the surveyed exterior limits of 793718850. The rooms are a
// quiet, unbranded fit-out inferred behind the recessed glass elevations.
export function pavilion(q:Shore) {
  const {m,fill,box,stair,balustrade,outline}=q;
  const a=Math.min(...outline.map(p=>p[0])),b=Math.max(...outline.map(p=>p[0]))+.09;
  const c=Math.min(...outline.map(p=>p[1])),d=Math.max(...outline.map(p=>p[1]));
  const levels=[grade+.038,3.427,deck,10.093];
  const slab=(l:number,r:number,n:number,s:number,h:number,t=.278)=>{
    box(m.pale,(l+r)*.5,h-t*.5,(n+s)*.5,r-l,t,s-n);
  };
  // Offset core and return stair. Cut the stair opening in the actual
  // slabs, leaving both side passages and the upper landing accessible.
  fill(m.pale,outline,levels[0],-.073);
  for(let j=1;j<3;j++) {
    const y=levels[j];
    slab(a,b,c,96.1,y);
    slab(a,97.434,96.1,101.54,y);
    slab(100.788,b,96.1,101.54,y);
    slab(a,b,101.54,d,y);
    box(m.coping,a-.075,y-.18,(c+d)/2,.205,.172,d-c+.15);
    box(m.coping,b+.021,y-.18,(c+d)/2,.12,.155,d-c+.1);
    const lo=levels[j-1],mid=(lo+y)/2;
    stair([98.257,96.1],[98.257,99.729],lo,mid,1.561,10);
    stair([99.964,99.729],[99.964,96.1],mid,y,1.565,10);
    slab(97.449,100.773,99.729,101.52,mid,.158);
    balustrade([97.44,101.534],[100.774,101.534],y,y,false);
    balustrade([97.448,96.1],[97.448,101.515],y,y,false);
    balustrade([100.776,96.1],[100.776,101.515],y,y,false);
    if(j===2)balustrade([97.45,96.11],[99.084,96.11],y,y,false);
  }
  const roof=levels[3];
  slab(a-.327,b+.219,c-.281,d+.266,roof,.317);
  box(m.salt,(a+b)*.5,roof+.064,(c+d)*.5,b-a-.2,.142,d-c-.2);
  for(const x of [a-.221,b+.139]) box(m.pale,x,roof+.089,(c+d)*.5,.159,.214,d-c+.364);
  for(const v of [c-.15,d+.14]) box(m.pale,(a+b)*.5,roof+.089,v,b-a+.287,.217,.178);
  for(const x of [92.58,99.15])box(m.girder,x,roof+.157,93.52,.049,.071,21.322);
  for(const z of [87.19,98.64])box(m.girder,96.78,roof+.16,z,14.119,.071,.052);
  for(const v of [85.67,101.42]){
    box(m.pale,101.84,roof+.294,v,1.25,.423,1.74);
    box(m.steel,101.84,roof+.526,v,1.41,.076,1.837);
  }

  function windows(p:Point,r:Point,h:number,top:number,n:number,door=-1) {
    const span=length(p,r), w=span/n,t=angle(p,r);
    const pos=(s:number,y:number)=>up(between(p,r,s/n),y);
    for(let i=0;i<n;i++){
      const sill=i===door?h+2.35:h+.066;
      m.glass.quad(pos(i,sill),pos(i,top-.08),pos(i+1,top-.08),pos(i+1,sill),i*w,sill,(i+1)*w,top-.08);
      if(i===door) {
        m.girder.strut(pos(i,sill),pos(i+1,sill),.094);
        m.amber.strut(pos(i+.23,sill+.134),pos(i+.77,sill+.134),.039);
        // Short glazed returns and pulls leave a real central door opening.
        for(const side of [0,1]){
          const jamb=i+side,edge=i+(side?.849:.151);
          m.glass.quad(pos(jamb,h+.041),pos(jamb,sill),pos(edge,sill),pos(edge,h+.041));
          m.girder.strut(pos(edge,h+.023),pos(edge,sill),.053);
          m.steel.strut(pos(jamb,h+.021),pos(edge,h+.021),.048);
          const handle=edge+(side?.048:-.048);
          const p=pos(handle,h+.77),r=pos(handle,h+1.41);
          const dx=Math.sin(t)*.067,dz=-Math.cos(t)*.067;
          m.rail.strut([p[0]+dx,p[1],p[2]+dz],[r[0]+dx,r[1],r[2]+dz],.036,6);
          for(const v of [p,r])m.steel.strut(v,[v[0]+dx,v[1],v[2]+dz],.031);
        }
      } else {
        m.steel.strut(pos(i,h+.04),pos(i+1,h+.04),.08);
        box(m.steel,...pos(i+.5,h+1.03),w-.028,.026,.038,t);
      }
      m.steel.strut(pos(i,h),pos(i,top),.078);
    }
    m.girder.strut(pos(0,top-.035),pos(n,top-.035),.084);
  }

  for(let j=0;j<3;j++){
    const h=levels[j], top=levels[j+1]-.3;
    const left=j===0?90.086:91.011,right=j===0?103.063:102.912;
    const near=84.11,far=102.944;
    // Alternating set-backs, corner piers and sheltered decks seen in
    // the city aerial. Leave a door both to land and to the old belt.
    windows([left,near],[right,near],h,top,6,j===2?5:2);
    windows([right,near],[right,far],h,top,9,j===2?1:3);
    windows([right,far],[left,far],h,top,6);
    windows([left,far],[left,near],h,top,9,j?5:4);
    const height=top-h;
    for(const x of [left+.102,right-.102])for(const z of [near,90.3,95.86,far]) {
      box(m.pale,x,h+height/2,z,.286,height+.065,.34);
    }
    box(m.pale,left+.063,h+height*.5,99.41,.317,height+.079,7.044);
    box(m.pale,right-.183,h+height*.5,100.005,.312,height+.035,5.996);
    box(m.pale,99.337,h+height*.5,102.83,6.64,height+.053,.283);
    if(j>0){
      balustrade([a+.072,c+.072],[a+.072,d-.075],h);
      balustrade([a+.15,d-.076],[b-.083,d-.076],h);
      if(j===2){
        balustrade([a+.065,c+.072],[101.074,c+.072],h);
        balustrade([b-.08,c+.066],[b-.08,84.757],h);
        balustrade([b-.08,87.954],[b-.08,d-.047],h);
      }else{
        balustrade([a+.112,c+.089],[b-.071,c+.089],h);
        balustrade([b-.057,c+.103],[b-.057,d-.147],h);
      }
    }
    for(const z of [86.17,92.37,101.873]){
      box(m.girder,96.55,top-.047,z,8.21,.099,.093);
      box(m.opal,96.54,top-.115,z,7.99,.045,.059);
    }
    // Slatted acoustic lining and warm reflected light at the stair.
    for(let i=0;i<17;i++) {
      const x=96.489+i*.362;
      box(m.plank,x,h+height*.485,102.658,.28,height*.967,.083);
      box(m.rail,x+.168,h+height*.485,102.64,.048,height*.957,.054);
    }
    box(m.amber,99.258,h+height*.946,102.577,5.974,.043,.093);
    box(m.girder,99.292,h+height*.918,102.57,6.013,.111,.142);
    box(m.girder,99.324,h+.117,102.559,6.24,.216,.117);
    // Reading tables at the glazing, timber benches and recessed shelves.
    for(const [x,z] of [[93.733,86.761],[93.733,95.808],[99.71,92.841]]) {
      m.dark.strut([x,h,z],[x,h+.69,z],.14,7);
      fill(m.tie,ring(x,z,.331,12),h+.042,h+.007);
      fill(m.rail,ring(x,z,.673,16),h+.684,h+.625);
      fill(m.plank,ring(x,z,.688,16),h+.76,h+.676);
      // A shaded lamp, its stem and the top book are separate objects
      // within their corresponding material batches.
      const nz=z+.331;
      fill(m.girder,ring(x,nz,.097,8),h+.792,h+.76);
      m.steel.strut([x,h+.781,nz],[x,h+1.077,nz],.028,6);
      fill(m.opal,ring(x,nz,.142,10),h+1.097,h+1.045);
      fill(m.rail,ring(x,nz,.154,10),h+1.136,h+1.096);
      const turn=.138*(j-1)+.023;
      box(m.pane,x-.109,h+.779,z-.146,.298,.037,.228,turn);
      box(m.coping,x-.109,h+.809,z-.146,.284,.024,.209,turn);
      box(m.ore,x-.109,h+.83,z-.146,.298,.018,.228,turn);
      for(const s of [-1,1]){
        const u=x+s*.98;
        box(m.rail,u,h+.429,z,.477,.091,.535);
        box(m.plank,u+s*.22,h+.753,z,.052,.282,.533);
        for(const d of [-.208,.208])m.dark.strut([u+s*.167,h+.4,z+d],[u+s*.235,h+.793,z+d],.038);
        box(m.tie,u,h+.492,z,.429,.046,.476);
        for(const dx of [-.17,.17])for(const dz of [-.18,.18]){
          m.dark.strut([u+dx,h,z+dz],[u+dx,h+.397,z+dz],.044);
        }
      }
    }
    q.bench([93.694,101.35],0,2.907,h);
    const backs=[m.pane,m.tie,m.coping,m.ore,m.girder,m.rail];
    const x=left+.253;
    box(m.tie,x,h+1.036,99.872,.097,2.07,4.19);
    for(const z of [97.772,99.849,101.982])box(m.plank,x+.228,h+1.017,z,.512,2.034,.054);
    for(let i=0;i<5;i++) {
      const y=h+.382+i*.371;
      box(m.plank,x+.21,y,99.87,.511,.043,4.251);
      for(const z of [98.092,100.118]) {
        if((i+j)%4===2&&z>100)continue;
        let a=z;
        for(let k=0;k<11;k++){
          const width=.063+((k+3*i+j)%5)*.017;
          const height=.167+((5*k+i+j)%7)*.019;
          box(backs[(i+k+j)%6],x+.305,y+.022+height*.5,a+width*.5,.282,height,width-.008);
          if(k%3===1)box(m.coping,x+.448,y+.039+height*.53,a+width*.5,.01,.022,width*.798);
          a+=width;
        }
      }
      if(i!==4)box(m.amber,x+.386,y+.337,99.94,.064,.019,3.911);
    }
    for(const z of [87.673,93.742,101.82])box(m.amber,a+.622,top-.077,z,.74,.064,.149);
    const shelfSide=right-.433;
    box(m.girder,shelfSide,h+1.46,99.74,.101,1.77,3.611);
    box(m.coping,shelfSide-.067,h+1.46,99.74,.043,1.624,3.434);
    // Abstracted track diagram cut in shallow relief.
    for(const k of [-1,1]) {
      const y=h+1.39+k*.071;
      m.ore.chain([[shelfSide-.101,y,98.34],[shelfSide-.101,y+.02,99.49],
        [shelfSide-.101,y+.242,100.69],[shelfSide-.101,y+.243,101.126]],.041);
    }
    m.girder.strut([shelfSide-.114,h+.882,99.99],[shelfSide-.114,h+2.026,99.99],.031);
    box(m.ore,shelfSide-.119,h+1.44,99.29,.039,.317,.507);
  }

  // Visible exterior stair beside the north elevation, also providing
  // a public descent from the upper boardwalk onto the wharf.
  const h=levels[1];
  stair([89.141,79.89],[95.016,79.89],grade,h,2.08,18);
  slab(95.016,96.822,78.84,80.94,h,.208);
  for(const v of [78.85,80.93])balustrade([95.016,v],[96.822,v],h,h,false);
  stair([96.822,79.89],[102.697,79.89],h,deck,2.08,18);
  slab(102.697,104.01,78.84,80.94,deck,.213);
  slab(101.115,104.01,80.94,c,deck,.211);
  balustrade([104.017,78.85],[104.017,c],deck);
  balustrade([102.685,78.849],[104.017,78.849],deck);
  balustrade([101.117,80.94],[101.117,c],deck);
  for(const x of [95.92,103.365]){
    const top=x>100?deck:h;
    m.girder.strut([x,.19,79.896],[x,top-.163,79.896],.238,8);
  }
}
