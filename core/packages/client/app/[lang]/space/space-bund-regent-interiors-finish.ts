import type { Material } from 'three';
import { riverPanorama } from './space-bund-regent-interiors-panorama';

// All the interior finishes share one program. Object coordinates survive the
// Blender round trip, including the small offsets between the floors and rugs.
const roles = [
  'solid', 'oak', 'calacatta', 'rose', 'jade', 'cloth', 'rug', 'rings',
  'lacquer', 'shade', 'wick', 'linen', 'tile', 'mosaic', 'floral', 'bed',
  'mirror', 'soot', 'screen', 'lobby', 'velvet', 'walnut', 'metal', 'vanity', 'frost', 'peony', 'persian', 'rind', 'spa', 'crystal', 'panorama',
] as const;
type Role = typeof roles[number];

export function regentRole(key: string) {
  return roles.find(role => key === 'bund-regent-' + role + '-v1');
}

const common = /* glsl */ `
varying vec3 regentP, regentN;
varying vec2 regentUV;
`;

const grain = /* glsl */ `
uniform float regentRole;
float rrHash(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float rrNoise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(rrHash(i),rrHash(i+vec2(1,0)),f.x),
             mix(rrHash(i+vec2(0,1)),rrHash(i+vec2(1)),f.x),f.y);
}
float rrLine(float t,float r) {
  float d=max(fwidth(t),.00001);
  return (1.-smoothstep(.22,.86,d))*min(2.*r/d,1.-smoothstep(r-.5*d,r+.5*d,abs(fract(t+.5)-.5)));
}
float rrFlow(vec2 p) {
  return rrNoise(p)+.48*rrNoise(2.2*p+9.2)+.24*rrNoise(4.7*p-4.3)+.11*rrNoise(11.7*p);
}
float rrLobe(vec2 p,vec2 c,vec2 radius) {
  vec2 d=(p-c)/radius;
  return exp(-dot(d,d));
}
`;

