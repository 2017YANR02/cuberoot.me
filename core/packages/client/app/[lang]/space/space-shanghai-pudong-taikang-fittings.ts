import type { Vec3 } from './space-state';
import { coreU, coreV, halves, pi, shared, U, V, type Kit, type Mat } from './space-shanghai-pudong-taikang-kit';
import { perimeter } from './space-shanghai-pudong-taikang-arrival';
import { lifts } from './space-shanghai-pudong-taikang-lifts';

// Heights on the leasing drawing are clear heights above the raised floor.
export function officeLevel(k:Kit, h:number) {
  const {m,box,span}=k;
  box(h===shared?m.marble:m.carpet,[0,h-.122,0],[2*U-.027,.244,2*V-.027]);
  box(m.porcelain,[0,h+3.215,0],[2*U-.034,.23,2*V-.034]);
  lifts(k,h,1,3.1);
  span(m.travertine,-coreU,coreU,h,h+3.097,-coreV,.029);
  perimeter(k,h,3.097,m.porcelain);
  // The service core has a 2 m perimeter gallery. The office outside it
  // is finished only in the leased bays with a view.
  if (h===shared) {
    for (const s of halves) {
      box(m.travertine,[s*14.566,h+1.541,10.635],[.139,3.094,2.113]);
      box(m.light,[s*7.156,h+3.079,10.528],[11.78,.049,.109]);
    }
  } else {
    for (const s of halves) {
      if (s<0) box(m.travertine,[-16.606,h+1.551,0],[.127,3.102,23.42]);
      else {
        span(m.travertine,16.543,16.669,h,h+3.102,-11.704,-4.826);
        span(m.travertine,16.543,16.669,h,h+3.102,-3.361,11.697);
        span(m.travertine,16.543,16.669,h+2.597,h+3.097,-4.83,-3.358);
      }
      const width=s>0?33.11:18.211, u=s>0?0:-7.45;
      box(m.travertine,[u,h+1.551,s*11.629],[width,3.102,.15]);
      box(m.light,[0,h+3.09,10.536*s],[30.482,.043,.093]);
      box(m.light,[s*15.569,h+3.089,0],[.103,.046,20.74]);
      for(const x of [-11.102,6.231,12.587]) {
        const z=s*(coreV+.042);
        box(m.oak,[x,h+1.205,z],[1.195,2.409,.077]);
        box(m.frame,[x,h+1.04,z+.06*s],[.295,.043,.077]);
      }
    }
    // The high-zone tenancy opens onto the north side of the gallery.
    span(m.porcelain,10.217,16.594,h,h+3.101,-11.699,-11.554);
    span(m.porcelain,1.65,7.979,h,h+3.101,-11.69,-11.557);
    span(m.porcelain,7.971,10.229,h+2.66,h+3.098,-11.687,-11.567);
  }
}

