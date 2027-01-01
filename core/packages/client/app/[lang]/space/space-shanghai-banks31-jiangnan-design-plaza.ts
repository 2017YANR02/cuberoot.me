import { SphereGeometry } from 'three';
import { localFace, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { designAngle, designBase, designFigure, designLot, designOrigin, designPlazaKey }
  from './space-shanghai-banks31-jiangnan-ubpa-plan';

// The forecourt has an open stone apron facing Baotun Road, with a low
// hedge at the curb. The other side has a banded promenade, benches,
// a small lawn and planted screens between the black glass lanterns.
// https://www.thape.com/news/82
export const designPlaza: ShanghaiSite = {
  key:designPlazaKey, ways:[], requires:[designLot],
  build(lots,material,_font,roads) {
    const k=landscape('Shanghai Design Center Plaza',designOrigin,designAngle,lots,material,roads);
    const {box,g,paint,fill,paving,granite,steel,lawn,light,bark,strip,alley,shrubs}=k;
    const silver=paint('Polished steel',0xc4cbd1,.727,.128,.136);
    const warm=paint('Peach granite',0xb9997e,.081,.724,.109,'promenade');
    k.pad(granite,[[-36.312,24.577],[-19.667,2.196],[-8.826,-32.444],[14.175,-34.288],
      [80.141,-35.683],[87.992,-2.494],[87.279,86.521],[80.483,114.618],
      [39.071,94.512],[-5.919,72.309],[-27.719,66.341]],-.129);
    fill(paving,[[-27.924,29.972],[-12.517,19.124],[-7.111,-31.132],[76.48,-33.791],
      [82.414,3.255],[79.871,91.345],[77.482,108.320],[27.515,85.481],[-21.333,61.578]],-.045);

    // Carry the approach up to the footpath without changing its grade.
    const street:Plan=[[-8.516,65.983],[67.172,100.62],[77.147,104.854]];
    strip(paving,street,5.973,-.023);
    strip(granite,street,.267,.008,-2.813);
    const east:Plan=[[76.174,-24.772],[78.626,-.672],[77.418,77.389],[74.677,100.474]];
    strip(granite,east,4.071,-.026);
    strip(paving,east,3.316,-.009);
    for(let i=0;i<9;i++)
      strip(granite,[[10.353+i*7.842,75.091],[10.353+i*7.842,74.312+i*3.438]],.257,-.012);
    // The old workshop bays are picked out in the paving in front of
    // the entrance. No bollards or planters block the public doors.
    strip(granite,[[16.963,78.349],[71.539,78.349]],.338,-.014);
    strip(granite,[[46.417,88.376],[72.953,88.376]],.288,-.016);

    // Group of polished rounded forms at the arched end. Each support
    // starts just inside the same low ellipse as the ground obstruction.
    k.pad(granite,designBase,.077);
    const {x,z}=designFigure;
    for(const [dx,y,dz,a,b,c,rz,ry] of [
      [-2.167,1.294,-.25,.807,1.473,.679,-.512,.273],
      [-.824,2.363,-.197,1.127,.792,.821,.381,-.342],
      [-.287,3.621,-.364,.751,1.016,.657,.319,.152],
      [.693,2.331,.142,.998,.553,.673,-.407,.339],
      [1.872,1.239,.344,.994,1.478,.838,.519,-.147],
      [2.174,2.664,-.212,.677,.978,.563,-.617,-.204],
      [-1.946,3.099,.061,.669,.917,.542,-.909,.197],
    ]) {
      const shape=new SphereGeometry(1,18,11);
      shape.scale(a,b,c).rotateZ(rz).rotateY(ry);
      g.add(shape,silver.material,[x+dx,y,z+dz]);
    }
    for (const q of [-2.31,2.249]) box(silver,x+q,.171,z,.621,.231,.585);

    function planter(p:Point,angle=0) {
      const f=localFace(...p,angle);
      box(steel,0,.317,0,2.671,.721,1.367,f);
      for(let i=0;i<4;i++) {
        for(const s of signs) {
          box(bark,0,.116+i*.171,s*.716,2.83,.124,.104,f);
          box(bark,s*1.367,.116+i*.171,0,.105,.124,1.367,f);
        }
      }
      for(let i=0;i<3;i++) {
        const [x,z]=planPoint(f,(i-1)*.819,0);
        k.crown(k.hedge,x,.927,z,.732,.654);
      }
    }
    planter([71.782,83.289],-.057);
    planter([60.913,-4.978],.032);
    planter([19.719,-5.194],-.134);

    // Rows parallel to the kerb rather than the building. The gaps
    // align with the corner crossing and the main entrance.
    const curbSlope=Math.atan2(34.1,73.6);
    const at=localFace(-7.398,73.087,curbSlope);
    const q=(u:number,v:number)=>planPoint(at,u,v);
    for (const [a,b] of [[5.348,17.343],[31.209,42.267],[50.721,79.514]]) {
      fill(lawn,[q(a,-6.363),q(b,-6.363),q(b,-3.421),q(a,-3.421)],.024);
      strip(granite,[q(a,-6.384),q(b,-6.384)],.172,.034);
      shrubs(q(a+.772,-5.362),q(b-.737,-5.362),1.073);
      const n=Math.floor((b-a)/6.533);
      for(let i=0;i<n;i++) {
        const p=q(a+(i+.5)*(b-a)/n,-5.641);
        if (!k.tree(p,6.715)) k.tree(p,4.584);
      }
    }
    fill(lawn,[[1.828,65.149],[8.886,65.097],[9.452,70.215],[4.138,68.362]],.021);
    k.tree([5.768,67.125],5.722);
    fill(lawn,[[76.621,12.121],[79.891,12.411],[79.034,32.584],[76.47,31.782]],.022);
    fill(lawn,[[75.818,48.884],[79.112,48.964],[78.452,71.616],[75.384,71.429]],.028);
    alley([78.051,13.527],[77.118,30.897],3,5.478);
    alley([77.678,49.267],[76.699,71.211],3,6.173);
    shrubs([78.052,14.273],[77.628,29.841],1.169);
    shrubs([77.846,50.481],[77.094,69.471],1.267);
    for(let j=0;j<5;j++) k.lamp([75.065-j*.188,12.786+j*14.285],4.372);

    // Timber and light stone strips on the north side of the old works.
    const north:Plan=[[1.117,-8.787],[71.863,-8.263]];
    strip(warm,north,10.811,-.026);
    for(let i=0;i<13;i++) {
      const m=i%3===0 ? granite : i%3===1 ? bark : paving;
      strip(m,north,i%3===0 ? .509 : .271,-.005,i*.795-4.617);
    }
    for(const x of [13.412,55.156]) {
      k.bench([x,-4.483],[x+2.978,-4.483]);
      k.bench([x,-12.673],[x+2.978,-12.673]);
    }
    fill(lawn,[[9.426,-30.324],[42.101,-31.085],[44.632,-17.996],[41.553,-15.849],
      [13.057,-16.214],[9.614,-18.742]],-.011);
    strip(granite,[[26.706,-34.183],[26.896,-10.529]],2.928,.026);
    shrubs([11.167,-18.382],[23.673,-18.779],1.813);
    shrubs([29.953,-18.372],[42.218,-18.901],1.732);
    alley([11.587,-25.873],[23.563,-26.106],2,6.768);
    alley([29.362,-25.813],[42.191,-26.087],2,6.826);
    fill(lawn,[[53.061,-30.136],[73.226,-32.213],[75.088,-15.341],[54.612,-15.449]],-.013);
    alley([54.628,-25.691],[72.487,-26.453],3,6.618);
    shrubs([55.713,-17.842],[72.296,-17.937],1.681);

    // A narrow service walk between Hamburg House and the old hall.
    fill(lawn,[[-13.349,28.788],[-8.967,28.123],[-11.096,56.433],[-30.219,52.729],
      [-29.177,37.977],[-26.662,37.978],[-20.287,29.842]],-.019);
    alley([-11.748,34.566],[-14.183,53.174],3,6.115);
    alley([-23.141,38.697],[-26.383,50.884],2,6.823);
    shrubs([-14.874,37.447],[-17.029,52.263],1.614);
    for(const [a,b] of [[22.667,25.218],[33.637,37.841],[46.227,55.078]]) {
      for(let i=0;i<Math.floor((b-a)*1.387);i++) {
        const u=a+.378+i*.721;
        k.crown(k.hedge,-.984,1.212,u,.616,1.387);
      }
    }
    for(const p of [[-8.525,18.745],[-9.392,32.961],[-12.048,58.189],[8.156,-13.731],
      [23.56,-13.922],[45.683,-13.506],[61.055,-13.194],[15.291,78.152],[39.193,86.518],
      [69.732,92.162]] as Plan) {
      const [x,z]=p;
      if (!k.clear(p,.667)) continue;
      box(steel,x,.519,z,.176,1.174,.244);
      box(light,x,1.087,z,.183,.264,.249);
      box(steel,x,1.236,z,.231,.079,.279);
    }
    return k.build();
  },
};