const surface = /* glsl */ `
#include <color_fragment>
vec3 p=regentP;
vec3 n=normalize(regentN+vec3(.00001));
vec2 q=(abs(n.y)>.65?p.xz:vec2(abs(n.x)>.65?p.z:p.x,p.y));
vec2 ray=q*mat2(.7071,.7071,-.7071,.7071);
float metre=max(fwidth(q.x),fwidth(q.y));
float closeUp=1.-smoothstep(.004,.037,metre);
float roomTexture=1.;
float ro=regentRole;
if (ro==1. || ro==21.) {
  vec2 plank=ray/vec2(.143,.143);
  bool across=mod(floor(plank.x/5.)+floor(plank.y/5.),2.)<1.;
  vec2 timber=ro==21.?q*vec2(1.6,.39):(across?plank:plank.yx)*vec2(.2,1.);
  vec2 tile=floor(timber);
  float variation=rrHash(tile);
  float joint=max(rrLine(timber.x,.0013),rrLine(timber.y,.006));
  float veins=rrNoise(timber*vec2(4.,32.)+vec2(variation,rrNoise(timber)*4.));
  roomTexture=.75+.35*variation+.24*veins-.45*joint+.048*closeUp*rrNoise(timber*vec2(31.,157.));
} else if (ro>=2. && ro<=4.) {
  vec2 vein=vec2(q.x*.72+q.y*.48,q.y-.3*q.x)*vec2(1.85,1.02);
  float a=rrFlow(vein), b=rrFlow(vein*2.9+vec2(a*.62,-.77));
  float crack=abs(sin(vein.y*2.75+3.8*a+.96*b));
  float fine=abs(sin(vein.y*8.05+a*6.2-b*2.7+rrNoise(vein*18.)));
  float mixStone=1.-smoothstep(.02,.094,crack);
  if (ro==2.) {
    roomTexture=1.075-.13*b-.23*(1.-smoothstep(.081,.42,crack))-.33*mixStone
       -.145*(1.-smoothstep(.003,.058,fine))*closeUp;
    if (p.y>42.66 && p.x> -12.31 && p.x< -8.04 && p.z< -4.51) {
      vec2 fissure=vein*2.21+vec2(.87*a,-.72*b);
      float trace=rrFlow(fissure*2.08);
      float band=abs(sin(vein.y*3.173+4.24*trace+.59*rrNoise(q*29.)));
      float splinter=1.-smoothstep(.013,.096,band);
      float shadow=1.-smoothstep(.091,.457,band);
      float fleck=rrNoise(fissure*25.4);
      roomTexture=max(.102,roomTexture-.42*splinter-.176*shadow-.187*(1.-smoothstep(.05,.22,crack))
        +.096*fleck-.161*smoothstep(1.06,1.32,trace));
      if(p.y<43.45 && p.z< -10.51 && p.x> -10.91 && p.x< -9.05) {
        diffuseColor.rgb*=vec3(.78,.63,.51);
        roomTexture=.79*roomTexture+.22*fleck;
      }
    }
  } else {
    vec2 marble=vein*4.2+vec2(1.1*b,1.6*a);
    float veins=rrFlow(marble+rrFlow(vein*6.2));
    float splinter=rrFlow(marble*3.93+2.4*veins);
    float lace=abs(sin(2.03*veins+2.43*a+splinter*.66));
    roomTexture=.23+.43*a+.12*b+.17*veins+.21*splinter
      -.31*(1.-smoothstep(.028,.16,lace))+.063*rrNoise(126.*q);
    float porcelain=(ro==4.?.21:.13)*mixStone+smoothstep(.88,1.19,a+.175*(veins-.78))*(ro==4.?.72:.05)
      +.31*(1.-smoothstep(.022,.081,lace))+.082*rrLine(veins*3.8,.082);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.83,.69),porcelain+.096*(1.-smoothstep(.005,.045,fine))*closeUp);
  }
} else if (ro==5. || ro==6. || ro==7. || ro==11. || ro==14. || ro==15. || ro==20.) {
  float yarn=clamp(rrNoise(q*vec2(176.,219.)),0.,1.);
  float contrast=(ro==15.||ro==11.)?.114:.23;
  roomTexture=.981+.062*(rrNoise(12.*q)-.5)+contrast*closeUp*(yarn-.5);
  if (ro==6.) {
    vec2 r=ray*vec2(3.4,8.);
    r.x+=.5*mod(floor(r.y),2.);
    float dash=smoothstep(.025,.05,fract(r.x))*(1.-smoothstep(.76,.8,fract(r.x)));
    roomTexture+=.54*dash*rrLine(r.y+.5,.12)+.11*rrNoise(q*1.95);
  } else if (ro==7.) {
    vec2 u=ray/2.03;
    float radius=length(fract(u)-.5);
    float scroll=length(fract(u+.5)-.5);
    roomTexture+=.12*(rrNoise(q*2.7)-.5)+.24*smoothstep(.31,.51,radius)
      +.145*rrLine(29.*min(radius,scroll),.15)-.08*smoothstep(.39,.5,scroll);
  } else if (ro==11.) {
    roomTexture*=.94+.08*rrNoise(q*vec2(166.,18.));
  } else if (ro==14.) {
    float vines=rrFlow(6.7*q+rrNoise(11.2*q));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.052,.12,.077),smoothstep(.74,1.14,vines));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.024,.077,.093),smoothstep(1.02,1.42,vines));
    diffuseColor.rgb+=vec3(.212,.359,.164)*smoothstep(.64,.84,rrNoise(26.*q));
  } else if (ro==15.) {
    // Cotton sateen has a broad directional sheen on the creases. Filter
    // the woven stripes before they become smaller than a screen pixel.
    float weft=q.x*41. + .24*rrNoise(q*vec2(5.,9.));
    float stripe=1.-smoothstep(.2,.28,abs(fract(weft)-.5));
    float windowLight=dot(n,vec3(-.49,.28,.43));
    roomTexture*=.89+.21*windowLight+.058*rrNoise(q*vec2(8.,25.))
      +.052*stripe*(1.-smoothstep(.13,.58,fwidth(weft)));
  } else if (ro==20.) {
    roomTexture*=.932+.16*rrNoise(q*vec2(26.,1.8));
    if(p.y<4.5 && abs(p.x-8.)<1.54 && p.z>14.24) {
      float bloom=rrFlow(vec2(q.x*6.3,q.y*4.2)+rrNoise(q*11.));
      float streak=rrLine(32.*q.x,.12);
      vec3 colour=mix(vec3(.187,.442,.779),vec3(.144,.131,.385),smoothstep(.49,.98,bloom));
      diffuseColor.rgb=mix(colour,vec3(.942,.191,.086),smoothstep(.928,1.186,bloom))+.15*streak;
      roomTexture*=2.4;
    }
  }
} else if (ro==8.) {
  vec2 u=vec2(q.x*.52,q.y*.83);
  float w=rrFlow(u*3.66+vec2(1.,.25*rrFlow(u*6.1)));
  float blooms=rrNoise(u*27.8);
  float ink=smoothstep(.90,1.06,w)*(.29+blooms*.68);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.081,.031),ink);
} else if (ro==12.) {
  // Eight-point insets at the cut corners of the Harmonia floor tiles.
  vec2 tile=q/.51, d=abs(fract(tile+.5)-.5);
  float diamond=max(max(d.x,d.y)*.78,(d.x+d.y)*.68);
  float joint=max(rrLine(tile.x,.002),rrLine(tile.y,.002));
  roomTexture=.94+.075*rrNoise(q*4.)-.23*joint;
  diffuseColor.rgb=mix(vec3(.026,.023,.022),diffuseColor.rgb,smoothstep(.093,.099,diamond));
} else if (ro==13.) {
  vec2 m=q/.207;
  float inset=1.-smoothstep(.222,.235,max(abs(fract(m.x)-.5),abs(fract(m.y)-.5)));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.12,.091),inset);
  roomTexture=.82+.19*rrNoise(19.*q)-.42*max(rrLine(m.x,.01),rrLine(m.y,.01));
  float stripe=abs(sin(11.*q.x-14.*q.y+5.*rrFlow(q*5.63)));
  roomTexture-=.32*(1.-smoothstep(.036,.14,stripe));
  diffuseColor.rgb+=vec3(.086,.071,.066)*rrLine(rrFlow(q*14.)+stripe,.046)*inset;
} else if (ro==16. || ro==23. || ro==28.) {
  roomTexture=.56+.36*smoothstep(.2,.92,abs(dot(normalize(cameraPosition-(vec3(-1119.5,-.65,850.)+p)),n)));
} else if (ro==17.) {
  roomTexture=.7+.52*rrNoise(q*5.1)+.2*rrNoise(q*46.);
} else if (ro==18.) {
  vec2 s=vec2(q.x*1.98,q.y*1.51);
  float ink=rrFlow(5.6*s+rrNoise(s*13.2));
  float dots=rrNoise(s*31.);
  float petal=smoothstep(.64,1.13,ink+.19*dots);
  float folio=1.-smoothstep(.02,.092,abs(.5-rrNoise(s*6.6+ink*.88)));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.79,.66),clamp(petal+.43*folio,0.,1.));
} else if (ro==19.) {
  vec2 tile=q/.27;
  vec2 bricks=mod(floor(tile),2.);
  vec2 m=abs(fract(tile)-.5);
  float h=bricks.x==bricks.y?m.x:m.y;
  float v=bricks.x==bricks.y?m.y:m.x;
  roomTexture=.937+.05*rrNoise(11.*q);
  roomTexture-=.62*(1.-smoothstep(.107,.125,h))*(1.-smoothstep(.335,.346,v));
} else if (ro==22.) {
  roomTexture=.93+.13*rrNoise(vec2(q.x*4.,q.y*182.));
} else if (ro==24.) {
  float reed=rrLine(63.*q.x,.113);
  roomTexture=.62+.17*rrNoise(6.*q)+.28*reed+.13*rrNoise(190.*q);
} else if (ro==25.) {
  // Folded petals on the many small florets of the central arrangement.
  vec2 bud=(q+rrNoise(q*43.)*.013)*54.;
  vec2 petal=fract(bud)-.5;
  float angle=atan(petal.y,petal.x)+rrHash(floor(bud))*6.28;
  float curl=sin(angle*5.+length(petal)*7.);
  float edge=1.-smoothstep(.014,.07,abs(length(petal)-.32-.09*curl));
  roomTexture=.61+.54*rrNoise(38.*q)+.43*edge+.18*curl+.28*rrNoise(247.*q);
  diffuseColor.rgb+=vec3(.073,.016,.011)*edge;
} else if (ro==26.) {
  vec2 delta=(p.xz-vec2(8.,4.9))/vec2(3.069,2.97);
  float angle=atan(delta.y,delta.x), r=length(delta);
  float dust=rrNoise(9.*q)+.55*rrNoise(37.*q);
  float stem=cos(angle*24.);
  float spray=1.-smoothstep(.052,.117,abs(r-.61-.098*stem));
  float scallop=rrLine(18.*r+.31*stem,.071);
  float border=rrLine(7.01*r,.078)+rrLine(7.01*r+.153,.032);
  float centre=1.-smoothstep(.255,.325,r-.045*cos(angle*12.));
  vec3 cream=vec3(.64,.432,.278);
  diffuseColor.rgb=mix(diffuseColor.rgb,cream,.15*border+.16*spray+.21*scallop*spray+.25*centre);
  roomTexture=.44+.443*dust+.127*rrNoise(163.*q)+.21*scallop;
} else if (ro==27.) {
  vec2 cut=ray/.031;
  float flake=max(rrLine(cut.x,.063),rrLine(cut.y,.063));
  float spiral=smoothstep(.21,.36,length(fract(cut)-.5));
  diffuseColor.rgb=mix(vec3(.096,.086,.022),diffuseColor.rgb,.55*spiral+.35*rrNoise(152.*q));
  roomTexture=1.22-.6*flake;
} else if (ro==29.) {
  float cut=abs(sin(q.x*91.+q.y*126.));
  float beyond=abs(dot(normalize(cameraPosition-(p+vec3(-1119.5,-.65,850.))),n));
  roomTexture=.75+.45*cut+1.41*pow(max(0.,1.-beyond),1.51);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.92,1.),.46*cut);
}
float base=p.y>42.62?42.7:(p.y>38.?39.15:(p.y>5.02?5.1:.18));
float high=base>42.?3.55:(base>38.?2.92:(base>4.?4.38:4.26));
float y=p.y-base;
float nearWall=smoothstep(.0,.32,y)*smoothstep(.0,.3,high-y);
float trim=max(0.,1.-abs(n.y));
float contact=1.-.36*trim*(1.-nearWall);
float ambient=clamp(regentUV.x,.11,1.);
float localLight=clamp(regentUV.y,0.,1.);
float depthLight=mix(.56,.305,cityNight);
if(ro==18.)depthLight*=1.3;
float roomTone=roomTexture*contact*depthLight*(.43+.57*ambient);
if(ro==9.||ro==10.) roomTone=1.;
diffuseColor.rgb*=roomTone;
`;

