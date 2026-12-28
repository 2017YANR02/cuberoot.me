import { localFace } from './space-shanghai-block';
import { atRoof, bay, both, mezz, west, type Start } from './space-shanghai-expo-star-kit';
import type { Vec3 } from './space-state';

function reception(k:Start) {
  const {m,slab,box,sign,spotlight}=k;
  const east=-6*bay;
  slab(m.concrete,west,east,-7.33,7.33,mezz,.328);
  // The two service rooms bracket the entrance and leave a broad glazed
  // opening between them. The ticket desk is on the rail-garden side.
  for(const side of both) {
    box(m.wall,west+2.57,2.298,side*5.65,4.969,4.604,3.072);
    box(m.iron,west+2.582,.124,side*4.108,4.914,.209,.052);
    box(m.wall,east,2.32,side*4.736,.246,4.641,4.963);
    box(m.iron,east-.127,.094,side*4.733,.049,.144,4.954);
    box(m.steel,east+side*.103,1.786,side*2.245,.071,3.58,.074);
    box(m.steel,west+3.368,2.04,side*4.106,.981,2.145,.045);
    box(m.iron,west+3.368,2.013,side*4.07,.917,2.079,.033);
    box(m.paper,west+3.368,2.028,side*4.036,.798,1.916,.024);
    box(m.indigo,west+3.368,2.287,side*4.008,.662,1.183,.033);
    for(let i=0;i<7;i++) {
      box(i%3?m.ochre:m.cinnabar,west+3.127+i*.08,2.32-.188*Math.sin(i*.84),
        side*3.982,.054,.635,.026);
    }
  }
  box(m.wall,east,4.12,0,.247,1.087,4.572);
  box(m.steel,east,3.558,0,.314,.061,4.562);
  box(m.shadow,east-.064,2.71,-2.661,.128,.54,.538);
  sign(m.white,localFace(east-.129,-2.661,Math.PI/2),'A',0,2.711,.004,.332,.348,.012);

  // The counter has open knee space, an oak reveal and an inset ticket
  // tray. A low bench and an information stand leave the centre free.
  box(m.iron,-42.42,.071,-3.543,4.926,.144,.772);
  box(m.wall,-42.42,.497,-3.514,5.061,.784,.835);
  box(m.oak,-42.42,.933,-3.508,5.124,.101,.917);
  box(m.brass,-42.42,.164,-3.088,5.065,.036,.032);
  box(m.steel,-42.42,.798,-3.077,4.993,.032,.039);
  for(const x of [-43.269,-41.233]) {
    box(m.silver,x,1.008,-3.636,.323,.043,.291);
    box(m.iron,x,1.137,-3.636,.054,.247,.061);
    box(m.shadow,x,1.315,-3.612,.542,.32,.057);
    box(m.steel,x,1.318,-3.577,.511,.282,.013);
    box(m.shadow,x,1.003,-3.791,.409,.031,.146);
    box(m.iron,x+.592,1.05,-3.29,.174,.131,.238);
    box(m.jade,x+.591,1.118,-3.271,.141,.018,.153);
    box(m.white,x+.591,1.124,-3.182,.109,.012,.014);
    for (let i=0;i<4;i++) {
      box([m.paper,m.indigo,m.cinnabar,m.paper][i],x-.616+.012*i,1.001+i*.038,
        -3.347-.004*i,.32,.036,.267);
    }
    const z=-4.69;
    box(m.iron,x,.51,z,.481,.115,.487);
    box(m.iron,x,.742,z-.224,.496,.482,.084);
    for(const side of both) for(const leg of both) {
      m.steel.strut([x+side*.209,0,z+leg*.208],[x+side*.184,.466,z+leg*.167],.03,6);
    }
  }
  box(m.iron,-40.173,1.081,-3.32,.238,.194,.181);
  box(m.paper,-40.173,1.259,-3.32,.248,.32,.032);
  for (let i=0;i<6;i++) box(m.shadow,-40.195,1.324-i*.032,-3.3,.144,.011,.012);
  // Closed staff suites above the public lobby are only modelled up to
  // their glazed outer walls and the end screen on the service bridge.
  box(m.wall,east,mezz+1.282,1.127,.183,2.568,12.278);
  box(m.wall,east,mezz+1.274,-7.047,.184,2.552,.381);
  box(m.iron,east,mezz+1.233,-6.037,.122,2.46,1.869);
  box(m.steel,east+.076,mezz+1.191,-6.023,.043,2.353,1.793);
  box(m.shadow,east+.09,mezz+1.153,-6.023,.053,2.22,.033);
  for(const side of both) box(m.silver,east+.146,mezz+1.053,-6.023+side*.123,.071,.526,.036);
  const f=(z:number):Vec3=>[east,atRoof(z)-.219,z];
  for (const side of both) {
    m.glass.quad([east,7.48,0],[east,7.48,side*7.024],f(side*7.024),f(0));
    for(let i=0;i<5;i++) {
      const z=side*(.674+i*1.412);
      m.steel.strut([east,7.41,z],f(z),.069);
    }
  }
  box(m.iron,east,7.511,0,.227,.208,14.417);
  box(m.wall,west+5.37,mezz+1.203,0,.161,2.406,14.39);

  for (const z of [-2.035,0,2.035]) {
    box(m.iron,-42.54,4.533,z,11.689,.123,.096);
    for (const x of [-46.3,-43.3,-40.3,-37.45]) {
      const pos:Vec3=[x,4.462,z];
      spotlight(pos,z<0?[x-.23,.991,-3.31]:[x+.17,.203,z*1.71],.129);
    }
  }
  for(const x of [-47.5,-41.1,-37.22]) {
    box(m.steel,x,4.589,0,.17,.087,13.94);
    for(const side of both) box(m.white,x,4.527,side*2.373,.09,.043,4.412);
  }
}

