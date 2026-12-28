import { type Face } from './space-shanghai-block';
import { leaf, seq, shifted, signs, type Kit } from './space-bund-jardine-kit';

function capital(k:Kit,f:Face,carved:boolean) {
  const {m,box,turn,quad,ring}=k;
  turn(f,0,0,[[.568,19.97],[.624,20.014],[.61,20.106],[.584,20.17],
    [.63,20.598],[.77,20.96],[.741,21.134]],m.edge,16);
  box(f,0,21.143,0,1.51,.143,1.51,m.column);
  box(f,0,21.283,0,1.639,.15,1.639,m.edge);
  // Two offset ranks of cupped leaves. The tips curl out and back down
  // below the abacus. Use an open underside so that the crown reads from
  // the street even when the sun is almost vertical.
  for(const j of seq(carved?2:1))for(const i of seq(10)) {
    const a=(i+j*.5)*Math.PI/5;
    const leafFace=shifted(f,0,0,a);
    const y=20.116+j*.293,tip=y+.521,z=.763+j*.073;
    quad(leafFace,m.column,[-.074,y,.583],[0,y,.622],[0,tip-.095,z],[-.136,tip-.128,z-.087]);
    quad(leafFace,m.edge,[0,y,.622],[.074,y,.583],[.136,tip-.128,z-.087],[0,tip-.095,z]);
    quad(leafFace,m.edge,[-.136,tip-.128,z-.087],[0,tip-.095,z],[.136,tip-.128,z-.087],[0,tip,z+.038]);
  }
  // The fourth side backs directly onto the recessed wall.
  if(carved)for(const i of [-1,0,1]){
    const front=shifted(f,0,0,Math.PI*i/2);
    for(const s of signs)ring(front,s*.55,20.967,.72,.119,.054,m.edge,.131,8);
  }
}

function shaft(k:Kit,f:Face,carved:boolean) {
  const {m,turn,box}=k;
  box(f,0,9.268,0,1.71,.412,1.647,m.warm);
  if(carved) {
    // The square plinths interrupt the balustrade with a Greek key.
    k.lip(f,0,9.292,.863,1.594,.331,.069,m.edge);
    for(const j of seq(4)){
      const x=(j-1.5)*.377;
      k.section(f,[[-.186,-.123],[-.186,.123],[.126,.123],[.126,-.021],[-.025,-.021],[-.025,-.099],
        [.19,-.099],[.19,-.123],[-.049,-.123],[-.049,.003],[.102,.003],[.102,.099],[-.162,.099],[-.162,-.123]]
        .map(([u,v])=>[x+u,9.291+v]),.871,0,m.shadow);
    }
  }
  box(f,0,9.554,0,1.593,.177,1.57,m.edge);
  turn(f,0,0,[[.751,9.608],[.79,9.686],[.728,9.759],[.679,9.793],[.671,9.886],
    [.727,9.956],[.682,10.042],[.652,10.116],[.649,12.339],[.624,15.76],[.568,19.99]],m.column,carved?20:14);
  capital(k,f,carved);
}

function balusters(k:Kit,f:Face,x:number,w:number,z:number,carved:boolean) {
  const {m,box,turn}=k;
  box(f,x,9.797,z,w,.134,.24,m.edge);
  box(f,x,9.181,z,w,.154,.32,m.warm);
  const count=Math.round(w/.342);
  for(let i=0;i<count;i++){
    const u=x+w*((i+.5)/count-.5);
    turn(f,u,z,[[.096,9.235],[.076,9.32],[.096,9.446],[.044,9.63],
      [.081,9.759]],m.edge,carved?7:5);
  }
}

function crest(k:Kit,f:Face,z:number){
  const {m,box,lip,ring,section}=k;
  box(f,0,9.444,z,1.266,.893,.51,m.warm);
  section(f,[[-.693,9.727],[.693,9.727],[.51,8.765],[.27,8.516],[0,8.444],[-.27,8.516],[-.51,8.765]],
    z+.217,.257,m.edge);
  lip(f,0,9.127,z+.542,.671,.641,.124,m.warm);
  lip(f,0,9.127,z+.568,.597,.578,.046,m.edge);
  // The foliage and paired scrolls below the stone cartouche cross the
  // cornice and turn back up at either side of the central voussoir.
  for(const s of signs){
    section(f,[[s*.53,9.856],[s*.934,9.816],[s*.766,9.379],[s*.736,8.953],
      [s*.963,8.977],[s*1.082,8.828],[s*.922,8.641],[s*.621,8.817],[s*.495,9.161]],
      z+.244,.229,m.warm);
    ring(f,s*.829,8.813,z+.491,.124,.048,m.edge,.157,8);
    for(const i of seq(3))section(f,leaf(s*(.094+i*.139),8.405+i*.086,s*(1.286+i*.14),.182,.522),
      z+.33,.136,m.edge);
  }
}

