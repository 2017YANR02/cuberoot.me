import { type Face } from './space-shanghai-block';
import { at } from './space-shanghai-w-hotel-kit';
import { circle, samples, type Dining } from './space-shanghai-w-dining-kit';
import { bottle } from './space-shanghai-w-dining-tables';

function range(k: Dining, f: Face, height: number, grill: boolean) {
  const { m, box, disc, batch, line, turned }=k;
  box(f,[8.12,height,.168],[0,height/2,0],m.coal);
  box(f,[8.046,.791,1.084],[0,.439,.576],m.steel);
  box(f,[8.117,.087,1.163],[0,.852,.622],m.basalt);
  for (let i=-4;i<=4;i++) {
    const x=i*.875;
    box(f,[.827,.538,.041],[x,.427,1.126],m.coal);
    box(f,[.348,.042,.053],[x,.619,1.164],m.steel);
    box(f,[.022,1.034,.015],[x,.897+.522,.091],m.brass);
  }
  for (const h of [1.047,1.251,1.456,1.664,1.875]) box(f,[8.006,.019,.015],[0,h,.103],m.steel);
  box(f,[7.86,.411,1.417],[0,2.332,.755],m.steel);
  box(f,[7.891,.108,1.468],[0,2.147,.763],m.brass);
  box(f,[7.638,.037,.074],[0,2.091,1.27],m.opal);
  box(f,[5.942,height-2.488,.807],[0,(height+2.488)/2,.503],m.coal);
  for(let i=-14;i<=14;i++) box(f,[.064,.194,.051],[i*.253,2.364,1.472],m.coal);
  batch(m.brass).strut(f(-3.57,1.823,.317),f(3.57,1.823,.317),.034,6);
  for(const x of [-3.57,3.57]) batch(m.brass).strut(f(x,1.823,.317),f(x,1.823,.053),.033);
  for (const x of [-3.47,-2.93,-2.39,-1.85,-1.31]) {
    line(f,[[x,1.749,.307],[x,1.847,.307],[x,1.847,.361],[x,1.399,.361]],.031,m.steel);
    const pan = at(f,x,.362);
    const ring=samples(12,i=>pan(.189*Math.cos(i*circle/12),1.343+.189*Math.sin(i*circle/12)));
    const b=batch(m.brass);
    for(let i=0;i<12;i++) b.triangle(ring[i],ring[(i+1)%12],pan(0,1.343,.056));
    b.chain(ring,.019,4,true);
  }
  if(grill) {
    const oven=at(f,1.847,.774);
    box(oven,[2.387,1.02,.907],[0,1.387,0],m.oxblood);
    box(oven,[2.168,.823,.087],[0,1.387,.483],m.coal);
    box(oven,[1.873,.512,.051],[0,1.348,.544],m.shadow);
    for (let j=0;j<15;j++) {
      const x=-.805+j*.114;
      box(oven,[.092,.071+.039*Math.cos(j*6.61),.031],[x,1.177+.017*Math.cos(j*18.773),.577],j%3?m.filament:m.oxblood);
    }
    for (const y of [1.253,1.399]) box(oven,[1.919,.022,.047],[0,y,.593],m.steel);
    for (const x of [-.867,.867]) box(oven,[.092,.088,.227],[x,1.721,.607],m.steel);
    batch(m.walnut).strut(oven(-.928,1.721,.709),oven(.928,1.721,.709),.082,8);
  }
  for(const x of (grill ? [-3.19,-2.13,-1.08] : [-3.14,-1.946,-.752,.442,1.636,2.83])) {
    disc(f(x,.942,.762),.311,.113,m.coal,10,.259);
    turned(f(x,.987,.762),[[.117,0],[.236,.061],[.30,.162],[.284,.172],[.168,.063]],m.steel,12,true);
    batch(m.walnut).strut(f(x+.241,1.109,.79),f(x+.463,1.199,.846),.043,6);
    for(let i=0;i<5;i++) {
      const t=i*circle/5;
      disc(f(x+.114*Math.cos(t),1.076,.762+.114*Math.sin(t)),.05,.061,i%2?m.oxblood:m.jade,6,.034);
    }
  }
}

