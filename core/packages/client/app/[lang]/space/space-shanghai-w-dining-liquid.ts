import { type Face } from './space-shanghai-block';
import { at } from './space-shanghai-w-hotel-kit';
import { arc, bar, circle, samples, upperHead, type Dining } from './space-shanghai-w-dining-kit';
import { bottle, roundTable, tubChair } from './space-shanghai-w-dining-tables';

function privateSuite(k: Dining) {
  const { m, box, batch, disc, line }=k;
  const f=at(bar,-13.302,16.021);
  // Paired leaves are folded back into the reveal. Both the landing
  // and the window recess remain accessible around the setting.
  const wall=at(bar,-9.531,10.944,Math.PI/2);
  box(bar,[7.862,upperHead,.185],[-13.357,upperHead/2,10.947],m.walnut);
  for (const [x,w] of [[.741,1.487],[7.505,8.231]]) {
    box(wall,[w,upperHead,.154],[x,upperHead/2,0],m.walnut);
    box(wall,[w,.137,.038],[x,.069,-.093],m.coal);
    box(wall,[w,.063,.033],[x,3.23,-.087],m.brass);
    box(wall,[w,.042,.047],[x,3.22,.098],m.filament);
  }
  box(wall,[1.927,.776,.173],[2.435,3.053,0],m.walnut);
  box(wall,[2.018,.071,.224],[2.435,2.67,0],m.brass);
  for(const sign of [-1,1]) {
    const jamb=2.436+sign*.947;
    box(wall,[.081,2.681,.199],[jamb,1.34,0],m.brass);
    const leaf=at(wall,jamb,.061,sign*.106);
    box(leaf,[.919,2.55,.052],[sign*.46,1.29,.074],m.oak);
    box(leaf,[.724,2.297,.024],[sign*.461,1.3,.103],m.walnut);
    box(leaf,[.038,.591,.087],[sign*.747,1.024,.151],m.honey);
  }
  for (let i=-4;i<=4;i++) {
    box(f,[.747,2.883,.081],[i*.797,1.69,-4.936],i%2 ? m.oak:m.walnut);
    box(f,[.022,2.902,.027],[i*.797+.392,1.695,-4.921],m.brass);
  }
  box(f,[7.432,.032,.083],[0,3.141,-4.879],m.filament);
  box(f,[5.33,.126,.715],[0,.899,-4.392],m.cream);
  box(f,[5.146,.852,.621],[0,.431,-4.417],m.coal);
  for (let i=-3;i<=3;i++) {
    box(f,[.695,.699,.035],[i*.715,.439,-4.106],m.walnut);
    box(f,[.116,.022,.034],[i*.715,.721,-4.073],m.brass);
  }
  for (const x of [-2.095,2.095]) {
    k.turned(f(x,.963,-4.361),[[.111,0],[.166,.259],[.073,.438],[.058,.668],[.081,.699]],m.blue,12);
    disc(f(x,1.396,-4.361),.079,.024,m.honey);
  }
  // Gathered textile panels frame just the two end reveals. Their
  // leading edges stop on the room side of the original curved glazing.
  for (const [x,v,yaw] of [[-16.795,19.516,.487],[-10.119,21.934,.263]]) {
    const curtain = at(bar,x,v,yaw);
    const hem=(i:number,h:number,span:number) => curtain((i-8)*span/16,h,.051*Math.cos(i*Math.PI)+.026*Math.cos(2.31*h));
    box(curtain,[.914,.121,.225],[0,upperHead-.065,0],m.walnut);
    for (let i=0;i<16;i++) {
      for (const [lo,hi,w0,w1] of [[.018,1.121,.806,.531],[1.121,upperHead-.107,.531,.798]]) {
        batch(m.flax).quad(hem(i,lo,w0),hem(i,hi,w1),hem(i+1,hi,w1),hem(i+1,lo,w0));
      }
    }
    box(curtain,[.568,.049,.185],[0,1.121,.001],m.brass);
  }
  // Indigo broadloom and a ring of alternating woven petals. A single
  // carpet thickness is added to the table and chair feet.
  disc(f(0,.008),3.332,.018,m.carpet,48);
  for(let i=0;i<36;i++) {
    const t=circle*i/36;
    const p=(r:number,d:number)=>arc(f,r,.0188,t+d);
    batch([m.oxblood,m.amber,m.aqua,m.flax][i%4]).quad(p(2.181,0),p(2.814,.075),p(3.25,0),p(2.811,-.079));
    batch(m.flax).quad(p(2.103,0),p(2.103,circle/36),p(2.147,circle/36),p(2.147,0));
  }
  const raised:Face=(x,y,z)=>f(x,y+.017,z);
  roundTable(k,raised,1.548,10,m.coal,true);
  // The small branching chandelier sits inside an annular gold reflector.
  const h=upperHead;
  disc(f(0,h-.067),2.49,.144,m.brass,36,2.432);
  disc(f(0,h-.141),2.223,.041,m.oak,36);
  for(const r of [2.281,1.721]) {
    batch(r>2?m.filament:m.honey).chain(samples(36,i=>arc(f,r,h-.172,circle*i/36)),.048,4,true);
  }
  disc(f(0,2.939),.072,.727,m.honey,10);
  for(let i=0;i<10;i++) {
    const branch=at(f,0,0,i*circle/10),h0=2.443+.084*(i%3);
    line(branch,[[0,2.708,0],[.426,h0,0],[.822,h0+.144,0],[1.091,h0+.028,.09]],.026,m.brass);
    line(branch,[[.642,h0+.08,0],[.914,h0+.213,-.183],[1.253,h0+.167,-.219]],.023,m.honey);
    for (const [u,y,v] of [[1.091,h0+.028,.09],[1.253,h0+.167,-.219]]) {
      disc(branch(u,y,v),.041,.046,m.honey,6);
      disc(branch(u,y-.098,v),.055,.172,m.opal,6,.012);
    }
  }
}

