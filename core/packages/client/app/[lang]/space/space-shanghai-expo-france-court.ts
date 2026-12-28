import type { Face } from './space-shanghai-block';
import { courtyard, ground, south, type France } from './space-shanghai-expo-france-kit';

export function court(k: France) {
  const { m, box, panel, pane, print } = k;
  for (let side=0; side<4; side++) {
    const { f,length } = courtyard[side];
    const n = 6, bay = length/n;
    for (let j=0;j<n;j++) {
      const left = -length/2+j*bay, right = left+bay;
      panel(m.frame,f,left,8.482,.058,.26,16.55,.279);
      panel(m.dark,f,left,.378,.058,.323,.329,.337);
      for (let level=0;level<2;level++) {
        const base = level===0 ? 4.639 : 10.591;
        const top = level===0 ? 10.218 : 16.345;
        pane(m.glass,f,left+.011,right-.011,base,top,-.108);
        for (let i=1;i<4;i++) {
          const t=left+i*bay/4;
          m.dark.strut(f(t,base,-.096),f(t,top,-.096),.035);
        }
        const mid = (left+right)/2;
        panel(m.frame,f,mid,base-.148,.018,bay-.01,.279,.356);
        panel(m.dark,f,mid,base+.041,.097,bay-.026,.079,.284);
        panel(m.sheet,f,mid,top-.229,-.087,bay-.012,.459,.093);
        m.dark.strut(f(left,top-.428,.166),f(right,top-.428,.166),.048);
        for (const dx of [-1.62,1.62]) {
          panel(m.dark,f,mid+dx,top-.488,.174,.421,.086,.119);
          panel(m.lamp,f,mid+dx,top-.535,.177,.328,.018,.071);
        }
      }
      // The original roof garden has given way to a pale, open deck.
      m.dark.strut(f(left,16.89,-.151),f(left,18.03,-.151),.053);
      m.frame.strut(f(left,18.043,-.151),f(right,18.043,-.151),.069);
      pane(m.clear,f,left+.029,right-.029,16.91,18.018,-.148);
    }
    panel(m.sheet,f,0,16.666,-.008,length-.02,.668,.369);
    panel(m.dark,f,0,16.213,.188,length-.031,.126,.161);
    if (side===3 || side===1) {
      // Two banners flank the screen. The lower edge sags between cables.
      for (const sign of [-1,1]) {
        const x=sign*(side===3?11.8:12.3),width=1.397;
        const cloth=sign<0?m.sage:m.rose;
        for (let t=0;t<5;t++) {
          const a=t/5,b=(t+1)/5;
          const at=(p:number,y:number,d=0) => f(x+(p-.5)*width,y-.082*Math.sin(Math.PI*p),.59+.077*Math.sin(p*7)+d);
          cloth.quad(at(a,3.491),at(a,17.21),at(b,17.21),at(b,3.491));
          for (let row=0;row<3;row++) {
            const c=(t+.5)/5,h=16.9-row*.345;
            m.plaster.quad(at(a,h,.031),at(c,h+.146,.031),at(b,h,.031),at(c,h-.146,.031));
          }
        }
        for (const h of [17.195,3.446]) m.frame.strut(f(x-.764,h,.596),f(x+.764,h,.596),.068);
        m.dark.strut(f(x,17.188,-.16),f(x,17.188,.61),.097);
        const vertical: Face = (u,y,d=0) => f(x+y,10.148-u,d);
        if (side===3) print(m.milk,vertical,'Rodin',0,0,.683,3.73,.697);
      }
    }
  }
  // On the north side a freestanding digital backdrop spans two bays
  // above the wayfinding wall. The still is authored vector geometry.
  box(m.dark,4.45,8.177,-13.777,11.866,6.685,.352);
  box(m.recess,4.45,8.177,-13.571,11.635,6.429,.107);
  pane(m.sage,south,-1.298,10.196,5.025,11.322,-13.512);
  for (let i=0;i<4;i++) {
    const a=7.06+.836*i;
    m.dark.quad([a-2.784,5.032,-13.488],[a-.248,11.317,-13.488],[a,11.317,-13.488],[a-2.536,5.032,-13.488]);
    m.rose.quad([a+.681,5.032,-13.466],[a-1.669,11.317,-13.466],[a-1.377,11.317,-13.466],[a+.973,5.032,-13.466]);
  }
  print(m.milk,south,'Rodin',1.893,8.653,-13.432,4.591,1.537);
  print(m.plaster,south,'SHANGHAI',1.616,7.143,-13.429,3.821,.429);
  for (const x of [-1.391,10.284]) {
    m.dark.strut([x,4.953,-13.781],[x,11.459,-13.781],.17);
    for (const h of [5.139,11.119]) m.frame.strut([x,h,-13.785],[x,h,-14.578],.139);
  }
  box(m.plaster,-1.331,2.219,-19.568,32.071,4.019,.364);
  box(m.dark,-1.33,.292,-19.365,32.063,.156,.066);
  print(m.recess,south,'4F',-6.443,2.302,-19.36,3.793,2.626);
  print(m.recess,south,'展览大厅',.61,2.205,-19.36,8.892,1.805);
  for (const [x,d] of [[-14.89,1],[-12.279,1],[10.96,1]]) {
    m.dark.chain([[x-d,3.786,-19.329],[x+d*.613,2.195,-19.329],[x-d,.621,-19.329]],.244);
  }
  m.dark.strut([6.26,2.195,-19.322],[11.439,2.195,-19.322],.257);
  // Recessed shop windows behind the sculpture. Keep the circulation
  // strip between this wall and the column line entirely clear.
  const west = courtyard[2].f;
  panel(m.sheet,west,0,2.173,-4.353,32.37,3.936,.247);
  for (let j=0;j<8;j++) {
    const u=(j-3.5)*4;
    panel(j%2===0?m.sage:m.plaster,west,u,.955,-4.196,3.91,1.414,.069);
    for (let i=0;i<5;i++) {
      const x=u-1.534+.75*i, y=.913+.209*Math.sin(i*4.7+j);
      const b=(i+j)%3===0?m.rose:i%2===0?m.dark:m.sage;
      b.quad(west(x-.33,.304,-4.151),west(x-.179,y,-4.151),west(x+.021,y+.332,-4.151),west(x+.318,.304,-4.151));
    }
  }
  // Small herbaceous beds at the foot of the cast, as photographed
  // at the first anniversary. Each tuft has a distinct bowed profile.
  function bed(x: number, z: number, rx: number, rz: number, seed: number) {
    let state = seed;
    const random = () => (state=(state*16807)%2147483647)/2147483647;
    const at=(i:number,y:number,s:number): [number,number,number] => {
      const a=i*Math.PI/10;
      return [x+rx*s*Math.cos(a),y,z+rz*s*Math.sin(a)];
    };
    for (let i=0;i<20;i++) {
      m.kerb.quad(at(i,ground,1),at(i,.361,1),at(i+1,.361,1),at(i+1,ground,1));
      m.kerb.quad(at(i,.361,1),at(i,.361,.939),at(i+1,.361,.939),at(i+1,.361,1));
      m.fern.triangle([x,.328,z],at(i+1,.329,.975),at(i,.329,.975));
    }
    for (let i=0;i<65;i++) {
      const a=random()*6.2832,r=.807*Math.sqrt(random());
      const cx=x+rx*r*Math.sin(a),cz=z+rz*r*Math.cos(a);
      const h=.257+random()*.763*(1-r*.589);
      for (let j=0;j<5;j++) {
        const t=a+j*2.782;
        const leaf = h>.694 || random()<.261 ? m.reed : m.fern;
        const offset = (s:number, w:number, y:number): [number,number,number] =>
          [cx+s*Math.cos(t)-w*Math.sin(t),.32+y*h,cz+s*Math.sin(t)+w*Math.cos(t)];
        const l=offset(.156,-.092,.732),r=offset(.156,.092,.732);
        leaf.triangle(offset(.005,0,0),l,r);
        leaf.triangle(l,offset(.34,0,.741+.48*random()),r);
      }
    }
  }
  bed(-7.609,2.4,1.289,2.045,781);
  bed(-11.681,-3.494,1.15,1.369,149);
}
