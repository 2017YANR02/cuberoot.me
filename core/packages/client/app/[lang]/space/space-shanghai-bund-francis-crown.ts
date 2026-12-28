import { lettering, localFace, type Plan, type Point } from './space-shanghai-block';
import { arc, cubic, eave, front, half, indexes, pi, rect, ridge, ring, signs, south, type Workshop } from './space-shanghai-bund-francis-kit';

function turret(k:Workshop,side:number) {
  const { m,box,panel,band,shaft }=k;
  const x=side*11.855,z=south-1.237,r=1.613;
  box(m.stone,x,10.266,z,3.659,.271,3.659);
  for(const u of indexes(4)) {
    const a=u*pi/2;
    const f=localFace(x-r*Math.sin(a),z+r*Math.cos(a),a);
    const head=(h:number):Plan=>[[-h,10.757],...arc(0,12.91,h,h,12),[h,10.757]];
    panel(m.wall,f,rect(0,r*2,10.394,3.921),-.241,.241,[head(.666)]);
    band(m.stone,f,head(.659),head(.777),-.024,.151);
    box(m.stone,0,10.703,.037,1.579,.154,.227,f);
    for(const row of indexes(14)) {
      const y=10.836+.193*row;
      const w=2*Math.sqrt(.673**2-Math.max(0,y-12.91)**2);
      m.shade.quad(f(-w/2,y-.048,.019),f(w/2,y-.048,.019),f(w/2,y+.066,-.18),f(-w/2,y+.066,-.18));
      k.stroke(m.stone,f,[-w/2,y-.047],[w/2,y-.047],.035,.021);
    }
    for(const s of signs) box(m.wall,1.273*s,12.323,.073,.437,3.876,.179,f);
  }
  // The surviving bells sit behind timber louvres. The shaft profile
  // returns along the inside of the lip, leaving the mouth open below.
  shaft(m.bronze,x,z,[[.672,11.338],[.741,11.307],[.737,11.403],[.609,11.538],
    [.486,11.805],[.408,12.359],[.343,12.501],[.104,12.572],[.094,13.979]],12);
  shaft(m.iron,x,z,[[.065,12.507],[.059,11.312],[.132,11.232],[.097,11.08],[0,11.053]],8);
  box(m.dark,x,13.921,z,2.981,.224,.317);
  for(const [y,h,d,mat] of [
    [14.213,.176,3.523,m.stone],[14.389,.126,3.678,m.wall],
    [14.515,.092,3.819,m.stone],[14.607,.084,3.853,m.copper],
  ] as const) box(mat,x,y+h/2,z,d,h,d);
  shaft(m.copper,x,z,[[1.836,14.674],[1.34,14.81],[1.083,15.001],[.905,15.362],[.872,15.73],
    [.996,15.807],[1.021,15.914],[.903,15.961],[.759,16.262],[.516,16.441],[.191,16.512],[0,16.531]],4,true);
  shaft(m.bronze,x,z,[[.201,16.41],[.139,16.683],[.202,16.731],[.191,16.85],[.094,17.003],[0,17.214]],8);
  for(const a of signs) for (const b of signs) {
    const u=x+1.48*a,v=z+1.48*b;
    shaft(m.copper,u,v,[[.19,14.671],[.119,14.821],[.171,14.962],[.123,15.061],[0,15.17]],6);
  }
}

function clock(k:Workshop) {
  const { box,m,panel,band,font,g }=k;
  const y=12.866;
  box(m.bronze,0,y,.288,4.208,2.969,.148,front);
  box(m.copper,0,y,.368,4.057,2.834,.031,front);
  panel(m.iron,front,ring(0,y,1.196,32),.349,.139);
  band(m.bronze,front,ring(0,y,1.168,32),ring(0,y,1.106,32),.492,.033,true);
  panel(m.paper,front,ring(0,y,.541,20),.479,.046);
  band(m.gold,front,ring(0,y,.578,24),ring(0,y,.505,24),.524,.028,true);
  // A dark annulus surrounds the small IHS centre in modern photographs.
  // This is a fixed ornament, not a second city time source.
  for(const i of indexes(60)) {
    const t=pi*i/30,ux=Math.cos(t),uy=Math.sin(t);
    const r=i%5?.994:.811;
    k.stroke(m.bronze,front,[r*ux,y+r*uy],[1.075*ux,y+1.075*uy],i%5?.026:.053,.519);
  }
  for(const i of indexes(24)) {
    const t=pi*i/12,r=i%2?.716:.782;
    const polar=(q:number,d:number):Point=>[d*Math.cos(q),y+d*Math.sin(q)];
    panel(m.gold,front,[polar(t-.077,.6),polar(t,r),polar(t+.077,.6)],.521,0);
  }
  lettering(g,front,font,'IHS',[0,y-.014,.553],.749,.298,m.bronze.material,.027);
  box(m.bronze,0,y+.208,.566,.028,.174,.023,front);
  box(m.bronze,0,y+.24,.566,.114,.026,.023,front);
}

