import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { east, eastGlass, guestLeft, guestRight, high, level, lobby, lounge, north,
  pi, pool, room, south, split, terrace, west, type Hotel } from './space-shanghai-bund-renaissance-kit';
import { towerName } from './space-shanghai-bund-renaissance-signs';

// Each room occupies one asymmetric folded bay. A broad vision panel,
// a short return and a deep projecting mullion all catch different parts
// of the sky. The open bay has an actual transparent pane in both faces.
function folded(k:Hotel, f:Face, left:number, right:number, d:number, count:number, first:number, seed:number) {
  const {m,part,pane}=k;
  const w=(right-left)/count;
  for (let i=0;i<count;i++) {
    const l=left+i*w, r=l+w;
    const u=[l,l+w*.676,r], out=[d,d+.81,d+.067];
    const window=f===north && Math.abs(l+guestRight)<.01 && Math.abs(r+guestLeft)<.01;
    function corner(j:number,y:number,bias=0) { return f(u[j],y,out[j]+bias); }
    for (let j=0;j<2;j++) {
      const a=j, b=j+1;
      const sheet=(lo:number,hi:number,row:number,shop=false,clear=false)=>{
        const mat=clear?m.clear:shop?m.shop:m.guest;
        const s=seed+(count-i)*3;
        mat.quad(corner(b,lo),corner(b,hi),corner(a,hi),corner(a,lo),
          s+1-(u[b]-l)/w+.003,row+.011,s+1-(u[a]-l)/w-.003,row+.992);
        if (!shop) {
          const ht=clear?.087:.164;
          m.bronze.quad(corner(b,hi-ht,.025),corner(b,hi,.025),corner(a,hi,.025),corner(a,hi-ht,.025));
        }
      };
      if (first===1) {
        for(let n=1;n<=3;n++) sheet(level(n),level(n+1),n,true);
        m.bronze.strut(corner(a,.061),corner(b,.061),.141,4,.159);
        for(const h of [4.15,8.35,12.56]) m.bronze.strut(corner(a,h),corner(b,h),.164,4,.175);
      }
      for (let n=Math.max(4,first);n<=20;n++) {
        sheet(level(n),level(n+1),n,false,window&&n===19);
      }
      m.bronze.strut(corner(a,pool+.028),corner(b,pool+.028),.121,4,.215);
      if (window) {
        m.bronze.strut(corner(a,room+.078),corner(b,room+.078),.146,4,.21);
        m.wall.strut(corner(a,room+3.042),corner(b,room+3.042),.62,4,.31);
      }
    }
    const bottom=level(first);
    part(m.bronze,f,[.087,pool-bottom,.078],[u[1],(pool+bottom)/2,out[1]-.009]);
    const mid=(u[0]+u[1])/2;
    pane(m.bronze,f,mid-.021,mid+.021,bottom,pool,d+.446);
  }
  for (let i=0;i<=count;i++) {
    const u=left+i*w, bottom=level(first)-.027;
    const h=pool+(i===0||i===count?.25:.826);
    part(m.bronze,f,[.33,pool-bottom,1.32],[u,(pool+bottom)/2,d+.46]);
    part(m.bronze,f,[.33,h-pool,.246],[u,(pool+h)/2,d+1.029]);
    part(m.black,f,[.255,h-bottom+.074,.109],[u,(bottom+h)/2,d+1.167]);
    part(m.steel,f,[.047,h-bottom,.032],[u-.092,(bottom+h)/2,d+1.226]);
    part(m.vents,f,[.064,pool-bottom,.032],[u+.078,(bottom+pool)/2,d+1.227]);
    if (i && i<count) {
      part(m.steel,f,[.119,.827,.18],[u,h-.412,d+.989]);
    }
  }
}

