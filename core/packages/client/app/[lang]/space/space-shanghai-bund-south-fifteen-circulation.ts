import { localFace } from './space-shanghai-block';
import { entry, lobby, pair, pi, river, room, third, tier, type Fifteen } from './space-shanghai-bund-south-fifteen-kit';

const back = -10, turn = -14.96;
const flights = [entry,lobby,third,third+tier,room];
const stairLeft=-6.373, stairRight=-2.113;

function stairs(k: Fifteen) {
  const {m,span,box,lights,print}=k;
  const finish=room+3.06;
  span(m.ivory,stairLeft-.093,stairLeft,entry,finish,-16.986,back);
  span(m.ivory,stairRight,stairRight+.093,entry,finish,-16.986,back);
  span(m.ivory,stairLeft,stairRight,entry,finish,-16.995,-16.885);
  span(m.ivory,stairLeft,stairRight,finish,finish+.088,-16.912,back);
  span(m.marble,stairLeft,stairRight,entry-.144,entry,-16.91,back);
  // Close off the inaccessible space below the return flight. The lobby
  // sign is beside the first riser, visible through the hotel entrance.
  span(m.wood,-4.205,stairRight,entry,entry+2.858,back-.247,back+.012);
  for (const t of pair) box(m.oak,-3.16+t*.944,entry+1.421,back+.037,.077,2.844,.078);
  box(m.brass,-3.164,entry+1.138,back+.031,1.686,.019,.043);
  print(m.neon,river,'2F',[-3.164,entry+1.925,back+.034],.666,.426);
  print(m.brass,river,'LOBBY',[-3.164,entry+1.412,back+.033],1.11,.188);
  span(m.ivory,-4.227,-4.124,entry,entry+2.381,turn,back-.087);
  for (let level=0;level<4;level++) {
    const b=flights[level], t=flights[level+1];
    const count=level===0?16:level===1?12:11;
    const rise=(t-b)/(2*count), run=(back-turn)/count;
    const mid=(b+t)/2;
    span(m.marble,stairLeft,stairRight,mid-.193,mid,-16.894,turn);
    box(m.oak,-4.249,mid+1.458,-16.827,1.069,1.063,.105);
    print(m.neon,river,String(level+2),[-4.242,mid+1.461,-16.759],.376,.519);
    box(m.globe,-4.245,mid+2.096,-16.727,1.194,.039,.146);
    lights.push([-4.24,mid+1.933,-16.446,1.18]);
    if (level>0) {
      // Only the intermediate landing is modelled on 3F and 4F.
      span(m.ivory,stairLeft,stairRight,t-.31,t-.14,-10.004,-7.788);
      if (level<3) {
        span(m.marble,stairLeft,stairRight,t-.13,t,back,-7.896);
        span(m.ivory,stairLeft,stairRight,t,t+tier,-7.901,-7.771);
        span(m.ivory,stairLeft-.108,stairLeft,t,t+tier,back,-7.777);
        span(m.ivory,stairRight,stairRight+.108,t,t+tier,back,-7.777);
        box(m.wood,-4.249,t+1.212,-7.97,1.244,2.42,.164);
        box(m.brass,-4.711,t+1.014,-8.094,.234,.044,.093);
        box(m.globe,-4.241,t+tier-.347,-9.134,.957,.047,.207);
      }
    }
    for (const dir of pair) {
      const x=dir===-1?-5.314:-3.17;
      const z=dir===-1?back:turn;
      const base=dir===-1?b:mid;
      for (let i=0;i<count;i++) {
        const height=base+(i+1)*rise;
        const d=z+dir*run*(i+.5);
        box(m.marble,x,height-rise/2-.065,d,1.986,rise+.13,run+.003);
        box(m.wood,x,height-.017,d-dir*(run/2-.021),1.979,.037,.048);
        if (!(i%3) || i===count-1) {
          const u=x-dir*.867;
          box(m.brass,u,height+.446,d,.034,.931,.039);
          box(m.frame,u,height+.029,d,.083,.055,.074);
        }
      }
      for (const t of pair) {
        const u=x+t*.87;
        m.wood.strut([u,base+.975,z],[u,base+rise*count+.975,z+dir*run*count],.079,6);
        if (dir===t) {
          for (let j=1;j<4;j++) {
            const y=base+rise*count*j/4+.967;
            box(m.brass,u+t*.096,y,z+dir*run*count*j/4,.221,.043,.044);
          }
        } else {
          m.brass.strut([u,base+.46,z],[u,base+rise*count+.46,z+dir*run*count],.033);
          for (let j=0;j<count;j++) {
            const d=z+dir*run*(j+.236);
            box(m.brass,u,base+rise*(j+.639)+.508,d,.016,.929,.021);
          }
        }
      }
    }
  }
  // Stop the stair at the upper landing, protecting its open left side.
  box(m.wood,-5.298,room+1.07,back+.012,2.18,.086,.114);
  for (let i=0;i<9;i++) box(m.brass,-6.242+i*.234,room+.532,back+.014,.029,1.043,.046);
}

