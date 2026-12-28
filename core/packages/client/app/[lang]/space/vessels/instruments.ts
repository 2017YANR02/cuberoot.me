import * as THREE from 'three';
import { box, mesh, type ShipKit, type XYZ } from './kit';

// The antenna and its matching display share the same 24 rpm sweep.
export function scan(kit:ShipKit,node:THREE.Group,mast=false) {
  const axis:XYZ=mast ? [0,1,0] : [0,0,1];
  const direction=new THREE.Vector3(...axis);
  const rest=node.quaternion.clone();
  kit.instrument(node,(_heading,_speed,t)=>{
    node.quaternion.setFromAxisAngle(direction,-t*Math.PI*.8).premultiply(rest);
  });
}

export function scanner(kit:ShipKit,parent:THREE.Group,at:XYZ,size:XYZ,material:THREE.Material,angle=0) {
  const group=new THREE.Group();
  group.position.set(...at);
  group.rotation.y=angle;
  parent.add(group);
  box(group,material,[0,0,0],size);
  if(kit.detail) scan(kit,group,true);
}

// A small original dot matrix for the two repeaters. A texture changes
// only on a whole degree or a tenth of a knot and has no font dependency.
const glyph:Record<string,number[]> = {
  '0':[14,17,19,21,25,17,14], '1':[4,12,4,4,4,4,14],
  '2':[14,17,1,2,4,8,31], '3':[30,1,1,14,1,1,30], '4':[2,6,10,18,31,2,2],
  '5':[31,16,16,30,1,1,30], '6':[6,8,16,30,17,17,14],
  '7':[31,1,2,4,8,8,8], '8':[14,17,17,14,17,17,14], '9':[14,17,17,15,1,2,12],
  H:[17,17,17,31,17,17,17], D:[30,17,17,17,17,17,30], G:[14,17,16,23,17,17,14],
  K:[17,18,20,24,20,18,17], T:[31,4,4,4,4,4,4],
  '-':[0,0,0,14,0,0,0], '.':[0,0,0,0,0,4,4], '°':[6,9,9,6,0,0,0],
};

export function repeater(kit:ShipKit,display:THREE.Group,heading:boolean) {
  const width=38,height=21;
  const pixels=new Uint8Array(width*height*4);
  const tex=new THREE.DataTexture(pixels,width,height);
  tex.magFilter=THREE.NearestFilter;
  const m=new THREE.MeshBasicMaterial({map:tex,toneMapped:false});
  const panel=new THREE.Group();
  panel.position.set(.273,.037,.052);
  mesh(panel,m,new THREE.PlaneGeometry(.337,.185));
  display.add(panel);
  const draw=(text:string,top:number,amber:boolean)=>{
    const start=Math.round((width-6*text.length)/2);
    for(const [i,char] of [...text].entries()) {
      for(const [row,bits] of glyph[char].entries()) for(let col=0;col<5;col++) {
        if(!(bits & (16>>col))) continue;
        const offset=((height-1-top-row)*width+start+i*6+col)*4;
        pixels[offset]=amber ? 223 : 44;
        pixels[offset+1]=amber ? 157 : 232;
        pixels[offset+2]=amber ? 37 : 189;
      }
    }
  };
  let previous=NaN;
  kit.instrument(panel,(bearing,speed)=>{
    const value=heading ? THREE.MathUtils.euclideanModulo(Math.round(bearing*180/Math.PI),360) : Math.round(speed*36_000/1852);
    if(value===previous) return;
    previous=value;
    for(let i=0;i<pixels.length;i+=4) {
      pixels[i]=1; pixels[i+1]=5; pixels[i+2]=9; pixels[i+3]=255;
    }
    draw(heading ? 'HDG' : 'KT',2,true);
    draw(heading ? String(value).padStart(3,'0')+'°' : (value/10).toFixed(1),12,false);
    tex.needsUpdate=true;
  });
}
