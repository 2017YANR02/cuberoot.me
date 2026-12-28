import { balcony, court, east, lower, post, sides, stage, theatreSide, type Kit, type Sign, type V } from './space-shanghai-bund-guild-kit';
import { basket, frieze, lintel, windows } from './space-shanghai-bund-guild-joinery';
import { coffer, dragon } from './space-shanghai-bund-guild-coffer';

const stairX=22.06, stairWidth=1.45, run=.28, start=1.12, count=16, rise=(stage-lower)/count;
const land=start+count*run;

function stair(k:Kit,side:Sign) {
  const {m,box}=k;
  const z=(v:number)=>side*(start+land-v);
  for(let i=0;i<count;i++) {
    const tread=start+run*(i+.5),y=lower+rise*(i+1);
    box(m.wood,stairX,y-.051,z(tread),stairWidth,.102,run);
    box(m.red,stairX,y-.019,z(tread-run/2+.006),stairWidth+.023,.036,.049);
    box(m.wood,stairX,y-rise+.014,z(tread-run/2+.036),stairWidth-.092,rise+.037,.046);
  }
  for(const sign of sides){
    const x=stairX+sign*(stairWidth/2-.042);
    const a:V=[x,lower+.932,z(start+.056)],b:V=[x,stage+.932,z(land+.056)];
    m.red.strut(a,b,.076,6);
    m.wood.strut([x,lower-.014,z(start)],[x,stage-.014,z(land)],.121,4,.22);
    for(let i=0;i<=count;i++){
      const v=z(start+run*i+.056);
      m.wood.strut([x,lower+rise*i-.019,v],[x,lower+rise*i+.939,v],i%4===0?.07:.032);
    }
    const rail=x+sign*.127;
    box(m.wood,rail,stage+.465,z(3.59),.053,.078,4.151);
    box(m.red,rail,stage+.91,z(3.59),.094,.085,4.151);
    for(let i=0;i<=14;i++) {
      const v=z(1.519+i*4.144/14);
      m.wood.strut([rail,stage-.006,v],[rail,stage+.919,v],i%7?.032:.086);
    }
  }
  for(const h of [.457,.91])box(m.red,stairX,stage+h,z(1.51),1.58,.078,.082);
  for(let i=0;i<8;i++)box(m.wood,stairX-.682+i*.195,stage+.449,z(1.51),.034,.9,.047);
}

function rail(k:Kit) {
  const {m,box}=k;
  // Bowed uprights project west towards the court. Keep the long narrow
  // bars raised above the solid kickboard, a characteristic of this stage.
  const x=13.269, half=4.01;
  box(m.red,x-.11,stage+.681,0,.117,.084,2*half+.275);
  box(m.red,x-.136,stage+.493,0,.056,.056,2*half);
  box(m.red,x-.076,stage+.097,0,.091,.084,2*half);
  for(let i=0;i<=56;i++){
    const z=half*(i/28-1);
    if(i%14) {
      m.red.strut([x-.093,stage+.099,z],[x-.121,stage+.51,z],.028);
    } else {
      const path:V[]=[[x,stage,z],[x-.169,stage+.353,z],[x-.126,stage+.707,z],[x-.107,stage+.816,z]];
      m.red.chain(path,.077);
      box(m.gold,x-.104,stage+.793,z,.085,.062,.092);
    }
  }
  for(const side of sides){
    const z=half*side;
    for(const h of [.1,.49,.68])box(m.red,14.199,stage+h,z,2.13,h===.68?.091:.056,.096);
    for(let i=1;i<=13;i++)box(m.red,x+.146*i,stage+.29,z,.029,.42,.04);
  }
}

