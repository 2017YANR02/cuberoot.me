import { localFace, type Face } from './space-shanghai-block';
import { bay, both, box, halfPi, panel, plain, plaza, row, type Shipyard } from './space-shanghai-bund-yangpu-douyin-kit';

// At each end four lifts of concrete and steel sit BELOW three paired
// office storeys. The zigzag roof ties belong to the same ten-bay frame.
const west=-60.5, east=60.5, north=-43.2;
const belly=20.64, head=47.94, tier=(head-belly)/3;
const pitch=12.1;

function officeFront(site:Shipyard,f:Face,count:number,step:number,notch:number,seed:number) {
  const {m}=site, run=count*step;
  // The continuous raking belt is recessed behind the box uprights.
  bay(m.bronze,f,-run/2,run/2,head-.14,head+.18,-.79,-.07);
  for(const i of row(count+1)) {
    const x=i*step-run/2;
    box(m.shell,x,(belly+head)/2,-.19,.49,head-belly+.14,.69,f);
    box(m.grey,x,(belly+head)/2,.163,.104,head-belly-.02,.024,f);
    // Transfer diagonals and ceiling fins terminate at a second, recessed
    // perimeter. Inset corner joints meet on the diagonal of the soffit.
    const inner=(x:number)=>x*(run-9.2)/run;
    if(count===10||i>0&&i<count) m.shell.strut(f(x,belly),f(inner(x),17.22,-4.6),.45,4,.55);
    if(i===count) continue;
    const x1=x+step, a=x+.32, b=x1-.32, c=(a+b)/2;
    m.copper.quad(f(x,belly,-.23),f(inner(x),17.22,-4.6),f(inner(x1),17.22,-4.6),f(x1,belly,-.23));
    for(let j=1;j<8;j++){
      const u=x+j*step/8;
      m.bronze.strut(f(u,belly-.036,-.219),f(inner(u),17.2,-4.6),.075,4,.118);
    }
    if(i===notch) {
      // An open three-storey stack of double-height terraces, not reflective
      // glass in the dark rectangle. Floor, side reveals and rail are separate.
      for(const s of both)
        box(m.bronze,c+s*(step/2-.29),(head+belly)/2,-3.45,.14,head-belly,6.64,f);
      panel(m.shade,f,a,b,belly,head,-6.71,seed,0,7,6);
      for(const t of row(3)) {
        const level=belly+t*tier;
        bay(m.coal,f,a,b,level,level+.44,-6.76,-.31);
        box(m.bronze,c,level+.27,-.26,b-a,.31,.18,f);
        panel(m.glass,f,a,b,level+.44,level+1.57,-.54);
        box(m.grey,c,level+1.56,-.53,b-a,.071,.072,f);
        for(const j of row(8))
          m.grey.strut(f(a+.15+j*(b-a-.3)/7,level+.4,-.548), f(a+.15+j*(b-a-.3)/7,level+1.57,-.548),.05);
        // Inset intermediate landings visible through the open side.
        bay(m.grey,f,a,b,level+4.29,level+4.56,-6.69,-2.45);
        box(m.grey,c,level+5.61,-2.54,b-a,.055,.058,f);
        panel(m.glass,f,a,b,level+4.53,level+5.59,-2.53);
        box(m.lamp,c,level+4.246,-3.58,b-a-.82,.041,.09,f);
      }
      continue;
    }
    // Each box is two real floors high. The glass receives UVs in office
    // panes. The six thin exterior lites per bay are an independent grid.
    for(const t of row(3)) {
      const y0=belly+t*tier,y1=y0+tier;
      panel(m.sky,f,a,b,y0+.22,y1-.22,-.53,seed+i*8,t*2,8,2);
      for(const edge of [a,b]) box(m.bronze,edge,(y0+y1)/2,-.36,.152,tier-.112,.47,f);
      for(const y of [y0+.153,y1-.153]) box(m.bronze,c,y,-.36,b-a+.058,.252,.53,f);
      box(m.coal,c,y0+.02,-.54,b-a+.13,.162,.214,f);
      // Thin strips on a closed curtain wall only expose their outer face.
      // Reserving solid metalwork for the large rails saves 5,616 triangles.
      for(let j=1;j<8;j++) {
        const u=a+j*(b-a)/8;
        panel(m.coal,f,u-.029,u+.029,y0+.22,y1-.22,-.457);
      }
      for(let j=1;j<7;j++) {
        const y=y0+.22+j*(tier-.44)/7;
        if(j===3) m.coal.strut(f(a,y,-.424),f(b,y,-.424),.132,4,.062);
        else panel(m.coal,f,a,b,y-.031,y+.031,-.426);
      }
    }
  }
}

