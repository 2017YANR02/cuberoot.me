import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { ribbon, type block } from './space-shanghai-block';
import { cityReflectionUniforms, skylineShader } from './space-shanghai-reflections';
import type convention from './space-shanghai-convention-plan.json';

type Wing = typeof convention.wings[number];
const rad = Math.PI / 180;
export const GLOBE = 'pudong-glass-globe-v1';

// A sphere sees pavement, water, the towers and sky together. The broad
// reflection uses the true normal, with smaller changes at the pane edges.
// Keep the map on the actual glass in Blender, independently of this shader.
export function atlasGlass(m: THREE.Material) {
  const compile = m.onBeforeCompile;
  m.userData.spaceShaderKey = GLOBE;
  m.customProgramCacheKey = () => GLOBE;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    Object.assign(shader.uniforms, cityReflectionUniforms(m));
    const varying = 'varying vec3 pdPoint, globeNormal; varying vec2 globePane;\n';
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      pdPoint = (modelMatrix * vec4(position,1.)).xyz;
      globeNormal = normalize(mat3(modelMatrix) * normal);
      globePane = uv;
    `);
    shader.fragmentShader = varying + `
      float pdNoise(vec2 p){
        vec3 a=fract(p.xyx*vec3(.11,.19,.145));
        a+=dot(a,31.17+a.yzx);
        return fract(a.z*(a.x+a.y));
      }
      float globeLine(float distanceToEdge,float halfWidth,float pixel) {
        return min(halfWidth*2./pixel,clamp(.5+(halfWidth-distanceToEdge)/pixel,0.,1.));
      }
    ` + skylineShader + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 n=normalize(globeNormal);
      vec2 cell=floor(globePane);
      float stagger=pdNoise(cell)-.5;
      vec3 eye=normalize(pdPoint-cameraPosition);
      vec3 ray=reflect(eye,normalize(n+.013*stagger*n.zxy));
      vec3 hit=pdBuildings(ray);
      vec3 sky=mix(vec3(.665,.76,.77),vec3(.151,.339,.519),smoothstep(.03,.94,ray.y));
      vec3 view=mix(sky,vec3(.83,.864,.845)*hit.x,hit.z);
      float grazing=pow(1.-max(0.,dot(n,-eye)),3.);
      float az=atan(n.z,n.x);
      float chamber=sin(91.*az+2.43*cos(az*13.))*.5+.5;
      float corridor=1.-smoothstep(.057,.116,abs(n.y+.09));
      float lowerRim=1.-smoothstep(.052,.103,abs(n.y+.397));
      float glare=exp(-10.*abs(ray.y-.31))*(.5+.5*cos(az*15.+ray.y*4.));
      vec3 day=outgoingLight*.31+view*(.131+diffuseColor.rgb*.537+grazing*.317);
      day+=glare*.217;
      day*=1.-(corridor+.67*lowerRim)*(.243+.41*chamber);
      day*=1.+stagger*.121;
      vec2 d=max(fwidth(globePane),.0001);
      vec2 offset=abs(fract(globePane+.5)-.5);
      float rails=globeLine(offset.y,.051,d.y);
      float upright=globeLine(offset.x,.018,d.x);
      float high=smoothstep(.33,.73,n.y);
      float plinth=1.-smoothstep(-.24,.03,n.y);
      vec3 lit=mix(vec3(.013,.084,.154),vec3(.009,.024,.068),high);
      float peak=smoothstep(.62,.76,n.y)*(1.-smoothstep(.795,.832,n.y));
      float mid=1.-smoothstep(.102,.197,abs(n.y-.241));
      float lamp=step(.774,pdNoise(floor(vec2(az*59.33,1.))));
      float room=step(.506,pdNoise(floor(vec2(az*11.,.327))));
      float tables=step(.799,pdNoise(floor(vec2(az*37.,9.7))))*smoothstep(.011,.069,-.091-n.y);
      lit+=vec3(.156,.252,.346)*(mid+peak)*(.677+stagger*.662);
      lit*=.71+stagger*.31+.36*chamber;
      lit+=vec3(.924,.472,.199)*(corridor*(.045+.512*room+lamp*.53)+.431*lowerRim*plinth*room)*(1.-.93*tables);
      lit+=vec3(.153,.354,.68)*(.213*rails+.061*upright);
      lit+=vec3(.42,.724,1.)*(.673*exp(-abs(n.y-.164)*69.)+.47*exp(-abs(n.y-.713)*62.));
      vec3 night=lit+hit.z*hit.y*vec3(.228,.193,.145)+outgoingLight*.076;
      outgoingLight=mix(day,night,cityNight);
      #include <opaque_fragment>`);
  };
  return m;
}

