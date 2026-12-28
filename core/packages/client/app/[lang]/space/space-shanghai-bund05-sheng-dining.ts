import type { Face } from './space-shanghai-block';
import { at } from './space-bund-nissin-kit';
import { ceiling, pair, pi, range, station, unit, type Hall } from './space-shanghai-bund05-sheng-kit';
import { chair, rotated, setting, tableHeight } from './space-shanghai-bund05-sheng-setting';

// Low bronze cones on black cords. The three-light clusters belong
// to the round tables under the three-facet windows.
export function pendant(k:Hall,f:Face,h:number,small:boolean) {
  const {m,draw,cylinder,turn,lamp}=k;
  const r=small?.089:.12;
  cylinder(m.walnut,f(0,ceiling-.015),.054,.03,9);
  draw(m.iron).strut(f(0,ceiling-.028),f(0,h+.169),.006);
  cylinder(m.iron,f(0,h+.22),.021,.068,8);
  turn(m.bronze,f(0,h),[[r,.001],[r-.004,.018],[.041,.183],[.04,.199],[.019,.205]],14);
  cylinder(m.gold,f(0,h+.003),r+.002,.007,14,r+.002,true);
  cylinder(m.wick,f(0,h+.01),r-.006,.009,14);
  lamp(f(0,h-.036),small?.721:1.184);
}

export function arrangement(k:Hall,f:Face,base:number,seed:number,large:boolean) {
  const {m,turn,draw,cylinder}=k;
  const r=large?.053:.033;
  turn(m.glass,f(0,base),[[r*.8,0],[r,.01],[r,.084],[r*.746,.119]],10);
  cylinder(m.steel,f(0,base+.119),r*.759,.0023,10,r*.759,true);
  const stem=draw(m.canopy);
  for(const j of range(large?7:3)) {
    const g=rotated(f,seed+j*2.381);
    const h=base+.199+.058*Math.sin(j*5.031+seed),v=r*(j===0?.241:1.392);
    stem.strut(g(0,base+.004,-v*.152),g(0,base+.114,v*.363),.003);
    stem.strut(g(0,base+.114,v*.363),g(0,h,v),.003);
    const a=g(0,base+.119,v*.402),b=g(.031,base+.148,v+.053),c=g(.009,base+.145,v+.009);
    stem.triangle(a,g(-.013,base+.129,v+.006),b);
    stem.triangle(a,b,c);
    const petals=draw((j+seed)%4===1?m.napkin:m.bud);
    const bud=at(g,0,v);
    for(const i of range(5)) {
      const t=rotated(bud,i*1.257),o=t(0,h-.004);
      const l=t(-.015,h+.009,.019),d=t(.015,h+.009,.019),e=t(0,h+.018,.022);
      petals.triangle(o,l,e);
      petals.triangle(o,e,d);
      petals.triangle(o,d,l);
    }
    cylinder(m.gold,bud(0,h+.007),.005,.013,5,.006);
  }
}

function base(k:Hall,f:Face,r:number) {
  const {m,turn,cylinder,shade}=k;
  shade(f(0,0),r*1.69,r*1.69);
  cylinder(m.iron,f(0,.017),r,.034,16,r*.985);
  turn(m.walnut,f(0,0),[[r*.939,.033],[r*.421,.088],[r*.348,.139],[r*.324,.574],
    [r*.454,.652],[r*.94,.704]],14);
  cylinder(m.bronze,f(0,.089),r*.435,.018,14,r*.421,true);
}

