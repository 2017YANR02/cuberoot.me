import { localFace, type Face } from './space-shanghai-block';
import { end, half, length, lobby, rect, sides, street, upper, type Hospital } from './space-shanghai-bund-qin-hospital-kit';
import { flight } from './space-shanghai-bund-qin-hospital-stairs';
import { label } from './space-shanghai-bund-qin-hospital-signs';
import type { Vec3 } from './space-state';

// Eastern veranda. The long glazed strip and the projecting white ribs are
// visible in the aerial view. Keep its stairs independent of the north exit.
const edge=22.437,len=30.441,top=13.808;
const outer=localFace(edge,0,-Math.PI/2);

function entry(k:Hospital,f:Face,u:number,caption:boolean) {
  const {m,plate,facePanel}=k;
  const w=3.262,head=3.238;
  for(const t of sides){
    const x=u+t*2.081;
    plate(m.iron,f,x,1.693,0,.91,2.941,.193);
    facePanel(m.shade,f,x,1.706,.103,.827,2.813);
    facePanel(m.glass,f,u+t*1.751,1.763,.183,1.472,2.822);
    plate(m.zinc,f,u+t*1.034,1.764,.2,.062,2.813,.091);
    plate(m.zinc,f,u+t*1.173,1.569,.269,.044,.713,.056);
    plate(m.frost,f,u+t*1.754,1.606,.203,1.418,.131,.019);
  }
  plate(m.iron,f,u,head,0,4.981,.111,.192);
  facePanel(m.glass,f,u,3.683,0,4.912,.804);
  plate(m.cream,f,u,4.419,.052,5.076,.581,.278);
  for(const t of sides)plate(m.iron,f,u+t*w/2,1.769,-.103,.077,3.056,.156);
  if(caption)label(k,f,m.iron,'SeouLeaguer',[u,4.443,.207],3.149,.316);
}

function enclosure(k:Hospital){
  const {m,bar,box,batch,facePanel}=k;
  const step=length/14;
  const span=(z:number,x:number,h:number):Vec3=>[x,h,z];
  for(let i=-6;i<=6;i++){
    const z=step*i;
    box(m.cream,edge,7.034,z,.247,13.629,.269);
    box(m.stone,edge,.561,z,.323,.604,.341);
    bar(m.zinc,[half,14.428,z],[edge+.161,top,z],.109,.196);
    const reach=1.918+.231*Math.cos(i*.73);
    bar(m.cream,[edge-.057,lobby-.189,z],[edge+reach,lobby-.164,z],.217,.298);
    bar(m.cream,[edge+.053,upper-.231,z],[edge+reach-.053,lobby-.184,z],.209,.211);
    bar(m.cream,[edge+.073,2.582,z],[edge+reach-.118,lobby-.184,z],.151,.18);
    if(i===6)break;
    const mid=z+step*.5;
    if(i===-1||i===2)entry(k,outer,-mid,i===-1);
    else {
      facePanel(m.shade,outer,-mid,2.456,-.024,step-.161,4.397);
      box(m.iron,edge,.612,mid,.126,.671,step-.237);
      box(m.zinc,edge,3.428,mid,.104,.048,step-.207);
    }
    for(const [base,head] of [[lobby,upper],[upper,top]]){
      facePanel(m.shade,outer,-mid,(base+head)*.5,-.021,step-.188,head-base+.038);
      box(m.zinc,edge,head-.859,mid,.098,.065,step-.174);
    }
    for(let j=1;j<=2;j++){
      const d=z+step*j/3;
      const a=i===-1||i===2?4.761:street;
      box(m.iron,edge,(a+top)*.5,d,.122,top-a,.053);
      bar(m.zinc,[half,14.421,d],[edge,top,d],.065,.113);
    }
    batch(m.glass).quad(span(z,half,14.428),span(z+step,half,14.428),span(z+step,edge,top),span(z,edge,top));
  }
  for(const y of [lobby,upper,top]){
    box(m.cream,edge,y-.137,0,.381,.416,len*2+.173);
    box(m.zinc,edge+.192,y+.032,0,.042,.046,len*2+.214);
  }
  for(let i=1;i<4;i++)box(m.zinc,half+i*1.711,14.428-.155*i,0,.061,.091,len*2);
  for(const t of sides){
    const f=localFace(19.026,t*len,t<0?Math.PI:0);
    for(const y of [lobby,upper])k.plate(m.cream,f,0,y-.141,0,6.957,.38,.209);
    facePanel(m.shade,f,0,7.004,-.032,6.897,13.606);
    for(let j=-2;j<=2;j++)k.plate(m.iron,f,j*1.146,7.011,.021,.067,13.651,.113);
    for(const [u,h] of [[3.378,13.831],[-3.379,13.839]])k.plate(m.cream,f,u,h/2,0,.171,h,.212);
    box(m.cream,19.013,13.624,len*t,6.819,.333,.207);
  }
}