export function fittings(k:Kit, h:number) {
  const {m,box,bar,quad,lathe,disk,wall}=k;
  const piece=(finish:Mat,u:number,y:number,v:number,w:number,height:number,d:number,turn=0)=>
    box(finish,[u,h+y,v],[w,height,d],turn);
  const place=(u:number,v:number,turn:number)=>(x:number,y:number,z:number):Vec3=>
    [u+x*Math.cos(turn)-z*Math.sin(turn),h+y,v+x*Math.sin(turn)+z*Math.cos(turn)];

  function globe(u:number,v:number,lit:number,r=.133,ceiling=3.096) {
    bar(m.bronze,[u,h+ceiling,v],[u,h+lit+r*.82,v],.019);
    lathe(m.light,[u,h+lit,v],[[0,-r],[.788*r,-.684*r],[r,0],[.788*r,.684*r],[0,r]],7);
  }

  // Three-sided frame and a glass panel. Use a separate call either side
  // of an opening so there is no invisible collision surface in a door.
  function screen(x1:number,z1:number,x2:number,z2:number,panes:number,smoked=false) {
    const pos=(a:number,y:number):Vec3=>[x1+(x2-x1)*a,h+y,z1+(z2-z1)*a];
    wall(smoked?m.veil:m.clear,[x1,z1],[x2,z2],h+.031,h+3.074);
    for (const y of [.044,3.053]) bar(m.bronze,pos(0,y),pos(1,y),.077,.081);
    for(let i=0;i<=panes;i++) bar(m.bronze,pos(i/panes,.017),pos(i/panes,3.094),.044,.069);
  }

  function tree(u:number,v:number,base:number,size=1) {
    const p=(x:number,y:number,z:number):Vec3=>[u+size*x,h+base+size*y,v+size*z];
    lathe(m.porcelain,p(0,0,0),[[.119*size,0],[.168*size,.226*size],[.193*size,.269*size],[.143*size,.266*size],[0,.224*size]],8);
    for(let i=0;i<8;i++) {
      const t=2.39996*i,r=.23+.099*(i%3), a=.18+.13*(i%4);
      const point=(d:number,y:number,w=0)=>p(d*Math.cos(t)-w*Math.sin(t),y,d*Math.sin(t)+w*Math.cos(t));
      const root=point(.018,.215),tip=point(r,.459+a);
      const elbow=point(r*.283,.359+a*.59);
      bar(m.leaf,root,elbow,.013*size);
      for(const s of halves) {
        const q=point(r*.582,.516+a*.711,.069*s);
        const ridge=point(r*.713,.494+a*.847);
        k.triangle(m.leaf,elbow,ridge,q);
        k.triangle(m.leaf,ridge,tip,q);
      }
    }
  }

  function lounge(u:number,v:number,turn:number,cloth:Mat,r=.458) {
    const p=place(u,v,turn);
    for(const s of halves) for(const z of halves) {
      bar(m.frame,p(s*r*.721,.018,z*r*.676),p(s*r*.58,.323,z*r*.578),.044,.036);
    }
    lathe(cloth,p(0,.294,0),[[0,0],[r*.83,0],[r,.064],[r*.958,.152],[r*.788,.193],[0,.209]],10,.893);
    // The sides of the shell wrap forward and fall to arm height.
    const at=(i:number,d:number,low=false)=>{
      const t=pi*(i/8-.5)*1.32;
      const y=low?.299:.657+.253*Math.max(0,Math.cos(t));
      return p(d*r*Math.sin(t),y,-d*r*.856*Math.cos(t));
    };
    for(let i=0;i<8;i++) {
      quad(m.frame,at(i,1,true),at(i,1),at(i+1,1),at(i+1,1,true));
      quad(cloth,at(i+1,.831,true),at(i+1,.831),at(i,.831),at(i,.831,true));
      quad(cloth,at(i,.831),at(i+1,.831),at(i+1,1),at(i,1));
    }
    quad(cloth,at(0,.831,true),at(0,.831),at(0,1),at(0,1,true));
    quad(cloth,at(8,1,true),at(8,1),at(8,.831),at(8,.831,true));
  }

  function taskChair(u:number,v:number,turn:number,cloth:Mat) {
    const p=place(u,v,turn);
    bar(m.steel,p(0,.096,0),p(0,.441,0),.065,.065,6);
    for(let i=0;i<5;i++) {
      const a=i*pi*.4;
      const foot=(r:number,y:number)=>p(r*Math.cos(a),y,r*Math.sin(a));
      bar(m.steel,foot(0,.117),foot(.281,.062),.031,.037);
      bar(m.frame,foot(.274,.011),foot(.281,.078),.047);
    }
    box(cloth,p(0,.459,0),[.483,.082,.466],turn);
    const b=(x:number,y:number,z=0)=>p(x,y,z-.174-.159*(y-.438));
    quad(cloth,b(.231,.437),b(.23,.993),b(-.23,.993),b(-.231,.437));
    quad(cloth,b(-.231,.437,-.043),b(-.23,.993,-.043),b(.23,.993,-.043),b(.231,.437,-.043));
    bar(m.steel,b(-.236,.997,-.016),b(.236,.997,-.016),.032,.06);
    for (const s of halves) {
      bar(m.steel,b(s*.232,.445,-.016),b(s*.232,.995,-.016),.024,.056);
      bar(m.steel,p(s*.248,.448,-.069),p(s*.248,.679,-.101),.026);
      bar(m.frame,p(s*.248,.679,-.157),p(s*.248,.679,.127),.032);
    }
  }

  function roundTable(u:number,v:number,top:number,r:number,finish:Mat) {
    disk(m.bronze,[u,h+.033,v],r*.582,.045,10);
    bar(m.bronze,[u,h+.051,v],[u,h+top-.042,v],.083,.083,8);
    disk(finish,[u,h+top-.031,v],r,.061,14);
  }

  function deskGear(u:number,v:number,side:number,desk=.755) {
    const p=place(u,v,side>0?0:pi);
    box(m.steel,p(0,desk+.017,-.033),[.246,.026,.171]);
    bar(m.frame,p(0,desk+.019,0),p(0,desk+.235,0),.037);
    box(m.frame,p(0,desk+.352,0),[.568,.353,.041]);
    box(m.deep,p(0,desk+.352,.023),[.536,.316,.013]);
    box(m.steel,p(0,desk+.013,.282),[.397,.024,.123]);
    for(let i=0;i<4;i++) {
      box(m.frame,p(-.04,desk+.026,.242+i*.024),[.287,.006,.016]);
    }
    box(m.frame,p(.146,desk+.026,.278),[.059,.006,.09]);
    box(m.frame,p(.297,desk+.024,.262),[.059,.048,.087]);
  }

  function meeting(u:number,v:number,side:number,length:number,chairs:number) {
    piece(m.porcelain,u,.745,v,length,.072,1.35);
    for(const s of halves) {
      piece(m.steel,u+s*(length/2-.34),.374,v,.106,.702,1.17);
      for(let i=0;i<chairs;i++) {
        const x=u+(i-(chairs-1)/2)*((length-.16)/chairs);
        taskChair(x,v+.987*s,s===1?pi:0,m.porcelain);
      }
      piece(m.frame,u+length*.239*s,.786,v,.469,.015,.115);
    }
    piece(m.walnut,side,.428,v,.517,.856,3.223);
    piece(m.black,side+.139,.412,v,.296,.757,3.049);
    piece(m.black,side,1.747,v,.171,1.099,2.015);
    piece(m.deep,side+(side>u?-.088:.088),1.753,v,.016,1.038,1.947);
    piece(m.celadon,side+(side>u?-.108:.108),1.241,v+.701,.017,.019,.113);
    piece(m.light,u,3.068,v,length+.312,.042,.066);
  }
  return {piece,place,screen,globe,tree,lounge,taskChair,roundTable,deskGear,meeting};
}
export type Furniture=ReturnType<typeof fittings>;
