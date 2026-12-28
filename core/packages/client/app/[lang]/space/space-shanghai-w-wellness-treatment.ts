import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { both, ceiling, spaY, west, type Wellness } from './space-shanghai-w-wellness-kit';
import { plant } from './space-shanghai-w-wellness-trim';

function floweringScreen(k:Wellness) {
  const {m,place,bar,strip,rod}=k;
  place(14.246,spaY,88.369,0,()=>{
    bar(m.wall,0,1.286,0,5.188,2.572,.104);
    for(const s of both)bar(m.gold,s*2.553,1.305,.069,.034,2.538,.022);
    bar(m.gold,0,.128,.078,5.12,.066,.037);
    bar(m.wick,0,2.482,.076,5.023,.039,.031);
    // Original drawn sprigs. The leaves are shallow folded ribbons that
    // cast a shadow over the silk in the same way as a raised embroidery.
    const leaf=(x:number,y:number,a:number,l:number,shade:boolean)=>{
      const c=Math.cos(a),s=Math.sin(a);
      strip(shade?m.blue:m.silver,3,(u,high)=>{
        const d=l*(.009+.136*Math.sin(Math.PI*u))*(high?1:-1);
        return [x+c*l*u-s*d,y+s*l*u+c*d,.121+.019*Math.sin(u*Math.PI)];
      });
    };
    for(let j=-2;j<=2;j++){
      const trunk:Vec3[]=Array.from({length:10},(_,i)=>
        [j*.941+.142*Math.sin(i*1.06+j*1.725),.194+i*.232,.097]);
      for(let i=1;i<trunk.length;i++){
        const a=trunk[i-1],b=trunk[i],s=(i+j)%2===0?1:-1;
        rod(m.gold,a,b,.031-i*.002,.019,false);
        if(i<2)continue;
        const p:Vec3=[b[0]+s*.165,b[1]+.112,.103],q:Vec3=[p[0]+s*.199,p[1]+.044,.107];
        rod(m.gold,b,p,.016,.011,false);
        rod(m.gold,p,q,.009,.008,false);
        for(let t=0;t<3;t++){
          const x=p[0]+s*.061*t,y=p[1]+.014*t;
          leaf(x,y,s===1?1.118:2.029,.119-.009*t,true);
          leaf(x,y,s===1?-.749:3.884,.098+t*.011,false);
        }
        if((i+2*j)%3===0){
          for(let f=0;f<6;f++)leaf(q[0],q[1],f*Math.PI/3,.119,true);
          k.ball(m.gold,q[0],q[1],.132,.023,.023,.016,6);
        }
      }
    }
  });
}

function spaBed(k:Wellness,x:number) {
  const {m,place,bar,add,box,ball,coin}=k;
  place(x,spaY,90.519,0,()=>{
    for(const s of both){
      bar(m.gold,0,.152,s*.688,.689,.305,.068);
      bar(m.wall,0,.312,.829*s,.771,.173,.123);
    }
    bar(m.piano,0,.433,0,.814,.215,1.992);
    box(m.duvet,0,.62,0,.878,.179,2.122,.082);
    box(m.duvet,0,.494,.139,.871,.34,1.866,.063);
    bar(m.gold,0,.719,.525,.861,.033,.386);
    box(m.ochre,0,.792,-.744,.715,.176,.359,.066,.168);
    for(let i=-3;i<=3;i++){
      bar(m.gold,.088*i,.883,-.751,.044,.014,.245,.161);
    }
    for(const s of both){
      ball(m.silver,s*.061,.754,-.426,.052,.04,.063,7);
      coin(m.gold,s*.062,.788,-.424,.022,.025,8);
    }
    k.ring(m.duvet,0,.652,-1.128,.145,.043,.157,false,12);
    add(m.silver,new THREE.CylinderGeometry(.016,.016,.267,7).rotateX(Math.PI*.5),0,.581,-1.102);
  });
}

export function treatment(k:Wellness) {
  const {m,bar,place,coin,spot}=k;
  const high=ceiling-spaY-.015;
  for(const [a,b] of [[west,16.993],[18.66,22.029]]) {
    bar(m.plaster,(a+b)*.5,spaY+high*.5,88.205,b-a,high,.164);
    bar(m.gold,(a+b)*.5,spaY+.079,88.104,b-a,.158,.028);
  }
  bar(m.plaster,17.826,spaY+2.42,88.205,1.667,.359,.164);
  bar(m.gold,17.826,spaY+2.21,88.205,1.721,.068,.191);
  for(const x of [16.996,18.657])bar(m.gold,x,spaY+1.108,88.205,.059,2.211,.194);
  bar(m.plaster,19.249,spaY+high*.5,90.483,.197,high,4.419);
  bar(m.gold,19.128,spaY+1.317,92.664,.057,2.615,.077);
  floweringScreen(k);
  spaBed(k,13.168);
  spaBed(k,15.665);
  for(const x of [12.362,14.361,16.436,18.71]) {
    coin(m.blue,x,ceiling-.067,92.971,.056,.046,8);
    coin(m.gold,x,ceiling-.036,92.971,.074,.041,8);
  }
  for(const [x,z] of [[13.666,89.86],[15.928,91.137],[18.015,89.37]])spot(x,z);
  place(18.706,spaY,90.36,Math.PI/2,()=>{
    bar(m.wall,0,.398,0,1.927,.741,.521);
    bar(m.satin,0,.806,0,2.037,.081,.626);
    k.turn(m.plaster,0,.842,.04,[[.086,0],[.199,.093],[.208,.141],
      [.192,.146],[.164,.073],[.06,.032]],.814,14);
    coin(m.piano,0,.878,.041,.027,.006,8);
    k.tube(m.gold,[[0,.813,-.214],[0,1.136,-.214],[0,1.174,-.154],[0,1.164,.021]],.017,8);
    for(let i=0;i<3;i++)bar(m.duvet,.602,.87+i*.059,.013,.289,.057,.354);
    for(let i=0;i<3;i++) {
      coin(i===1?m.ochre:m.gold,-.752+.118*i,.936,0,.044,.171,8);
      coin(m.piano,-.752+.118*i,1.05,0,.028,.058,8);
    }
    k.panel(m.mirror,0,1.632,-.335,1.809,1.021);
  });
  plant(k,18.353,spaY,92.696,.736);
  place(13.553,spaY,83.659,0,()=>{
    bar(m.wall,0,.228,0,2.708,.405,.823);
    bar(m.duvet,0,.464,0,2.694,.136,.851);
    bar(m.wall,0,.696,-.303,2.708,.597,.218,.116);
    for(const s of both)bar(m.ochre,s*.876,.732,.048,.394,.406,.177,-.142,.153*s);
    coin(m.gold,0,.243,1.159,.082,.476,8);
    coin(m.piano,0,.47,1.159,.476,.063,12);
    coin(m.plaster,.107,.56,1.211,.069,.114,9,.054);
  });
}
