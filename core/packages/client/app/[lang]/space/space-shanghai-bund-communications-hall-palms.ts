import type { Face } from './space-shanghai-block';
import { at, both, pitch, type Hall } from './space-shanghai-bund-communications-hall-kit';

function palm(k:Hall,f:Face,x:number,d:number,size:number,slender:number,seed:number) {
  const {g,m,round,quad}=k;
  const h=.41*size,r=.311*size;
  round(f,x,-.012,d,r*.726,h+.018,m.black,r,12);
  round(f,x,h-.054,d,r*1.014,.046,m.green,r*1.026,12);
  round(f,x,h-.011,d,r*.942,.016,m.recess,r*.971,12);
  for(const t of [.251,.79]) round(f,x,t*h,d,r*(.765+.269*t),.015,m.bronze,r*(.771+.272*t),12);
  const start=h+.002;
  const head=start+size*(1.258+.069*Math.sin(seed));
  round(f,x,start-.018,d,.061,head-start+.018,m.fiber,.031,7);
  for(let i=1;i<=5;i++) round(f,x,start+.157*size*i,d,.061-.004*i,.029,m.bronze,.057-.004*i,7);

  // Bowed rachis with individual tapered pairs of drooping leaflets. The
  // wall-side plants have shorter radial spread, keeping the door clear.
  for(let i=0;i<8;i++) {
    const a=i*2.4+seed, cs=Math.cos(a),sn=Math.sin(a);
    const height=(i<3?1.025:.645)+.135*Math.sin(a*5.31);
    const reach=(i<3?.44:.873)+.067*Math.cos(a*3.29);
    const blade=(t:number,side=0,dip=0)=>at(f,
      x+size*slender*(cs*reach*t-sn*side),head+size*(height*t-(i<3?.26:.759)*t*t-dip),
      d+size*(sn*reach*t+cs*side));
    const col=i<3?m.greenbud:m.greenleaf;
    for(let j=0;j<4;j++) g.beam(blade(j/4),blade((j+1)/4),.018,col,.011);
    for(let j=0;j<12;j++) {
      const t=.114+j*.067;
      const b=(.111+.142*Math.sin(Math.PI*t))*(1.11-.519*t);
      for(const s of both) {
        const reach=b*(.951+.105*Math.sin(j*7+i+s));
        const l=blade(t-.023),p=blade(t+.026);
        const q=blade(t+.14,s*reach*.564,reach*.22);
        const h=blade(t+.086,s*reach*.527,reach*.237);
        const tip=blade(t+.247,s*reach,reach*1.27);
        const returnTip=blade(t+.24,s*reach*.998,reach*1.223);
        quad(l,p,q,h,col);
        quad(h,q,tip,returnTip,col);
      }
    }
  }
}

export function palms(k:Hall) {
  palm(k,k.foyer,-9.98,11.789,1.064,.705,1.8);
  palm(k,k.foyer,3.094,10.49,1.098,.684,.9);
  palm(k,k.foyer,-4.983,5.991,.813,.885,1.337);
  palm(k,k.hall,-2.459,-.588,1.021,1,3.58);
  palm(k,k.hall,-2.411,pitch-.633,.899,1,.28);
  palm(k,k.hall,2.412,pitch*2-.637,.942,.982,1.31);
  palm(k,k.hall,-2.517,pitch*4-.647,.827,.988,2.81);
  palm(k,k.hall,2.54,pitch*7+.613,.948,.973,3.393);
}
