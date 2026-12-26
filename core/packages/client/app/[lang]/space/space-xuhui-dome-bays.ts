import type { Plot } from './space-xuhui-plot';
import type { Facade } from './space-xuhui-elements';
import { facade } from './space-xuhui-elements';
import { centre, fanAngle, pitch, sides, skirt, slopeWidth } from './space-xuhui-dome-shell';
import { plaza as floor, polar, right } from './space-xuhui-survey';
import signs from './space-shanghai-inscriptions.json';

const glass=42.01;
const w=glass*slopeWidth-.205;
const top=6.181;

// The doors sit 2.67 m back from the lip. Only the lower glass in the
// public bays is transmissive, with a lit backing at night. The upper
// transom and screened service bays retain the skyline reflection.
function glazing(p:Plot,f:Facade,u:number,width:number,lit:boolean) {
  const y=floor;
  if(lit){
    f.box('gallery-wash',u,y+1.682,glass-.491,width,3.381,.084);
    f.box('shadow-alloy',u,y+4.744,glass-.492,width,2.861,.078);
    for(const s of [-1,1]){
      f.box('bronze',u+s*(width/2-.07),y+1.71,glass-.321,.108,3.298,.28);
      f.box('rib-glow',u+s*(width/2-.159),y+1.736,glass-.387,.049,3.282,.027);
    }
    p.quad('curtain',f.at(u-width/2,y,glass),f.at(u+width/2,y,glass),
      f.at(u+width/2,y+4.88,glass),f.at(u-width/2,y+4.88,glass));
    f.box('pane',u,y+5.503,glass-.064,width,1.296,.125);
  }else {
    f.box('frit',u,y+top/2,glass-.066,width,top,.133);
    f.box('pane',u,y+5.497,glass+.013,width,1.281,.017);
  }
  f.box('slot',u,y+4.847,glass+.038,width,.058,.095);
  if(lit)f.box('bronze',u,y+3.305,glass+.038,width,.079,.086);
  for(let j=-2;j<=2;j++){
    const a=u+j*width/4;
    f.box('bronze',a,y+top/2,glass+.057,.082,top,.146);
  }
  for(const h of [.055,top-.047]) f.box('bronze',u,y+h,glass+.062,width,.094,.151);
}

function door(f:Facade,u:number,width:number) {
  const y=floor;
  f.box('bronze',u,y+3.293,glass+.117,width,.109,.176);
  f.box('bronze',u,y+1.674,glass+.134,.111,3.245,.137);
  for(const s of [-1,1]){
    const x=u+s*(width*.5-.064);
    f.box('bronze',x,y+1.676,glass+.128,.063,3.241,.126);
    for(const h of [.37,1.675,2.918])f.box('shadow-alloy',x,y+h,glass+.203,.041,.118,.036);
    // Two separated safety bands are etched on each glass leaf. Leave
    // the area behind the pull handles clear.
    const span=width*.5-.334;
    for(const h of [1.035,1.097])f.box('rim',u+s*(span*.5+.219),y+h,glass+.039,span,.022,.016);
    f.box('bronze',u+s*width*.25,y+.12,glass+.093,width*.5-.162,.082,.031);
    const handle=u+s*.136;
    f.pole('bronze',handle,glass+.297,y+.552,y+1.829,.036,6);
    for(const h of [.646,1.741]){
      f.beam('bronze',[handle,y+h,glass+.295],[handle,y+h,glass+.112],.032,6);
      f.box('bronze',handle,y+h,glass+.1,.098,.103,.046);
    }
  }
  f.box('slot',u,y+.013,glass+.734,width+.168,.04,1.178);
  for(let k=0;k<5;k++)f.box('seam',u,y+.037,glass+.296+k*.214,width+.083,.012,.043);
}

function loadingDock(f:Facade,s:number) {
  const u=s*(w+.285)/2;
  f.box('shadow-alloy',u,floor+top/2,glass-.083,w-.195,top,.191);
  f.box('slot',u,floor+2.219,glass+.026,5.18,4.43,.068);
  for(let i=0;i<31;i++)f.box('steel',u,floor+.072+i*.139,glass+.073,4.811,.13,.073);
  for(const side of [-1,1]){
    const x=u+side*2.869;
    f.pole('slot',x,glass+.68,floor,floor+.778,.141);
    f.pole('honey',x,glass+.68,floor+.576,floor+.684,.15);
  }
  for(const s of [-1,1]){
    f.box('steel',u+s*2.503,floor+2.233,glass+.149,.136,4.469,.169);
    f.box('slot',u+s*1.562,floor+5.317,glass+.046,1.542,.544,.046);
    for(let j=-2;j<=2;j++)f.box('seam',u+s*1.562,floor+5.317+j*.094,glass+.125,1.477,.041,.121);
  }
  f.box('bronze',u,floor+4.432,glass+.218,5.401,.096,.458);
  f.box('honey',u,floor+4.37,glass+.246,4.837,.037,.072);
  f.box('exit',u,floor+4.896,glass+.041,.417,.173,.091);
}

