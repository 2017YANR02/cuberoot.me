import { pair, pi, sequence, type Frame, type Gallery, type Mat } from './space-shanghai-bund-28-gallery-kit';
import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

type Badge='cross'|'crescent'|'star'|'seeds'|'crest';

// The yearbook names four symbols. News accounts differ on the identity of
// the fruit, so the carving here shows the clustered beads without a caption.
export function medallion(k:Gallery,f:Frame,type:Badge) {
  const {m}=k;
  const crest=type==='crest',w=crest ? .645:.504,h=crest ? .793:.557;
  const s=crest?1.27:1;
  const scaled=(p:Plan):Plan=>p.map(([x,y])=>[s*x,s*y]);
  function relief(mat:Mat,p:Plan,z:number,back?:number) {
    f.plate(mat,scaled(p),z,back);
  }
  function leaf(x:number,y:number,z:number,angle:number,length:number,width:number,mat:Mat) {
    const point=(u:number,v:number,d:number):Vec3=>[
      s*(x+u*Math.cos(angle)-v*Math.sin(angle)),s*(y+u*Math.sin(angle)+v*Math.cos(angle)),d,
    ];
    const a=point(0,0,z),b=point(.373*length,width,z+.004);
    const c=point(length,0,z+.007),d=point(.42*length,-width,z+.005);
    const mid=point(.422*length,0,z+.023);
    for(const [p,q] of [[a,d],[d,c],[c,b],[b,a]])f.facet(mat,p,q,mid);
  }
  function scroll(x:number,y:number,side:number,r:number,d:number) {
    const path=sequence(14,-2.66,4.71).map((t):Vec3=>{
      const scale=(6-t)*r/8.66;
      return [s*(x+side*Math.cos(t)*scale),s*(y+Math.sin(t)*scale),d+.003*t];
    });
    f.tube(m.carving,path,.009*s,4,false);
  }
  f.box(m.shade,0,0,.003,w,h,.071,true);
  f.bevel(m.carving,0,0,.039,w,h,.014,.016);
  f.bevel(m.teak,0,0,.055,w-.028,h-.028,.02,-.012);
  f.wall(m.teak,0,0,.043,w-.068,h-.068);
  const shield:Plan=[[-.116,.117],[-.046,.103],[0,.126],[.046,.103],[.116,.117],[.108,-.041],
    [.093,-.086],[.052,-.124],[0,-.161],[-.052,-.124],[-.093,-.086],[-.108,-.041]];
  relief(m.carving,shield,.084,.041);
  relief(m.shade,shield.map(([x,y])=>[x*.9,y*.899]),.089);
  relief(m.teak,shield.map(([x,y])=>[x*.821,y*.814]),.094);
  for(const side of pair) {
    scroll(.144*side,.155,side,.049,.068);
    scroll(.111*side,-.163,-side,.037,.061);
    for(let i=0;i<8;i++){
      const t=.956-1.97*i/7,u=.188*Math.cos(t),v=.189*Math.sin(t)-.016;
      const a=pi/2+.86*t;
      leaf(side*u,v,.059,side===1?a-.43:pi-a+.43,.065,.017,m.carving);
      leaf(side*u,v,.065,side===1?a+.467:pi-a-.467,.056,.019,m.bronze);
    }
    leaf(0,-.21,.062,side===1 ? .302:pi-.302,.124,.021,m.carving);
    for(let i=0;i<3;i++)leaf(side*.02,.139,.072,pi/2+side*(.52+.48*i),.097,.019,m.carving);
  }
  if(type==='cross'){
    const a:Plan=[[-.043,.074],[.043,.074],[.024,.021],[.076,.04],[.076,-.04],[.024,-.021],
      [.043,-.078],[-.043,-.078],[-.024,-.021],[-.076,-.04],[-.076,.04],[-.024,.021]];
    relief(m.carving,a,.109,.092);
    relief(m.shade,a.map(([x,y])=>[x*.81,y*.81]),.111);
  } else if(type==='crescent') {
    const arc=(r:number,x:number,t:number):Plan=>sequence(18,t,2*pi-t).map(a=>[x+r*Math.cos(a),r*Math.sin(a)]);
    const join=(.081**2-.063**2+.04**2)/.08;
    const p:Plan=[...arc(.081,0,Math.acos(join/.081)),...arc(.063,.04,Math.acos((join-.04)/.063)).slice(1,-1).reverse()];
    relief(m.ochre,p,.106,.092);
  } else if(type==='star') {
    for(const side of pair){
      const triangle:Plan=[[0,.086*side],[.0745,-.043*side],[-.0745,-.043*side]];
      const row=(r:number)=>triangle.map(([x,y]):Vec3=>[x*r,y*r,.108+side*.001]);
      const a=row(1),b=row(.705);
      if(side===1) f.join(m.ochre,b,a); else f.join(m.ochre,a,b);
    }
  } else if(type==='seeds'){
    for(const side of pair)leaf(0,.038,.093,pi/2+side*.996,.078,.022,m.ochre);
    for(let i=0;i<4;i++)for(let j=0;j<4-i;j++){
      const x=(j-(3-i)/2)*.031,y=.022-.03*i;
      f.tube((i+j)%2?m.carving:m.ochre,[[x,y,.092],[x,y,.108],[x,y,.115]],[.01,.016,.007],6);
    }
  } else {
    // The larger shield above the grate has a raised mantle and crest.
    relief(m.carving,[[-.082,.048],[-.072,.085],[.074,-.043],[.054,-.084]],.107,.093);
    for(const side of pair) {
      const p:Point=[.056*side,.049*side];
      for(let i=0;i<6;i++)leaf(...p,.099,i*pi/3,.025,.008,m.ochre);
      scroll(.14*side,.226,side,.042,.077);
      leaf(side*.019,.17,.089,pi/2+side*.466,.09,.019,m.carving);
    }
    relief(m.ochre,[[-.051,.154],[-.034,.217],[0,.243],[.034,.217],[.051,.154],[0,.132]],.111,.079);
    for(const u of [-.023,0,.023])f.wall(m.shade,u*s,.187*s,.112,.009,.046);
  }
}