// Side bands of the east front return into the deep illuminated picture
// window on L. The lounge directly above uses the same real opening.
function gardenFace(k:Hotel) {
  const {m,span,part,pane}=k;
  // The local u axis of a face looking east runs northward. Convert
  // each Z interval once, so the jambs line up with the solid returns.
  const glass=eastGlass;
  const interval=(a:number,b:number):[number,number]=>[-b,-a];
  for (const [a,b] of [[-14.18,-9.8],[7.8,14.14]]) {
    pane(m.shop,east,...interval(a,b),0,lobby,glass-.16,a,2,5,3);
    pane(m.guest,east,...interval(a,b),lobby,pool,glass-.16,a,4,2,17);
    for (let i=0;i<=4;i++) part(m.bronze,east,[.107,pool,.156],[-a-(b-a)*i/4,pool/2,glass-.13]);
  }
  for (const [a,b] of [[-9.8,-6.54],[4.54,7.8]]) {
    span(m.stone,24.15,25.81,-.162,pool+.2,a,b);
    for (const z of [a+.2,b-.2]) part(m.steel,east,[.04,pool,.08],[-z,pool/2,25.814]);
  }
  const [l,r]=interval(-6.54,4.54),w=r-l,mid=(r+l)/2;
  pane(m.shop,east,l,r,.36,lobby,glass-.16,28,1,6,3);
  part(m.black,east,[w,.36,.42],[mid,.18,glass-.19]);
  pane(m.clear,east,l,r,lobby,level(7),glass);
  pane(m.guest,east,l,r,level(7),lounge,glass,21,7,3,10);
  pane(m.clear,east,l,r,lounge,room,glass);
  pane(m.guest,east,l,r,room,pool,glass,21,19,3,2);
  for(let j=0;j<=6;j++) {
    const u=l+w*j/6;
    part(m.bronze,east,[.094,pool-.3,.178],[u,pool/2+.15,glass+.031]);
    if (j%2===0) {
      for(const [b,t] of [[level(7),lounge],[room,pool]]) {
        part(m.bronze,east,[.195,t-b,.744],[u,(b+t)/2,glass+.204]);
      }
    }
  }
  for(let n=1;n<=21;n++) {
    const y=level(n);
    if(n>4&&n<7) continue;
    part(m.bronze,east,[w,.119,.233],[mid,y+.025,glass+.036]);
  }
  for (const h of [lobby+3.26,lobby+4.17,lobby+6.91,lobby+7.84,lobby+9.17]) {
    part(m.steel,east,[w,.087,.135],[mid,h,glass-.058]);
  }
}

function streetReturn(k:Hotel) {
  const {m,box,span,part,pane}=k;
  // A rounded balcony and translucent handrail project towards Henan
  // Road below the four full-height sawteeth visible from the station.
  const curve=(u:number,y:number,d=0):Vec3 =>
    [-25.12-2.68*Math.cos(pi*u/21.8)-d,y,u-.48];
  for (let i=0;i<18;i++) {
    const a=-10.9+21.8*i/18,b=-10.9+21.8*(i+1)/18;
    const belt=(color:typeof m.stone,y0:number,y1:number,d:number)=>{
      color.quad(curve(b,y0,d),curve(b,y1,d),curve(a,y1,d),curve(a,y0,d),i,0,i+1,1);
    };
    belt(m.stone,-.171,1.04,0);
    belt(m.shop,1.04,9.38,-.082);
    belt(m.stone,9.38,12.91,0);
    belt(m.clear,12.91,14.19,.01);
    const p=curve(a,12.89),q=curve(b,12.89);
    m.paving.quad(p,q,[-23.5,12.89,q[2]],[-23.5,12.89,p[2]]);
    m.steel.strut(curve(a,14.2),curve(b,14.2),.068);
    m.bronze.strut(curve(a,1),curve(a,9.38),.112);
    m.steel.strut(curve(a,12.92),curve(a,14.2),.041);
    if (i%3===0) m.stone.strut(curve(a,.23),curve(a,10.7),.293);
  }
  for (const h of [4.31,8.89]) {
    for (let i=0;i<18;i++) m.bronze.strut(curve(-10.9+21.8*i/18,h),curve(-10.9+21.8*(i+1)/18,h),.178);
  }
  span(m.stone,-25.85,-16.6,-.2,high,10.36,15.55);
  span(m.stone,-24.97,-21.1,-.166,high-1.09,8.58,10.36);
  span(m.stone,-25.81,-20.82,-.186,high-1.79,-15.53,-9.22);
  span(m.stone,-23.92,-19.74,12.86,pool+.69,-9.22,-8.65);
  span(m.stone,-24.078,-20.91,12.863,pool+.324,8.35,8.58);
  folded(k,west,-8.65,8.35,23.78,4,4,30);
  box(m.vents,-23.72,(pool+terrace)/2,0,.573,terrace-pool,18.82);
  for(let i=0;i<5;i++) part(m.bronze,west,[.198,5.653,.355],[-8.65+i*4.25,pool+2.65,24.132]);
  pane(m.shop,west,8.58,10.36,12.895,high-1.12,24.977,45,1,1,19);
  pane(m.guest,west,-10.32,-8.65,12.91,pool,24.017,47,0,1,17);
  // A narrow return conceals the slot behind each corner panel.
  for(const z of [-11.4,10.42]) box(m.stone,-24.58,6.4,z,1.375,13.02,.174);
}

