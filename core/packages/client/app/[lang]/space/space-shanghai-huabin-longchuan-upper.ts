import { block, localFace, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { portal, windowBay } from './space-shanghai-huabin-longchuan-north';
import { bay, condenser, roof, surfaces, yard } from './space-shanghai-huabin-longchuan-rows';
import { longchuanYards } from './space-shanghai-huabin-longchuan-shells-plan';
import { upperKey, upperOrigin, upperRows, type UpperRow } from './space-shanghai-huabin-longchuan-upper-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Plot } from './space-xuhui-plot';

type Trim=ReturnType<typeof surfaces>;
const relative=([x,z]:Point):Point=>[x-upperOrigin[0],z-upperOrigin[1]];

function oculus(m:Trim,f:Face,u:number,h:number){
  const at=(i:number,r:number,d:number)=>f(u+r*Math.cos(i*Math.PI/8),h+r*Math.sin(i*Math.PI/8),d);
  for(let j=0;j<16;j++){
    m.windows[0].triangle(f(u,h,.047),at(j,.476,.047),at(j+1,.476,.047));
    m.chalk.quad(at(j,.465,.064),at(j,.529,.064),at(j+1,.529,.064),at(j+1,.465,.064));
  }
  sheet(m.chalk,f,h-.46,h+.46,u-.027,u+.027,.096);
  sheet(m.chalk,f,h-.029,h+.029,u-.47,u+.47,.094);
}

// Above the shop canopies the landings have dark, rectangular lights.
// Narrow windows flank each landing. Only the western block has oculi.
function shopRear(m:Trim,f:Face,row:UpperRow){
  const {pitch,eave,step}=row;
  for(let i=0;i<row.groups;i++){
    const x=step*(i+.5);
    portal(m,f,x);
    for(const sign of [-1,1]){
      const u=x+sign*step*.336;
      m.grey.strut(f(u,.071,.127),f(u,eave,.127),.092,6);
      for(const k of [1,3,5])box(f,m.grey,u,k*pitch+.147,.059,.132,.093,.244);
    }
    for(let k=0;k<6;k++){
      const h=k*pitch;
      if(k){
        const y=h+1.013;
        sheet(m.coal,f,y,y+1.457,x-.938,x+.938,.03);
        for(let j=-1;j<=1;j++){
          const u=x+j*.605;
          sheet(m.windows[2],f,y+.034,y+1.393,u-.269,u+.269,.052);
        }
        for(const h of [y+.618,y+1.139])sheet(m.coal,f,h,h+.057,x-.924,x+.924,.079);
        m.coal.quad(f(x-.269,y+.512,.076),f(x+.269,y+.792,.076),
          f(x+.269,y+.849,.076),f(x-.269,y+.569,.076));
      }
      for(const j of [-2,-1,1,2]){
        const narrow=Math.abs(j)===1;
        const u=x+j*(narrow?.173:.207)*step;
        const r=narrow?.534:1.011,y=h+1.069;
        const n=139*i+13*k+7*j+25;
        windowBay(m,f,u,y,r,1.512,n);
        if(k===0)continue;
        if((n+k)%5<=1||k===1&&n%3===1){
          const count=narrow?7:11;
          box(f,m.grey,u,y-.062,.17,r*2+.193,.119,.547);
          for(const v of [y+.187,y+1.293])sheet(m.grey,f,v,v+.042,u-r-.067,u+r+.067,.419);
          for(let b=0;b<=count;b++){
            const a=u+(b/count-.5)*(2*r+.124);
            sheet(m.chalk,f,y,y+1.641,a-.018,a+.018,.407);
          }
          if(n%3)box(f,m.grey,u,y+1.649,.143,r*2+.191,.074,.561);
        }
        if(!narrow&&n%4===2)condenser(m,f,u+.217,y-.476,.092);
      }
    }
  }
}

// Recessed stair landings lie on the north side of the western block.
// Each reveal returns into the actual cut in the building shell.
function rear(m:Trim,p:Face,row:UpperRow,phase:number){
  const {pitch,eave,r,depth,half,recesses}=row;
  const back:Face=(x,y,d=0)=>p(-x,y,-r-d);
  if(row===upperRows[1])return shopRear(m,back,row);
  for(const {start,end}of row.rear){
    const n=Math.round((end-start)/3.482),step=(end-start)/n;
    box(back,m.dark,-(end+start)*.5,.22,.032,end-start,.492,.124);
    for(let j=0;j<n;j++){
      const u=-start-step*(j+.5);
      const stair=!recesses.length&&j%4===2;
      for(let k=0;k<6;k++){
        if(!k&&stair){portal(m,back,u);continue;}
        const y=k*pitch;
        if(stair)oculus(m,back,u,y+1.266);
        else{
          windowBay(m,back,u,y+1.079,.932,1.568,k*7+j*13+phase);
          if(k>0&&(j*5+k)%7===1)condenser(m,back,u+.219,y+.622,.094);
        }
      }
      if(j%4===0)m.grey.strut(back(u+1.347,.036,.102),back(u+1.347,eave,.102),.081,6);
    }
  }
  for(const [j,x]of recesses.entries()){
    const inner:Face=(u,y,d=0)=>back(u-x,y,d-depth);
    const scaled:Face=(u,y,d=0)=>inner(u*.839,y,d);
    portal(m,scaled,0);
    for(let k=0;k<6;k++){
      if(k)oculus(m,inner,0,k*pitch+1.439);
      for(const sign of [-1,1]){
        const side:Face=(u,y,d=0)=>inner((half-d)*sign,y,depth*.517+sign*u);
        windowBay(m,side,0,k*pitch+.981,.673,1.457,k*13+j);
      }
    }
  }
}
export function upperFacade(m:Trim,row:UpperRow,phase:number,relative:(p:Point)=>Point){
  const {length,width,angle,pitch,eave,east,balconies,projection,r,step}=row;
  const p=localFace(...relative(east),angle),f:Face=(u,y,d=0)=>p(u,y,r+d);
  botanySlab(m.g,row.shell.map(relative),eave-.137,m.enamel.material);
  box(p,m.chalk,-length/2,eave-.053,0,length+.541,.222,width+.489);
  const ridge:Face=(u,y,v=0)=>p(v,y,-u);
  roof(m,ridge,row);
  for(const [i,x]of balconies.entries())bay(m,f,x,projection,pitch,i+phase,true);
  for(let j=0;j<row.groups;j++){
    const x=-step*(j+.5);
    for(let k=0;k<6;k++){
      const y=k*pitch;
      for(const sign of [-1,1]){
        const u=x+step*.369*sign;
        windowBay(m,f,u,y+1.074,.953,1.591,j+13*k+phase);
        if(k>0&&(k-j+sign)%3===0)condenser(m,f,u+.313*sign,y+.698,.076);
      }
      sheet(m.grey,f,y+.103,y+.151,x-step*.5,x+step*.5,.023);
    }
    m.grey.strut(f(x,.082,.129),f(x,eave,.129),.094,6);
  }
  for(const side of [-1,1]){
    const end:Face=(u,y,d=0)=>p((side<0?-length:0)+side*d,y,-side*u);
    box(end,m.dark,0,.214,.036,width,.522,.069);
    for(let k=0;k<6;k++){
      const y=k*pitch;
      if(k>0)sheet(m.grey,end,y+.149,y+.194,-r,r,.043);
      for(const x of [-1.032,1.032])windowBay(m,end,x,y+1.104,.742,1.478,9*k+phase);
      if(k>0&&k%2===phase)condenser(m,end,-1.038,y+.638,.098);
    }
  }
  rear(m,p,row,phase);
}
export const longchuanUpper:ShanghaiSite={
  key:upperKey,ways:[],requires:[163798693],
  build(lots,material,font){
    const site=block('Longchuan upper row',upperOrigin,lots,material),m=surfaces(site);
    upperRows.forEach((row,i)=>upperFacade(m,row,i,relative));
    yard(m,new Plot(material,font,0,0,upperKey+' planting'),longchuanYards.findIndex(v=>v.key===upperKey),relative);
    for(const batch of m.batches)batch.flush();
    return site.group();
  },
};
