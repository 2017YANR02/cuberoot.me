import { gridFilter } from './space-shanghai-grid-filter';
import * as THREE from 'three';
import { guestroomShader } from './space-shanghai-hotel-materials';
import { cityReflectionUniforms, skylineShader } from './space-shanghai-reflections';

// Metres per pane, floor pitch, first occupied floor and spandrel fraction.
// The projection of the night art uses metres on the actual river-facing
// glass. No second, opaque plane over the daylight windows.
const systems = {
  aurora: [1.45, 4.1, 11.6, .17],
  fascia: [1.45, 2.14, 156, .032],
  bronze: [1.46, 3.75, 13.55, .21],
  citi: [1.51, 139.6 / 34, 18.4, .31],
  blue: [1.51, 139.6 / 34, 18.4, .31],
  mirae: [1.541, 4.1, 26.7, .33],
  miraetop: [1.541, 5.1, 143.3, .073],
  wave: [1.28, 7.48, .23, .085],
  screen: [1.85, 4.06, 158, .12],
  foyer: [2.4, 5.8, 0, .06],
  grand: [1.5, 3.62, 27.24, .283],
  riverclub: [4.36, 3.56, 88.38, .37],
  room: [1, 1, 0, .02],
  lantern: [1.5, 3.23, 153.94, .08],
  atrium: [2.911, 5.6, 23.1, .024],
  // Facets have an integer number of bays. Vertical coordinates are
  // normalised per zone so hotel and office floors each meet their slabs.
  ifc: [1, 4.32, 0, .266],
  ritz: [1, 4.32, 0, .33],
  boutique: [1.512, 5.285, 1.4, .07],
  shop: [1.644, 5.285, 1.4, .156],
  residence: [1, 1, 0, .19],
  gallery: [1.49, 5.136, 10.299, .087],
  fucheng: [1.624, 5.203, 2.398, .11],
  wanxiang: [1.859, 3.613, 14.37, .242],
  customs: [2.093, 3.813, 15.83, .067],
  salon: [1.2, 3.55, 6.56, .042],
  home: [1.42, 3.3, 4.8, .088],
  dining: [1.413, 4.4, 0, .036],
  // Normalised panes on apartment slabs, including duplex levels.
  apartment: [1, 1, 0, .058],
  bluecap: [1, 1, 0, .217],
  // Stacks of surveyed edges already encode one UV unit per pane.
  laminate: [1, 1, 0, .126],
  entrance: [1, 1, 0, .041],
  guestbay: [1, 1, 0, .157],
  crease: [1, 1, 0, .04],
  pleat: [1, 1, 0, .012],
  swfc: [1.2, 4.2, 31.8, .18],
} as const;
type System = keyof typeof systems;

export function curtainSystem(key: string) {
  const id = /^pudong-glass-([a-z]+)-v1$/.exec(key)?.[1];
  if (id && Object.hasOwn(systems, id)) return id as System;
}

