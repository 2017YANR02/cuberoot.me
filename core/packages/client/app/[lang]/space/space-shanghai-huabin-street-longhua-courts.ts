import { between, length, localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import { courtCenters, courtFences, courtFloods, courtPosts, courtU } from './space-shanghai-huabin-street-longhua-plan';
import { bankLevel } from './space-shanghai-huabin-street-shore-reach-axis';
import { tianAngle, tianPoint } from './space-shanghai-huabin-street-tian-axis';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';

function markings(p:Plot,v:number) {
  const base=localFace(...tianPoint(courtU,v),tianAngle);
  const at=(x:number,z:number)=>base(x,bankLevel+.014,z);
  const rect=(k:string,x:number,z:number,w:number,d:number)=>{
    const l=x-w/2,r=x+w/2,b=z-d/2,t=z+d/2;
    p.quad(k,at(l,b),at(l,t),at(r,t),at(r,b));
  };
  const arc=(z:number,r:number,start:number,end:number,n:number)=>{
    const q=(i:number,dr=0)=>{
      const a=start+(end-start)*i/n;
      return at((r+dr)*Math.cos(a),z+(r+dr)*Math.sin(a));
    };
    for(let i=1;i<=n;i++)p.quad('chalk',q(i-1,-.037),q(i,-.037),q(i,.037),q(i-1,.037));
  };
  rect('chalk',0,0,14.761,.081);
  arc(0,1.735,0,Math.PI*2,32);
  for(const side of [-1,1]){
    const d=13.842*side;
    rect('chalk',0,d,14.899,.083);
    rect('chalk',side*7.408,0,.083,27.601);
    for(const s of [-1,1]){
      rect('chalk',s*2.447,d-side*2.898,.071,5.737);
      rect('chalk',s*6.607,d-side*1.488,.071,2.991);
    }
    const line=d-side*5.776;
    rect('chalk',0,line,4.964,.073);
    arc(line,1.735,0,Math.PI*2,24);
    const angle=side>0?Math.PI:0;
    arc(d-side*1.598,1.235,angle,angle+Math.PI,16);
    arc(d-side*1.598,6.756,angle+.204,angle+Math.PI-.204,36);
  }
}

function hoop(p:Plot,face:Face,angle:number) {
  const base=bankLevel;
  p.box('upright',...face(0,base+.093),.615,.193,.688,angle);
  p.box('post',...face(0,base+1.517),.185,2.918,.228,angle);
  p.box('upright',...face(0,base+.978),.314,1.719,.352,angle);
  p.beam('post',face(0,base+1.849),face(0,base+3.386,1.751),.136);
  p.beam('post',face(0,base+2.926),face(0,base+3.384,1.79),.153);
  for(const s of [-1,1]){
    p.beam('post',face(0,base+2.663,.952),face(s*.633,base+3.406,1.772),.053);
    p.box('post',...face(s*.853,base+3.48,1.817),.064,1.123,.092,angle);
    p.box('post',...face(0,base+3.48+s*.546,1.817),1.737,.064,.092,angle);
  }
  p.quad('board',face(-.837,base+2.946,1.81),face(.837,base+2.946,1.81),
    face(.837,base+4.012,1.81),face(-.837,base+4.012,1.81));
  for(const s of [-1,1]){
    p.box('chalk',...face(s*.288,base+3.291,1.882),.041,.443,.021,angle);
    p.box('chalk',...face(0,base+3.291+s*.206,1.882),.588,.039,.021,angle);
  }
  p.box('red',...face(0,base+3.052,1.966),.126,.064,.227,angle);
  const ring=(i:number,f=0)=>{
    const r=.226-.103*f,a=Math.PI*i/8+f*.269;
    return face(r*Math.cos(a),base+3.048-f*.412,2.272+r*Math.sin(a));
  };
  for(let j=0;j<16;j++){
    p.beam('red',ring(j),ring(j+1),.026);
    if(j%2===0){
      p.beam('net',ring(j),ring(j,1),.009,3);
      p.beam('net',ring(j),ring(j-2,1),.009,3);
    }
  }
}

function mesh(p:Plot,path:Plan) {
  const outline=(point:Point,y:number):Vec3=>[point[0],bankLevel+y,point[1]];
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],len=length(a,b),n=Math.max(1,Math.round(len/2.776));
    const q=(s:number,h:number)=>outline(between(a,b,s/len),h);
    const steps=Math.round(len/.195);
    for(let j=0;j<n+(i===path.length-1?1:0);j++){
      const s=len*j/n;
      p.beam('post',q(s,-.034),q(s,3.923),.082,5);
      p.beam('post',q(s,.011),q(s,.194),.163,5);
    }
    for(const h of [.078,1.927,3.833])p.beam('post',q(0,h),q(len,h),.039);
    for(let j=1;j<steps;j++){
      const u=len*j/steps;
      p.quad('weave',q(u-.006,.081),q(u+.006,.081),q(u+.006,3.815),q(u-.006,3.815));
    }
    for(let j=1;j<20;j++){
      const h=.076+j*.188;
      p.quad('weave',q(0,h-.006),q(len,h-.006),q(len,h+.006),q(0,h+.006));
    }
  }
}

export function longhuaCourts(p:Plot) {
  p.paint('post',0x3a4a51,.427,.577,.043);
  p.paint('upright',0x32638f,.044,.811,.03);
  p.paint('net',0xc8cec8,.174,.594,.084);
  p.paint('red',0xbc543d,.177,.517,.038);
  p.paint('chalk',0xe2e6dc,.038,.793,.097);
  p.surface('board','clear',0xb0c0c1,.162,.209,.017,true);
  p.surface('weave','aluminium',0x45534f,.318,.587,.023,true);
  for(const v of courtCenters)markings(p,v);
  for(const {point,side} of courtPosts){
    const angle=tianAngle+(side>0?Math.PI:0);
    hoop(p,localFace(...point,angle),angle);
  }
  for(const path of courtFences)mesh(p,path);
  for(const {point,side,y} of courtFloods){
    const f=localFace(...point,tianAngle);
    p.beam('post',f(0,y-.048),f(0,y+7.718),.126,6);
    p.beam('post',f(0,y+6.971,-.604),f(0,y+6.971,.604),.087);
    for(const s of [-1,1]){
      p.box('post',...f(0,y+6.807,s*.45),.384,.309,.496,tianAngle);
      p.box('globe',...f(-.156*side,y+6.651,s*.45),.276,.026,.401,tianAngle);
    }
  }
}
