import type { Face } from './space-shanghai-block';
import { at, both, frame } from './space-shanghai-bund-communications-hall-kit';
import { side, type Mat, type Museum } from './space-shanghai-bund-communications-exhibit-kit';
import { flower } from './space-shanghai-bund-communications-exhibit-plants';

function centre(k:Museum,f:Face) {
  const {m,quad,tri,ring,sheet,stroke}=k;
  const wheel=1.116;
  const tip=(i:number,r:number,d:number)=>at(f,r*Math.sin(i),wheel+r*Math.cos(i),d);
  const tau=2*Math.PI;
  // Layered ray tips, suspension bar and radial teeth in the screen image.
  for(let i=0;i<56;i++) {
    const a=i*tau/56,r=i%7===0?.642:.594+.041*Math.cos(8*a);
    quad(tip(a+.046,.368,-.016),tip(a+.022,r,-.016),tip(a-.021,r,-.016),tip(a-.045,.368,-.016),i%2?m.pale:m.gold);
    stroke(f,.433*Math.sin(a),wheel+.433*Math.cos(a),r*Math.sin(a),wheel+r*Math.cos(a),-.018,.009,m.white);
  }
  for(const [r,w,mat] of [
    [.455,.026,m.bronze],[.43,.436,m.pale],[.416,.011,m.gold],[.349,.019,m.gold],[.327,.338,m.red],[.296,.297,m.ruby],
  ] as const) ring(f,0,wheel,-.021-(.456-r)*.099,r,w,mat,48);
  for(let i=0;i<35;i++) {
    const a=(i-17)*.139;
    const xpos=.384*Math.sin(a),ypos=wheel+.384*Math.cos(a);
    stroke(f,xpos-.014*Math.sin(a-.139),ypos-.014*Math.cos(a-.139),
      xpos+.022*Math.sin(a+.139),ypos+.022*Math.cos(a+.139),-.036,.012,m.bronze);
  }
  function star(x:number,y:number,r:number,d:number,mat:Mat) {
    const p=(i:number)=>at(f,x+r*(i%2?.44:1)*Math.sin(i*Math.PI/5),y+r*(i%2?.44:1)*Math.cos(i*Math.PI/5),d);
    for(let i=0;i<10;i++)tri(p(i+1),p(i),at(f,x,y,d),mat);
  }
  for(let i=-2;i<=2;i++)star(.091*i,1.296-i*i*.016,i===0?.052:.027,-.046,m.pale);
  for(const [y,h,w] of [[.968,.017,.401],[.998,.068,.326],[1.092,.011,.292],[1.137,.014,.257],[1.167,.012,.217]])sheet(f,0,y,-.044,w,h,m.gold);
  for(let i=-3;i<=3;i++)sheet(f,i*.031,1.106,-.048,.011,.039,m.pale);
  for(let i=-2;i<=2;i++)ring(f,i*.055,1.025,-.047,.016,.02,m.red,7,0,Math.PI);
  for(const sign of both) {
    for(let j=0;j<9;j++) {
      const a=(.11+j*.129)*sign,dx=.271*Math.sin(a),dy=wheel-.266*Math.cos(a);
      stroke(f,dx-.027*sign,dy,dx+.01*sign,dy+.033,-.049,.021,m.gold);
    }
    stroke(f,sign*.038,1.676,sign*.22,1.47,-.017,.036,m.gold);
    stroke(f,sign*.013,1.69,sign*.253,1.915,-.019,.033,m.pale);
    stroke(f,sign*.238,1.895,sign*.439,1.971,-.017,.043,m.gold);
    sheet(f,sign*.229,1.871,-.024,.331,.027,m.white);
  }
  sheet(f,0,1.66,-.025,.079,.276,m.gold);
  sheet(f,0,1.684,-.028,.033,.235,m.white);
  sheet(f,0,1.911,-.023,.916,.083,m.red);
  sheet(f,0,1.964,-.025,.978,.035,m.pale);
  sheet(f,0,1.901,-.026,.839,.017,m.gold);
  ring(f,0,1.906,-.029,.061,.066,m.pale);
  star(0,1.906,.045,-.032,m.gold);
}

