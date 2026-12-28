import { localFace, type Face } from './space-shanghai-block';
import { axis, fill, sheet, strip, upper, type Hall } from './space-shanghai-west-art-centre-kit';

// A temporary design-fair arrangement. The display islands, perforated
// partitions and crate furniture can be removed independently of the shell.
function chair(p:Hall,at:Face,x:number,d:number,base:number) {
  const seat:Face=(u,y,v=0)=>at(x+u,base+y,d+v);
  for(const s of [-1,1]){
    const u=s*.284;
    p.steel.chain([seat(u,.636,-.332),seat(u,.062,-.298),seat(u,.022,-.246),
      seat(u,.022,.217),seat(u,.055,.259),seat(u,.443,.247),seat(u,.431,-.303)],.034);
    p.rail.strut(seat(u,.647,-.324),seat(u,.633,.212),.043);
    p.steel.strut(seat(u,.648,.197),seat(u,.396,.229),.033);
  }
  fill(p.oak,-.293,.293,.376,.433,-.309,.259,seat);
  fill(p.linen,-.262,.262,.416,.475,-.24,.245,seat);
  const back:Face=(u,y,v=0)=>seat(u,y,v-.313-(y-.433)*.204);
  fill(p.oak,-.302,.302,.387,.818,-.032,.017,back);
  fill(p.linen,-.26,.26,.493,.791,.003,.063,back);
}

// Crate furniture with recessed panels and corner battens. Long members run
// along the visible grain. Feet are inset below the front face of the crate.
function crate(p:Hall,at:Face,x:number,z:number,y:number,w:number,h:number,d:number) {
  const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2;
  fill(p.walnut,l+.061,r-.061,y-.019,y+.093,b+.041,f-.041,at);
  fill(p.oak,l+.007,r-.007,y+.061,y+h-.04,b+.021,f-.021,at);
  fill(p.oak,l-.014,r+.014,y+h-.05,y+h,b-.012,f+.012,at);
  for(const side of [-1,1]){
    const t=z+side*d/2;
    for(const u of [l+.034,r-.034])fill(p.walnut,u-.032,u+.032,y+.064,y+h-.042,t-.032,t+.032,at);
    fill(p.walnut,l+.018,r-.018,y+.047,y+.103,t-.034,t+.034,at);
  }
}

function plant(p:Hall,x:number,y:number,z:number) {
  fill(p.chalk,x-.278,x+.278,y-.021,y+.504,z-.268,z+.268);
  fill(p.walnut,x-.253,x+.253,y+.491,y+.521,z-.243,z+.243);
  for(let i=0;i<27;i++){
    const t=i*2.39996+.1*x,c=Math.cos(t),s=Math.sin(t),r=.238+.106*Math.cos(i*.8);
    const h=y+.861+.496*(i%7)/7;
    const root:[number,number,number]=[x+c*.043,y+.496,z+s*.043];
    const mid:[number,number,number]=[x+c*r,h,z+s*r];
    const tip:[number,number,number]=[x+c*(r+.147),h-.064,z+s*(r+.147)];
    for(const sign of [-1,1]){
      const outer:[number,number,number]=[x+c*r*.617+s*.055*sign,h-.116,z+s*r*.617-c*.055*sign];
      const leaf=i%4?p.leaf:p.sage;
      leaf.triangle(root,mid,outer);
      leaf.triangle(outer,mid,tip);
    }
  }
}

// The lamp lens is a real downward-facing disk. The suspended tracks line
// up with the five long service bars carried by the original roof trusses.
function track(p:Hall,at:Face,y:number,w:number) {
  for(const x of [-w*.422,w*.422])p.shadow.strut(at(x,y,0),at(x,10.902,0),.023);
  fill(p.shadow,-w/2,w/2,y-.067,y+.056,-.067,.067,at);
  for(const x of [-w*.374,0,w*.374]){
    const bottom=y-.36;
    fill(p.steel,x-.108,x+.108,y-.135,y-.027,-.048,.048,at);
    p.shadow.strut(at(x,y-.109),at(x,bottom),.204,8);
    const ring=(i:number,h:number)=>at(x+.102*Math.cos(i*Math.PI/4),h,.102*Math.sin(i*Math.PI/4));
    for(let i=0;i<8;i++){
      p.light.triangle(at(x,bottom),ring(i,bottom),ring(i+1,bottom));
      p.shadow.triangle(at(x,y-.109),ring(i+1,y-.109),ring(i,y-.109));
    }
  }
}

