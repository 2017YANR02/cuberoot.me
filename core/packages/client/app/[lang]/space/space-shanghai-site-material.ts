import { MeshStandardMaterial } from 'three';

// The preview builder and the detail worker must batch the same parts.
export function siteMaterial(color:number,metalness=0,roughness=.8,illumination=0) {
  const m=new MeshStandardMaterial({color,metalness,roughness});
  m.userData.spaceIllumination=illumination;
  m.customProgramCacheKey=()=>'shanghai-illumination-uniform-v1';
  return m;
}
