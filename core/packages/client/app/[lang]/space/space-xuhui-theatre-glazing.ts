import type { Plot } from './space-xuhui-plot';
import { facade } from './space-xuhui-elements';
import { mix, plaza } from './space-xuhui-survey';
import { type Opening, type Side, ribbon } from './space-xuhui-theatre-shell';

// The reveal belongs to the gap, not the panel. At an open corner both
// adjacent elevations share a mitered glass line and omit their end returns.
function reveal(p:Plot,s:Side,o:Opening,d:number){
  const {start,end,low,high}=o;
  ribbon(p,s,'return',start,end,high,high,-d,.009);
  if(low>0)ribbon(p,s,'gfrc',start,end,low,low,.014,-d);
  for(const i of [start,end]){
    if(i===0||i===s.count)continue;
    const [a,b]=i===start?[.006,-d]:[-d,.006];
    p.quad('return',s.at(i,low,a),s.at(i,low,b),s.at(i,high,b),s.at(i,high,a));
  }
}

function lobbyDoors(p:Plot,s:Side,u:number,d:number){
  const [x,z]=s.point(u,-d);
  const {box}=facade(p,x,z,s.angle(u));
  const width=s.length/s.count;
  box('ink',0,plaza+3.18,.115,2*width+.077,.123,.235);
  box('light',0,plaza+3.106,.147,2*width-.27,.018,.061);
  box('zinc',0,plaza+.028,.127,2*width+.035,.052,.266);
  for(const sign of [-1,1]){
    box('zinc',sign*width,plaza+1.58,.083,.073,3.15,.143);
    box('zinc',sign*.027,plaza+1.576,.116,.039,3.09,.082);
    for(const y of [.78,1.64])box('silver',sign*.155,plaza+y,.223,.034,.034,.205);
    box('brass',sign*.155,plaza+1.21,.322,.035,.923,.042);
    for(const y of [1.315,1.379])box('chalk',sign*width*.5,plaza+y,.097,width-.093,.029,.015);
    box('ink',sign*width*.5,plaza+.15,.097,width-.079,.13,.039);
  }
  box('zinc',0,plaza+3.28,.279,2*width+.075,.061,.397);
  box('exit',0,plaza+3.52,.067,.392,.159,.038);
}

function stageDoors(p:Plot,s:Side,o:Opening){
  reveal(p,s,o,2.15);
  const {start,end,low,high}=o;
  ribbon(p,s,'liner',start,end,low,high,-2.15);
  for(let i=start;i<end;i++){
    ribbon(p,s,i%4===0?'ink':'graphite',i+.014,i+.984,low,high-.077,-2.111);
    ribbon(p,s,'steel',i+.012,i+.04,low,high-.057,-2.104);
    if((i-start)%6===1){
      const [x,z]=s.point(i+.54,-2.111);
      const {box}=facade(p,x,z,s.angle(i+.54));
      box('liner',0,plaza+1.19,.069,1.196,2.38,.089);
      box('ink',0,plaza+1.17,.121,1.095,2.296,.045);
      box('steel',-.439,plaza+1.093,.175,.162,.035,.079);
      box('light',0,plaza+2.596,.198,.461,.061,.243);
    } else if((i-start)%6>=4){
      for(let j=0;j<17;j++){
        const y=low+.39+.145*j;
        ribbon(p,s,'slate',i+.092,i+.91,y,y+.104,-2.018,-2.108);
      }
    }
  }
}

