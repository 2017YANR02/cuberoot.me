import { localFace } from './space-shanghai-block';
import { hall, pair, pi, xDoor, type Bright } from './space-shanghai-bund-bright-kit';
import { mainBank } from './space-shanghai-bund-bright-podium';
import type { Vec3 } from './space-state';

export function planter(k: Bright, [x,y,z]: Vec3, scale: number, flower = false) {
  const {m,drum} = k;
  const r=.273*scale, h=.551*scale;
  k.foot([x,y,z],.471*scale);
  drum(flower ? m.gold : m.white,[x,y+h/2,z],r,h,.696*r,9);
  drum(m.bronze,[x,y+h,z],.932*r,.028,.932*r,8);
  for (let j=0;j<14;j++) {
    const a=j*2.399+x+z;
    const s=Math.sin(a), c=Math.cos(a), d=scale*(.248+.292*j/14);
    const w=scale*(.093+.014*Math.sin(17*j));
    const top=scale*(.829-.483*j/14);
    const point=(u: number, v: number, t=0): Vec3 =>
      [x+u*d*c-t*w*s,y+h+v*top,z+u*d*s+t*w*c];
    const leaf = flower && j<5 ? m.vermilion : m.leaves;
    const roll=.197*Math.sin(j*4.373), height=j<4?1.107:.383+.183*Math.cos(j);
    const stem=point(.069,-.018), mid=point(.468,.791), tip=point(1,height,-roll);
    for (const side of pair) {
      const edge=point(.417,.726,side*.847+roll);
      const curl=point(.743,.484+height*.363-.073*side,side*.673);
      leaf.triangle(stem,mid,edge);
      leaf.triangle(edge,mid,curl);
      leaf.triangle(mid,tip,curl);
    }
  }
}

const low=3.747, high=4.727, zFront=5.216, zBack=-5.066;
const width=1.724;

// Both sides of the lift vestibule have a shallow illuminated cove. The
// transverse ceiling ribs turn through a quarter ellipse at the two walls.
function cove(k: Bright, start: number, end: number, side: number, frontage = false) {
  const {m} = k;
  const grid=(u: number, v: number, out: number): Vec3=>{
    const t = v*pi/12;
    const r = Math.cos(t), h=Math.sin(t)*(high-low);
    const y = low+h-out*Math.sin(t);
    if (frontage) return [u,y,zFront+1.089*(1-r)+out*r];
    return [xDoor+side*(.467+1.257*r-out*r),y,u];
  };
  const n = Math.max(3,Math.round((end-start)/.575));
  for (let i=0;i<6;i++) {
    m.cove.quad(grid(start,i,0),grid(start,i+1,0),grid(end,i+1,0),grid(end,i,0));
    for (let j=0;j<=n;j++) {
      const d=start+.112+(end-start-.224)*j/n;
      m.white.quad(grid(d-.108,i,.043),grid(d-.108,i+1,.043),
        grid(d+.108,i+1,.043),grid(d+.108,i,.043));
      m.gold.quad(grid(d-.076,i,.051),grid(d-.076,i+1,.051),
        grid(d+.076,i+1,.051),grid(d+.076,i,.051));
    }
  }
}

