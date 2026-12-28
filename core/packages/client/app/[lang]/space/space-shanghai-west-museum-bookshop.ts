import type { Face } from './space-shanghai-block';
import { lower, piano, plan } from './space-shanghai-west-museum-plan';
import { type Skin, type Studio } from './space-shanghai-west-museum-kit';

// The free-standing shelving sits between, rather than against, the
// double-height piers. Open centre aisles lead to both river approaches.
function bookshop(k: Studio) {
  const {box,m,sheet}=k;
  const stock=[m.print,m.ochre,m.ink,m.ice,m.blue,m.rust,m.print,m.walnut];
  for(const [i,z] of [-7.425,7.425].entries()) for(const sign of [-1,1]) {
    const u=sign*3.384;
    box(m.ink,plan,u-1.61,u+1.61,z-.296,z+.297,0,.108);
    box(m.oak,plan,u-1.622,u+1.622,z-.327,z+.321,.09,1.956);
    for(let n=0;n<4;n++) {
      const base=.14+.452*n;
      box(m.walnut,plan,u-1.547,u+1.547,z-.381,z+.381,base,base+.409);
      for(const face of [-1,1]) {
        const v=z+face*.386;
        for(let j=0;j<23;j++) {
          const t=(7*j+i*13+n*17+sign*19+face*3+46)%stock.length;
          const x=u+face*(-1.496+.13*j), y=base+.28+.017*((j+n*5)%7);
          sheet(stock[t],plan,x,x+.122*face,v,base+.006,y);
          if (j%4===0) sheet(stock[(t+3)%stock.length],plan,x+.018*face,x+.11*face,v+.004*face,y-.055,y-.035);
        }
      }
      box(m.oak,plan,u-1.623,u+1.623,z-.409,z+.409,base+.409,base+.453);
    }
    for(const t of [-1,1])box(m.oak,plan,u+t*1.578,u+t*1.629,z-.415,z+.415,.097,1.967);
  }
  for(const s of [-1,1])for(const t of [-1,1]){
    const u=2.966*s,v=3.78*t;
    box(m.shadow,plan,u-1.343,u+1.343,v-.633,v+.633,0,.097);
    box(m.oak,plan,u-1.368,u+1.368,v-.723,v+.723,.09,.738);
    box(m.print,plan,u-1.436,u+1.436,v-.76,v+.76,.731,.798);
    for(let i=0;i<10;i++) {
      const x=u-1.064+(i%5)*.532, z=v+(i>4?.351:-.351);
      const h=.849+.047*(i%3);
      box(m.print,plan,x-.204,x+.204,z-.273,z+.273,.79,h);
      box(stock[(i+s+4)%7],plan,x-.206,x+.206,z-.277,z+.277,h-.004,h+.017);
      box(m.ink,plan,x-.169,x+.087,z-.2,z-.159,h+.014,h+.019);
    }
  }
  // First-floor reception outside the column grid.
  box(m.shadow,plan,-6.84,-.734,14.317,15.351,0,.142);
  box(m.oak,plan,-6.95,-.627,14.22,15.46,.139,1.024);
  box(m.white,plan,-7.02,-.561,14.14,15.56,1.019,1.087);
  box(m.light,plan,-6.838,-.692,15.463,15.487,.938,.973);
  for(const x of [-5.64,-2.627]) {
    box(m.silver,plan,x-.179,x+.179,14.63,14.824,1.084,1.127);
    box(m.edge,plan,x-.052,x+.052,14.673,14.742,1.112,1.36);
    box(m.ink,plan,x-.324,x+.324,14.628,14.774,1.265,1.643);
    box(m.blue,plan,x-.301,x+.301,14.613,14.632,1.294,1.617);
    box(m.print,plan,x+.489,x+.923,14.802,15.116,1.081,1.18);
    box(m.rust,plan,x+.491,x+.931,14.798,15.121,1.177,1.188);
  }
}

function chair(k: Studio,f: Face,x:number,v:number,y:number,upholstery: Skin) {
  const {box,m,g}=k;
  for(const i of [-1,1]) for(const j of [-1,1]) {
    g.beam(f(x+i*.204,y,v+j*.228),f(x+i*.173,y+.456,v+j*.171),.039,m.walnut,.04);
  }
  box(upholstery,f,x-.241,x+.241,v-.261,v+.231,y+.424,y+.492);
  for(const s of [-1,1])
    g.beam(f(x+s*.205,y+.462,v+.15),f(x+s*.223,y+.761,v+.212),.032,m.walnut,.031);
  box(upholstery,f,x-.251,x+.251,v+.173,v+.264,y+.687,y+.831);
}

