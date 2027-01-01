import { localFace, type Point } from './space-shanghai-block';
import { avenuePavement } from './space-shanghai-huabin-street-avenue-road';
import { streetPlane } from './space-shanghai-huabin-street-flat';
import { longhuaCourts } from './space-shanghai-huabin-street-longhua-courts';
import {
  longhuaDiscRim, longhuaGlobes, longhuaGround, longhuaTrees, longhuaWall, plazaDisc,
} from './space-shanghai-huabin-street-longhua-plan';
import { bankBenches } from './space-shanghai-huabin-street-shore-garden';
import { bankRail } from './space-shanghai-huabin-street-shore-north';
import { bankLevel } from './space-shanghai-huabin-street-shore-reach-axis';
import { longhuaKey } from './space-shanghai-huabin-street-shore-retire';
import { tianAngle, tianPoint } from './space-shanghai-huabin-street-tian-axis';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

function grove(p:Plot) {
  const {tree,plants}=streetTrees(p);
  for(const [j,{point:[x,z],y,r}] of longhuaTrees.entries()){
    tree([x,y-.047,z],2.814*r+1.035,r,5,'quay');
    const f=localFace(x,z,tianAngle);
    for(let i=0;i<3;i++){
      const t=j*.184+i*Math.PI*2/3,u=Math.cos(t),v=Math.sin(t);
      p.beam('brace',f(.671*u,y-.081,.671*v),f(.106*u,y+1.559,.106*v),.046);
    }
    p.beam('metal',f(0,y+1.411),f(0,y+1.477),.383,6);
    if(j%4===0)plants.tuft(leaf.silver,x+.396,y-.01,z-.572,1.021,.519);
  }
  plants.flush();
}
function ground(p:Plot) {
  avenuePavement(p);
  p.surface('grass','turf',0x74874a,.014,.947,.014);
  p.surface('run','asphalt',0xc38473,.019,.906,.027);
  p.surface('paving','pavers',0xe3cdb8,.027,.861,.029);
  p.surface('court','asphalt',0x5caaae,.063,.736,.019);
  p.surface('blue','asphalt',0x677c95,.033,.819,.017);
  p.surface('vermilion','asphalt',0xb8654b,.029,.863,.024);
  for(const {face,finish} of longhuaGround)if(finish!=='disc')p.tri(finish,...face);
  const [x,z]=plazaDisc;
  const disc=Array.from({length:40},(_,i):Point=>tianPoint(x+4.059*Math.cos(i*Math.PI/20),z+4.059*Math.sin(i*Math.PI/20)));
  streetPlane(p,'paving',bankLevel,longhuaDiscRim,disc);
  streetPlane(p,'vermilion',bankLevel,disc);
}

export const huabinLonghuaPromenade:ShanghaiSite={
  key:longhuaKey,ways:[],requires:[865171702],
  build(_lots,material,font) {
    const p=new Plot(material,font,...tianPoint(32,-156),'Longhua riverside promenade');
    ground(p);
    p.paint('brace',0x795841,.02,.846,.016);
    p.paint('metal',0x4c5456,.452,.517,.032);
    p.paint('lamp',0xffeace,.036,.489,1.87);
    p.paint('globe',0xffefda,.063,.368,2.337);
    bankRail(p,longhuaWall);
    bankBenches(p,[],longhuaGlobes);
    grove(p);
    longhuaCourts(p);
    return p.finish();
  },
};
