import { localFace, type Face } from './space-shanghai-block';
import { edgeX, edgeZ, office as y, pi, rx, rz, signs, type Ocean } from './space-shanghai-bund-ocean-kit';
import { cornerGroup, lifts, lounge, table } from './space-shanghai-bund-ocean-rooms';
import type { Vec3 } from './space-state';

const ceiling=y+2.65;

function swivel(k:Ocean,x:number,z:number,yaw:number) {
  const {m,part} = k;
  const face=localFace(x,z,yaw);
  part(m.sash,face,0,y+.28,0,.078,.378,.071);
  part(m.dark,face,0,y+.432,0,.481,.081,.473);
  part(m.leather,face,0,y+.492,.007,.507,.059,.489);
  part(m.dark,face,0,y+.661,-.267,.093,.487,.102);
  // The chair shell has a shallow rake and a tighter curve at both edges.
  const profile=(i:number)=>{
    const t=i/2-1, s=t*t, u=t*.234, depth=-.224+.061*s;
    const top=y+1.152-.031*s*s;
    return [face(u,y+.611,depth),face(u,top,depth-.063),
      face(u,top,depth-.107),face(u,y+.611,depth-.048)];
  };
  let a=profile(0);
  m.dark.quad(a[0],a[1],a[2],a[3]);
  for(let i=1;i<=4;i++) {
    const b=profile(i);
    for(let j=0;j<4;j++) {
      const next=(j+1)%4;
      m.leather.quad(a[j],b[j],b[next],a[next]);
    }
    a=b;
  }
  m.dark.quad(a[3],a[2],a[1],a[0]);
  for (const s of signs) {
    part(m.dark,face,s*.263,y+.592,0,.051,.272,.058);
    part(m.sash,face,s*.263,y+.736,0,.055,.043,.323);
  }
  for(let i=0;i<5;i++) {
    const t=i*2*pi/5;
    const u=Math.cos(t)*.305,d=Math.sin(t)*.305;
    m.sash.strut(face(0,y+.161),face(u,y+.072,d),.053);
    m.dark.strut(face(u,y,d),face(u,y+.072,d),.067);
  }
}

function bench(k:Ocean,x:number,z:number,count:number) {
  const {m,box,part,sheet} = k;
  const w=1.567, run=w*count;
  box(m.porcelain,x,y+.737,z,run,.067,1.515);
  box(m.sash,x,y+.552,z,run-.039,.122,.179);
  box(m.fins,x,y+.985,z,run-.067,.427,.053);
  box(m.silver,x,y+1.214,z,run-.058,.031,.061);
  for(let i=0;i<=count;i++) {
    const a=x-run/2+i*w;
    box(m.silver,a,y+.391,z,.061,.707,1.209);
    box(m.dark,a,y+.032,z,.082,.064,1.273);
    if (i>0 && i<count) box(m.fins,a,y+.939,z,.045,.352,1.237);
  }
  for(let j=0;j<count;j++) for(const s of signs) {
    const a=x+(j-(count-1)/2)*w;
    const face=localFace(a,z,s===1?0:pi);
    const phase=(j*2+(s===1?3:0)+(x<0?1:0)+(z< -8?2:0))%5;
    const p=face(.061*(phase-2),0,1.167+.056*(phase-2));
    swivel(k,p[0],p[2],(s===1?pi:0)+.093*(phase-2));
    part(m.sash,face,0,y+.951,.302,.061,.365,.05);
    part(m.dark,face,0,y+1.202,.318,.733,.424,.066);
    // Alternate ship loading plans, call lists and a few unlit displays.
    if (phase>0) {
      sheet(m.display,face,.693,y+1.011,y+1.389,.353);
      sheet(m.opal,face,.109,y+1.026,y+1.368,.357,-.271);
      if(phase%2===0) {
        for (let i=0;i<4;i++) {
          sheet(i===1?m.brass:m.silver,face,.066,y+1.046,y+1.126+.068*((i+j)%4),.357,i*.109-.137);
        }
      } else {
        for (let i=0;i<6;i++) {
          const w=.284+.061*((j+i)%4),h=y+1.051+.051*i;
          sheet(i===5?m.brass:m.silver,face,w,h+.002,h+.021,.358,-.164+w/2);
        }
      }
    }
    part(m.sash,face,0,y+.794,.563,.469,.04,.169);
    part(m.dark,face,.367,y+.794,.548,.08,.04,.127);
    part(m.sash,face,-.516,y+.032,.383,.379,.064,.55);
    part(m.porcelain,face,-.516,y+.38,.383,.414,.651,.603);
    for(const h of [.349,.565]) sheet(m.sash,face,.338,y+h,y+h+.019,.687,-.516);
    part(j===1?m.leather:m.saddle,face,-.529,y+.807,.362,.25,.069,.299);
    part(m.stone,face,-.529,y+.856,.362,.243,.031,.277);
  }
}