function lightTrail(k:Museum,f:Face) {
  const {m,quad,sheet}=k;
  // A low band of towers and light trails fades behind the gold disk.
  for(let i=0;i<71;i++) {
    const x=(i-35)*.0715;
    const h=.052+.136*(1+Math.sin(i*4.417))*.5*(1-.29*Math.abs(x));
    sheet(f,x,.41,-.005,.067,h,i%3===0?m.warm:m.orange);
    sheet(f,x,.409+h,-.007,.062,.007,m.pale);
  }
  for(const s of both) {
    for(let j=0;j<13;j++) {
      const p=(i:number,off:number)=>{
        const x=(i+.5*j)*.056;
        return at(f,s*(x+.073),.417+.032*Math.cos(x+j*.35)+.011*j+.009*x*x+off,-.009-j*.00036);
      };
      for(let i=0;i<37;i++) {
        const c=j%3===0?m.pale:j%3===1?m.gold:m.rose;
        const a=p(i,0),b=p(i+1,0),e=p(i+1,.0037),v=p(i,.0037);
        if(s>0)quad(a,b,e,v,c);else quad(v,e,b,a,c);
      }
    }
  }
}

function leaves(k:Museum,s:number) {
  const {entry:f,box,sheet,m}=k;
  const leaf=frame(f,.631*s,5.667,s*side);
  sheet(leaf,0,.107,0,.558,2.003,m.glass);
  for(const j of both) box(leaf,.286*j,.009,0,.028,2.176,.032,m.bronze);
  box(leaf,0,.011,0,.571,.119,.046,m.bronze);
  box(leaf,0,2.103,0,.571,.071,.04,m.bronze);
  for(const y of [.947,1.004,1.061])box(leaf,-.131*s,y,0,.287,.021,.044,m.gold);
  for(const y of [.204,1.811])box(leaf,.291*s,y,0,.034,.139,.048,m.gold);
}

export function projection(k:Museum) {
  const {entry:f,box,sheet,m,round,tile}=k;
  const face=frame(f,0,14.625);
  box(face,0,0,.128,7.647,2.556,.228,m.steel);
  box(face,0,.186,.003,5.936,2.21,.204,m.pale);
  box(face,0,.317,-.096,5.493,1.972,.132,m.warm);
  box(face,0,.273,-.177,5.167,1.949,.047,m.ruby);
  const screen=frame(face,0,-.201);
  lightTrail(k,screen);
  centre(k,screen);
  for(const s of both) {
    leaves(k,s);
    const mirror=frame(face,s*3.434,-.027,-s*.043);
    sheet(mirror,0,.331,0,.684,1.901,m.red);
    sheet(mirror,0,.409,-.006,.653,.068,m.orange);
    sheet(mirror,0,.468,-.008,.652,.013,m.gold);
    box(face,s*3.018,.088,-.021,.075,2.382,.059,m.shadow);
    box(face,s*3.737,.02,-.061,.099,2.517,.131,m.steel);
    box(face,s*3.128,.132,-.012,.021,2.271,.094,m.gold);
  }
  box(face,0,.002,-.109,7.681,.176,.382,m.steel);
  box(face,0,.021,-.307,7.531,.029,.03,m.opal);
  box(face,0,.036,-.329,6.887,.038,.014,m.zinc);
  for(let j=-4;j<=4;j++) flower(k,f,j*.727,14.082,.731,j,true);
  round(f,0,.0022,10.793,.242,.0028,m.red,.242,28);
  for(const sign of both) {
    tile(f,sign*.038,.0055,10.81,.042,.129,m.pale);
    tile(f,sign*.038,.0056,10.715,.036,.032,m.pale);
  }
}
