import { localFace, type Face } from './space-shanghai-block';
import {
  east, end, half, length, lobby, north, rect, roof, sides, south, street,
  upper, west, width, type Hospital,
} from './space-shanghai-bund-qin-hospital-kit';
import { doorX, landingX, pad } from './space-shanghai-bund-qin-hospital-stairs';
import { label } from './space-shanghai-bund-qin-hospital-signs';

// The concrete frame carries two strips of openings per occupied storey.
// Preserve the square clerestories over the long, recessed steel sashes.
function sash(k:Hospital,f:Face,u:number,y:number,w:number,h:number,top:boolean,blinds:boolean) {
  const {m,bar,facePanel}=k;
  const left=u-w/2,right=u+w/2;
  facePanel(top?m.shade:m.glass,f,u,y+h*.5,-.143,w,h);
  for(const i of [0,1]){
    const at=y+i*h;
    bar(m.iron,f(left-.045,at,-.121),f(right+.045,at,-.121),.108,.076);
  }
  for(let j=0;j<=(top?5:4);j++) {
    const x=left+w*j/(top?5:4);
    bar(m.iron,f(x,y,-.116),f(x,y+h,-.116),.064,.113);
  }
  if(top||blinds){
    const h2=top?h-.054:h*.439;
    facePanel(top?m.black:m.plaster,f,u,y+h-.5*h2,-.264,w-.052,h2);
    if(!top)for(let j=1;j<=5;j++)bar(m.zinc,f(left+.021,y+h-h2*j/5,-.233),f(right-.021,y+h-h2*j/5,-.233),.049,.026);
  }
}

function upperBay(k:Hospital,f:Face,u:number,base:number,pitch:number,j:number){
  const {m,plate,bar}=k;
  const w=pitch-.435,low=base+.831,high=base+2.497,cler=base+3.225,top=base+4.122;
  const glass=w-.915;
  plate(m.brick,f,u,(base+low)*.5,-.198,w+.021,low-base,.278);
  for(const s of sides) {
    plate(m.brick,f,u+s*(glass+.466)*.5,(low+high)*.5,-.193,.469,high-low+.004,.275);
    plate(m.cream,f,u+s*(w*.5-.432),(cler+top)*.5,-.111,.879,top-cler+.002,.205);
  }
  plate(m.brick,f,u,high+.191,-.191,w+.018,.384,.274);
  plate(m.cream,f,u,base+3.053,-.146,w+.023,.343,.322);
  plate(m.cream,f,u,base+4.478,-.151,w+.02,.73,.312);
  sash(k,f,u,low,glass,high-low,false,j%4===2);
  sash(k,f,u,cler,w-1.737,top-cler,true,false);
  bar(m.zinc,f(u-glass*.5-.061,low-.027,-.037),f(u+glass*.5+.061,low-.027,-.037),.263,.043);
  if(j%3!==1)for(const s of sides){
    const v=u+s*1.635;
    bar(m.iron,f(v-.108,base+.481,.026),f(v+.108,base+.481,.026),.137,.099);
  }
}

function entryBay(k:Hospital,f:Face,u:number,base:number,pitch:number,entry:number,w:number){
  const {m,plate,bar}=k;
  const head=base+3.022;
  for(const s of sides){
    const a=u+s*(pitch/2-.207),b=entry+s*w*.5;
    plate(m.cream,f,.5*(a+b),base+1.506,-.187,Math.abs(b-a)+.003,3.022,.349);
    plate(m.iron,f,b,base+1.546,-.065,.091,3.092,.155);
    bar(m.zinc,f(b,base+.036,-.134),f(b,head,-.131),.101,.23);
  }
  plate(m.cream,f,u,head+.913,-.187,pitch-.406,1.826,.342);
  plate(m.iron,f,entry,head,-.095,w+.129,.096,.211);
  k.facePanel(m.shade,f,entry,head-.262,-.11,w,.459);
  plate(m.iron,f,entry,head-.511,-.073,w+.091,.056,.181);
  plate(m.black,f,entry,head+.233,-.006,.513,.232,.097);
  plate(m.mint,f,entry,head+.234,.052,.395,.124,.027);
}

