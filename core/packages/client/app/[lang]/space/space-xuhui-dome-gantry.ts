import type { Plot } from './space-xuhui-plot';
import type { Facade } from './space-xuhui-elements';
import { facade } from './space-xuhui-elements';
import { centre, fanAngle } from './space-xuhui-dome-shell';
import { plaza as floor, right } from './space-xuhui-survey';

// Preserved inclined raw-material conveyor. The level survey drawing shows
// the four-legged transfer tower and two intermediate portal supports.
const head=48.17, foot=104.21, side=2.235;
const level=(u:number)=>floor+16.108-(u-head)*.291;
const soffit=(u:number)=>level(u)-3.258;
const toe=foot-3.258/.291;

function bent(f:Facade,u:number,h:number) {
  for(const s of [-1,1]) {
    const v=s*1.998;
    f.box('precast',u,floor+.201,v,.927,.451,.872);
    f.box('weathered',u,(floor+h)/2,v,.453,h-floor,.458);
    f.box('shadow-alloy',u,h-.287,v,.692,.089,.574);
    for(const k of [-1,1])f.box('steel',u+.217*k,h-.238,v,.102,.083,.374);
    f.beam('liner',[u+.229,h-.516,v+.227*s],[u+.169,h-.17,v+.233*s],.037);
  }
  const count=Math.max(1,Math.floor((h-floor)/3.186));
  for(let j=1;j<=count;j++){
    const y=floor+(h-floor)*j/count-.184;
    f.box('weathered',u,y,0,.391,.318,3.624);
    f.box('honey',u,y-.167,0,.081,.038,1.732);
  }
}

function transferHouse(f:Facade) {
  const u=47.171;
  const y=floor;
  for(const d of [-1.529,1.529])bent(f,u+d,y+13.42);
  for(const s of [-1,1]){
    for(let j=1;j<=4;j++)f.box('weathered',u,y+j*3.36-.18,s*1.978,3.065,.348,.411);
    for(const d of [-1.549,1.549])f.box('weathered',u+d,y+15.186,s*2.006,.436,4.392,.436);
    f.box('precast',u,y+13.709,s*2.026,4.499,.683,.335);
    f.box('gfrc',u,y+14.078,s*2.111,4.658,.146,.197);
    f.box('weathered',u,y+17.041,s*2.033,4.451,.545,.428);
    f.box('weathered',u+1.724*s,y+16.547,0,.426,1.073,4.267);
    f.box('liner',u+1.942*s,y+16.141,0,.076,.239,4.218);
    f.box('steel',u,y+17.429,s*2.39,4.431,.076,.111);
    for(const d of [-1.82,1.82])f.box('steel',u+d,y+17.514,s*2.411,.087,.143,.087);
  }
  f.box('weathered',u,y+17.383,0,4.584,.241,4.95);
  f.box('panel',u,y+17.536,0,4.665,.084,5.021);
  for(let j=0;j<6;j++)f.box('steel',u,y+17.604,-2.269+j*.91,4.723,.053,.047);
  f.box('shadow-alloy',u,y+14.303,0,2.43,.541,2.07);
  for(const d of [-.999,.999]){
    f.beam('steel',[u+d,y+14.488,0],[u+d,y+16.828,0],.063);
    f.box('gfrc',u+d,y+15.281,0,.548,1.003,1.973);
  }
}

function sidePanels(p:Plot,f:Facade,s:number) {
  const near=s===1?head:toe,far=s===1?toe:head;
  const v=side*s;
  p.quad('weathered',f.at(near,soffit(near),v),f.at(far,soffit(far),v),
    f.at(far,level(far),v),f.at(near,level(near),v));
  const end=f.at(foot,level(foot),v),low=f.at(toe,soffit(toe),v),high=f.at(toe,level(toe),v);
  p.tri('weathered',s===1?low:end,s===1?end:low,high);
  f.beam('gfrc',[head,soffit(head)+.178,v],[toe,soffit(toe)+.178,v],.104,4,.289);
  f.beam('shadow-alloy',[head,level(head)-.133,v],[foot,level(foot)-.133,v],.146,4,.081);
  for(let j=0;j<13;j++){
    const u=head+(j+.52)*4.138;
    const y=level(u)-1.028;
    f.beam('seam',[u-2.069,Math.max(floor,soffit(u-2.069)+.227),v],[u-2.069,level(u-2.069)-.087,v],.047);
    if(y<floor+.279)continue;
    // Ventilation blocks are set out horizontally within the inclined wall.
    f.box('gfrc',u,y,v+s*.025,1.414,.848,.089);
    f.box('slot',u,y,v+s*.078,1.273,.731,.028);
    for(let n=-2;n<=2;n++)f.box('weathered',u+.213*n,y,v+s*.113,.038,.748,.062);
    for(const h of [-.182,0,.182])f.box('weathered',u,y+h,v+s*.114,1.303,.036,.068);
    f.box('precast',u,y-.425,v+s*.106,1.532,.086,.166);
  }
}

export function domeGantry(p:Plot) {
  p.surface('weathered','concrete',0xbdb9ae,.039,.81,.019);
  const f=facade(p,...centre,right-fanAngle(2));
  transferHouse(f);
  for(const u of [65.14,81.706])bent(f,u,soffit(u));
  const v=side+.109;
  p.quad('precast',f.at(head,level(head),v),f.at(foot,level(foot),v),
    f.at(foot,level(foot),-v),f.at(head,level(head),-v));
  p.quad('gfrc',f.at(head,soffit(head),-side),f.at(toe,soffit(toe),-side),
    f.at(toe,soffit(toe),side),f.at(head,soffit(head),side));
  for(const s of [-1,1]){
    sidePanels(p,f,s);
    f.beam('steel',[head,level(head),s*v],[foot,level(foot),s*v],.091,4,.156);
    f.beam('silver',[head,level(head)+.063,s*1.564],[foot,level(foot)+.063,s*1.564],.061);
  }
  for(let j=1;j<13;j++){
    const u=head+j*4.138;
    f.box('zinc',u,level(u)+.038,0,.149,.079,4.714);
    for(const s of [-1,1])f.box('steel',u,level(u)+.116,s*1.564,.224,.066,.183);
  }
  // The last span enters a concrete collar in the south lawn.
  const run=foot-toe+.481;
  for(const s of [-1,1]){
    f.box('precast',toe+run*.5,floor+.038,s*2.415,run,.197,.34);
    f.box('liner',toe+run*.5,floor+.141,s*2.404,run,.014,.093);
  }
  f.box('precast',foot+.371,floor+.012,0,.235,.148,4.794);
  f.box('slot',foot+.111,floor+.037,0,.331,.042,4.503);
  for(let j=-14;j<=14;j++)f.box('steel',foot+.111,floor+.068,j*.15,.339,.027,.082);
  // Close the underside while leaving the head partially open.
  f.box('gfrc',head-.012,(level(head)+soffit(head))/2,0,.09,3.312,4.461);
}
