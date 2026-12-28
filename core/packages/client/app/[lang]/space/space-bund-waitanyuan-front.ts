import type { Face } from './space-shanghai-block';
import { pair, lower, belt, coping, archRadius, pitch, sides, type Estate, type Mat } from './space-bund-waitanyuan-kit';

// High transom, opening casements, recessed kick panels and a central pair
// of handles. The leaves sit behind the surrounding masonry, not on top.
export function casement(h:Estate,f:Face,w:number,sill:number,top:number,light:boolean,
  entrance=false,wood=false,clearPane=false) {
  const {m,box}=h, frame=wood ? m.oak : m.sash;
  const height=top-sill,panel=entrance?.418:.091,bar=top-height*.233;
  if(!clearPane)box(f,0,(sill+top)/2,-.049,w,height,.062,light ? m.glow : m.clear);
  for(const s of pair) {
    box(f,s*(w/2-.042),(sill+top)/2,.022,.084,height,.131,frame);
    box(f,s*(w/2-.123),(sill+bar)/2,.027,.049,bar-sill,.108,frame);
    if (entrance) {
      box(f,s*w*.222,sill+.181,.019,w*.37,.297,.091,frame);
      box(f,s*w*.222,sill+.182,.068,w*.316,.208,.028,m.rail);
      box(f,s*w*.058,sill+1.087,.091,.045,.27,.063,m.bronze);
    }
  }
  box(f,0,(sill+top)/2,.031,.082,height,.116,frame);
  for(const y of [sill+.047,sill+panel,bar,top-.043])
    box(f,0,y,.04,w-.084,.079,.118,frame);
  for(const s of pair) box(f,s*.213*w,(sill+panel+top)/2,.007,.027,top-sill-panel,.047,frame);
  const panes=entrance?4:5;
  for(let j=1;j<panes;j++)
    box(f,0,sill+panel+(bar-sill-panel)*j/panes,.011,w-.166,.029,.047,frame);
  box(f,0,(bar+top)*.5,.01,w-.14,.029,.048,frame);
}

export function cornice(h:Estate,f:Face,width:number,top:number,roof:boolean) {
  const {m,box}=h;
  const parts:[number,number,number,Mat][] = roof ?
    [[-.49,.159,.224,m.carved],[-.348,.135,.351,m.rail],[-.177,.203,.403,m.reveal],
      [-.065,.102,.724,m.rail],[.024,.102,.831,m.carved],[.093,.045,.887,m.copper]] :
    [[-.297,.104,.146,m.rail],[-.175,.164,.238,m.reveal],[-.072,.092,.405,m.rail],
      [.014,.102,.506,m.carved],[.097,.081,.376,m.rail]];
  for (const [off,height,d,mat] of parts) box(f,0,top+off,(d-.134)*.5,width+d-.134,height,d,mat);
  const count=Math.round(width/(roof?.384:.344)),length=width/count;
  for(let i=0;i<count;i++) box(f,(i+.5)*length-width*.5,top-(roof?.181:.178),roof?.361:.195,
    length*.427,roof?.187:.164,roof?.252:.149,m.carved);
}

function shutter(h:Estate,f:Face,x:number,y:number,width:number,height:number,folded:boolean) {
  const {m,box}=h;
  const face=m.shutter;
  box(f,x,y,.028,width,height,.071,face);
  for(const s of pair)box(f,x+s*(width/2-.023),y,.055,.046,height,.087,m.oak);
  for(const s of [-1,0,1])box(f,x,y+s*(height/2-.041),.068,width-.047,.064,.063,m.oak);
  if(folded) {
    for(const s of pair)box(f,x+s*width*.32,y-height*.269,.117,.027,.102,.026,m.bronze);
  } else {
    for(const s of pair)box(f,x,y+s*(height/2-.099),.082,width+.026,.035,.039,m.bronze);
  }
}

