import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { bounce, carpet, trim } from './space-shanghai-swfc-lobby-kit';

// Folded leaves and petals share the end positions of the rising stems.
// No transparent leaf sprites or camera-facing cards in the glass line.
function sprays(k: Studio, variant: number) {
  const { m, add, rod, ball } = k;
  const twig = new THREE.Vector3(), near = new THREE.Vector3(), base = new THREE.Vector3();
  const leaves:number[] = [], buds:number[]=[];
  const leaf = (out:number[], p:THREE.Vector3, a:number, span:number, lift:number) => {
    const u=Math.cos(a),v=Math.sin(a);
    const x=p.x+span*.434*u, y=p.y+lift*.637, z=p.z+span*.434*v;
    const w=span*.24;
    const tip=[p.x+u*span,p.y+lift,p.z+v*span];
    out.push(p.x,p.y,p.z,x-w*v,y,z+w*u,...tip,
      p.x,p.y,p.z,...tip,x+w*v,y,z-w*u);
  };
  const pos = (direction:number, extent:number, h:number) =>
    new THREE.Vector3(Math.sin(direction)*extent,h,.683*extent*Math.cos(direction));
  for (let j=0;j<7;j++) {
    const a=j*2.399+variant*.427;
    const r=.479+.405*Math.sin(2.044*j);
    const h=1.659+.25*Math.sin(a)+.131*(j%3);
    let start=pos(a,.064,.211);
    for (let i=1;i<=3;i++) {
      const t=i/3;
      const end=pos(a+.153*Math.sin(4*t+j),r*t**1.03,.211+t*(h-.211));
      rod(m.walnut,start.toArray(),end.toArray(),.032-.006*i);
      if (i>=2) for(let n=0;n<3;n++) {
        base.lerpVectors(start,end,.183+n*.404);
        const angle=a+.987*(n-1)+.483*Math.cos(j-i);
        const rad=.209+.152*Math.sin(n+i+j);
        twig.copy(base).add(pos(angle,rad,.279+.164*Math.sin(a+i+n)));
        rod(m.walnut,base.toArray(),twig.toArray(),.009,.009,false);
        for(let b=0;b<10;b++) {
          near.lerpVectors(base,twig,.181+b*.091);
          const yaw=angle+b*2.399;
          const length=.113+.032*Math.sin(b*i+j);
          leaf(leaves,near,yaw,length,.047+.038*Math.sin(b+j));
          if (b%2===0) leaf(leaves,near,yaw+2.786,length*.798,.057);
          if (b%3===2 && (variant>0 || n!==1)) {
            for (let q=0;q<5;q++) leaf(buds,near,yaw+q*2*pi/5,.051,.021+.029*Math.cos(q+n));
          }
        }
        if (n!==1) ball(m.petal,twig.x,twig.y,twig.z,.032,.038,.029,5,.3,i);
      }
      start=end;
    }
  }
  for (const [p,mat] of [[leaves,m.leaf],[buds,m.petal]] as const) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length*2/3),2));
    geo.computeVertexNormals();
    add(mat,geo);
  }
}

export function florals(k: Studio) {
  const { m, place, disc, turn, ball } = k;
  for(const s of both) {
    const x=3.48*s;
    place(x,carpet,5.048,0,()=>{
      trim(k,m.smoke,0,.049,0,1.182,.098,.649);
      trim(k,m.shell,0,.311,0,1.246,.458,.74);
      trim(k,m.bronze,0,.549,0,1.258,.018,.745);
      place(0,.558,0,0,()=>{
        turn(m.smoke,0,0,0,[[.19,0],[.252,.046],[.267,.372],[.279,.396],[.249,.407]],1,22);
        for(const y of [.065,.383]) disc(m.bronze,0,y,0,.272,.015,.272,1,22);
        disc(m.leaf,0,.402,0,.259,.031,.259,1,18);
        for(let i=0;i<10;i++) {
          const t=2*pi*i/10;
          ball(m.leaf,.174*Math.cos(t),.421,.174*Math.sin(t),.084,.059,.088,5);
        }
        sprays(k,s);
      });
    });
    bounce(k,x,2.62,4.432,.73);
    bounce(k,x-.32*s,3.051,5.91,.81);
  }
}

// Asymmetrical ceramic figures evoke the quiet gallery beside the tea
// room. These are new turned forms with hand-built gestures.
export function cabinetFigures(k:Studio) {
  const {m, place, turn, disc, ball, tube} = k;
  place(-7.683,0,6.901,0,()=>{
    trim(k,m.wenge,0,.433,0,4.04,.866,.698);
    trim(k,m.piano,0,.903,0,4.192,.091,.781);
    for (const x of [-1.441,0,1.441]) {
      disc(m.bronze,x,.966,0,.248,.035,.187,1,16);
      place(x,.983,0,x*.229,()=>{
        const scale = x===0 ? 1 : .772;
        turn(m.satin,0,0,0,[[.127,0],[.161,.034],[.137,.117],[.112,.358*scale],[.167,.479*scale],
          [.189,.571*scale],[.137,.622*scale],[.056,.648*scale],[.047,.677*scale]],.742,17);
        ball(m.satin,.024,.714*scale,.038,.106,.129*scale,.093,11,.246,-.201);
        ball(m.wenge,.016,.797*scale,.023,.102,.063,.083,9,.219,-.121);
        ball(m.satin,.055,.704*scale,.121,.018,.013,.02,6);
        for(const s of both) {
          ball(m.satin,.024+s*.099,.705*scale,.041,.014,.024,.016,6);
          const u=.05+s*.036;
          tube(m.wenge,[[u-.013,.738*scale,.122],[u,.743*scale,.127],[u+.012,.737*scale,.121]],.0019,4);
        }
        for (const s of both) {
          const h = (.412+s*.058)*scale;
          tube(m.satin,[[s*.127,.562*scale,0],[s*.191,h,.048],[s*.141,h+.044,.143],[s*.032,h+.117,.154]],.043,8);
        }
        ball(m.ochre,0,.58*scale,.15,.044,.045,.045,7);
      });
      bounce(k,x-7.683,2.089,7.437,.26);
    }
  });
}
