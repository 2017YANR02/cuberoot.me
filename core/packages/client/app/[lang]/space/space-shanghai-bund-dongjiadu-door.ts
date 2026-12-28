import { front, sides, type Face, type Plan } from './space-shanghai-block';
import {
  ceiling, east, grade, lobby, lower, pi, sides2, south, type DongKit,
} from './space-shanghai-bund-dongjiadu-kit';

// The automatic sliding pair in the middle is open. Two fully glazed
// revolving doors stand on either side, recessed beneath the transom.
function door(k: DongKit, f: Face) {
  const {m,bar,sheet,drum}=k;
  for (const side of sides2) {
    const u=3.453*side;
    drum(m.mullion,f(u,lobby+.012,-.045),1.71,.042,1.71,32);
    drum(m.grey,f(u,lobby+.035,-.045),1.564,.022,1.564,32);
    drum(m.bronze,f(u,3.703,-.045),1.686,.275,1.686,32);
    drum(m.brass,f(u,3.582,-.045),1.697,.054,1.697,32);
    drum(m.paint,f(u,3.53,-.045),1.618,.102,1.618,32);
    drum(m.grey,f(u,1.956,-.045),.085,3.118,.085,10);
    drum(m.bronze,f(u,.538,-.045),.138,.252,.138,10);
    const polar=(a:number,r:number,h:number)=>f(u+r*Math.cos(a),h,-.045+r*Math.sin(a));
    for(const sign of [0,pi]) {
      for(let j=0;j<10;j++) {
        const a=sign+(j-5)*.187,b=a+.187;
        m.clear.quad(polar(a,1.621,.414),polar(a,1.621,3.49),polar(b,1.621,3.49),polar(b,1.621,.414));
        for (const h of [.449,1.308,3.429])
          m.bronze.strut(polar(a,1.622,h),polar(b,1.622,h),h===1.308?.025:.069);
        if(j===0||j===5||j===9) {
          const angle=j===9?b:a;
          m.brass.strut(polar(angle,1.622,.385),polar(angle,1.622,3.5),.063);
        }
      }
    }
    for(let j=0;j<3;j++) {
      const angle=2*pi*j/3+side*.39;
      m.clear.quad(polar(angle,.078,.485),polar(angle,.078,3.439),polar(angle,1.55,3.439),polar(angle,1.55,.485));
      for(const h of [.488,1.34,3.418])m.bronze.strut(polar(angle,.075,h),polar(angle,1.54,h),.065);
      m.grey.strut(polar(angle,1.55,.472),polar(angle,1.55,3.477),.046);
      m.brass.strut(polar(angle,1.21,1.13),polar(angle,1.21,1.775),.044,6);
      drum(m.lamp,polar(angle+.44,.944,3.472),.074,.036,.074,10);
    }
    for(const b of [1.611,5.269,6.015])
      bar(m.bronze,f,b*side,2.03,-.037,.11,3.379,.245);
    for (const [r,w] of [[1.955,.613],[5.634,.684]]) {
      sheet(m.clear,f,side*r-w*.5,side*r+w*.5,lobby,3.56,-.147);
      bar(m.brass,f,side*r,1.36,-.149,w,.044,.047);
    }
    // The paired sliding leaves are stacked against a bronze cheek.
    bar(m.mullion,f,side*1.643,1.956,-.258,.121,3.164,.156);
    bar(m.brass,f,side*1.561,1.95,-.264,.033,3.183,.107);
  }
  bar(m.bronze,f,0,3.788,.037,12.145,.401,.453);
  bar(m.lamp,f,0,3.965,.266,11.914,.029,.032);
  bar(m.mullion,f,0,3.655,.278,.469,.137,.181);
  bar(m.bronze,f,0,4.411,-.037,12.121,.892,.568);
  k.label(m.brass,f,'T1',[0,4.407,.262],.85,.55,.04);
  for(const s of sides2)bar(m.brass,f,3.324*s,4.421,.258,5.028,.023,.034);
}

function canopy(k: DongKit, f: Face) {
  const {m,bar}=k;
  bar(m.mullion,f,0,5.068,2.748,16.804,.387,6.612);
  bar(m.bronze,f,0,5.084,6.011,16.955,.411,.194);
  bar(m.strip,f,0,4.927,6.112,16.845,.024,.039);
  bar(m.grey,f,0,5.285,2.793,16.649,.061,6.389);
  for(const sign of sides2) {
    bar(m.bronze,f,sign*8.334,5.067,2.746,.164,.419,6.458);
    for(const j of [2.894,7.417]) {
      const x=sign*j;
      m.grey.strut(f(x,5.246,5.607),f(x,8.823,.086),.066,8);
      m.strut.strut(f(x,5.271,5.634),f(x,5.71,4.959),.109,8);
      bar(m.mullion,f,x,8.845,.091,.179,.344,.303);
      bar(m.mullion,f,x,5.346,5.565,.141,.199,.34);
    }
  }
  for(let i=0;i<53;i++) {
    const u=(i-26)*.311;
    bar(m.bronze,f,u,4.859,2.858,.181,.071,6.184);
    if(i%7===5)bar(m.strip,f,u+.151,4.863,2.963,.051,.064,5.363);
  }
  for(const s of sides2)for(const x of [1.501,5.78]) {
    k.drum(m.bronze,f(s*x,4.825,4.888),.108,.071);
    k.drum(m.lamp,f(s*x,4.787,4.888),.076,.023);
  }
}

