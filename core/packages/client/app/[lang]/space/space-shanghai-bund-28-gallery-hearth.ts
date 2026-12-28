import { halfX, pair, pi, sequence, type Frame, type Gallery } from './space-shanghai-bund-28-gallery-kit';
import { medallion } from './space-shanghai-bund-28-gallery-shields';
import { coffer } from './space-shanghai-bund-28-gallery-timber';
import type { Vec3 } from './space-state';

function grille(k:Gallery,f:Frame,r:number) {
  const {m}=k;
  const a=r-.075;
  f.box(m.lead,0,.35,0,2*r,.646,.018);
  for(const u of sequence(17,-r+.019,r-.019))f.wall(m.bronze,u,.35,.013,.0027,.602);
  for(const y of sequence(15,.058,.625))f.wall(m.shade,0,y,.0145,2*r-.014,.0029);
  const edge:Vec3[]=[[-r,.019,.015],[-r,.599,.015],[-r+.017,.648,.015],[-a,.677,.015],
    [a,.677,.015],[r-.017,.648,.015],[r,.599,.015],[r,.019,.015],[-r,.019,.015]];
  f.tube(m.brass,edge,.009,5,false,[0,0,1]);
  f.tube(m.bronze,[[-r*.68,.669,.012],[0,.763,.019],[r*.68,.669,.012]],.008,5);
}

function mantel(k:Gallery,f:Frame) {
  const {m}=k;
  const t=f.at(0,1.581,.336);
  for(let i=0;i<3;i++) {
    const x=.777-i*.502, h=.397-.045*i, r=.113-.012*i;
    t.spin(m.bronze,x,0,0,[[.089,0],[.084,.021],[.032,.045],[.017,.084],[.017,h-r-.037],
      [.036,h-r-.025],[.048,h-r+.012]],12);
    t.spin(m.marble,x,h,0,sequence(8,-1.493,1.493).map(v=>[r*Math.cos(v),r*Math.sin(v)]),14);
    t.spin(m.brass,x,h+r,0,[[.023,-.013],[.019,.003],[.007,.027],[.014,.038],[.004,.058]],8);
  }
  const b=t.at(-.753,0,0);
  b.spin(m.bronze,0,0,0,[[.087,0],[.071,.018],[.045,.025],[.03,.049],[.038,.079],[.13,.106],
    [.171,.159],[.181,.204],[.155,.201],[.135,.143],[.021,.109]],14);
  for(const s of pair) b.tube(m.brass,[[s*.141,.128,0],[s*.203,.163,0],[s*.218,.216,0],
    [s*.189,.227,0],[s*.17,.19,0]],.011,5);
}

export function hearth(k:Gallery) {
  const {frame,m}=k;
  const f=frame(-halfX,0,0,-pi/2);
  f.box(m.black,0,.013,.428,2.36,.025,.832);
  f.flat(m.garnet,0,.027,.609,1.688,.397);
  // A hearth with a recessed cast-iron insert and a tiled return.
  f.box(m.lead,0,.546,.112,.931,1.039,.084);
  for(const s of pair) {
    f.box(m.lead,s*.415,.538,.253,.066,1.021,.217);
    f.box(m.garnet,s*.604,.573,.306,.429,1.108,.122);
    f.box(m.teak,s*.936,.641,.263,.332,1.249,.317);
    f.box(m.shade,s*.939,.193,.331,.367,.339,.231);
    f.box(m.carving,s*.932,.352,.377,.348,.054,.18);
    for(let j=-3;j<=3;j++)f.wall(m.shade,s*.938+j*.034,.791,.424,.014,.774);
    for (let j=1;j<5;j++)f.wall(m.marble,s*(.389+.084*j),.574,.371,.0059,1.088);
    for (let j=0;j<13;j++)f.wall(m.marble,s*.595,.04+j*.084,.373,.415,.0059);
    f.box(m.shade,s*.931,1.2,.331,.349,.071,.259);
  }
  f.box(m.garnet,0,1.031,.294,.784,.17,.143);
  f.box(m.lead,0,.927,.245,.773,.052,.184);
  for(const u of sequence(10,-.384,.384))f.wall(m.marble,u,1.031,.369,.0059,.173);
  f.wall(m.marble,0,1.048,.374,.782,.0059);
  f.wall(m.lead,0,.821,.36,.778,.259);
  f.box(m.bronze,0,.693,.361,.742,.037,.045);
  const screen=f.at(0,.028,.635);
  grille(k,screen,.329);
  screen.tube(m.brass,[[0,.377,.019],[0,.477,.019],[0,.476,.055]],.01,6);
  for(const s of pair) {
    const tendril=sequence(13,-1.567,4.24).map((v):Vec3=>[
      s*(.068+.009*(5.5-v)*Math.cos(v)),.469+.008*(5.5-v)*Math.sin(v),.022,
    ]);
    screen.tube(m.brass,tendril,.0057,4,false);
    screen.tube(m.brass,[[0,.502,.021],[s*.052,.559,.022],[s*.075,.53,.022]],.006,5);
    screen.tube(m.bronze,[[s*.064,.402,.022],[s*.041,.279,.022],[0,.217,.022]],.0063,5);
  }
  for(const s of pair) {
    grille(k,screen.at(s*.33,0,0,-s*.79).at(s*.125,0,0),.122);
    for(const x of [s*.328,s*.502])f.box(m.bronze,x,.038,Math.abs(x)>.4 ? .466:.637,.066,.016,.103);
  }
  // Stepped chimney breast and panelled overmantel above the red tile.
  f.box(m.teak,0,1.226,.243,1.79,.219,.351);
  f.box(m.shade,0,1.349,.261,2.217,.052,.382);
  f.box(m.teak,0,1.431,.23,2.179,.119,.314);
  for(const x of sequence(39,-1.032,1.032))f.wall(m.shade,x,1.431,.393,.026,.101);
  for(const x of [-1.029,-.37,.37,1.029]) {
    f.box(m.shade,x,1.416,.4,.098,.166,.117,true);
    f.box(m.carving,x,1.47,.426,.117,.056,.127,true);
  }
  f.box(m.carving,0,1.507,.262,2.278,.035,.438);
  f.box(m.shade,0,1.553,.26,2.346,.056,.488);
  f.box(m.teak,0,2.476,.179,2.189,1.79,.287);
  f.box(m.shade,0,3.323,.189,2.309,.114,.367);
  f.box(m.carving,0,3.374,.207,2.369,.038,.389);
  for(const x of sequence(12,-1.014,1.014)) {
    for(const s of pair)f.wall(m.shade,x+s*.021,3.232,.331,.014,.115);
  }
  for(const s of pair) {
    for(const [x,w] of [[.897,.326],[.554,.299]]){
      for(const y of [1.873,2.391,2.902])coffer(k,f,x*s,y,.324,w,.444);
      f.box(m.carving,x*s,2.99,.339,w,.033,.056,true);
    }
  }
  for(const y of [1.82,2.936])coffer(k,f,0,y,.324,.713,.344);
  medallion(k,f.at(0,2.378,.365),'crest');
  mantel(k,f);
}