function liftHall(k: Bright) {
  const { m, box, rect, disc } = k;
  const z = (zFront+zBack)/2, span=zFront-zBack;
  for (const s of pair) {
    const f=localFace(xDoor+s*width,z,s*pi/2);
    rect(m.marble,f,0,(low+hall)*.5,-.243,span,low-hall,.458);
    rect(m.gold,f,0,low,.019,span,.106,.103);
    rect(m.lamp,f,0,low-.077,.019,span,.038,.081);
    for (const j of [-1,0,1]) {
      const u=j*3.163;
      rect(m.bronze,f,u,1.991,.013,1.629,2.361,.131);
      for (const d of pair) {
        rect(m.silver,f,u+d*.354,1.941,.087,.695,2.261,.063);
        rect(m.gold,f,u+d*.796,1.984,.138,.089,2.348,.132);
      }
      rect(m.shadow,f,u,3.309,.028,.496,.209,.066);
      rect(m.cove,f,u,3.308,.067,.357,.109,.03);
      if (j!==1) {
        const b=u+1.581;
        rect(m.shadow,f,b,2.241,.057,1.302,2.874,.146);
        for (const d of pair) rect(m.silver,f,b+d*.644,2.241,.118,.061,2.883,.108);
        disc(m.gold,f,[b,2.966,.154],.159,.071);
        k.sign(m.ink,f,'1',[b,2.966,.195],.079,.162,.009);
        rect(m.silver,f,b,2.474,.155,.753,.489,.056);
        rect(m.glassBlue,f,b,2.474,.186,.714,.413,.036);
        rect(m.white,f,b,2.508,.211,.529,.093,.018);
        rect(m.ink,f,b,2.007,.172,.147,.303,.046);
        disc(m.lamp,f,[b,2.027,.209],.045,.022,8);
        if (j===-1 || s===-1) planter(k,f(b,hall,.627),.719);
      }
    }
    cove(k,zBack,zFront,s);
  }
  box(m.white,xDoor,high+.073,z,.97,.177,span);
  for (let j=0;j<=8;j++) {
    box(m.bronze,xDoor,hall+.006,zBack+1.249*j,3.401,.012,.19);
  }
  box(m.marble,xDoor,2.856,zBack-2.074,7.497,4.164,.249);
  box(m.wood,xDoor,2.103,zBack-1.894,2.804,2.62,.126);
  for (const s of pair) {
    box(m.marble,xDoor+s*1.931,2.891,zBack-1.036,.453,4.189,2.147);
    box(m.gold,xDoor+s*1.247,2.071,zBack-1.794,.049,.457,.138);
  }
  box(m.marble,xDoor,4.129,zBack-.106,3.461,1.787,.252);
  box(m.leaves,xDoor,3.436,zBack+.047,.552,.209,.076);
  box(m.lamp,xDoor,3.441,zBack+.095,.377,.039,.022);
}

function visitorDesk(k: Bright) {
  const {m,box,drum} = k;
  for (const x of [.147,1.487,2.793]) k.foot([x,hall,7.404],.798);
  box(m.wood,1.487,1.291,7.404,3.596,.934,.828);
  box(m.bronze,1.487,.866,7.825,3.618,.106,.084);
  box(m.gold,1.487,1.717,7.822,3.635,.031,.088);
  box(m.linen,1.487,1.761,7.446,3.664,.117,1.054);
  for (const x of [.196,2.446]) {
    box(m.ink,x,1.948,7.23,.049,.28,.069);
    box(m.ink,x,2.103,7.192,.572,.324,.066);
    box(m.silver,x,1.831,7.23,.249,.033,.183);
  }
  // A brass wordmark stands off the slats above the reception desk.
  box(m.wood,1.334,2.163,5.451,4.531,2.729,.318);
  for (let j=0;j<22;j++) box(m.shadow,j*.199-.771,2.163,5.616,.036,2.658,.023);
  k.sign(m.gold,localFace(1.334,5.633,0),'光明金融大厦',[0,2.769,0],2.783,.324,.039);
  for (const x of [-.714,3.843]) planter(k,[x,hall,7.47],1.126);
  // Metal sign stand beside the flowers.
  for (const x of [10.936,11.615]) {
    drum(m.bronze,[x,1.421,6.102],.026,1.214,.026,6);
    box(m.silver,x,.842,6.102,.143,.059,.53);
  }
  box(m.silver,11.273,1.872,6.12,.727,.729,.117);
  box(m.white,11.273,1.871,6.18,.681,.692,.026);
  box(m.vermilion,11.273,2.076,6.205,.486,.067,.019);
  for (let j=0;j<5;j++) box(m.shadow,11.222,1.664+j*.071,6.204,.413,.016,.014);
}

