import type { Material } from 'three';
import type { Face } from './space-shanghai-block';
import { gallery, plate, sill, type Works } from './space-shanghai-qichang-villas-frame';

type Kind='closed'|'half'|'open'|'sash'|'door'|'fanlight'|'slot';
type Cut = { x:number; w:number; a:number; b:number; kind:Kind; lintel?:boolean };

export const sash=(x:number,level:number,kind:Kind='closed',w=1.32,lintel=false):Cut=>{
  const floor=level?gallery:sill;
  const low=kind==='slot'?1.19:.896;
  return {x,w,a:floor+low,b:floor+(kind==='slot'?2.178:2.758),kind,lintel};
};
export const door=(x:number,level=0,w=1.57,glazed=false):Cut=>{
  const a=level?gallery:sill;
  return {x,w,a,b:a+2.503,kind:glazed?'fanlight':'door'};
};

// Physical slats tilted to shed rain, in mortised timber frames. The return
// angle is local to the jamb, so opened pairs hinge off opposite sides.
export function shutters(k:Works,face:Face,hole:Cut) {
  const {x,w,a,b,kind}=hole,{box,quad,m,panel}=k;
  const open=kind==='open'||kind==='fanlight';
  for(const sign of [-1,1]) {
    const swung=open||kind==='half'&&sign<0;
    const angle=(swung ? 2.697 : 0)*-sign;
    const c=Math.cos(angle),s=Math.sin(angle);
    const leaf:Face=(u,y,d=0)=>face(x+sign*(w/2-.034)+u*c-d*s,y,(swung?.046:-.019)+u*s+d*c);
    const width=w*.5-.049;
    const l=sign<0?0:-width,r=l+width;
    const lo=a+.042,hi=b-.042,mid=(lo+hi)*.5;
    if(swung)box(leaf,m.dark,l,r,lo,hi,-.029,-.022);
    else panel(leaf,m.dark,l,r,lo,hi,-.027);
    for (const u of [l+.028,r-.028]) box(leaf,m.oak,u-.03,u+.03,lo,hi,-.031,.028);
    for (const [y,h] of [[lo+.032,.064],[mid,.082],[hi-.032,.064]]) {
      box(leaf,m.leaf,l+.051,r-.051,y-h*.5,y+h*.5,-.025,.032);
    }
    for(const [start,end] of [[lo+.063,mid-.038],[mid+.039,hi-.064]]) {
      const n=Math.max(3,Math.round((end-start)/.089));
      for(let i=0;i<n;i++) {
        const y=start+(end-start)*i/n,t=y+(end-start)*.95/n;
        const p=l+.057,q=r-.057;
        quad(m.leaf,leaf(p,y,.023),leaf(q,y,.023),leaf(q,t,-.016),leaf(p,t,-.016));
        if(swung)quad(m.leaf,leaf(q,y,-.061),leaf(p,y,-.061),leaf(p,t,-.032),leaf(q,t,-.032));
      }
    }
    if (swung) for (const y of [lo+.21,hi-.21]) {
      box(leaf,m.iron,-.051,.05,y-.034,y+.034,-.034,.043);
    }
  }
}

// Entry joinery, with a glazed transom, raised rails and recessed fields.
// Doors are shut where no safe interior plan has been documented.
function entrance(k:Works,face:Face,hole:Cut) {
  const {m,box,panel}=k,{x,w,a,b,kind}=hole;
  const lights=kind==='fanlight';
  panel(face,m.dark,x-w/2,x+w/2,a,b,-.176);
  for (const sign of [-1,1]) {
    const u=x+sign*w/4,l=u-w*.25+.018,r=u+w*.25-.018;
    box(face,m.oak,l,r,a+.017,b-.049,-.184,-.108);
    for (const [low,high] of [[a+.13,a+.828],[a+.967,b-.461]]) {
      const glass=lights&&low>a+.90;
      panel(face,glass?m.glass:m.leaf,l+.084,r-.084,low,high,-.099);
      for(const s of [l+.076,r-.076]) box(face,m.leaf,s-.016,s+.016,low-.022,high+.022,-.126,-.078);
      for(const t of [low,high]) box(face,m.leaf,l+.066,r-.066,t-.022,t+.022,-.115,-.073);
      if(glass) {
        box(face,m.oak,u-.016,u+.016,low,high,-.1,-.068);
        panel(face,m.oak,l+.07,r-.07,low+.542,low+.576,-.065);
      }
    }
    panel(face,m.glass,l+.07,r-.07,b-.372,b-.117,-.088);
    const p=x+sign*.10;
    box(face,m.brass,p-.016,p+.016,a+.852,a+1.119,-.074,-.032);
    for (const y of [a+.871,a+1.098]) box(face,m.brass,p-.022,p+.022,y-.019,y+.019,-.12,-.061);
  }
  for(const side of [x-w/2,x+w/2])box(face,m.oak,side-.055,side+.055,a,b+.087,-.159,.045);
  box(face,m.oak,x-w/2-.095,x+w/2+.095,b-.073,b+.081,-.139,.051);
  box(face,m.step,x-w/2-.04,x+w/2+.04,a-.084,a+.011,-.231,.139);
}

