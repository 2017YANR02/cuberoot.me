import { both, pi, samples } from './space-bund-regent-interiors-kit';
import type { Plan, Point } from './space-shanghai-block';
import { suite } from './space-shanghai-pearl-lodge-suite-plan';
import type { Room } from './space-shanghai-pearl-lodge-suite-craft';

const wet=3.638;
function floor(k:Room) {
  const {m,slab,trim}=k;
  const r=6.668,x=suite.partition+.039,inner=4.602;
  const u=(r*r+suite.shaft**2-inner**2)/(2*suite.shaft);
  const theta=Math.acos(u/r),split=Math.asin(wet/r),end=Math.acos(x/r);
  const edge=(angle:number):Point=>[r*Math.cos(angle),r*Math.sin(angle)];
  const y=.018;
  const arc=samples<Point>(12,t=>{
    const v=1.86+t*(r*Math.sin(theta)-1.86);
    return [suite.shaft-Math.sqrt(inner*inner-v*v),v];
  });
  slab(m.shell,[[x,1.86],...arc,...samples(7,t=>edge(theta+(split-theta)*t)).slice(1),[x,wet]],-.004,y+.004);
  slab(m.shell,[[x,wet],...samples(17,t=>edge(split+(end-split)*t))],-.006,y+.006);
  trim(m.silver,4.549,.022,wet,1.871,.012,.026);
  trim(m.piano,3.762,.0185,4.589,.086,.006,1.541);
  for(let j=0;j<37;j++)trim(m.silver,3.762,.022,3.852+.041*j,.074,.005,.029);
  // The dry floor and the window bay share an open 99 cm approach.
  k.pane(5.079,1.107,wet,.928,2.167);
  for(const y of [.034,2.18])trim(m.silver,5.079,y,wet,.949,.028,.049);
  for(const x of [4.616,5.541])trim(m.silver,x,1.102,wet,.021,2.172,.021);
  for(const y of [.312,1.83])trim(m.silver,4.644,y,wet,.081,.065,.034);
}

// Clipped, elongated six-sided ceramic tiles, staggered so the pointed
// ends of a row meet the shoulders of the neighbouring tiles.
function wetTiles(k:Room) {
  const {m,face,trim}=k;
  const width=1.897,height=2.616;
  trim(m.bronze,0,1.329,0,width,2.622,.011);
  const clip=(pts:Plan,axis:0|1,limit:number,sign:number):Plan=>{
    const result:Plan=[];
    for(let j=0;j<pts.length;j++){
      const a=pts[j],b=pts[(j+1)%pts.length];
      const va=(a[axis]-limit)*sign,vb=(b[axis]-limit)*sign;
      if(va>0)result.push(a);
      if((va>0)!==(vb>0)){
        const t=va/(va-vb);
        result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
      }
    }
    return result;
  };
  const pitch=.162,h=.258,tip=.082;
  for(let row=0;row<9;row++)for(let j=-7;j<=7;j++) {
    const x=(j+(row%2)*.5)*pitch+.023,y=.035+row*(h+tip);
    const a=pitch*.5-.002,b=h*.5-.0015;
    let pts:Plan=[[x-a,y-b],[x,y-b-tip+.001],[x+a,y-b],[x+a,y+b],[x,y+b+tip-.001],[x-a,y+b]];
    pts=clip(clip(pts,0,-width/2,1),0,width/2,-1);
    pts=clip(clip(pts,1,.024,1),1,height,-1);
    if(pts.length>2)k.tone(.809+.113*Math.sin(j*12.354+row*6.731),()=>
      face((j+row)%3===0?m.petal:m.ochre,pts,.0089,.0094));
  }
  // Chrome wire shelf and two unbranded pump bottles on the side of the
  // wet area, opposite the shower riser.
  for(const y of [1.091,1.184]) {
    for(const s of both)trim(m.silver,.369+.172*s,y,.104,.009,.012,.181);
    trim(m.silver,.369,y,.19,.353,.011,.01);
  }
  for(let j=0;j<9;j++)trim(m.silver,.21+.039*j,1.092,.108,.013,.011,.144);
  for(const s of both) {
    const x=.369+s*.069;
    k.coin(m.silver,x,1.091,.026,.029,.024,12);
    k.disc(s>0?m.washed:m.aqua,x,1.189,.115,.046,.183);
    k.disc(m.piano,x,1.294,.115,.027,.029);
    trim(m.silver,x,1.309,.134,.017,.009,.057);
    trim(m.satin,x,1.216,.161,.044,.05,.004);
  }
}

function mixer(k:Room) {
  const {m,trim,box,rod,disc,ring,coin,tube}=k;
  // A pale vertical shower panel in front of a narrow window mullion.
  // The rose-tinted exterior glass belongs to the common shell.
  trim(m.silver,0,1.845,-.034,.073,1.609,.064);
  box(m.washed,0,1.569,.024,.273,2.147,.072,.032);
  trim(m.silver,0,.536,.112,.259,.027,.186);
  for(const s of both)trim(m.silver,s*.135,1.599,.027,.009,2.033,.042);
  for(let j=0;j<3;j++) {
    const h=.862+.161*j;
    coin(m.silver,0,h,.074,.052,.041);
    coin(m.frost,0,h,.104,.042,.033);
    coin(m.silver,0,h,.124,.038,.016);
    trim(j===0?m.petal:m.aqua,0,h+.023,.133,.006,.017,.003);
  }
  // Slender ceiling arm, rain head and visible spray jets.
  rod(m.silver,[0,2.386,.059],[0,2.386,.457],.039);
  disc(m.silver,0,2.331,.457,.018,.131);
  disc(m.silver,0,2.26,.457,.146,.026,.146,1,28);
  disc(m.frost,0,2.243,.457,.13,.012,.13,1,28);
  ring(m.silver,0,2.237,.457,.133,.004,.133,false,24);
  for(const [r,n] of [[.04,8],[.078,12],[.111,18]])for(let i=0;i<n;i++){
    const a=(i+.5)*2*pi/n;
    disc(m.satin,r*Math.cos(a),2.236,.457+r*Math.sin(a),.0042,.008,.0042,1,6);
  }
  // The detachable wand hangs off the right edge. The hose clears both
  // the floor and the glass rather than disappearing into the lower plate.
  coin(m.silver,.078,1.474,.078,.041,.047);
  rod(m.silver,[.075,1.474,.099],[.157,1.469,.132],.032);
  rod(m.silver,[.149,1.397,.134],[.171,1.582,.142],.028);
  rod(m.silver,[.171,1.581,.142],[.205,1.744,.162],.048);
  rod(m.frost,[.174,1.591,.16],[.201,1.731,.179],.024);
  rod(m.silver,[.058,.51,.118],[.058,.461,.118],.028);
  tube(m.silver,[[.058,.464,.117],[.055,.321,.139],[.101,.282,.152],
    [.177,.296,.149],[.211,.414,.14],[.197,.821,.122],[.149,1.403,.134]],.008,36);
}

export function shower(k:Room) {
  floor(k);
  k.place(3.615,0,4.641,-pi/2,()=>wetTiles(k));
  const a=49.2*pi/180;
  k.place(6.527*Math.cos(a),0,6.527*Math.sin(a),a+pi/2,()=>mixer(k));
}