export function startBench(k:Start,x:number,z:number,w:number,y=0) {
  const {m,box}=k;
  const t=y+.452;
  box(m.iron,x,t-.115,z,w-.124,.092,.488);
  for(let i=-2;i<=2;i++) box(m.oak,x,t-.036,z+.112*i,w,.078,.101);
  for (const side of both) {
    const u=x+side*w*.343;
    for(const j of both) box(m.shadow,u,y+.167,z+j*.209,.07,.337,.049);
    box(m.shadow,u,y+.029,z,.072,.058,.457);
  }
}

function ducts(k:Start) {
  const {m,box,spotlight}=k;
  // Four supply nozzles are visible in the end of the floated floor.
  // The central trays and crossing braces are intentionally much darker
  // than their perimeter cappings.
  const x0=-4*bay,x1=3*bay,len=x1-x0;
  for(const side of both) {
    for(const offset of [2.618,3.214]) {
      const z=side*offset,y=4.456;
      m.shadow.strut([x0+.053,y,z],[x1-.053,y,z],.276,10);
      for(const x of [x0,x1]) {
        const dir=x<0?-1:1;
        const ring=(i:number,r:number,px:number):Vec3=>[x+dir*px,y+Math.sin(i*Math.PI/8)*r,z+Math.cos(i*Math.PI/8)*r];
        for(let i=0;i<16;i++) {
          m.silver.quad(ring(i,.146,-.053),ring(i,.182,.068),ring(i+1,.182,.068),ring(i+1,.146,-.053));
          m.wall.quad(ring(i,.182,.068),ring(i,.098,.068),ring(i+1,.098,.068),ring(i+1,.182,.068));
          m.shadow.triangle([x,y,z],ring(i,.102,.064),ring(i+1,.102,.064));
        }
      }
    }
    for(let j=0;j<14;j++) {
      const x=x0+(j+.5)*bay/2;
      box(m.iron,x,mezz-.206,side*2.872,.079,.158,1.397);
      box(m.steel,x,4.299,side*2.89,.038,.042,1.071);
      for(const a of both) m.steel.strut([x,4.299,side*2.89+a*.493],[x,4.721,side*2.89+a*.493],.029);
      if (j%2===0) {
        const start=x-bay/4, end=x+bay*.75;
        m.iron.strut([start,4.667,side*2.251],[end,4.667,-side*2.251],.121,4,.117);
      }
    }
    box(m.shadow,-bay*.5,4.506,side*1.926,len,.083,.142);
    box(m.iron,-bay*.5,4.53,side*.995,len,.267,.411);
    for(let i=0;i<18;i++) {
      const x=x0+(i+.5)*len/18;
      spotlight([x,4.442,side*1.925],[x+.15,1.433,side*(i%2?.23:5.47)],.132);
    }
    box(m.iron,-bay*.5,4.44,side*.129,len,.216,.037);
  }
}

function lightsAndVents(k:Start) {
  const {m,box,spotlight}=k;
  for(const side of both) {
    const z=side*3.12;
    box(m.shadow,.5*bay,8.57,z,13*bay-.364,.091,.061);
    for(let j=-6;j<=7;j++) {
      const x=j*bay+(j===7?-.35:.35);
      m.steel.strut([x,8.588,z],[x,10.151,z],.029);
      for(let i=0;i<2 && j<7;i++) {
        const u=j*bay+1.229+i*3.04;
        const over=j>=-4 && j<3;
        let aim:Vec3=over?[u+.18,mezz+1.54,side*.09]:[u+.23,1.865,side*(i===0?6.96:1.39)];
        if(j===-6 && i===1 && side===1) aim=[-29.54,1.858,.713];
        if(j===2 && i===0 && side===-1) aim=[11.087,6.465,.102];
        if(j===5 && i===0 && side===-1) aim=[35.43,1.879,.12];
        spotlight([u,8.51,z],aim,.154);
      }
    }
    // Ground return slots are recessed into narrow dark sill plates.
    for(let j=-7;j<7;j++) {
      const x=(j+.5)*bay;
      if(side>0 && (j===-6 || j===1))continue;
      box(m.iron,x,.003,side*7.003,bay-.606,.012,.238);
      for(let i=-2;i<=2;i++) box(m.steel,x,.011,side*7.003+i*.046,bay-.627,.009,.018);
    }
  }
}

export function startInterior(k:Start) {
  reception(k);
  ducts(k);
  lightsAndVents(k);
  startBench(k,-42.26,3.243,3.266);
  startBench(k,-27.66,5.963,2.776);
  startBench(k,-16.093,-5.995,2.926);
  startBench(k,14.233,5.926,3.108);
  startBench(k,30.164,5.856,2.374);
  startBench(k,-11.267,1.646,2.183,mezz);
}
