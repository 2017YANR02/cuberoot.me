import type { Vec3 } from './space-state';
import { perimeter } from './space-shanghai-pudong-taikang-arrival';
import { coreU, coreV, hallU, hallV, halves, lobbyDeck, pi, type Kit } from './space-shanghai-pudong-taikang-kit';
import { westStairs } from './space-shanghai-pudong-taikang-stairs';
import { lifts } from './space-shanghai-pudong-taikang-lifts';

// White jointed panels and the irregular celadon relief are confined to
// the east hall. The lower, west-facing lobby uses honey limestone instead.
function rainWall(k:Kit) {
  const {m,wall,lathe,box} = k;
  const v=coreV+.035;
  for (const [a,b] of [[-coreU,-1.792],[1.792,coreU]]) {
    for(let i=0;i<5;i++) {
      const pitch=(b-a)/5, u=a+pitch*i;
      for (let j=0;j<2;j++) {
        wall(m.porcelain,[u+.007,v],[u+pitch-.007,v],.117+j*3.344,3.446+j*3.344);
      }
    }
    box(m.bronze,[(a+b)/2,.073,v-.016],[b-a,.115,.074]);
  }
  for(let i=-6;i<6;i++) {
    for(let j=0;j<2;j++) {
      const u=coreU*i/6;
      wall(m.porcelain,[u+.008,v],[u+coreU/6-.008,v],6.813+j*3.692,10.487+j*3.692);
    }
  }
  // The density of drops increases towards the ceiling. The fixed
  // sequence keeps a clear lintel and a narrow unadorned perimeter.
  for(let i=1;i<=145;i++) {
    const x=((i*.618033989)%1-.5)*28.367;
    const h=13.836-12.661*((i*.754877666)%1)**2;
    if (h<7.32 && Math.abs(x)<2.609 || h<2.27 && x<-.56 && x>-11.491) continue;
    const r=.041+.039*(i*13%19)/19;
    lathe(m.celadon,[x,h,v+r*.316],[[0,-r],[.86*r,-.57*r],[r,.34*r],[.339*r,1.963*r],[0,r*4.338]],5,.525);
  }
}

function concierge(k:Kit) {
  const {m,quad,box,bar,lathe,span} = k;
  const v=11.788;
  // A folded off-white counter with a sloping bronze undercut.
  quad(m.porcelain,[-3.265,.642,v],[-3.265,1.139,v],[-10.737,1.139,v],[-10.737,.126,v]);
  quad(m.bronze,[-10.718,.028,v-.196],[-3.793,.031,v-.196],[-3.265,.642,v],[-10.737,.126,v]);
  quad(m.travertine,[-10.737,.126,v-.006],[-10.737,1.139,v-.006],[-3.265,1.139,v-.006],[-3.265,.642,v-.006]);
  span(m.porcelain,-10.78,-3.216,1.131,1.191,v-.875,v+.026);
  box(m.oak,[-7.271,.453,v-.446],[6.591,.873,.587]);
  span(m.porcelain,-10.732,-10.652,.064,1.13,v-.857,v+.003);
  span(m.porcelain,-3.325,-3.267,.646,1.127,v-.853,v-.008);
  box(m.light,[-7.151,.063,v-.223],[6.934,.037,.035]);
  for (let i=0;i<2;i++) {
    const u=-5.21-2.13*i;
    box(m.steel,[u,1.204,v-.479],[.267,.026,.163]);
    box(m.steel,[u,1.309,v-.465],[.051,.211,.052]);
    box(m.frame,[u,1.405,v-.467],[.532,.274,.044]);
    box(m.deep,[u,1.407,v-.493],[.49,.237,.013]);
  }
  lathe(m.black,[-9.68,1.19,v-.382],[[.125,0],[.191,.154],[.142,.417],[.111,.447],[.084,.447],[.09,.36]],10);
  for(let i=0;i<11;i++) {
    const angle=2*pi*i/11;
    const a:Vec3=[-9.68,1.578,v-.382];
    const b:Vec3=[a[0]+.319*Math.cos(angle),1.81+(i*7%11)*.045,a[2]+.207*Math.sin(angle)];
    bar(m.leaf,a,b,.013);
    lathe(i%3?m.red:m.porcelain,b,[[0,-.037],[.07,.02],[.031,.079],[0,.081]],5);
  }
  box(m.frame,[-11.259,.858,11.725],[.864,1.719,.197]);
  box(m.bronze,[-11.259,1.571,11.828],[.751,.031,.014]);
  for(let i=0;i<8;i++) {
    const w=i%3?.57:.39;
    box(i%3?m.edge:m.bronze,[-11.593+w/2,1.391-.117*i,11.827],[w,.017,.011]);
  }
}

