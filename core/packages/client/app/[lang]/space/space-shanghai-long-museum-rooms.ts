import { upper, type Museum, type Finish } from './space-shanghai-long-museum-kit';
import type { Vec3 } from './space-state';

function foyer(k:Museum) {
  const {m,box,label}=k;
  // Coat check and tickets share a long recessed counter. The locker
  // doors behind it are aligned in three courses under the mezzanine.
  box(m.step,25.44,26.18,42.68,47.36,0,.164);
  box(m.ash,25.318,26.233,42.573,47.417,.146,.983);
  box(m.wood,25.224,26.33,42.503,47.52,.978,1.044);
  box(m.warm,25.29,25.348,42.587,47.447,.927,.973);
  box(m.wood,26.222,27.694,46.717,47.519,.153,.769);
  box(m.step,26.236,27.612,46.756,47.447,0,.159);
  for(const v of [43.815,45.674]) {
    box(m.black,25.84,26.15,v-.173,v+.173,1.042,1.078);
    box(m.black,25.972,26.03,v-.056,v+.056,1.071,1.293);
    box(m.black,25.943,25.992,v-.267,v+.267,1.221,1.543);
    box(m.ink,25.989,25.998,v-.234,v+.234,1.238,1.529);
    box(m.white,25.534,25.723,v-.296,v-.132,1.04,1.148);
    box(m.red,25.532,25.725,v-.298,v-.13,1.145,1.157);
  }
  box(m.wood,30.28,31.32,42.27,48.49,0,3.24);
  for(let i=0;i<10;i++) {
    const z=42.38+.603*i;
    for(let j=0;j<3;j++) {
      const y=.165+.863*j;
      box(m.deck,30.203,30.29,z,z+.595,y,y+.849);
      box(m.bronze,30.172,30.211,z+.097,z+.163,y+.615,y+.692);
    }
  }
  box(m.warm,30.187,30.29,42.39,48.39,2.798,2.829);
  // A small check-in sign, printed on the concrete.
  label(m.black,'LONG MUSEUM',24.92,41.882,2.731,0,3.077,.21);
  for(const [u,v] of [[11.927,43.28],[13.41,47.96],[16.38,47.96]]) {
    box(m.black,u-1.219,u+1.219,v-.358,v+.358,0,.224);
    box(m.ink,u-1.308,u+1.308,v-.398,v+.398,.218,.478);
    box(m.ink,u-1.306,u+1.306,v+.278,v+.399,.468,.871);
  }
  for(const x of [10.93,22.61]){
    box(m.step,x-.212,x+.212,42.24,42.65,0,1.858);
    box(m.white,x-.194,x+.194,42.649,42.667,1.118,1.736);
    for(let i=0;i<6;i++){
      const y=1.594-i*.042;
      box(m.black,x-.126,x+.085+.035*Math.cos(i),42.663,42.675,y,y+.014);
    }
  }
}