function exhibit(k:Kit,side:Sign) {
  const {m,box,facing,lathe}=k;
  const z=side*(theatreSide-.624);
  box(m.wood,17.84,lower+1.115,z,4.58,2.23,.279);
  for(let i=0;i<4;i++){
    const x=16.16+1.125*i;
    box(m.stone,x,lower+1.16,z-side*.15,1.013,1.996,.044);
    box(m.dark,x,lower+1.459,z-side*.181,.791,.756,.037);
    // Simplified display panels. No counterfeit captions or copied art.
    for(let j=0;j<5;j++) {
      const w=.601+.08*Math.sin(j*1.22+i*4.14);
      box(m.fret,x+.5*(w-.768),lower+.91-.095*j,z-side*.179,w,.024,.016);
    }
    for(let j=0;j<4;j++) {
      const h=.104+.073*Math.sin(j+i);
      box(m.flag,x-.23+.149*j,lower+1.244+h*.5,z-side*.202,.112,h,.017);
    }
    box(m.gold,x,lower+2.168,z-side*.159,.89,.036,.075);
    box(m.lit,x,lower+2.146,z-side*.174,.766,.019,.063);
  }
  const xx=16.62,zz=side*1.882;
  for(const d of sides)for(const e of sides){
    box(m.wood,xx+d*.694,lower+.311,zz+e*.29,.052,.627,.052);
    box(m.gold,xx+d*.694,lower+.039,zz+e*.29,.063,.056,.063);
  }
  box(m.wood,xx,lower+.648,zz,1.52,.112,.72);
  box(m.flag,xx,lower+.719,zz,1.48,.055,.699);
  const l=xx-.734,r=xx+.734,n=zz-.346,s=zz+.346,b=lower+.744,t=b+.352;
  for(const d of sides){
    facing(m.glass,xx+d*.734,(t+b)*.5,zz,t-b,s-n);
    m.glass.quad([l,b,zz+d*.346],[l,t,zz+d*.346],[r,t,zz+d*.346],[r,b,zz+d*.346]);
    for(const e of sides)m.gold.strut([xx+d*.734,b,zz+e*.346],[xx+d*.734,t,zz+e*.346],.015);
  }
  m.glass.quad([l,t,n],[l,t,s],[r,t,s],[r,t,n]);
  // Eaves fragments in each low case, lit from the rim.
  for(let j=-1;j<=1;j++){
    const u=xx+j*.408;
    lathe(m.roll,u,zz,[[b,.108],[b+.041,.142],[b+.127,.103],[b+.158,.009]],8);
    m.roll.strut([u,b+.153,zz-.105],[u,b+.152,zz+.105],.037,6);
  }
  box(m.lit,xx,t,zz+side*.346,1.465,.015,.016);
}

function backdrop(k:Kit) {
  const {m,box,lathe,line}=k;
  box(m.wood,20.18,(stage+6.89)/2,0,.211,6.89-stage,4.061);
  box(m.dark,20.061,stage+1.696,0,.064,2.481,3.698);
  box(m.pale,20.016,stage+1.736,0,.057,1.124,3.135);
  // Three small timber boat silhouettes set into the back screen.
  for(let i=-1;i<=1;i++){
    const z=i*.93, y=stage+1.535+.051*Math.sin(i);
    m.fret.quad([19.98,y,z-.409],[19.98,y+.099,z-.454],[19.98,y+.147,z+.371],[19.98,y-.027,z+.271]);
    for(const d of sides){
      const v=z+d*.159;
      line(m.fret,19.979,y+.047,v,y+.596+d*.07,v,.019);
      m.gold.triangle([19.972,y+.158,v],[19.972,y+.563+d*.067,v],[19.972,y+.191,v+.212]);
    }
  }
  box(m.wood,19.391,stage+.859,0,.608,.095,3.799);
  box(m.gold,19.096,stage+.781,0,.044,.063,3.44);
  for(const sign of sides) {
    for(const d of sides)box(m.wood,19.39+d*.198,stage+.413,sign*1.622,.088,.843,.091);
    lathe(m.opal,19.406,sign*1.573,[[stage+.904,.146],[stage+.937,.194],[stage+1.374,.202],[stage+1.39,.02]],10);
    box(m.wood,20.09,(stage+6.78)/2,sign*4.981,.14,6.78-stage,2.749);
    box(m.wood,20.09,6.123,sign*2.789,.14,1.317,1.696);
    box(m.red,19.983,stage+1.16,sign*3.617,.135,2.355,.125);
  }
}

