import { both, pi, samples } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import type { Vec3 } from './space-state';
import type { Room } from './space-shanghai-pearl-lodge-suite-craft';

// One 2 m bed in the lower bedroom. The 2.2 m round bed is upstairs.
// Face the narrow gap between the three structural tubes.
export const head=[-.085,2.863,-.63] as const;

function mattress(k:Room) {
  const {m,trim,box,net}=k;
  // Keep the bedside approach and the window path at the common landing
  // level. The upholstered base is inset under the mattress.
  box(m.walnut,0,.097,1.063,1.793,.194,1.89,.035);
  trim(m.glow,0,.139,2.005,1.733,.013,.019);
  for(const s of both)trim(m.glow,.899*s,.139,1.065,.017,.011,1.739);
  box(m.grey,0,.234,1.076,2.012,.198,2.087,.061);
  box(m.duvet,0,.459,1.061,2,.283,2.034,.069);
  // Cover, turned hem and blue foot runner all follow the same curved
  // drop. A mitre at the corners preserves the thickness above the floor.
  const fold=(x:number,z:number):Vec3=>{
    const a=Math.max(0,Math.abs(x)-.915),b=Math.max(0,z-2.009);
    const r=Math.hypot(a,b),u=a/(r||1),v=b/(r||1);
    const pleat=Math.cos(x*14.2+z*6.7)*.005+Math.sin(z*16.7-x*2.1)*.003;
    const ridge=.009*Math.cos(x*4.2)*Math.sin(z*8.9)+.005*Math.sin(z*5.1+x*23.72);
    const bulge=(.128+u*v*.144+pleat+.007*Math.sin(18.09*x+19.34*z))*Math.tanh(r*8.2);
    const drop=(Math.sqrt(.012+(a**6+b**6)**(1/3))-.10954)*.931;
    const height=.669+ridge+pleat+.023*Math.exp(-((z-.793)**2)*43)-drop;
    return [x+Math.sign(x)*(u*bulge-a),height,z+v*bulge-b];
  };
  net(m.duvet,48,34,(s,t)=>fold((s-.5)*2.727,.378+2.102*t),true);
  const edge=(s:number,t:number,offset:number):Vec3=>{
    const x=(s-.5)*2.568, z=.586+t*.255+.025*Math.sin(s*6.273+.36);
    const [u,h,v]=fold(x,z);
    return [u,h+offset+.019*Math.sin(pi*t),v];
  };
  net(m.duvet,42,7,(s,t)=>edge(s,t,.016),true);
  net(m.linen,42,2,(s,t)=>edge(s,1,.016-.018*t));
  function runner(s:number,t:number):Vec3 {
    const x=(s-.5)*2.546,z=1.574+t*.348+.012*Math.sin(9*s)-.018*s;
    const [u,h,v]=fold(x,z);
    const ripple=.004*Math.sin(s*36+t*3.175)+.002*Math.cos(13*t-s*16.3);
    return [u+.009*Math.tanh(x)*Math.max(0,Math.abs(x)-.91)*3.3,h+.016+ripple,v];
  }
  net(m.silk,42,9,runner,true);
  for(const band of [.054,.896]) {
    net(m.pearl,42,1,(s,t)=>{
      const [x,y,z]=runner(s,band+.027*t);
      return [x,y+.0047,z];
    },true);
  }
  for(const s of both) {
    k.tube(m.linen,samples(26,t=>fold(s*1.359,.421+t*2.037)),.0051,26);
    trim(m.bronze,s*.952,.238,1.061,.016,.021,1.997);
  }
  k.tube(m.duvet,samples(32,s=>fold(2.684*(s-.5),2.476)),.0053,32);
}

function headboard(k:Room) {
  const {m,box,trim,rod,disc,coin,net}=k;
  const {cushion}=furniture(k);
  box(m.walnut,0,.656,-.061,2.675,1.312,.131,.058);
  trim(m.glow,0,1.308,-.084,2.532,.019,.037);
  trim(m.bronze,0,1.289,.012,2.597,.026,.038);
  for(let n=-2;n<=2;n++) {
    const h=1.052-.036*Math.abs(n);
    box(m.linen,n*.511,.228+h*.5,.026,.506,h,.102,.042);
    if(n!==2)trim(m.gold,(n+.5)*.511,.739,.028,.008,.953,.039);
  }
  for(const s of both) {
    // Pillow loft, contrasting welts and a low cushion on each side.
    k.place(.494*s,0,.228,.013*s,()=>{
      cushion(m.duvet,0,.878,.061,.916,.55,.205,-.215,s*.029,20,m.linen);
      cushion(m.duvet,.012*s,.833,.263,.899,.438,.209,-.316,s*.019,20,m.grey);
      cushion(m.pearl,-.086*s,.822,.414,.505,.339,.144,-.224,s*.052,18,m.silk);
    });
    trim(m.walnut,s*1.182,.89,.081,.159,.413,.061);
    trim(m.bronze,s*1.182,.89,.114,.141,.384,.01);
    for(let j=0;j<3;j++) {
      trim(m.piano,s*1.182,.753+.056*j,.121,.101,.043,.014);
      trim(m.washed,s*1.159,.751+.056*j,.128,.028,.004,.003);
    }
    for(const n of both)coin(m.piano,s*1.182+.029*n,.923,.123,.012,.012,10);
    coin(m.gold,s*1.182,1.011,.138,.041,.033);
    rod(m.bronze,[s*1.182,1.011,.152],[s*1.182,1.036,.233],.022);
    rod(m.bronze,[s*1.182,1.036,.233],[s*1.105,.997,.279],.02);
    rod(m.gold,[s*1.138,1.054,.255],[s*1.072,.938,.305],.075);
    rod(m.wick,[s*1.072,.938,.305],[s*1.069,.932,.307],.056);
    // Smaller two-tier tables keep the aisle clear between the bed and
    // the console. Feet meet the stone, the upper tray takes the controls.
    k.place(1.238*s,0,.405,0,()=>{
      disc(m.bronze,0,.014,0,.142,.028,.144,1,22);
      disc(m.walnut,0,.226,0,.031,.435);
      disc(m.gold,0,.116,0,.166,.019,.186,1,22);
      box(m.walnut,0,.47,.014,.344,.134,.363,.031);
      trim(m.gold,0,.472,.201,.071,.008,.019);
      disc(m.gold,0,.544,.014,.187,.021,.212,1,28);
      disc(m.shell,0,.559,.014,.18,.014,.206,1,28);
      if(s===1) {
        box(m.piano,.036,.579,.083,.061,.028,.156,.011);
        for(let n=0;n<4;n++)trim(m.silver,.036,.595,.038+.026*n,.04,.004,.013);
        box(m.linen,-.04,.572,-.051,.145,.013,.099,.006);
        rod(m.bronze,[-.102,.584,-.052],[.012,.584,-.061],.008);
      } else {
        box(m.washed,0,.608,-.049,.173,.084,.124,.01);
        trim(m.gold,0,.651,-.049,.094,.003,.026);
        net(m.duvet,9,5,(u,v)=>[(u-.5)*.077,.65+.048*v+.008*u,
          -.049+.012*Math.cos(u*14)+.02*v*v]);
        box(m.piano,.018,.598,.11,.136,.062,.065,.014);
        trim(m.glow,.018,.605,.144,.068,.016,.003);
      }
    });
  }
}

export function sleeping(k:Room) {
  k.place(head[0], 0, head[1], head[2],()=>{
    mattress(k);
    headboard(k);
  });
}
