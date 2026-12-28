import { both, pi } from './space-bund-regent-interiors-kit';
import type { Spa } from './space-shanghai-mandarin-spa-kit';
import { fretwork } from './space-shanghai-mandarin-spa-entry';
import { bottle, orchid, towels } from './space-shanghai-mandarin-spa-ritual';

function pendant(k: Spa) {
  const { m, disc }=k;
  disc(m.bronze,0,3.168,0,.118,.064);
  disc(m.smoke,0,2.96,0,.012,.366);
  k.turn(m.glow,0,1.882,0,[[.303,0],[.279,.897],[.271,.897],[.295,0]],1,24);
  k.disc(m.plaster,0,1.883,0,.288,.008,.288,1,20);
  for (const s of both) {
    k.ring(m.bronze,0,s<0?1.88:2.784,0,.327,.009,.327,false,24);
    for (const a of [-.71,.71]) {
      k.box(m.bronze,.317*s*Math.cos(a),2.336,.317*Math.sin(a),.012,.929,.013);
    }
  }
}

function counter(k: Spa) {
  const { m, box }=k;
  box(m.smoke,0,.108,0,2.781,.216,.715);
  box(m.walnut,0,.52,0,2.906,.681,.739);
  for (const s of both) {
    box(m.grey,1.476*s,.494,0,.102,.988,.891);
    box(m.gilt,1.389*s,.547,.403,.025,.62,.034);
    box(m.glow,0,.54+s*.296,.38,2.77,.017,.015);
  }
  box(m.grey,0,.97,0,3.135,.085,.955,.016);
  k.place(0,.267,.433,0,()=>fretwork(k,2.73,.542,13,2));
  for (let i=0; i<11; ++i) bottle(k,-.718+i*.134,1.0125,.213,i);
  for (const s of both) {
    box(m.walnut,.982*s,1.025,.003,.351,.025,.343);
    for (let n=0; n<3; ++n) bottle(k,.982*s+(n-1)*.108,1.0375,.102,n+1);
    k.place(s*.776,0,0,0,()=>pendant(k));
  }
  orchid(k,-1.276,1.0125,-.046,.508);
  box(m.smoke,.02,1.036,-.116,.368,.047,.221,.015);
  box(m.linen,.015,1.063,-.113,.323,.008,.195);
  k.rod(m.gilt,[.098,1.078,-.171],[.119,1.078,-.057],.012);
}

function shelves(k: Spa) {
  const { m, box }=k;
  box(m.smoke,0,1.503,-.037,6.04,3.006,.143);
  box(m.walnut,0,.404,.211,6.045,.796,.43);
  for (let j=0; j<=6; ++j) {
    const x=j-3;
    box(m.walnut,x,1.918,.216,.051,2.241,.435);
    if (j===6) break;
    box(m.gilt,x+.501,.666,.441,.201,.02,.028);
    if (j===1) {
      k.rod(m.bronze,[x+.02,2.081,.255],[x+.981,2.081,.255],.025);
      for (let i=0;i<5;++i) {
        const u=x+.152+.17*i;
        k.rod(m.gilt,[u,2.081,.243],[u-.018,1.968,.274],.012,.011,false);
        k.patch([m.stoneware,m.cloth,m.motif,m.dark,m.runner][i],4,5,(a,b)=>[
          u+(a-.5)*(.14+.021*(1-b)),1.087+.876*b-.131*Math.abs(.5-a)*b**3,
          .272+.044*Math.sin(7*a)+.063*(1-b),
        ]);
      }
      box(m.walnut,x+.5,2.244,.245,.943,.031,.37);
      towels(k,3,x+.52,2.26,.226);
      continue;
    }
    if (j===5) {
      box(m.walnut,x+.5,1.932,.439,.925,2.263,.038);
      continue;
    }
    for (let i=0; i<4; ++i) {
      const y=.859+i*.527;
      box(m.walnut,x+.5,y,.215,.947,.033,.441);
      box(m.linen,x+.5,y+.247,.073,.889,.456,.014);
      box(m.glow,x+.5,y+.455,.15,.856,.018,.024);
      if (i===0 || i===2) {
        if (j===0 || j===4) towels(k,3,x+.511,y+.016,.269);
        else for (let n=0; n<5; ++n) bottle(k,x+.214+.14*n,y+.0165,.292,i+j+n);
      } else {
        for (const s of both) {
          box(j===3?m.stoneware:m.walnut,x+.5+s*.173,y+.141,.216,.302,.247,.179);
          box(m.gilt,x+.5+s*.173,y+.132,.309,.061,.03,.009);
        }
      }
    }
  }
  box(m.walnut,0,2.995,.204,6.12,.098,.487);
}

export function boutique(k: Spa) {
  const { m, box, place }=k;
  k.plane(m.grey,8.66,.47,15.83,7.67,0);
  k.plane(m.plaster,8.66,.47,15.83,7.67,3.2,false);
  box(m.walnut,12.24,1.6,.417,7.18,3.2,.107);
  box(m.walnut,15.89,1.6,4.076,.121,3.2,7.226);
  box(m.walnut,8.604,1.6,1.218,.112,3.2,1.566);
  box(m.walnut,8.604,1.6,6.91,.112,3.2,1.524);
  box(m.walnut,8.604,3.151,4.075,.112,.1,4.152);
  const x=14.053;
  box(m.walnut,10.898,1.6,7.725,4.635,3.2,.11);
  box(m.walnut,15.381,1.6,7.725,1.028,3.2,.11);
  place(x,0,7.726,pi,()=>k.frame(1.512,2.443,3.2));
  k.plane(m.stone,x-.785,7.67,x+.785,7.78,0);
  place(12.15,0,4.993,pi/2,()=>counter(k));
  place(15.76,0,4.05,pi/2,()=>shelves(k));
  box(m.smoke,11.961,.772,.715,5.69,1.544,.487);
  box(m.stone,11.97,1.55,.72,5.74,.056,.488);
  for (let j=0;j<6;++j) {
    const u=9.674+.925*j;
    box(m.walnut,u,.801,.967,.917,1.434,.021);
    box(m.gilt,u,1.36,.988,.104,.026,.023);
    box(m.linen,u,2.269,.512,.886,1.218,.079);
    for (let i=0;i<3;++i) bottle(k,u+.116*(i-1),1.578,.783,j+i);
  }
  for (const s of both) {
    box(m.glow,12.222,3.088,4.088+s*3.441,6.831,.033,.071);
    box(m.walnut,12.222,3.136,4.088+s*3.464,6.872,.128,.157);
  }
  for (const u of [9.27,11.08,12.95,14.432]) for (const v of [1.722,6.754]) k.spot(u,3.2,v);
}