function stairHall(k:Hospital){
  const {m,bar,box,slab,guard}=k;
  const a=-2.061,b=6.619,w=1.922;
  const lowX=19.798,highX=17.338;
  const x0=half+.024,x1=edge-.037;
  for(const [y,x] of [[lobby,lowX],[upper,highX]]){
    slab(m.pale,rect(x0,x1,-len,len),y,.33,[rect(x-.981,x+.981,a,b)]);
    for(const s of sides){
      const u=x+s*1.009;
      guard([[u,y,a-.009],[u,y,b+.006]],m.iron,1.037,1.212,m.oak);
    }
    const z=y===lobby?a-.036:b+.036;
    guard([[x-1.008,y,z],[x+1.008,y,z]],m.iron,1.037,1.061,m.oak);
  }
  flight(k,[lowX,street,a],[lowX,lobby,b],w,28,m.pale,m.oak);
  flight(k,[highX,lobby,b],[highX,upper,a],w,28,m.pale,m.oak);
  for(const z of [-29.27,-26.834,-21.251,-16.757,-10.115,-5.831,9.833,15.034,20.651,25.936,29.33]){
    for(const y of [lobby,upper]){
      box(m.cream,19.015,y-.427,z,6.641,.233,.284);
      bar(m.light,[17.806,y-.572,z],[20.514,y-.572,z],.173,.044);
    }
  }
  for(const z of [-24.139,-14.273,13.127,23.418]){
    for(const y of [street,lobby,upper]){
      box(m.oak,21.494,y+.479,z,.646,.078,3.095);
      box(m.oak,21.789,y+.712,z,.078,.504,3.115);
      for(const s of sides)box(m.iron,21.528,y+.229,z+s*1.191,.438,.445,.099);
    }
  }
}

function groundLobby(k:Hospital){
  const {m,box,bar,plate}=k;
  box(m.plaster,8.059,2.57,.021,.294,4.656,14.828);
  const f=localFace(8.212,0,-Math.PI/2);
  for(const t of sides) {
    box(m.plaster,11.928,2.557,7.352*t,7.579,4.675,.138);
    const z=t*3.455;
    box(m.zinc,8.271,1.736,z,.16,3.04,2.136);
    for(const s of sides){
      box(m.iron,8.373,1.691,z+s*.46,.09,2.833,.934);
      box(m.zinc,8.429,1.684,z+s*.455,.042,2.707,.819);
    }
    box(m.black,8.382,3.35,z,.086,.231,.462);
    box(m.mint,8.438,3.347,z,.036,.117,.215);
    box(m.iron,8.283,1.582,z+t*1.221,.083,.309,.152);
    for(let i=-1;i<=1;i++)bar(m.light,[9.716,4.671,z+i*1.624],[13.748,4.671,z+i*1.624],.154,.076);
  }
  plate(m.white,f,0,2.116,.085,3.215,3.892,.133);
  label(k,f,m.iron,'B32',[0,2.662,.177],1.542,.472);
  label(k,f,m.blue,'首尔丽格',[0,2.032,.177],1.579,.365);
  label(k,f,m.iron,'SeouLeaguer',[0,1.636,.179],2.167,.202);
}

export function veranda(k:Hospital) {
  const {m,slab}=k;
  slab(m.pave,rect(half,25.164,-end,end),street,.437);
  slab(m.pave,rect(17.646,25.164,-41.636,-end),street,.451);
  slab(m.pave,rect(-15.622,-13.622,-41.636,-end),street,.438);
  // Mate with the measured edges of the public ferry canopy. The drive
  // running E-W through the middle of the canopy remains open.
  slab(m.pave,[[-15.591,end],[25.164,end],[25.164,40.784],[-7.798,39.936],[-7.917,35.667],[-15.591,35.632]],street,.412);
  enclosure(k);
  stairHall(k);
  groundLobby(k);
}
