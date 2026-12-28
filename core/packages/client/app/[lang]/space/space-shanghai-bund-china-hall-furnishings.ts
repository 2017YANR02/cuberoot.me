import * as THREE from 'three';
import { localFace, planPoint, roundedPlan, type Face } from './space-shanghai-block';
import { at, gallery, pair, row, side, type Hall, type Surface } from './space-shanghai-bund-china-hall-kit';

export function cushion(k:Hall,f:Face,u:number,y:number,z:number,w:number,h:number,d:number,mat:Surface,n=16) {
  const [a,b]=planPoint(f,u,z);
  const p=planPoint(f,u+1,z);
  const face=localFace(a,b,Math.atan2(p[1]-b,p[0]-a));
  k.g.extrude({points:roundedPlan(face,w*.5,d*.5,6,n)},y-h/2,h,mat);
}

export function chair(k:Hall,f:Face,u:number,h:number,z:number,mat:Surface) {
  const {m,beam,quad}=k;
  const point=(x:number,y:number,o:number)=>f(u+x,h+y,z+o);
  cushion(k,f,u,h+.442,z,.504,.085,.485,mat,12);
  for(const s of pair){
    for(const q of pair)beam(point(s*.201,.002,q*.19),point(s*.184,.408,q*.168),.031,m.iron);
    beam(point(s*.179,.249,-.165),point(s*.194,.796,-.238),.023,m.satin);
  }
  const lip=(i:number,y:number,t:number)=>{
    const a=(i-3)*.139;
    return point(.611*Math.sin(a),y,-.185-.113*y+.61*(1-Math.cos(a))+t);
  };
  for(const i of row(6)) {
    const a=lip(i,.581,0),b=lip(i+1,.581,0),c=lip(i+1,.887,0),d=lip(i,.887,0);
    const p=lip(i,.581,.057),q=lip(i+1,.581,.057),r=lip(i+1,.887,.057),s=lip(i,.887,.057);
    quad(mat,p,q,r,s);
    quad(mat,b,a,d,c);
    quad(mat,d,s,r,c);
    quad(m.iron,a,b,q,p);
    if(!i)quad(mat,a,p,s,d);
    if(i===5)quad(mat,q,b,c,r);
  }
}

// Ficus canopy formed from asymmetric clusters, with paired leaves along
// the silhouette. The smaller planters are palm sprays, not shrunken trees.
export function planter(k:Hall,x:number,d:number,tall=false,base=0) {
  const {m,g,quad,turned,round}=k;
  const r=tall ? .392 : .258,h=tall ? .463 : .41;
  if(base===0)k.contact(x,d);
  turned(x,d,[[r*.704,base],[r*.783,base+.047],[r*.797,base+.128],
    [r,base+h-.065],[r*1.023,base+h-.021],[r,base+h],[r*.89,base+h],[r*.885,base+h-.061]],m.black,12);
  round(x,base+h-.042,d,r*.898,.023,m.oak,r*.89,12);
  if(tall){
    for(const i of row(4)){
      const a=1.571*i;
      const branch=(h:number)=>at(x+.065*Math.sin(a+h*5),base+h,d+.071*Math.cos(a+h*5));
      for(const j of row(5)){
        const y=.397+j*.256;
        k.beam(branch(y),branch(y+.256),.068,j%2===0?m.timber:m.smoke);
      }
      k.beam(branch(1.57),at(x+.37*Math.cos(a),base+1.95,d+.37*Math.sin(a)),.058,m.smoke);
    }
    for(const i of row(13)){
      const a=i*2.39996,ring=i>8 ? .19 : .462;
      const ball=new THREE.IcosahedronGeometry(1,0).rotateY(a).scale(.372,.329,.323);
      g.add(ball,i%4===1?m.sprig:m.leaf,at(x+ring*Math.sin(a),base+(i>8?2.207:1.926)+.095*Math.cos(i*1.9),d+ring*Math.cos(a)));
    }
    for(const i of row(90)){
      const a=i*2.39996,dy=.824*((i+.3)/90-.36);
      const r=.744*Math.sqrt(1-1.87*dy*dy);
      const pt=(delta:number,y:number,R:number)=>at(x+Math.sin(a+delta)*R,base+2.006+dy+y,d+Math.cos(a+delta)*R);
      quad(i%3===0?m.sprig:m.leaf,pt(0,0,r-.173),pt(.081,.065,r),pt(0,.023,r+.103),pt(-.069,-.019,r));
    }
  }else{
    for(const i of row(32)){
      const a=i*2.39996,step=(i%7)/7,t=.58+step*.533;
      const pt=(radial:number,y:number,delta:number)=>at(x+Math.cos(a)*radial+delta*Math.sin(a),
        base+h+y,d+Math.sin(a)*radial-delta*Math.cos(a));
      const length=.54-.31*step;
      const p=pt(.044,-.044,0),q=pt(.149,.716*t,.052),r=pt(.168,.794*t,0),s=pt(.156,.716*t,-.052);
      const mat=i%3===0?m.sprig:m.leaf;
      quad(mat,p,q,r,s);
      quad(mat,q,pt(length*.841,.891*t,.071),pt(length,t*(.716-step*.13),.019),r);
      quad(mat,r,pt(length,t*(.716-step*.13),.019),pt(length*.806,.837*t,-.07),s);
    }
  }
}