function elevators(k: Fifteen, base: number, height: number, width: number, floor: number) {
  const {m,box,span,print,lights}=k;
  const stop=base+height;
  span(m.marble,-width,stairLeft,base,stop,back-.182,back);
  span(m.ivory,stairLeft,stairRight,base+2.849,stop,back-.187,back);
  span(m.marble,stairRight,width,base,stop,back-.181,back);
  const doors=floor===1?[-.493,2.047]:floor===5?[5.213,7.753]:[-.493,2.047,5.213,7.753];
  for (const x of doors) {
    box(m.dark,x,base+1.263,back+.031,1.923,2.534,.122);
    for (const t of pair) {
      box(m.slate,x+t*.353,base+1.161,back+.105,.686,2.314,.05);
      box(m.brass,x+t*.775,base+1.173,back+.121,.112,2.364,.176);
      box(m.brass,x+t*.612,base+1.176,back+.134,.016,2.304,.013);
    }
    box(m.brass,x,base+2.404,back+.131,1.676,.142,.169);
    box(m.globe,x,base+2.302,back+.197,1.411,.033,.053);
    box(m.dark,x,base+2.713,back+.042,.563,.24,.078);
    print(m.neon,river,String(floor),[x,base+2.701,back+.091],.087,.138);
    box(m.frame,x+1.062,base+1.169,back+.039,.139,.556,.049);
    for (const y of [1.095,1.233]) box(m.neon,x+1.062,base+y,back+.075,.061,.062,.029);
    lights.push([x,base+2.168,back+.543,.56]);
  }
  const labelX=floor===1?5.316:floor===5?1.125:10.751;
  box(m.wood,labelX,base+1.5,back+.052,2.472,3.016,.136);
  print(m.neon,river,'UrCove',[labelX,base+2.229,back+.132],1.819,.379);
  print(m.neon,river,'by HYATT',[labelX,base+1.837,back+.133],1.248,.163);
  print(m.brass,river,floor===1?'2F   LOBBY':floor===2?'2F   RECEPTION':'5F   GUEST ROOMS',
    [labelX,base+1.052,back+.135],1.633,.15);
}

