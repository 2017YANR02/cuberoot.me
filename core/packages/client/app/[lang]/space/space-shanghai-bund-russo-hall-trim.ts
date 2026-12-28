import type { Face, Plan } from './space-shanghai-block';
import { arch, ellipse, frame, loop, pair, shift, type Court } from './space-shanghai-bund-russo-hall-kit';

export function wainscot(k:Court,f:Face,width:number,height:number,pale=false) {
  const {m,part,sheet,line}=k;
  part(f,0,height/2,.009,width,height,.065,m.cream);
  sheet(f,0,height/2,.048,width-.114,height-.213,m.ochre);
  sheet(f,0,height/2,.052,width-.217,height-.295,pale?m.cream:m.amber);
  line(f,loop(frame(0,height/2,width-.176,height-.258)),.054,.018,m.chalk);
}

// Close only the leaves visible in the 2022 and 2025 photographs. The
// cloth is pleated inside the dark timber rails, between the two stiles.
export function frenchDoor(k:Court,f:Face,wide=1.139,spring=2.494,draped=true) {
  const {m,part,sheet,ring,fan,leaf,quad,relief,line}=k;
  const inner=wide-.166;
  for(const [r,t,z,b,mat] of [
    [wide+.187,wide+.132,.082,.158,m.cream],[wide+.132,wide+.059,.158,.165,m.chalk],
    [wide+.059,wide+.033,.165,.108,m.ivory],[wide+.033,wide-.021,.108,.038,m.putty],
    [wide,wide-.087,.04,.116,m.stain],[wide-.087,wide-.137,.116,.109,m.oak],
    [wide-.137,inner,.109,.044,m.stain],
  ] as const)ring(f,arch(r,spring),z,arch(t,spring),b,mat);
  fan(f,0,spring,.038,arch(inner,spring),draped?m.silk:m.nero);
  part(f,0,spring+inner/2,.083,.086,inner,.083,m.stain);
  part(f,0,spring,.099,wide*2,.152,.173,m.oak);
  part(f,0,spring/2,.018,2*wide,spring,.041,m.stain);
  const h=spring-.544,mid=.36+h/2;
  for(const s of pair){
    const x=s*inner/2;
    part(f,x,mid,.057,inner-.054,h+.126,.061,m.oak);
    const room=inner-.134;
    if(draped){
      const pleat=(i:number,y:number)=>f(x+room*(i/14-.5),y,.097+.027*(i%2));
      for(let i=0;i<14;i++)quad(m.silk,pleat(i,.36),pleat(i+1,.36),pleat(i+1,.36+h),pleat(i,.36+h));
    }else sheet(f,x,mid,.094,room,h,m.nero);
    line(f,loop(frame(x,.19,room-.094,.211)),.045,.036,m.oak);
    part(f,s*(wide+.082),spring/2,.064,.217,spring,.131,m.cream);
    part(f,s*(wide-.068),spring/2,.097,.114,spring,.147,m.oak);
    part(f,s*(wide+.089),spring-.047,.116,.334,.133,.188,m.chalk);
    part(f,s*.047,spring/2,.122,.095,spring,.081,m.stain);
    part(f,s*.057,1.128,.189,.043,.202,.065,m.brass);
    fan(f,s*.057,1.156,.222,ellipse(s*.057,1.156,.034,.034,7),m.brass,.04);
    // Fine relief in the triangular spandrel between the arch and wall pier.
    const sprig=shift(f,s*(wide+.108),spring+.636,.024);
    for(let i=0;i<4;i++){
      const p:Plan=[[0,.002],[s*(.13-i*.109),.219+i*.083]];
      leaf(sprig,p[0],p[1],.06,.01,m.putty,.068);
    }
    if(wide>1.04) {
      const scroll:Plan=[[.04,-.453],[.016,-.21],[-.096,.018],[-.22,.216],
        [-.411,.399],[-.636,.553],[-.921,.671],[-.807,.715],[-.152,.711],
        [.017,.697],[.117,.609],[.126,.481],[.056,.404],[-.064,.419],[-.113,.474],[-.081,.539]];
      line(sprig,scroll.map(([x,y])=>[x*s,y]),.048,.04,m.chalk);
      leaf(sprig,[-.445*s,.665],[-.093*s,.62],.049,.046,m.chalk,.051);
      leaf(sprig,[.124*s,.344],[-.028*s,.012],.06,.025,m.cream,.073);
      fan(sprig,-.036*s,.498,.052,ellipse(-.036*s,.498,.044,.046,7),m.cream,.053);
    }
  }
  const key=shift(f,0,spring+wide,.169);
  relief(key,[[-.107,-.05],[.107,-.05],[.187,.256],[-.187,.256]],0,m.cream);
  leaf(key,[0,-.014],[0,.208],.069,.006,m.chalk,.027);
}

export function shaft(k:Court,x:number,d:number,y:number,h:number,scale=1) {
  const {m,box,turnProfile,leaf,fan}=k;
  const r=.259*scale;
  box(x,y+.069,d,r*2.72,.138,r*2.72,m.cream);
  turnProfile(x,y,d,[[1.247*r,.135],[1.259*r,.183],[1.109*r,.214],
    [1.079*r,.254],[r,.291],[.927*r,h-.387],[1.015*r,h-.368],[1.033*r,h-.315],
    [.996*r,h-.287],[1.274*r,h-.142]],m.ivory,scale<1?12:16);
  box(x,y+h-.068,d,r*2.934,.139,r*2.934,m.chalk);
  for(const s of pair) {
    const f:Face=(u,v,z=0)=>[x+s*u,y+h+v,d+s*z];
    for(const t of pair) {
      const u=t*r*1.02;
      fan(f,u,-.201,r*1.071,ellipse(u,-.201,.107,.101,12),m.cream,.086);
      fan(f,u,-.201,r*1.071+.082,ellipse(u,-.201,.062,.06,9),m.chalk,.027);
      leaf(f,[0,-.261],[t*r*.67,-.109],.052,r*1.208,m.putty,.071);
    }
  }
}