// In the distant pass several buildings share one draw. Keep the exact
// window layout and the same skyline textures, supplying the individual
// probe coordinates with each face instead of one uniform per draw.
export function curtain(m: THREE.Material, id: System, batch?: THREE.Material) {
  const compile = m.onBeforeCompile;
  const system = new THREE.Vector4(...systems[id]);
  const screen = id === 'aurora' ? 1 : id === 'citi' ? 2 : 0;
  const sign = id === 'fascia' || id === 'miraetop';
  const lobby = id === 'foyer' || id === 'boutique' || id === 'entrance';
  if (id === 'pleat') {
    m.transparent=true; m.depthWrite=false;
  }
  if (id === 'lantern' || id === 'atrium') {
    m.side = THREE.DoubleSide;
    m.transparent = true;
    m.opacity = id === 'atrium' ? .41 : .56;
    m.depthWrite = false;
  }
  const seed = Object.keys(systems).indexOf(id) * 137 + 1;
  // The GLB stores the profile name. WebGL shares the ordinary glass program.
  // Guest rooms and the two media facades need separate lighting models.
  m.userData.spaceShaderKey = 'pudong-glass-' + id + '-v1';
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    Object.assign(shader.uniforms, cityReflectionUniforms(batch ?? m));
    shader.uniforms.pdGrid = { value: system };
    shader.uniforms.pdSeed = { value: seed };
    shader.uniforms.pdFascia = { value: sign ? 1 : 0 };
    shader.uniforms.pdLantern = { value: id === 'lantern' ? 1 : 0 };
    shader.uniforms.pdHotel = { value: id === 'grand' || id === 'ritz' || id === 'guestbay' ? 1 : 0 };
    shader.uniforms.pdCafe = { value: id === 'dining' ? 2 : id === 'gallery' || id === 'fucheng' ? 1 : 0 };
    shader.uniforms.pdPier = { value: id === 'fucheng' ? 1 : 0 };
    shader.uniforms.pdHome = { value: id === 'home' || id === 'apartment' ? 1 : 0 };
    shader.uniforms.pdLobby = { value: lobby ? 1 : 0 };
    if (screen) shader.uniforms.pdArt = { value: screen };
    const varyings = 'varying vec2 pdST; varying vec3 pdPoint, pdNormal;\n';
    const anchors = batch ? 'attribute vec4 facadeAnchor; flat varying vec4 pdAnchor;\n' : '';
    shader.vertexShader = anchors + varyings + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      ${batch ? 'pdAnchor=facadeAnchor;' : ''}
      pdST=uv;
      pdPoint=(modelMatrix*vec4(position,1.)).xyz;
      pdNormal=normalize(mat3(modelMatrix)*normal);
    `);
    shader.fragmentShader = varyings + `
      uniform vec4 pdGrid;
      uniform float pdSeed, pdLobby, pdFascia, pdLantern, pdHotel, pdCafe, pdPier, pdHome;
      ${screen ? 'uniform float pdArt;' : ''}
      float pdNoise(vec2 v) {
        vec3 p=fract(v.xyx*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      ${batch ? '#define PD_VERTEX_ANCHOR' : ''}
      ${skylineShader}
      ${gridFilter}
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 pdCell=(pdST-vec2(0.,pdGrid.z))/pdGrid.xy;
      vec2 pdPixel=fwidth(pdCell);
      float pdSharp=1.-smoothstep(.16,.54,max(pdPixel.x,pdPixel.y));
      vec2 pdRoom=floor(pdCell)+pdSeed;
      float pdSheet=pdNoise(pdRoom);
      float pdSuite=pdNoise(vec2(floor(pdRoom.x/4.),pdRoom.y));
      float pdFloor=pdNoise(vec2(pdSeed,pdRoom.y));
      float pdCover=gridLine(pdCell.y,pdGrid.w);
      float pdPost=gridLine(pdCell.x,.041);
      float pdJoint=gridLine(pdCell.y,.027);
      float pdSill=gridLine(pdCell.y-.5*pdGrid.w,.021);
      float pdRim=max(pdPost*.67,max(pdJoint,pdSill*.76));
      vec3 pdEye=normalize(cameraPosition-pdPoint);
      vec3 pdReflect=reflect(-pdEye,normalize(pdNormal));
      float pdWarp=(pdSheet-.5)*.0047*pdSharp;
      vec3 pdCityHit=pdBuildings(normalize(pdReflect+vec3(pdWarp,-pdWarp,.55*pdWarp)));
      float pdSky=smoothstep(-.26,.07,pdReflect.y+.12*clamp(pdST.y/180.,0.,1.));
      float pdFresnel=pow(1.-clamp(dot(pdEye,normalize(pdNormal)),0.,1.),3.);
      float pdBlinds=smoothstep(.65,.85,pdSuite)*(1.-smoothstep(.1,.87,fract(pdCell.y)));
      float pdVariation=((pdSheet-.5)*.18+(pdSuite-.5)*.26+pdBlinds*.34)*pdSharp*(1.-.69*pdHotel);
      float pdDepth=mix(.69,1.08,pdSky)*(.8+.2*smoothstep(4.,96.,pdST.y));
      vec3 pdTint=diffuseColor.rgb;
      diffuseColor.rgb*=pdDepth*(1.+pdVariation+.45*pdFresnel);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(pdTint,vec3(.53,.54,.51),.2),pdCover*.86);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.59,.59,.56),pdRim);
      diffuseColor.rgb*=1.-.36*gridLine(pdCell.y+.5*pdGrid.w,.037);
      float pdMirrorArea=(1.-pdCover*.63)*(1.-pdRim*.83)*(1.-pdFascia*.68);
      float pdSilhouette=pdCityHit.z*pdMirrorArea*(.86-.16*mix(.14,pdBlinds,pdSharp));
      diffuseColor.rgb*=mix(1.,pdCityHit.x,pdSilhouette);
      float pdRoomOn=smoothstep(.59,.72,.35*pdFloor+.5*pdSuite+.15*pdSheet);
      float pdResolution=1.-smoothstep(.23,.85,max(pdPixel.x*.42,pdPixel.y));
      pdRoomOn=mix(.23,pdRoomOn,pdResolution);
      float pdCurtain=mix(.86,.2,pdCover)*(1.-.85*pdRim);
      float pdGlow=1.-pdSharp*.42*(1.-smoothstep(.22,.8,fract(pdCell.y)));
      float pdWarm=pdNoise(vec2(floor(pdRoom.x/5.)+9.,pdRoom.y-3.));
      vec3 pdLamp=mix(vec3(.57,.78,1.),vec3(1.,.65,.33),mix(mix(.6,pdWarm,pdResolution),1.,pdLobby));
      vec3 pdLight=pdLamp*pdCurtain*pdGlow*(mix(.013+.21*pdRoomOn*(.73+mix(.5,pdSheet,pdSharp)*.68),.18+.19*pdRoomOn,pdLobby));
      if(pdCafe>.5){
        // Restaurant glazing has lights at ceiling height and darker
        // furniture near the sill. Filter the fine points as they recede.
        float pdCafeLight=pdNoise(vec2(floor(pdRoom.x/2.61),pdRoom.y-.15));
        float pdWindow=smoothstep(.04,.157,fract(pdCell.y))*smoothstep(.015,.241,1.-fract(pdCell.y));
        float pdFittings=gridLine(pdST.x*.866+.412*pdSuite,.129)*gridLine(pdCell.y-.615,.047);
        float pdLampShine=exp(-9.*abs(fract(pdCell.y)-.51));
        float pdTable=step(.36,pdNoise(floor(pdST*vec2(2.32,.783))))*pdWindow;
        float pdSeat=1.-.636*pdTable*(1.-smoothstep(.231,.461,fract(pdCell.y)));
        float pdWarmth=.32+.67*pdCafeLight;
        vec3 pdCounter=mix(vec3(.584,.715,.998),vec3(1.,.599,.251),step(.131,pdCafeLight));
        float pdShopLamp=pdSeat*(.021+.423*pdWarmth*pdWarmth*pdWindow*pdLampShine)+1.135*pdFittings;
        pdLight=pdCounter*pdCurtain*(.024+pdShopLamp*1.713);
        float pdWavelet=.5+.5*cos(.213*pdST.x+1.783*sin(.182*pdST.y));
        float pdStrips=gridLine((pdST.y-15.379)/1.275,.101)*smoothstep(15.84,18.33,pdST.y);
        pdLight+=pdPier*pdStrips*vec3(1.,.693,.271)*(.149+1.323*pdWavelet);
      }
      if(pdCafe>1.5){
        // The four decks of the dining pontoon have very different widths.
        // Each room has a common curtain, a table and one or two pendants.
        float suite=pdNoise(vec2(floor(pdRoom.x*.25),pdRoom.y));
        float u=fract(.25*pdCell.x),v=fract(pdCell.y);
        float fold=.66+.34*cos(pdST.x*28.47);
        float drape=smoothstep(.19+.26*suite,.33+.23*suite,abs(u-.5));
        float fabric=.69+.31*mix(1.,fold,1.-smoothstep(.05,.3,pdPixel.x));
        float lens=exp(-24.*abs(v-.656)-36.*abs(fract(u*2.)-.52));
        float table=exp(-10.*abs(v-.249)-5.*abs(u-.51));
        float canopy=smoothstep(.182,.852,v);
        float warm=.106+.794*smoothstep(.174,.833,suite);
        vec3 ambient=mix(vec3(.68,.83,1.),vec3(1.,.511,.229),smoothstep(.01,.185,suite));
        vec3 indoor=ambient*(.057+canopy*.55+table*.516)+vec3(3.6,2.8,1.117)*lens;
        pdLight=mix(indoor,vec3(.636,.382,.275)*fabric,drape)*warm*pdCurtain;
        diffuseColor.rgb+=pdSharp*drape*fabric*vec3(.199,.156,.125);
      }
      if(pdHome>.5){
        // Living rooms span several panes. Curtains share a track, with
        // individual folds and an occasional warm pool of reading light.
        float suite=pdNoise(vec2(floor(pdRoom.x*.2),pdRoom.y));
        float homeOn=mix(.17,smoothstep(.794,.887,suite),pdResolution);
        float lamp=exp(-7.*abs(fract(.2*pdCell.x)-.32)-5.*abs(fract(pdCell.y)-.48));
        float drape=smoothstep(.41,.49,abs(fract(.2*pdCell.x)-.5));
        float fold=.71+.23*cos(pdST.x*25.63);
        float net=mix(1.,fold,1.-smoothstep(.074,.32,pdPixel.x));
        diffuseColor.rgb+=pdMirrorArea*pdSharp*drape*net*vec3(.119,.088,.062);
        vec3 warmth=mix(vec3(1.,.68,.382),vec3(1.,.424,.173),pdWarm);
        pdLight=warmth*pdCurtain*(.004+homeOn*(.177*pdGlow+.52*lamp)*(.87+.18*pdSheet)*mix(1.,net,drape));
      }
      pdLight=mix(pdLight,pdTint*vec3(.14,.115,.085),pdFascia);
      float pdGrazing=.28+1.47*exp(-.309*max(0.,pdST.y-155.));
      pdLight=mix(pdLight,pdLight*vec3(1.19,.89,.58),pdHotel);
      pdLight=mix(pdLight,vec3(.56,1.,.81)*pdGrazing*(1.-.65*pdRim),pdLantern);
      ${id === 'room' ? guestroomShader : ''}
      ${id === 'salon' ? `
        float floorY=pdPoint.y+.65;
        float lateral=dot(pdPoint.xz,vec2(.56,-.83));
        float unit=pdNoise(floor(vec2(lateral*.553,floorY*.211)));
        float activeHall=smoothstep(24.24,24.69,floorY)*(1.-smoothstep(26.24,26.6,floorY));
        float upperHall=smoothstep(28.57,29.24,floorY)*(1.-smoothstep(30.78,31.12,floorY));
        float lamp=pow(.5+.5*cos(4.375*lateral),8.)*exp(-3.38*abs(floorY-26.022));
        float sitter=step(.74,pdNoise(floor(vec2(.874*lateral,0.))))*(1.-smoothstep(24.54,25.35,floorY));
        float ambient=(.63+unit*.41)*activeHall*(1.-sitter*.882);
        float salon=.477*ambient+1.42*lamp+upperHall*step(.663,unit)*.41;
        pdLight=vec3(.002,.006,.021)+vec3(1.,.457,.112)*(salon+pdRoomOn*.076);
      ` : ''}
      ${screen ? `
        vec2 pdUV=pdArt<1.5 ? vec2(.5-pdST.x/57.,(pdST.y-72.35)/63.)
                           : vec2(.5-pdST.x/43.2,pdCell.y/34.);
        vec2 pdMask=smoothstep(vec2(0.),vec2(.025),min(pdUV,1.-pdUV));
        float pdWave=pdUV.y+.12*sin(pdUV.x*4.25+pdArt)+.04*cos(pdUV.x*7.-pdUV.y*3.);
        float pdTrail=gridLine(16.*pdWave+pdUV.x*2.,.28);
        float pdMist=exp(-pow(abs(pdWave-.54)*3.8,2.));
        float pdVeil=pdMist*(.38+pdTrail*.85)+.24*exp(-abs(pdWave-.32)*24.);
        float pdPixelFill=(1.-gridLine(pdST.x*3.45,.2))*(1.-gridLine(pdST.y*3.45,.17));
        vec3 pdInk=pdArt<1.5 ? mix(vec3(.77,.027,.028),vec3(1.,.78,.26),pdMist)
                            : mix(vec3(.016,.065,.42),vec3(.16,.81,1.),pdMist);
        vec3 pdDisplay=pdInk*(.21+pdVeil)*pdPixelFill*(1.-.53*pdRim-.25*pdCover);
        pdLight=mix(pdLight,pdDisplay,pdMask.x*pdMask.y);
      ` : ''}
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      // The weather probe has sky radiance above the horizon. Broad
      // indirect bounce from the quay and bright opposite bank fills the
      // otherwise black ground half of highly reflective metallic panels.
      float pdReflectance=mix(.064,.16,pdSky)+.13*pdFresnel;
      ${id === 'pleat' ? `
      // Exterior diamond panes reflect the city at their own angle. The
      // rectangular office lights are emitted by the inner wall.
      diffuseColor.a=clamp(.542+.361*pdFresnel+.146*pdSilhouette-.351*cityNight,.15,.93);
      float pdSail=max(gridLine(pdCell.x,.069),gridLine(pdCell.y,.046)*.36);
      pdLight=vec3(.55,.799,1.)*(.013+.504*pdSail)*(.42+.58*pdSharp);
      ` : ''}
      float pdShimmer=.76+.24*pdSharp*pdSheet+.19*pdSuite*pdSharp;
      vec3 pdBounce=vec3(.84,.89,1.)*pdCityHit.y*pdSilhouette;
      pdLight+=pdBounce*vec3(.091,.099,.107)${screen ? '*(1.-.87*pdMask.x*pdMask.y)' : ''};
      float pdEclipse=mix(1.,pdCityHit.x*.51,pdSilhouette);
      totalEmissiveRadiance+=(1.-cityNight)*pdTint*pdReflectance*pdShimmer*pdEclipse+cityNight*pdLight;
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
// Attenuate the sky probe as well as the diffuse base where a real
// building interrupts the reflection.
      outgoingLight*=1.-(1.-cityNight)*pdSilhouette*(1.-pdCityHit.x)*.39;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => id === 'pleat' ? 'pudong-pleat-v1' : id === 'salon' ? 'pudong-hall-v1' : id === 'room' ? 'pudong-guest-v1' : screen ? 'pudong-media-v1' : 'pudong-glass-v1';
  return m;
}
