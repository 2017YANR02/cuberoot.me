import type { Mesh } from 'three';
import { block, front, localFace, sides, type Plan } from './space-shanghai-block';
import { northPark } from './space-shanghai-botanic-north-plan';
import { box } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Blue hall over Zhangjiatang. Use the original footprint and height
// from the active map. The river view shows a pale blue gable and a
// shorter open-sided canopy projecting towards the park.
const way=152975517;
export const westBlueSite:ShanghaiSite={
  key:'huabinBotanyWestBlue',ways:[way],
  build(lots,material) {
    const lot=lots.get('way/'+way);
    if (!lot?.height) throw new Error('Missing western riverside hall');
    const origin=northPark([193,590]),yaw=4.32*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
    const {g,finish,group}=block('Zhangjiatang blue roof',origin,lots,material);
    const concrete=new Members(g,exteriorFinish(finish('Stone plinth',0x706f64,.039,.882,.012),'dash'));
    const pale=new Members(g,finish('Pale panels',0xd6d5cc,.116,.741,.031));
    const blue=new Members(g,exteriorFinish(finish('Blue roof',0x73c5ed,.145,.635,.028),'aluminium'));
    const seam=new Members(g,finish('Blue seam',0xaad4e5,.238,.542,.033));
    const iron=new Members(g,finish('Edge shadow',0x4b555a,.221,.615));
    const rail=new Members(g,finish('Painted handrail',0xc9893d,.287,.573,.063));
    const glass=new Members(g,curtain(finish('Grey lights',0x567078,.221,.362,.02),'laminate'));
    const points:Plan=lot.points.slice(0,-1).map(([x,z])=>{
      const u=x-origin[0],v=z-origin[1];
      return [u*c-v*s,u*s+v*c];
    });
    const high=lot.height,eave=high-1.159,base=3.312;
    botanySlab(g,points,base,concrete.material);
    sides(points,(a,b,_,len)=>{
      const f=front(a,b);
      box(f,pale,0,base-.138,.049,len+.128,.273,.214);
      box(f,iron,0,.274,.047,len+.116,.439,.153);
      const n=Math.round(len/5.646);
      if (!n) return;
      for (let j=0;j<n;j++) {
        const x=((j+.5)/n-.5)*len;
        box(f,pale,x,1.713,.084,.271,2.847,.243);
      }
    });

    const f=localFace(-2.18,9.37,0),w=18.864,d=41.715;
    box(f,pale,0,(eave+base)/2-.051,0,w,eave-base+.102,d);
    const roof=(u:number,v:number):Vec3=>f(u,high-Math.abs(u)/(w/2+.381)*(high-eave),v);
    const edge=w/2+.381, reach=d/2+.369;
    for (const side of [-1,1]) {
      const a=side<0?-edge:0,b=a+edge;
      blue.quad(roof(a,-reach),roof(a,reach),roof(b,reach),roof(b,-reach),0,0,22,5);
      const end=side*d/2;
      const left=roof(-edge,end),right=roof(edge,end),top=roof(0,end);
      if (side<0) pale.triangle(left,top,right);
      else pale.triangle(right,top,left);
      seam.strut(roof(-edge,side*reach),roof(0,side*reach),.181);
      seam.strut(roof(0,side*reach),roof(edge,side*reach),.181);
      box(f,iron,side*edge,eave-.096,0,.208,.233,2*reach);
      box(f,iron,0,eave-.107,side*reach,w+.782,.218,.154);
      const face=localFace(-2.18,9.37+end,side<0?Math.PI:0);
      for(let j=-2;j<=2;j++) {
        const x=j*3.486;
        sheet(glass,face,base+1.028,eave-1.02,x-1.48,x+1.48,.062,2*j,0,2*j+2,2);
        box(face,pale,x,base+.991,.098,3.183,.129,.239);
        box(face,pale,x,base+3.196,.089,3.073,.116,.113);
      }
    }
    for(let i=-10;i<=10;i++) {
      const u=i*edge/10;
      seam.strut(roof(u,-reach),roof(u,reach),i===0?.139:.044);
    }
    for(const side of [-1,1]) {
      const f=localFace(-2.18+side*w/2,9.37,-side*Math.PI/2);
      for(let i=0;i<9;i++) {
        const x=(i-4)*d/9;
        sheet(glass,f,eave-2.094,eave-.691,x-2.083,x+2.083,.065,i*4,0,i*4+4,1);
        box(f,pale,x,eave-2.143,.098,4.377,.142,.237);
        for(const u of [-1.041,0,1.041]) box(f,pale,x+u,eave-1.396,.108,.072,1.482,.101);
      }
      for(let i=0;i<=9;i++)box(f,concrete,(i/9-.5)*(d-.318),base+(eave-base)/2,
        .053,.314,eave-base,.271);
    }

    const rear=localFace(-3.21,-19.419,0), back=localFace(7.232,-19.419,-Math.PI/2);
    box(rear,pale,0,(base+5.927)/2-.027,0,20.884,5.981-base,14.739);
    box(rear,iron,0,5.998,0,21.244,.169,15.08);
    for(let k=0;k<3;k++) {
      const p=(k-1)*4.913;
      sheet(glass,back,4.165,5.547,p-1.354,p+1.354,.039,k*2,0,k*2+2,1);
      box(back,pale,p,4.156,.095,2.896,.14,.253);
    }

    // Five bays on the high plinth. The roof falls towards the water,
    // with a separate underside so the open arcade reads from below.
    const porch=localFace(13.48,3.12,-Math.PI/2);
    const half=14.693, tip=.684, inside=-6.269;
    const edgePoint=(u:number,v:number,d=0)=>porch(u,6.766-.086*v+d,v);
    const extent=half+.447;
    const a=edgePoint(-extent,inside),b=edgePoint(-extent,tip);
    const c1=edgePoint(extent,tip),d1=edgePoint(extent,inside);
    blue.quad(a,b,c1,d1,0,0,24,3);
    iron.quad(edgePoint(-extent,inside,-.086),edgePoint(extent,inside,-.086),
      edgePoint(extent,tip,-.086),edgePoint(-extent,tip,-.086));
    box(porch,blue,0,6.621,tip,2*extent+.116,.192,.121);
    box(porch,pale,0,6.399,0,2*extent,.323,.438);
    box(porch,iron,0,base+.016,-2.954,2*half+.481,.066,6.45);
    for(let i=0;i<=5;i++) {
      const u=half*(i/2.5-1);
      box(porch,pale,u,(base+6.385)/2,0,.342,6.385-base,.395);
      box(porch,concrete,u,base+.191,0,.436,.382,.493);
      box(porch,pale,u,6.37,-3.076,.309,.301,6.301);
      seam.strut(edgePoint(u,inside),edgePoint(u,tip),.074);
      if(i===5)continue;
      const mid=u+half/5;
      sheet(glass,porch,base+.231,6.331,mid-2.481,mid+2.481,-5.875,i*4,0,i*4+4,2);
      for(let j=1;j<=3;j++)box(porch,rail,u+j*half/10,base+.552,.118,.046,1.071,.054);
    }
    for (const h of [.482,1.072])box(porch,rail,0,base+h,.122,2*half,.049,.057);
    for(const side of [-1,1])seam.strut(edgePoint(side*extent,inside,-.054),
      edgePoint(side*extent,tip,-.054),.167);
    for (const batch of [concrete,pale,blue,seam,iron,glass,rail]) batch.flush();
    const result=group();
    for(const mesh of result.children as Mesh[]) mesh.geometry.rotateY(yaw);
    return result;
  },
};
