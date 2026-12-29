import { gridFilter } from './space-shanghai-grid-filter';
import type * as THREE from 'three';
import { DoubleSide } from 'three';
import { cityReflectionUniforms, skylineShader } from './space-shanghai-reflections';

export const TOWER_SKIN = 'pudong-glass-tower-skin-v1';
export const TOWER_INNER = 'pudong-glass-tower-inner-v1';

// U is a continuous count of glazing units. V contains the actual floor
// number plus a fractional local ordinate. This keeps the frit and gasket
// registered to each pane even at lobby floors and on the clipped crown.
export function towerGlass(m: THREE.Material, skin: boolean) {
  const compile = m.onBeforeCompile, key = skin ? TOWER_SKIN : TOWER_INNER;
  m.userData.spaceShaderKey = key;
  if (skin) {
    m.side = DoubleSide;
    m.transparent = true;
    m.opacity = .46;
    m.depthWrite = false;
  }
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m,shader,renderer);
    Object.assign(shader.uniforms,cityReflectionUniforms(m));
    const varying = 'varying vec3 pdPoint, pdNormal; varying vec2 stBay;\n';
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      pdPoint = (modelMatrix * vec4(position,1.)).xyz;
      pdNormal = normalize(mat3(modelMatrix)*normal);
      stBay = uv;
    `);
    shader.fragmentShader = varying + `
      float pdNoise(vec2 xy) {
        vec3 a=fract(xy.yxx*vec3(.0973,.1731,.1153));
        a+=dot(a,a.zyx+23.71);
        return fract(a.z*(a.x+a.y));
      }
      ${skylineShader}
      ${gridFilter}
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 stView=normalize(cameraPosition-pdPoint);
      vec3 stN=normalize(pdNormal);
      float stCos=abs(dot(stN,stView));
      float stRaking=pow(1.-clamp(stCos,.0,1.),3.);
      vec3 stRay=reflect(-stView,stN);
      vec3 stCity=pdBuildings(stRay);
      float stSky=smoothstep(-.12,.42,stRay.y);
      float stShade=mix(.89+stSky*.32,stCity.x,stCity.z);
      float stLevel=floor(stBay.y+.00001);
      float stV=fract(stBay.y);
      vec2 stPixel=fwidth(stBay);
      float stNear=1.-smoothstep(.24,.84,max(stPixel.x*.5,stPixel.y));
      float stNoise=mix(.5,pdNoise(floor(stBay)),stNear);
      float stOccupancy=pdNoise(floor(stBay*vec2(.25,1.)));
      vec3 stDaylight=mix(vec3(.472,.548,.605),vec3(.183,.331,.504),stSky);
      vec3 stReflection=mix(stDaylight*stShade,vec3(.012,.021,.032)+vec3(.89,.69,.48)*stCity.y*stCity.z,cityNight);
      ${skin ? `
        float stHigh=step(117.5,stLevel);
        float stClear=max(1.-step(1.5,stLevel),step(117.5,stLevel)*(1.-step(560.6,pdPoint.y)));
        float stTop=smoothstep(565.,581.,pdPoint.y);
        // A dot screen fades in at the head of each low-iron sheet.
        float stDots=gridLine(stBay.x*76.,.56)*gridLine(stBay.y*180.,.63);
        float stBand=smoothstep(.754,.97,stV)*(1.-stClear);
        float stFrit=mix(.062,stBand,1.-smoothstep(.12,.5,stPixel.y))*(.15+stDots);
        float stGasket=gridLine(stBay.x,.031)*.54;
        float stFacing=gl_FrontFacing ? 1. : .081;
        float stOpacity=(.416-.227*stClear+.108*stCity.z+.048*stSky+.203*stTop)*(1.-.42*cityNight);
        diffuseColor.a=clamp((stOpacity+.507*stRaking+stFrit*.59+stGasket)*stFacing,.024,.951);
        diffuseColor.rgb*=mix(.53,.74,stShade)*(1.-stGasket);
      ` : `
        float stHotel=step(83.5,stLevel);
        float stU=fract(stBay.x);
        float stGroup=pdNoise(floor(stBay*vec2(.125,1.)));
        float stFrame=max(gridLine(stBay.x,.055),gridLine(stBay.y,.041));
        float stCurtain=stHotel*(1.-smoothstep(.22,.32,stNoise))*smoothstep(.21,.29,abs(stU-.5));
        float stBlinds=step(.74,stOccupancy)*step(.83-.61*stNoise,stV);
        float stRoom=mix(.47,.76,stNoise)*(.775+.37*stGroup)+stBlinds*.28+stCurtain*.33;
        diffuseColor.rgb*=mix(mix(.625+.037*stHotel,stRoom,stNear),1.37,stFrame);
        float stCeiling=smoothstep(.918,.986,stV);
        float stOn=smoothstep(.331+.225*stHotel,.49+.225*stHotel,stOccupancy);
        float stLight=(.052+.681*stOn)*(.728+.353*stNoise+stCeiling*.84)*(1.-.81*stFrame)*(1.-stBlinds*.71);
        vec3 stTint=mix(vec3(.848,.571,.291),vec3(.828,.954,.994),(.37+.61*stGroup)*(1.-.65*stHotel));
      `}
    `).replace('#include <opaque_fragment>',`
      ${skin ? `
        outgoingLight=outgoingLight*(.312+.15*stRaking)+stReflection*(.523+.197*stRaking)
          +vec3(.331,.366,.365)*stFrit*(1.-.79*cityNight);
        outgoingLight*=1.-stGasket*.71;
        // The illuminated reveal follows the recessed spiral. A finer
        // array of lights picks out the sloping screen above the rotors.
        float stReturn=smoothstep(135.91,136.09,stBay.x);
        float stJoint=max(gridLine(stBay.x,.054),gridLine(stBay.y,.032));
        float stStep=mix(.467,1.31,stNoise);
        vec3 stLED=mix(vec3(.473,.658,.945),vec3(1.,.874,.65),.5+.49*sin(pdPoint.y*.091+stBay.x*.15));
        vec3 stSeam=stReturn*stLED*stStep*(.452+2.18*stJoint);
        float stRim=smoothstep(575.,596.,pdPoint.y);
        float stWaves=cos(stBay.x*.122-pdPoint.y*.137+1.68*sin(stBay.x*.074));
        float stLights=stRim*(.081+pow(max(0.,stWaves),4.)*.891)*(.632+stJoint*1.138);
        vec3 stCrown=mix(vec3(.241,.529,.783),vec3(1.172,.901,.543),smoothstep(.36,.89,stWaves))*stLights;
        outgoingLight+=cityNight*(stSeam+stCrown)*stFacing;
        diffuseColor.a=clamp(diffuseColor.a+cityNight*stFacing*(.383*stRim+.421*stReturn),0.,.99);
      ` : `
        // Average unresolved office and hotel illumination independently.
        vec3 stMean=mix(vec3(.308,.302,.236),vec3(.247,.197,.119),stHotel);
        outgoingLight+=.146*stReflection+cityNight*mix(stMean,stTint*stLight,stNear);
      `}
      #include <opaque_fragment>
    `);
  };
  m.customProgramCacheKey=()=>key;
  return m;
}
