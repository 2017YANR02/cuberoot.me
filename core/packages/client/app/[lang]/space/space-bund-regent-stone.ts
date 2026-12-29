import type * as THREE from 'three';

// Local metres, baked visibility and light spill survive the Blender
// round trip. Weather changes the ambient contribution. Dusk brings up
// the door lanterns, the stone wash and the translucent woven screen.
export function regentStone(m: THREE.Material) {
  const compile = m.onBeforeCompile;
  const key = 'bund-regent-stone-v1';
  m.userData.spaceShaderKey = key;
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    // The streamed GLB retains spaceMaterialId. The procedural district
    // uses the same last component as its material name. Keep one program
    // for the hotel and the other sites that reuse the baked finish.
    const name = m.userData.spaceMaterialId?.split('/').pop() ?? m.name;
    shader.uniforms.hgRiver = { value: name === 'Regent Shanghai suite rear walls'
      || name === 'Regent Shanghai stone soffits' || name === 'Regent Shanghai honed granite' };
    const varying = 'varying vec3 hgP,hgN; varying vec2 hgLight;\n';
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      hgP=position; hgN=normal; hgLight=uv;`);
    shader.fragmentShader = varying + `
      uniform bool hgRiver;
      float hgHash(vec2 uv) {
        vec3 a=fract(uv.xyx*vec3(.1031,.1030,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float hgNoise(vec2 uv) {
        vec2 k=floor(uv), t=fract(uv);
        t=t*t*(3.-2.*t);
        return mix(mix(hgHash(k),hgHash(k+vec2(1,0)),t.x),
          mix(hgHash(k+vec2(0,1)),hgHash(k+vec2(1)),t.x),t.y);
      }
      // Four offset shoots compete for each sample. An independent layer
      // farther into the shrub fills the gaps between overlapping leaves.
      vec3 hgFoliage(vec2 p,float up) {
        vec2 cell=floor(p);
        vec3 leaf=vec3(.26,.33,.24);
        for(int k=0;k<4;k++) {
          vec2 id=cell+vec2(float(k%2),float(k/2));
          float seed=hgHash(id),v=hgHash(id+6.34);
          float turn=(v-.5)*mix(2.538,6.28,up);
          float c=cos(turn),s=sin(turn);
          vec2 uv=mat2(c,s,-s,c)*(p-id-.593*(vec2(seed,v)-.5));
          uv*=vec2(1.11,.59)*(.91+.48*v);
          float edge=length(uv*vec2(1.+.67*abs(uv.y),1.));
          float blade=1.-smoothstep(.462,.52,edge);
          float midrib=.38*exp(-abs(uv.x)*56.);
          float diffuse=.756+.449*uv.x+.316*uv.y+.491*seed+midrib;
          vec3 tint=mix(vec3(.667,.741,.653),vec3(1.185,1.096,.937),v);
          leaf=mix(leaf,tint*diffuse,blade);
        }
        return leaf;
      }
      float hgJoint(float u,float w) {
        float dx=max(1.e-5,fwidth(u));
        return min(2.*w/dx,1.-smoothstep(w-.5*dx,w+.5*dx,abs(fract(u+.5)-.5)));
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float hgRole=floor(hgLight.x);
      float hgAO=clamp(fract(hgLight.x)*2.,.12,1.);
      float hgY=hgP.y, hgSide=1.-abs(hgN.y);
      vec2 hgPlane=mix(hgP.xz,vec2(dot(hgP.xz,vec2(hgN.z,-hgN.x)),hgY),hgSide);
      vec2 hgStreet=mat2(-.835,-.55,.55,-.835)*(hgP.xz-vec2(10.75,-18.6));
      float hgPixel=max(fwidth(hgPlane.x),fwidth(hgPlane.y));
      float hgFine=1.-smoothstep(.25,1.25,hgPixel*134.);
      float hgGrain=hgHash(floor(hgPlane*134.))-.5;
      // South guest balconies in design/space/references/bund-regent.md.
      // The 3.55 m storeys and 3.07 m returns are in the existing GLB.
      bool hgBalcony=hgRiver && hgP.z>7.35 && hgP.x<27. && hgY>=14.29 && hgY<42.7;
      float hgSeam=0.,hgGlow=0.,hgTilt=0.;
      float hgSpan=fwidth(hgY);
      if(hgRole==0.) {
        vec2 block=hgPlane/vec2(1.466,1.32);
        hgSeam=max(hgJoint(block.x,.004),hgJoint(block.y,.004));
        float fleck=hgHash(floor(hgPlane*53.))-.5;
        float cut=hgHash(floor(block))-.5;
        float storey=min(9.,floor(max(0.,hgY-10.75)/3.55));
        float lip=hgY-10.75-3.55*storey-3.103;
        if(hgBalcony && hgSide>.9 && lip>-.013) {
          // Three facing stones per central bay. Use one course per slab
          // and a common projection across the curved segments.
          float bow=smoothstep(7.35,7.89,hgP.z);
          float ashlar=(hgP.x-1.6)/1.6;
          hgSeam=mix(hgSeam,hgJoint(ashlar,.004),bow);
          cut=mix(cut,hgHash(vec2(floor(ashlar),storey))-.5,bow);
          float fade=1.-smoothstep(.023,.117,hgSpan);
          float reveal=1.-smoothstep(.016,.062,lip);
          float eased=smoothstep(.036,.058,lip)*(1.-smoothstep(.062,.094,lip));
          diffuseColor.rgb*=1.+bow*mix(-.042,-.53*reveal+.17*eased,fade);
          hgTilt=-.27*eased*bow*fade;
          hgGlow=.045*eased*bow*fade;
        }
        diffuseColor.rgb*=1.+.071*cut-.41*hgSeam+hgFine*hgGrain*.66
          +.31*fleck*(1.-smoothstep(.33,1.2,hgPixel*53.));
        float grade=exp(-.65*max(0.,hgY-.22));
        float deck=step(4.48,hgY)*exp(-.216*(hgY-4.48))*step(hgY,10.55);
        float sill=step(10.75,hgY)*exp(-1.72*(hgY-10.75-3.55*storey));
        float flute=.37+.72*pow(.5+.5*cos(8.55*hgStreet.x),2.);
        float access=1.-smoothstep(.28,1.7,abs(hgStreet.y));
        hgGlow+=hgSide*(.043+.79*grade*mix(1.,flute,access)+.65*deck+.89*sill);
        if(abs(hgStreet.y-6.79)<.08&&abs(hgStreet.x-7.568)<.42&&hgY<1.34) {
          diffuseColor.rgb=diffuse*vec3(1.08,1.15,1.33)*(1.+.185*hgFine*hgGrain);
          hgSeam=0.;
          hgGlow=.19+.57*smoothstep(.717,1.23,hgY);
        }
        if(abs(hgStreet.y-7.097)<.17&&abs(hgStreet.x)<4.86&&hgY<2.08) {
          float t=max(0.,hgY-.426);
          float lamp=(fract(hgStreet.x/.519+.5)-.5)*.519/(.106+.12*t);
          float centre=1.-smoothstep(1.05,1.58,abs(hgStreet.x));
          float english=5.1*(hgY-1.419),han=7.5*(hgY-.851);
          diffuseColor.rgb*=vec3(1.23,1.34,1.43)*(1.+.29*hgSeam);
          hgGlow=.204+.728*exp(-lamp*lamp-1.591*t)+centre*(.73*exp(-english*english)+.58*exp(-han*han));
        }
      } else if(hgRole==1.) {
        diffuseColor.rgb*=1.+.104*hgFine*hgGrain;
      } else if(hgRole==2. && hgBalcony && abs(hgN.x)>.8 && mod(hgY-10.75,3.55)<3.07) {
        // The screen pitch and folded edge are estimates. Fade to the
        // mean value of one profile without darkening the band on zoom.
        float level=mod(hgY-10.75,3.55);
        float t=fract((level-.107)/.119);
        float resolved=1.-smoothstep(.095,.47,hgSpan/.119);
        float fold=smoothstep(.06,.21,t)*(1.-smoothstep(.65,.91,t));
        float rim=smoothstep(.59,.8,t)*(1.-smoothstep(.8,.99,t));
        float trim=min(level,3.07-level);
        float slats=smoothstep(.083,.113,trim)*smoothstep(7.41,7.48,hgP.z);
        float face=mix(.923,.49+.51*fold+.52*rim,resolved);
        diffuseColor.rgb*=vec3(.83,.94,1.07)*mix(.55,face,slats);
        hgTilt=(.27*fold-.45*rim-.084)*resolved*slats;
        hgGlow=(.023+.04*exp(-1.45*level))*face*(.6+.4*slats);
      } else if(hgRole==2. && hgBalcony && hgN.y<-.96) {
        // Narrow recessed slider head beneath the cantilever. Keep the
        // reflected light inside the six straight openings.
        float centre=1.-smoothstep(13.5,14.,abs(hgP.x-1.6));
        float depth=hgP.z-7.35;
        float track=centre*(1.-smoothstep(.035,.115,abs(depth-.17)));
        float spill=centre*exp(-1.9*depth)*smoothstep(0.,.043,depth);
        diffuseColor.rgb*=1.-.45*track;
        hgGlow=.044+.117*spill*(1.-.73*track);
      } else if(hgRole==2.) {
        float line=hgPlane.x+.016*sin(8.*hgPlane.y+.47*hgPlane.x);
        float board=hgNoise(vec2(line*52.,hgPlane.y*1.67));
        diffuseColor.rgb*=1.+.181*(board-.5)*(1.-smoothstep(.013,.033,hgPixel));
        hgGlow=max(0.,-hgN.y)*(.044+.18*step(hgY,10.75));
      } else if(hgRole==3.) {
        vec2 warp=sin(hgPlane*592.);
        diffuseColor.rgb*=1.+hgFine*(.102*warp.x*warp.y+.16*hgGrain);
      } else if(hgRole==4.) {
        vec2 cloth=hgPlane+vec2(.097,.068)*sin(5.2*hgPlane.yx);
        float stone=.62*hgNoise(cloth*4.)+.27*hgNoise(cloth*12.)+.11*hgNoise(cloth*39.);
        diffuseColor.rgb*=.77+.4*stone+.23*hgFine*hgGrain;
        hgGlow=.12+.41*stone+.424*(1.-hgAO);
      } else if(hgRole==5.) {
        vec2 block=hgStreet/vec2(.21,.428);
        block.y+=.5*mod(floor(block.x),2.);
        hgSeam=max(hgJoint(block.x,.009),hgJoint(block.y,.006));
        float band=step(3.,mod(floor(block.x),4.));
        float cut=hgHash(floor(block))-.5;
        diffuseColor.rgb*=.84+.23*band+.209*cut-.63*hgSeam+hgFine*hgGrain*.4;
        hgGlow=.043+.088*exp(-.72*abs(hgStreet.y-.64))+.29*exp(-.104*dot(hgStreet-vec2(0.,3.2),hgStreet-vec2(0.,3.2)));
      } else if(hgRole==6.) {
        vec2 hedge=abs(hgN.x)>abs(hgN.z)?hgP.zy:hgP.xy;
        if(abs(hgN.y)>.624) hedge=hgP.xz;
        float pixel=max(fwidth(hedge.x),fwidth(hedge.y));
        float up=abs(hgN.y);
        float branch=hgNoise(hedge*6.15);
        vec2 p=hedge*vec2(29.,25.)+1.08*vec2(hgNoise(hedge*8.9),hgNoise(hedge*9.8+2.7));
        float micro=hgNoise(hedge*vec2(35.,46.));
        float grain=hgNoise(hedge*vec2(71.,69.));
        float mass=.327+.588*branch+.333*micro+.552*grain;
        vec3 sprigs=vec3(1.);
        if(pixel<.049) {
          sprigs=hgFoliage(p,up)*1.013+.388*hgFoliage(mat2(.695,-1.02,1.02,.695)*p,up);
        }
        float light=.735+.433*up+.245*micro;
        diffuseColor.rgb*=mix(sprigs,vec3(.963),smoothstep(.005,.049,pixel))*light*mass;
        hgGlow=.012*mass;
      } else if(hgRole==7.) {
        vec2 water=hgStreet*.72;
        vec2 drift=water+.63*vec2(hgNoise(water+1.8),hgNoise(water-1.6));
        float ripple=hgNoise(drift*1.7)+.24*hgNoise(drift*4.2);
        float crest=.5+.5*cos(ripple*26.+drift.y);
        float wave=hgNoise(drift*.68);
        vec3 silk=mix(vec3(.196,.219,.313),vec3(.81,.786,.863),smoothstep(.315,.72,wave));
        silk=mix(silk,vec3(.231,.297,.398),.378*crest);
        silk+=vec3(.173,.172,.16)*pow(crest,8.);
        float tuft=.62+hgNoise(hgStreet*17.49)*.836;
        vec3 eddy=mix(vec3(.619,.673,.783),vec3(.944,.823,.763),tuft*.79);
        diffuseColor.rgb*=silk*eddy*(1.323+.239*hgFine*hgGrain)*tuft;
        hgGlow=.058*tuft;
      } else if(hgRole==8.) {
        vec2 block=hgP.xz/vec2(1.08,.667);
        block.x+=.5*mod(floor(block.y),2.);
        float stone=hgHash(floor(block))-.5;
        float joint=max(hgJoint(block.x,.0036),hgJoint(block.y,.0052));
        float edge=max(hgJoint(block.x-.004,.0028),hgJoint(block.y-.008,.0039));
        vec2 cut=hgP.xz+vec2(stone,stone*1.448);
        float chalk=hgNoise(cut*vec2(2.368,7.989));
        float salt=hgNoise(cut*vec2(48.,55.));
        float fossil=hgNoise(cut*vec2(9.,34.)+.94*chalk);
        float grain=hgFine*(hgGrain*.451-.349*smoothstep(.723,.921,salt));
        float pores=1.-smoothstep(.011,.038,hgPixel);
        float shell=1.+.183*stone+.151*(chalk-.5)+pores*.365*(salt-.5)+.171*(fossil-.5);
        diffuseColor.rgb*=shell+.157*edge-.519*joint+grain;
        hgGlow=.032*shell*hgAO;
      } else if(hgRole==9.) {
        vec2 board=hgStreet/vec2(.142,2.324);
        board.y+=.39*mod(floor(board.x),3.);
        float seed=hgHash(floor(board));
        float line=board.x+.032*hgNoise(board*vec2(3.,6.))+.047*sin(board.y*7.+seed);
        float fibre=hgNoise(vec2(line*47.,board.y*3.47));
        float ring=hgNoise(vec2(line*9.,board.y*2.17));
        float joint=max(hgJoint(board.x,.011),hgJoint(board.y,.0011));
        diffuseColor.rgb*=.73+.312*seed+.199*ring-.49*joint
          +.48*(fibre-.5)*(1.-smoothstep(.007,.028,hgPixel));
      } else if(hgRole==10.) {
        vec2 weft=hgPlane*vec2(7.284,3.42);
        float drift=hgNoise(weft*.52);
        float grain=hgNoise(weft*vec2(3.16,1.938)+drift*2.416);
        float vein=hgNoise(weft*.94+grain*.673);
        vec3 satin=mix(vec3(.706,.704,.91),vec3(1.22,1.26,1.32),vein);
        diffuseColor.rgb*=satin*(.68+.61*grain+.183*hgFine*hgGrain);
      } else if(hgRole==12. || hgRole==15.) {
        // Light leaks through the ivory weave from both sides of a pleat.
        // Keep the daylight bounce separate from occupied rooms at dusk.
        float a=mod(max(0.,hgY-10.75),3.55);
        float grad=smoothstep(.03,1.58,a)*(1.-.43*smoothstep(1.73,3.14,a));
        float weave=sin(732.*hgY)*sin(413.*(hgP.x+hgP.z));
        hgAO=mix(hgAO,.894,.351);
        diffuseColor.rgb*=vec3(.92,.958,1.01)*(.81+.222*grad+.098*hgFine*(hgGrain+weave));
        // Diffuse transmission from the room behind the cloth is not
        // captured by the exterior, normal-facing irradiance samples.
        float lampY=exp(-.88*abs(a-1.27));
        float silk=dot(abs(hgN.xz),vec2(.38,.62));
        float variation=.83+.17*sin(3.71*hgP.x+2.11*hgP.z+hgY*.47);
        hgGlow=hgRole==15.?(.31+.446*lampY+.224*grad)*(.52+silk)*variation:.014+.023*grad;
      } else if(hgRole==13.) {
        // A sheet flows over the black granite sill into a shallow basin.
        // Vertical streaks break up at the water line. Both faces of the
        // sign share the same origin and the row of recessed uplighters.
        float z=abs(hgStreet.y-7.097)-.152;
        float w=hgStreet.x+.0026*sin(161.*z+104.*hgY);
        float fall=hgNoise(vec2(103.*w,hgY*2.6));
        float foam=(1.-smoothstep(.244,.283,hgY))*(1.-smoothstep(.097,.246,z));
        float jet=hgNoise(vec2(236.*w-15.*hgY,186.*z+112.*hgY));
        float glint=smoothstep(.69,.918,jet);
        float lamp=(fract(hgStreet.x/.519+.5)-.5)*2.81;
        float edge=exp(-264.*abs(hgY-.416));
        float velvet=.212+.616*fall+.339*jet+glint*(.857+1.16*fall);
        diffuseColor.rgb*=velvet+1.44*foam+edge;
        hgAO=.66+.34*hgAO;
        hgGlow=.004+.331*pow(fall,5.)+.087*edge
          +(.012+foam*.348+1.37*glint)*(.22+exp(-3.*lamp*lamp));
      } else if(hgRole==14.) {
        // Over-under weave with a smooth distance fade. The woven backs
        // and side panels are real silhouettes even across the river.
        vec2 weave=hgPlane*vec2(62.3,77.);
        vec2 cell=floor(weave);
        vec2 cord=abs(2.*fract(weave)-1.);
        float upper=mod(cell.x+cell.y,2.);
        float rope=mix(cord.x,cord.y,upper);
        float bend=mix(cord.y,cord.x,upper);
        float occlusion=smoothstep(.67,.996,rope);
        float velour=1.32-.292*rope-.305*bend+.213*hgHash(cell)-.653*occlusion;
        float strand=mix(velour,.896,smoothstep(.003,.024,hgPixel));
        diffuseColor.rgb*=strand+.153*hgFine*hgGrain;
      } else {
        float u=fract(hgLight.x)*2.-.5;
        float v=fract(4.*hgLight.y);
        float colour=floor(4.*hgLight.y)/3.;
        float edge=.486*pow(max(0.,sin(3.141593*v)),.564)*(.89+.213*v);
        if(abs(u)>edge) discard;
        float detail=.419*exp(-67.*abs(u))+.142*cos(42.*(v-.69*abs(u)));
        float tilt=.91+.46*u+.35*v;
        diffuseColor.rgb*=mix(vec3(.417,.542,.362),vec3(1.042,.969,.885),colour)*(tilt+detail);
        hgAO=.818+.179*v;
      }
      diffuseColor.rgb*=hgAO;
    `).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if(hgTilt!=0.) normal=normalize(normal+viewMatrix[1].xyz*hgTilt);
    `).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 hgBulb=vec3(1.,.589,.263);
      float hgLamp=hgRole==11.?0.:hgLight.y*(1.38+hgLight.y*1.37);
      vec3 hgSpill=hgBulb*hgLamp*sqrt(max(vec3(0.),diffuseColor.rgb));
      // Diffuse light bounces from the ivory table linens and curved
      // acoustic ceiling even in daylight, when the facade lamps are off.
      vec2 hgHall=vec2(-17.74,-8.076)-hgStreet;
      float hgFeast=step(abs(hgHall.x),12.697)*step(-.214,hgHall.y)*step(hgHall.y,28.176)
        *step(5.04,hgY)*step(hgY,12.138);
      float hgClub=step(abs(hgHall.x),10.56)*step(5.87,hgHall.y)*step(hgHall.y,19.709)
        *step(12.317,hgY)*step(hgY,16.463);
      float hgPorch=step(abs(hgStreet.x),5.16)*step(-.97,hgStreet.y)*step(hgStreet.y,7.7)*step(hgY,4.221);
      float hgEvent=.195*hgFeast+.119*hgClub+.127*hgPorch+.161*float(hgRole==4.);
      vec3 hgBounce=vec3(1.,.755,.481)*hgEvent*(1.-.46*cityNight);
      // The cantilevered slabs block the high sun, while the open river
      // still sends diffuse skylight into the bays. Preserve that light on
      // the sheers, furniture and returns when the sky probe falls in shade.
      float hgTower=step(10.61,hgY)*step(hgY,47.83)*(1.-smoothstep(26.,30.,hgP.x));
      float hgSilk=step(4.47,hgY)*step(hgY,9.52)*float(hgRole==10.)
        *max(1.-smoothstep(.24,.52,abs(hgStreet.y)),1.-smoothstep(.24,.52,abs(hgP.z+12.76)));
      float hgArcade=step(hgY,4.1)*(1.-smoothstep(.17,.45,abs(hgStreet.y)))*float(hgRole==0.);
      float hgDay=.145*hgTower+.39*float(hgRole==12. || hgRole==15.)+.284*hgSilk+.117*hgArcade;
      hgBounce+=vec3(.88,.932,1.)*hgDay*(1.-cityNight);
      hgGlow+=.108*hgSilk;
      totalEmissiveRadiance+=(vec3(.091*(1.-cityNight))+hgBounce)*sqrt(max(vec3(0.),diffuseColor.rgb))*hgAO
        +(.235+.89*cityNight)*hgSpill
        +cityNight*hgBulb*hgGlow*(1.-.33*hgSeam)*(.34+.66*hgAO);
    `).replace('#include <opaque_fragment>',`
      outgoingLight*=.431+.569*hgAO;
      #include <opaque_fragment>
    `);
  };
  return m;
}
