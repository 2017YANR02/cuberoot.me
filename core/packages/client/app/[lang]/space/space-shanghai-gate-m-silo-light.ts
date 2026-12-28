import { mediaOrigin } from './space-shanghai-media-port-plan';
import { siloOrigin, siloHeading, stair, terrace, roof } from './space-shanghai-gate-m-silo-plan';

// Reconstruct the silo frame from world coordinates, including on the
// streamed and Blender paths where the original mesh transforms can differ.
const x=mediaOrigin[0]+siloOrigin[0],z=mediaOrigin[1]+siloOrigin[1];
const c=Math.cos(siloHeading),s=Math.sin(siloHeading);
export const siloFrame=`
  vec3 wpGate=(modelMatrix*vec4(position,1.)).xyz-vec3(${x},-.65,${z});
  const mat2 gmAxis=mat2(${c},${-s},${s},${c});`;

// Photo 039 shows diffuse light up the rough drums, narrow pools below
// the hoppers and a much warmer ribbon behind the amber safety screens.
export const siloSurface=`
  #include <roughnessmap_fragment>
  vec2 site=gateCoord.xy;
  float yGate=gateCoord.z;
  if(gateStyle==4){
    bool smallGate=site.x>42.;
    vec2 drum=smallGate?vec2(69.9,-10.94):vec2(0.);
    float pitch=smallGate?7.3:11.46;
    vec2 phase=smallGate?vec2(0.,.5):vec2(.5,0.);
    vec2 arm=(fract((site-drum)/pitch+phase)-.5)*pitch;
    vec2 n=normalize(arm+vec2(.00001));
    float arc=atan(n.y,n.x)*pitch*.5;
    vec2 st=vec2(arc,yGate)+floor((site-drum)/pitch+phase)*21.;
    float streak=gmGrain(st*vec2(3.8,.253));
    float patchTone=gmGrain(st*vec2(.52,.89));
    float scuff=gmGrain(st*vec2(4.17,5.2));
    float chip=smoothstep(.183,.42,patchTone+.28*scuff);
    float joints=.17*gmSeam(arc/(pitch*.392699),.008)+.124*gmSeam(yGate/.607,.022);
    float grain=.186*streak+.218*patchTone+.167*scuff+.207*chip-joints;
    float fall=max(0.,yGate-(smallGate?4.8:${terrace}));
    float stain=(.315+.371*streak)*exp(-.884*fall);
    float recess=1.-.47*smoothstep(.882,1.,abs(n.x))*(1.-smoothstep(11.61,14.,abs(site.x)));
    diffuseColor.rgb*=recess*(1.+grain-stain);
    roughnessFactor=clamp(.827-.143*streak+.117*chip,.636,.978);
    float down=1.-smoothstep(${roof-6},${roof},yGate);
    float bank=.36+.64*max(0.,dot(n,vec2(.404,.915)));
    float wash=(.112+.38*bank)*(.57+.43*down)*smoothstep(0.,3.8,fall);
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.747,.497)*wash*cityNight;
  }else if(gateStyle==5){
    vec2 uvGate=vec2(abs(gateNorm.x)>.58?site.y:site.x,yGate);
    float marks=.165*gmGrain(uvGate*vec2(6.1,.639))+.192*gmGrain(uvGate*3.61);
    diffuseColor.rgb*=.946+marks-.146*gmSeam(yGate/.619,.021);
    float h=max(0.,yGate-.21);
    float beam=max(0.,abs(gateNorm.y)-.38)*exp(-h*.59);
    float pool=beam*(1.-smoothstep(3.1,4.18,yGate))*(1.-smoothstep(15.,18.,abs(site.x)));
    totalEmissiveRadiance+=vec3(1.66,.864,.35)*pool*cityNight;
  }else{
    float flight=clamp((site.y-(${stair.start}))/${stair.end-stair.start},0.,1.);
    float shine=1.-smoothstep(.24,1.27,yGate-.186-flight*8.22);
    totalEmissiveRadiance+=vec3(1.9,.586,.084)*cityNight*shine;
  }
`;
