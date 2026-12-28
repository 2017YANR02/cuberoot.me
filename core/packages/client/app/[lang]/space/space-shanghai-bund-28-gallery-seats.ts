import { pair, pi, sequence, type Frame, type Gallery, type Mat } from './space-shanghai-bund-28-gallery-kit';
import type { Vec3 } from './space-state';

const mould=(v:number,n=.341)=>Math.sign(v)*Math.pow(Math.abs(v),n);
const edges=sequence(17,0,pi*2).slice(0,-1).map(a=>[mould(Math.sin(a)),mould(Math.cos(a))]);

function cushion(f:Frame,mat:Mat,h:number,w:number,d:number,height:number) {
  let prev:Vec3[]=[];
  for(const [width,level] of [[.88,-.5],[.984,-.39],[1,.257],[.938,.444],[.537,.51]]) {
    const row=edges.map(([x,z]):Vec3=>[x*width*w,h+height*level,z*width*d+.022]);
    if (prev.length)f.join(mat,prev,row);
    else for(let j=1;j<row.length-1;j++) f.facet(mat,row[0],row[j+1],row[j]);
    prev=row;
  }
  for(let j=1;j<prev.length-1;j++) f.facet(mat,prev[0],prev[j],prev[j+1]);
}

function pillow(f:Frame,mat:Mat,angle:number) {
  const p=(u:number,h:number,d:number):Vec3=>[
    Math.cos(angle)*u-Math.sin(angle)*h,.688+Math.sin(angle)*u+Math.cos(angle)*h,d-.152-h*.36,
  ];
  let prev:Vec3[]=[];
  for(const [width,depth] of [[.078,-.121],[.925,-.063],[1,0],[.872,.072],[.552,.112],[.113,.129]]) {
    const row=edges.map(([x,y]):Vec3=>{
      const pull=1-.076*(1-Math.abs(x*y));
      return p(x*.244*width*pull,y*.221*width*pull,depth*(1.269-.361*Math.abs(x*y)));
    }).reverse();
    if(prev.length)f.join(mat,prev,row);
    else for(let j=0;j<row.length;j++)f.facet(mat,p(0,0,-.153),row[(j+1)%row.length],row[j]);
    prev=row;
  }
  for(let j=0;j<prev.length;j++)f.facet(mat,p(0,0,.166),prev[j],prev[(j+1)%prev.length]);
}

function backrest(k:Gallery,f:Frame) {
  const {m}=k;
  // Concave wing back, with a raised outline continuing over the top rail.
  const edge=(x:number,y:number,offset:number):Vec3=>[
    x*(.336+.083*y+.022*Math.cos(4.84*y)),.351+.658*y+.093*x*x*y,
    -.329-.085*y+.114*x*x+offset,
  ];
  const xs=sequence(11,-1,1);
  const levels=[0,.331,.68,.937,1];
  for(const s of pair) {
    let last:Vec3[]=[];
    for(const y of levels) {
      const row=xs.map(x=>edge(x,y,s*(.04+.051*(1-x*x)*Math.sin(pi*y))));
      if (last.length) {
        if(s===1)f.join(m.cloth,last,row,false);else f.join(m.cloth,row,last,false);
      }
      last=row;
    }
    const rail=levels.map(y=>edge(s,y,.001));
    f.tube(m.shade,rail,.049,7);
    const piping=levels.map(y=>edge(s*.913,y,.043));
    f.tube(m.ochre,piping,.007,4,false);
  }
  f.tube(m.teak,xs.map(x=>edge(x,1,.002)),.053,8);
  f.tube(m.ochre,xs.map(x=>edge(x,.955,.045)),.006,4,false);
}

function seat(k:Gallery,f:Frame,cloth:Mat,angle:number) {
  const {m}=k;
  for(const s of pair) {
    for(const v of pair) {
      const t=f.at(s*.327,0,v*.289);
      const foot=t.point(s*.038,0,v*.066);
      const contact=Math.abs(foot[0])<1.798 && Math.abs(foot[2])<1.978 ? .016:.001;
      t.tube(m.shade,[[s*.039,contact+.008,v*.069],[s*.052,.063,v*.046],[s*.036,.138,v*.009],
        [s*.022,.248,v*.031],[s*.031,.344,v*.044]],[.025,.032,.026,.046,.061],7);
      t.spin(m.bronze,s*.038,contact,v*.066,[[.03,0],[.032,.012],[.029,.021]],7);
    }
    const arm:Vec3[]=[[s*.358,.33,.278],[s*.359,.488,.297],[s*.356,.587,.341],[s*.369,.624,.267],
      [s*.367,.628,.042],[s*.351,.663,-.181],[s*.34,.762,-.32]];
    f.tube(m.teak,arm,[.036,.025,.034,.031,.026,.027,.035],7);
    f.tube(m.cloth,[[s*.361,.633,.241],[s*.365,.657,.206],[s*.359,.674,-.131],
      [s*.359,.69,-.189]],[.03,.047,.049,.034],8);
    f.tube(m.cloth,[[s*.36,.35,.144],[s*.359,.535,.149],[s*.35,.615,.106]],[.053,.043,.041],6);
  }
  cushion(f,m.shade,.327,.404,.362,.097);
  cushion(f,m.cloth,.416,.393,.392,.155);
  backrest(k,f);
  pillow(f.at(-Math.sign(angle)*.048,0,.006),cloth,angle);
}

function teaTable(k:Gallery,f:Frame) {
  const {m}=k;
  f.spin(m.shade,0,0,0,[[.041,.049],[.136,.064],[.117,.107],[.052,.14],[.05,.176],[.09,.214],
    [.092,.272],[.058,.313],[.041,.398],[.073,.427],[.087,.462],[.058,.486],[.178,.504]],14);
  for(let i=0;i<3;i++) {
    const t=f.at(0,0,0,i*pi*2/3);
    const foot=t.point(0,0,.264);
    const base=Math.abs(foot[2])<1.978 ? .016:.001;
    t.tube(m.teak,[[0,.085,.047],[0,.073,.168],[0,.087,.23],[0,.042,.256],[0,base,.264]],
      [.052,.027,.03,.022,.018],6);
  }
  f.spin(m.teak,0,0,0,[[.013,.502],[.307,.504],[.318,.512],[.319,.562],[.331,.571],
    [.329,.581],[.302,.591],[.294,.588],[.003,.588]],20);
  f.spin(m.brass,0,0,0,[[.321,.56],[.321,.566]],20);
}

export function seats(k:Gallery) {
  const {frame,m}=k;
  for (const s of pair) {
    const inward=s===1?pi:0;
    for(const side of pair){
      seat(k,frame(side*.845,0,s*1.622,inward-.035*s*side),
        side===s?m.ochre:s===1?m.cloth:m.lilac,side*.493);
    }
    teaTable(k,frame(0,0,s*1.619,inward));
    seat(k,frame(1.765,0,s*.774,pi/2+s*.057),m.indigo,-s*.458);
  }
  const t=frame(1.795,0,0);
  t.box(m.teak,0,.55,0,.698,.06,.547);
  t.box(m.shade,0,.503,0,.627,.067,.484);
  for(const s of pair)for(const v of pair) {
    const x=s*.269,z=v*.192;
    t.tube(m.teak,[[x,s===1 ? .001:.016,z],[x,.122,z],[x*.948,.389,z*.943],[x,.481,z]],[.027,.03,.023,.04],6);
  }
}
