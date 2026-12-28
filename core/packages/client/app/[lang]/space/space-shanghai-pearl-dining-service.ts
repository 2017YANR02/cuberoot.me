import { at, coreAxis, turn, type Dining } from './space-shanghai-pearl-dining-kit';

function arrival(k:Dining) {
  const {m,place,skin,arc,box,station,cap,rect}=k;
  for(let j=0;j<3;j++) {
    const a=coreAxis+j*turn/3,[x,,z]=at(9.1,a,0);
    place(x,0,z,0,()=>{
      skin(j===0?m.ivory:m.ash,4.529,.14,3.83,32);
      skin(m.black,4.538,0,.14,32);
      skin(m.brass,4.542,.142,.177,32);
      skin(m.brass,4.544,2.83,2.868,32);
      for(let i=0;i<32;i++)station(i*turn/32,4.529,()=>{
        box(m.black,0,1.477,0,.022,2.618,.023,0);
      });
      if(j!==0)return;
      // The fixed lift lies on the same axis as the 263 m landing.
      station(coreAxis+turn/3,4.59,()=>{
        box(m.black,-.081,1.293,0,.148,2.586,2.16,1);
        for(const side of [-1,1]) {
          box(m.chrome,.008,1.159,side*.428,.034,2.316,.847,1);
          box(m.brass,.034,1.21,side*.9,.196,2.42,.095,0);
          box(m.ash,.002,1.218,side*1.103,.141,2.438,.309,0);
        }
        box(m.brass,.034,2.373,0,.196,.094,1.736);
        box(m.lamp,.061,2.496,0,.066,.033,1.973);
        box(m.chrome,.078,1.161,1.105,.024,.413,.126,1);
        for(const sign of [-1,1])box(sign<0?m.glow:m.black,.096,1.16+sign*.068,1.105,.018,.056,.053);
        box(m.chrome,.12,.011,0,.232,.022,1.676,1);
      });
    });
  }
  // Curved host desk outside the landing, with space to pass either end.
  const a=coreAxis+turn/6;
  arc(m.black,12.632,13.221,.01,.938,12,a-.13,a+.128);
  skin(m.ivory,13.229,.143,.757,12,false,a-.13,a+.128);
  skin(m.brass,13.236,.782,.814,12,false,a-.13,a+.128);
  arc(m.marble,12.568,13.279,.94,1.012,12,a-.14,a+.138);
  skin(m.lamp,13.248,.887,.913,12,false,a-.13,a+.128);
  station(a-.055,12.961,()=>{
    box(m.chrome,0,1.025,0,.214,.026,.308,1);
    box(m.chrome,.008,1.096,0,.072,.144,.092,0);
    box(m.black,0,1.243,0,.048,.236,.385);
    box(m.shade,-.028,1.243,0,.012,.208,.351);
  });
  station(a+.042,12.98,()=>{
    cap(m.wine,rect(0,1.02,0,.274,.37));
    cap(m.mat,rect(0,1.023,0,.249,.35));
    for(let i=0;i<5;i++)cap(m.chrome,rect(0,1.024,i*.049-.107,.196,.005));
  });
}

function hotPlate(k:Dining,i:number) {
  const {m,cylinder,box,bar}=k;
  if(i===0 || i===2) {
    cylinder(m.chrome,0,.982,0,.245,.254,.034,12,1);
    cylinder(m.ash,0,1.07,0,.149,.15,.144,12,0,1.47);
    cylinder(m.gold,0,1.202,0,.221,.221,.126,12,1,.38);
    cylinder(m.black,0,1.295,0,.043,.043,.063,8,1);
    bar(m.chrome,[0,1.096,-.178],[0,1.124,-.308],.035);
    bar(m.chrome,[0,1.096,.178],[0,1.124,.308],.035);
  } else {
    box(m.chrome,0,.991,0,.49,.084,.586,1);
    box(m.shade,0,1.035,0,.439,.016,.546,1);
    for(let j=-2;j<=2;j++)
      cylinder(j%2?m.gold:m.red,0,1.069,j*.092,.175,.039,.059,6,1,.91);
  }
}

function dessert(k:Dining,index:number) {
  const {m,box,cylinder}=k;
  const h=index%2===0?1.098:1.205;
  for (const side of [-1,1])box(m.chrome,0,(h+.948)/2,side*.23,.361,h-.948,.018,0);
  box(m.wood,0,h,0,.461,.035,.568);
  for(const x of [-.099,.099])for(const z of [-.173,0,.173]) {
    cylinder(index%2?m.gold:m.ash,x,h+.052,z,.067,.067,.07,6,1,.94);
    cylinder(m.china,x,h+.106,z,.055,.055,.047,6,1,.46);
    cylinder(m.red,x,h+.141,z,.023,.023,.033,5,1,.54);
  }
}

