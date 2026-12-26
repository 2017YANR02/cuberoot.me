// Ground-only indirect light in surveyed metres. These footprints are
// intentionally soft. No per-pixel loops or extra point lights in the city.
export function fixtureLight({W,H,k,ox,oz},lamps) {
  const field=new Float32Array(W*H);
  function footprint(x,z,r,apply) {
    const startX=Math.max(0,Math.floor((x-r+ox)*k)),startZ=Math.max(0,Math.floor((z-r+oz)*k));
    const endX=Math.min(W-1,Math.ceil((x+r+ox)*k)),endZ=Math.min(H-1,Math.ceil((z+r+oz)*k));
    for(let row=startZ;row<=endZ;row++){
      const dz=(row+.5)/k-oz-z;
      for(let col=startX;col<=endX;col++) {
        const dx=(col+.5)/k-ox-x;
        field[row*W+col]+=apply(dx,dz);
      }
    }
  }
  function lamp(x,z,r,power) {
    const a=r*r;
    footprint(x,z,r,(u,v)=>{
      const t=Math.max(0,1-(u*u+v*v)/a);
      return power*t*t*t;
    });
  }
  // Wash the paving along a glazed storefront. Clamping at each end rounds
  // the two caps, with no discontinuity where the warm light fades out.
  function wash(x,z,tx,tz,r,power) {
    const dx=tx-x,dz=tz-z,d=dx*dx+dz*dz;
    footprint((x+tx)/2,(z+tz)/2,Math.sqrt(d)/2+r,(u,v)=>{
      const f=Math.max(-.5,Math.min(.5,(u*dx+v*dz)/d));
      const t=Math.max(0,1-((u-dx*f)**2+(v-dz*f)**2)/(r*r));
      return power*t*t*t;
    });
  }
  for(const [x,z,y] of lamps) {
    lamp(x,z,y*1.55+.82,y>7?.342:.256);
    lamp(x,z,y*.865,.091);
  }
  // Warm reflected light follows the varying orientation of the western
  // shopfronts. The avenue and the middle of the plaza remain unlit.
  for (const edge of [
    [-277.6,343.12,-275.6,356.73],[-148.85,373.27,-141.72,379.18],
    [-168.27,292.91,-160.174,296.746],[-209.3,375.8,-167.4,378.7],
    [-353.64,413.08,-340.2,434.06],[-219.07,428.62,-219.67,438.8],
    [-249.61,462.38,-208.33,461.87],[-190.48,462.23,-169.33,462.98],
    [-244.73,74.58,-304.29,86.3],[-304.29,86.3,-359.52,81.43],
    [-372.66,105.1,-299.4,99.46],[-299.4,99.46,-254.94,98.8],
    [-497.3,168.76,-505.4,177.12],[-480.1,217.64,-483.7,232.34],
  ]) wash(...edge,8.46,.442);
  for(const [x,z] of [[-143.71,462.8],[-142,477.21],[-486.87,173.5],[-378,446.79],[-369,453.21],
    [-354.6,424.8],[-221,434.5],[-279,350.9],[-239.9,145.67],[-286.07,105.22]])lamp(x,z,7.16,.376);
  // The Dome's entrance flares from its circular facade onto the steps.
  footprint(89.65,202.55,69,(x,z)=>{
    const a=Math.atan2(x,z),r=Math.hypot(x,z);
    const sector=Math.max(0,Math.min(1,(.64-Math.abs(a+.0562))/.37));
    const halo=.129*Math.exp(-Math.abs(r-44)*.364);
    return halo+sector*.646*Math.exp(-Math.max(0,r-46.4)*.16)*Math.max(0,Math.min(1,(r-40.8)/1.94));
  });
  for(let i=0;i<6;i++)for(let j=0;j<2;j++){
    const x=i*8.054,z=j*7.046,a=-.144;
    lamp(88.633+x*Math.cos(a)-z*Math.sin(a),116.364+x*Math.sin(a)+z*Math.cos(a),4.131,.274);
  }
  for(const [x,z] of [[37.67,160.55],[55.68,251.68],[65.11,117.93],[139.676,103.21],[123.486,262.43],[74.159,100.591],[146.198,238.424]])
    lamp(x,z,7.85,.366);
  for(const line of [
    [99,321,109,311],[109,311,136,304],[166.8,311,166.8,353],
    [116,363,152,362],[152,362,163,389],[163,389,160,427],
    [160,353,160,365],[90,360,105,354],
  ])wash(...line,10.67,.476);
  wash(179.66,16.59,190.87,60.17,6.093,.264);
  wash(173.1,-85.9,193.4,-90.22,7.884,.279);
  const foyer=[[161,178],[170,197],[168,232],[189,231],[214,239],[247,224],[239,202],[237,169]];
  for(let i=1;i<foyer.length;i++)wash(...foyer[i-1],...foyer[i],8.2,.462);
  for(const [x,z,w,d] of [
    [198.3,322.8,19.4,23.3],[199.1,352.6,23.4,16.8],[220.6,315.8,12.2,17.1],
    [225.2,334.1,15.3,12.9],[228.2,354.4,18.2,19.8],[195.1,388.2,22,27.5],
    [192.7,415.6,19.8,18.3],[224.7,385.5,18.8,18.8],[219.2,405.6,11.5,13.2],[220,424.3,18.9,16]
  ]) {
    const c=Math.cos(.11),s=Math.sin(.11);
    const at=(u,v)=>[x+(c*u*w-s*v*d)/2,z+(s*u*w+c*v*d)/2];
    for(const side of [-1,1]){
      wash(...at(side,-1),...at(side,1),6.49,side>0?.596:.366);
      wash(...at(-1,side),...at(1,side),5.989,.319);
    }
  }
  for(const [x,z] of [[193.28,279.3],[215.62,276.5],[232.58,274.38],[252.36,276.89]])lamp(x,z,6.16,.421);
  for(let i=0;i<4;i++)lamp(275.63+i*5.49,48.34+i*29.48,6.16,.458);
  for(let i=0;i<8;i++){
    const z=202.09+27.96*i;
    lamp(302.22+.026*(z-194.14),z,6.99,.481);
  }
  return field;
}