function wall(k:Hospital,f:Face,size:number,n:number){
  const {m,plate,bar}=k;
  const pitch=size/n;
  for(let i=0;i<=n;i++){
    const u=-size/2+i*pitch;
    const corner=i===0||i===n;
    const start=f===west?street:lobby-.113;
    if(!corner||f===west||f===east){
      plate(m.cream,f,u,(roof+start)*.5,-.103,.44,roof-start+.025,.452);
      if(f===west){
        plate(m.stone,f,u,street+.135,-.106,.49,.281,.523);
        plate(m.cream,f,u,lobby-.578,-.849,.465,.473,1.573);
      }
    }
    if(i===n)break;
    const x=u+pitch*.5;
    for(const base of [lobby,upper]){
      const level=base===lobby?1:2,door=doorX(level);
      if(f===north&&Math.abs(-x-door)<pitch*.5)entryBay(k,f,x,base,pitch,-door,pad-.176);
      else if(f===east&&((level===1&&i===5)||(level===2&&i===7)))entryBay(k,f,x,base,pitch,x,3.081);
      else if(f===north&&i===n-1)plate(m.cream,f,x,base+2.418,-.116,pitch-.416,4.836,.238);
      else upperBay(k,f,x,base,pitch,i+level);
    }
    if(f===west||f===east){
      if(i%3===1){
        const v=u+.304;
        bar(m.iron,f(v,lobby-.054,.069),f(v,roof+.282,.069),.082,.084,6);
        for(let j=0;j<5;j++)bar(m.iron,f(v,lobby+.262+j*2.242,-.111),f(v,lobby+.262+j*2.242,.131),.069);
      }
    }
  }
  for(const y of [lobby,upper,roof]){
    plate(m.cream,f,0,y-.127,.014,size+.244,.379,.27);
    plate(m.cream,f,0,y+.089,.073,size+.295,.092,.245);
  }
  // A break in the northern parapet keeps the last landing usable.
  const para=(a:number,b:number)=>{
    plate(m.cream,f,(a+b)*.5,roof+.298,-.053,b-a,.598,.233);
    plate(m.zinc,f,(a+b)*.5,roof+.617,-.056,b-a+.006,.058,.281);
  };
  if(f===north){
    para(-size*.5,-landingX(3)-pad-.035);
    para(-landingX(3)+.036,size*.5);
  }else para(-size*.5,size*.5);
  if(f===south||f===north){
    for(const s of sides){
      const a=f(0,roof+1.227),b=f(s*5.154,roof+.61),c=f(0,roof+.603);
      k.batch(m.cream).triangle(a,s>0?c:b,s>0?b:c);
      bar(m.cream,a,b,.255,.088);
    }
  }
}

function groundStorey(k:Hospital){
  const {m,box,bar,plate}=k;
  // The street gallery runs *under* the west wall, leaving the collection
  // and its lighting clear of traffic on Qinhuangdao Road.
  box(m.cream,-10.714,2.553,0,.297,4.615,length-.274);
  for(const s of sides){
    const f=s<0?north:south;
    plate(m.brick,f,2.36*s,2.593,-.196,26.533,4.657,.296);
    for(let j=0;j<6;j++){
      const x=(-10.411+5.154*j)*s;
      plate(m.cream,f,x,2.562,-.122,.492,4.675,.483);
      if(j===5)continue;
      const u=x+2.541*s;
      plate(m.iron,f,u,3.547,.012,3.681,1.109,.141);
      k.facePanel(m.shade,f,u,3.549,.102,3.589,.984);
      for(let i=-2;i<=2;i++)plate(m.zinc,f,u+.592*i,3.548,.105,.039,1.018,.062);
    }
  }
  for(let i=0;i<=14;i++){
    const z=-end+i*length/14;
    box(m.cream,half-.117,2.611,z,.472,4.723,.466);
    if(i===14)break;
    const h=length/14,z0=z+h*.5;
    if(i===6||i===7){
      entryBay(k,east,-z0,street,h,-z0,3.112);
    }else{
      box(m.brick,half-.171,2.639,z0,.314,4.784,h-.431);
      const v=localFace(half,z0,-Math.PI/2);
      plate(m.iron,v,0,2.721,.017,3.842,2.203,.097);
      k.facePanel(m.shade,v,0,2.721,.079,3.746,2.066);
      for(let j=-2;j<=2;j++)bar(m.iron,v(.61*j,1.651,.079),v(.61*j,3.753,.079),.055);
    }
  }
}