// Book jackets and small art editions, cut out from the same palette as
// the exhibition. Only the spines facing the reader need individual faces.
function bookcase(k:Museum,u:number,z:number,floor:number,facing:1|-1,length:number,rows:number,seed:number) {
  const {m,box}=k;
  const d=facing,h=floor+.239+.436*rows;
  const line=(a:number,b:number,p:number,q:number,y:number,t:number,mat:Finish)=>{
    box(mat,u+(d>0?a:-b),u+(d>0?b:-a),p,q,y,t);
  };
  line(-.087,.052,z,z+length,floor,h,m.deck);
  line(0,.443,z,z+length,floor,floor+.19,m.wood);
  for(const p of [z,z+length-.046])line(-.078,.42,p,p+.046,floor,h,m.wood);
  for(let i=0;i<rows;i++){
    const y=floor+.19+i*.436;
    line(.033,.422,z+.045,z+length-.045,y,y+.039,m.wood);
    line(.357,.386,z+.062,z+length-.062,y-.017,y,m.warm);
    const tones=[m.ink,m.white,m.dark,m.red,m.cyan,m.wood,m.black,m.bronze];
    const n=Math.floor((length-.13)/1.18);
    for(let j=0;j<n;j++) {
      const v=z+.071+(length-.133)*j/n;
      const w=(length-.133)/n;
      if(j)line(.046,.424,v-.062,v-.025,y+.038,y+.436,m.wood);
      const cover=(b:Finish,l:number,r:number,p:number,q:number,x:number)=>{
        const P=(s:number,h:number):Vec3=>[u+d*x,h,s];
        if(d>0)b.quad(P(l,p),P(l,q),P(r,q),P(r,p));
        else b.quad(P(r,p),P(r,q),P(l,q),P(l,p));
      };
      for(let t=0;t<8;t++) {
        const ph=seed+t+5*i+11*j;
        const l=v+.102*t,r=l+.098,ht=y+.312+.059*Math.sin(1.843*ph);
        const x=.338+.018*Math.sin(ph*2.46);
        cover(tones[ph%8],l,r,y+.039,ht,x);
        if((ph%3)!==1)cover(tones[(ph+3)%8],l+.014,r-.013,ht-.064,ht-.053,x+.004);
        const A:Vec3=[u+d*.054,ht,l],B:Vec3=[u+d*.054,ht,r];
        const C:Vec3=[u+d*x,ht,r],D:Vec3=[u+d*x,ht,l];
        if(d>0)m.white.quad(A,B,C,D);else m.white.quad(D,C,B,A);
      }
      cover(tones[(i+j+seed)%8],v+.844,v+w-.104,y+.039,y+.377,.342);
      cover(m.white,v+.873,v+w-.119,y+.28,y+.333,.347);
    }
  }
  line(0,.437,z,z+length,h-.047,h,m.wood);
}

function shop(k:Museum) {
  const {m,box,label}=k;
  const y=upper+.012;
  bookcase(k,23.894,78.28,0,-1,6.51,5,14);
  bookcase(k,24.813,78.6,0,1,5.87,4,43);
  bookcase(k,17.29,74.08,0,1,6.52,4,79);
  bookcase(k,31.31,76.27,y,-1,6.37,4,34);
  bookcase(k,9.215,78.05,y,1,6.12,3,51);
  label(m.black,'ART SHOP',23.984,73.19,2.237,Math.PI/2,1.82,.232);
  for(const [x,v,h] of [[20.73,80.52,0],[28.12,81.26,0],[12.33,80.88,y],[28.26,82.59,y]]){
    box(m.black,x-.534,x+.534,v-1.34,v+1.34,h,h+.143);
    box(m.wood,x-.659,x+.659,v-1.429,v+1.429,h+.135,h+.813);
    box(m.white,x-.721,x+.721,v-1.512,v+1.512,h+.806,h+.881);
    for(let i=0;i<4;i++)for(const d of [-1,1]){
      const u=x+d*.297,z=v-1.102+i*.723;
      const t=h+.914+.041*((i+d+3)%4);
      box(m.white,u-.198,u+.198,z-.24,z+.24,h+.877,t);
      const cover=[m.red,m.ink,m.bronze,m.cyan][(i+d+1)%4];
      box(cover,u-.209,u+.209,z-.249,z+.249,t-.003,t+.018);
    }
  }
  // Glass vitrines in the upper room overlook the old central crossing.
  for(const x of [19.28,21.72,26.166]){
    const v=74.33;
    box(m.white,x-.452,x+.452,v-.462,v+.462,y,y+.941);
    box(m.glass,x-.433,x+.433,v-.44,v+.44,y+.942,y+1.856);
    for(let i=0;i<5;i++){
      const a=x+.149*Math.sin(i),b=v+.167*Math.cos(i),bottom=y+.941+i*.121;
      box([m.ink,m.wood,m.cyan,m.bronze,m.red][i],a-.216,a+.216,b-.229,b+.229,bottom,bottom+.121);
    }
  }
}

