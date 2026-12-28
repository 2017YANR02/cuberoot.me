import { wordmark, type Face } from './space-shanghai-block';
import { boarding, pair, roof, throatHalfWidth, type Pier } from './space-shanghai-bund-pier-east-kit';

// A small bow-on ferry symbol on the suspended blades and desk monitors.
// Its two waterlines are bent to the same profile as the bow.
export function ferry(k:Pier,f:Face,x:number,y:number,z:number,scale:number) {
  const {m,stock,rod}=k;
  const p=(u:number,h:number)=>f(x+u*scale,y+h*scale,z);
  for(const s of pair) {
    const hull=stock(s>0?m.light:m.alloy);
    const a=p(0,-.17),b=p(s*.298,-.247),c=p(s*.425,.036),d=p(0,.169);
    hull.quad(a,s>0?b:d,c,s>0?d:b);
    rod(p(s*.286,.123),p(s*.286,.297),.054*scale,m.light);
    rod(p(s*.177,.285),p(s*.177,.456),.054*scale,m.light);
    const tide=[p(0,-.294),p(s*.143,-.344),p(s*.344,-.294),p(s*.439,-.321)];
    stock(m.go).chain(tide,.05*scale);
  }
  rod(p(-.316,.289),p(.316,.289),.058*scale,m.light);
  rod(p(-.2,.452),p(.2,.452),.056*scale,m.light);
}

export function boardingDoors(k:Pier){
  const {map,m,box,rod,g,font}=k;
  for(const id of [1,2] as const){
    const door=map.portals[id].face;
    const f:Face=(u,h,d=0)=>door(-u,h,-d);
    const main=id===1,w=main?3.393:.945;
    const y=boarding+3.158;
    box(f,[w,.669,.152],[0,y,.225],m.ink);
    for(const s of pair) {
      const x=s*(w*.5-.203);
      rod(f(x,y+.296,.228),f(x,roof-.329,.228),.038,m.chrome,8);
      box(f,[.17,.021,.152],[x,roof-.367,.23],m.steel);
    }
    ferry(k,f,main?-1.274:0,y-.025,.312,.542);
    if(main){
      wordmark(g,f,font,'BOARDING',[.087,y,.301],1.849,.225,m.light,{weight:0,depth:.013,curveSegments:2});
      box(f,[.022,.408,.014],[1.114,y,.301],m.gold);
      wordmark(g,f,font,'2',[1.387,y,.301],.283,.36,m.light,{weight:0,depth:.015,curveSegments:3});
    }
    // A pair of pass readers set back into the jambs keeps the opening
    // clear, even on the skewed approach to the long telescopic bridge.
    for(const s of pair) {
      const x=s*(throatHalfWidth[id]-.16);
      box(f,[.302,.079,.594],[x,boarding+.036,.374],m.frame);
      box(f,[.236,.921,.519],[x,boarding+.531,.363],m.alloy);
      box(f,[.259,.103,.548],[x,boarding+1.016,.371],m.chrome);
      box(f,[.166,.021,.235],[x,boarding+1.075,.486],m.black);
      box(f,[.11,.009,.12],[x,boarding+1.088,.491],m.go);
      box(f,[.054,.727,.019],[x,boarding+.541,.624],m.ink);
      for(const side of pair)rod(f(x,boarding+.763,.637),f(x+side*.055,boarding+.681,.637),.015,m.go);
      // Luminous lensed indicator in the top plate.
      k.disk(f(x,boarding+1.071,.217),.041,.022,m.go,8);
    }
  }
}