function roofPlant(k:Hospital){
  const {m,box,disk,bar}=k;
  for(const z of [-28.113,-21.936,-14.021,14.102,22.07,28.08]){
    for(const x of [11.229,13.626]){
      box(m.zinc,x,roof+.526,z,1.884,1.066,3.394);
      for(const s of sides){
        disk(m.iron,x,roof+1.081,z+s*.821,.699,.081,.7,12);
        for(let j=-1;j<=1;j++)box(m.zinc,x+j*.318,roof+1.124,z+s*.821,.043,.044,1.302);
      }
    }
  }
  for(const z of [-26.738,22.728]){
    box(m.brick,5.086,roof+1.481,z,6.647,2.984,6.412);
    box(m.road,5.093,roof+2.982,z,6.883,.221,6.574);
    box(m.iron,1.729,roof+1.165,z,.101,2.331,1.247);
    for(let i=0;i<10;i++)box(m.zinc,1.656,roof+.491+.16*i,z,.056,.051,1.107);
  }
  for(const x of [9.379,9.746]){
    bar(m.zinc,[x,roof+.18,-32.626],[x,roof+.18,32.626],.144,.146,6);
  }
}

export function warehouse(k:Hospital){
  const {m,slab,plate,box}=k;
  slab(m.pave,rect(-15.616,half,-end,end),street,.412);
  slab(m.cream,rect(-half,half,-end,end),lobby-.032,.319);
  slab(m.pale,rect(-half+.05,half-.05,-end+.05,end-.05),lobby,.036);
  slab(m.cream,rect(-half,half,-end,end),upper-.032,.314);
  slab(m.pale,rect(-half+.05,half-.05,-end+.05,end-.05),upper,.036);
  slab(m.road,rect(-half,half,-end,end),roof,.346);
  for(const [f,w,n] of [[west,length,14],[east,length,14],[north,width,6],[south,width,6]] as const)wall(k,f,w,n);
  groundStorey(k);
  roofPlant(k);
  const x=13.172;
  plate(m.white,north,x,9.782,.186,4.203,9.517,.147);
  for(const t of sides)plate(m.zinc,north,x+t*2.098,9.783,.237,.041,9.533,.067);
  label(k,north,m.blue,'上海首尔丽格',[x,11.978,.277],3.555,.491);
  label(k,north,m.blue,'医疗美容医院',[x,11.238,.278],3.552,.494);
  plate(m.cream,north,x,4.636,.002,4.293,.806,.283);
  label(k,north,m.black,'B',[x-.421,4.672,.159],.619,.631);
  label(k,north,m.iron,'32',[x+.278,4.625,.171],.654,.354);
  for(let j=0;j<3;j++){
    const h=5.526+j*.278;
    const mat=[m.red,m.blue,m.gold][j];
    k.bar(mat,north(x-1.276,h,.32),north(x+.123,h+.387,.32),.045,.303);
    k.bar(mat,north(x+.119,h+.387,.32),north(x+1.187,h+.257,.32),.047,.214);
  }
  box(m.pave,2.012,street-.228,-38.578,31.268,.456,6.116);
}