function inlays(k:Kit,y:number,east:boolean) {
  const {quad,m} = k;
  const strip=(u:number,v:number,a:number,w:number,d:number) => {
    const p=(x:number,z:number):Vec3=>[u+x*Math.cos(a)-z*Math.sin(a),y+.003,v+x*Math.sin(a)+z*Math.cos(a)];
    quad(m.black,p(-w/2,-d/2),p(-w/2,d/2),p(w/2,d/2),p(w/2,-d/2));
  };
  for(let i=-5;i<=5;i++) {
    for(let j=0;j<4;j++) {
      const v=(east?1:-1)*(12.348+2.608*j+.346*Math.sin(i*2.641+j));
      const u=i*3.932+.818*Math.sin(j*1.61-i*1.903);
      if (!east && Math.abs(u)<8.47 && v<-15.891) continue;
      if (j===0 && (east?u<2.419 && u>-11.824:Math.abs(Math.abs(u)-6.15)<2.951)) continue;
      if (j===3 && Math.abs(u)<8.834) continue;
      if ((i+5+3*j)%5===1) continue;
      strip(u,v,.84*Math.sin(j*5.42+i*2.674),1.814,.563);
    }
  }
  for(const s of halves) {
    for(let i=0;i<3;i++) {
      strip(s*(17.72+i%2*2.962),(east?1:-1)*(i*3.213+1.847),s*(i*.414+.314),1.693,.476);
    }
  }
}

function soffits(k:Kit) {
  const {m,box,quad} = k;
  const strip=(x:number,y:number,a:number,b:number) => {
    // Visible undersides face down. Two shallow returns recess the lamp.
    quad(m.walnut,[x-.768,y,a],[x+.768,y,a],[x+.768,y,b],[x-.768,y,b]);
    box(m.oak,[x-.722,y-.033,(a+b)/2],[.065,.07,b-a]);
    box(m.light,[x+.617,y-.012,(a+b)/2],[.113,.05,b-a]);
  };
  for(let i=-14;i<=14;i++) {
    const u=i*1.606;
    strip(u,14.266,Math.abs(u)<15?coreV+.009:.001,hallV-.02);
    const rear=Math.abs(u)<15?-coreV-.009:-.03;
    strip(u,14.267,-hallV+.006,rear);
    if(Math.abs(u)>7.49) strip(u,6.964,-hallV+.026,rear);
    else {
      strip(u,6.964,-hallV+.026,-20.688);
      strip(u,6.964,-17.027,rear);
    }
  }
  for(const s of halves) box(m.amber,[0,14.134,s*9.775],[29.22,.043,.089]);
}

export function taikangLobby(k:Kit) {
  perimeter(k,0,14.3,k.m.travertine);
  lifts(k,0,1,14.3,true);
  lifts(k,0,-1,7.017,true);
  lifts(k,lobbyDeck,-1,6.978,true);
  westStairs(k);
  rainWall(k);
  concierge(k);
  inlays(k,0,true);
  inlays(k,0,false);
  inlays(k,lobbyDeck,false);
  soffits(k);
  // Keep the free edge of the gallery safe without blocking the view
  // through the full-height glazing at the north and south ends.
  for(const s of halves) {
    const a=coreU+.011,b=hallU-.046;
    k.wall(k.m.clear,[s*a,-.073],[s*b,-.073],lobbyDeck+.071,lobbyDeck+1.16);
    k.box(k.m.steel,[s*(a+b)/2,lobbyDeck+1.163,-.073],[b-a,.063,.071]);
    k.box(k.m.steel,[s*(a+b)/2,lobbyDeck+.068,-.073],[b-a,.121,.114]);
    for(let i=0;i<=4;i++) k.box(k.m.steel,[s*(a+(b-a)*i/4),lobbyDeck+.574,-.071],[.035,1.15,.041]);
  }
}
