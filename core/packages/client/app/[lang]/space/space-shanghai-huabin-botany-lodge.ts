import { block, front, localFace, sides, type Face, type Plan } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { lodgeRoofs } from './space-shanghai-huabin-botany-lodge-plan';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { leaf, type Plants } from './space-xuhui-botany';

// Exterior only. The gables facing the street establish the height and
// colour changes. Continue their window spacing along the two long sides.
export function lodgeBuildings({g,finish,plants}:ReturnType<typeof block>&{plants:Plants}){
  const brick=exteriorFinish(finish('Blue-grey brick',0x555c63,.047,.88,.019),'brick');
  const tile=(name:string,color:number)=>new Members(g,
    exteriorFinish(finish(name,color,.086,.684,.023),'tile'));
  const red=tile('Terracotta hipped roof',0xa84b44);
  const green=tile('Glazed teal roof',0x48777c);
  const cream=new Members(g,exteriorFinish(finish('Plaster',0xe4e2d9,.045,.818,.041),'dash'));
  const metal=new Members(g,finish('Painted trim',0xbec5c7,.312,.422,.046));
  const lintel=new Members(g,finish('Shadow course',0x34383c,.083,.88,.018));
  const glass=new Members(g,curtain(finish('Lodge windows',0x506066,.31,.275,.018),'laminate'));

  function opening(f:Face,x:number,y:number,width:number,height:number,pale:boolean){
    const r=width*.5;
    box(f,lintel,x,y+height/2,.038,width+.17,height+.17,.09);
    if(pale)box(f,cream,x,y+height/2,.09,width,height,.044);
    else {
      sheet(glass,f,y,y+height,x-r,x+r,.104,0,0,2,1);
      const panes=Math.max(2,Math.round(width/.92));
      for(let i=1;i<panes;i++)box(f,metal,x-r+width*i/panes,y+height/2,.137,.054,height,.076);
      box(f,metal,x,y+height*.748,.137,width,.063,.072);
    }
    for(const u of [x-r,x+r])box(f,metal,u,y+height/2,.139,.08,height+.072,.092);
    box(f,metal,x,y+height,.123,width+.161,.072,.093);
    box(f,cream,x,y-.071,.107,width+.269,.149,.251);
  }

  for(const [i,{x,z,w,d,eave,top}] of lodgeRoofs.entries()){
    const roof=i===0?red:green,axis=w>d;
    const f=localFace(x+w/2,z+d/2,axis?0:Math.PI/2);
    const span=Math.max(w,d)/2+.41,chord=Math.min(w,d)/2+.41;
    const ridge=Math.max(.33,span-chord*.88);
    const a=f(-span,eave,-chord),b=f(span,eave,-chord);
    const c=f(span,eave,chord),u=f(-span,eave,chord);
    const l=f(-ridge,top),r=f(ridge,top);
    roof.quad(a,l,r,b);roof.quad(c,r,l,u);roof.triangle(a,u,l);roof.triangle(c,b,r);
    for(const [p,q] of [[a,l],[b,r],[c,r],[u,l],[l,r]])roof.strut(p,q,.164,6);
    box(f,metal,0,eave-.067,0,span*2,.128,chord*2);
    box(f,lintel,0,eave-.205,0,span*2-.149,.159,chord*2-.141);
    const points:Plan=[[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
    botanySlab(g,points,eave-.274,brick);
    sides(points,(p,q,side,len)=>{
      // The two teal roof volumes adjoin on this wall.
      if((i===1&&side===1)||(i===2&&side===3))return;
      const view=front(p,q),street=side===3;
      box(view,lintel,0,.268,.009,len,.49,.116);
      box(view,cream,0,eave-.337,.017,len,.126,.082);
      const n=street&&!i?2:Math.max(1,Math.round(len/4.123)),pitch=(len-.883)/n;
      if(!i)box(view,metal,0,4.016,.029,len,.127,.096);
      for(let j=0;j<n;j++){
        const centre=(j+.5-n/2)*pitch,wide=pitch*.735;
        if(!i)opening(view,centre,4.465,wide,2.961,street&&j===0);
        const door=!i&&side===0&&j===1;
        opening(view,centre,door?.151:1.041,wide,door?3.347:i?2.751:2.363,false);
        if(door){
          box(view,metal,centre,3.64,.584,wide+.83,.182,1.356);
          box(view,cream,centre,.076,.412,wide+.91,.148,1.135);
        }
      }
    });
  }
  for(const batch of [red,green,cream,metal,lintel,glass])batch.flush();
  for(let i=0;i<11;i++){
    plants.tuft(leaf.privet,-9.392-.172*Math.cos(i),-.126,6.3+i*1.522,2.92,.92+.201*Math.sin(i),4,.126);
    plants.tuft(leaf.spiraea,-12.4+i*1.995,-.088,-13.5-.12*i,3.026,1.032+.243*Math.sin(i),4,.221);
  }
}
