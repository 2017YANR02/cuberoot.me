import type { Face } from './space-shanghai-block';
import type { ParkedCar } from './space-shanghai-banks31-jiangnan-vehicles';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';

// Close street views need glass distinct from the car paint and trim. Each
// car fits the same parking envelope used by the vehicle and foot solvers.
// The frame supplies local right, up and forward in a right-handed basis.
export function parkedFleet(p:Plot,cars:ParkedCar[],frame:(car:ParkedCar)=>Face) {
  p.paint('ceramic',0xe5e5e0,.32,.29,.075);
  p.paint('alloy',0xa1acb2,.59,.33,.047);
  p.paint('black',0x232832,.32,.241,.023);
  p.paint('ocean',0x33516b,.41,.26,.047);
  p.paint('claret',0x872f31,.325,.29,.046);
  p.paint('tyre',0x212124,.034,.842,.014);
  p.paint('grille',0x191e24,.083,.67,.016);
  p.paint('windshield',0x334656,.57,.16,.037);
  p.paint('tint',0x283947,.484,.23,.028);
  p.paint('chrome',0xbac5cc,.697,.286,.086);
  p.paint('reflector',0xab2520,.235,.28,.176);
  p.paint('plate',0x255694,.152,.383,.056);
  p.paint('lens',0xdbe6e4,.437,.212,.22);
  const swatches=['alloy','ceramic','black','claret','ceramic','ocean','black','alloy','black','ceramic','ocean'];
  for(const [index,car] of cars.entries()) {
    const f=frame(car);
    const {w,h,d}=car, b=w/2, l=d/2, suv=h>1.6, sport=!suv&&d>4.6;
    const coat=swatches[(index+Math.floor(index/7))%swatches.length];
    const sill=suv?1.03:sport?.875:.918;
    // Round the ends, flare at wheel height, then step the glass inboard.
    function section(y:number,half:number,a:number,t:number,c:number) {
      return [
        f(c-half,y,a),f(half-c,y,a),f(half-c*.33,y,a+c*.21),f(half-.045,y,a+c*.61),
        f(half,y,a+c*1.42),f(half,y,t-c*1.42),f(half-.045,y,t-c*.61),f(half-c*.33,y,t-c*.21),
        f(half-c,y,t),f(c-half,y,t),f(c*.33-half,y,t-c*.21),f(.045-half,y,t-c*.61),
        f(-half,y,t-c*1.42),f(-half,y,a+c*1.42),f(.045-half,y,a+c*.61),f(c*.33-half,y,a+c*.21),
      ];
    }
    const rear=-l+(suv?.21:sport?.557:.684), rake=suv?.346:sport?.682:.524;
    const front=l-(suv?1.143:1.102),wind=sport?.861:.694;
    const base=section(.187,b-.087,.105-l,l-.117,.341);
    const bumper=section(.393,b-.035,-l,l,.34);
    const waist=section(sill-.238,b-.029,.021-l,l-.031,.363);
    const shoulder=section(sill-.08,b-.047,.092-l,l-.139,.373);
    const cowl=section(sill,b-.094,rear,front,.215);
    const edge=section(sill+.045,b-.104,rear+.042,front-.035,.219);
    const top=section(h-.088,b-.224,rear+rake,front-wind,.216);
    const cap=section(h-.039,b-.284,rear+rake+.087,front-wind-.068,.237);
    for(let j=0;j<16;j++) {
      const n=(j+1)%16;
      const span=(m:string,low:Vec3[],high:Vec3[])=>p.quad(m,low[j],high[j],high[n],low[n]);
      span('tyre',base,bumper);
      span(coat,bumper,waist);
      span(coat,waist,shoulder);
      span(coat,shoulder,cowl);
      span('chrome',cowl,edge);
      span(j===8?'windshield':[1,2,6,7,9,10,14,15].includes(j)?coat:'tint',edge,top);
      span(coat,top,cap);
      p.tri(coat,cap[j],f(0,h,-.326),cap[n]);
    }
    const wheel=suv?.362:.328;
    for(const s of [-1,1]) {
      const corner=(u:number,y:number,v:number)=>f(s*u,y,v);
      const strut=(m:string,a:Vec3,b:Vec3,width:number)=>p.beam(m,a,b,width,4);
      strut('grille',corner(b-.09,sill+.016,-.159),corner(b-.216,h-.073,-.196),.097);
      strut(coat,corner(b-.097,sill+.017,front-.287),corner(b-.224,h-.078,front-wind-.242),.062);
      strut(coat,corner(b-.09,sill+.04,rear+.284),corner(b-.214,h-.083,rear+rake+.216),.112);
      strut('chrome',corner(b-.089,sill+.041,rear+.29),corner(b-.089,sill+.041,front-.297),.031);
      strut('grille',corner(b-.031,.424,-.159),corner(b-.042,sill-.096,-.159),.013);
      for(const v of [-.859,.039])strut('chrome',corner(b-.018,sill-.178,v),corner(b-.018,sill-.178,v+.17),.024);
      strut(coat,corner(b-.119,sill+.135,front-.28),corner(b+.061,sill+.118,front-.342),.091);
      strut('grille',corner(b-.089,sill+.107,front-.312),corner(b+.061,sill+.091,front-.364),.064);
      for(const t of [-1,1]){
        const z=t*(l-(suv?.838:.889));
        const ring=(j:number,r:number,x:number)=>{
          const a=j*Math.PI/6;
          return corner(x,wheel+wheel*r*Math.sin(a),z+r*wheel*Math.cos(a));
        };
        const centre=corner(b+.002,wheel,z),hub=corner(b+.009,wheel,z);
        for(let i=0;i<12;i++){
          const a=i*s,k=a+s;
          const one=ring(a,1,b),two=ring(k,1,b);
          p.quad('tyre',one,two,ring(k,1,b-.244),ring(a,1,b-.244));
          p.tri('tyre',centre,two,one);
          p.tri('chrome',hub,ring(k,.664,b+.006),ring(a,.664,b+.006));
          if(i%2===0)p.tri('grille',corner(b+.012,wheel,z),ring(k,.543,b+.014),ring(a,.543,b+.014));
        }
      }
    }
    for(const s of [-1,1]){
      const end=(u:number,y:number,q=0)=>f(s*u,y,s*(l-q));
      const badge=(m:string,x:number,y:number,w:number,h:number,q:number)=>p.quad(m,
        end(x-w/2,y-h/2,q),end(x+w/2,y-h/2,q),end(x+w/2,y+h/2,q),end(x-w/2,y+h/2,q));
      if(s>0){
        badge('grille',0,.487,1.181,.183,-.011);
        badge('chrome',0,.568,1.224,.021,-.014);
      }else badge('chrome',0,sill-.223,1.235,.026,-.007);
      badge('plate',0,.494,.427,.138,-.023);
      for(const side of [-1,1]){
        const key=s>0?'lens':'reflector',y=sill-.243;
        const lo=side>0?.35:-.594,hi=side>0?.594:-.35;
        badge(key,(lo+hi)/2,y,hi-lo,.121,-.006);
        const a=end(side*.594,y-.061,-.006),b=end(side*.594,y+.061,-.006);
        const c=end(side*.836,y+.082,.152),d=end(side*.836,y-.035,.152);
        if(side>0)p.quad(key,a,d,c,b);else p.quad(key,d,a,b,c);
      }
    }
  }
}