export function elevations(k:Hotel) {
  const {m,span,part,pane,box}=k;
  streetReturn(k);
  // The two south folds are offset. Only the eastern one continues
  // past the blank podium down to the car court.
  span(m.stone,-16.6,split,4.51,lobby,13.87,14.62);
  span(m.stone,-16.59,-14.72,-.17,4.51,13.15,14.62);
  span(m.stone,3.34,split,-.175,4.51,13.15,14.62);
  folded(k,south,-16.6,-3.42,12.93,4,4,1);
  span(m.stone,-3.42,-2.56,lobby,pool+.084,12.19,14.41);
  pane(m.guest,south,-2.56,split,lobby,pool,12.61,9,4,2,17);
  for(let i=0;i<7;i++) {
    const u=-2.56+i*(split+2.56)/6;
    box(i>3?m.vents:m.bronze,u,(pool+lobby)/2,12.635,i>3?.277:.081,pool-lobby,.127);
  }
  for(let n=5;n<=20;n++) box(m.bronze,1.07,level(n),12.654,7.262,.203,.081);
  span(m.stone,split,7.1,-.2,pool+.19,12.38,15.48);
  folded(k,south,7.1,22.9,14.04,4,1,15);
  span(m.stone,22.9,25.79,-.19,pool+.142,14.14,15.48);
  // North has eight rooms between two solid return piers.
  span(m.stone,-20.82,-16.3,-.198,pool+.24,-15.45,-13.82);
  span(m.stone,19.7,25.79,-.193,pool+.185,-15.48,-14.18);
  folded(k,north,-19.7,16.3,14.28,8,4,61);
  pane(m.shop,north,-19.73,16.33,.48,lobby,14.612,3,1,18,3);
  for (let i=0;i<=16;i++) part(m.bronze,north,[.124,lobby,.215],[-19.7+i*2.25,lobby/2,14.657]);
  for (const y of [.251,4.2,8.4,12.36]) part(m.stone,north,[36.08,.539,.52],[-1.7,y,14.65]);
  gardenFace(k);
  towerName(k);
}

// Full height glazed fitness floor above the two different cornice lines.
export function lantern(k:Hotel) {
  const {m,pane,part,box}=k;
  const bay=(f:Face,a:number,b:number,d:number,n:number,open=true)=>{
    const w=b-a;
    pane(open?m.clear:m.shop,f,a,b,pool,terrace-.18,d,9,22,n,1);
    if(open) {
      pane(m.guest,f,a,b,pool+3.748,terrace-.184,d+.009,39,21,n,1);
      pane(m.clear,f,a,b,pool+.106,pool+3.744,d+.063);
      part(m.bronze,f,[w,.107,.192],[(a+b)/2,pool+3.731,d+.04]);
    }
    for(let i=0;i<=n;i++) {
      const x=a+i*w/n;
      part(m.bronze,f,[.108,4.9,.162],[x,pool+2.45,d+.015]);
      if (i%2===0) {
        part(m.bronze,f,[.214,5.377,.509],[x,pool+2.455,d+.137]);
        part(m.steel,f,[.067,5.351,.05],[x-.04,pool+2.468,d+.415]);
      }
    }
    for(const y of [pool+.069,terrace-1.19,terrace-.331])
      part(m.bronze,f,[w,.141,.181],[(a+b)/2,y,d+.061]);
    part(m.black,f,[w,.342,.456],[(a+b)/2,terrace-.168,d+.146]);
    part(m.steel,f,[w,.104,.539],[(a+b)/2,terrace-.035,d+.122]);
  };
  bay(south,-16.6,split,13.12,12);
  bay(south,split,25.45,14.78,10);
  bay(east,-14.78,14.38,eastGlass,14);
  bay(north,-25.45,20.82,14.38,22,false);
  pane(m.clear,west,13.12,14.78,pool,terrace-.18,-split);
  box(m.bronze,split,terrace-.157,13.95,.119,.314,1.68);
  for (const z of [-10.32,9.5]) box(m.stone,-22.93,pool+2.5,z,2.318,5.089,2.5);
  box(m.stone,-21.98,pool+2.513,9.52,2.139,5.104,3.546);
}
