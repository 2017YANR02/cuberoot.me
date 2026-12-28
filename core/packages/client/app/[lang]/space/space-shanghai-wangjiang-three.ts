import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { tree } from './space-shanghai-planting';
import { pi, stationKit, yaw, type Station } from './space-shanghai-wangjiang-three-kit';
import { platform, terrace } from './space-shanghai-wangjiang-three-platform';
import { canopy } from './space-shanghai-wangjiang-three-roof';
import { envelope } from './space-shanghai-wangjiang-three-envelope';
import { passage, washrooms } from './space-shanghai-wangjiang-three-services';
import { loungeInterior } from './space-shanghai-wangjiang-three-lounge';

// The footprint is cut into the existing grass of way 967274370. Retain its
// ground elevation and keep the bridge's east continuation fully unobstructed.
function border({m,g,rod,add}:Station) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  for(const [x,z,h,r] of [[-9.412,-7.497,5.523,1.415],[9.512,-5.813,5.041,1.171]]){
    tree(g,[x*c-z*s,-.116,z*c+x*s],h,r,m.walnut,m.leaf);
    for(let j=0;j<3;j++){
      const a=j*2*pi/3;
      rod(m.wood,[x+.984*Math.cos(a),-.119,z+.984*Math.sin(a)],[x,2.071,z],.048);
    }
  }
  for(const [x,z,count,angle] of [[-5.528,-7.255,7,.023],[5.692,-7.105,6,-.133],[-9.24,.047,6,pi/2]]){
    for(let i=0;i<count;i++){
      const t=.852*(i-(count-1)/2);
      const crown=new THREE.DodecahedronGeometry(.523,1);
      crown.rotateY(i*2.458).scale(1.201,.714+.185*Math.sin(31*i),.925);
      add(m.hedge,crown,x+t*Math.cos(angle),.118,z+t*Math.sin(angle));
    }
  }
}

export function wangjiangThree(lots:Lot,material:MaterialFactory,font:Font){
  const k=stationKit(lots,material);
  platform(k);
  const soffit=canopy(k);
  envelope(k,soffit,font);
  terrace(k);
  passage(k);
  washrooms(k,soffit);
  loungeInterior(k);
  border(k);
  return k.group();
}