// A bay is built around the aperture. The loggia's flanking upper windows
// have arched heads; the central five and all lower sashes have flat lintels.
export function windowBay(h:Estate,f:Face,width:number,upper:boolean,arched:boolean,index:number,shut=false,clearPane=false) {
  const {m,box,move,slab,arc,arch,balusters}=h;
  const start=upper?belt:lower,end=upper?coping:belt;
  const sill=upper ? 7.145:1.681;
  const top=upper ? (arched?10.619:10.295):4.738;
  const r=upper?.839:.763;
  const spring=arched?top-.738:top;
  const jamb=width*.5-r;
  const line=upper&&arched?m.arch:m.ashlar;
  const paneLight=(index*11+Number(upper))%7!==0;
  for(const s of pair){
    box(f,s*(r+jamb/2),(end+start)/2,-.231,jamb,end-start,.462,m.ashlar);
    box(f,s*(r+.035),(spring+sill)/2,-.106,.069,spring-sill,.247,m.carved);
    box(f,s*(r-.047),(spring+sill)/2,-.178,.094,spring-sill,.108,m.oak);
  }
  if(upper)box(f,0,(start+sill)/2,-.299,2*r,sill-start,.261,m.reveal);
  else box(f,0,(start+sill)/2,-.231,2*r,sill-start,.462,line);
  box(f,0,sill-.059,.008,2*r+.266,.111,.413,m.carved);
  if(arched) {
    slab(f,[...arc(0,spring,r,.738),[r,end],[-r,end]],-.46,-.011,m.ashlar);
    arch(f,0,spring,r,.738,.002,.137,.135,m.carved);
    arch(f,0,spring,r+.137,.875,.016,.058,.089,m.rail);
    arch(f,0,spring,r-.084,.659,-.21,.084,.094,m.oak);
    slab(f,[...arc(0,spring,r-.091,.641)],-.332,-.269,paneLight?m.glow:m.clear);
    for(let j=-2;j<=2;j++) {
      const a=j*.509;
      h.rod(f,[0,spring,-.227],[.749*Math.sin(a),spring+.631*Math.cos(a),-.228],.027,m.oak);
    }
    for(const s of pair)box(f,s*(r+.03),spring-.018,.047,.267,.114,.233,m.carved);
    slab(f,[[-.099,top+.013],[.099,top+.013],[.167,top+.354],[-.167,top+.354]],-.054,.159,m.rail);
  } else {
    box(f,0,(end+top)/2,-.235,2*r,end-top,.461,m.ashlar);
    if(upper) {
      box(f,0,top+.267,.024,2*r+.297,.496,.158,m.rail);
      box(f,0,top+.501,.084,2*r+.371,.091,.153,m.carved);
      box(f,0,top+.034,.06,2*r+.235,.082,.21,m.carved);
      for(const s of pair)box(f,s*(r+.058),top-.036,.069,.137,.214,.184,m.carved);
    } else {
      for(let j=-2;j<=2;j++) {
        const a=(j-.5)/5,b=(j+.5)/5;
        if(j<2) h.rod(f,[b*2*r,top+.005,.027],[b*2.16,top+.511,.027],.016,m.dark);
        slab(f,[[a*2*r+.004,top+.005],[b*2*r-.004,top+.005],
          [b*2.16-.006,top+.51],[a*2.16+.006,top+.51]],-.042,j===0?.053:.017,m.arch);
      }
    }
  }
  casement(h,move(f,0,-.244),2*r-.093,sill,spring,paneLight,false,true,clearPane);
  if(shut) {
    for(const s of pair) shutter(h,f,s*(r-.042)*.5,(spring+sill)/2,r-.071,spring-sill-.026,true);
  } else {
    for(const s of pair) shutter(h,f,s*(r+.252),(spring+sill)/2,.428,spring-sill,false);
  }
  if(upper)balusters(f,0,belt+.156,.081,2*r+.077,sill-belt-.176,.216);
  if(!upper) {
    box(f,0,.491,-.017,.609,.31,.137,m.dark);
    for(let j=-2;j<=2;j++)box(f,j*.092,.491,.064,.034,.314,.044,m.copper);
  }
}

