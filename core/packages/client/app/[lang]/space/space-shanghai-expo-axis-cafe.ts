import type { Vec3 } from './space-state';
import type { Gallery } from './space-shanghai-expo-axis-gallery';
import { around, drum, grade, join, promenade, rect } from './space-shanghai-expo-axis-kit';

// A representative dining bay on the river side. The seating, service
// counter and display are inferred fittings, with no named concession.
function envelope({m}:Gallery) {
  const y=grade,top=promenade-.432;
  const l=24.18,r=34.07,n=-27.41,s=-4.85;
  const face=(x:number,z:number,u:number,v:number,count:number)=>{
    const length=Math.hypot(x-u,z-v);
    const at=(i:number,h:number):Vec3=>[x+(u-x)*i/count,h,z+(v-z)*i/count];
    m.glass.quad(at(0,y+.112),at(0,top-.737),at(count,top-.737),at(count,y+.112));
    m.ink.quad(at(0,y),at(0,y+.115),at(count,y+.115),at(count,y));
    m.bronze.quad(at(0,top-.737),at(0,top),at(count,top),at(count,top-.737),0,0,length,.737);
    m.warm.strut(at(0,top-.734),at(count,top-.734),.053);
    for(let i=0;i<count;i++)m.metal.strut(at(i,y),at(i,top),.094,4,.117);
    m.trim.strut(at(0,y+2.582),at(count,y+2.582),.079);
  };
  face(l,n,r,n,6);
  face(r,n,r,s,13);
  face(r,s,l,s,6);
  face(l,s,l,-7.37,2);
  face(l,-11.08,l,n,10);
  rect(m.metal,l,(top+y)*.5,-7.37,.095,top-y,.114,'none');
  rect(m.bronze,l,top-1.094,-9.225,.185,2.188,3.72);
  const upper=top-.226;
  for(let i=0;i<19;i++){
    const x=l+.222+i*.529;
    rect(m.timber,x,upper,-16.12,.134,.254,22.34);
    if(i%4===2)rect(m.warm,x-.153,upper-.032,-16.12,.112,.093,22.21);
  }
  for(const z of [-26.93,-20.08,-13.26,-5.348])rect(m.ink,29.12,top-.06,z,9.78,.114,.13);
  // Window screen, drawn to one side of the entrance.
  for(let j=0;j<12;j++) {
    const z=-15.24+.342*j;
    m.timber.strut([24.58,grade+.05,z],[24.58,top-.212,z],.107,4,.143);
  }
}

