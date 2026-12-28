import { localFace, type Face } from './space-shanghai-block';
import { park, turn, type Podium } from './space-shanghai-raffles-podium-kit';

// A short section of the MZ campsite, with a raised boardwalk, arched
// canvas rooms and a string of bulbs over the open dining area.
export function camp(k:Podium) {
  const {m,box,mesh,text,oval}=k;
  const area=localFace(30.83,-.047,-.836);
  const base=park+.123,canvas=mesh(m.canvas),frame=mesh(m.graphite),wood=mesh(m.walnut);
  box(area,0,park+.0615,0,25.64,.123,10.927,m.timber);
  for(const v of [-5.352,5.352])box(area,0,base+.003,v,25.563,.015,.077,m.honey);
  function room(f:Face) {
    const point=(i:number,v:number)=>{
      const t=Math.PI*i/8;
      return f(-2.417*Math.cos(t),base+.312+2.304*Math.sin(t),v);
    };
    const front=2.052,back=-2.052;
    for(let i=0;i<8;i++) {
      canvas.quad(point(i,front),point(i+1,front),point(i+1,back),point(i,back));
      canvas.triangle(point(i,back),point(i+1,back),f(0,base+.314,back));
      for(const v of [-front,0,front])frame.strut(point(i,v),point(i+1,v),.041);
    }
    for(const u of [-1,1]){
      const x=2.413*u;
      box(f,x,base+.156,0,.106,.312,4.14,m.walnut);
      box(f,x*.677,base+.238,-.052,.467,.472,2.614,m.walnut);
      box(f,x*.677,base+.51,-.052,.522,.094,2.692,m.ivory);
    }
    box(f,0,base+.149,back,4.81,.332,.054,m.canvas);
    box(f,0,base+.766,-.079,1.174,.094,2.519,m.walnut);
    for(const z of [-.988,.988])box(f,0,base+.359,z,.883,.734,.082,m.walnut);
    frame.strut(f(0,base+2.632),f(0,base+2.058),.035);
    oval(f(0,base+1.984),.163,.174,.165,m.opal);
  }
  for(const x of [-9.024,-3.021,3.017,9.038])room(turn(area,x,-2.132));
  const portal=turn(area,0,4.485);
  for(const s of [-1,1]){
    const x=s*2.387;
    for(const v of [-1,1]) {
      wood.strut(portal(x,base,v*.826),portal(x,base+3.113,.077),.124);
    }
    box(portal,s*10.622,base+1.547,.078,.139,3.094,.144,m.walnut);
  }
  box(portal,0,base+2.664,0,4.963,.698,.169,m.ivory);
  text(portal,'MZ',-1.853,base+2.679,.093,.821,.367,m.walnut);
  text(portal,'EXTREME CAMPING',.451,base+2.673,.093,3.289,.231,m.walnut);
  for(let j=0;j<3;j++){
    const a=[-10.622,-2.387,2.387][j],b=[-2.387,2.387,10.622][j];
    const cable=(i:number)=>portal(a+(b-a)*i/7,base+3.069-(j===1?.041:.419)*Math.sin(i*Math.PI/7),.088);
    for(let i=0;i<7;i++){
      frame.strut(cable(i),cable(i+1),.032);
      const [x,y,z]=cable(i+.5);
      oval([x,y-.067,z],.076,.082,.076,m.honey);
    }
  }
}
