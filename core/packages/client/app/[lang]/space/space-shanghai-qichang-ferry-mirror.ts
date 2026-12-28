import {gallery as y,half,sides,type Terminal} from './space-shanghai-qichang-ferry-kit';
import type {Vec3} from './space-state';

// Section through Pujiang Mirror. The old deep beam at the front and
// the lower rear soffit are tied together by a continuous polished fold.
// All coordinates below are metres, from the outer edge of the gallery.
type Point=[z:number,h:number];
function lining(k:Terminal) {
  const {batch,m,box}=k;
  const profile:Point[]=[];
  for(let i=0;i<=12;i++){
    const z=.126+i*.276;
    profile.push([z,2.669+.235*Math.cos((z-1.102)*Math.PI/2.38)]);
  }
  const radius=.513,shoulder=profile[profile.length-1][1];
  profile.push([4.518,shoulder]);
  for(let i=1;i<=7;i++){
    const a=i*Math.PI/14;
    profile.push([4.518+radius*Math.sin(a),shoulder-radius+radius*Math.cos(a)]);
  }
  profile.push([5.031,.493]);
  for(let i=1;i<=7;i++){
    const a=i*Math.PI/14;
    profile.push([4.555+.476*Math.cos(a),.493-.476*Math.sin(a)]);
  }
  profile.push([4.018,.017]);
  // Offset layers follow the normal of the section. The leading sheet
  // carries the city's existing sky/glazing reflection; no extra camera.
  const contour=profile.map(([z,h],i)=>{
    const [p,q]=profile[Math.max(0,i-1)],[r,s]=profile[Math.min(profile.length-1,i+1)];
    const span=Math.hypot(r-p,s-q);
    return (x:number,d:number):Vec3=>[x,y+h-d*(r-p)/span,z+d*(s-q)/span];
  });
  const strip=(a:number,b:number,d0:number,d1:number,part:ReturnType<Terminal['batch']>)=>{
    for(let j=1;j<contour.length;j++){
      const start=contour[j-1],end=contour[j];
      part.quad(start(a,d0),start(b,d1),end(b,d1),end(a,d0),0,0,.5,b-a);
    }
  };
  const count=26,step=.49;
  for(let j=0;j<count;j++){
    const x=(j-count/2)*step;
    const d=.004+.004*Math.sin(j*4.271);
    strip(x+.009,x+step-.009,-.008,-.008,batch(m.silver));
    strip(x+.011,x+step/2,.001,d,batch(m.sheen));
    strip(x+step/2,x+step-.011,d,.001,batch(m.sheen));
  }
  for(let j=0;j<=count;j++){
    const x=(j-count/2)*step;
    strip(x-.019,x+.019,.013,.013,batch(m.warm));
    const z=4.02-(j%4===0?.775:j%3===0?.516:.304);
    box(m.zinc,x,y+.003,(4.044+z)/2,.035,.006,4.044-z);
    if(j%3!==1)box(m.zinc,x,y+.0028,.442+(j%5)*.058,.036,.0056,.462);
  }
  // Reflected ceiling returns either side of the inner bay end in a silver
  // pier. The outer walls stay open down to the ramp and its guard rail.
  for(const s of sides){
    const x=s*6.568;
    box(m.silver,x,y+1.354,2.528,.337,2.709,.704);
    box(m.iron,x,y+.054,2.528,.351,.107,.721);
    const pane=batch(m.sheen);
    pane.quad([x-.166,y+.109,2.172],[x+.166,y+.109,2.172],[x+.166,y+2.686,2.172],[x-.166,y+2.686,2.172]);
    box(m.render,x,y+1.299,5.251,.241,2.602,.383);
    for(let j=0;j<8;j++){
      const c=s*(6.583+.496*j);
      for(let i=1;i<=12;i++){
        const p=(n:number,f:number,h=0):Vec3=>[c+f,y+profile[n][1]+h,profile[n][0]];
        batch(m.oak).quad(p(i-1,-.246),p(i-1,.246),p(i,.246),p(i,-.246));
        batch(m.warm).quad(p(i-1,-.014,-.011),p(i-1,.014,-.011),p(i,.014,-.011),p(i,-.014,-.011));
      }
    }
  }
}

