// Local analytic reflection for the little polished castings. Project the
// reflected ray back onto the cylindrical glazing or the underside of the
// skylight. This avoids another cube map or a view render per sculpture.
export const rotundaReflection = `
  vec3 rotRay=reflect(normalize(kerbP-vec3(cameraPosition.x+215.336,cameraPosition.y+.65,cameraPosition.z-2000.412)),normalize(kerbN));
  vec2 rotDir=rotRay.xz;
  float rotLen=max(.00001,dot(rotDir,rotDir));
  float rotAlong=dot(kerbP.xz,rotDir);
  float rotT=(sqrt(max(.00001,rotAlong*rotAlong+(96.-dot(kerbP.xz,kerbP.xz))*rotLen))-rotAlong)/rotLen;
  vec3 rotPoint=kerbP+rotRay*rotT;
  float rotAngle=atan(rotPoint.z,rotPoint.x+.00001);
  float rotH=rotPoint.y;
  float rotBays=rotAngle*32./6.28319;
  float rotPost=kerbJoint(rotBays,.049);
  float rotPillar=kerbJoint((rotBays-1.89)*.25,.051);
  vec3 rotDay=mix(vec3(.263,.392,.219),vec3(.838,1.06,1.32),smoothstep(1.69,3.71,rotH));
  vec3 rotOutside=mix(rotDay,vec3(.014,.021,.036),cityNight);
  vec3 rotWall=mix(rotOutside,vec3(.046,.031,.017),max(rotPost,kerbJoint(rotH/3.45,.049)));
  rotWall=mix(rotWall,vec3(.91,.764,.548),rotPillar*.881);
  rotWall*=mix(1.,.1,smoothstep(.04,.11,cos(rotAngle-3.86)-.8));
  float rotSign=rotRay.y<0.?-1.:1.;
  float rotY=rotSign<0.?.3:6.19;
  vec2 rotXZ=kerbP.xz+(rotY-kerbP.y)*rotDir*rotSign/max(.001,abs(rotRay.y));
  float rotRadius=length(rotXZ);
  float rotAz=atan(rotXZ.y,rotXZ.x+.00001);
  vec3 rotMarble=mix(vec3(.409,.261,.123),vec3(.835,.707,.505),kerbJoint(rotAz*24./6.28319,.21));
  float rotFrame=max(kerbJoint((rotAz-.7702)*30./6.28319,.051),kerbJoint(rotRadius/1.346,.043));
  vec3 rotDome=mix(vec3(2.61,2.72,2.83),vec3(2.22,1.427,.781),cityNight)*(1.-.843*rotFrame);
  rotDome=mix(rotDome,vec3(.516,.381,.217),smoothstep(6.8,7.03,rotRadius));
  vec3 rotEnv=mix(rotWall,rotMarble,1.-smoothstep(.11,.46,rotH));
  rotEnv=mix(rotEnv,rotDome,smoothstep(4.2,4.49,rotH));
  rotEnv*=.92-.46*exp(-max(0.,kerbP.y-.34)*3.3);
  outgoingLight=mix(outgoingLight,rotEnv,.932);
`;