function lounge(k:Dining) {
  const { m, box, disc, batch, turned }=k;
  const f = at(bar,9.376,14.141,Math.PI/2);
  box(f,[7.451,.246,.827],[0,.134,0],m.coal);
  box(f,[7.563,.074,.883],[0,.269,0],m.brass);
  for(let i=-10;i<=10;i++) {
    box(f,[.348,.729,.196],[i*.354,.743,-.327],m.jade);
    box(f,[.348,.148,.684],[i*.354,.372,.096],m.jade);
  }
  for (const x of [-2.361,0,2.361]) {
    const seat=at(f,x,1.067);
    disc(seat(0,.033),.296,.065,m.brass,10,.336);
    disc(seat(0,.364),.06,.633,m.coal,8,.086);
    disc(seat(0,.687),.504,.062,m.basalt,16,.491);
    turned(seat(0,.718),[[.063,0],[.043,.103],[.069,.151]],m.honey,8,true);
    disc(seat(0,.919),.074,.115,m.opal,8,.091);
    for (const dx of [-.269,.269]) {
      turned(seat(dx,.718,.138),[[.038,.001],[.006,.007],[.005,.101],[.074,.164]],m.clear,8);
    }
    const wicker=at(seat,.224,.859,.263);
    disc(wicker(0,.427),.261,.086,m.amber,10);
    for(const sign of [-1,1]) {
      for(const d of [-1,1])batch(m.coal).strut(wicker(sign*.211,.012,d*.22),wicker(sign*.158,.394,d*.154),.028);
    }
    const rim=(n:number,h:number)=>wicker(.303*Math.sin(n*.262),h,.282*Math.cos(n*.262));
    for (let i=-5;i<=5;i++)batch(m.brass).strut(rim(i,.449),rim(i,.89-.009*i*i),.019);
    batch(m.walnut).chain(samples(11,i=>rim(i-5,.892-.009*(i-5)**2)),.037);
    batch(m.walnut).chain(samples(11,i=>rim(i-5,.456)),.032);
  }
}