function display(p:Hall,x:number,z:number,y:number,dir:number,mode:number) {
  const at=localFace(x,z,dir===1?0:Math.PI);
  const w=mode===2?4.137:3.547;
  fill(p.chalk,-w,w,y-.011,y+3.173,-1.793,-1.628,at);
  const side=mode%2?1:-1;
  fill(p.chalk,w*side-.083,w*side+.083,y-.01,y+3.171,-1.743,.418,at);
  fill(p.shadow,-w+.079,w-.079,y+.009,y+.137,-1.65,-1.604,at);
  // Reversible slotted wall with steel shelf pins and two rails for samples.
  sheet(p.mesh,at,-w+.372,w-.372,y+.673,y+2.721,-1.521);
  for(const u of [-w+.315,0,w-.315])fill(p.rail,u-.039,u+.039,y+.592,y+2.805,-1.642,-1.482,at);
  for(const h of [y+.662,y+2.723])fill(p.rail,-w+.325,w-.325,h-.044,h+.044,-1.588,-1.473,at);
  for(let j=0;j<5;j++){
    const u=.847*(j-2),h=y+1.148+.102*((j+mode)%3);
    const board=[p.woodSample,p.walnut,p.linen,p.oak,p.enamel][(mode+j)%5];
    fill(board,u-.237,u+.237,h,h+.791,-1.502,-1.427,at);
    p.rail.strut(at(u,h+.789,-1.479),at(u,y+2.723,-1.506),.018);
    fill(p.chalk,u-.15,u+.15,h-.086,h-.028,-1.515,-1.472,at);
  }
  fill(p.chalk,-w+.435,w-.435,y-.022,y+.162,-.996,1.511,at);
  fill(p.shadow,-w+.526,w-.526,y+.143,y+.193,-.919,1.452,at);
  fill(p.floor,-w+.47,w-.47,y+.178,y+.212,-.969,1.479,at);
  const level=y+.212;
  if(mode===1||mode===3){
    chair(p,at,-1.283,.25,level);
    chair(p,at,1.283,.25,level);
    crate(p,at,0,.48,level,.797,.382,.605);
  }else{
    const span=mode===2?3.9:2.726;
    for(const u of [-span*.41,span*.41]){
      p.steel.chain([at(u,level+.713,-.236),at(u,level+.016,-.298),
        at(u,level+.016,.705),at(u,level+.713,.63)],.051);
    }
    fill(mode===2?p.oak:p.walnut,-span/2,span/2,level+.695,level+.768,-.378,.823,at);
    for(const u of [-span*.324,span*.324]){
      fill(p.steel,u-.033,u+.033,level-.012,level+.416,.955,1.312,at);
      fill(p.linen,u-.383,u+.383,level+.39,level+.462,.927,1.335,at);
    }
  }
  track(p,at,y===0?4.691:9.451,2*w-.322);
}

function cafe(p:Hall) {
  // A glass-walled coffee bar and crate seating. Wide through aisle east of
  // the counter. Keep the centre of the sliding entry completely clear.
  const back=localFace(60.302,11.911,-Math.PI/2);
  fill(p.walnut,-3.878,3.42,-.021,2.813,-.178,.077,back);
  for(const y of [.934,1.646,2.274]){
    fill(p.oak,-3.721,3.29,y-.068,y,.065,.418,back);
    strip(p,back,-.212,y-.162,.266,6.901,true);
  }
  fill(p.shadow,-3.317,2.931,-.024,.12,1.431,2.063,back);
  fill(p.oak,-3.408,3.038,.074,.974,1.351,2.153,back);
  for(let i=0;i<34;i++){
    const u=-3.298+i*.188;
    fill(p.walnut,u-.021,u+.021,.108,.901,2.127,2.17,back);
  }
  fill(p.chalk,-3.469,3.105,.907,1.008,1.278,2.247,back);
  strip(p,back,-.15,.822,2.149,6.418,true);
  fill(p.steel,-1.859,-.923,1.001,1.452,1.4,1.911,back);
  fill(p.shadow,-1.786,-.99,1.068,1.353,1.881,1.961,back);
  for(const u of [-1.556,-1.201]){
    p.rail.strut(back(u,1.14,1.971),back(u,1.36,1.971),.058,6);
    fill(p.rail,u-.079,u+.079,1.357,1.395,1.893,2.012,back);
  }
  for(const u of [.48,.98,1.48]){
    fill(p.linen,u-.197,u+.197,1.006,1.079,1.488,1.899,back);
    fill(p.chalk,u-.184,u+.184,1.073,1.107,1.501,1.886,back);
  }
  for(let i=0;i<3;i++){
    const z=17.813+i*3.391;
    crate(p,axis,62.228,z,-.009,2.265,.741,.816);
    for(const s of [-1,1])crate(p,axis,62.221,z+s*.989,-.009,1.943,.452,.519);
    for(const x of [61.54,62.934])p.shadow.strut([x,2.687,z],[x,4.209,z],.022);
    strip(p,axis,62.237,2.604,z,1.711,true);
  }
  fill(p.walnut,65.537,66.192,.996,1.082,15.652,25.529);
  for(const z of [16.34,18.379,20.418,22.457,24.496]){
    fill(p.steel,65.847,66.105,-.031,1.043,z-.041,z+.041);
    fill(p.shadow,64.912,65.313,-.014,.036,z-.203,z+.203);
    p.rail.strut([65.113,.031,z],[65.113,.746,z],.063,6);
    fill(p.oak,64.895,65.336,.719,.794,z-.211,z+.211);
  }
  plant(p,61.104,-.009,7.083);
  plant(p,64.171,-.009,25.917);
}

function reception(p:Hall) {
  const at=localFace(50.642,7.71,Math.PI);
  fill(p.shadow,-3.912,3.912,-.022,.161,-.378,.401,at);
  fill(p.oak,-4,4,.108,.972,-.451,.441,at);
  fill(p.frame,-4.104,4.104,.911,1.031,-.507,.535,at);
  fill(p.enamel,-4.011,4.011,.179,.908,.413,.463,at);
  strip(p,at,0,.813,.449,7.924,true);
  for(const u of [-2.418,.166,2.557]){
    fill(p.shadow,u-.307,u+.307,1.186,1.546,-.169,-.109,at);
    fill(p.steel,u-.058,u+.058,1.028,1.249,-.187,-.132,at);
    fill(p.linen,u+.465,u+.766,1.021,1.087,-.011,.324,at);
  }
  plant(p,45.727,0,7.719);
  plant(p,55.549,0,7.788);
}

export function fitout(p:Hall) {
  reception(p);
  cafe(p);
  display(p,32,3,0,1,0);
  display(p,22,21,0,-1,1);
  display(p,1.7,21,0,-1,2);
  display(p,-23,21,0,-1,3);
  display(p,-45,-9,upper,-1,3);
  display(p,-31,-21,upper,1,0);
  display(p,-13,-21,upper,1,1);
  display(p,7,-9,upper,-1,2);
}