const lighting = /* glsl */ `
#include <emissivemap_fragment>
vec2 focus=p.xz;
vec2 grid=mod(focus+vec2(.1,1.65),vec2(2.6,2.4))-vec2(1.3,1.2);
float cone=.14+.34*max(0.,high-y);
float accents=exp(-dot(grid,grid)/(cone*cone));
float wash=.03+.11*max(n.y,0.)+.11*accents+.16*smoothstep(high-.7,high,y);
float lamp=0.;
if (base<1.) {
  lamp=rrLobe(focus,vec2(8.,4.9),vec2(2.4))+.8*rrLobe(focus,vec2(.0,5.),vec2(3.8))+1.16*rrLobe(focus,vec2(13.,5.),vec2(2.3));
} else if (base>42.) {
  lamp=rrLobe(focus,vec2(-13.4,3.1),vec2(2.2,1.6))+.91*rrLobe(focus,vec2(-5.1,5.6),vec2(1.6));
}
vec3 pale=vec3(1.,.77,.54);
// Compensate for the outdoor sky probe being occluded by deep eaves.
// A wide side-light from each actual opening and a diffuse ceiling return
// let the views out retain the same exposure as the rest of the waterfront.
float southWindow=base>38.?smoothstep(-1.4,7.1,p.z):smoothstep(1.,15.5,p.z);
float northWindow=base>42.?1.-smoothstep(-11.,-3.,p.z):0.;
float westWindow=base>42.?1.-smoothstep(-18.,-11.,p.x):0.;
float facing=southWindow*(.64+.36*n.z)+northWindow*(.64-.36*n.z)+westWindow*(.64-.36*n.x);
float roomSky=.156+.245*facing+.098*max(0.,n.y)+.048*max(0.,-n.y);
vec3 bounce=vec3(.89,.94,1.)*roomSky+vec3(1.,.81,.63)*(.119+.083*lamp+.071*accents);
if(base<1.) {
  bounce+=lamp*vec3(.218,.171,.123);
  bounce+=.369*rrLobe(focus,vec2(0.,5.),vec2(4.31))*vec3(1.,.791,.574);
}
vec3 nightTint=mix(vec3(1.),pale,.88);
vec3 lit=diffuseColor.rgb*nightTint*(cityIllumination+wash+lamp*.23);
vec3 glow=vec3(1.,.69,.38)*diffuse*roomTexture*(.61+.39*ambient)*localLight*(.68+.48*cityNight);
totalEmissiveRadiance+=cityNight*(lit-diffuse*cityIllumination)+(1.-cityNight)*diffuseColor.rgb*bounce;
if(ro!=9.&&ro!=10.)totalEmissiveRadiance+=glow;
if(ro==30. && n.x<-.99) {
  vec2 uv=(p.zy-vec2(3.673,40.097))/.854;
  vec3 eye=normalize(cameraPosition-vec3(-1119.5,-.65,850.)-p);
  vec3 glance=reflect(-eye,n);
  vec2 wall=p.zy+glance.zy*(4.19/max(.1,-glance.x));
  float light=smoothstep(6.61,7.52,wall.x);
  float softbox=rrLobe(wall,vec2(3.27,40.88),vec2(.91,.67));
  float sheen=pow(max(0.,1.+eye.x),3.);
  vec3 reflection=vec3(.39,.52,.62)*light*mix(.21,.06,cityNight)+vec3(.075,.05,.033)*softbox;
  totalEmissiveRadiance+=reflection+vec3(.081,.106,.12)*sheen;
  if (p.x>8.) totalEmissiveRadiance+=rrRiver(uv)*mix(.83,.52,cityNight);
}
if(ro==29.) totalEmissiveRadiance+=diffuseColor.rgb*(.27+2.6*pow(rrNoise(q*86.),7.));
if(base<1.) {
  vec2 dc=focus-vec2(13.081,4.9);
  float reach=exp(-.376*dot(dc,dc));
  float caustic=pow(.5+.5*sin(34.*atan(dc.y,dc.x+.00001)+4.2*rrNoise(focus*3.)),4.);
  totalEmissiveRadiance+=vec3(.91,.857,.759)*reach*(.144+.517*caustic)*abs(n.y);
  float riser=rrLobe(focus,vec2(-2.5,5.),vec2(3.6,3.87));
  float graze=0.58+.42*abs(dot(n.xz,normalize(vec2(-.61,.46))));
  if(ro==17.||ro==21.||ro==0.)totalEmissiveRadiance+=vec3(.044,.04,.035)*riser*graze;
}
if(ro==9.||ro==10.) {
  totalEmissiveRadiance+=diffuseColor.rgb*(ro==9.?.87:2.34);
}
`;

export function regentFinish(m: Material, role: Role) {
  const compile = m.onBeforeCompile;
  m.userData.spaceShaderKey = 'bund-regent-' + role + '-v1';
  m.customProgramCacheKey = () => 'bund-regent-interior-v1';
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.regentRole = { value: roles.indexOf(role) };
    shader.vertexShader = common + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nregentP=position; regentN=normal; regentUV=uv;');
    shader.fragmentShader = common + grain + riverPanorama + shader.fragmentShader
      .replace('#include <color_fragment>', surface)
      .replace('#include <emissivemap_fragment>', lighting)
      .replace('#include <opaque_fragment>', `
        if(ro!=9.&&ro!=10.)outgoingLight*=sqrt(ambient);
        #include <opaque_fragment>
      `);
  };
  return m;
}