function foyer(k: Fifteen) {
  const {m,box,span,floor,print,drum,oval,lights,feet}=k;
  floor(m.dark,-7.485,7.485,back,-.264,entry,.244,.43);
  // The clear secondary door shares the same landing as the drum.
  span(m.wood,-1.848,1.848,entry-.013,entry+.015,.098,.731);
  const mat=localFace(0,0,0);
  const matFace= (u: number, y: number, d=0) => mat(u,d,-y);
  print(m.neon,matFace,'UrCove by HYATT',[0,-.427,entry+.018],1.72,.219);
  const ceiling=lobby-.387;
  span(m.ivory,-7.496,7.496,ceiling,ceiling+.164,back,-.29);
  elevators(k,entry,ceiling-entry,7.485,1);
  for (const sig of pair) {
    box(m.ivory,sig*7.497,(ceiling+entry)/2,-5.147,.153,ceiling-entry,9.767);
    box(m.oak,sig*7.372,(ceiling+entry)/2,-5.147,.128,ceiling-entry-.246,7.56);
    for (let j=0;j<22;j++) box(m.wood,sig*7.271,entry+2.575,-8.651+.327*j,.128,4.766,.063);
    for (const z of [-7.717,-2.357]) {
      box(m.marble,sig*6.798,entry+2.619,z,.834,5.238,.679);
      box(m.brass,sig*6.363,entry+2.136,z,.108,2.187,.145);
      box(m.globe,sig*6.28,entry+2.136,z,.082,1.963,.098);
      lights.push([sig*6.019,entry+2.146,z,1.12]);
    }
    box(m.marble,sig*3.172,entry+.001,-5.127,.095,.009,9.442);
    box(m.marble,sig*3.283,entry+.002,-5.126,.032,.013,9.444);
    box(m.ivory,sig*4.652,ceiling-.071,-5.167,4.867,.154,9.667);
    box(m.globe,sig*2.204,ceiling-.046,-5.172,.051,.064,9.669);
    const x=sig*5.49;
    box(m.wood,x,entry+.152,-4.99,.877,.304,3.543);
    box(m.textile,x,entry+.381,-4.99,.904,.172,3.522);
    box(m.textile,x+sig*.37,entry+.633,-4.99,.216,.522,3.522);
    feet.push([x,entry,-4.99,.457,1.77,.358]);
    for (const z of [-5.878,-4.168]) {
      box(m.clay,x+sig*.15,entry+.69,z,.293,.449,.536,sig*.165);
      const u=sig*4.303;
      drum(m.brass,u,entry+.272,z,.108,.51,.058);
      drum(m.marble,u,entry+.526,z,.379,.048,.379,18);
      feet.push([u,entry,z,.166,.166,.367]);
      drum(m.brass,u,entry+.677,z,.082,.261,.046);
      for (let j=0;j<5;j++) {
        const v=u+.114*Math.cos(j*1.31), w=z+.114*Math.sin(j*1.31);
        m.leaves.strut([u,entry+.763,z],[v,entry+1.012,w],.012);
        oval(j%2?m.linen:m.clay,v,entry+1.012,w,.132,.117,.128,7);
      }
    }
  }
  for (const z of [-8.914,-4.995,-1.49]) {
    box(m.marble,0,entry+.003,z,6.3,.009,.087);
    box(m.marble,0,entry+.006,z+.115,6.3,.008,.033);
  }
  // Suspended ovals of light draw the eye towards the lift bank.
  for (let i=0;i<3;i++) {
    const z=-3.271-i*2.287;
    const path=Array.from({length:24},(_,j)=>river(1.46*Math.cos(j*pi/12),ceiling-.874,z+.502*Math.sin(j*pi/12)));
    m.brass.chain(path,.089,4,true);
    m.globe.chain(path.map(([x,y,v])=>[x,y-.047,v]),.055,4,true);
    for (const t of pair) m.brass.strut([t*1.46,ceiling,z],[t*1.46,ceiling-.87,z],.031);
    lights.push([0,ceiling-1,z,2.51]);
  }
  // Service robot in its charging recess.
  const x=3.956,z=-8.697;
  drum(m.frame,x,entry+.109,z,.237,.219,.241,14);
  drum(m.ivory,x,entry+.464,z,.233,.516,.244,14);
  drum(m.frame,x,entry+.743,z,.242,.057,.239,14);
  drum(m.ivory,x,entry+.814,z,.241,.094,.218,14);
  oval(m.ivory,x,entry+.905,z,.424,.203,.391);
  box(m.dark,x,entry+.869,z+.206,.271,.112,.043);
  for (const t of pair) box(m.neon,x+t*.062,entry+.884,z+.23,.024,.028,.012);
}

export function circulation(k: Fifteen) {
  stairs(k);
  foyer(k);
  elevators(k,lobby,3.747,12.492,2);
  elevators(k,room,3.082,10.2,5);
}

