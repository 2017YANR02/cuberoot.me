import type * as THREE from 'three';
import { broadwaySashes } from './space-bund-broadway-sashes';
import { broadwayPrints } from './space-bund-broadway-prints';
import { polishedFinishes } from './space-bund-broadway-polish';

// The exported meshes have the heading baked in. Reconstruct metres on each
// wall before laying Taishan stretchers, including the four diagonal wings.
export const broadwayHeading = .181;
const roles = ['cladding','granite','stone','floor','ivory','wood','lacquer','lamp','rattan','linen','pavers','plant','metal','food','sash','print','hall'] as const;
type Role = typeof roles[number];
const key = (role: Role) => role==='sash' ? 'pudong-glass-broadway-v1'
  : role==='hall' ? 'pudong-glass-broadway-hall-v1' : 'bund-broadway-'+role+'-v1';
export function broadwayRole(shader: string) {
  return roles.find(role=>key(role)===shader);
}

export function broadwayCladding(m: THREE.Material, role: Role='cladding') {
  if (role==='sash' || role==='hall') return broadwaySashes(m,key(role),role==='hall');
  if (role==='print') return broadwayPrints(m,key(role));
  const shaderKey=key(role);
  const compile = m.onBeforeCompile;
  const c = Math.cos(broadwayHeading).toFixed(9), s = Math.sin(broadwayHeading).toFixed(9);
  m.userData.spaceShaderKey = shaderKey;
  m.onBeforeCompile = (shader,renderer) => {
    compile.call(m,shader,renderer);
    shader.uniforms.bmRole={value:roles.indexOf(role)};
    const varying = 'varying vec3 bmP,bmN,bmEye;\n';
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      mat2 bmAxes=mat2(${c},-${s},${s},${c});
      bmP=position;
      bmP.xz=bmAxes*position.xz;
      bmN=normal;
      bmN.xz=bmAxes*normal.xz;
      bmEye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
      bmEye.xz=bmAxes*bmEye.xz;
    `);
    shader.fragmentShader = varying + `
      uniform float bmRole;
      float bmHash(vec2 v) {
        vec3 p=fract(v.xyx*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float bmNoise(vec2 p) {
        vec2 i=floor(p), t=fract(p);
        t=t*t*(3.-2.*t);
        return mix(mix(bmHash(i),bmHash(i+vec2(1.,0.)),t.x),
                   mix(bmHash(i+vec2(0.,1.)),bmHash(i+vec2(1.,1.)),t.x),t.y);
      }
      float bmLine(float v,float w,float width) {
        float dx=max(.0001,width);
        float dist=abs(fract(v+.5)-.5);
        return mix(min(w/dx,clamp(.5+(.5*w-dist)/dx,0.,1.)),w,smoothstep(.32,.86,dx));
      }
      float bmPool(float d,float spread) {
        return exp(-d*d/(spread*spread));
      }
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 bmLocal=abs(bmP.xz);
      float bmY=bmP.y;
      vec2 bmUV=abs(bmN.y)>.6 ? bmP.xz : vec2(dot(vec2(bmN.z,-bmN.x),bmP.xz),bmY);
      vec2 bmPixel=fwidth(bmUV);
      float bmRes=1.-smoothstep(.018,.108,max(bmPixel.x,bmPixel.y));
      // The three mineral finishes share the same program and illumination.
      // Green marble in the dado, pale cut stone above and buff brickwork.
      bool bmGreen=bmRole>.5 && bmRole<1.5;
      bool bmBrick=bmRole<.5;
      float bmShade=1.;
      vec3 bmPolish=vec3(0.);
      if (bmRole>2.5) {
        ${polishedFinishes}
      } else if (bmBrick) {
        vec2 pitch=vec2(.237,.071);
        float level=mod(bmY-12.1,3.45);
        float tower=step(12.1,bmY)*step(bmY,67.3);
        // Header courses turn their narrow side out along the lintels.
        float header=step(2.54,level)*step(level,2.682)*tower;
        pitch.x=mix(pitch.x,.118,header);
        vec2 cell=bmUV/pitch;
        cell.x+=.5*mod(floor(cell.y),2.);
        float j=max(bmLine(cell.y,.103,bmPixel.y/pitch.y),bmLine(cell.x,.033,bmPixel.x/pitch.x));
        float fired=bmHash(floor(cell));
        float speckle=bmNoise(bmUV*46.);
        float brickPatina=bmNoise(bmUV*vec2(.623,.337));
        float stains=bmNoise(bmUV*vec2(3.17,.548));
        bmShade=.997+.182*(brickPatina-.5)+(.534*(fired-.5)+.203*(speckle-.5))*bmRes;
        float lee=.145*exp(-7.4*abs(level-2.592))+.193*exp(-4.4*abs(level-.683));
        float notch=bmPool(length(bmLocal-vec2(20.3,8.74)),2.17)+bmPool(length(bmLocal-vec2(28.65,0.)),2.06);
        float rib=min(abs(bmLocal.x-1.46),min(abs(bmLocal.x-4.039),abs(bmLocal.x-7.086)));
        float shaft=bmPool(bmLocal.y-8.74,.48)*step(bmLocal.x,8.11)*tower;
        float fluting=exp(-5.4*rib)*shaft;
        float returnWall=smoothstep(.19,.52,abs(bmN.x*bmN.z))*step(abs(bmLocal.x-bmLocal.y-19.91),6.2);
        float overhang=bmPool(bmY-74.13,.383)+bmPool(bmY-12.12,.262);
        bmShade*=1.-.45*notch-.37*fluting-.207*overhang-lee*(.36+stains)*tower;
        bmShade*=.913+.171*stains-.212*exp(-1.342*abs(bmY-12.12));
        bmShade*=.871+.148*returnWall+.112*shaft-.054*header;
        bmShade*=1.-.392*j;
        diffuseColor.rgb*=1.+(bmRes*(fired-.5)+.6*(brickPatina-.5))*vec3(.097,.012,-.157);
      } else {
        vec2 pitch=bmGreen ? vec2(.98,.966) : vec2(1.34,.74);
        vec2 cell=bmUV/pitch;
        float j=max(bmLine(cell.y,.009,bmPixel.y/pitch.y),bmLine(cell.x,.006,bmPixel.x/pitch.x));
        vec2 st=bmUV+bmHash(floor(cell))*5.;
        float vein=st.x+.56*st.y+1.1*bmNoise(2.1*st)+.28*bmNoise(st*8.3)+.089*bmNoise(st*33.);
        float fine=1.-smoothstep(.004,.041,abs(fract(vein)-.5));
        float grain=.68*bmNoise(st*3.33)+.32*bmNoise(st*37.);
        bmShade=1.+.153*(bmHash(floor(cell))-.5)-.38*j;
        bmShade+=bmGreen ? .97*(grain-.5)+1.18*bmRes*fine : .095*(grain-.5)-.087*bmRes*fine;
        if (bmGreen) {
          // Clouds of calcite and fine veins across the dark marble dado.
          float cloud=bmNoise(1.66*bmUV+2.838*grain);
          float fracture=1.-smoothstep(.012,.072,abs(cloud-.47));
          bmShade*=.88+.24*cloud;
          diffuseColor.rgb+=vec3(.097,.123,.114)*fracture*bmRes*(.21+grain);
        }
      }
      diffuseColor.rgb*=bmShade;
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      // Warm projectors are mounted on the podium and successive roofs.
      // Broader footprints on the upper brickwork, sharp near each lantern.
      if (bmRole>2.5) totalEmissiveRadiance+=bmPolish;
      else {
      float bmX=bmLocal.x, bmZ=bmLocal.y;
      float bmRise=max(0.,bmY-12.1);
      float bmSpread=1.06+.061*bmRise;
      float bmAxis=min(abs(bmX-2.74),abs(bmX-7.81));
      float bmMid=min(abs(bmX-12.85),abs(bmX-17.47));
      float bmD=bmX<20.5 ? min(bmAxis,bmMid) : min(abs(bmX-23.15),abs(bmX-26.78));
      float bmTip=abs(bmX-bmZ-19.91);
      float bmPiers=max(bmPool(bmD,bmSpread),bmPool(bmTip,1.79)*step(24.,bmX));
      float bmUplight=(.176+.89*bmPiers)*exp(-.047*bmRise)*smoothstep(11.71,14.45,bmY);
      float bmOuter=bmPool(bmX+bmZ-42.9,.84)*(.051+.436*bmPool(bmTip,3.213));
      bmUplight+=bmOuter*smoothstep(.37,9.7,bmY)*exp(-.046*bmRise);
      float bmTower=bmPool(length(bmLocal-vec2(20.3,0.))-2.92,.65)*smoothstep(56.8,57.5,bmY);
      float bmApron=0.;
      for (int i=0; i<3; i++) {
        float delta=bmY-36.25-6.9*float(i);
        float zone=bmPool(bmX+bmZ-39.34+3.56*float(i),.78);
        float beam=bmPool(bmTip-2.13,1.02+.33*max(0.,delta));
        bmApron+=zone*(.051+.931*beam)*smoothstep(.12,.68,delta)*exp(-.592*max(0.,delta));
      }
      float bmWash=.028+.37*bmPool(bmX,5.9)*bmPool(bmY-4.65,3.97)+.058*bmPool(bmY-3.69,.72);
      // The narrow lit side of the crown reads from the bridge. It has a
      // separate pair of projectors on each of the upper maintenance roofs.
      float bmRake=bmPool(bmX-8.1,.794)*smoothstep(64.,64.71,bmY)*exp(-.127*max(0.,bmY-64.21));
      float bmTop=.47*bmPool(bmY-74.617,.39)+.16*bmPool(bmY-71.26,.63)*bmPool(bmX,2.);
      bmTop+=bmRake*(.23+bmPool(bmZ-4.72,1.31+.23*max(0.,bmY-64.21)));
      float bmSpot=bmUplight+bmApron+.66*bmTower*exp(-.43*abs(bmY-57.2))+bmTop;
      float bmWall=abs(abs(bmZ-5.87)-1.539);
      bmSpot+=.392*bmPool(bmX-20.3,.571)*bmPool(bmWall,.52)*bmPool(bmY-58.895,.895);
      vec3 bmLamp=vec3(1.,.429,.147)*(.162+.838*bmShade);
      bmSpot*=1.-.31*bmPool(bmX-5.47,.86)*smoothstep(64.,69.,bmY);
      totalEmissiveRadiance+=cityNight*bmLamp*(bmSpot+bmWash)*(bmGreen ? .063 : 1.)*(1.-.58*abs(bmN.y));
      if (bmGreen && bmP.z>14.3) {
        float foot=bmPool(bmX,4.12)*bmPool(bmY-.42,.78);
        float strip=bmPool(bmX-4.428,.333)*bmPool(bmY-2.895,.785);
        float sky=pow(1.-clamp(abs(dot(normalize(bmEye),bmN)),0.,1.),2.8);
        totalEmissiveRadiance+=vec3(.051,.083,.091)*sky*(1.-cityNight);
        totalEmissiveRadiance+=vec3(1.,.779,.415)*cityNight*(.099*foot+.177*strip);
      }
      }
    `);
  };
  m.customProgramCacheKey = () => 'bund-broadway-minerals-v1';
  return m;
}
