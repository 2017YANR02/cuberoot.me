import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';
import { localFace, wordmark } from './space-shanghai-block';
import { boarding, escalator, lobby, pair, type Pier } from './space-shanghai-bund-pier-east-kit';
import type { Vec3 } from './space-state';

const {start,end,pitch,count,width,gap} = escalator;
const run = end-start, rise = boarding-lobby;

function flight(k:Pier,z:number) {
  const { m, g, rod, stock } = k;
  const half = width/2;
  const at = (x:number,h:number,offset:number):Vec3 => [x,h,z+offset];
  const step = run/count;
  for (let j=0;j<count;j++) {
    const u = start+j*step, v = u+step;
    const top = lobby+(j+1)*rise/count, bottom = lobby+j*rise/count;
    const riser = (low:number,high:number,mat:typeof m.black) => stock(mat).quad(
      at(u,low,-half),at(u,low,half),at(u,high,half),at(u,high,-half),0,0,width,high-low);
    const tread = (a:number,b:number,mat:typeof m.alloy) => stock(mat).quad(
      at(a,top,-half),at(a,top,half),at(b,top,half),at(b,top,-half),0,0,width,b-a);
    riser(bottom,top-.016,m.frame);
    riser(top-.016,top,m.gold);
    tread(u,u+.027,m.gold);
    tread(u+.027,v,m.alloy);
    for(const side of pair) {
      const z0=half*side;
      const p = at(u,top,z0),q=at(v,top,z0),r=at(u,bottom,z0);
      stock(m.chrome).triangle(r,side===1?q:p,side===1?p:q);
      stock(m.gold).quad(at(u+.028,top+.003,z0-.012*side-.011),at(u+.028,top+.003,z0-.012*side+.011),
        at(v-.003,top+.003,z0-.012*side+.011),at(v-.003,top+.003,z0-.012*side-.011));
    }
  }
  const track = (t:number,dy:number,d:number):Vec3 => at(start+t*run,Math.max(.084,lobby+t*rise+dy),d);
  stock(m.steel).quad(track(0,-.473,half),track(0,-.473,-half),track(1,-.473,-half),track(1,-.473,half));
  for(const side of pair) {
    const d = half*side;
    const p=track(0,-.473,d),q=track(1,-.473,d),r=track(1,.0,d),v=track(0,.0,d);
    if(side===1)stock(m.steel).quad(p,q,r,v);
    else stock(m.steel).quad(p,v,r,q);
    rod(track(0,-.421,d),track(1,-.421,d),.127,m.frame);
    rod(track(0,.109,d),track(1,.109,d),.109,m.chrome,4,.26);
    rod(track(0,.261,d),track(1,.261,d),.023,m.light,6);
    stock(m.clear).quad(track(0,.127,d),track(0,1.077,d),track(1,1.077,d),track(1,.127,d),0,0,run,.95);
    rod(track(0,1.052,d),track(1,1.052,d),.059,m.chrome);
    rod(track(0,1.102,d),track(1,1.102,d),.086,m.black,8);
    for(let j=1;j<6;j++)rod(track(j/6,.165,d),track(j/6,1.07,d),.019,m.chrome);
    // Rounded return guides carry each belt under its landing plate.
    for(const endSide of pair) {
      const x=endSide<0?start:end,y=endSide<0?lobby:boarding;
      const points:Vec3[]=[at(x,y+1.102,d)];
      for(let i=0;i<=12;i++){
        const a=i*Math.PI/12;
        points.push(at(x+endSide*(.313+.425*Math.sin(a)),y+.677+.425*Math.cos(a),d));
      }
      points.push(at(x,y+.252,d));
      const bend=new CatmullRomCurve3(points.map(p=>new Vector3(...p)));
      g.add(new TubeGeometry(bend,23,.044,8,false),m.black);
      for(let i=1;i<points.length;i++)
        stock(m.clear).triangle(at(x+.085*endSide,y+.616,d),points[i-1],points[i]);
      g.box([.638,.264,.15],at(x+endSide*.319,y+.127,d),m.steel);
      g.box([.016,.086,.083],at(x+endSide*.643,y+.163,d),m.go);
    }
  }
  for(const side of pair) {
    // At the foot the first landing must stop before the first riser.
    const x=side<0?start-.533:end+.533,y=side<0?lobby:boarding;
    g.box([1.061,.036,width-.044],at(x,y-.012,0),m.steel);
    for(let i=-7;i<=7;i++)
      g.box([1.039,.008,.016],at(x,y+.008,i*.088),m.chrome);
    g.box([.035,.021,width-.05],at(x-side*.501,y+.012,0),m.gold);
  }
}

function lifts(k:Pier) {
  const {g,m,rod,box,font} = k;
  const startX = 10.136;
  // Stack the two doors on the same shaft. Its real hoist is outside the tour.
  g.box([2.731,9.548,3.176],[startX+1.358,5.015,-.31],m.steel);
  const f=localFace(startX,-.31,Math.PI/2);
  for(const y of [lobby,boarding]){
    box(f,[3.33,3.519,.133],[0,y+1.763,.085],m.alloy);
    box(f,[2.24,2.772,.119],[0,y+1.381,.172],m.frame);
    for(const s of pair){
      box(f,[.983,2.591,.077],[s*.499,y+1.286,.221],m.chrome);
      box(f,[.139,3.698,.143],[s*1.614,y+1.837,.167],m.oak);
      rod(f(s*.956,y+.026,.267),f(s*.956,y+2.526,.267),.026,m.frame);
    }
    box(f,[.862,.339,.047],[0,y+3.043,.183],m.ink);
    wordmark(g,f,font,y===lobby?'1':'2',[0,y+3.047,.211],.13,.21,m.go,{weight:0,depth:.012});
    box(f,[.226,.536,.102],[1.335,y+1.12,.186],m.steel);
    for(const dy of [1.013,1.225])
      rod(f(1.334,y+dy,.23),f(1.334,y+dy,.263),.073,m.light,10);
  }
}

export function circulation(k:Pier){
  for(const side of pair)flight(k,side*pitch/2);
  const back=start-.207;
  k.rail([back,boarding,-gap],[back,boarding,gap]);
  for (const s of pair) k.rail([back,boarding,s*gap],[end+.027,boarding,s*gap]);
  lifts(k);
}
