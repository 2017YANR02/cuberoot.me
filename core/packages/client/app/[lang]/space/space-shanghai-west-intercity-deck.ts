import type { Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';
import { outdoorChair, outdoorTable } from './space-shanghai-west-intercity-forecourt';
import { cup } from './space-shanghai-west-intercity-fittings';
import { floor, pi, twoPi, side, signs, type IC } from './space-shanghai-west-intercity-kit';

function parasol(k:IC,x:number,z:number,shut:boolean) {
  const {drum,m}=k;
  drum(m.black,x,.073,z,.312,.097,.284,12);
  drum(m.steel,x,1.438,z,.031,2.806,.031,9);
  drum(m.black,x,2.871,z,.056,.093,.043,9);
  drum(m.steel,x,shut?1.317:1.921,z,.056,.148,.058,9);
  // The scallops sag between ribs, with their own short folded valance.
  function gore(u:number,t:number,fold=0):Vec3 {
    const arc=u*twoPi/8;
    const scallop=Math.sin(pi*(u-Math.floor(u)));
    const radius=shut?.038+(.082+.051*scallop)*t:.034+1.392*t*(1-.063*scallop);
    const y=2.824-(shut?1.732*t:.502*t+.063*scallop*t+.062*Math.sin(pi*t))-fold;
    return [x+Math.sin(arc)*radius,y,z+Math.cos(arc)*radius];
  }
  for(let i=0;i<8;i++){
    for(let j=0;j<3;j++){
      const u=i+j/3,v=i+(j+1)/3;
      for(const a of [0,.5]) m.linen.quad(gore(u,a),gore(u,a+.5),gore(v,a+.5),gore(v,a));
      m.linen.quad(gore(u,1),gore(u,1,.119),gore(v,1,.119),gore(v,1));
    }
    const rim=gore(i,1),mid=gore(i,.5);
    if (!shut) {
      m.steel.chain([[x,2.793,z],[mid[0],mid[1]-.019,mid[2]],rim],.018,5);
      m.steel.strut([x,1.92,z],mid,.013,5);
    }
    m.ash.strut(rim,gore(i,1,.123),.015,4);
  }
  if (shut) drum(m.ash,x,1.517,z,.145,.062,.145,12);
}

function trough(k:IC,plants:Plants,x:number,z:number,yaw:number,n:number) {
  const {box,m,drum}=k;
  const c=Math.cos(yaw),s=Math.sin(yaw),w=.638*n;
  const at=(u:number,h:number,d=0):Vec3=>[x+u*c-d*s,h,z+u*s+d*c];
  box(m.black,...at(0,.074),w-.162,.102,.594,yaw);
  box(m.fin,...at(0,.342),w,.495,.732,yaw);
  box(m.walnut,...at(0,.593),w-.105,.023,.624,yaw);
  for(let j=0;j<n;j++) {
    const u=(j+.5)*.638-w/2;
    const h=.75+.094*Math.cos(z+2.37*j);
    drum(m.walnut,...at(u,.706),.024,.25,.017,5);
    plants.bush(...at(u,.614),.446,h-.065,(j+Math.round(x))%3===0);
    for(let i=0;i<14;i++){
      const a=i*2.39996,d=.248+.109*Math.cos(6.111*i+z);
      const l=.238+.194*Math.sin(i*1.23+u);
      const root=at(u+d*Math.cos(a),h+l*.74,d*Math.sin(a));
      const tip=at(u+(d+.123)*Math.cos(a),h+l*1.144+.052,(d+.124)*Math.sin(a));
      const v=at(u+(d+.071)*Math.cos(a+.117),h+l+.086,(d+.079)*Math.sin(a+.117));
      (i%3?m.leaf:m.moss).triangle(root,v,tip);
    }
  }
}

// The visible western platform is independent of the bridge network.
// It stops before Yunxiu Road. The inner edge follows the skewed window.
export function terrace(k:IC,material:MaterialFactory) {
  const {m,plan,slab,drum,box,pane}=k;
  const garden=new Plot(material,k.font,0,0,'IntercityHotel terrace planters');
  const plants=new Plants(garden);
  const nw=plan[plan.length-1],sw=plan[0];
  const west=(z:number)=>nw[0]+(sw[0]-nw[0])*(z-nw[1])/(sw[1]-nw[1]);
  const a=-14.822,b=15.915,left=-41.402;
  const corners:Point[]=[[west(a),a],[left,a],[left,b],[west(b),b]];
  slab(m.terrace,corners,-.48,.011);
  slab(m.terrace,[[west(a),a],[left,a],[left,b],[west(b),b]],-floor[1]-.298,-floor[1]-.016);
  for(const x of [-39.48,-31.132]){
    for(const z of [-12.823,-4.18,4.623,13.192]){
      drum(m.ash,x,-3.07,z,.333,5.205,.334,14);
      drum(m.charcoal,x,-5.392,z,.367,.547,.368,14);
      drum(m.steel,x,-.536,z,.574,.172,.554,14);
      box(m.black,x,-.642,z+.82,.39,.429,.127);
      box(m.lamp,x,-.846,z+.82,.344,.053,.089);
      box(m.dark,x,-.564,z+.457,.117,.191,.773);
    }
    box(m.ash,x,-.614,(a+b)/2,.476,.311,b-a);
  }
  for(let i=0;i<3;i++){
    const {at,yaw,len}=side(corners[i],corners[i+1]);
    const n=Math.ceil(len/1.645);
    box(m.steel,...at(len/2,-.28,.009),len,.52,.062,yaw);
    box(m.amber,...at(len/2,-.079,.043),len,.037,.021,yaw);
    box(m.steel,...at(len/2,.076,-.096),len,.139,.103,yaw);
    box(m.black,...at(len/2,1.143,-.096),len,.057,.06,yaw);
    for(let j=0;j<n;j++){
      const u=j*len/n,v=(j+1)*len/n;
      box(m.steel,...at(u+.032,.631,-.096),.038,1.026,.052,yaw);
      pane(m.glass,at,u+.052,v+.009,.143,1.115,-.105);
      for (const h of [.252,1.039])box(m.steel,...at(u+.079,h,-.12),.117,.037,.043,yaw);
    }
  }
  // Deck boards have open joints over a continuous waterproof tray.
  for(let i=0;i<145;i++){
    const z=-13.613+i*.195;
    const x0=-40.223,x1=-31.054;
    const seam=-37.65+1.975*(i%3);
    for (const [u,v] of [[x0,seam-.008],[seam+.008,x1]]) {
      box((i%9===2 || i%13===8)?m.walnut:m.oak,(u+v)/2,.023,z,v-u,.024,.189);
    }
  }
  for(const z of [-12.15,-6.345,-.541,5.263,11.067])
    trough(k,plants,-40.799,z,pi/2,6);
  for(const z of [-14.223,15.354])for(const x of [-38.334,-33.283])trough(k,plants,x,z,0,5);
  for(const [i,z] of [-8.17,-3.14,1.89,6.92,11.95].entries()) {
    const x=i%2?-35.942:-37.206;
    outdoorTable(k,x,.035,z);
    parasol(k,x,z,i===2);
    for(const j of [-1,0,1]){
      const t=j*1.97+.384*i;
      outdoorChair(k,x+.969*Math.sin(t),.035,z-.969*Math.cos(t),t);
    }
    if(i===1||i===3)for (const s of signs)cup(k,x+s*.222,.779,z+.114*s,.927);
  }
  // Parked glazed leaves and twin pull-bars remain on the inside of
  // the mullions. The opening itself is unobstructed.
  const {at,yaw,len}=side(nw,sw);
  const span=len/Math.ceil(len/2.54);
  for (const s of signs) {
    const end=(2.5+.54*s)*span;
    const u=end+s*.481*span;
    pane(m.glass,at,u-.483*span,u+.483*span,.122,2.695,-.153);
    for (const h of [.097,2.691])box(m.steel,...at(u,h,-.155),.968*span,.094,.06,yaw);
    box(m.steel,...at(end,1.392,-.157),.053,2.598,.053,yaw);
    m.black.strut(at(end+.105*s,.852,-.218),at(end+.105*s,1.821,-.218),.031,6);
    for(const h of [.927,1.738])m.black.strut(at(end+.105*s,h,-.218),at(end+.105*s,h,-.146),.022,5);
  }
  plants.flush();
  return garden.finish();
}