function partition(k:Ocean,f:Face,u:number,w:number) {
  const {m,part,sheet} = k;
  sheet(m.glass,f,w,y+.031,ceiling-.031,0,u);
  for(const h of [y+.051,ceiling-.051]) part(m.sash,f,u,h,0,w,.102,.113);
  for(const h of [y+1.107,y+1.188]) sheet(m.silver,f,w,h,h+.035,.007,u);
  const n=Math.ceil(w/1.514);
  for(let i=0;i<=n;i++) part(m.sash,f,u+w*(i/n-.5),y+1.325,0,.051,2.65,.094);
}

function boardroom(k:Ocean) {
  const {m,part,sheet,box,plant} = k;
  const x=9.833,z=11.579;
  const screen=localFace(x,6.772,0);
  const side=localFace(4.863,0,pi/2);
  partition(k,side,7.718,1.892);
  partition(k,side,(10.469+edgeZ)/2,edgeZ-10.469);
  partition(k,screen,-3.883,2.119);
  partition(k,screen,3.886,2.154);
  box(m.walnut,x,y+1.325,6.772,5.664,2.65,.219);
  part(m.dark,screen,0,y+1.445,.188,2.886,1.512,.142);
  sheet(m.display,screen,2.802,y+.721,y+2.164,.263);
  // A vessel profile and cargo columns are deliberately schematic.
  const line=[[-1.186,1.157],[-.991,.946],[.967,.946],[1.221,1.256],[.688,1.171],[-1.186,1.157]];
  m.opal.chain(line.map(([u,v])=>screen(u,y+v,.277)),.027);
  for (let i=0;i<9;i++) {
    const u=(i-4)*.228;
    for(let j=0;j<(i===8?3:i%3===0?2:4);j++) {
      sheet(i%3===1?m.brass:j===1?m.opal:m.silver,screen,.204,y+1.235+.126*j,y+1.33+.126*j,.279,u);
    }
  }
  part(m.stone,screen,0,y+.349,.367,4.363,.693,.53);
  part(m.brass,screen,0,y+.688,.385,4.409,.031,.562);
  box(m.walnut,x,y+.751,z,1.61,.102,4.921);
  box(m.brass,x,y+.686,z,1.498,.047,4.794);
  box(m.dark,x,y+.81,z,.216,.021,4.022);
  for(const s of signs) {
    box(m.sash,x,y+.352,z+s*1.588,1.175,.699,.198);
    for(let i=-1;i<=1;i++) {
      swivel(k,x+s*1.217,z+i*1.435,s*pi/2);
      box(m.porcelain,x+s*.458,y+.815,z+i*1.435,.262,.022,.403);
      box(m.brass,x+s*.339,y+.838,z+i*1.435,.018,.026,.26);
    }
    swivel(k,x,z+s*2.969,s===1?pi:0);
    part(m.sash,screen,s*2.573,y+1.39,.126,.091,2.48,.081);
    plant(x+s*3.676,y,7.797,1.247);
  }
  for (const t of [-1.704,1.704]) box(m.sash,x,y+2.426,z+t,.036,.491,.036);
  box(m.sash,x,y+2.216,z,.383,.118,4.172);
  box(m.lamp,x,y+2.151,z,.361,.029,4.136);
}