function windowBay(k:Works,f:Face,hole:Cut) {
  const {m,box,panel}=k,{x,w,a,b,kind}=hole;
  const left=x-w/2,right=x+w/2;
  if(kind!=='closed') {
    panel(f,m.glass,left,right,a,b,-.153);
    for (const u of [left+.037,x,right-.037]) box(f,m.oak,u-.034,u+.034,a+.017,b-.012,-.17,-.102);
    for (const y of [a+.036,b-.041,a+(b-a)*.65]) box(f,m.oak,left+.02,right-.02,y-.03,y+.03,-.159,-.097);
    if (kind==='open'||kind==='sash') for(const s of [-1,1]) {
      const u=x+s*w*.25;
      panel(f,m.leaf,u-.016,u+.016,a+.051,b-.057,-.098);
    }
  } else {
    panel(f,m.dark,left,right,a,b,-.157);
  }
  if(kind!=='sash'&&kind!=='slot')shutters(k,f,hole);
  const base=hole.lintel?m.brick:m.pale;
  box(f,base,left-.127,right+.127,a-.121,a+.012,-.212,.122);
  if (hole.lintel) {
    box(f,m.brick,left-.106,right+.106,b-.006,b+.192,-.052,.027);
    const count=Math.max(2,Math.round(w/.102));
    for(let i=0;i<=count;i++) {
      const u=left+w*i/count;
      panel(f,m.leaf,u-.005,u+.005,b+.003,b+.186,.031);
    }
  }
}

// Split the outside masonry at every sill, head and jamb. Glass sits 153
// mm BEHIND the facade, with visible jambs even where the shutters are open.
export function wall(k:Works,f:Face,width:number,skin:Material,cuts:Cut[],top=plate,lo=sill) {
  const {box,panel,quad,deck,m}=k;
  if(lo===sill) {
    box(f,m.step,0,width,.032,sill,-.183,.034);
    box(f,m.pale,-.013,width+.013,sill-.088,sill+.001,-.016,.059);
  }
  const sorted=[...cuts].sort((a,b)=>a.x-b.x);
  const xs=new Set<number>([0,width]);
  for(const hole of sorted) {
    const {x,w,a,b}=hole,l=x-w/2,r=x+w/2;
    if(l<0||r>width||a<lo||b>top)throw new Error('Opening exceeds the garden house bay at '+x+' / '+width);
    xs.add(l);xs.add(r);
    const d=-.174;
    quad(skin,f(l,a),f(l,a,d),f(l,b,d),f(l,b));
    quad(skin,f(r,a,d),f(r,a),f(r,b),f(r,b,d));
    deck(f,skin,l,r,d,0,a);
    deck(f,skin,l,r,0,d,b);
    if(hole.kind==='door'||hole.kind==='fanlight')entrance(k,f,hole);
    else windowBay(k,f,hole);
  }
  const spans=[...xs].sort((a,b)=>a-b);
  for(let i=1;i<spans.length;i++){
    const l=spans[i-1],r=spans[i],mid=(l+r)*.5;
    if(r-l<1e-6)continue;
    let h=lo;
    for(const {a,b} of sorted.filter(c=>Math.abs(c.x-mid)<c.w*.5).sort((a,b)=>a.a-b.a)){
      if(a<h)throw new Error('Colliding villa apertures');
      if(a>h)panel(f,skin,l,r,h,a);
      h=b;
    }
    if(h<top)panel(f,skin,l,r,h,top);
  }
}

// Small clipped diamond panes are characteristic of the roof dormers.
export function diamonds(k:Works,f:Face,x:number,y:number,w:number,h:number,d:number) {
  const {panel,box,m,quad}=k;
  const l=x-w/2,r=x+w/2,a=y-h/2,b=y+h/2;
  panel(f,m.glass,l,r,a,b,d);
  for(const s of [l,x,r])box(f,m.oak,s-.042,s+.042,a-.026,b+.026,d-.041,d+.064);
  for(const t of [a,b])box(f,m.oak,l-.039,r+.039,t-.034,t+.034,d-.014,d+.057);
  for(const sign of [-1,1]){
    for(let i=-4;i<=4;i++) {
      const c=i*.287,dx=sign*.655;
      const lo=Math.max(-h/2,Math.min((-w/2-c)/dx,(w/2-c)/dx));
      const hi=Math.min(h/2,Math.max((-w/2-c)/dx,(w/2-c)/dx));
      if(hi-lo<.04)continue;
      const p=x+c+lo*dx,q=x+c+hi*dx,z=d+.018+sign*.003;
      quad(m.iron,f(p-.011,y+lo,z),f(p+.011,y+lo,z),f(q+.011,y+hi,z),f(q-.011,y+hi,z));
    }
  }
}