function scrolls(k:Workshop,s:number) {
  const { m,panel,band,shaft }=k;
  const mirror=(path:Plan):Plan=>path.map(([x,y])=>[s*x,y]);
  // Exterior outline and the S-shaped raised scroll diverge above the
  // belfry base and rejoin at the top of the clock stage.
  const crown:Plan=[
    ...cubic([4.371,15.711],[4.078,13.805],[5.78,12.768],[7.57,12.67]),
    [7.624,12.457],[8.459,12.457],[8.56,12.164],
    ...cubic([8.61,12.16],[9.845,12.184],[10.081,11.881],[10.191,11.2],5),
  ];
  panel(m.wall,front,mirror([[3.842,10.099],[3.842,15.61],...crown,[10.44,11.1],[10.44,10.099]]),-.443,.614);
  band(m.stone,front,mirror(crown),mirror(crown.map(([u,h])=>[u+.041,h+.145])),.102,.177);
  const stem=(d:number):Plan=>mirror([
    ...cubic([4.288+d,15.676],[4.022+d,13.487],[6.633+d,12.807],[6.398+d,11.456],11),
    ...indexes(19).map((i):Point=>{
      const t=-.371-i*.523,r=.872+d-i*.0452;
      return [5.566+r*Math.cos(t),11.731+r*Math.sin(t)];
    }),
  ]);
  band(m.wall,front,stem(-.037),stem(.107),.142,.304);
  band(m.stone,front,stem(.122),stem(.21),.166,.208);
  band(m.stone,front,stem(-.026),stem(.012),.424,.055);
  for (const [x,y,scale] of [[7.823,12.492,.83],[3.242,16.347,1]]) {
    k.box(m.stone,s*x,y+.093,.02,.725*scale,.213,.822,front);
    const profile:Plan=[[.327,0],[.184,.19],[.21,.297],[.258,.335],[.235,.451],[.133,.621],
      [.191,.699],[.159,.787],[.107,.873],[0,1.061]];
    shaft(m.stone,x*s,south+.068,profile.map(([r,h])=>[r*scale,y+.189+h*scale]),8);
  }
}

export function crown(k:Workshop) {
  const { box,panel,m,band }=k;
  // Fill the gable facing the attic, including the parts concealed by
  // the pilasters. Close the triangular end of the main roof separately.
  box(m.wall,0,12.816,-.123,8.412,5.607,.741,front);
  for(const s of signs) {
    box(m.stone,s*3.416,12.881,.307,.769,5.169,.246,front);
    box(m.wall,s*3.416,12.855,.435,.526,4.866,.096,front);
    box(m.stone,s*3.416,15.336,.316,.932,.247,.569,front);
    scrolls(k,s);
    turret(k,s);
  }
  for(const [y,h,d,w,mat] of [[15.358,.223,.969,8.92,m.stone],[15.581,.221,1.147,9.356,m.wall],
    [15.802,.285,1.331,9.871,m.wall],[16.087,.154,1.493,10.213,m.stone],
    [16.241,.103,1.538,10.471,m.stone]] as const)
    box(mat,0,y+h/2,.022,w,h,d,front);
  const flank:Plan=[
    [3.81,16.337],[3.024,16.52],[2.786,16.881],
    ...cubic([2.607,16.96],[2.201,17.147],[1.992,17.591],[1.935,17.983],5),
    [2.061,18.092],[1.856,18.224],
    ...cubic([1.803,18.234],[1.712,18.649],[1.529,19.024],[1.152,19.167],5),
    [1.214,19.346],[1.063,19.468],[1.041,19.738],[.761,19.858],
    ...cubic([.695,19.933],[.518,20.31],[.387,20.54],[0,20.54],5),
  ];
  const pediment=[...flank,...flank.slice(0,-1).reverse().map(([x,y]):Point=>[-x,y])];
  panel(m.wall,front,pediment,-.364,.645);
  band(m.stone,front,pediment,pediment.map(([x,y])=>[x*1.045,y+.11]),-.033,.454);
  const inscribed:Plan=[[-.663,16.375],[.663,16.375],[.663,19.285],[.46,19.574],[0,19.673],[-.46,19.574],[-.663,19.285]];
  panel(m.iron,front,inscribed,.271,.109);
  panel(m.stone,front,inscribed.map(([x,y])=>[x*.883,18+(y-18)*.942]),.376,.091);
  // Iron cross, approximately four metres overall, with pierced terminals.
  box(m.iron,0,22.376,.01,.178,3.923,.19,front);
  box(m.iron,0,22.965,.011,2.74,.177,.21,front);
  for(const s of signs) box(m.iron,s*1.284,22.965,.017,.11,.353,.265,front);
  box(m.iron,0,24.246,.022,.348,.108,.256,front);
  for(const y of [20.839,21.664,22.432,23.621]) box(m.bronze,0,y,.018,.243,.056,.236,front);
  for(const x of [-.831,-.428,.428,.831]) box(m.bronze,x,22.967,.026,.048,.224,.252,front);
  clock(k);
  k.panel(m.wall,front,[[-half,eave-.037],[0,ridge-.037],[half,eave-.037]],-.783,.471);
}