export function star(radius: number, rotation = 0) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = rotation + Math.PI * (i / 5 + .5);
    const r = radius * (i % 2 ? .381966 : 1);
    if (i === 0) shape.moveTo(r * Math.cos(angle), r * Math.sin(angle));
    else shape.lineTo(r * Math.cos(angle), r * Math.sin(angle));
  }
  shape.closePath();
  return shape;
}

// The glass opens above the circular concourse at 17.13 m. A common lattice
// of thirds keeps a single edge along every land/sea transition, even where
// one pane contains several colours. Rows are south to north, starting at
// bearing 13 degrees. Tile runs store [material, length] in Natural Earth data.
export function glassEarth({g,finish}: ReturnType<typeof block>, wing: Wing) {
  const [x,z]=wing.center;
  const {r,y,lat,main,cap,bearing,tiles,landmarks}=wing.sphere;
  const name=r===25?'East ':'West ';
  const axis=(az:number,la:number):Vec3=>{
    const h=Math.cos(la*rad);
    return [h*Math.cos(az*rad),Math.sin(la*rad),h*Math.sin(az*rad)];
  };
  const point=(az:number,la:number,out=0):Vec3=>{
    const [a,b,c]=axis(az,la);
    return [x+(r+out)*a,y+(r+out)*b,z+(r+out)*c];
  };
  const span=(i:number)=>lat[Math.floor(i/3)]+(i%3 ?
    (lat[Math.floor(i/3)+1]-lat[Math.floor(i/3)])*(i%3)/3 : 0);
  const glass=[0x91b6c6,0x47a481,0xe25123];
  const tag=['ocean','land','red enamel'];
  const grids=glass.map(()=>({pos:[] as number[],norm:[] as number[],uv:[] as number[]}));
  for(let i=0;i<tiles.length;i++) {
    const runs=tiles[i];
    let j=0;
    for(let k=0;k<runs.length;k+=2) {
      const batch=grids[runs[k]],end=j+runs[k+1];
      const vertex=(column:number,row:number)=>{
        const az=bearing+column*1.5,la=span(row);
        batch.pos.push(...point(az,la));
        batch.norm.push(...axis(az,la));
        batch.uv.push(column/3,row/3);
      };
      for(;j<end;j++) {
        vertex(j,i); vertex(j,i+1); vertex(j+1,i);
        vertex(j+1,i); vertex(j,i+1); vertex(j+1,i+1);
      }
    }
  }
  grids.forEach(({pos,norm,uv},i)=>{
    if(!pos.length)return;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.add(geo,atlasGlass(finish(name+tag[i],glass[i],.343,.202,.001)));
  });

  const rib=finish(name+'primary glazing bars',0xe0ded4,.449,.256,.061);
  const bead=finish(name+'glazing beads',0xbfccc5,.479,.259,.021);
  const pin=finish(name+'rib lights',0xe1f5ff,.27,.146,3.89);
  const vent=finish(name+'crown vent',0x495858,.428,.387,.075);
  for(const la of lat) {
    const heavy=main.includes(la)||la===lat[0];
    const half=(heavy?.081:.025)/(rad*r);
    const line=(t:number)=>Array.from({length:81},(_,j)=>point(bearing+j*4.5,la+t,heavy?.074:.047));
    ribbon(g,line(-half),line(half),heavy?rib:bead);
  }
  for(let j=0;j<80;j++) {
    const heavy=j%4===0,az=bearing+j*4.5;
    const line=(sign:number)=>lat.map(la=>{
      const width=Math.min(1.7,(heavy?.084:.026)/(r*rad*Math.cos(la*rad)));
      return point(az+width*sign,la,heavy?.095:.052);
    });
    ribbon(g,line(1),line(-1),heavy?rib:bead);
    if(heavy)for(const la of main) {
      g.add(new THREE.IcosahedronGeometry(.153),pin,point(az,la,.117));
    }
  }
  const rimY=point(0,lat[lat.length-1])[1];
  g.add(new THREE.CylinderGeometry(cap,cap*1.156,.37,40),vent,[x,rimY-.055,z]);
  g.add(new THREE.CylinderGeometry(cap*1.062,cap*1.072,.099,40),rib,[x,rimY+.149,z]);
  for(let i=-4;i<=4;i++){
    const w=cap*2*Math.sqrt(1-(.2*i)**2);
    g.box([w,.033,.044],[x,rimY+.211,z+i*cap*.2],vent);
  }
  for(const [az,la,radius] of landmarks) {
    const outline=new THREE.Shape();
    outline.absarc(0,0,radius,0,2*Math.PI,false);
    const isStar=radius>.5;
    const mark=new THREE.ExtrudeGeometry(isStar?star(radius):outline,{depth:.061,bevelEnabled:false,curveSegments:12});
    mark.rotateX(-la*rad).rotateY((90-az)*rad);
    g.add(mark,finish(isStar?'Beijing':'Shanghai',isStar?0xffcf4e:0xff2617,.29,.167,.41),point(az,la,.121));
  }
}