// The four freestanding columns span five bays, while the diagonal corner
// is a narrower portico with two shafts flanking a single tall window.
export function colonnade(k:Kit,f:Face,count:number,pitch:number,corner:boolean,carved:boolean){
  const {m,box,lip}=k;
  const span=corner?5.976:count*pitch;
  const positions=corner?[-1.874,1.874]:seq(count-1).map(i=>(i-(count-2)/2)*pitch);
  for(const x of positions)
    shaft(k,shifted(f,x,-.383),carved);
  const stops=[-span/2+.13,...positions,span/2-.13];
  for(let i=1;i<stops.length;i++){
    const a=stops[i-1]+(i===1?0:.822),b=stops[i]-(i+1===stops.length?0:.822);
    if(b-a<.29)continue;
    if(!corner&&a<0&&b>0&&carved){
      balusters(k,f,(a-.743)/2,-.743-a,.322,carved);
      balusters(k,f,(b+.743)/2,b-.743,.322,carved);
      crest(k,f,.317);
    }else balusters(k,f,(a+b)/2,b-a,.322,carved);
  }
  for(const s of signs)lip(f,s*(span/2-.155),15.164,-.151,.363,12.404,1.557,m.warm,'post');
  box(f,0,21.383,-.47,span+.186,.128,2.048,m.edge);
}

export function pediment(k:Kit,f:Face,z:number,carved:boolean) {
  const {m,lip,section,ring}=k;
  section(f,[[-1.768,12.521],[0,13.312],[1.768,12.521]],z-.046,.164,m.warm);
  lip(f,0,12.412,z+.218,3.886,.236,.257,m.edge);
  for(const s of signs){
    const u=s*1.861;
    section(f,[[0,13.197],[u,12.382],[u,12.614],[0,13.459]],z-.019,.434,m.edge);
    if(carved){
      lip(f,s*1.368,12.198,z+.272,.222,.385,.294,m.warm);
      ring(f,s*1.361,12.245,z+.275,.071,.042,m.edge,.112,8);
      section(f,leaf(s*.083,12.636,s*1.215,.238,.592),z+.114,.07,m.edge);
    }
  }
  section(f,[[-.371,12.851],[.371,12.851],[.236,11.981],[0,11.892],[-.236,11.981]],z+.078,.247,m.edge);
}

// The columns visible between the fourth-floor lights are much smaller
// than the giant order. Their bases terminate on the window ledge.
export function mullionOrder(k:Kit,f:Face,z:number,carved:boolean) {
  const {m,lip,ring,section}=k;
  lip(f,0,17.39,z+.116,3.957,.382,.144,m.warm);
  lip(f,0,17.629,z+.213,4.17,.093,.28,m.edge);
  for(const s of signs){
    const x=s*.879;
    lip(f,x,15.523,z+.131,.169,3.066,.158,m.edge);
    lip(f,x,14.045,z+.169,.239,.206,.177,m.warm);
    lip(f,x,17.045,z+.172,.236,.304,.222,m.warm);
    lip(f,x,17.236,z+.206,.356,.101,.245,m.edge);
    if(carved){
      for(const t of signs)ring(f,x+t*.072,17.111,z+.189,.058,.029,m.edge,.051,6);
      for(const i of seq(3))section(f,leaf(s*.061,17.226,s*(.35+i*.52),.126,.352),z+.091,.059,m.edge);
    }
  }
}

export function flank(k:Kit,f:Face,z:number,w:number,carved:boolean) {
  const {m,lip,box,ring,section}=k;
  for(const s of signs) {
    lip(f,s*1.465,14.996,z+.101,.227,5.973,.145,m.warm);
    lip(f,s*1.49,15.499,z+.163,.083,4.386,.138,m.edge);
    lip(f,s*1.571,17.616,z+.28,.229,.525,.291,m.warm);
    lip(f,s*1.839,8.851,z+.348,.36,.624,.446,m.warm);
    if(carved)ring(f,s*1.568,17.59,z+.298,.082,.034,m.edge,.138,8);
  }
  lip(f,0,13.116,z+.072,2.84,1.585,.097,m.rock);
  lip(f,0,13.148,z+.124,1.776,.832,.066,m.edge);
  lip(f,0,13.148,z+.141,1.508,.603,.026,m.warm);
  lip(f,0,17.924,z+.511,4.131,.201,.54,m.edge);
  lip(f,0,18.079,z+.426,3.983,.104,.453,m.warm);
  section(f,[[-.357,17.841],[.357,17.841],[.296,17.344],[0,17.139],[-.296,17.344]],z+.071,.294,m.edge);
  if(carved)ring(f,0,17.603,z+.357,.234,.064,m.warm,.267);
  box(f,0,9.139,z+.23,4.368,.191,.997,m.edge);
  box(f,0,9.428,z+.525,3.923,.394,.189,m.warm);
  lip(f,0,9.664,z+.708,4.213,.126,.383,m.edge);
  lip(f,0,21.058,z+.228,w,.116,.351,m.edge);
}
