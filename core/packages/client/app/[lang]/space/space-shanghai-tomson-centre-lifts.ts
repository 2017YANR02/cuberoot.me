import type { Face } from './space-shanghai-block';
import { both, lifts, north, pi, type TomsonCentre } from './space-shanghai-tomson-centre-kit';

function arch(s: TomsonCentre, f: Face, name: string) {
  const {plate,m,panel}=s;
  const head=lifts+2.097;
  const cope=(a:number,outer:boolean,d:number)=>f((outer?.934:.632)*Math.cos(a),outer?lifts+2.621:head+.302*Math.sin(a),d);
  for(let i=0;i<14;i++){
    const a=i*pi/14, b=(i+1)*pi/14;
    m.chocolate.quad(cope(a,false,.218),cope(a,true,.218),cope(b,true,.218),cope(b,false,.218));
    m.chocolate.quad(cope(a,false,.045),cope(a,false,.218),cope(b,false,.218),cope(b,false,.045));
    m.brass.strut(cope(a,false,.223),cope(b,false,.223),.023);
  }
  m.chocolate.triangle(f(.632,head,.218),f(.934,head,.218),f(.934,lifts+2.621,.218));
  m.chocolate.triangle(f(-.632,head,.218),f(-.934,lifts+2.621,.218),f(-.934,head,.218));
  for(const dir of both){
    const u=dir*.783;
    panel(m.chocolate,f,u,lifts+1.053,.139,.308,2.11,.156);
    panel(m.ink,f,u,lifts+.061,.148,.343,.122,.183);
    for(const h of [.484,.938,1.497,2.094]){
      panel(m.brass,f,u,lifts+h,.217,.329,.034,.042);
    }
    plate(m.steel,f,dir*.309-.303,dir*.309+.303,lifts+.036,lifts+1.999,.057);
    plate(m.brass,f,dir*.62-.016,dir*.62+.016,lifts,lifts+2.003,.068);
  }
  // Dark transom continues behind the curved stone reveal.
  plate(m.shadow,f,-.665,.665,lifts,lifts+2.452,.046);
  panel(m.brass,f,0,lifts+2.641,.138,2.013,.085,.271);
  panel(m.gold,f,0,lifts+2.703,.132,2.089,.036,.317);
  panel(m.sill,f,0,lifts+2.832,.04,1.281,.209,.05);
  panel(m.gold,f,0,lifts+2.179,.084,.212,.145,.038);
  s.label(m.ink,f,name,[0,lifts+2.179,.109],.09,.088,.008);
}

function chandelier(s: TomsonCentre, z:number, k:number) {
  const {disc,m}=s;
  const top=4.666;
  for(let i=0;i<4;i++){
    const r=(.516-.101*i)*k;
    const y=top-i*.119*k;
    disc(m.brass,0,y,z,r,.042*k,14);
    disc(m.lamp,0,y-.084*k,z,r*.947,.137*k,14,r*.761,false);
    if(i===3)disc(m.lamp,0,y-.174*k,z,r*.744,.069*k,10,.029);
  }
}

export function tomsonLifts(s: TomsonCentre) {
  const {box,m,plate,panel,disc}=s;
  for(const side of both) {
    box(m.sand,side*3.827,3.114,-2.69,.237,3.342,4.049);
    box(m.ink,side*3.682,lifts+.098,-2.69,.058,.196,4.049);
    box(m.wall,side*4.89,2.853,1.594,2.138,4.143,5.042);
    box(m.sand,side*2.872,3.115,-.682,1.846,3.236,.198);
    box(m.brass,side*2.831,3.473,-.817,1.402,1.478,.094);
    box(m.ink,side*2.831,3.473,-.877,1.307,1.378,.043);
    // Brass tenant directory with individual strips, without invented names.
    for(let i=0;i<9;i++) {
      const y=2.935+i*.132;
      box(m.gold,side*2.831-.493,y,-.914,.109,.076,.023);
      for(let j=0;j<3;j++) box(m.steel,side*2.831-.23+j*.298,y,-.917,.219,.022,.018);
    }
    box(m.sand,side*2.167,3.181,2.69,.212,3.126,6.83);
    box(m.ink,side*2.029,lifts+.088,2.68,.071,.176,6.748);
    box(m.ink,side*1.543,lifts+.004,2.68,.084,.008,6.739);
    box(m.brass,side*1.475,lifts+.005,2.68,.018,.009,6.742);
    const plane=(z:number):Face=>(u,y,d=0)=>[side*(2.06-d),y,z+u*side];
    for(const [i,z] of [1.126,4.152].entries())arch(s,plane(z),['A','B','C','D'][i+(side>0?2:0)]);
    const control=plane(2.643);
    panel(m.brass,control,0,lifts+1.244,.034,.302,1.032,.061);
    plate(m.shadow,control,-.104,.104,lifts+1.097,lifts+1.499,.074);
    for(const v of [-.053,.053])plate(m.scarlet,control,v-.024,v+.024,lifts+1.147,lifts+1.407,.091);
    for(const v of [-.066,.066])panel(m.steel,control,v,lifts+.926,.093,.071,.082,.043);
    panel(m.brass,control,0,lifts+1.968,.091,.085,.378,.091);
    disc(m.lamp,side*1.927,lifts+2.157,2.643,.176,.184,10,.051);
  }
  box(m.wall,0,4.816,2.413,4.301,.207,7.737);
  box(m.oak,0,3.136,6.091,4.484,3.22,.158);
  panel(m.gold,north,0,3.409,-5.991,3.333,1.578,.071);
  plate(m.steel,north,-1.594,1.594,2.684,4.128,-5.949);
  // Four etched mirror joints frame the landing console.
  for(const x of [-1.286,1.286])box(m.gold,x,3.406,5.936,.013,1.45,.019);
  for(const y of [2.864,3.944])box(m.gold,0,y,5.931,3.199,.015,.014);
  box(m.oak,0,lifts+.49,5.631,2.413,.653,.529);
  for(const x of [-.973,-.333,.333,.973]){
    box(m.walnut,x,lifts+.466,5.349,.038,.633,.034);
    box(m.ink,x,lifts+.481,5.313,.093,.093,.051);
    box(m.walnut,x,lifts+.128,5.63,.071,.251,.393);
  }
  disc(m.blue,0,lifts+.95,5.631,.133,.283,10,.173);
  for(let i=0;i<13;i++){
    const a=i*2.39996,r=.104+.009*i;
    const x=r*Math.cos(a),z=5.631+r*Math.sin(a), y=lifts+1.207+.113*Math.cos(i*1.123);
    m.leaf.strut([0,lifts+1.012,5.631],[x,y,z],.019);
    disc(i%2===0?m.scarlet:m.cream,x,y,z,.065,.073,5,.037);
  }
  for(const side of both) {
    box(m.brass,side*.818,4.649,1.332,.091,.142,9.104);
    box(m.gold,side*.919,4.636,1.332,.051,.167,9.109);
    for(const z of [-3.716,-.372,2.866,5.618])disc(m.lamp,side*1.343,4.699,z,.089,.073,8);
  }
  for(const z of [-3.22,.142,3.274,5.886])box(m.gold,0,4.637,z,1.709,.123,.094);
  chandelier(s,-1.824,1.038);
  chandelier(s,1.499,.813);
  chandelier(s,4.549,.743);
}
