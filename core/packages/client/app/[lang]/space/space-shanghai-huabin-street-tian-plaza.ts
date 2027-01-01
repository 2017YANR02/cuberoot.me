import { between, length, localFace } from './space-shanghai-block';
import { avenuePavement } from './space-shanghai-huabin-street-avenue-road';
import { streetBin } from './space-shanghai-huabin-street-shore-garden';
import { bankRail } from './space-shanghai-huabin-street-shore-north';
import { tianAngle, tianOrigin } from './space-shanghai-huabin-street-tian-axis';
import {
  tianColumns, tianPlazaBin, tianPlazaGround, tianPlazaKey, tianPlazaTrees, tianPlazaWall,
  tianPorticoAngle, tianWallCenter, tianWallWidth,
} from './space-shanghai-huabin-street-tian-plaza-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// The cream frames are open to the sky, with a transverse beam over
// each pair of square piers. The dark revetment stops short at both ends.
function portico(p:Plot) {
  const a=tianPorticoAngle,top=7.557,base=6.323;
  p.surface('ivory','concrete',0xe4dfd1,.026,.789,.026);
  p.surface('reveal','concrete',0xb4ad9f,.031,.824,.017);
  p.surface('grout','concrete',0x8f8779,.019,.853,.021);
  p.surface('granite','concrete',0x4e4c4b,.132,.679,.022);
  p.paint('iron',0x424442,.353,.487,.027);
  for(const j of [0,1]){
    const head=tianColumns[0][j].point,foot=tianColumns[tianColumns.length-1][j].point;
    const [x,z]=between(head,foot,.5),span=length(head,foot)+.878;
    p.box('ivory',x,(top+base)/2,z,.936,top-base,span,a);
    p.box('reveal',x,top+.039,z,.951,.079,span+.013,a);
  }
  for(const pair of tianColumns){
    const [u,v]=pair,[x,z]=between(u.point,v.point,.5);
    const w=length(u.point,v.point)-.934;
    p.box('ivory',x,(top+base)/2+.009,z,w,top-base-.111,.868,a);
    p.box('reveal',x,base+.047,z,w-.005,.033,.855,a);
    for(const {point:[i,j],y} of pair){
      const f=localFace(i,j,a),height=base-y;
      p.box('ivory',i,y+(height-.105)/2,j,.936,height+.105,.878,a);
      p.box('reveal',i,y+.044,j,.951,.133,.896,a);
      for(const sign of [-1,1])for(let k=1;k<=3;k++){
        const h=y+k*height/4;
        p.box('grout',...f(sign*.469,h,0),.005,.008,.838,a);
        p.box('grout',...f(0,h,sign*.44),.906,.008,.005,a);
      }
    }
  }
  const f=localFace(...tianWallCenter,a),d=11.517;
  p.box('granite',...f(0,.036,0),tianWallWidth,.971,d*2,a);
  p.box('metal',...f(0,.536,0),tianWallWidth+.028,.048,d*2+.06,a);
  for(let i=0;i<=148;i++){
    const z=-d+i*2*d/148;
    p.beam('iron',f(0,.55,z),f(0,1.062,z),i%12?.021:.044,4);
  }
  p.box('iron',...f(0,1.067,0),.047,.049,d*2+.043,a);
}

function planting(p:Plot) {
  const {tree,plants}=streetTrees(p);
  p.surface('bark-stake','wood',0x987348,.031,.78,.028);
  p.surface('earth','turf',0x635648,.014,.956,.012);
  for(const [i,{point:[x,z],y}] of tianPlazaTrees.entries()){
    const f=localFace(x,z,tianAngle);
    if(!i){
      p.box('earth',x,y+.008,z,1.683,.022,1.626,tianAngle);
      for(const sign of [-1,1]){
        p.box('edge',...f(sign*.85,y+.019,0),.063,.056,1.742,tianAngle);
        p.box('edge',...f(0,y+.019,sign*.851),1.629,.056,.068,tianAngle);
      }
    }
    tree([x,y-.049,z],6.83+p.random()*1.713,1.751+p.random()*.706,5,'quay');
    for(const u of [-1,1])for(const v of [-1,1])p.beam('bark-stake',
      f(u*.521,y-.064,v*.545),f(u*.078,y+1.656,v*.086),.062,5);
    p.beam('metal',f(0,y+1.461),f(0,y+1.541),.332,7);
    if(i)for(let j=0;j<5;j++){
      const t=j*Math.PI*.4;
      plants.tuft(j?leaf.privet:leaf.silver,x+Math.cos(t)*.687,y-.034,z+Math.sin(t)*.687,1.449,.331+p.random()*.284);
    }
  }
  plants.flush();
}
export const huabinTianyaoqiaoPlaza:ShanghaiSite={
  key:tianPlazaKey,ways:[],requires:[1194270017],
  build(_lots,material,font) {
    const p=new Plot(material,font,...tianOrigin,'Tianyaoqiao riverside colonnade');
    avenuePavement(p);
    p.paint('metal',0x44474a,.152,.673,.017);
    p.paint('slot',0x252728,.072,.82,.008);
    p.surface('paving','pavers',0xe3cdb8,.027,.861,.029);
    p.surface('field','turf',0x738848,.014,.957,.01);
    p.surface('run','asphalt',0xc38473,.019,.906,.027);
    p.surface('slate','pavers',0x847f79,.057,.79,.026);
    for(const {finish,face} of tianPlazaGround)p.tri(finish,...face);
    portico(p);
    bankRail(p,tianPlazaWall);
    planting(p);
    streetBin(p,tianPlazaBin);
    return p.finish();
  },
};