function seat(k:Terminal,x:number,z:number,run:number,w:number,h:number,holes:boolean) {
  const {m,batch}=k;
  // Cross section of the bench extruded across X. The slats run over both
  // rounded edges and taper all the way to the floor, like the actual seats.
  const contour:Point[]=[[0,.004],[.313,h-.084],[.369,h-.037],[.443,h-.008],[.501,h],
    [run-.501,h],[run-.443,h-.008],[run-.369,h-.037],[run-.313,h-.084],[run,.004]];
  const at=(u:number,p:number,v:number):Vec3=>[x+u,y+v,z+p];
  for(const s of sides){
    const skin=batch(m.zinc);
    for(let i=1;i<contour.length-1;i++){
      const anchor=at(s*w*.5,...contour[0]);
      const b=at(s*w*.5,...contour[i]),c=at(s*w*.5,...contour[i+1]);
      if(s===1)skin.triangle(anchor,b,c);else skin.triangle(anchor,c,b);
    }
    if(!holes)continue;
    for(let j=0;j<5;j++)for(let n=0;n<23;n++){
      const p=.414+(run-.828)*(n+(j%2)*.41)/23,v=.054+(h-.088)*j/5;
      // The perforations thin out toward one end. They are a warm surface
      // inlay rather than hundreds of new point lights.
      if(Math.sin(56*j+28.915*n+x)>.46+.35*Math.cos(2.94*p))continue;
      const q=(u:number,t:number)=>at(s*(w*.5+.0023),p+s*u,v+t);
      const r=.009;
      batch(m.warm).quad(q(-r,-r),q(-r,r),q(r,r),q(r,-r));
    }
  }
  for(let j=0;j<4;j++){
    const a=-w*.5+j*w/4,b=a+w/4;
    for(let i=1;i<contour.length;i++){
      const p=contour[i-1],q=contour[i];
      batch(m.oak).quad(at(a,...p),at(a,...q),at(b,...q),at(b,...p));
      if(j<3)batch(m.wall).quad(at(b-.003,p[0],p[1]+.002),at(b-.003,q[0],q[1]+.002),
        at(b+.003,q[0],q[1]+.002),at(b+.003,p[0],p[1]+.002));
    }
  }
}

function refreshments(k:Terminal){
  const {box,m,bar,drum}=k;
  // One bottle cabinet and a steel drinking fountain at the service end.
  const x=7.384,z=4.472;
  box(m.iron,x,y+.067,z,1.125,.134,.803);
  box(m.enamel,x,y+1.054,z,1.135,1.866,.823);
  box(m.red,x,y+1.094,z-.424,1.094,1.738,.036);
  box(m.dark,x-.116,y+1.234,z-.451,.771,1.326,.039);
  for(let i=0;i<5;i++){
    const low=y+.648+i*.243;
    box(m.zinc,x-.116,low,z-.508,.733,.028,.16);
    box(m.cool,x-.116,low+.018,z-.481,.721,.014,.023);
    for(let j=0;j<6;j++){
      const u=x-.419+j*.121;
      const colour=[m.blue,m.teal,m.red,m.ochre,m.orange][(i+j*3)%5];
      box(colour,u,low+.12,z-.504,.079,.163,.063);
      box(m.enamel,u,low+.119,z-.54,.062,.047,.009);
      box(m.steel,u,low+.21,z-.504,.049,.023,.04);
    }
  }
  k.batch(m.glass).quad([x-.5,y+.582,z-.59],[x+.263,y+.582,z-.59],[x+.263,y+1.89,z-.59],[x-.5,y+1.89,z-.59]);
  box(m.dark,x+.401,y+1.183,z-.469,.198,.314,.076);
  box(m.blue,x+.401,y+1.217,z-.516,.153,.171,.019);
  box(m.green,x+.401,y+1.081,z-.516,.093,.019,.02);
  box(m.dark,x-.025,y+.39,z-.458,.808,.209,.075);
  box(m.steel,x-.025,y+.418,z-.486,.712,.125,.054);
  const b=x+1.226;
  box(m.steel,b,y+.532,z,.715,1.039,.552);
  box(m.iron,b,y+.371,z-.282,.592,.609,.032);
  for(let j=0;j<7;j++)box(m.zinc,b,y+.224+j*.041,z-.303,.494,.016,.017);
  box(m.zinc,b,y+1.08,z,.733,.069,.604);
  drum(m.iron,b,y+1.115,z,.186,.012);
  bar(m.steel,[b,y+1.104,z+.201],[b,y+1.39,z+.201],.039,.039,8);
  bar(m.steel,[b,y+1.389,z+.215],[b,y+1.392,z-.027],.039,.039,8);
  box(m.blue,b,y+.944,z-.289,.126,.061,.037);
}

export function pujiangMirror(k:Terminal){
  const {m,box,bar}=k;
  box(m.enamel,0,y-.033,2.811,2*half,.066,5.622);
  box(m.render,0,y+1.452,5.444,12.859,2.911,.761);
  box(m.steel,0,y-.015,.019,21.66,.029,.038);
  for(const s of sides){
    // Only the side returns need a guard. The full north edge meets the
    // neighbouring deck without an upstand, glass barrier or hidden slab.
    const a=s*(half-.076);
    bar(m.dark,[a,y+1.078,.07],[a,y+1.078,5.281],.066,.075);
    bar(m.iron,[a,y+.095,.07],[a,y+.095,5.281],.039);
    for(let j=0;j<=38;j++){
      const z=.075+j*.1365;
      bar(j%9===0?m.iron:m.zinc,[a,y,z],[a,y+1.078,z],j%9===0?.048:.024);
    }
    box(m.zinc,s*9.327,y+.003,.199,2.539,.006,.053);
    seat(k,s*2.029,1.096,2.697,.583,.439,true);
    seat(k,s*4.674,.947,2.571,.661,.458,true);
    seat(k,s*5.409,1.031,2.151,.627,.327,false);
  }
  lining(k);
  refreshments(k);
}