function table(k: Studio,x:number,v:number,y:number,i:number) {
  const {m,column,box}=k;
  column(m.ink,[x,v],y,y+.047,.316,.318,8);
  column(m.silver,[x,v],y+.039,y+.719,.076,.067,7);
  column(m.oak,[x,v],y+.706,y+.768,.543,.536,12);
  for(const sign of [-1,1]){
    const f: Face = (u,h,z=0)=>[x-sign*z,h,v+sign*u];
    chair(k,f,0,.868,y,i%3?m.field:m.walnut);
  }
  column(m.white,[x-.129,v+.081],y+.767,y+.873,.062,.073,7);
  column(m.walnut,[x-.129,v+.081],y+.868,y+.878,.057,.057,7);
  if(i%2) box(m.print,plan,x+.093,x+.313,v-.279,v+.143,y+.768,y+.796);
}

function bar(k: Studio,x:number,v:number,y:number) {
  const {m,column,box}=k;
  box(m.shadow,plan,x-3.801,x+3.801,v-.41,v+.421,y,y+.083);
  box(m.walnut,plan,x-3.841,x+3.841,v-.437,v+.442,y+.079,y+1.01);
  box(m.light,plan,x-3.815,x+3.815,v-.513,v-.449,y+.977,y+1.03);
  box(m.honed,plan,x-3.948,x+3.948,v-.533,v+.523,y+1.015,y+1.086);
  for (let i=0;i<20;i++){
    const u=x-3.767+i*.396;
    box(m.oak,plan,u,u+.056,v-.486,v-.409,y+.11,y+.981);
  }
  // Espresso machine, cup trays and grinder.
  box(m.silver,plan,x-.706,x+.663,v-.376,v+.322,y+1.08,y+1.167);
  box(m.ink,plan,x-.641,x+.63,v-.337,v+.021,y+1.162,y+1.484);
  box(m.silver,plan,x-.694,x+.693,v-.373,v+.286,y+1.461,y+1.59);
  for(let j=0;j<5;j++){
    column(m.print,[x-.442+j*.219,v-.165],y+1.59,y+1.707,.064,.048,7);
  }
  column(m.ink,[x+1.01,v-.174],y+1.07,y+1.436,.131,.131,8);
  column(m.edge,[x+1.01,v-.174],y+1.42,y+1.685,.076,.167,9);
  for(const t of [-1,1]) {
    box(m.print,plan,x+t*2.211-.272,x+t*2.211+.258,v-.282,v+.126,y+1.079,y+1.146);
    box(m.ink,plan,x+t*2.211-.224,x+t*2.211+.22,v-.148,v-.099,y+1.123,y+1.459);
  }
}

export function bookshopAndCafes(k: Studio) {
  bookshop(k);
  bar(k,-16.681,-17.226,0);
  for(const [j,x] of [-20.981,-16.453,-11.925,-7.39,4.58,8.94].entries())
    table(k,x,-22.692-.114*x,0,j);
  bar(k,25,-16.963,piano);
  for(const [j,x] of [15.264,20.637,26.01,31.388,35.841].entries())table(k,x,-20.038,piano,j);
  bar(k,5.354,-16.677,lower);
  for(const [j,x] of [-29.78,-24.991,-16.451,-10.39,-4.329,1.724,7.77].entries())
    table(k,x,-19.824-.045*x,lower,j);
  const {m,box}=k;
  for (const [y,v,from] of [[piano,-18.71,12.21],[lower,-19.32,-32.334]]) {
    for(let i=0;i<(y===piano?4:8);i++) {
      const x=from+i*5.72;
      box(m.edge,plan,x,x+4.535,v-.094,v+.094,y+5.361,y+5.647);
      box(m.light,plan,x+.102,x+4.433,v-.062,v+.062,y+5.341,y+5.38);
      if (y===piano) for(const u of [x+.247,x+4.288])
        box(m.silver,plan,u-.014,u+.014,v-.015,v+.015,y+5.642,14.154);
    }
  }
}