export function screen(k:Hall,f:Face,u:number,y:number,o:number) {
  const {panel,m}=k;
  panel(f,u,y+.022,o,.214,.033,.186,m.ink);
  panel(f,u,y+.163,o-.009,.058,.237,.056,m.iron);
  panel(f,u,y+.342,o,.493,.311,.043,m.ink);
  panel(f,u,y+.352,o+.025,.463,.269,.009,m.blue,false);
  panel(f,u,y+.466,o+.031,.458,.029,.006,m.ink,false);
  for(const j of row(4))
    panel(f,u-.118,y+.398-.035*j,o+.032,.162+j*.015,.012,.007,m.satin,false);
  panel(f,u+.019,y+.029,o+.224,.361,.031,.131,m.ink);
}

function stations(k:Hall,s:number) {
  const {m,box,sheet,panel}=k;
  const first=s===1?31.18:43.18, count=s===1?5:4;
  const last=first+6*(count-1);
  const f=side(6.532*s);
  const middle=(first+last)*.5;
  const extent=last-first+5.134;
  const stationHead=-s*middle;
  // A walnut service wall and short returns keep the public aisles distinct
  // from the unmodelled back offices. The clerestory remains transparent.
  box(s*9.782,1.781,middle,.171,3.581,extent,m.oak);
  box(s*8.256,.012,middle,3.725,.024,extent,m.wool);
  box(s*8.161,3.339,middle,3.362,.499,extent,m.ivory);
  for(const t of pair){
    const end=middle+t*(extent/2-.037);
    box(s*8.16,1.556,end,3.351,3.079,.093,m.timber);
    box(s*6.487,1.572,end,.075,3.097,.076,m.copper);
  }
  panel(f,stationHead,2.957,0,extent,.243,.229,m.timber);
  panel(f,stationHead,2.803,.066,extent-.037,.028,.028,m.wick);
  for(const i of row(count)){
    const d=first+i*6,u=-s*d;
    const closed=i%2===1;
    const chairFace=localFace(6.535*s,0,-s*Math.PI/2);
    // The lower marble edge of the counter follows the curved ends of the desk.
    cushion(k,f,u,.113,-.227,4.91,.2,1.071,m.nero);
    cushion(k,f,u,.514,-.212,4.858,.664,1.061,m.timber);
    cushion(k,f,u,.843,-.217,4.992,.075,1.198,m.gold);
    cushion(k,f,u,.921,-.222,5.049,.107,1.217,m.pearl);
    panel(f,u,.475,.321,3.663,.052,.022,m.oak,false);
    for(const q of pair)panel(f,u+q*1.831,.5,.321,.042,.568,.026,m.copper,false);
    panel(f,u,1.696,-3.075,4.715,2.702,.087,m.timber,false);
    for(const j of [-1,0,1])panel(f,u+j*1.162,1.704,-3.018,.017,2.645,.031,m.copper,false);
    if(closed){
      for(const q of pair){
        sheet(f,u+q*1.181,1.905,.116,2.346,1.819,m.clear);
        panel(f,u+q*2.359,1.892,.117,.051,1.845,.073,m.satin);
      }
      panel(f,u,1.894,.117,.042,1.852,.072,m.satin);
    }else{
      panel(f,u,2.112,-3.021,1.806,.861,.079,m.oak,false);
      panel(f,u,2.108,-2.968,1.721,.797,.045,m.chalk,false);
      // Pick up the shallow ruyi motif on the wall facing the public aisle.
      for(const sign of pair) {
        const a=(x:number,y:number):[number,number]=>[u+sign*x,2.108+y];
        k.ribbon(f,[a(0,.112),a(.122,.168),a(.24,.112),a(.245,.015),a(.351,.021),
          a(.426,-.054),a(.373,-.141),a(.248,-.146),a(.188,-.085),a(.229,-.032),
          a(.297,-.032)],-2.937,.021,m.copper);
        k.ribbon(f,[a(.665,-.208),a(.665,.212),a(.532,.212),a(.532,.13),a(.613,.13)],
          -2.936,.015,m.copper);
        k.ribbon(f,[a(0,-.217),a(.099,-.134),a(.176,-.134)],-2.936,.018,m.copper);
      }
    }
    for(const j of [-1,1]){
      const du=u+j*1.159;
      chair(k,f,du,0,-1.349,m.wool);
      chair(k,chairFace,-du,0,-.926,m.leather);
      screen(k,chairFace,-du,.98,.059);
      panel(f,du+.347,.994,.177,.213,.018,.28,m.paper);
      panel(f,du+.37,1.013,.198,.017,.018,.137,m.ink);
      panel(f,du,3.081,-1.31,1.07,.042,.226,m.lamp);
    }
    // Red counter indicators and a bilingual information desk appear
    // in the dated hall photograph. Avoid showing any live queue number.
    panel(f,u,2.969,.133,.472,.218,.072,m.iron);
    panel(f,u,2.969,.175,.428,.187,.019,m.ink,false);
    k.label(f,String(i+1+(s<0?5:0)),u,2.971,.19,.109,.137,m.red);
    if(!i){
      panel(f,u+s*1.091,2.969,.123,1.393,.222,.063,m.ink);
      k.label(f,s>0?'个人业务':'公司业务',u+s*1.091,2.963,.165,1.117,.146,m.red);
    }
    if(i===count-1)continue;
    const end=d+3;
    box(s*6.812,1.42,end,1.089,2.836,1.011,m.oak);
    box(s*6.239,1.421,end,.103,2.845,.793,m.timber);
    for(const q of pair)box(s*6.184,1.432,end+q*.316,.019,2.742,.029,m.copper);
  }
}

