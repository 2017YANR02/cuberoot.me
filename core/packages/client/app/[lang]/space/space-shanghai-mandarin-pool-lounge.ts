import * as T from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { type Pool, header, left, right, south } from './space-shanghai-mandarin-pool-kit';

function floorLamp(k:Pool) {
  const {m,rod,add,ring}=k;
  for(let i=0;i<3;i++){
    const t=2*pi*i/3,c=Math.cos(t),s=Math.sin(t);
    rod(m.dark,[.342*c,.009,.342*s],[-.082*c,1.379,-.082*s],.032,.026,false);
  }
  add(m.glow,new T.CylinderGeometry(.202,.211,.398,16),0,1.554,0);
  for(const s of both)ring(m.dark,0,1.557+.231*s,0,.27,.014,.273,false,15);
  for(let i=0;i<14;i++)for(const s of both) {
    const a=2*pi*i/14;
    rod(m.dark,[.27*Math.sin(a),1.329,.27*Math.cos(a)],
      [.27*Math.sin(a+.369*s),1.784,.27*Math.cos(a+.369*s)],.016,.018,false);
  }
}

function club(k:Pool,lime:boolean) {
  const {m,disc,turn,box,patch}=k;
  disc(m.dark,0,.154,0,.423,.292,.408,1.134,16);
  const from=.989,sweep=2*(pi-from);
  turn(m.walnut,0,0,0,[[.46,.24],[.492,.421],[.526,.718],[.504,.806],
    [.471,.824],[.428,.796],[.402,.533],[.384,.322]],.928,18,sweep,from);
  for(let j=0;j<5;j++) {
    const y=.348+.082*j,r=.494+.009*j;
    turn(m.dark,0,0,0,[[r,y],[r+.001,y+.011]],.927,16,sweep,from);
  }
  for(const s of both) {
    const a=pi+s*sweep/2;
    patch(m.dark,2,3,(u,v)=>[
      Math.sin(a)*(.371+.09*u+.058*v),.303+.501*v,.928*Math.cos(a)*(.369+.102*u+.055*v)],s>0);
  }
  disc(m.towel,0,.366,.016,.422,.154,.41,1.024,17);
  box(m.sand,0,.629,-.288,.62,.429,.149,.069,-.19);
  box(lime?m.lime:m.teal,.035,.616,-.125,.444,.379,.163,.07,-.228,lime?.263:-.108);
}

function seating(k:Pool) {
  const {m,place,box,disc,rod}=k;
  place(13.431,0,3.446,0,()=>{
    box(m.sand,0,.006,0,4.967,.012,4.168);
    for(const s of both) {
      box(m.deck,s*2.356,.013,0,.021,.003,3.867);
      box(m.deck,0,.013,s*1.934,4.732,.003,.021);
      for(const t of both) {
        const x=s*1.453,z=t*1.013;
        place(x,.012,z,Math.atan2(x,-z),()=>club(k,s*t<0));
      }
    }
    disc(m.dark,0,.057,0,.493,.082,.493,1.01,19);
    disc(m.walnut,0,.22,0,.453,.284,.452,1.252,20);
    disc(m.deck,0,.39,0,.613,.092,.612,1.021,23);
    k.ring(m.brass,0,.435,0,.591,.01,.591,false,23);
    for(const s of both){
      disc(m.pale,s*.132,.481,-.081,.043,.094,.043,1.112,9);
      disc(m.teal,s*.132,.529,-.081,.044,.007,.044,1,9);
      rod(m.dark,[s*.176,.467,-.077],[s*.199,.513,-.079],.007);
    }
    box(m.towel,.047,.449,.238,.259,.024,.185);
    box(m.walnut,.047,.462,.238,.268,.005,.191);
  });
  place(10.773,0,.947,0,()=>floorLamp(k));
  place(16.331,0,1.149,0,()=>floorLamp(k));
}

function canopy(k:Pool) {
  const {m,box,patch}=k;
  box(m.walnut,0,.272,0,2.269,.296,2.57);
  box(m.towel,0,.511,.033,2.139,.237,2.447,.098);
  box(m.sand,0,.641,.728,2.111,.026,.753);
  box(m.walnut,0,.832,-1.18,2.297,1.188,.146);
  box(m.sand,0,.928,-1.083,2.021,.871,.134,.062);
  for (const s of both) {
    box(m.walnut,1.11*s,2.332,0,.097,.114,2.533);
    box(m.walnut,0,2.341,s*1.231,2.297,.112,.093);
    box(m.towel,.47*s,.887,-.827,.899,.584,.231,.106,-.342,.039*s);
    box(s>0?m.teal:m.lime,s*.381,.835,-.599,.633,.487,.194,.079,-.289,s*.097);
    for(const t of both) {
      const x=1.093*s,z=1.198*t;
      box(m.walnut,x,1.191,z,.087,2.382,.087);
      // A gathered cover around each post is visible from both the bed and
      // deck. The sash pinches the fabric near the rail without flattening it.
      patch(m.towel,18,8,(u,v)=>{
        const a=2*pi*u;
        const r=.078+Math.abs(v-.375)*.246+.027*Math.cos(9*a);
        return [x+s*r*Math.sin(a),.136+v*2.146,z+t*r*Math.cos(a)];
      },s*t<0);
      k.disc(m.teal,x,.944,z,.109,.13,.109,1.046,13);
    }
  }
  for(let i=0;i<13;i++)box(m.walnut,0,2.359,-1.095+i*.184,2.173,.06,.05);
}

export function lounge(k:Pool) {
  const {m,place,box,plane,wall,spot}=k;
  for (const [a,b] of [[10,left],[right,27.55]]) {
    plane(m.oak,a,.121,b,south,0,true,.517);
    plane(m.plaster,a,.121,b,south,header,false);
    wall(m.frost,a,b,.187,0,header);
    const n=8;
    for(let i=0;i<=n;i++)box(m.brass,a+i*(b-a)/n,header/2,.203,.029,header,.051);
    for(const s of both) {
      place(s<0?a:b,0,(south+.121)/2,s*pi/2,()=>wall(m.shell,-3.047,3.047,.042,0,header));
      box(m.glow,(a+b)/2,header-.035,s<0?.418:5.754,b-a-.143,.047,.079);
      box(m.walnut,(a+b)/2,header-.069,s<0?.49:5.679,b-a-.131,.139,.086);
    }
    for(let i=0;i<3;i++) for(const z of [1.106,3.464,5.155])spot(a+(i+.5)*(b-a)/3,header,z,.055);
  }
  seating(k);
  for(const x of [22.599,25.719])place(x,0,1.995,0,()=>canopy(k));
  place(24.167,0,4.012,0,()=>floorLamp(k));
}