// A curved booth faces the window without occupying the strip directly
// against the glazing. Its section forms a low plinth and a deep seat.
function windowBooth(k:Dining) {
  const { m, disc, turned, batch }=k;
  const f=at(bar,-1.69,19.602,.214);
  const profile=[
    [1.23,.001],[1.23,.247],[1.148,.269],[1.147,.392],[1.192,.454],
    [1.744,.454],[1.809,.985],[1.853,1.029],[1.987,1.029],[1.927,.226],[1.74,.001],
  ];
  const panels=[m.coal,m.honey,m.jade,m.jade,m.jade,m.jade,m.jade,m.brass,m.walnut,m.coal];
  const node=(j:number,i:number)=>arc(f,profile[i][0],profile[i][1],Math.PI+.221+j*(Math.PI-.442)/14);
  for (let j=0;j<14;j++) {
    for (let i=0;i<profile.length-1;i++) {
      batch(panels[i]).quad(node(j,i),node(j+1,i),node(j+1,i+1),node(j,i+1));
    }
    batch(m.jade).strut(node(j,5),node(j,6),.033);
    batch(m.filament).strut(node(j,1),node(j+1,1),.018);
  }
  for(const j of [0,14]) {
    for(const [i,l,r] of [[1,2,3],[1,3,4],[1,4,5],[1,5,9],[1,9,10],[1,10,0],[5,6,9],[6,7,8],[6,8,9]]) {
      batch(m.walnut).triangle(node(j,i),node(j,j===0?l:r),node(j,j===0?r:l));
    }
  }
  for (const x of [-.619,.619]) {
    const table=at(f,x,-.362);
    disc(table(0,.038),.257,.076,m.brass,8,.281);
    disc(table(0,.369),.056,.607,m.coal,8,.084);
    disc(table(0,.676),.403,.057,m.brass,12,.387);
    disc(table(0,.71),.393,.019,m.basalt,12);
    for (const sign of [-1,1]) {
      const u=sign*.16;
      turned(table(u,.72),[[.044,.001],[.006,.011],[.006,.124],[.087,.196]],m.clear,7);
      disc(table(u,.893),.052,.009,sign<0?m.oxblood:m.amber,7);
    }
    batch(m.brass).strut(table(0,2.671),table(0,upperHead),.027);
    disc(table(0,2.669),.146,.183,m.brass,10,.295);
    disc(table(0,2.507),.271,.152,m.opal,10,.106);
  }
  const art=at(bar,10.278,14.034,Math.PI/2);
  k.box(art,[7.329,1.629,.107],[0,2.162,0],m.coal);
  for(let i=0;i<8;i++) {
    const curve=samples(24,j=>{
      const x=6.97*(j/23-.5);
      return [x,2.135+(i-3.5)*.102+.303*Math.sin(1.613*x+i*.227)] as [number,number];
    });
    k.inlay(art,curve,.037,.061+i*.003,i%3?m.brass:m.lilac);
  }
}

export function liquid(k:Dining) {
  privateSuite(k);
  windowBooth(k);
  lounge(k);
  const { m, box, disc, batch }=k;
  const f=at(bar,4.814,7.023);
  box(f,[8.373,3.032,.223],[0,1.624,-3.206],m.coal);
  for (const x of [-3.844,-1.924,0,1.924,3.844]) {
    box(f,[.056,2.478,.477],[x,1.845,-2.978],m.brass);
  }
  box(f,[7.991,.971,.834],[0,.487,-2.712],m.walnut);
  box(f,[8.161,.077,.935],[0,1.001,-2.735],m.basalt);
  for (let i=0;i<3;i++) {
    const h=1.157+i*.646;
    box(f,[7.837,.056,.39],[0,h,-2.928],m.brass);
    box(f,[7.832,.022,.057],[0,h-.029,-2.744],h>1.9?m.lilac:m.filament);
    for (let j=0;j<8;j++) {
      const x=(Math.floor(j/2)-1.5)*1.924+((j%2)-.5)*.597;
      bottle(k,f,x,h+.028,-2.937,8*i+j);
    }
  }
  box(f,[7.848,.957,1.159],[0,.544,0],m.basalt);
  box(f,[7.684,.161,1.089],[0,.084,0],m.brass);
  box(f,[8.133,.105,1.347],[0,1.059,0],m.brass);
  box(f,[8.181,.052,1.382],[0,1.13,0],m.basalt);
  for (let i=-14;i<=14;i++) {
    const x=i*.247;
    for(const s of [-1,1])batch(m.brass).strut(f(x,.207,.599),f(x+s*.115,.958,.599),.016);
  }
  box(f,[7.681,.034,.044],[0,.971,.603],m.filament);
  for (let i=-2;i<=2;i++) {
    const x=i*1.265;
    tubChair(k,at(f,x,1.126,.046*i),m.jade,.291);
    disc(f(x,1.161,.328),.093,.009,m.walnut,8);
    k.turned(f(x,1.166,.328),[[.032,0],[.044,.118]],m.clear,8);
    batch(m.brass).strut(f(x,2.693,.317),f(x,upperHead,.317),.022);
    disc(f(x,2.672,.317),.077,.121,m.honey,8,.233);
    disc(f(x,2.527,.317),.221,.185,m.opal,10,.081);
  }
}