function waiting(k:Hall,s:number,d:number) {
  const f=side(s*4.59),u=-s*d;
  const {m,panel}=k;
  for(const j of [-1,0,1]){
    const a=u+.641*j;
    cushion(k,f,a,.413,0,.632,.128,.561,m.leather,12);
    panel(f,a,.689,-.243,.626,.441,.12,m.leather);
  }
  panel(f,u,.318,0,1.95,.087,.424,m.iron);
  for(const q of pair){
    panel(f,u+.791*q,.158,0,.062,.313,.331,m.satin);
    panel(f,u+.994*q,.48,.036,.061,.287,.491,m.iron);
    panel(f,u+.993*q,.637,.044,.077,.055,.486,m.timber);
  }
  k.contact(4.59*s,d);
}

export function officeGallery(k:Hall) {
  const {m,box}=k;
  for(const s of pair){
    const f=side(8.933*s);
    for(const i of row(7)){
      const d=30.261+6*i,u=-s*d;
      cushion(k,f,u,gallery+.767,0,2.347,.073,.918,m.timber,12);
      for(const q of pair)box(8.933*s,gallery+.369,d+q*.891,.746,.733,.079,m.oak);
      box(8.933*s,gallery+.919,d,.047,.249,1.874,m.smoke);
      box(8.933*s,gallery+.361,d+.497,.611,.722,.551,m.wool);
      box(9.81*s,gallery+.221,d,.532,.443,.524,m.ink);
      box(10.041*s,gallery+.674,d,.087,.499,.51,m.wool);
      if(i%2===0){
        const work=localFace(8.933*s,0,-s*Math.PI/2);
        screen(k,work,-u-.24,gallery+.805,.115);
        k.panel(work,-u+.326,gallery+.811,.202,.235,.014,.26,m.paper);
        planter(k,10.121*s,d+1.398,false,gallery);
      }
    }
  }
  // Slim guard rails follow the pierced high windows, clear of the mullions.
  for(const {depth} of k.windows){
    for(const u of [-1.109,0,1.109])box(-12.795,gallery+.525,depth+u,.037,1.044,.039,m.satin);
    for(const y of [.28,1.029])box(-12.798,gallery+y,depth,.064,.048,2.352,m.satin);
  }
}