// A waist-height plan chest between the workstations. The line on the
// chart uses the Huangpu centreline in the project's OSM survey (metres).
function chartTable(k:Ocean) {
  const {m,box,part,cylinder} = k;
  const x=-2.513,z=-9.789;
  const table=localFace(x,z,-pi/2);
  part(m.sash,table,0,y+.074,0,2.948,.148,1.655);
  part(m.walnut,table,0,y+.51,0,3.139,.771,1.737);
  for(const sign of signs) {
    const front=localFace(x,z,sign*pi/2);
    for (const u of [-.769,.769]) {
      for(let j=0;j<5;j++) {
        const h=y+.219+.147*j;
        part(m.porcelain,front,u,h,.875,1.494,.128,.063);
        part(m.sash,front,u,h+.013,.923,.58,.023,.045);
        part(m.brass,front,u-.591,h+.006,.913,.171,.057,.019);
      }
    }
    part(m.sash,table,sign*1.056,y+2.441,0,.033,.431,.036);
  }
  part(m.sash,table,0,y+2.229,0,2.736,.083,.177);
  part(m.lamp,table,0,y+2.181,0,2.718,.021,.149);
  part(m.walnut,table,0,y+.928,0,3.325,.096,1.952);
  part(m.brass,table,0,y+.981,0,2.777,.018,1.656);
  part(m.fins,table,0,y+.999,0,2.735,.022,1.608);
  const face=(u:number,v:number,h=1.011):Vec3=>table(u,y+h,v);
  for(let j=-6;j<=6;j++) {
    const u=j*.207;
    m.silver.quad(face(u,-.79),face(u,.79),face(u+.003,.79),face(u+.003,-.79));
    if (Math.abs(j)<4) m.silver.quad(face(-1.35,u),face(-1.35,u+.003),face(1.35,u+.003),face(1.35,u));
  }
  const bend=[[1239,438],[975,441],[932,446],[365,509],[-195,687],[-640,928],
    [-818,1024],[-957,1201],[-984,1265],[-1006,1457],[-947,1770],[-823,1973],[-738,2086]];
  const track=bend.map(([east,south])=>face((east-116)*.000886,(south-1262)*.000886,1.017));
  m.display.chain(track,.053,4,false,.013);
  for (const i of [0,3,5,8,11]) {
    const [u,h,v]=track[i];
    cylinder(m.brass,u,h+.011,v,.049,.019,.048,8);
    cylinder(m.opal,u,h+.022,v,.023,.008,.024,8);
  }
  for (const sign of signs) {
    const off=sign*1.521, x0=sign*.088;
    const roll=(d:number):Vec3=>[x+x0+d,y+1.029,z+off];
    m.porcelain.strut(roll(-.643),roll(.643),.106,12);
    for (const ring of [-.337,.337]) m.brass.strut(roll(ring-.018),roll(ring+.018),.111,12);
    box(m.brass,x+sign*.801,y+1.025,z,.022,.052,2.72);
    box(m.brass,x,y+1.026,z+sign*1.356,1.609,.052,.022);
  }
  m.opal.triangle(face(1.121,.261,1.014),face(1.053,.599,1.014),face(1.121,.537,1.014));
  m.brass.triangle(face(1.121,.261,1.014),face(1.121,.537,1.014),face(1.189,.599,1.014));
  for (let j=0;j<6;j++) {
    const u=.718-.094*j;
    m.opal.quad(face(u,.615,1.014),face(u,.666,1.014),face(u+.021,.666,1.014),face(u+.021,.615,1.014));
  }
  m.glass.quad(face(-1.35,-.794,1.049),face(-1.35,.794,1.049),face(1.35,.794,1.049),face(1.35,-.794,1.049));
}

