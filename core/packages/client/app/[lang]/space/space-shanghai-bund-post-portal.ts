import { length, planPoint, type Plan } from './space-shanghai-block';
import { pavement, signs, threshold, turn, type PostOffice } from './space-shanghai-bund-post-kit';

// Five exterior risers lead to the pair of studded doors. Model the leaves
// against the reveals, leaving a through opening.
export function postalPortal(k: PostOffice) {
  const {g,door:f,box,m,sheet,disc,bead,caption,relief}=k;
  const width=length(k.ring[6],k.ring[0]);
  // Extend the landing to the street. The first exterior walk sample must
  // have a real supporting surface even when the road chunk is unloaded.
  const apron:Plan=[[-7.449,-.027],[6.27,-.027],[6.28,3.788],[2.141,5.047],
    [-2.436,4.658],[-7.423,2.066]];
  g.extrude({points:apron.map(([x,z])=>planPoint(f,x,z))},0,pavement,m.granite);
  const r=2.418, spring=7.025, halfDoor=1.711;
  const span=(x1: number,x2: number,lo: number,hi: number,z: number,d: number,mat=m.stone) =>
    box(f,(x1+x2)/2,(lo+hi)/2,z,x2-x1,hi-lo,d,mat);
  for (let i=0;i<5;i++) {
    const y=pavement+(threshold-pavement)*(i+1)/5;
    box(f,0,(y+pavement-.03)/2,.17+(4-i)*.314,3.465,y-pavement+.03,.318,m.granite);
    box(f,0,y-.027,.324+(4-i)*.314,3.469,.051,.043,m.light);
  }
  for (const s of signs) {
    const sx=width/2;
    span(s<0?-sx:halfDoor,s<0?-halfDoor:sx,.12,spring,-.421,.834);
    span(s<0?-sx:r,s<0?-r:sx,spring-.01,10.87,-.418,.831);
    for(let j=0;j<12;j++) {
      const y=2.208+.722*j;
      const end=y<6.861?3.413:y<9.729?r+.42:0;
      if(end) sheet(f,s*(sx+end)/2,y,.012,sx-end,.05,m.granite);
    }
    // Quoin and the coupled piers around the lateral lights.
    box(f,s*(sx-.511),8.056,.098,1.064,15.746,.38,m.stone);
    for(let n=0;n<21;n++) sheet(f,s*(sx-.504),1.995+n*.662,.293,1.061,.053,m.granite);
    box(f,s*4.026,1.004,.14,3.512,1.652,.66,m.granite);
    box(f,s*2.69,1.051,.284,1.978,1.762,.886,m.stone);
    box(f,s*2.785,1.989,.328,2.166,.221,.916,m.light);
    sheet(f,s*2.762,3.951,.034,1.617,4.311,m.aqua);
    for(let j=-2;j<=2;j++) {
      const y=3.958+j*.641;
      g.beam(f(s*3.385,y,.078),f(s*2.056,y+.624,.078),.049,m.metal);
      g.beam(f(s*3.385,y+.624,.078),f(s*2.056,y,.078),.049,m.metal);
    }
    for(const x of [1.996,3.508]) {
      box(f,s*x,4.11,.386,.522,4.905,.826,m.shaft);
      box(f,s*x,6.398,.403,.84,.274,1.024,m.light);
      box(f,s*x,6.15,.402,.611,.238,.872,m.stone);
    }
    box(f,s*1.857,1.542,.358,.309,2.167,.807,m.shaft);
    // Timber panels, bright edge pins, brass drop handle.
    const leaf=turn(f,s*(halfDoor-.054),.051,s*Math.PI/2);
    box(leaf,-s*.823,3.018,0,1.676,3.876,.153,m.teak);
    for(let i=0;i<4;i++) for(let j=0;j<2;j++) {
      const x=-s*(.454+j*.725),y=1.617+i*.93;
      box(leaf,x,y,.096,.676,.813,.077,m.teak);
      box(leaf,x,y,.154,.537,.677,.059,m.teak);
      bead(leaf(x+s*.329,y+.41,.144),.037,.037,.037,m.brass,6);
    }
    for(const y of [1.41,2.933,4.521]) box(leaf,-s*.061,y,.112,.116,.205,.071,m.brass);
    box(leaf,-s*1.518,2.252,.184,.075,.514,.093,m.brass);
    box(f,s*1.756,3.079,-.743,.237,4.079,.219,m.nero);
  }
  span(-halfDoor-.01,halfDoor+.01,4.98,7.034,-.46,.938,m.light);
  sheet(f,0,5.684,.022,3.478,.95,m.copper);
  for(let i=-4;i<=4;i++) sheet(f,.357*i,5.681,.029,.028,.906,m.metal);
  for(const [y,w,h,d] of [[5.014,3.637,.216,.924],[6.513,7.979,.311,.787],[6.785,8.492,.328,1.052],[6.997,8.736,.149,1.293]])
    box(f,0,y,.295,w,h,d,m.light);
  for(let i=-12;i<=12;i++) box(f,i*.316,6.874,.884,.132,.167,.144,m.shaft);
  box(f,0,4.897,-.207,.234,.086,.234,m.metal);
  bead(f(0,4.791,-.207),.125,.138,.125,m.lamp);
  // The fanlight is cut out of the spandrel. Its diamond mesh can be seen
  // from the stairs and also from the bridge through the masonry surround.
  const arc=(r: number,t: number): [number,number]=>[r*Math.cos(t),spring+r*Math.sin(t)];
  const angles=Array.from({length:25},(_,j)=>Math.PI*j/24);
  const fan: Plan=angles.map(t=>arc(r,t));
  relief(f,[[-r,10.89],[r,10.89],...fan],-.859,.857,m.stone);
  relief(f,fan,-.534,0,m.glass);
  for(let n=0;n<15;n++) {
    const a=Math.PI*(n+.019)/15,b=Math.PI*(n+.981)/15;
    relief(f,[arc(r,a),arc(r,b),arc(r+.661,b),arc(r+.661,a)],-.032,n===7?.439:.29,m.shaft);
  }
  for (const s of signs) for(let j=-5;j<=5;j++) {
    const v=j*.394, dx=Math.sqrt(r*r-v*v);
    const start=Math.max(-dx,-v);
    if(start>=dx) continue;
    const point=(d: number) =>f(s*(d-v)*Math.SQRT1_2,spring+(v+d)*Math.SQRT1_2,-.519);
    g.beam(point(start),point(dx),.045,m.copper);
  }
  span(-width/2,width/2,10.86,16.459,-.402,.796);
  sheet(f,0,13.45,.011,7.248,3.107,m.pane);
  for (const s of signs) for (const x of [1.554,3.808]) {
    box(f,s*x,13.447,.224,.413,3.308,.471,m.shaft);
    box(f,s*x,14.876,.249,.648,.364,.629,m.light);
  }
  for(const y of [11.75,15.144]) box(f,0,y,.183,8.631,.268,.717,m.light);
  // The smaller line of calligraphy is omitted where glyphs are unavailable.
  caption(f,'上海邮政博物馆',[0,10.591,.324],10.978,1.188,m.gilding,.084);
  for(const s of signs) {
    box(f,0,10.58+s*.321,.111,10.338,.043,.124,m.granite);
    box(f,s*3.93,13.485,.112,.651,3.019,.422,m.stone);
  }
  span(-width/2,width/2,16.919,20.37,-.407,.835);
  sheet(f,0,18.587,.026,5.172,2.161,m.pane);
  for(const s of signs) {
    box(f,s*3.288,18.566,.128,1.211,2.492,.478,m.stone);
    box(f,s*.873,18.619,.097,.105,2.162,.154,m.metal);
    for(const y of [17.443,19.739]) box(f,s*3.313,y,.17,1.37,.204,.594,m.light);
  }
  // Listed-building plaque and historic posting pillar beside the open door.
  box(f,-2.189,2.27,.825,.841,1.359,.043,m.brass);
  for(let i=0;i<5;i++) sheet(f,-2.189,2.601-.116*i,.853,i===0?.446:.657,.027,m.teak);
  const x=-6.826,z=.059;
  k.lathe(f(x,pavement,z),[[.338,0],[.338,.132],[.302,.18],[.271,.232],[.271,1.309],
    [.331,1.386],[.326,1.443],[.219,1.536],[.037,1.592]],m.post,12);
  box(f,x,1.349,z+.278,.347,.083,.051,m.nero);
  box(f,x,1.421,z+.283,.401,.04,.094,m.brass);
  disc(f,x,1.019,z+.271,.102,.027,m.brass);
}

