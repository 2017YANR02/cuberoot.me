import { rotundaReflection } from './space-shanghai-rotunda-light';
import type { Material } from 'three';

// The stone paving, the vertical thermowood rainscreen and the radial
// bridge paving have very different joint spacing. Keep a single WebGL
// program for the family, with local coordinates both in Three and glTF.
const finishes = ['promenade','ring','timber','square','ashlar','bronze','porphyry','tarmac','map','aluminium','louvre','terrace','marble','court','opal','silver','tile','dash','brick','cladding','beacon'] as const;
export function finishType(key: string) {
  return finishes.find(role => key === 'pudong-finish-'+role+'-v1');
}

export function exteriorFinish(m: Material, role: typeof finishes[number]) {
  const compile = m.onBeforeCompile;
  m.userData.spaceShaderKey = 'pudong-finish-'+role+'-v1';
  const plinth = role === 'cladding' && /^Crystal Plaza T[1-3] Honed entrance stone$/.test(m.name);
  const pulls = role === 'aluminium' && /^Crystal Plaza T[1-3] Aluminium wings$/.test(m.name);
  m.customProgramCacheKey = () => role==='silver' ? 'pudong-sculpture-v1'
    : pulls ? 'pudong-crystal-pulls-v1'
    : plinth ? 'pudong-crystal-plinth-v1' : 'pudong-surface-joints-v1';
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m,shader,renderer);
    shader.uniforms.pdFinish = { value: finishes.indexOf(role) };
    const prefix = 'varying vec2 kerbUV; varying vec3 kerbP,kerbN;\n' +
      (pulls ? 'varying float crystalPull;\n' : '');
    shader.vertexShader = prefix + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      kerbUV=uv;
      kerbP=position;
      kerbN=normal;
      ${pulls ? 'crystalPull=step(1.06,position.y)*(1.-step(2.11,position.y));' : ''}
    `);
    shader.fragmentShader = prefix + `
      uniform float pdFinish;
      float kerbGrain(vec2 p) {
        vec3 q=fract(p.xyx*vec3(.103,.117,.093));
        q+=dot(q,q.yzx+23.82);
        return fract((q.x+q.y)*q.z);
      }
      float kerbJoint(float p,float w) {
        float dx=max(.00005,fwidth(p));
        float d=abs(fract(p+.5)-.5);
        return (1.-smoothstep(.25,1.,dx))*min(w*2./dx,1.-smoothstep(w-.49*dx,w+.51*dx,d));
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 loc=kerbP.xz;
      float rad=length(loc);
      vec2 projected=mat2(.9272,-.3746,.3746,.9272)*loc;
      float theta=atan(loc.y,loc.x+.00001);
      float kerbPool=0.;
      float horizontal=abs(kerbN.y);
      if(pdFinish>=16.) {
        vec2 tangent=kerbN.zx*vec2(1.,-1.);
        float s=dot(loc,normalize(tangent+vec2(1e-6)));
        float h=kerbP.y;
        if(pdFinish==20.) {
          // Nine underlights on the shaft and two narrow wall washers
          // mounted beside the red door. Positions are local to the tower.
          if(rad<2.4 && h>6.) {
            float az=fract(9.*theta/6.283185+.5)-.5;
            kerbPool=(1.24+1.81*exp(-25.*az*az))*exp(-.583*(h-6.));
          } else {
            float dx=min(length(loc-vec2(4.224,-7.802)),length(loc-vec2(1.211,-5.264)));
            float beam=dx/(.174+.101*h);
            kerbPool=.039+3.26*exp(-beam*beam-.376*abs(h-.633));
          }
        } else if(pdFinish==19.) {
          vec2 blocks=horizontal>.79?loc/vec2(1.1,.69):vec2(s/1.37,h/.684);
          float joint=max(kerbJoint(blocks.x,.0041),kerbJoint(blocks.y,.0082));
          float detail=1.-smoothstep(.22,.86,max(fwidth(blocks.x),fwidth(blocks.y)));
          diffuseColor.rgb*=1.-.36*joint+.081*detail*(kerbGrain(floor(blocks))-.5);
          kerbPool=(.034+.109*pow(.5+.5*cos(s*1.415),4.))*exp(-.14*abs(h-2.16))*(1.-horizontal);
        } else if(pdFinish==16.) {
          // Pantiles run down the pitch with staggered joints between courses.
          float row=h/.218;
          float rib=s/.206+.5*mod(floor(row),2.);
          float terracotta=kerbGrain(floor(vec2(rib,row)));
          float detail=1.-smoothstep(.37,1.,max(fwidth(row),fwidth(rib)));
          float wave=cos(6.283185*fract(rib));
          diffuseColor.rgb*=.94+detail*(.255*(terracotta-.5)+.213*wave)
            -.418*kerbJoint(row,.037)-.375*kerbJoint(rib+.245,.032);
        } else if(pdFinish==17.) {
          vec2 chips=vec2(s,h)*88.;
          float near=1.-smoothstep(.37,1.17,max(fwidth(chips.x),fwidth(chips.y)));
          float streak=kerbGrain(floor(vec2(s*11.,h*.34)));
          diffuseColor.rgb*=.984+.74*near*(kerbGrain(floor(chips))-.5)+.086*(streak-.5);
          kerbPool=.142*exp(-.24*abs(h-4.7));
        } else {
          vec2 course=vec2(s/.246,h/.074);
          course.x+=.5*mod(floor(course.y),2.);
          float joint=max(kerbJoint(course.x,.023),kerbJoint(course.y,.062));
          float fine=1.-smoothstep(.24,.95,max(fwidth(course.y),fwidth(course.x)));
          diffuseColor.rgb*=.958+.316*fine*(kerbGrain(floor(course))-.5);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.365,.253,.191),joint*.82);
        }
      } else if(pdFinish==14.) {
        // Opal panes collect daylight from above the lobby. At night the
        // concealed lamps at the outer ring illuminate the same petals.
        float t=clamp(rad/7.425,0.,1.);
        float petal=cos(30.*(theta-.77));
        kerbPool=(.93-.4*t+.62*pow(t,5.))*(1.-.157*petal);
      } else if(pdFinish==13.) {
        // Bands of lighter paving traverse the driveway, perpendicular
        // to the approach. Keep these in the local court coordinate frame.
        vec2 court=mat2(.71775,-.6963,.6963,.71775)*loc;
        vec2 cell=court/vec2(.794,.571);
        cell.y+=.5*mod(floor(cell.x),2.);
        float joint=max(kerbJoint(cell.x,.0054),kerbJoint(cell.y,.007));
        float band=kerbJoint((court.x-.19)/3.176,.104);
        diffuseColor.rgb*=.923+.457*band+.102*(kerbGrain(floor(cell))-.5)-.382*joint;
        float station=fract(court.x/4.28+.5)-.5;
        kerbPool=.11+.272*exp(-17.*station*station);
      } else if(pdFinish==12.) {
        float vein=loc.x+.47*loc.y+.23*sin(3.6*loc.y+.2*cos(3.7*loc.x));
        float cut=kerbJoint(vein*.858,.009);
        float grain=kerbGrain(floor(loc*87.));
        diffuseColor.rgb*=.984-.132*cut+.046*cos(vein*7.71)+.175*(grain-.5)*(1.-smoothstep(.1,1.,fwidth(loc.x)*87.));
        kerbPool=.34+.475*exp(-.154*abs(rad-6.84));
      } else if(pdFinish==11.) {
        // Travertine terrace tiles, in the local frame of the four
        // towers. The directions of the two pairs differ slightly.
        vec2 cell=kerbUV/vec2(.906,.608);
        float joint=max(kerbJoint(cell.x,.004),kerbJoint(cell.y,.006));
        float grain=kerbGrain(floor(cell));
        float detail=1.-smoothstep(.19,.92,max(fwidth(cell.x),fwidth(cell.y)));
        diffuseColor.rgb*=1.+detail*.084*(grain-.5)-.418*joint*horizontal;
        float station=fract((kerbUV.x+2.447)/2.758+.5)-.5;
        float glow=exp(-6.*station*station-.775*pow(abs(kerbUV.y-10.18),2.));
        float occupied=exp(-.254*abs(kerbP.y-37.8));
        kerbPool=.039+.504*glow*occupied;
      } else if (pdFinish>=9.) {
        float s=dot(loc,kerbN.zx*vec2(1.,-1.));
        float h=kerbP.y-4.8;
        if(pdFinish==10.) {
          float blade=kerbJoint(h/.132,.155);
          float edge=kerbJoint(s/1.235,.037);
          float near=1.-smoothstep(.27,.94,fwidth(h)/.132);
          diffuseColor.rgb*=.71+.82*edge+near*(blade-.25)*1.65;
        } else {
          vec2 cell=horizontal>.68?loc/1.1:vec2(s/1.42,h/1.1);
          float joint=max(kerbJoint(cell.x,.0048),kerbJoint(cell.y,.0061));
          float panel=kerbGrain(floor(cell));
          float near=1.-smoothstep(.27,.92,max(fwidth(cell.x),fwidth(cell.y)));
          diffuseColor.rgb*=(1.-.52*joint)+near*.078*(panel-.5);
          kerbPool=.036+.208*exp(-.219*abs(h));
        }
      } else if (pdFinish==8.) {
        // Fine dressed panels grouped in much larger precast units.
        float s=dot(loc,kerbN.zx*vec2(1.,-1.));
        vec2 cell=vec2(s/1.48,kerbP.y/1.461);
        float joint=max(kerbJoint(cell.x,.0043),kerbJoint(cell.y,.0054));
        float major=max(kerbJoint(cell.x*.25,.0022),kerbJoint(.5*cell.y,.004));
        float fine=1.-smoothstep(.28,1.,max(fwidth(cell.x),fwidth(cell.y)));
        float tone=kerbGrain(floor(cell));
        float rain=kerbGrain(floor(vec2(s*16.,kerbP.y*.161)));
        diffuseColor.rgb*=(1.-.469*major-.313*joint)+fine*.089*(tone-.5)
          +.029*(rain-.5)*(1.-smoothstep(.15,1.3,fwidth(s)*16.));
        kerbPool=.11*exp(-.072*max(0.,kerbP.y))+.061;
      } else if (pdFinish==7.) {
        float nearGrain=kerbGrain(floor(loc*63.))-.5;
        float wear=kerbGrain(floor(loc*14.))-.5;
        diffuseColor.rgb*=1.+.36*wear*(1.-smoothstep(.25,1.65,fwidth(loc.x)*14.))
          +.71*nearGrain*(1.-smoothstep(.24,1.31,fwidth(loc.y)*63.));
      } else if (pdFinish>=4.) {
        vec2 n=kerbN.zx*vec2(1.,-1.);
        float s=dot(loc,n);
        float h=kerbP.y;
        if (pdFinish==5.) {
          // Fine bronze mesh shields the narrow opening light. Fade
          // towards its average reflectance before the weave aliases.
          vec2 pores=vec2(s*25.,h*39.);
          float weave=max(kerbJoint(pores.x,.124),kerbJoint(pores.y,.162));
          float edge=1.-smoothstep(.23,.89,fwidth(pores.x));
          diffuseColor.rgb*=.83+.22*kerbJoint(s*5.8,.024)+edge*(weave-.5)*.87;
        } else {
          float rose=step(5.5,pdFinish);
          vec2 cell=vec2(s,(h-14.37))/vec2(mix(.931,1.45,rose),mix(.90325,.95325,rose));
          float joint=max(kerbJoint(cell.x,.0043),kerbJoint(cell.y,.0051));
          float fine=1.-smoothstep(.25,.93,max(fwidth(cell.x),fwidth(cell.y)));
          float slab=kerbGrain(floor(cell));
          float crystal=kerbGrain(floor(53.*cell));
          float band=kerbJoint(.25*cell.y,.047)*rose;
          diffuseColor.rgb*=(1.-joint*.451)*(1.-band*.22)+fine*(slab-.5)*.06
             +(crystal-.5)*.36*(1.-smoothstep(.24,.92,fwidth(cell.x)*43.));
          float angle=s/3.716;
          // A multisample pixel centre can fall far outside a thin slab.
          // The uplight fades above its emitter and never gains below it.
          float above=max(0.,h);
          float wash=exp(-.038*above)*(.48+.52*pow(.5+.5*cos(6.28319*angle),2.));
          kerbPool=mix(wash+.18*exp(-.053*abs(h-41.)),.173+exp(-.14*abs(h-94.))+.436*exp(-.102*above),rose);
        }
      } else if (pdFinish==2.) {
        float s=dot(loc,vec2(kerbN.z,-kerbN.x));
        // Longitudinal boards on the floating walk. The guide plates and
        // six lights in the membrane wash the deck from opposite edges.
        float station=dot(loc,vec2(.73881,-.67391));
        float offset=dot(loc,vec2(.67391,.73881))+35.9;
        vec2 p=horizontal>.72?vec2(offset/.152,station/3.98):vec2(s/.179,(kerbP.y+1.45)/3.82);
        p.y+=floor(p.x)*.45;
        float board=kerbGrain(floor(p));
        float strip=kerbGrain(floor(vec2(p.x*12.,p.y*1.3)));
        float fine=1.-smoothstep(.28,1.43,fwidth(p.x));
        float joint=max(kerbJoint(p.x,.026),kerbJoint(p.y,.0018));
        diffuseColor.rgb*=(.81+.458*board+fine*(strip-.5)*.153)*(1.-joint*.67);
        float accent=fract(s/2.15)-.5;
        kerbPool=exp(-accent*accent*18.)*exp(-.764*abs(kerbP.y-.5));
        kerbPool+=.131*exp(-.13*abs(kerbP.y-6.72));
        if (horizontal>.72) {
          float bay=fract((station+63.4)/7.)-.5;
          float lit=exp(-.167*offset*offset-6.*bay*bay);
          kerbPool=.058+.348*lit*step(-63.4,station)*step(station,-21.4);
        }
      } else {
        vec2 cell=projected/vec2(1.068,.538);
        float longitudinal=projected.x/12.;
        float lateral=projected.y/7.;
        if (pdFinish==1. && abs(rad-58.75)<5.25) {
          cell=vec2(theta*59.845,(rad-58.75)/.556);
          longitudinal=theta*2.228;
          lateral=(rad-58.75)/4.21;
        }
        if (pdFinish==3.) {
          float a=floor(3.12*rad);
          cell=vec2(theta*max(1.,floor(a*.836)),rad*3.12);
          kerbPool=exp(-.42*max(0.,rad-4.02))+.857*exp(-.216*abs(length(loc-vec2(-2.32,8.64))-19.));
        } else {
          float light=fract(longitudinal+.5)-.5;
          kerbPool=exp(-24.*light*light-2.2*lateral*lateral)+.38*exp(-2.*abs(lateral));
        }
        cell.x+=.5*mod(floor(cell.y),2.);
        float joint=max(kerbJoint(cell.x,.0049),kerbJoint(cell.y,.0082));
        float fine=1.-smoothstep(.25,.93,max(fwidth(cell.x),fwidth(cell.y)));
        float variation=(kerbGrain(floor(cell))-.5)*.165*fine;
        float grain=(kerbGrain(floor(kerbP.xz*83.))-.5)*.138*(1.-smoothstep(.15,.87,fwidth(loc.x*59.)));
        diffuseColor.rgb*=1.+horizontal*(grain+variation-.42*joint);
      }
    `).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 soffit=pdFinish==3.?mix(vec3(1.,.63,.36),vec3(.22,.51,1.),1.-smoothstep(4.,11.,rad)):
        pdFinish==2.?vec3(1.,.58,.28):vec3(.99,.79,.6);
      if(pdFinish==6.)soffit=vec3(1.,.464,.131);
      if(pdFinish==4.)soffit=vec3(.846,.922,1.);
      if(pdFinish==20.)soffit=rad<2.4?vec3(.91,.96,1.)*sqrt(diffuseColor.rgb):vec3(1.,.28,.053);
      float energy=pdFinish>=4.?.328:pdFinish==2.?.27:.076;
      totalEmissiveRadiance+=cityNight*soffit*energy*kerbPool;
      if(pdFinish==14.){
        totalEmissiveRadiance+=mix(vec3(1.223,1.397,1.443),vec3(.939,.496,.187),cityNight)*kerbPool;
      }
    `);
    // These three slab edges span the street at local y=-.3485 and
    // the lobby floor at .21. Both the soffit wash and the authored
    // night emission need to fade before the stone meets the paving.
    if (plinth) shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float footShade = 1. - smoothstep(-.3485, .21, kerbP.y);
      outgoingLight *= 1. - .82 * cityNight * footShade;
      #include <opaque_fragment>`);
    // Only the grips and mounts have vertices in this interval. Testing
    // fragments instead would also brighten the piers that cross it.
    if (pulls) shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      outgoingLight *= 1. + .38 * cityNight * crystalPull;
      #include <opaque_fragment>`);
    if(role==='silver')shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      rotundaReflection+'\n#include <opaque_fragment>');
  };
  return m;
}
