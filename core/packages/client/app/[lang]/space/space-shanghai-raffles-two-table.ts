import type { Material } from 'three';
import type { Face, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { edge, feast, hallX, room1, room2, room3, rotate, tau, zero, type Du } from './space-shanghai-raffles-two-kit';

// The curved backs are separate from the seat and supported on a thin
// timber tongue. Keep the open gap and the splay of the champagne legs.
function chair(k:Du,f:Face,paint:Material,rug:number,detailed:boolean) {
  const {m,mesh,disk,line}=k;
  for(const x of [-1,1])for(const z of [-1,1]) {
    line(m.bronze,f(x*.202,.022+rug,z*.209),f(x*.166,.413+rug,z*.158),.032);
  }
  disk(paint,0,.435+rug,0,.276,.108,10,f,.249,.911);
  line(m.iron,f(0,.414+rug,.173),f(0,.696+rug,.229),.116,.062);
  const shell=mesh(paint);
  const arch=(i:number,r:number,h:number)=>{
    const a=1.21*(i/3-1),lift=.033*Math.cos(a);
    return f((r+.041)*Math.sin(a),h+rug+lift,(r+(h-.53)*.128)*Math.cos(a)-.018);
  };
  const profile:Point[]=[[.19,.565],[.259,.544],[.272,.792],[.209,.807]];
  const point=(i:number,j:number)=>arch(i,...profile[j]);
  for(let j=0;j<4;j++){
    const next=(j+1)%4;
    for(let i=0;i<6;i++) shell.quad(point(i,j),point(i+1,j),point(i+1,next),point(i,next));
  }
  shell.quad(point(0,0),point(0,1),point(0,2),point(0,3));
  shell.quad(point(6,3),point(6,2),point(6,1),point(6,0));
  if (detailed) {
    for(let i=0;i<=8;i++){
      const a=(i+1)*.6;
      line(m.sand,arch(a,.263,.606),arch(a,.277,.784),.008);
    }
  }
}

// A fluted central pedestal, a single marble slab and a discreet polished rim.
function table(k:Du,x:number,z:number,r:number,base:number,main=false) {
  const {m,disk,line,lathe}=k;
  const radius=main?r*.733:r*.414;
  const n=main?44:22;
  lathe(m.bronze,x,z,[[radius*1.113,base],[radius*1.113,base+.046],[radius*.973,base+.058],[radius*.943,base+.14]],n);
  lathe(m.iron,x,z,[[radius,base+.10],[radius,.707]],n);
  for(let i=0;i<n;i++) {
    const a=tau*i/n;
    const u=x+radius*Math.sin(a),v=z+radius*Math.cos(a);
    line(m.bronze,[u,.12+base,v],[u,.714,v],main?.034:.019);
  }
  disk(m.brass,x,.706,z,r-.045,.037,n);
  disk(m.marble,x,.745,z,r,.052,n,zero,r-.024);
  if (main) {
    disk(m.onyx,x,.78,z,r*.684,.014,44);
    disk(m.marble,x,.794,z,r*.676,.022,44);
  }
}

export function blossom(k:Du,x:number,y:number,z:number,r:number,paint:Material,n=8) {
  const {m,mesh,line}=k;
  for(let i=0;i<n;i++){
    const a=i*2.39996;
    const radius=.807*r*Math.sqrt(i/n),b=.018*Math.sin(i*2.5);
    const top:Vec3=[x+radius*Math.cos(a),y+r*(.56-i*.037)+b,z+radius*Math.sin(a)];
    const bud=mesh(paint);
    const base:Vec3=[top[0],top[1]-.363*r,top[2]];
    const sides=Array.from({length:5},(_,j):Vec3=>[top[0]+.319*r*Math.cos(j*tau/5),top[1]-.145*r,top[2]+.319*r*Math.sin(j*tau/5)]);
    for(let j=0;j<5;j++){
      const q=(j+1)%5;
      bud.triangle(top,sides[q],sides[j]);
      bud.triangle(base,sides[j],sides[q]);
    }
    if(i%2===0)line(m.green,[x,y-r*.74,z],base,.009);
  }
}

function setting(k:Du, f:Face, detail:boolean) {
  const {m,disk,lathe,line,mesh}=k;
  // Rim, nested porcelain and a cloth folded in three.
  lathe(m.china,0,0,[[.110,.772],[.158,.785],[.102,.797],[0,.797]],10,f);
  if(detail)disk(m.sand,0,.815,-.001,.092,.035,8,f,.096,.64);
  else {
    k.box(m.sand,0,.817,0,.156,.039,.098,f);
    for(const h of [.812,.822])k.box(m.wood,0,h,.049,.148,.003,.004,f);
  }
  if(detail){
    lathe(m.china,0,.012,[[.057,.831],[.084,.867],[.076,.868],[.044,.843],[0,.844]],9,f);
    lathe(m.brass,0,.012,[[.081,.862],[.085,.867]],9,f);
  }
  // Fine cut glass is represented by its lip and bowl, with a silver stem.
  const glass=(x:number,z:number,h:number)=>{
    const a=f(x,.773,z),b=f(x,.772+h*.491,z);
    line(m.silver,a,b,.007);
    lathe(m.clear,x,z,[[.008,.771+h*.448],[.039,.77+h*.644],[.032,.771+h]],7,f);
    lathe(m.silver,x,z,[[.032,.769+h],[.032,.772+h]],7,f);
    if(detail)disk(m.clear,x,.775,z,.037,.0035,6,f);
  };
  glass(.132,-.136,.189);
  if(detail)glass(.026,-.174,.154);
  for(const u of [-.195,.194]){
    const v=u>0?-.012:.005;
    line(m.silver,f(u,.789,v+.091),f(u,.798,v-.095),.009);
    if (detail) {
      const end=f(u,.798,v-.103);
      mesh(m.silver).quad(f(u-.013,.798,v-.078),f(u+.013,.798,v-.078),f(u+.016,.799,v-.119),end);
      disk(m.iron,u,.781,v+.043,.013,.018,5,f);
    }
  }
}

// Crystal petals hang from two independently tapered tiers. A small
// concealed opal cylinder provides the luminous centre behind the cut facets.
function pendant(k:Du,x:number,z:number,r:number,y:number) {
  const {m,disk,mesh,lathe}=k;
  disk(m.bronze,x,3.151,z,.116,.086,12);
  disk(m.bronze,x,(3.155+y)/2,z,.023,3.155-y,7);
  for(const [count,width,depth,start] of [[24,r,r*.48,y],[17,r*.664,r*.46,y-r*.49]]) {
    lathe(m.warm,x,z,[[0,start-depth],[width*.815,start-depth],[width*.886,start-.037]],count);
    for(let row=0;row<3;row++) {
      const top=start-row*depth/3;
      const rr=width*(1-.024*(row-1)**2);
      for(let i=0;i<count;i++){
        const a=tau*(i+.5*row)/count;
        const p=(u:number,h:number,out:number):Vec3=>[x+(rr+out)*Math.cos(a)-u*Math.sin(a),top+h,z+(rr+out)*Math.sin(a)+u*Math.cos(a)];
        const w=Math.PI*rr/count,d=depth/3;
        const t=p(0,.007,0),b=p(0,-d-.017,-.012),l=p(-w,-d*.527,0),j=p(w,-d*.529,.002);
        const v=p(0,-d*.464,.052);
        const facet=mesh((i+row)%4===2?m.warm:m.crystal);
        facet.triangle(l,t,v);facet.triangle(t,j,v);
        facet.triangle(j,b,v);facet.triangle(b,l,v);
      }
    }
    disk(m.brass,x,start,z,width*.95,.019,count);
  }
}

function layout(k:Du,x:number,z:number,r:number,places:number,main=false,privateRoom=false) {
  const {m,disk,lathe}=k;
  const foot=privateRoom?.022:.006;
  table(k,x,z,r,foot,main);
  for(let j=0;j<places;j++){
    const a=tau*j/places+(places===4?Math.PI/4:0);
    const frame=rotate(zero,x,z,a);
    chair(k,rotate(frame,0,r+.218,0),main?m.sand:m.clay,foot,main);
    setting(k,rotate(frame,0,r-.223,0),main||privateRoom);
  }
  const top=main?.81:.773;
  if(main) {
    disk(m.wood,x,top+.036,z,.348,.072,22);
    disk(m.onyx,x,top+.076,z,.295,.023,22);
    for(let i=0;i<6;i++)blossom(k,x+.18*Math.sin(i*tau/6),top+.174,z+.18*Math.cos(i*tau/6),.129,m.green,5);
    blossom(k,x,top+.218,z,.165,m.red,8);
  } else {
    lathe(m.onyx,x,z,[[.045,top],[.06,top+.093],[.042,top+.122]],8);
    blossom(k,x,top+.124,z,.091,m.green,6);
    blossom(k,x+.013,top+.175,z,.065,m.brass,4);
  }
}

function banquet(k:Du) {
  const {m,box,disk,mesh}=k;
  const [x,z]=feast;
  layout(k,x,z,2.139,20,true);
  pendant(k,x,z,.778,2.789);
  // Sideboard and induction well on the window pier.
  const f=rotate(zero,2.039,6.209,Math.PI/2);
  box(m.iron,0,.072,0,2.275,.127,.74,f);
  box(m.marble,0,.478,0,2.295,.764,.799,f);
  box(m.onyx,0,.874,0,2.374,.028,.866,f);
  box(m.marble,0,.912,0,2.441,.055,.919,f);
  box(m.shadow,-.569,.944,0,.486,.011,.454,f);
  // The retractable projector screen is stored above the 88-inch display.
  box(m.shadow,room1-.139,1.472,4.284,.091,1.124,1.982);
  box(m.iron,room1-.192,1.477,4.284,.025,1.059,1.912);
  box(m.ceiling,room1-.224,3.058,4.284,.259,.195,3.547);
  box(m.iron,room1-.224,2.952,4.284,.101,.019,3.368);
  box(m.ceiling,1.344,3.111,4.291,.518,.228,.378);
  box(m.shadow,1.612,3.104,4.28,.034,.095,.125);
  // Leather upholstered banquette overlooking the short return window.
  box(m.wood,.537,.163,2.592,.691,.259,3.84);
  for(let i=0;i<4;i++) {
    box(m.sand,.547,.365,1.188+i*.957,.745,.171,.947);
    box(m.sand,.267,.582,1.188+i*.957,.201,.397,.945);
  }
  for (const j of [1.59,3.214]) {
    disk(m.iron,1.416,.293,j,.059,.571,8);
    disk(m.onyx,1.416,.585,j,.332,.04,16);
  }
  // Quiet ribbed panels on the gallery-side wall.
  for(let i=0;i<32;i++) {
    const u=1.935+i*.161;
    mesh(m.bronze).quad([u,.2,9.73],[u,2.895,9.73],[u+.043,2.895,9.746],[u+.043,.2,9.746]);
  }
}

function publicRoom(k:Du) {
  const {m,box,disk,line}=k;
  // The public dining photograph shows three four-tops at the window,
  // two smaller edge tables and the central place settings under the pendant.
  for (const x of [hallX-3.171,hallX,hallX+3.171])layout(k,x,1.584,.643,4);
  layout(k,hallX,4.431,.679,4);
  for(const x of [hallX-3.66,hallX+3.66])layout(k,x,4.697,.534,2);
  pendant(k,hallX,4.524,.638,2.903);
  for(const [x,d] of [[room3,1],[edge,-1]]) {
    box(m.wood,x+d*.1,1.63,3.831,.035,2.996,3.006);
    for(let i=0;i<25;i++) {
      const z=2.391+i*.115;
      line(m.bronze,[x+d*.137,.164,z],[x+d*.137,3.127,z],.021);
    }
    for(const z of [1.935,5.719]) {
      box(m.brass,x+d*.203,1.997,z,.331,.037,.042);
      disk(m.warm,x+d*.345,2.067,z,.067,.19,10);
      for(let j=0;j<6;j++) {
        const a=tau*j/6;
        line(m.crystal,[x+d*.345+.08*Math.sin(a),1.975,z+.08*Math.cos(a)],
          [x+d*.345+.08*Math.sin(a),2.189,z+.08*Math.cos(a)],.021);
      }
    }
  }
}

export function diningTables(k:Du) {
  banquet(k);publicRoom(k);
  const a=(room1+room2)/2, b=(room2+room3)/2;
  for(const [x,r,places] of [[a,1.053,8],[b,1.308,10]]){
    layout(k,x,3.366,r,places,false,true);
    pendant(k,x,3.366,r*.369,2.754);
  }
}