function dining(k:Gallery,x:number,z:number,sign:number,index:number) {
  const {m}=k, y=grade, seat=x-sign*1.06;
  const lamp=promenade-3.133;
  rect(m.timber,x,y+.747,z,1.106,.061,1.449);
  drum(m.metal,x,z,[[y,.34],[y+.054,.363],[y+.106,.117],[y+.635,.065],[y+.73,.28]],8);
  for(const d of [-1,1]) {
    const v=z+d*.377;
    const u=x+sign*.203;
    drum(m.pearl,u,v,[[y+.779,.126],[y+.812,.142],[y+.816,.106]],10,true);
    drum(m.trim,u-sign*.573,v,[[y+.779,.065],[y+.896,.087]],9,true);
    rect(m.bronze,u-sign*.068,y+.789,v+.153,.216,.019,.02);
    const back=seat-sign*.289;
    rect(m.timber,seat,y+.427,v,.551,.105,.524);
    const colour=index%3?m.scarlet:m.ink;
    rect(colour,seat,y+.488,v,.548,.057,.514);
    for(const ds of [-1,1]) {
      m.timber.strut([back-sign*.088,y,v+ds*.241],[back-sign*.092,y+.956,v+ds*.213],.050);
      m.timber.strut([seat+sign*.254,y,v+ds*.239],[seat+sign*.194,y+.429,v+ds*.19],.048);
      m.timber.strut([back-sign*.072,y+.65,v+ds*.206],[seat+sign*.106,y+.621,v+ds*.224],.047);
    }
    const fold=(h:number,r:number):Vec3[]=>Array.from({length:7},(_,i)=>{
      const t=(i-3)*.281;
      return [back+sign*(.22-.315*Math.cos(t)),h,v+r*Math.sin(t)];
    });
    join(colour,fold(y+.649,.27),fold(y+.968,.31),false);
  }
  // One shade and filament per table. Keep the light origin below
  // the diffuser, in the air gap above the table setting.
  m.metal.strut([x,lamp+.466,z],[x,promenade-.441,z],.022);
  drum(m.bronze,x,z,[[lamp,.297],[lamp+.209,.257],[lamp+.421,.068],[lamp+.511,.062]],12,true);
  drum(m.warm,x,z,[[lamp-.044,.272],[lamp+.023,.298]],12,true);
  const profile=around(12,a=>[x+.272*Math.cos(a),lamp-.044,z+.272*Math.sin(a)]);
  for(let i=1;i<11;i++)m.warm.triangle(profile[0],profile[i],profile[i+1]);
  drum(m.dark,x,z,[[y+.777,.063],[y+.872,.072],[y+.919,.046]],7);
  m.moss.strut([x,y+.88,z],[x+.076,y+1.164,z+.014],.028,3);
  drum(m.gold,x+.076,z+.014,[[y+1.059,.029],[y+1.163,.082]],5,true);
}
function banquette(k:Gallery,hand:number,z:number,count:number) {
  const x=hand>0?33.34:24.96,y=grade;
  const {m}=k;
  const d=(count-1)*2.76+2.3, v=z+d*.5-1.15;
  rect(m.timber,x,y+.206,v,.798,.417,d,'top');
  rect(m.scarlet,x+hand*.322,y+.764,v,.184,.719,d+.026);
  rect(m.bronze,x+hand*.349,y+1.128,v,.195,.047,d+.092);
  for(let j=0;j<count;j++){
    const q=z+j*2.76;
    rect(m.scarlet,x,y+.438,q,.79,.133,2.281);
    if(j>0)rect(m.scarlet,x,y+.437,q-1.38,.797,.128,.464);
    dining(k,x-hand*.915,q,hand,j);
  }
}
function counter({m}:Gallery) {
  const y=grade;
  rect(m.ink,30.265,y+2.146,-5.178,6.771,4.293,.316,'top');
  for (let j=0;j<4;j++){
    const v=y+1.19+j*.543;
    rect(m.timber,30.265,v,-5.505,6.529,.064,.406);
    rect(m.warm,30.265,v-.036,-5.672,6.483,.032,.05);
    for(let i=0;i<12;i++){
      const x=27.43+i*.503,z=-5.503;
      const mat=(i*j)%3?m.gold:i%2?m.scarlet:m.pearl;
      const h=.24+.058*Math.sin(4*i+j);
      drum(mat,x,z,[[v+.034,.078],[v+h,.074],[v+h+.04,.033],[v+h+.117,.032]],6,true);
    }
  }
  rect(m.timber,30.95,y+.495,-7.512,5.478,.988,.928,'top');
  rect(m.tile,30.95,y+1.033,-7.512,5.624,.091,1.056);
  rect(m.warm,30.95,y+.925,-7.987,5.452,.037,.057);
  for(let i=0;i<16;i++)rect(m.bronze,28.47+i*.331,y+.475,-7.983,.042,.862,.061);
  rect(m.metal,31.943,y+1.326,-7.44,1.332,.497,.733);
  rect(m.trim,31.943,y+1.584,-7.435,1.376,.065,.762);
  for(let i=0;i<4;i++){
    const x=31.512+i*.266;
    drum(m.pearl,x,-7.381,[[y+1.618,.071],[y+1.755,.103]],9,true);
    drum(m.bronze,x,-7.897,[[y+1.181,.028],[y+1.366,.065]],7);
    m.trim.strut([x,y+1.285,-7.888],[x,y+1.371,-7.762],.035);
  }
  for(const x of [28.94,30.47,31.99,33.22]){
    const v=y+2.746;
    m.metal.strut([x,v,-7.43],[x,promenade-.484,-7.43],.024);
    drum(m.ink,x,-7.43,[[v,.222],[v+.233,.16],[v+.399,.034]],10,true);
    drum(m.warm,x,-7.43,[[v-.046,.18],[v+.016,.205]],10,true);
  }
}
export function cafe(k:Gallery){
  envelope(k);
  banquette(k,1,-25.046,6);
  banquette(k,-1,-25.012,4);
  counter(k);
}
