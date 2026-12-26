import { fieldAngle, fieldOrigin, pad, ringDashes, ringLightRadius, rotorStand, rotorYaw, towerAngle, towerOrigin } from './space-xuhui-airfield-layout';

function localFrame(angle:number) {
  const c=Math.cos(angle).toFixed(7),s=Math.sin(angle);
  return `mat2(${c},${(-s).toFixed(7)},${s.toFixed(7)},${c})`;
}

// The helipad is skew to both the tanks and the riverside tower. Position
// the construction joints and the wall slips in their own metre grids. This
// branch shares the existing ground shader and does not add a texture fetch.
export const airfieldSurface= /* glsl */ `
if(xhRole<6.5) {
  vec2 qa=${localFrame(fieldAngle)}*(xp.xz-vec2(${fieldOrigin[0]},${fieldOrigin[1]}));
  float course=qa.x/5.86;
  float seam=xhJoint(course,.0027);
  float patchTone=xhHash(vec2(floor(course),0.));
  float aggregate=xhNoise(qa*vec2(52.,38.));
  float trail=xhNoise(qa*vec2(2.71,.295));
  float repair=smoothstep(.69,.732,xhNoise(qa*.142)+.037*mottle);
  float use=1.-smoothstep(1.7,3.7,abs(qa.x-10.54));
  diffuseColor.rgb*=.785+.125*patchTone+.19*mottle+.24*detail-.16*seam-.124*repair;
  diffuseColor.rgb*=1.+.11*xfade*(aggregate-.5)+(.089+use*.15)*(trail-.475);
  xrelief=vec2(aggregate-.5+detail,mottle-.5)*.096*xfade;
  // The diffuse bake covers the fuselage. Add only the sub-texel
  // contact at each skid, even if directional shadows are disabled.
  vec2 heli=qa-vec2(${rotorStand[0]},${rotorStand[1]});
  if(dot(heli,heli)<31.) {
    vec2 body=${localFrame(rotorYaw)}*heli;
    vec2 footprint=abs(vec2(body.x-.175,abs(body.y)-1.139));
    float skid=(1.-smoothstep(.024,.194,footprint.y))*(1.-smoothstep(1.652,2.152,footprint.x));
    diffuseColor.rgb*=1.-skid*.361;
  }
  xlight=diffuseColor.rgb*vec3(.056,.067,.087);
  if(cityNight>.01) {
    // Only evaluate the green edge-light spill inside the marked annulus.
    vec2 disk=qa-vec2(${pad[0]},${pad[1]});
    float radial=length(disk);
    float edge=radial-${ringLightRadius};
    if(abs(edge)<2.58&&disk.x>-.814*radial) {
      float sector=atan(disk.x,disk.y)-${fieldAngle};
      float u=fract(sector*${(ringDashes/(6*Math.PI)).toFixed(7)}+.5)-.5;
      float tangent=u*${(ringLightRadius*6*Math.PI/ringDashes).toFixed(7)};
      xlight+=vec3(.026,.318,.179)*exp(-2.69*(tangent*tangent+edge*edge));
    }
  }
} else {
  vec2 qt=${localFrame(towerAngle)}*(xp.xz-vec2(${towerOrigin[0]},${towerOrigin[1]}));
  float along=abs(xn.x)>abs(xn.z)?qt.y:qt.x;
  vec2 grid=vec2(along,xp.y+.34)/vec2(.298,.081);
  grid.x+=.5*mod(floor(grid.y),2.);
  float grout=max(xhJoint(grid.x,.006),xhJoint(grid.y,.019));
  float tint=xhHash(floor(grid));
  float drip=xhNoise(vec2(34.*along+.14*xp.y,.125*xp.y));
  float run=xhNoise(vec2(12.64*along,.52*xp.y));
  float fade=smoothstep(.57,.83,drip*.4+run*.6);
  float bloom=1.-smoothstep(-.44,.68+mottle,xp.y);
  diffuseColor.rgb*=.84+.171*mottle+.097*detail+.127*tint+.187*grout;
  diffuseColor.rgb*=1.-.137*bloom-.22*fade;
  xrelief=vec2(xhGroove(grid.x,.018),xhGroove(grid.y,.028))*.091;
  float front=smoothstep(11.,13.91,qt.y);
  float plaque=1.-smoothstep(.42,1.967,abs(qt.x-17.54));
  float uplight=plaque*smoothstep(3.,7.711,xp.y)*front;
  float lobby=(1.-smoothstep(2.63,4.628,abs(qt.x-6.674)))*(1.-smoothstep(.34,2.815,abs(xp.y-3.189)))*front;
  xlight=diffuseColor.rgb*(vec3(.112,.081,.061)+vec3(.261,.217,.143)*(uplight+.718*lobby));
}
`;
