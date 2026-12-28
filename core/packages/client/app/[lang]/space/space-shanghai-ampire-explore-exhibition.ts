import { localFace, type Face, type Point } from './space-shanghai-block';
import { gallery, pi, sides, type AmpireRoom, type Mat } from './space-shanghai-ampire-explore-kit';
import { bench } from './space-shanghai-ampire-explore-joinery';

// An interpretive display in the spirit of the folding-screen installation
// in the 2015 AD coverage. The reeds, brushwork and vessel are new designs.
function reeds(k:AmpireRoom,f:Face,seed:number) {
  const {m,flat,skin}=k;
  const pt=(x:number,h:number):Point=>[x,gallery+h];
  flat(f,seed%2===1?m.hide:m.maple,0,gallery+1.233,.026,.735,2.029);
  flat(f,m.brass,0,gallery+1.234,.027,.619,1.875);
  const count=seed%3+3;
  for (let i=0;i<count;i++) {
    const x=-.23+i*.44/(count-1);
    const h=.958+.211*((i*7+seed*3)%6);
    const t=Math.sin(i+seed*.885)*.058;
    const ink=(i+seed)%3===1?m.dark:m.claret;
    const layer=.028+i*.0006;
    skin(f,ink,[pt(x-.012,.304),pt(x+.014,.304),pt(x+t,h)],layer);
    for(let j=0;j<4;j++) {
      const s=(i+j)%2?-1:1;
      const u=x+t*(.279+.149*j),v=.306+(h-.302)*(.279+.149*j);
      const l=Math.min(.151+.02*(i%2),.3-u*s);
      skin(f,j%3===2?m.ink:m.dark,[pt(u,v),pt(u+s*l*.55,v+.062),
        pt(u+s*l,v+.127),pt(u+s*l*.53,v+.115)],layer+.0003);
    }
  }
  for(const s of sides) flat(f,m.dark,0,gallery+1.233+s*.958,.028,.667,.019);
}

function hingedScreen(k:AmpireRoom) {
  const {m,part}=k;
  const y=gallery;
  let x=-9.981,z=-2.023;
  const width=.818;
  for(let j=0;j<5;j++) {
    const theta=-pi/2+(j%2===0?-.27:.27);
    const dx=width*Math.cos(theta),dz=width*Math.sin(theta);
    const f=localFace(x+dx/2,z+dz/2,theta);
    part(f,m.ink,0,y+1.232,0,width-.033,2.142,.049);
    for(const d of sides) {
      part(f,m.dark,d*(width/2-.034),y+1.16,0,.049,2.317,.083);
      part(f,m.brass,d*(width/2-.034),y+.048,0,.054,.096,.09);
    }
    reeds(k,f,j);
    if (j<4)for (const h of [.422,1.324,2.114])
      part(f,m.brass,width/2,y+h,0,.063,.1,.037);
    x+=dx; z+=dz;
  }
}

function porcelain(k:AmpireRoom,x:number,z:number,y:number,mat:Mat) {
  const {m,box,cylinder,turn}=k;
  box(m.linen,x,y+.069,z,.522,.138,.524);
  box(m.chalk,x,y+.611,z,.582,.976,.588);
  box(m.plaster,x,y+1.101,z,.604,.025,.609);
  box(m.dark,x,y+1.123,z,.385,.019,.386);
  const h=y+1.133;
  cylinder(mat,x,h+.02,z,.105,.04,17,.118);
  turn(mat,x,h,z,[[.105,.034],[.132,.041],[.172,.065],[.218,.132],
    [.238,.181],[.222,.183],[.191,.124],[.143,.077],[.055,.057]],21);
  cylinder(mat,x,h+.051,z,.055,.012,16);
  cylinder(m.jade,x,h+.046,z,.143,.006,23,.148);
}

// The designer's unoccupied auction room has a pair of low dark seats,
// an open oak floor and three ceiling bays. Keep its east windows clear.
export function exhibitions(k:AmpireRoom) {
  const {m,box}=k;
  for (const s of sides) bench(k,localFace(6.682+s*1.455,-3.672,0),gallery,2.441,.604);
  box(m.chalk,6.693,gallery+3.131,-7.694,9.615,.033,.042);
  for (const s of sides) box(m.ink,6.693+s*2.78,gallery+3.092,-7.684,.058,.086,.021);
  hingedScreen(k);
  porcelain(k,-7.444,-4.101,gallery,m.paper);
  bench(k,localFace(-4.946,-1.972,0),gallery,2.063);
}
