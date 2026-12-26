// Metre UVs from the eighteen planar fans. The three folds transmit different
// amounts of light: slatted upper tiers, a backed perimeter and recessed LEDs.
// Filter every fine rib at its projected footprint instead of modelling a
// second, fully transparent roof with thousands of independent strips.
const fanGlass = /* glsl */ `
  vec2 uv=xhUV;
  // The lightweight district silhouette has no UV buffer. Use the tangent
  // of the retained facet to locate its sheet in the same metre grid.
  if(uv.y<1.) {
    vec2 p=xp.xz-vec2(89.65,202.55);
    vec2 n=normalize(xn.xz+vec2(.00001));
    uv=vec2(dot(p,vec2(n.y,-n.x)),dot(p,n));
  }
  float r=uv.y;
  float lower=smoothstep(31.1,31.8,r);
  float crown=1.-smoothstep(16.7,17.2,r);
  float cell=uv.x/(.352654*max(r,2.8));
  float bay=xhHash(vec2(floor(uv.x/.99),floor(r/7.5)));
  float strip=xhHash(vec2(floor(uv.x/.99),1.));
  float pipe=xhJoint(uv.x/.99,.021);
  float fibre=xhJoint(uv.x/.052,.084);
  float rail=xhJoint((r-31.5)*.546,.054);
  float brace=xhJoint(cell*3.+.5,.021);
  float louvre=xhJoint(uv.x/.296,.148);
  float ribs=max(rail,brace*.76);
  float facing=clamp(dot(xn,xe),0.,1.);
  float side=1.-smoothstep(.016,.097,.5-abs(cell));
  vec3 cool=mix(vec3(.468,.592,.741),vec3(.363,.453,.592),crown);
  vec3 haze=mix(cool,vec3(.585,.417,.429),lower);
  vec3 panel=haze*(.91+.057*bay+.08*strip-.115*fibre-.064*louvre);
  panel=mix(panel,vec3(.868,.462,.236),ribs*(.149+.087*lower));
  diffuseColor.rgb*=panel*(1.-.479*pipe-.071*side);
  diffuseColor.rgb+=vec3(.113,.107,.128)*pow(1.-facing,3.);
  xrelief.x=.058*xhGroove(uv.x/.99,.039)+.014*xhGroove(uv.x/.052,.075);
  vec3 warm=mix(vec3(.944,.427,.192),vec3(1.,.206,.109),smoothstep(15.9,33.,r));
  warm=mix(warm,vec3(1.,.029,.069),lower);
  float course=(r-31.49)/5.531;
  float stripe=xhJoint(course-.731,.026);
  float cove=abs(fract(course-.231)-.5);
  float halo=1.-smoothstep(.035,.266,cove);
  float edge=1.-smoothstep(.0,.091,abs(fract(course+.5)-.5));
  float glow=.168+.107*bay+.044*strip+.102*lower+.147*crown;
  glow+=.766*stripe+.375*halo-.096*edge;
  xlight=warm*glow*(1.-.586*pipe-.432*ribs-.208*louvre-.178*side);
`;

// Pressed glass at the stair to No. 1. UVs follow each actual block,
// including the two tight turns in the kiosk. The irregular centre is
// cast against a textured die, surrounded by a polished raised rim.
const pressedGlass= /* glsl */ `
  vec2 glass=xhUV;
  float pixel=max(fwidth(glass.x),fwidth(glass.y));
  float clarity=1.-smoothstep(.077,.61,pixel);
  vec2 o=glass-.5;
  float bevel=max(abs(o.x),abs(o.y));
  float rim=smoothstep(.36,.452,bevel)*(1.-smoothstep(.457,.491,bevel));
  float edge=smoothstep(.409,.499,bevel);
  float glint=clamp(.5+dot(o,vec2(1.,-1.)),0.,1.);
  vec2 face=xcoord*vec2(16.1,19.4);
  float die=xhNoise(face+glass*1.292);
  float ripple=xhNoise(face*2.927+die+3.274*xn.x);
  float wave=die*.663+ripple*.337;
  float light=smoothstep(.586,.866,wave);
  float fres=pow(1.-clamp(abs(dot(xn,xe)),0.,1.),2.7);
  float side=clamp(.314+.572*xn.x+.115*sin(xp.x*.521)+.081*xp.y,0.,1.);
  vec3 reflection=vec3(.233,.29,.349)*(.077+.763*fres)*side;
  diffuseColor.rgb*=1.001+clarity*(.961*(wave-.463)+.551*rim-.323*edge);
  diffuseColor.rgb+=reflection*(.483+wave)+clarity*vec3(.229,.201,.163)*(.483*light+glint*rim);
  xrelief+=clarity*((vec2(die,ripple)-.47)*.637+o*rim*.86);
  float track=abs(xp.y-2.98);
  float amber=exp(-track*.531)*(.244+.431*side+.681*fres);
  xlight=vec3(.664,.194,.036)*amber*(.485+wave+.611*light+.247*glint*rim);
`;

