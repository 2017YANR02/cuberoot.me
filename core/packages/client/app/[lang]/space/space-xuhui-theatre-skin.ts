// The river district shares the ground program and its ambient-light map.
// Registered spray and basin roles describe the non-walkable surfaces.
// The dry finishes follow the theatre, square and shopfronts in site metres.
export const gateSurface= /* glsl */ `
vec2 qg=mat2(.993956,-.109778,.109778,.993956)*(xp.xz-vec2(191.95,303.93));
vec2 stone=vec2(abs(xn.x)>abs(xn.z)?qg.y:qg.x,xp.y+.34);
if(xhRole>8.5&&xhRole<9.5){
  // The spray is one opaque tube and a few detached droplets per jet.
  // Vary the streaks along the time coordinate, not with camera distance.
  float travel=(xhUV.x-mod(xhWind.x,180.))*19.72;
  float fizz=xhNoise(vec2(travel*1.7,xhUV.y*9.745));
  float halo=pow(1.-clamp(abs(dot(xe,xn)),0.,1.),1.89);
  float curl=smoothstep(.22,.713,.52*fizz+.44*xhNoise(vec2(travel,2.97*xhUV.y))+.27*halo);
  float sparkle=xhNoise(vec2(travel*5.3+fizz,14.41*xhUV.y));
  float breakUp=smoothstep(.43,.723,sparkle)*smoothstep(.096,.49,xhUV.x);
  diffuseColor.rgb=mix(vec3(.086,.134,.169),vec3(.956,.99,.992),curl);
  diffuseColor.rgb+=breakUp*.331;
  xlight+=vec3(.409,.728,.927)*(.246+curl+.334*breakUp);
  xrelief=vec2(fizz-.5,curl-.4)*.468;
}else if(xhRole>9.5&&xp.z<411.){
  // Quiet channel behind the wave wharf. At night the shore lamps are
  // narrow warm streaks. The reflected reeds soften the inner bank.
  float t=xhWind.x*(.42+.41*xhWind.y);
  vec2 drift=vec2(.27*t,-t);
  float r=xhNoise(xp.xz*vec2(4.,19.3)+drift)-.5;
  float q=xhNoise(xp.xz*vec2(9.8,31.4)-drift*.52)-.5;
  float edge=abs(xp.x-(289.277+.02602*(xp.z-194.14)));
  float grazing=pow(1.-clamp(abs(xe.y),0.,1.),3.);
  float shine=exp(-.317*edge);
  diffuseColor.rgb=mix(vec3(.043,.069,.058),vec3(.156,.195,.221),grazing*.87+.225);
  diffuseColor.rgb*=.914+.314*r+.148*q-.348*shine;
  xlight+=vec3(.198,.138,.063)*shine*(.784+.447*r+.383*q);
  xrelief=vec2(r,q)*(.087+.063*xhWind.y);
}else if(xp.z>411.&&xp.x>234.){
  // The shipyard bents are spaced along the slipway. Reuse that spacing
  // for the uplight falloff, pool-edge lamps and their broken reflections.
  vec2 dock=mat2(.95474,-.29743,.29743,.95474)*(xp.xz-vec2(245.383,437.669));
  float u=dock.x;
  float v=abs(dock.y);
  if(xhRole>9.5){
    vec2 wind=vec2(.362,-.944)*xhWind.x*(.5+.634*xhWind.y);
    float drift=xhNoise(dock*vec2(12.1,42.3)+wind)-.5;
    float ripple=xhNoise(dock*vec2(2.98,17.7)-wind*.578)-.5;
    float angle=pow(1.-clamp(abs(xe.y),0.,1.),3.);
    float beam=abs(fract(u*.17308+.31*drift)-.5);
    float curtain=smoothstep(.32,.49,beam)*(.4+.6*mottle);
    float sideLight=exp(-abs(v-11.89)*.553);
    float rearLight=exp(-max(0.,u-15.812)*.122);
    float slat=xhJoint((u+.084*mottle+ripple*.374)/1.41,.069);
    float rear=xhJoint((dock.y+.192*mottle+ripple*.639+.19*drift)/1.484,.106);
    diffuseColor.rgb=mix(vec3(.026,.046,.051),vec3(.187,.222,.233),angle);
    diffuseColor.rgb*=(.967+.321*ripple+.166*drift-.44*curtain);
    float broken=sideLight*(.141+slat)+rearLight*(.064+1.86*rear);
    xlight=vec3(.86,.689,.453)*(broken+.049*curtain)*(.233+mottle+drift*.237);
    xrelief=vec2(drift,ripple)*.095;
  }else{
    float spot=exp(-abs(v-15.523)*.51-1.05*abs(fract(u*.17308+.5)-.5));
    float lamp=exp(-abs(v-11.96)*.797)+exp(-abs(u-15.771)*.596);
    float base=exp(-max(0.,xp.y-.522)*.658);
    vec2 tile=xcoord/vec2(1.227,.611);
    float gap=max(xhJoint(tile.x,.006),xhJoint(tile.y,.009));
    diffuseColor.rgb*=.941+.132*mottle+.088*detail-.23*gap;
    xlight+=vec3(.989,.66,.373)*(spot*(.529*base+.07)+.104*lamp*base);
  }
}else if(xp.z<243.){
  // Return the warm slatted foyer through a recessed second glazing plane.
  // All the projecting fins and their seams on the shell are real meshes.
  if(diffuseColor.r>1.73*diffuseColor.g){
    float vertical=dot(xp.xz,abs(xn.x)>abs(xn.z)?vec2(0.,1.):vec2(1.,0.));
    float stripe=xhJoint(vertical/.112,.081);
    float bay=xhHash(vec2(floor(vertical/.573),.36));
    float pendant=exp(-abs(xp.y-4.19)*4.3);
    float amber=exp(-abs(fract(vertical/5.18)-.5)*7.5);
    float cove=.703+.179*bay+.168*mottle-.469*stripe;
    diffuseColor.rgb*=cove;
    xlight+=vec3(.698,.362,.155)*cove*(.41+1.35*pendant+.566*amber);
    xrelief.x=xhGroove(vertical/.112,.113)*.119;
  }else{
    float wash=xhNoise(xcoord*vec2(7.546,.284));
    float grain=xhNoise(xcoord*vec2(67.,44.));
    float foot=1.-smoothstep(.01,1.337+.532*mottle,xp.y+.34);
    float pores=smoothstep(.752,.931,grain+.132*mottle)*xfade;
    diffuseColor.rgb*=.926+.063*mottle+.081*wash+.077*detail-.094*pores;
    diffuseColor.rgb*=1.-foot*(.272-.074*mottle);
    xrelief=vec2(detail,grain-.5)*.067*xfade;
    float side=1.-smoothstep(-.74,.71,xn.y);
    float soffit=exp(-abs(xp.y-5.72)*.316);
    xlight+=diffuseColor.rgb*vec3(.394,.313,.178)*(side*.296+soffit*.39);
  }
}else if(xp.z<279.){
  // Wet granite surrounding a flush fountain. Broken puddles catch the
  // sky between the dark bands without allocating a second river probe.
  float ringZ=xp.z+xp.x*.125;
  vec2 p=vec2(xp.x,ringZ);
  vec2 grid=p/vec2(1.22,.6096);
  float joint=max(xhJoint(grid.x,.0042),xhJoint(grid.y,.009));
  float shade=xhHash(floor(grid));
  float damp=smoothstep(.416,.808,xhNoise(p*.165)+.139*mottle+.072*xhNoise(p*.816));
  float dryEdge=min(min(xp.x-186.54,251.24-xp.x),min(ringZ-276.56,300.89-ringZ));
  damp*=smoothstep(.16,3.46,dryEdge);
  float sky=pow(1.-clamp(abs(xe.y),0.,1.),3.);
  float dark=1.-smoothstep(.26,.291,abs(mod(ringZ-278.221+1.5,3.)-1.5));
  diffuseColor.rgb=mix(vec3(.431,.428,.397),vec3(.051,.089,.126),damp);
  diffuseColor.rgb*=(.713+.362*shade+.214*mottle-.46*joint)*(1.-.813*dark);
  diffuseColor.rgb+=damp*sky*vec3(.065,.102,.142);
  xlight+=vec3(.074,.097,.123)*damp*(.311+.519*sky)+vec3(.172,.147,.127)*dark*damp;
  vec2 mouth=(p-vec2(188.74,278.221))/vec2(5.458,3.);
  vec2 cell=floor(mouth+.5);
  float activeJet=1.-step(.5,mod(cell.x+2.*cell.y-mod(cell.y,2.),5.));
  vec2 delta=(mouth-cell)*vec2(5.458,3.);
  float radius=length(delta);
  float rings=sin(radius*34.65-xhWind.x*12.73);
  float film=activeJet*exp(-radius*1.91)*rings;
  deckFilm=damp*(.758-.361*joint);
  xrelief=vec2(detail,mottle-.5)*.052+delta*film*.382;
  xlight+=vec3(.036,.116,.156)*exp(-radius*2.86)*(.949+.863*film);
}else if(diffuseColor.b>diffuseColor.g*1.108&&diffuseColor.b>diffuseColor.r*1.39){
  // Store glass. Layer warm recessed window bays and a cool reflection
  // so the first-floor shop windows read differently to the upper offices.
  float span=stone.x+.43*dot(xe,abs(xn.x)>.96?vec3(0.,0.,1.):vec3(1.,0.,0.));
  float bay=floor(span/3.575);
  float glow=xhHash(vec2(bay,4.));
  float storeDivider=xhJoint(span/1.788,.021);
  float dist=abs(fract(span/3.575)-.5);
  float blind=1.-smoothstep(.126,.324,dist+.039*xhNoise(stone*6.5));
  float goods=xhNoise(stone*vec2(4.22,.843));
  float warm=(.28+.684*glow)*(.198+.61*blind+.163*goods);
  float strip=1.-smoothstep(.017,.081,abs(stone.y-3.74));
  float facing=pow(1.-clamp(abs(dot(xn,xe)),0.,1.),2.);
  float edge=xhNoise(vec2(span*.326,1.34));
  vec3 reflection=mix(vec3(.051,.068,.071),vec3(.255,.378,.421),
    smoothstep(2.3,4.24,stone.y+edge*1.854));
  diffuseColor.rgb=mix(vec3(.438,.26,.123)*warm,reflection,.286+.529*facing)*(1.-.437*storeDivider);
  diffuseColor.rgb+=vec3(.044,.031,.023)*strip;
  xlight+=vec3(.882,.562,.254)*warm*(.583+.589*strip)*(1.-.67*storeDivider);
}else if(diffuseColor.r>diffuseColor.g*1.65){
  // Vein-cut red travertine on the upper cantilevers.
  vec2 row=stone/vec2(1.32,.486);
  float joint=max(xhJoint(row.x,.0031),xhJoint(row.y,.007));
  float mineral=xhHash(floor(row));
  float ripple=xhNoise(stone*.91)+.4*xhNoise(stone*3.18);
  vec2 strata=stone*vec2(1.11,21.86)+.629*ripple+71.*mineral;
  float vein=xhNoise(strata)*.62+xhNoise(strata*3.42)*.38;
  float pore=smoothstep(.68,.81,xhNoise(strata*vec2(26.,1.19)));
  diffuseColor.rgb*=.643+.274*mineral+.361*vein+.121*mottle-.083*pore*xfade;
  diffuseColor.rgb+=vec3(.105,.076,.049)*smoothstep(.673,.82,vein);
  diffuseColor.rgb*=1.-.313*joint;
  xrelief=vec2(xhGroove(row.x,.008),xhGroove(row.y,.012))*.12+vec2(detail,vein-.5)*.078;
}else if(diffuseColor.g>diffuseColor.r*1.28){
  // Veined green stone facing on the continuous podium and bridges.
  vec2 plate=stone/vec2(1.494,.726);
  float joint=max(xhJoint(plate.x,.0039),xhJoint(plate.y,.006));
  float fleck=xhHash(floor(plate));
  vec2 g=stone+fleck*37.;
  float crack=xhNoise(g*1.42+1.17*mottle)+.31*xhNoise(g*3.45);
  float paleness=1.-smoothstep(.006,.056,abs(crack-.729));
  diffuseColor.rgb*=.571+.462*crack+.329*fleck+.121*detail-.465*joint;
  diffuseColor.rgb+=paleness*vec3(.029,.036,.036)+vec3(.008)*mottle;
  xrelief=vec2(xhGroove(plate.x,.005),xhGroove(plate.y,.011))*.16;
}else if(abs(xn.y)<.67){
  // Square-screen block. A deeper, slightly offset reveal picks up the
  // edge light. Distant pixels converge on the average open area.
  vec2 block=stone/vec2(.173,.173);
  vec2 edge=abs(fract(block)-.5);
  vec2 aa=max(fwidth(block),vec2(.005));
  vec2 opening=1.-smoothstep(.267-aa*.49,.267+aa*.49,edge);
  vec2 loss=smoothstep(.45,1.14,aa);
  opening=mix(opening,vec2(.534),loss);
  float depth=opening.x*opening.y;
  float lip=clamp((.267-max(edge.x,edge.y))*9.,0.,1.);
  vec3 stoneColor=diffuseColor.rgb*(.828+.217*mottle+.056*detail);
  diffuseColor.rgb=mix(stoneColor,vec3(.041,.048,.048)*(.61+lip),depth);
  xrelief=vec2(xhGroove(block.x-.25,.066),xhGroove(block.y-.25,.066))*.109*xfade;
  xlight+=vec3(.124,.079,.042)*depth*(.3+.7*xhNoise(stone*.475));
}
xlight+=diffuseColor.rgb*vec3(.149,.118,.095);
`;