export function publicFittings(k:Hall) {
  for(const s of pair)stations(k,s);
  for(const d of [36.713,47.926,59.84])waiting(k,1,d);
  for(const d of [40.482,54.261,66.314])waiting(k,-1,d);
  for(const [x,d] of [[-5.51,39.167],[5.32,26.294],[5.512,59.28]])planter(k,x,d,true);
  for(const [x,d] of [[-4.048,28.91],[-4.176,33.443],[5.16,64.673],[3.511,72.85],[-3.511,72.85]])
    planter(k,x,d);
  for(const s of pair)planter(k,2.252*s,18.961);
}

// The bank described a rear consultation area when it reopened. The
// dimensions and furniture here are estimates, kept clear of the axis.
export function consultation(k:Hall) {
  const {m,quad,round,turned,box}=k;
  for(const s of pair){
    const x=s*9.08,d=67.86;
    const f=side(x);
    const arc=(i:number,y:number,r:number)=>{
      const a=(i-9)*Math.PI/18;
      return f(-s*d+r*Math.sin(a),y,-r*Math.cos(a));
    };
    for(const i of row(18)){
      for(const [y,h,r,mat] of [[.048,.665,2.08,m.timber],[.713,.04,2.08,m.gold],
        [.753,1.252,2.08,m.clear],[2.005,.081,2.08,m.oak]] as const){
        const a=arc(i,y,r),b=arc(i+1,y,r),c=arc(i+1,y+h,r),v=arc(i,y+h,r);
        quad(mat,a,b,c,v);
        if(mat!==m.clear)quad(mat,arc(i+1,y,r+.057),arc(i,y,r+.057),
          arc(i,y+h,r+.057),arc(i+1,y+h,r+.057));
      }
      for(const y of [.753,2.086]){
        quad(m.copper,arc(i,y,2.08),arc(i+1,y,2.08),arc(i+1,y,2.137),arc(i,y,2.137));
      }
      quad(m.oak,arc(i+1,2.005,2.08),arc(i,2.005,2.08),arc(i,2.005,2.137),arc(i+1,2.005,2.137));
      if(i%3===0){
        const [a,,z]=arc(i,0,2.11);
        round(a,1.052,-z,.043,2.102,m.copper,.043,8);
      }
    }
    const [a,,z]=arc(18,0,2.11);
    round(a,1.052,-z,.043,2.102,m.copper,.043,8);
    round(x,.022,d,1.816,.042,m.wool,1.815,28);
    turned(x,d,[[.393,.038],[.413,.084],[.41,.104],[.097,.145],[.083,.651],[.177,.696]],m.copper,14);
    round(x,.717,d,.573,.052,m.oak,.654,24);
    round(x,.766,d,.651,.059,m.pearl,.64,24);
    for(const angle of [.16,2.24,4.322])
      chair(k,localFace(x,-d,angle),0,.041,-1.017,m.leather);
    for(const t of pair){
      const cx=x+.391*t,cd=d+.183*t;
      round(cx,.805,cd,.103,.019,m.paper,.107,12);
      turned(cx,cd,[[.041,.814],[.062,.898],[.056,.902],[.05,.867]],m.paper,10);
      round(cx,.882,cd,.054,.007,m.timber,.053,10);
    }
    box(x,.802,d,.262,.011,.344,m.paper);
    box(x+.167,.808,d,.016,.014,.169,m.ink);
    k.contact(x,d);
  }
}