function upperOffice(site:Shipyard) {
  const {m}=site;
  officeFront(site,plain,10,pitch,3,0);
  officeFront(site,localFace(0,north,Math.PI),10,pitch,6,84);
  officeFront(site,localFace(west,north/2,halfPi),4,10.8,-1,170);
  officeFront(site,localFace(east,north/2,-halfPi),4,10.8,-1,210);
  // Ceiling of the transfer storey and the upper deck.
  box(m.coal,0,17.34,north/2,111.81,.28,33.98);
  box(m.grey,0,47.96,north/2,120.66,.36,42.91);
  for(const side of both) {
    const zOuter=side===1?-.23:north+.23, zTie=zOuter-side*10.84;
    const zEnd=zOuter-side*1.18;
    for(const i of row(10)) {
      const x=west+i*pitch;
      m.shell.chain([[x,48.04,zOuter],[x+pitch/2,50.1,zEnd],[x+pitch,48.04,zOuter]],.307);
      m.shell.chain([[x,48.2,zOuter],[x+pitch/2,50.1,zTie],[x+pitch,48.2,zOuter]],.203);
      m.shell.strut([x+pitch/2,50.1,zEnd],[x+pitch/2,50.1,zTie],.29);
      m.grey.strut([x+pitch/2,48.11,zTie],[x+pitch/2,50.09,zTie],.17);
    }
    box(m.shell,0,50.12,zTie,120.77,.26,.26);
    box(m.shell,0,50.12,zEnd,120.92,.27,.25);
    // Roof equipment stays within the 50 m silhouette.
    for(const x of [-35,32]) {
      box(m.grey,x,48.89,zOuter-side*15.35,21,1.51,6.33);
      for(let k=0;k<10;k++)
        box(m.coal,x-9+k*2,49.69,zOuter-side*15.35,1.7,.105,5.96);
    }
  }
  for(const i of row(11)) {
    const x=west+pitch*i;
    m.shell.strut([x,48.17,-11.075],[x,48.17,-32.125],.22);
    if(i<10) m.grey.strut([x,48.2,-11.075],[x+pitch,48.2,-32.125],.127);
  }
  // Built sign in the easternmost double bay. The four offset upright
  // slats are modelled individually. No new glyphs in the shared font.
  const markX=50.94;
  for(const [i,h] of [1.24,1.96,1.46,1.82].entries()){
    const x=markX+i*.47;
    box(i<2?m.blue:m.mint,x,43.14,-.13,.32,h,.23);
  }
  site.sign(plain,'ByteDance',[55.52,43.14,-.071],5.95,1.07,m.china,.073);
}

// Western end of the podium is an exposed black louvre grille. The
// surviving factory walls at the eastern end have two high bands of glazing.
function screen(site:Shipyard,f:Face,span:number,bays:number) {
  const {m}=site;
  const w=span/bays;
  bay(m.coal,f,-span/2,span/2,plaza,16.86,-1.6,-.92);
  for(const i of row(bays)) {
    const a=i*w-span/2,b=a+w;
    panel(m.shade,f,a,b,plaza+.23,16.44,-.835,i*5,0,5,4);
    box(m.coal,(a+b)/2,1.58,-.38,w-.13,2.54,.23,f);
    for(let j=0;j<23;j++) {
      const y=3.19+j*.581;
      if(j===8||j===16)continue;
      m.coal.strut(f(a,y,-.29),f(b,y,-.29),.32,4,.126);
    }
    for(let j=1;j<4;j++) {
      const x=a+j*w/4;
      m.coal.strut(f(x,2.75,-.61),f(x,16.48,-.61),.079);
    }
  }
  for(const i of row(bays+1)) box(i%2?m.coal:m.shell,i*w-span/2,8.64,-.22,.29,16.58,.46,f);
  box(m.shell,0,16.78,-.33,span+.13,.408,.702,f);
}