function table(k:Museum,x:number,z:number,h:number,side:1|-1) {
  const {m,box,post}=k;
  const offset=.064*Math.sin(x+z*1.473);
  post(m.step,x,z,h,h+.055,.227,9);
  post(m.bronze,x,z,h+.052,h+.742,.045,7);
  post(m.wood,x,z,h+.728,h+.789,.474,18);
  // Ceramic cups and saucers keep the view over the sill clear.
  post(m.white,x+.142+offset,z+.189*side,h+.789,h+.804,.093,9);
  post(m.white,x+.142+offset,z+.189*side,h+.802,h+.895,.039,9,.055);
  box(side>0?m.ink:m.red,x-.29,x-.042,z-.221,z+.042,h+.786,h+.834);
  box(m.white,x-.287,x-.04,z-.216,z+.04,h+.83,h+.838);
  for(const d of [-1,1]) {
    const v=z+d*(.587+offset*d);
    box(m.wood,x-.244,x+.244,v-.239,v+.239,h+.416,h+.451);
    box(m.step,x-.236,x+.236,v-.218,v+.218,h+.447,h+.485);
    box(m.wood,x-.259,x+.259,v+d*.224-.041,v+d*.224+.041,h+.663,h+.843);
    for(const s of [-1,1])for(const t of [-1,1]){
      const top=t===d?.807:.424;
      m.black.strut([x+.224*s,h,v+.218*t],[x+.181*s,h+top,v+.193*t],.041);
    }
  }
}

function dining(k:Museum) {
  const {m,box,post,label}=k;
  // Upper café beside the red bridge, then the long river dining window.
  for(const [y,x,z] of [[upper,66.88,35.46],[0,54.57,79.68]]){
    box(m.black,x-.533,x+.533,z-2.68,z+2.68,y,y+.147);
    box(m.wood,x-.618,x+.618,z-2.798,z+2.798,y+.137,y+1.021);
    box(m.warm,x-.651,x+.651,z-2.814,z+2.814,y+.912,y+.961);
    box(m.step,x-.738,x+.738,z-2.886,z+2.886,y+.961,y+1.049);
    box(m.zinc,x-.343,x+.161,z-.622,z+.622,y+1.049,y+1.599);
    box(m.black,x+.162,x+.311,z-.573,z+.573,y+1.422,y+1.587);
    for(let i=0;i<4;i++) {
      const v=z+1.27+.244*i;
      post(m.white,x+.228,v,y+1.049,y+1.248,.079,8);
      post(m.bronze,x+.228,v,y+1.242,y+1.263,.084,8);
    }
    for(const s of [-1,1]){
      const u=x+.61*s;
      for(let i=0;i<12;i++)box(m.deck,u-.022,u+.022,z-2.56+i*.449,z-2.51+i*.449,y+.139,y+.915);
    }
  }
  label(m.black,'CAFE',65.347,35.36,upper+2.323,-Math.PI/2,1.514,.354);
  for(const [i,v] of [27.43,31.27,35.42,39.36,43.25,47.21].entries())table(k,71.45,v,upper,i%2?1:-1);
  for(const v of [35.91,39.29,45.53])table(k,58.32,v,upper,-1);
  for(const x of [50.63,58.76,62.34])for(const v of [79.89,83.44])table(k,x,v,0,1);
  // Daylight court. A pair of low planted beds frame the through route.
  for(const z of [22.17,35.78]) {
    const x=50.19;
    box(m.step,x-.784,x+.784,z-2.75,z+2.75,upper,upper+.473);
    box(m.grass,x-.681,x+.681,z-2.649,z+2.649,upper+.471,upper+.513);
    box(m.wood,x+.523,x+1.018,z-2.143,z+2.143,upper+.444,upper+.544);
    box(m.warm,x+.772,x+.797,z-2.07,z+2.07,upper+.387,upper+.424);
    for(let i=0;i<55;i++) {
      const u=x+.366*Math.sin(4.11*i),v=z-2.376+i*.086;
      const h=upper+.793+.126*Math.cos(1.774*i+z);
      for(const r of [-1,1]){
        const L:Vec3=[u-.048,upper+.502,v],R:Vec3=[u+.048,upper+.502,v];
        const B:Vec3=[u+.103*r,h,v+.123*r];
        m.grass.triangle(L,R,B);
      }
    }
  }
}

export function museumRooms(k:Museum) {
  foyer(k);
  shop(k);
  dining(k);
}
