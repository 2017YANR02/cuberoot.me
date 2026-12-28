import * as THREE from 'three';
import { both, pi, type Hotel } from './space-shanghai-south-stregis-kit';

export function furniture(k: Hotel) {
  const { m, at, add, box, rod, disc, petal }=k;

  // A rolled back rises out of the arms. Its two faces meet in the
  // upholstered top edge, so the chair is closed from the roof as well.
  function chair(x:number,z:number,turn:number,cloth:THREE.Material) {
    at(x,0,z,turn,()=>{
      for(const a of both) for(const b of both)
        rod(m.frame,[a*.233,.012,b*.215],[a*.164,.389,b*.158],.042);
      disc(m.walnut,0,.372,.012,.284,.052,.272,1,12);
      disc(cloth,0,.434,.014,.277,.12,.291,1,12);
      const path:THREE.Vector2[]=[];
      for(const side of both) for(let i=0; i<=10;i++) {
        const theta=side*(i-5)*.367, r=.3+side*.044;
        path.push(new THREE.Vector2(r*Math.sin(theta),r*Math.cos(theta)));
      }
      const back = new THREE.ExtrudeGeometry(new THREE.Shape(path),{depth:.445,bevelEnabled:false});
      back.rotateX(-pi/2);
      const p=back.getAttribute('position');
      for(let i=0;i<p.count;i++) {
        const t=p.getY(i)/.445, z=p.getZ(i);
        p.setXYZ(i,p.getX(i)*(1+.12*t),.359+p.getY(i)*(.617-.964*z),z-.039*t);
      }
      back.computeVertexNormals();
      add(cloth,back);
    });
  }

  function flowers(x:number,y:number,z:number,size:number, large=false) {
    const vase=large?m.noir:m.pearl;
    disc(vase,x,y+size*.192,z,size*.207,size*.381,size*.109,1,12);
    disc(vase,x,y+size*.435,z,size*.11,size*.11,size*.208,1,12);
    disc(m.gold,x,y+size*.493,z,size*.123,size*.019,size*.123,1,12);
    const n=large?31:8;
    for(let i=0;i<n;i++) {
      const angle=2.4*i, radius=size*.42*Math.sqrt((i+.5)/n);
      const u=x+Math.cos(angle)*radius, v=z+Math.sin(angle)*radius;
      const h=y+size*(.895+.126*Math.cos(6.32*i)-.156*i/n+.067*Math.sin(i));
      rod(m.leaf,[x,y+size*.451,z],[u,h,v],size*.014);
      if (large) petal(m.leaf,u,h-.133*size,v,.052*size,.173*size,.029*size,.65,angle);
      for(let j=0;j<(large?5:3);j++) {
        const t=angle+j*(large?1.257:2.094);
        const colour=i%5===2?m.blush:j%3===2?m.silk:m.linen;
        petal(colour,u+.044*size*Math.sin(t),h,v+.044*size*Math.cos(t),
          .05*size,.094*size,.032*size,.14,t,.66);
      }
    }
  }

  function table(x:number,z:number,r:number,height=.73) {
    disc(m.frame,x,.044,z,r*.503,.079,r*.572);
    disc(m.gold,x,height/2,z,r*.153,height-.035,r*.259,1,12);
    disc(m.bronze,x,height-.057,z,r,.073,r*.953,1,20);
    disc(m.pearl,x,height-.014,z,r*.977,.04,r*.977,1,20);
  }

  function chandelier(x:number,y:number,z:number,span:number) {
    const r=span;
    disc(m.bronze,x,y-.075*r,z,.168*r,.15*r);
    disc(m.gold,x,y-.313*r,z,.037*r,.511*r);
    disc(m.lamp,x,y-.711*r,z,.423*r,.245*r,.271*r);
    disc(m.gold,x,y-.594*r,z,.478*r,.073*r);
    disc(m.gold,x,y-.886*r,z,.285*r,.127*r,.044*r);
    for (let j=0;j<12;j++) {
      const a=j*pi/6, dx=Math.sin(a)*r, dz=Math.cos(a)*r;
      petal(j%2===0?m.gold:m.silk,x+.631*dx,y-.428*r,z+.631*dz,
        .152*r,.353*r,.053*r,0,a,1.039);
      petal(m.frost,x+.324*dx,y-.733*r,z+.324*dz,.057*r,.153*r,.046*r,0,a,.493);
    }
  }

  function sofa(x:number,z:number,turn:number,width:number,cloth=m.silk) {
    at(x,0,z,turn,()=>{
      box(m.frame,0,.143,0,width-.167,.199,.719);
      box(cloth,0,.312,.015,width,.261,.839,.112);
      box(cloth,0,.617,-.323,width,.602,.218,.104);
      for(const s of both) {
        box(cloth,(width/2-.105)*s,.497,.053,.201,.403,.747,.089);
        const cushion=new RoundedPillow(.423,.426,.194);
        cushion.rotateX(-.239).rotateZ(.14*s);
        add(s<0?m.rug:m.linen,cushion,s*(width/2-.425),.627,-.047);
      }
    });
  }
  return { chair, flowers, table, chandelier, sofa };
}

// A puffed centre and pinched corners keep a thin piped edge even with a
// fairly coarse silhouette. Do not collapse the poles of a box into a line.
export class RoundedPillow extends THREE.BoxGeometry {
  constructor(w:number,h:number,d:number) {
    super(w,h,d,6,4,1);
    const p=this.getAttribute('position');
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i)*2/w, y=p.getY(i)*2/h;
      const bulge=(1-x*x)*(1-y*y);
      p.setXYZ(i,p.getX(i)*(1-.092*y*y),p.getY(i)*(1-.094*x*x),
        p.getZ(i)*(.129+.972*bulge));
    }
    this.computeVertexNormals();
  }
}