function entry(p:Plot,i:number) {
  const name=String.fromCharCode(65+(sides-i)%sides);
  const a=fanAngle(i);
  const f=facade(p,...centre,-a);
  const y=floor;
  const publicBay='ABCDRGN'.includes(name);
  const main=name==='A'||name==='B';
  const width=w-.283;
  for(const side of [-1,1]){
    const u=side*(w+.283)/2;
    if(name==='K')loadingDock(f,side);
    else{
      glazing(p,f,u,width,publicBay);
      if(main) {
        for(const s of [-1,1])door(f,u+s*width/8,width/4);
      } else if('DEGJNQR'.includes(name)){
        door(f,u-side*width/8,width/4);
      }
    }
    f.box('gfrc',side*.231,y+3.092,(glass+skirt)*.5,.137,6.2,skirt-glass+.102);
    f.box('rim',side*.078,y+3.078,skirt-.018,.155,6.165,.064);
    f.box('slot',side*.174,y+3.094,skirt-.067,.027,6.162,.085);
    // The recessed canopy, expansion joint and light over each opening.
    const u0=side*.19, u1=side*glass*slopeWidth, u2=side*skirt*slopeWidth;
    p.slab('gfrc',[[u0,glass-.711],[u1,glass-.711],[u2,skirt],[u0,skirt]].map(([x,r])=>{
      const [px,,pz]=f.at(x,0,r);
      return [px,pz];
    }),y+top,y+6.371);
    f.box('slot',u,y+top-.004,(skirt+glass)*.5,.021,.021,skirt-glass);
    if(publicBay)f.box('rib-glow',u,y+top-.038,glass+.41,width-.42,.024,.054);
  }
  // Only the leading edge creates the common return. Gate letters are
  // recessed on both faces of the projecting concrete fin, like wayfinding
  // blades. A slim greenish glass inlay runs down the centre pier.
  const corner=a+pitch/2;
  const r=skirt/Math.cos(pitch/2);
  const g=facade(p,...polar(...centre,r,corner),-corner);
  g.box('gfrc',0,y+3.091,-1.301,.31,6.249,2.782);
  g.box(i===0||i===sides-1||i===sides-2?'beacon':'rim',0,y+3.093,.095,.166,6.197,.045);
  const next=String.fromCharCode(65+(2*sides-i-1)%sides);
  for(const side of [-1,1]){
    const [x,h,z]=g.at(.159*side,y+3.577,-1.207);
    p.text('lettering',side<0?name:next,x,h,z,.636,.868,-corner-side*right,.018);
  }
  f.box('shadow-alloy',0,y+6.391,skirt-.87,15.66,.251,2.177);
  f.box('rim',0,y+6.394,skirt+.233,15.835,.317,.087);
  if(!main)return;
  f.box('beacon',0,y+3.102,skirt+.023,.106,6.177,.019);
  const english=name==='B';
  for(let k=-3;k<=3;k++){
    const u=k*2.203;
    f.box('slot',u,y+6.921,45.208,.071,.727,.168);
    f.beam('steel',[u,y+6.622,44.911],[u,y+6.622,45.345],.078);
  }
  f.box('slot',0,y+6.815,45.369,15.809,1.517,.082);
  for(const h of [6.058,7.569])f.box('steel',0,y+h,45.379,15.849,.04,.131);
  f.label('beacon',english?'WEST BUND DOME':signs.westBundDome,0,y+6.841,45.427,
    english?14.973:14.031,english?1.465:1.401,.192);
}

export function domeBays(p:Plot) {
  p.surface('gfrc','concrete',0x988d86,.092,.776,.022);
  p.surface('frit','glazing',0x657973,.299,.344,.057);
  p.paint('gallery-wash',0x755c3e,.06,.63,11.27);
  p.paint('lettering',0xe8e3d5,.03,.73,.34);
  for(let i=0;i<sides;i++)entry(p,i);
}