function chilled(k:Dining,i:number) {
  const {m,cylinder,box}=k;
  box(m.chrome,0,.989,0,.515,.082,.593,1);
  cylinder(m.china,0,1.056,0,.184,.259,.07,10,1,1.19);
  for(let j=0;j<6;j++) {
    const a=j*turn/6;
    k.place(.111*Math.cos(a),0,.172*Math.sin(a),a,()=>{
      cylinder(m.china,0,1.108,0,.04,.063,.034,6,1);
      cylinder((j+i)%3?m.red:m.green,0,1.139,0,.047,.073,.034,6,1,.82);
    });
  }
}

// The ice-cream carousel has an arced clear guard and a radial bank of pans.
function carousel(k:Dining) {
  const {m,cylinder,quad,bar,arc}=k;
  cylinder(m.chrome,0,1.035,0,.542,.542,.167,22,1);
  for(let i=0;i<10;i++) {
    const a=i*turn/10;
    arc(i%3===0?m.gold:i%3===1?m.green:m.wine,.144,.482,1.122,1.155,3,a+.028,a+turn/10-.028);
  }
  cylinder(m.china,0,1.144,0,.128,.128,.055,14,1);
  const p=(i:number,z:number):[number,number,number]=>
    [.536*Math.cos(i*Math.PI/14),1.13+.411*Math.sin(i*Math.PI/14),z];
  for(let i=0;i<14;i++) {
    quad(m.glass,p(i,-.271),p(i+1,-.271),p(i+1,.271),p(i,.271));
    for(const s of [-1,1])bar(m.chrome,p(i,s*.272),p(i+1,s*.272),.035);
  }
}

function serving(k:Dining,i:number,axis:number) {
  const {m,arc,skin,station,box,cylinder}=k;
  const half=turn/40, l=axis-half, r=axis+half;
  arc(m.black,10.548,12.311,0,.87,8,l,r);
  arc(m.marble,10.492,12.433,.871,.951,8,l-.005,r+.005);
  skin(m.chrome,12.317,.123,.325,8,false,l,r);
  for(const y of [.188,.251,.748])skin(m.shade,12.323,y,y+.016,8,false,l,r);
  skin(m.lamp,12.33,.794,.822,8,false,l,r);
  // Raised pans and sneeze guards, with a gap below the glass for serving.
  if(i!==3) {
    skin(m.glass,12.267,1.263,1.554,8,false,l+.005,r-.005,12.088);
    arc(m.chrome,12.249,12.285,1.251,1.278,8,l+.005,r-.005);
    arc(m.chrome,12.068,12.109,1.537,1.568,8,l+.005,r-.005);
  }
  for(const a of [l+.009,r-.009])station(a,12.092,()=>{
    box(m.chrome,0,1.259,0,.047,.615,.048,1);
    box(m.chrome,.081,1.268,0,.189,.034,.039,1);
  });
  if(i===3)station(axis,11.778,()=>carousel(k));
  for(let j=0;j<5;j++) {
    const a=axis+(j-2)*.055;
    station(a,11.936,()=>{
      if(i===0)hotPlate(k,j);
      else if(i===1)dessert(k,j);
      else if(i===2)chilled(k,j);
      else if(Math.abs(j-2)===2) {
        cylinder(m.chrome,0,1.01,0,.174,.174,.119,10,1);
        cylinder(j?m.gold:m.red,0,1.366,0,.168,.168,.594,10,1);
        cylinder(m.chrome,0,1.699,0,.183,.183,.072,10,1);
        box(m.black,.201,1.194,0,.086,.087,.048);
        box(m.chrome,.223,1.132,0,.018,.08,.032);
      }
    });
    if(i!==3)station(a,12.362,()=>box(m.china,0,1.003,0,.017,.099,.174));
  }
  // Dark canopy and warm bronze heat lamps face each curved counter.
  arc(m.black,10.114,12.376,2.421,2.842,9,l-.008,r+.008);
  arc(m.chrome,10.095,12.393,2.388,2.419,9,l-.009,r+.009);
  k.ring(m.lamp,11.78,11.919,2.38,9,true,l,r);
  for(const side of [-1,1])station(axis+side*.117,10.364,()=>{
    box(m.ash,0,1.923,0,.126,3.846,.11,0);
    box(m.chrome,.074,1.161,0,.026,2.306,.065,0);
  });
  for(const side of [-1,0,1])station(axis+side*.083,11.657,()=>{
    cylinder(m.chrome,0,2.249,0,.017,.017,.319,6,0);
    cylinder(i===1?m.lantern:m.brass,0,2.029,0,.144,.144,.174,10,1,.43);
    cylinder(m.glow,0,1.945,0,.118,.118,.023,10,2);
  });
}

export function fitOut(k:Dining) {
  arrival(k);
  for(let j=0;j<4;j++) {
    const center=coreAxis+turn*(j<2?.5:5/6);
    serving(k,j,center+(j%2===0?-1:1)*turn*16/360);
  }
}