function wall(k: DongKit) {
  const {m,bar,sheet,slab}=k;
  // A continuous floor goes under the moving leaves. The ornamental fins
  // start above the lobby at the soffit of the fourth occupied level.
  slab(m.floor,lower,lobby,.351);
  sides(lower,(a,b,i,w)=>{
    const f=front(a,b), slots=Math.round(w/1.5), l=-w/2,r=w/2;
    const hall=[2,3,4,5,6,7,8,9].includes(i), door=(i===5||i===6);
    const pivot=i===5?9:-9;
    const low=door?4.84:lobby;
    if (door) {
      sheet(m.clear,f,l,pivot-6,lobby,low);
      sheet(m.clear,f,pivot+6,r,lobby,low);
    }
    sheet(hall?m.clear:m.dark,f,l,r,low,ceiling,0,i*23,1,slots,4);
    const height=ceiling-lobby;
    for(let j=0;j<slots;j++) {
      const u=l+1.5*j;
      const entrance=door&&Math.abs(u-pivot)<6;
      const wider=j%4===0&&!entrance;
      const base=entrance?low:lobby;
      bar(wider?m.bronze:m.grey,f,u+.008,(ceiling+base)/2,-.076,
        wider?.208:.089,ceiling-base-.009,wider?.555:.248);
      if(wider) {
        bar(m.brass,f,u+.006,(ceiling+base)/2,.209,.139,height-.021,.042,false);
        bar(m.grey,f,u+.008,base+.318,-.089,.239,.633,.61);
      }
    }
    for(const y of [4.961,8.823,13.278,17.629]) {
      bar(m.grey,f,0,y,-.047,w-.026,.139,.366);
      bar(m.bronze,f,0,y+.036,.149,w-.016,.063,.052,false);
    }
    if(!door)bar(m.grey,f,0,lobby+.125,0,w-.01,.25,.319);
    if(door) {
      for(const [u,v] of [[l,pivot-6],[pivot+6,r]]) {
        bar(m.grey,f,(u+v)/2,lobby+.14,-.022,v-u-.014,.28,.294);
        bar(m.strip,f,(u+v)/2,lobby+.259,.135,v-u-.147,.043,.034);
      }
    }
    bar(m.grey,f,0,ceiling-.219,.044,w-.012,.447,.74);
    bar(m.strip,f,0,ceiling-.373,.439,w-.025,.069,.062,false);
  });
}

function approach(k: DongKit) {
  const {m,slab,bar}=k;
  // The arrival apron stops short of Dingfu Road to the east. The open
  // area on the north-west corner is left for the adjoining retail podium.
  const paving: Plan=[[-31.55,-31.6],[36.4,-31.6],[36.4,-25.02],[42.62,-25.02],
    [42.62,30.1],[35.375,38.746],[27.12,42.1],[-28.92,42.1],[-31.55,37.34]];
  slab(m.pave,paving,grade,.223,[lower]);
  for(const f of [south,east]) {
    for (const s of sides2) {
      bar(m.slate,f,s*7.688,grade+.008,7.314,.165,.021,14.574);
      bar(m.brass,f,s*7.524,grade+.012,7.314,.038,.022,14.549);
      for(let i=0;i<3;i++) {
        const x=s*(4.525+i*2.432);
        k.drum(m.mullion,f(x,grade+.353,8.142),.135,.713,.152,10);
        k.drum(m.brass,f(x,grade+.673,8.142),.143,.093,.145,10);
        k.drum(m.strip,f(x,grade+.733,8.142),.129,.052,.129,10);
      }
      // Tactile ribs along the two accessible approaches.
      for (let j=0;j<5;j++) {
        const x=s*(5.859+j*.072);
        bar(m.grey,f,x,grade+.007,4.744,.032,.013,6.203);
      }
    }
    bar(m.floor,f,0,grade+.062,.36,12.404,.152,.718);
    bar(m.brass,f,0,grade+.114,.725,12.411,.041,.035);
    for(let j=0;j<16;j++)
      bar(m.mullion,f,0,lobby+.008,-.703+j*.081,2.946,.013,.048);
    door(k,f);
    canopy(k,f);
  }
}

export function dongDoor(k: DongKit) {
  wall(k);
  approach(k);
}