function steamers(k:Dining, f:Face, h:number, opened:boolean) {
  const { m, disc, turned }=k;
  turned(f(0,h),[[.212,0],[.212,.315],[.191,.315],[.191,.247]],m.amber,10,opened);
  for(let i=0;i<3;i++) {
    const y=h+i*.105;
    turned(f(0,y+.023),[[.216,0],[.216,.019]],m.oak,10);
  }
  if (opened) {
    for(let i=0;i<6;i++) {
      const t=i*circle/6, atBun=f(.116*Math.cos(t),h+.247,.116*Math.sin(t));
      turned(atBun,[[.043,0],[.055,.04],[.041,.073],[.013,.092]],m.china,7,true);
    }
  } else {
    disc(f(0,h+.337),.194,.049,m.oak,12,.221);
    disc(f(0,h+.375),.042,.038,m.brass,8);
  }
}

function bakery(k:Dining, f:Face) {
  const {m,box,disc,batch,turned}=k;
  for (let i=0;i<3;i++) {
    const x=-.817+i*.813;
    box(f,[.766,.028,.528],[x,1.097,.041],m.coal);
    for (let j=0;j<6;j++) {
      const tray=at(f,x+.228*((j%3)-1),-.076+Math.floor(j/3)*.232,.076*j);
      if(i===0) {
        // Scored crescent rolls on the first slate.
        for(let step=-2;step<=2;step++) {
          const r=.084-.023*Math.abs(step);
          batch(step%2?m.amber:m.oak).strut(tray(.034*(step-.57),1.144,(step-.5)**2*.009),
            tray(.034*(step+.57),1.144,(step+.5)**2*.009),r,6);
        }
      } else {
        turned(tray(0,1.111),[[.067,0],[.084,.049],[.064,.054]],m.amber,8,true);
        disc(tray(0,1.174),.048,.026,i===1?m.oxblood:m.china,7,.06);
        disc(tray(.009,1.196),.018,.023,i===1?m.jade:m.blue,6);
      }
    }
  }
  for (const x of [-1.319,1.319]) {
    batch(m.brass).strut(f(x,1.079,-.24),f(x,1.67,-.24),.028);
    batch(m.brass).strut(f(x,1.67,-.24),f(x,1.67,.43),.028);
  }
  batch(m.clear).quad(f(-1.316,1.671,-.229),f(-1.316,1.671,.423),f(1.316,1.671,.423),f(1.316,1.671,-.229));
  batch(m.clear).quad(f(-1.316,1.671,.423),f(-1.316,1.317,.429),f(1.316,1.317,.429),f(1.316,1.671,.423));
  box(f,[2.625,.025,.024],[0,1.659,.412],m.opal);
}

export function showKitchen(k:Dining, f:Face, height:number, western=false) {
  const { m,box,disc,batch }=k;
  range(k,f,height,western);
  const pass=at(f,0,3.051);
  box(pass,[7.929,.169,.931],[0,.085,0],m.coal);
  box(pass,[8.058,.878,1.061],[0,.581,0],western?m.walnut:m.basalt);
  box(pass,[8.217,.091,1.228],[0,1.037,0],m.cream);
  box(pass,[8.007,.031,.046],[0,.954,.54],m.filament);
  for (let i=-18;i<=18;i++) {
    box(pass,[.037,.728,.049],[i*.218,.543,.546],m.brass);
  }
  const stations=western?[-2.923,-2.147,-1.365]:[-2.927,-2.101,-1.278,-.469,.36,1.168];
  for (let i=0;i<stations.length;i++) {
    const x=stations[i];
    steamers(k,at(pass,x,.139),1.083,i%2===0);
    box(pass,[.162,.082,.017],[x,1.129,.489],m.coal);
    box(pass,[.124,.016,.009],[x,1.134,.499],m.flax);
  }
  for(const x of [3.161,3.594]) {
    for (let i=0;i<6;i++) disc(pass(x,1.096+.029*i,.123),.18,.028,m.china,10,.151);
  }
  if(western)bakery(k,at(pass,.953,.015));
  else for(let i=0;i<6;i++) bottle(k,pass,1.802+i*.193,1.083,.26,i);
  // Articulated copper warming lamps over the pass.
  for (const x of [-3.307,-1.959,-.612,.735,2.082,3.429]) {
    batch(m.coal).strut(pass(x,2.117,.032),pass(x,height,.032),.019);
    disc(pass(x,2.081,.032),.069,.123,m.honey,8);
    disc(pass(x,1.911,.032),.087,.231,m.brass,10,.239);
    disc(pass(x,1.788,.032),.208,.027,m.opal,10);
  }
}