export function circular(k:Hall,f:Face,r:number,n:number,seed:number) {
  const {m,cylinder,turn}=k,large=n===6;
  base(k,f,r*.412);
  turn(m.walnut,f(0,0),[[r*.393,.698],[r-.055,.698],[r-.009,.72]],26);
  cylinder(m.onyx,f(0,tableHeight-.0175),r-.011,.035,28,r);
  cylinder(m.bronze,f(0,.718),r-.007,.007,28,r-.007,true);
  if(large) {
    // A revolving stone centre sits clear of the two glasses on each cover.
    cylinder(m.iron,f(0,.76),.259,.014,20);
    cylinder(m.breccia,f(0,.78),.432,.026,26);
    cylinder(m.gold,f(0,.77),.434,.006,26,.434,true);
    for(const [x,z,h] of [[.005,-.176,1.791],[-.208,.106,1.854],[.21,.122,1.831]])
      pendant(k,at(f,x,z),h,true);
  } else pendant(k,f,1.798,false);
  arrangement(k,f,large?.794:tableHeight,seed,large);
  const shift=large?pi/6:(n===2?pi/2:pi/4);
  for(const i of range(n)) {
    const edge=rotated(f,shift+2*pi*i/n);
    chair(k,at(edge,0,r+.163+.022*Math.cos(seed+i*.72)));
    setting(k,at(edge,0,r-.183));
  }
}

function booth(k:Hall,low:number,high:number,seats:number[],double:boolean) {
  const {m,shade,box,lightbox,draw}=k;
  const length=(high-low)*unit,bench=station(543,(low+high)/2);
  shade(bench(0,0,.727),length*.47,.524);
  box(bench,m.walnut,[0,.207,.786],[length,.413,.67]);
  box(bench,m.bronze,[0,.091,.449],[length-.034,.014,.011]);
  box(bench,m.walnut,[0,.604,1.114],[length,1.207,.096]);
  box(bench,m.rail,[0,1.044,1.167],[length-.064,.27,.018]);
  for(const [i,y] of seats.entries()) {
    const p=i>0?(seats[i-1]+y)*.5:low,q=i<seats.length-1?(seats[i+1]+y)*.5:high;
    const g=station(543,y),cushion=station(543,(p+q)/2),w=(q-p)*unit;
    box(cushion,m.rail,[0,.44,.728],[w-.008,.127,.617],.026);
    box(cushion,m.rail,[0,.821,.963],[w-.011,.68,.158],.051,.199);
    for(const j of range(5)) {
      const u=(j-2)*w*.18;
      draw(m.oak).strut(cushion(u,.55,.825),cushion(u,1.105,.937),.009);
    }
    const wide=double&&i===0,width=wide?1.426:.896;
    base(k,g,.312);
    box(g,m.walnut,[0,.692,0],[width-.087,.073,.835]);
    box(g,m.onyx,[0,tableHeight-.023,0],[width,.046,.922],.016);
    pendant(k,g,1.777,false);
    arrangement(k,at(g,wide?0:-.29,0),tableHeight,i,false);
    for(const x of wide?[-.338,.338]:[0]) {
      chair(k,rotated(at(g,x,-.673),pi));
      for(const t of pair)setting(k,rotated(at(g,x,t*.28),t>0?0:pi));
    }
  }
  const screen=at(bench,0,1.116),a=length/2;
  lightbox(screen,m.paper,-a,a,1.161,1.862,0,.219);
  lightbox(rotated(screen,pi),m.flax,-a,a,1.161,1.862,.003,.219);
  const n=Math.round(length/.551);
  for(const i of range(n+1))box(screen,m.iron,[length*(i/n-.5),1.516,0],[.023,.714,.062]);
  for(const h of [1.19,1.857])box(screen,m.iron,[0,h,0],[length+.032,.029,.068]);
  for(const s of pair)box(screen,m.walnut,[s*a,.536,-.334],[.044,1.071,.734],.016);
}

export function seats(k:Hall) {
  // The six-person tables centre directly on the host window normals.
  // Adjustments from the etched floor plan stay within a single chair.
  circular(k,at(k.oriels[1],0,2.051),.911,6,1);
  circular(k,at(k.side,0,2.051),.911,6,2);
  for(const [i,y] of [282,347,414,478].entries())circular(k,station(657,y),.601,4,i+3);
  circular(k,station(731,550),.591,4,7);
  circular(k,station(580,589),.608,4,8);
  booth(k,229,389,[252,296,333,370],true);
  booth(k,430,543,[449,487,524],false);
}
