import type { Museum } from './space-shanghai-expo-pingpong-kit';
import { ceiling } from './space-shanghai-expo-pingpong-hall';

// Linear gallery tracks and three-pin spot bodies, centred on the public
// objects. The visitor system reuses one existing spot at a time.
export function galleryTracks(s:Museum) {
  const {m,box,cylinder}=s;
  for(const [x,z,length] of [
    [-12.326,11.404,12.08],[-12.234,2.508,12.014],[-12.538,-7.425,12.035],
    [-12.511,-20.728,12.123],[-.764,-18.477,7.38],[-.997,-9.774,7.523],
    [-.997,-5.218,7.528],[-.997,-.367,7.532],[-.997,4.238,7.52],
  ]) {
    box(m.matte,x,ceiling-.044,z,length,.102,.096);
    for(const k of [-2,-1,0,1,2]) {
      const u=x+length*.2216*k;
      box(m.slate,u,4.222,z,.041,.183,.046);
      cylinder(m.slate,[u,4.167,z],.123,.19,9);
      cylinder(m.opal,[u,4.072,z],.091,.017,9);
    }
  }
  // Black perimeter ceiling coves add depth above the cases and conceal
  // the lamps from eye level, especially at the turn between halls 3 and 4.
  for(const x of [-19.239,-6.145]) {
    for(const [start,end] of [[-25.208,-14.433],[-13.966,-3.183],[-2.361,6.54],[7.477,15.508]]) {
      box(m.dais,x,4.189,(start+end)/2,.819,.382,end-start);
      box(m.opal,x,3.993,(start+end)/2,.04,.015,end-start-.19);
    }
  }
}
