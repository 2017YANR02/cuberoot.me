// Original, static screensaver for one of the two bedrooms. Coordinates are
// in panel heights, with the origin at the centre of the lower bezel. The
// other screen keeps just the glass and its broad reflected window light.
export const riverPanorama = /* glsl */ `
float rrSilhouette(float edge, float w) {
  return 1.-smoothstep(-w,w,edge);
}
vec3 rrRiver(vec2 uv) {
  float u=uv.x, h=uv.y-.23;
  float w=max(fwidth(uv.x)+fwidth(uv.y),.0012)*.67;
  float water=rrSilhouette(h,w);
  float ripple=rrNoise(uv*vec2(42.,248.))-.5;
  u+=water*(.016+.19*abs(h))*ripple;
  h=abs(h);
  float v=h+.23;
  vec3 sky=mix(vec3(.88,.51,.24),vec3(.091,.236,.305),smoothstep(.16,.84,v));
  float cloud=rrFlow(vec2(2.4*u,v*13.));
  sky*=.78+.24*cloud;
  float radius=length(vec2(u-.549,v-.691));
  sky+=vec3(.32,.164,.061)*exp(-7.*radius);
  sky=mix(sky,vec3(1.5,1.04,.62),rrSilhouette(radius-.081,w));

  // Oriental Pearl, Jin Mao, SWFC and the turning profile of Shanghai Tower.
  float pearl=abs(u+.36);
  float tower=max(pearl-(.004+.013*(1.-smoothstep(.0,.6,h))),h-.615);
  tower=min(tower,max(abs(pearl-.046+.129*h)-.006,h-.334));
  tower=min(tower,max(pearl-.0019,h-.717));
  tower=min(tower,length(vec2(pearl,h-.367))-.048);
  tower=min(tower,length(vec2(pearl,h-.162))-.061);
  tower=min(tower,length(vec2(pearl,h-.478))-.022);
  float steps=floor(51.*h);
  float jin=max(abs(u+.067)-max(.0032,.056-.0019*steps),h-.535);
  float swfc=max(abs(u-.048)-(.053-.042*h),h-.564);
  swfc=max(swfc,-max(abs(u-.048)-(.014+.052*(h-.48)),abs(h-.519)-.021));
  float twist=max(abs(u-.184-.018*sin(h*7.))-(.057-.025*h),h-.687-u*.086);
  float edge=min(min(tower,jin),min(swfc,twist));
  float back=floor((u+.15)*31.);
  float front=floor(u*23.);
  float distant=.071+.158*rrHash(vec2(back,2.));
  float nearHeight=.031+.137*rrHash(vec2(front,3.));
  sky=mix(sky,vec3(.24,.269,.26),rrSilhouette(h-distant,w));
  vec3 stone=mix(vec3(.038,.079,.10),vec3(.091,.149,.16),smoothstep(.11,.65,h));
  float floors=rrLine(104.*h,.066);
  stone+=vec3(.81,.394,.156)*floors*(.34+.66*rrNoise(vec2(67.*u,23.*h)));
  sky=mix(sky,stone,rrSilhouette(edge,w));
  sky=mix(sky,vec3(.026,.046,.06),rrSilhouette(h-nearHeight,w));
  float port=rrLine(131.*u,.14)*rrLine(89.*h,.17)*smoothstep(.51,.78,rrNoise(vec2(u*128.,h*101.)));
  sky+=vec3(.95,.48,.19)*(port*rrSilhouette(h-nearHeight,w)+.74*rrSilhouette(h-.006,w));
  vec3 river=vec3(.032,.081,.106)+.51*sky*(.81+ripple)+.13*ripple;
  river+=vec3(.93,.467,.162)*exp(-14.*abs(u-.549))*(.34+ripple);
  return mix(sky,river,water);
}
`;