function bankHall(k: Bright) {
  const {m,rect,drum} = k, f=mainBank(k);
  // Public banking counter. The private service area ends at the screen.
  rect(m.wood,f,5.13,2.918,-8.29,10.401,4.267,.208);
  rect(m.wood,f,5.13,1.291,-7.683,10.268,1.006,.892);
  rect(m.linen,f,5.13,1.826,-7.675,10.396,.146,.991);
  rect(m.vermilion,f,5.13,1.646,-7.223,10.371,.098,.043);
  rect(m.cove,f,5.13,3.719,-7.615,10.362,.122,.744);
  for (let i=0;i<4;i++) {
    const x=1.296+i*2.571;
    rect(m.clear,f,x,2.783,-7.471,2.541,1.73,.052);
    rect(m.silver,f,x-1.236,2.799,-7.465,.084,1.881,.164);
    rect(m.ink,f,x,3.411,-7.356,1.791,.346,.098);
    rect(m.vermilion,f,x,3.409,-7.293,.938,.152,.046);
    k.sign(m.white,f,String(i+1),[x-.695,3.411,-7.302],.139,.251,.03);
    rect(m.ink,f,x+.621,2.109,-7.836,.503,.293,.061);
    rect(m.bronze,f,x+.621,1.951,-7.829,.065,.113,.061);
    rect(m.cove,f,x,5.032,-5.618,1.821,.119,.676);
    k.foot(f(x,hall,-6.443),.587);
    k.foot(f(x,hall,-7.415),1.014);
    const seat=f(x,hall+.501,-6.443);
    rect(m.leather,f,x,hall+.492,-6.443,.582,.117,.529);
    rect(m.leather,f,x,hall+.717,-6.169,.582,.523,.098);
    drum(m.bronze,[seat[0],hall+.216,seat[2]],.049,.433,.049,8);
    drum(m.silver,[seat[0],hall+.029,seat[2]],.272,.058,.272,10);
  }
  for (let i=0;i<3;i++) {
    const x=2.823+i*2.507;
    k.foot(f(x,hall,-3.47),.39);
    drum(m.silver,f(x,hall+.428,-3.47),.033,.857,.033,7);
    drum(m.bronze,f(x,hall+.042,-3.47),.177,.074,.213,7);
    rect(m.vermilion,f,x,hall+.844,-3.47,.151,.118,.151);
    if (i) rect(m.vermilion,f,x-1.25,hall+.845,-3.472,2.471,.081,.029);
  }
  for (const u of [-5.61,8.621]) planter(k,f(u,hall,-1.617),1.278);
  for (let i=0;i<2;i++) {
    const z=5.421+i*1.482;
    k.box(m.silver,17.686,1.969,z,1.087,2.319,1.309);
    k.box(m.vermilion,18.23,2.931,z,.055,.189,1.276);
    k.box(m.ink,18.242,2.206,z,.095,.543,.721);
    k.box(m.glassBlue,18.302,2.226,z,.042,.449,.612);
    k.box(m.bronze,18.392,1.759,z,.37,.085,.978);
  }
}

export function brightHall(k: Bright) {
  const { m, box, drum } = k;
  const right=17.183, left=-1.342;
  box(m.marble,right,2.902,-1.32,.235,4.291,28.07);
  box(m.marble,left,2.902,8.84,.216,4.297,7.883);
  box(m.marble,xDoor,4.141,zFront-.137,3.462,1.152,.267);
  for (const s of pair) {
    const a=s<0?left:xDoor+width, b=s<0?xDoor-width:right;
    box(m.marble,(a+b)/2,2.302,zFront-.239,b-a,2.989,.472);
    box(m.gold,(a+b)/2,hall+.072,zFront+.013,b-a,.127,.052);
    box(m.gold,xDoor+s*width,2.196,zFront+.022,.106,2.787,.087);
    box(m.bronze,xDoor+s*width,hall+.004,8.844,.177,.011,7.279);
  }
  cove(k,left+.138,right-.134,1,true);
  box(m.gold,7.876,low,zFront+.029,18.586,.111,.061);
  box(m.lamp,7.876,low+.089,zFront+.025,18.569,.033,.079);
  box(m.white,7.873,4.829,9.481,18.523,.222,6.457);
  box(m.gold,7.873,4.721,6.261,18.49,.069,.059);
  for (const z of [7.066,9.125,11.304]) for (let i=0;i<8;i++) {
    const x=-.31+i*2.32;
    drum(m.gold,[x,4.696,z],.114,.047,.114,9);
    drum(m.lamp,[x,4.663,z],.081,.023,.081,9);
  }
  for (const x of [4.035,12.314]) box(m.bronze,x,hall+.004,8.867,.136,.009,7.297);
  for (const z of [6.427,10.994]) {
    for (const s of pair) box(m.bronze,xDoor+5.212*s,hall+.006,z,6.875,.013,.143);
  }
  for (const x of [4.298,5.396,6.091,10.314]) planter(k,[x,hall,5.826],x===4.298?1.47:.877,x!==4.298);
  planter(k,[15.378,hall,6.587],1.579);
  planter(k,[1.184,hall,11.463],.943);
  // Waiting bench to the right of the lifts.
  box(m.wood,16.271,1.026,9.47,.754,.446,3.114);
  box(m.leather,16.578,1.549,9.47,.193,.714,3.114);
  for (const z of [8.452,9.482,10.512]) {
    k.foot([16.271,hall,z],.711);
    box(m.linen,16.224,1.318,z,.742,.171,.991);
  }
  visitorDesk(k);
  liftHall(k);
  bankHall(k);
}