// Five open arches: curved intrados, separate radiating joints and a real
// 2.3 m covered passage. No opaque surface crosses the entrance plane.
export function portico(h:Estate,f:Face,west=false) {
  const {m,move,box,slab,arc,rod,balusters,lamp}=h;
  const radius=archRadius, spring=lower+8*.368, rise=1.184;
  const top=spring+rise;
  const w=sides*2;
  const depth=2.446;
  for(let j=0;j<=5;j++) {
    const x=pitch*(j-2.5), jamb=(pitch-2*radius)*(j===0||j===5?.5:1);
    const cx=x+(j===0?1:j===5?-1:0)*jamb*.5;
    box(f,cx,(spring+lower)*.5,-.409,jamb,spring-lower,.818,m.ashlar);
    box(f,cx,lower+.069,-.389,jamb+.043,.134,.859,m.rail);
    if (j===0 ||j===5) box(f,cx,(belt+lower)/2,-1.607,jamb,belt-lower,1.593,m.ashlar);
    if(west&&(j===2||j===3)) {
      box(f,cx,3.349,.042,.696,.537,.084,m.bronze);
      box(f,cx,3.343,.081,.603,.433,.034,m.dark);
      for(let k=0;k<3;k++)box(f,cx,3.29+k*.076,.103,.354-k*.041,.017,.012,m.bronze);
    }
  }
  for(let j=-2;j<=2;j++) {
    const x=j*pitch, cut=move(f,x);
    const outline=arc(0,spring,radius,rise,24);
    slab(cut,[[-pitch/2,spring],...outline,[pitch/2,spring],[pitch/2,belt-.066],[-pitch/2,belt-.066]],-.815,-.004,m.arch);
    // The fan cuts meet a regular ashlar course on either side. Continue
    // the bed joint only in the spandrel, never across the window opening.
    for (const s of pair) {
      const p=pitch*.5;
      // Centre of curvature and end of the horizontal course determine
      // the start on the ellipse. Both joints then meet at a single vertex.
      const cutLine=(u:number,v:number)=>{
        const a=Math.atan2(v/rise,u/radius);
        rod(cut,[s*radius*Math.cos(a),spring+rise*Math.sin(a),-.004],
          [s*u,spring+v,-.004],.017,m.dark);
      };
      for (const [k,u] of [1.125,1.246,1.455].entries()) {
        const v=(k+1)*.368;
        cutLine(u,v);
        rod(cut,[s*p,spring+v,-.004],[s*u,spring+v,-.004],.017,m.dark);
      }
      for(const u of [.702,1.347])cutLine(u,belt-.364-spring);
    }
    const key: [number, number][]=[[-.151,top-.018],[.151,top-.018],[.235,top+.514],[-.235,top+.514]];
    slab(cut,key,-.066,.007,m.arch);
    for(const s of pair)rod(cut,[s*.151,top,-.001],[s*.235,top+.524,-.001],.021,m.dark);
    const door=move(cut,0,-depth);
    // Both central doors swing inward. The hall owns the reveals and clear panes
    // behind these grilles, including the balcony and east gallery upstairs.
    const entrance=!west||j===0;
    if(j!==0)casement(h,move(door,0,.055),entrance?2.011:1.894,entrance?lower+.034:lower+.757,4.966,true,entrance,false,true);
    if (west&&!entrance) {
      box(door,0,1.864,.027,2.08,.163,.286,m.rail);
      box(door,0,4.918,.036,2.089,.12,.202,m.rail);
    }
    if (west&&Math.abs(j)===2) {
      box(cut,0,lower+.411,-.411,radius*2,.822,.819,m.ashlar);
      box(cut,0,lower+.884,-.316,radius*2+.089,.123,.924,m.carved);
    }
    box(cut,0,belt-.281,-depth*.5,pitch-.062,.164,depth,m.carved);
    lamp(cut,0,belt-.363,-1.409);
    if(!west) windowBay(h,cut,pitch,true,false,j+4,false,true);
    else {
      for(const s of pair)box(cut,s*(pitch*.5-.224),(belt+coping)*.5,-.391,.448,coping-belt,.782,m.ashlar);
      box(cut,0,10.914,-.396,pitch-.896,1.652,.791,m.ashlar);
      box(cut,0,10.241,.095,pitch-.728,.098,.341,m.rail);
      box(cut,0,10.577,.068,pitch-.642,.154,.456,m.carved);
      box(cut,0,10.903,.046,pitch-.549,.093,.335,m.rail);
      for (const s of pair) {
        box(cut,s*(pitch/2-.46),10.105,-.33,.167,.423,.926,m.rail);
        box(cut,s*(pitch/2-.471),9.916,-.31,.261,.088,1.021,m.carved);
      }
      casement(h,move(cut,0,-depth+.084),1.927,belt+.024,9.912,j%2===0,true,false,true);
      balusters(cut,0,belt+.144,-.253,pitch-.875,.973,.234);
    }
  }
  box(f,0,(lower-.12)/2,-depth*.5,w,lower+.12,depth,m.granite);
  cornice(h,f,w,belt,false);
  cornice(h,f,w,coping,true);
}
