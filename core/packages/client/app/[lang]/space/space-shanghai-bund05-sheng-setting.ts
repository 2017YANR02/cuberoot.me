import { localFace, type Face, type Point } from './space-shanghai-block';
import { at } from './space-bund-nissin-kit';
import { pair, range, type Hall } from './space-shanghai-bund05-sheng-kit';

export const tableHeight=.753;

// A back hoop with a shallow rake opens up above the tightly padded seat.
// The continuous inner panel and the timber rail share the same sections.
export function chair(k:Hall,f:Face) {
  const {draw,box,shade,m}=k;
  const oak=draw(m.walnut),pad=draw(m.flax),seam=draw(m.rail);
  shade(f(0,0),.314);
  for(const s of pair) {
    for(const t of pair) {
      const u=.218*s,z=t>0?.175:-.197;
      oak.strut(f(u,.015,z),f(.193*s,.425,.87*z),.038,4,.043);
      box(f,m.iron,[u,.012,z],[.04,.024,.046]);
    }
    oak.strut(f(s*.193,.403,.152),f(s*.233,.733,.161),.035,4,.028);
    oak.strut(f(s*.198,.372,-.166),f(s*.198,.372,.166),.032,4,.054);
    box(f,m.walnut,[0,.372,s*.171],[.407,.061,.028]);
  }
  box(f,m.flax,[0,.433,-.021],[.457,.097,.447],.04);
  const section=(i:number)=>{
    const t=(i/8-.5)*2.42,bend=Math.cos(t);
    const point=(v:number,r:number)=>f((.268+r)*Math.sin(t),.651+v+.022*bend,(.263+r)*bend-.046+v*.192);
    return [point(-.04,.026),point(.146,.026),point(.169,.012),point(.163,-.011),
      point(.146,-.024),point(.111,-.034),point(-.033,-.033),point(-.051,-.006)];
  };
  const edges=range(9).map(section);
  for(const i of range(8)) {
    const a=edges[i],b=edges[i+1];
    for(const j of range(8)) {
      const t=(j+1)%8;
      const q=j===5?pad:j===4||j===6?seam:oak;
      q.quad(a[j],b[j],b[t],a[t]);
    }
  }
  for(const j of range(6)) {
    const a=edges[0],b=edges[8];
    oak.triangle(a[0],a[j+1],a[j+2]);
    oak.triangle(b[0],b[j+2],b[j+1]);
  }
}

function stemware(k:Hall,f:Face,simple:boolean) {
  const {m,turn,cylinder,draw}=k;
  const a=f(0,tableHeight),h=simple?.116:.222;
  const radius=simple?.035:.032;
  if(simple)turn(m.glass,a,[[.025,.001],[.031,.005],[.038,.051],[radius,h]],9);
  else turn(m.glass,a,[[.035,.001],[.004,.006],[.004,.104],[.03,.121],[.043,.144],[.043,.168],[radius,h]],10);
  cylinder(m.steel,f(0,tableHeight+h),radius,.0013,simple?9:10,radius,true);
  draw(m.steel).strut(f(.018,tableHeight+h-.004,.027),f(.024,tableHeight+h-.035,.031),.0012);
}

// Place setting coordinates face away from the guest. Green-glazed rim,
// tucked linen, chopstick rest, spoon and two stem heights read separately.
export function setting(k:Hall,f:Face) {
  const {m,draw,turn,cylinder,box}=k,h=tableHeight;
  const plate=f(0,h);
  cylinder(m.jade,f(0,h+.005),.087,.009,15,.092);
  turn(m.jade,plate,[[.081,.001],[.128,.018],[.126,.023],[.089,.009]],15);
  cylinder(m.gold,f(0,h+.0225),.126,.0015,15,.126,true);
  const fold=draw(m.napkin);
  const cloth=(u:number,v:number,z:number)=>f(u,h+v,z);
  const foot:Point[]=[[-.068,.027],[.062,.027],[.069,.031],[.047,.044],[-.052,.048],[-.072,.034]];
  const front=foot.map(([u,v])=>cloth(u,v,.081)),back=foot.map(([u,v])=>cloth(u,v,-.081));
  for(const i of range(6)) {
    const j=(i+1)%6;
    fold.quad(front[i],back[i],back[j],front[j]);
    if(i>0&&i<5) {
      fold.triangle(front[0],front[i],front[j]);
      fold.triangle(back[0],back[j],back[i]);
    }
  }
  fold.triangle(cloth(-.064,.052,-.089),cloth(.018,.055,.072),cloth(.067,.042,-.091));
  box(f,m.gold,[-.148,h+.005,.003],[.016,.009,.225]);
  box(f,m.bronze,[.168,h+.008,-.042],[.071,.016,.011]);
  const spoon=draw(m.steel);
  const p=f(.19,h+.014,-.079);
  for(const i of range(8)) {
    const rim=(i:number)=>f(.19+.014*Math.cos(Math.PI*i/4),h+.022,-.081-.024*Math.sin(Math.PI*i/4));
    spoon.triangle(p,rim(i),rim(i+1));
  }
  spoon.strut(f(.19,h+.019,-.068),f(.19,h+.01,.105),.008,4,.004);
  for(const x of [.148,.163]) {
    const p=f(x,h+.009,.062);
    draw(m.iron).strut(f(x,h+.022,-.121),p,.006);
    draw(m.gold).strut(p,f(x,h+.005,.115),.007);
  }
  stemware(k,at(f,.115,-.156),false);
  stemware(k,at(f,.202,-.148),true);
}

// Create a local table frame at any position with its +Z along the
// normal of the edge. The chair and its service follow a common radius.
export function rotated(f:Face,angle:number) {
  const a=f(0,0),b=f(1,0);
  return localFace(a[0],a[2],angle+Math.atan2(b[2]-a[2],b[0]-a[0]));
}
