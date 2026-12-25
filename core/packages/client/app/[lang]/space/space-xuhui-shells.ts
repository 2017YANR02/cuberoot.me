// Web-only counterparts to the three independently authored Blender buildings.
// Match the opening grid in refine_alibaba_{campus,districts}.py. The GLB path
// keeps the original artist meshes, including planted balconies and louvres.
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot, Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Parcel, offset, tau } from './space-xuhui-kit';

function mainBay(i:number,j:number,k:number) {
  if(i<0||j<0||i>=8||j>=8||k<0||k>=11)return false;
  if(i===3||i===4){
    if(j===2||j===5)return false;
    if(j===3||j===4)return k>=3;
    return [2,3,8,9].includes(k);
  }
  if(i>=6&&j>=2&&j<=5&&k>=4&&k<=7)return false;
  if(i>=6&&(j===1||j===6)&&(k===4||k===5))return false;
  if(j<=1&&i>=2&&i<=5&&k>=4&&k<=7)return false;
  if(j<=1&&(i===1||i===6)&&k===5)return false;
  if(i>=5&&j>=3&&k===10)return false;
  return !(i>=6&&(j===3||j===4)&&k<=1);
}
function northBay(i:number,j:number,k:number){
  if(i<0||j<0||i>=10||j>=6||k<0||k>=10)return false;
  if(i>=3&&i<=6&&j>=1&&j<=3)return false;
  if((i===4||i===5)&&j===0)return false;
  if(i>=3&&i<=6&&j>=4)return (j===5&&k<=7)||(j===4&&k>=3&&k<=4);
  const s=Math.min(i,9-i);
  if(k<=2)return s===1||s===2||(s===0&&[0,3,5].includes(j));
  if(k<=5)return s===0||s===1||(s===2&&(j===1||j===4));
  if(k<=8)return s===1||s===2||(s===0&&[0,2,5].includes(j));
  return (s===1||s===2)&&[0,1,4,5].includes(j);
}
export const campusShell=(north:boolean)=>(_:Lot,m:MaterialFactory,font:Font)=>{
  const [x,z,a,w,d,n,t]=north?[-3986,9479,tau/180,12.8,13,10,6]:[-3980.2,9594,-Math.atan2(15.7,105.8),13.5,10.5,8,8];
  const p=new Parcel(m,font,x,z,north?'Xuhui Z design':'Alibaba Xuhui Y').palette();
  const bay=north?northBay:mainBay;
  const y=(k:number)=>.12+(north?4.9*k:k<2?5.5*k:11+(k-2)*4.5);
  p.box('granite',x,-.36,z,north?141:116,north?1.02:.96,north?91:92,a);
  for(let i=0;i<n;i++)for(let j=0;j<t;j++)for(let k=0;k<11;k++){
    if(!bay(i,j,k))continue;
    const [u,v]=offset(x,z,a,(i-(n-1)/2)*w,((t-1)/2-j)*d);
    const b=y(k),h=y(k+1)-b;
    if(!bay(i,j,k+1))p.box('granite',u,b+h-.13,v,w,.26,d,a);
    if(!bay(i,j,k-1))p.box(north?'teak':'steel',u,b+.12,v,w,.24,d,a);
    for(const [di,dj,r,len,depth] of [[0,-1,0,w,d],[0,1,2,w,d],[1,0,-1,d,w],[-1,0,1,d,w]]){
      if(bay(i+di,j+dj,k))continue;
      const yaw=a+r*tau/4;
      const [gx,gz]=offset(u,v,yaw,0,depth/2-.17);
      p.box(p.random()<.35?'azure':'smoke',gx,b+h/2,gz,len,h,.23,yaw);
      p.box(north?'brass':'silver',gx,b+h-.34,gz,len,.72,.83,yaw);
      const count=Math.round(len/1.55);
      for(let q=0;q<count;q++){
        const [fx,fz]=offset(gx,gz,yaw,(q/count-.5)*len,.16);
        p.box(north?'brass':'steel',fx,b+h/2,fz,q===0?.29:.092,h,.32,yaw);
      }
      if(!bay(i,j,k-1))p.box('light',gx,b+.16,gz,len-.3,.068,.45,yaw);
    }
  }
  if(!north){
    const [sx,sz]=offset(x,z,a,54.55,-26);
    p.text('orange','Alibaba',sx,47.7,sz,22,4.4,a-tau/4,.22);
  }
  return p.finish();
};

export function artTower(_:Lot,m:MaterialFactory,font:Font){
  const p=new Parcel(m,font,-3955,9730,'Xuhui X Art Tower').palette();
  p.box('granite',-3955,-.36,9730,112,1.02,106);
  const wings:[Plan,number,number,number][]=[
    [[[-3983,9692],[-3953,9689],[-3950,9716],[-3971,9719]],14,3,3],
    [[[-3951,9684],[-3919,9684],[-3926,9714],[-3949,9713]],12,-3,-4],
    [[[-3921,9696],[-3905,9701],[-3907,9722],[-3926,9714]],10,2,4],
    [[[-3927,9726],[-3910,9736],[-3930,9761],[-3944,9740]],11,-3,-3],
    [[[-3945,9740],[-3931,9762],[-3952,9775],[-3972,9756]],13,4,-3],
    [[[-3998,9734],[-3971,9722],[-3957,9745],[-3986,9765]],14,-4,2],
    [[[-4005,9707],[-3981,9702],[-3972,9719],[-3998,9733]],12,3,4],
  ];
  for(const [plan,floors,dx,dz] of wings){
    const cx=plan.reduce((s,q)=>s+q[0]/4,0),cz=plan.reduce((s,q)=>s+q[1]/4,0);
    const y=(k:number)=>.12+(k?5.5+(k-1)*4.2:0);
    const outline=(k:number):Plan=>{
      const t=(y(k)-.12)/(y(floors)-.12),s=1.9*(t<.52?t:.52-(t-.52)*.35);
      return plan.map(([x,z])=>[cx+(x-cx)*.966+dx*s,cz+(z-cz)*.966-dz*s]);
    };
    for(let k=0;k<floors;k++){
      const lo=outline(k),hi=outline(k+1);
      const b=y(k),h=y(k+1);
      p.line('silver',hi,h-.29,.53,.61,true);
      for(let q=0;q<4;q++){
        const [x,z]=lo[q],[u,v]=lo[(q+1)%4],[X,Z]=hi[q],[U,V]=hi[(q+1)%4];
        p.quad(k%3?'azure':'smoke',[x,b,z],[X,h,Z],[U,h,V],[u,b,v]);
        const n=Math.ceil(Math.hypot(u-x,v-z)/1.52);
        for(let j=0;j<n;j++){
          const t=j/n;
          p.beam('steel',[x+(u-x)*t,b,z+(v-z)*t],[X+(U-X)*t,h,Z+(V-Z)*t],.19,4,.38);
        }
      }
    }
    p.slab('shade',outline(floors),y(floors)-.3,y(floors));
    p.box('steel',cx,y(floors)+1.1,cz,8,2.2,7);
  }
  return p.finish();
}