function refreshment(k:Ocean) {
  const {m,part,plant} = k;
  const f=localFace(-5.432,1.417,pi/2);
  part(m.walnut,f,0,y+.481,.347,4.154,.94,.688);
  part(m.stone,f,0,y+.977,.393,4.254,.096,.791);
  for (const h of [1.663,2.144]) {
    part(m.walnut,f,0,y+h,.176,4.117,.062,.387);
    part(m.lamp,f,0,y+h-.053,.331,4.046,.029,.067);
  }
  for (let j=-3;j<=3;j++) {
    const u=j*.561;
    part(m.brass,f,u,y+.811,.701,.172,.031,.048);
    for (let i=0;i<3;i++) {
      const h=i===1?1.76:2.227;
      if(j<0 || i===1) part(j%2?m.porcelain:m.saddle,f,u+i*.132,y+h,.236,.102,.136,.123);
    }
  }
  part(m.sash,f,1.207,y+1.251,.32,.587,.451,.478);
  part(m.dark,f,1.207,y+1.353,.559,.562,.182,.227);
  part(m.opal,f,1.207,y+1.362,.684,.193,.095,.041);
  plant(-6.358,y,4.731,1.147);
}

export function oceanOffice(k:Ocean) {
  const {m,box,plant,cylinder,label} = k;
  lifts(k,y,2.65);
  boardroom(k);
  chartTable(k);
  refreshment(k);
  for(const s of signs) {
    for (const z of [-11.147,-5.916]) bench(k,s*7.437,z,3);
    for(const z of [-13.493,-2.15,5.328]) {
      cylinder(m.porcelain,s*11.617,y+1.326,z,.301,2.652,.301,10);
      cylinder(m.sash,s*11.617,y+.057,z,.317,.115,.319,10);
    }
    for(const z of [-10.533,-5.306,1.647]) plant(s*13.447,y,z,.891);
    plant(s*2.389,y,-3.818,1.012);
    label(m.brass,localFace(s*3.681,-2.977,pi),'17',[0,y+1.461,0],.428,.381,.034);
    for(const h of [-10.633,-5.377,1.179]) {
      box(m.sash,s*7.421,ceiling-.065,h,4.513,.129,.306);
      box(m.lamp,s*7.421,ceiling-.134,h,4.458,.02,.271);
    }
  }
  // Ceiling grid and the linear air returns follow the lower, rectilinear
  // storeys. The last corner of the grid stops before the diagonal shaft.
  for (let j=-12;j<=12;j++) {
    const x=j*1.149, z=j*1.292;
    const left=j>3 ? -rx*Math.sqrt(1-(z/rz)**2)+.17 : -14.602;
    const south=j< -3 ? rz*Math.sqrt(1-(x/rx)**2)-.17 : 15.763;
    box(m.silver,(left+edgeX-.131)/2,ceiling-.012,z,edgeX-.131-left,.025,.019);
    box(m.silver,x,ceiling-.014,(south-15.95)/2,.021,.029,south+15.95);
  }
  for(const x of [-12.531,-2.26,2.26,12.531]) {
    const z=x< -12 ? -1.116 : 0;
    box(m.sash,x,ceiling-.042,z,.217,.061,21.392);
    box(m.silver,x,ceiling-.079,z,.039,.021,21.337);
  }
  cornerGroup(k,-6.506,y,9.725,-1);
  for(const s of signs) {
    lounge(k,10.451,y,1.403+s*1.498,s===1?pi:0);
    lounge(k,-10.578,y,1.403+s*1.498,s===1?pi:0);
  }
  table(k,10.451,y,1.403);
  table(k,-10.578,y,1.403);
}