// A glazed cut through the concrete skin. A second, warm shadow-box layer
// gives the reflected street parallax through the outer curtain. No room or
// inaccessible interior geometry is needed behind it.
export function windows(p:Plot,s:Side,o:Opening){
  if(o.kind==='screen'){playbill(p,s,o);return;}
  if(o.kind==='shutter'){stageDoors(p,s,o);return;}
  const {start,end,low,high,kind}=o;
  const foyer=kind==='foyer', terrace=kind==='terrace', hall=kind==='hall';
  const inset=terrace?3.62:foyer?.864:.318;
  const rear=inset+(foyer?2.58:hall?2.2:1.467);
  reveal(p,s,o,rear);
  ribbon(p,s,'curtain',start,end,low,high,-inset);
  ribbon(p,s,foyer?'clay':'linen',start,end,low,high,-rear);
  ribbon(p,s,'ink',start,end,low,low+.128,-inset+.047);
  ribbon(p,s,'liner',start,end,high-.085,high,-inset+.035);
  // Mid-level river court. Frameless wind screen, handrail and machined
  // bottom rail continue around the exposed prow.
  if(terrace){
    ribbon(p,s,'granite-pavers',start,end,low+.012,low+.012,-.158,-inset+.004);
    ribbon(p,s,'rail',start,end,low+.115,low+1.13,-.291);
    ribbon(p,s,'zinc',start,end,low,low+.145,-.289);
    ribbon(p,s,'steel',start,end,low+1.093,low+1.164,-.29);
    ribbon(p,s,'silver',start,end,low+1.164,low+1.164,-.246,-.38);
  }
  const m=hall?3:foyer?2:1;
  for(let j=1;j<m;j++){
    const y=foyer?3.19:mix(low,high,j/m);
    ribbon(p,s,'ink',start,end,y-.056,y+.063,-inset+.041);
    ribbon(p,s,'steel',start,end,y+.043,y+.076,-inset+.059);
    if(hall){
      ribbon(p,s,'brass',start,end,y-.211,y+.094,-inset-.617);
      ribbon(p,s,'return',start,end,y-.211,y-.211,-rear,-inset-.617);
    }
  }
  for(let i=start;i<=end;i++){
    if(i===0)continue;
    const a=s.at(i,low,-inset),b=s.at(i,high,-inset);
    p.beam('steel',a,b,.066,4,.163);
    if(terrace)p.beam('steel',s.at(i,low,-.299),s.at(i,low+1.159,-.299),.041);
    if(i===end)continue;
    if((i-start)%4===0)p.beam('silver',s.at(i,low,-inset-.72),s.at(i,high,-inset-.72),foyer?.329:.209,9);
    for(let j=0;j<m;j++){
      const h=mix(low,high,(j+1)/m);
      if(!foyer||j===m-1){
        p.beam('honey',s.at(i+.12,h-.411,-rear+.12),s.at(i+.885,h-.411,-rear+.12),.081);
        if(i%2)p.beam('light',s.at(i+.191,h-.105,-rear+.137),s.at(i+.191,h-.105,-inset-.092),.049);
      }
    }
    if((foyer||hall)&&i%3!==1){
      for(let j=0;j<5;j++){
        const u=i+.12+j*.19;
        p.beam('teak',s.at(u,low,-rear+.072),s.at(u,high,-rear+.072),.062,4,.12);
      }
    }
    if(foyer&&i>start&&(i-start)%6===3)lobbyDoors(p,s,i,inset);
  }
}

// An original, replaceable river graphic on the built south marquee.
// The separate strips bend with the concrete wall and export to Blender
// as materials and geometry. No billboard image or remote font is needed.
function playbill(p:Plot,s:Side,o:Opening){
  const {start,end,low,high}=o;
  ribbon(p,s,'ink',start,end,low,high,.021);
  const l=start+.106,r=end-.106;
  p.patch('led',4*(end-start),1,(u,v)=>s.at(mix(l,r,u),mix(low+.186,high-.182,v),.05));
  const at=(x:number,y:number,d:number)=>s.at(mix(l,r,x),mix(low+.219,high-.219,y),d);
  const line=(m:string,a:number,b:number,y:number,w:number,z:number)=>{
    const lo=mix(l,r,a),hi=mix(l,r,b);
    const h=mix(low+.219,high-.219,y);
    ribbon(p,s,m,lo,hi,h,h+w,z);
  };
  // Overlapping folds in cyan, blue and a small strip of warm vermilion.
  // Leave a solid field for the type at the entrance end of the screen.
  for(let j=0;j<21;j++){
    const q=j/20;
    const strand=(u:number,band:number)=>{
      const x=.441+.532*u+.061*Math.sin(.996*Math.PI*u)*q;
      const stroke=.025+.438*u+.149*q+.316*Math.sin(u*7.03+q*1.688-1.175);
      const y=.086+.733*stroke+.069*Math.sin(5.876*u)*q+band;
      return at(x,Math.min(.965,Math.max(.013,y+.17)),.096+.004*j);
    };
    const mat=j<7?'indigo':j<12?'seafoam':j<17?'skyline':j<20?'indigo':'coral';
    for(let i=0;i<32;i++){
      const a=i/32,b=(i+1)/32;
      const w=j===20?.026:j%5===1?.028:.012;
      p.quad(mat,strand(a,0),strand(b,0),strand(b,w),strand(a,w));
    }
  }
  line('honey',.062,.147,.722,.073,.112);
  line('indigo',.064,.259,.354,.038,.108);
  const words=[
    ['WEST BUND',.208,.612,6.716,1.103],
    ['THEATRE',.181,.464,5.462,.946],
  ] as const;
  for(const [word,u,v,w,h] of words){
    const [x,y,z]=at(u,v,.179);
    p.text('skyline',word,x,y,z,w,h,s.angle(mix(l,r,u)),.069);
  }
}