export function theatre(k:Kit) {
  const {m,box,span,column}=k;
  const z=theatreSide, wing=15.34;
  span(m.paver,12.55,wing,-.302,lower,-4.348,4.348);
  span(m.paver,wing,east,-.31,lower,-z,z);
  span(m.stone,12.39,12.55,court+.001,lower-.065,-3.709,3.709);
  const slab=(x0:number,x1:number,z0:number,z1:number)=>span(m.deck,x0,x1,stage-.206,stage,z0,z1);
  slab(13.083,wing,-4.106,4.106);
  slab(wing,21.28,-z,z);
  slab(21.28,22.84,-1.12,1.12);
  slab(22.84,east,-z,z);
  for(const dir of sides) {
    slab(21.28,22.84,dir*5.199,dir*z);
    stair(k,dir);
    const s=dir*(z-.178);
    box(m.plaster,(wing+east)/2,2.723,s,east-wing,4.92,.356);
    box(m.brick,(wing+east)/2,5.123,s,east-wing,.168,.357);
    box(m.stone,(wing+east)/2,.576,s,east-wing,.43,.395);
    box(m.plaster,wing+.117,5.333,s,.40,.461,.364);
    box(m.dark,wing-.08,5.319,s,.21,.068,.391);
    box(m.pale,wing-.044,5.457,s,.316,.128,.414);
    for (let i=0;i<3;i++) box(m.pale,wing-.168-i*.068,5.592+i*.157,s,.37,.158,.394);
    column(balcony,dir*post,lower,6.303,.181,true);
    for(const x of [15.512,17.882,20.444]) {
      column(x,dir*post,lower,stage-.184,.175);
      column(x,dir*2.676,lower,stage-.184,.143);
    }
    column(15.622,dir*post,stage,6.465,.137);
    column(18.718,dir*post,stage,6.383,.144);
    box(m.wood,16.882,6.126,dir*post,6.859,.276,.195);
    box(m.red,16.526,6.325,dir*post,6.882,.134,.193);
    box(m.red,15.507,stage+.04,dir*5.467,.203,.091,3.369);
    for (const h of [.115,.439,.778]) box(m.red,15.496,stage+h,dir*5.467,.11,.074,3.362);
    for(let i=0;i<12;i++){
      const v=dir*(3.87+.277*i);
      m.fret.strut([15.483,stage+.095,v],[15.483,stage+.798,v],.043);
      for(const h of [.282,.593])m.fret.strut([15.467,stage+h,v],[15.467,stage+h,v+dir*.135],.042);
    }
    windows(k,15.535,stage+.785,dir*5.502,1.558,3.356,6,-1,'theatre');
    lintel(k,15.55,5.661,dir*5.5,3.475,-1,4,.214);
    frieze(k,m.gold,15.323,stage-.126,dir*5.486,.163,3.251,11);
    box(m.wood,15.397,stage-.119,dir*5.487,.13,.246,3.404);
    exhibit(k,dir);
    basket(k,13.358,6.066,dir*2.589);
    // Opposing gilded dragons share one round pearl on the front beam.
    dragon(k,(u,v,h)=>[13.273-h,6.235+v*.68,dir*(.512-u*2.67)],.407,false);
    for(let i=0;i<9;i++){
      const u=13.6+.666*i;
      m.wood.strut([u,stage-.244,dir*1.883],[u,stage-.244,dir*3.752],.128,4,.189);
    }
  }
  for(let i=0;i<22;i++) {
    const x=13.48+i*.316;
    m.wood.strut([x,stage-.237,-2.691],[x,stage-.237,2.691],.064,4,.107);
  }
  for (const x of [13.731,15.42,17.888,20.467]) box(m.wood,x,stage-.337,0,.196,.198,7.687);
  box(m.wood,13.075,stage-.137,0,.176,.287,8.279);
  frieze(k,m.gold,12.982,stage-.128,0,.174,8.132,29);
  lintel(k,13.47,6.229,0,7.942,-1,9);
  box(m.dark,13.291,6.229,0,.022,.272,2.002);
  box(m.gold,13.262,6.284,0,.063,.082,.083);
  box(m.wood,13.365,6.791,0,.412,.194,8.04);
  for(const x of [14.786,17.286,19.762]) {
    box(m.dark,x,stage-.324,0,.134,.104,.109);
    box(m.opal,x,stage-.387,0,.099,.029,.083);
  }
  rail(k);
  coffer(k);
  backdrop(k);
}
