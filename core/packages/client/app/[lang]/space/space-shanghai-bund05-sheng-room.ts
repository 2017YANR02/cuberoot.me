import type { Face } from './space-shanghai-block';
import { at } from './space-bund-nissin-kit';
import { C, S, ceiling, grid, north, pair, range, rear, station, unit, type Hall } from './space-shanghai-bund05-sheng-kit';
import { diningWindows, meet } from './space-shanghai-bund05-sheng-windows';

// The two long edges of the room are not perpendicular to the river.
// A clipped grid supports sub-metre contact shadows and the walking mesh.
function finishes(k:Hall) {
  const {m,draw,local,box,cylinder,lamp}=k;
  const [x,z]=local[4],u=local[6][0],[a,,b]=north(0,0);
  const [last]=meet(k.side,rear,.156,0),stop=k.side(last,0,.156)[2];
  const east=(v:number)=>v<z ? u-.128+v*(x-u)/z :
    x-.128+(v-z)*(local[1][0]-x)/(local[1][1]-z);
  const west=(v:number)=>v<b ? a-(v-b)*S/C : a+(v-b)*C/S;
  function field(floor:boolean) {
    const h=floor?0:ceiling, q=draw(floor ? m.oak : m.white);
    const n=floor?35:24;
    for(const [begin,end] of [[.114,z],[z,b],[b,stop]]) {
      const rows=Math.ceil((end-begin)/(floor?.267:.563)),pitch=(end-begin)/rows;
      for(const i of range(rows)) {
        const j=begin+pitch*i,t=j+pitch,left=east(j)-west(j),right=east(t)-west(t);
        const near=(x:number)=>grid(west(j)+left*x/n,h,j);
        const far=(x:number)=>grid(west(t)+right*x/n,h,t);
        for(const l of range(n))
          if(floor)q.quad(near(l),far(l),far(l+1),near(l+1));
          else q.quad(near(l),near(l+1),far(l+1),far(l));
        if(!floor||!i)continue;
        const w=left-.146,p=west(j)+.021;
        draw(m.walnut).quad(grid(p,.001,j),grid(p,.001,j+.004),
          grid(p+w,.001,j+.004),grid(p+w,.001,j));
        for(let dx=1.741+(i*1.609)%2.15;dx<w-.317;dx+=2.66) {
          const x=p+dx;
          draw(m.walnut).quad(grid(x,.001,j+.004),grid(x,.001,t),grid(x+.004,.001,t),grid(x+.004,.001,j+.004));
        }
      }
    }
  }
  field(true);field(false);
  for(const [pixel,span] of [[496,268],[592,353],[639,362]]) {
    const f=station(pixel,232+span*.5),w=span*unit;
    box(f,m.white,[0,ceiling-.053,0],[w,.107,.27]);
    for(const s of pair)box(f,m.iron,[0,ceiling-.108,s*.081],[w-.051,.012,.021]);
    for(const i of range(7)) {
      const u=w*(i-3)/7;
      cylinder(m.iron,f(u,ceiling-.115),.066,.018,9);
      cylinder(m.opal,f(u,ceiling-.128),.037,.012,8);
      lamp(f(u,ceiling-.197),.25);
    }
  }
  for(const y of [305,491]) {
    const f=station(563,y);
    box(f,m.iron,[0,ceiling-.004,0],[2.228,.011,.182]);
    for(const j of range(4))box(f,m.lime,[0,ceiling-.016,-.06+j*.04],[2.219,.019,.022]);
  }
  for(const [i,y] of [335,482].entries()) {
    const f=station(591,y);
    cylinder(m.lime,f(0,ceiling/2),i?.379:.338,ceiling,18);
    cylinder(m.walnut,f(0,.069),i?.392:.351,.139,18);
    cylinder(m.white,f(0,ceiling-.047),i?.407:.366,.097,18);
  }
}

// The grid leaves are separate from their supporting wall. The follow-on
// link at the cellar and the corridor to the rooms can open independently.
export function leaves(k:Hall,f:Face,width:number,panels:number,doors:boolean) {
  const {m,box,lightbox,lamp,draw}=k;
  const w=width/panels;
  for(const i of range(panels)) {
    const x=(i-(panels-1)/2)*w,leaf=at(f,x);
    const a=-w/2+.004,b=w/2-.004;
    lightbox(leaf,m.paper,a,b,.043,2.716,.024,.369);
    lightbox(leaf,m.lime,a,b,.043,2.716,-.003,2.93);
    for(const u of [-.5,0,.5]) {
      if((i&&u===-.5)||(doors&&i===panels-1&&u===.5))continue;
      box(leaf,m.iron,[w*u,1.371,.043],[u===0?.014:.038,2.699,.053]);
    }
    for(const h of [.051,.429,1.097,1.852,2.463,2.702])
      box(leaf,m.iron,[0,h,.054],[w-.033,.024,.064]);
    if(doors) {
      const p=(i%2===0?1:-1)*(w/2-.098);
      for(const h of [.878,1.331])
        draw(m.bronze).strut(leaf(p,h,.072),leaf(p,h,.16),.019,6);
      draw(m.bronze).strut(leaf(p,.838,.16),leaf(p,1.371,.16),.025,7);
    }
    if(!doors)lamp(leaf(0,2.509,.298),.22);
  }
  box(f,m.iron,[0,.031,.044],[width,.059,.094]);
  box(f,m.iron,[0,2.725,.059],[width,.073,.121]);
  box(f,m.opal,[0,2.692,.112],[width-.072,.013,.034]);
}

function partitions(k:Hall,width:number,end:number) {
  const {m,lightbox,box,lamp}=k;
  const lobby=288*unit,opening=-end-lobby;
  lightbox(rear,m.lime,-lobby,0,0,ceiling,0);
  box(rear,m.oak,[-lobby/2,.051,.027],[lobby,.103,.061]);
  box(rear,m.lime,[-lobby/2,ceiling-.064,.173],[lobby,.128,.352]);
  box(rear,m.opal,[-lobby/2,ceiling-.131,.102],[lobby-.182,.013,.041]);
  for(const i of range(8))lamp(rear(-.692-i*1.565,ceiling-.225,.238),.703);
  lightbox(rear,m.white,end,-lobby,2.748,ceiling,0);
  leaves(k,at(rear,end+opening/2),opening,4,true);
  lightbox(north,m.white,0,width,2.748,ceiling,0);
  const gate=40*unit;
  leaves(k,at(north,gate/2),gate,2,true);
  leaves(k,at(north,(gate+width)/2),width-gate,8,false);
}

export function diningRoom(k:Hall) {
  const {width,end}=diningWindows(k);
  finishes(k);
  partitions(k,width,end);
}
