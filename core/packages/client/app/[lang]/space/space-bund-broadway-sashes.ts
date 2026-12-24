import type * as THREE from 'three';
import { cityReflectionUniforms, skylineShader } from './space-shanghai-reflections';

// One UV square per actual opening. The two narrow windows either side of
// a mullion share the integer address and therefore a single light switch.
// The walkable lobby and pavement-level dining windows use real clear glass.
export function broadwaySashes(m: THREE.Material, key: string, hall: boolean) {
  const compile=m.onBeforeCompile;
  m.userData.spaceShaderKey=key;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    Object.assign(shader.uniforms,cityReflectionUniforms(m),{bmHall:{value:hall?1:0}});
    const varying='varying vec2 bmWindow; varying vec3 pdPoint, pdNormal;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      bmWindow=uv;
      pdPoint=(modelMatrix*vec4(position,1.)).xyz;
      pdNormal=normalize(mat3(modelMatrix)*normal);
    `);
    shader.fragmentShader=varying+`
      uniform float bmHall;
      float pdNoise(vec2 p){
        vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      ${skylineShader}
      // Signed distances in metres, filtered at street and aerial scales.
      float bmEdge(float d,float px) {
        return clamp(.5-d/max(.001,px),0.,1.);
      }
      float bmLength(float x) {
        return length(vec2(dFdx(x),dFdy(x)));
      }
    `+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      {
      vec2 room=floor(bmWindow);
      vec2 st=(fract(bmWindow)-vec2(.012,.01))/vec2(.976,.98);
      vec3 n=normalize(pdNormal), eye=normalize(cameraPosition-pdPoint);
      vec3 axis=vec3(n.z,0.,-n.x);
      float facing=clamp(dot(n,eye),0.,1.);
      vec2 ray=-vec2(dot(axis,eye),eye.y)/max(.14,facing);
      vec2 pixel=fwidth(st);
      float footprint=max(pixel.x,pixel.y);
      float nearDetail=1.-smoothstep(.036,.188,footprint);
      float resolved=1.-smoothstep(.32,1.33,footprint);
      // Use the actual coordinate gradients to recover the width and height
      // of each aperture, including diagonal bays and wide dining windows.
      vec2 uvSlope=vec2(bmLength(st.x),bmLength(st.y));
      vec2 size=vec2(bmLength(dot(pdPoint,axis)),bmLength(pdPoint.y))/max(uvSlope,vec2(.00001));
      size=clamp(size,vec2(.88,1.5),vec2(8.,3.5));
      vec2 p=vec2(st.x-.5,st.y)*size;
      float px=max(.002,max(pixel.x*size.x,pixel.y*size.y));
      float seed=pdNoise(room);
      float warm=pdNoise(room+vec2(4.7,2.1));
      float sheet=pdNoise(room+vec2(1.7,9.6));
      float dining=bmHall*step(2.5,room.y)*step(room.y,3.5);
      float occupied=step(mix(.796,.34,bmHall),pdNoise(room+16.8));
      // The third-floor strip catches the ceiling lights above the darker
      // second storey. Other windows share one occupancy decision at night.
      float light=mix(.185+.29*bmHall,occupied,resolved);
      light=mix(light,.655+.162*occupied,dining);
      light*=1.-.81*bmHall*step(1.5,room.y)*step(room.y,2.5);
      vec3 gold=mix(vec3(1.,.49,.186),vec3(1.,.8,.539),warm);
      gold=mix(gold,vec3(.996,.814,.517),dining);

      // Ray intersected with floor, ceiling, side walls and the back wall.
      // Drapes and blind sit much closer to the window than the far wall.
      float halfRoom=max(size.x*.5+.42,mix(1.81,3.29,bmHall));
      float low=mix(-.816,-.477,bmHall);
      float high=max(size.y+.263,3.18+low);
      vec2 dist=vec2(halfRoom-sign(ray.x)*p.x,ray.y>0.?high-p.y:p.y-low);
      vec2 hit=dist/max(abs(ray),vec2(.00001));
      float back=mix(3.66,5.31,bmHall);
      float depth=min(back,min(hit.x,hit.y));
      vec2 wall=p+depth*ray;
      float side=step(hit.x,min(back,hit.y));
      float ceiling=step(hit.y,min(back,hit.x))*step(0.,ray.y);
      float trim=1.-smoothstep(.094,.32,high-wall.y);
      float darkWood=1.-smoothstep(low+.721,low+.81,wall.y);
      float corner=exp(-4.*mix(halfRoom-abs(wall.x),back-depth,side));
      float surface=(.36+.54*trim-.17*darkWood-.16*side-.116*corner)*(.34+.58*seed);
      float beam=mix(2.21,1.62,bmHall);
      vec2 grid=abs(fract(vec2(wall.x,depth)/beam+.5)-.5)*beam;
      float spots=bmEdge(length(grid)-.12,px)*ceiling;
      surface+=ceiling*(.08+.43*exp(-2.2*length(grid)))+spots*1.37;
      float lampDepth=mix(1.19,1.74,bmHall);
      float inRoom=smoothstep(lampDepth-.17,lampDepth+.16,depth);
      vec2 lamp=p+ray*lampDepth;
      lamp.x=mix(lamp.x-(warm>.52?.491:-.491),(fract(lamp.x/1.86)-.5)*1.86,bmHall);
      lamp.y-=mix(.627,.912,bmHall);
      float shade=bmEdge(max(abs(lamp.y)-.143,abs(lamp.x)-.197+.232*lamp.y),px);
      float stem=bmEdge(max(abs(lamp.y+.349)-.21,abs(lamp.x)-.017),px);
      float glow=exp(-3.1*length(lamp*vec2(1.,.68)));
      surface+=inRoom*(.64*glow+shade*1.34-.96*stem*surface);
      float chair=bmEdge(max(abs(lamp.x+.37)-.269,lamp.y+.39),px);
      surface*=1.-.78*chair*inRoom;

      float track=p.x+.119*ray.x;
      float gap=size.x*mix(.007,.438,smoothstep(.15,.773,sheet));
      gap=mix(gap,size.x*.448,bmHall);
      float net=bmEdge(gap+.025*sin(p.y*2.89+3.12*seed)-abs(track),px);
      float fold=.72+nearDetail*(.202*cos(37.28*track+seed*3.)+.077*cos(68.6*track));
      float blindY=size.y*(.54+.431*warm);
      float blind=bmEdge(blindY-(p.y+.06*ray.y),px)*max(step(.814,seed),bmHall*(1.-dining));
      float slat=.81+.16*cos(p.y*126.)*(1.-smoothstep(.006,.03,px));
      float screen=max(net,blind);
      float fabric=mix(fold,slat,blind);
      float edge=min(size.x*.5-abs(p.x),min(p.y,size.y-p.y));
      float ao=mix(.35,1.,smoothstep(.037,.236,edge));
      float transom=exp(-23.*abs(p.y-size.y+.405));
      ao=mix(.852,ao*(1.-.19*transom),resolved);
      float roomLight=mix(surface,(.3+.506*seed)*fabric,screen);
      roomLight=mix(.45,roomLight,resolved);

      vec3 reflected=reflect(-eye,n);
      vec3 city=pdBuildings(reflected);
      float sky=smoothstep(-.19,.32,reflected.y);
      float fresnel=pow(1.-facing,3.);
      vec3 tint=mix(vec3(.779,.897,1.),vec3(.968,.791,.585),warm);
      vec3 mirror=mix(vec3(.257,.296,.301),vec3(.311,.461,.642),sky);
      mirror*=mix(.95,city.x,city.z)*(.064+.256*fresnel);
      vec3 veil=mix(vec3(.023,.029,.036),tint*fabric*(.144+.185*sheet),screen);
      vec3 day=outgoingLight*(.382+.226*fresnel)+mirror+veil*(.528-.32*fresnel);
      day+=gold*light*roomLight*.052;
      vec3 night=outgoingLight*.283+vec3(.005,.009,.019)*(.512+sheet);
      night+=vec3(1.,.766,.472)*city.y*city.z*(.19+.53*fresnel);
      night+=gold*(.013*screen*fabric+.92*light*roomLight)*(.97-.5*fresnel);
      outgoingLight=mix(day,night,cityNight)*ao;
      }
      #include <opaque_fragment>
    `);
  };
  m.customProgramCacheKey=()=> 'pudong-glass-broadway-interiors-v2';
  return m;
}