function northFacade(site:Shipyard) {
  const {m}=site;
  const f=localFace(0,-38.55,Math.PI);
  // Main public and staff door centres in the plan are at x=24 and x=2.
  // Closed glazing here belongs to the office. The public walk crosses
  // the old workshops to the east and south, well clear of this threshold.
  bay(m.cast,f,-55.95,10.73,plaza,17.26,-4.34,-.37);
  const start=-54.9,w=6.03;
  for(const i of row(11)) {
    const a=start+i*w,b=a+w-.97;
    const isDoor=i===4||i===8;
    for(const [j,[low,high]] of [[.46,4.91],[6.43,9.37],[11.1,16.18]].entries()) {
      panel(j===0&&isDoor?m.shop:m.shade,f,a,b,low,high,-.21,i*4,j,4,j===2?2:1);
      for(let k=1;k<4;k++) {
        const u=a+(b-a)*k/4;
        m.coal.strut(f(u,low,-.126),f(u,high,-.126),.082);
      }
      for(const y of [low,high]) box(m.coal,(a+b)/2,y,-.166,b-a,.14,.28,f);
      box(m.shell,a-.31,(low+high)/2,-.081,.46,high-low+1.12,.57,f);
    }
    if(isDoor){
      box(m.grey,(a+b)/2,4.88,1.37,8.96,.281,4.33,f);
      box(m.lamp,(a+b)/2,4.714,2.69,7.82,.041,.136,f);
      for(const s of both) box(m.bronze,(a+b)/2+s*.31,1.9,-.039,.06,1.17,.095,f);
    }
  }
  for(const y of [5.34,10.1,16.79])box(m.shell,-22.59,y,-.13,66.52,.235,.59,f);
}

export function mainOffice(site:Shipyard) {
  const {m}=site;
  upperOffice(site);
  screen(site,localFace(-33.13,-38.56,Math.PI),45.69,8);
  screen(site,localFace(-55.95,-21.59,halfPi),33.82,6);
  northFacade(site);
  // Fill only the inward spine. Each return has its own reveal and the
  // hall-side wall at Z=0 is left to the continuous visitor atrium.
  bay(m.coal,plain,-55.05,55.07,.29,17.23,-35.46,-5.79);
  screen(site,localFace(-33.56,-4.68,0),44.75,8);
  // The two northern workshop ranges are set forward, faced in pale
  // render. Photograph from Slipway Square, 6 November 2026. The stepped
  // gables conceal the transfer deck without running over the red bays.
  const eastFace=localFace(57.21,-19.53,-halfPi);
  bay(m.shell,eastFace,-19.47,19.47,plaza,15.371,-3.15,-.54);
  for(const i of row(6)){
    const x=-18.64+i*6.49;
    for(const [j,[a,b]] of [[.39,4.46],[6.26,9.52],[10.94,14.75]].entries()){
      panel(j===0?m.shop:m.shade,eastFace,x,x+4.812,a,b,-.297,i*4,j,4,1);
      box(m.shell,x+2.406,b+.18,-.26,4.87,.25,.61,eastFace);
      for(let k=1;k<7;k++)
        m.coal.strut(eastFace(x+k*.802,a,-.188),eastFace(x+k*.802,b,-.188),.074);
      for(let k=1;k<5;k++) {
        const y=a+(b-a)*k/5;
        m.coal.strut(eastFace(x,y,-.175),eastFace(x+4.812,y,-.175),.087);
      }
    }
    if(i===0||i===4) box(m.coal,x+2.406,4.207,.588,5.11,.159,2.11,eastFace);
  }
  bay(m.cast,plain,-10.93,55.89,.29,16.84,-7.59,-.36);
  for(const u of [-9.735,9.735]) {
    const tip=eastFace(u,17.07,-.54);
    m.shell.triangle(eastFace(u-9.735,15.371,-.54),eastFace(u+9.735,15.371,-.54),tip);
    for(const s of both) {
      m.grey.strut(eastFace(u+s*9.735,15.371,-.54),tip,.16,4,.2);
      const a=eastFace(u+s*9.735,15.371,-.54),b=eastFace(u+s*9.735,15.371,-3.15);
      const back=eastFace(u,17.07,-3.15);
      if(s>0) m.grey.quad(a,b,back,tip); else m.grey.quad(a,tip,back,b);
    }
  }
}