// The two translucent claddings share one metal role. Their pigments
// distinguish warm amber glass from the neutral roof even without UVs.
export const domeOpal= /* glsl */ `
if(diffuseColor.r>2.1*diffuseColor.b) {
  ${pressedGlass}
} else {
  ${fanGlass}
}
`;

// Expanded aluminium on Gate M. Diameters and fold coordinates are in
// metres, so the aperture density follows each rolled panel. As the openings
// approach a pixel, replace the cut-outs with the averaged silver surface.
const expandedSheet = /* glsl */ `
  vec2 textile=xhUV;
  if(textile.y<.01)textile=vec2(abs(xcoord.x),xcoord.y);
  float gauge=textile.x < 0. ? .2764 : .14645;
  vec2 cell=textile/vec2(.101,.052);
  vec2 grid=vec2(cell.x+cell.y,cell.x-cell.y);
  vec2 edge=fwidth(grid);
  float span=max(edge.x,edge.y);
  float sharp=1.-smoothstep(.23,.846,span);
  float opening=max(xhJoint(grid.x,gauge),xhJoint(grid.y,gauge));
  float lip=max(xhJoint(grid.x+.075,.04),xhJoint(grid.y-.062,.036));
  float glint=1.-smoothstep(.27,.61,abs(fract(textile.y/.052+.5)-.5));
  float bend=xhGroove(grid.x,.181)-xhGroove(grid.y,.184);
  float seam=xhJoint(textile.y/1.222,.012);
  if((1.-opening)*sharp>.61)discard;
  float face=clamp(abs(dot(xn,xe)),0.,1.);
  float tone=mix(.928,textile.x < 0. ? .849 : .721,face);
  diffuseColor.rgb*=tone*mix(.86,.56+.392*opening+.45*lip+.086*glint,sharp)*(1.-seam*.179);
  xrelief+=vec2(.081,-.067)*bend*sharp;
  float rise=max(0.,xp.y-(xp.y>16.8?16.83:9.86));
  float blade=abs(abs(textile.x)-.21);
  float spread=1.-smoothstep(.064+.151*rise,.32+.431*rise,blade);
  float fill=.051+.637*exp(-rise*.589)*(.263+1.147*spread);
  fill+=.157*exp(-abs(xp.y-16.824)*1.146)*(.32+spread);
  xlight=vec3(.052,.067,.097)+vec3(1.,.651,.372)*fill*(.79+.21*opening);
`;

// Silver expanded sheets on No. 3 are neutral. No. 1 has two solid,
// warm-toned returns on each louvre, lit from a recessed footlight.
export const gateMMesh= /* glsl */ `
if(diffuseColor.r>1.082*diffuseColor.b){
  float h=xhUV.y;
  float x=abs(xhUV.x-.491);
  float distanceToFoot=abs(xp.y-(xp.y<16.?12.276:17.272));
  if(h<.0001&&x>.489){
    // The far silhouette may drop its UVs.
    h=distanceToFoot*.327;
    x=.334;
  }
  float fan=1.-smoothstep(.062+h,.26+1.59*h,x);
  float light=exp(-distanceToFoot*1.927)*(.229+1.63*fan);
  float grain=xhNoise(xcoord*vec2(101.,1.623));
  diffuseColor.rgb*=.969+.081*grain;
  xlight=vec3(.097,.082,.062)+vec3(1.,.586,.242)*light;
} else {
  ${expandedSheet}
}
`;
