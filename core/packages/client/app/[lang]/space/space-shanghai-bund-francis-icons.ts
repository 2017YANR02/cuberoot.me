import { localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import { arc, half, indexes, pi, rect, ring, signs, walls, type Workshop } from './space-shanghai-bund-francis-kit';

// The altarpiece, side lunettes and stations share a restricted palette.
// Their painted scenes are original low-relief silhouettes, not scans
// of the devotional pictures. Each mark stays within its frame.
function figure(k:Workshop,f:Face,x:number,y:number,z:number,h:number,id:number) {
  const { m,panel }=k;
  const cloth=[m.wine,m.blue,m.ochre,m.leaves,m.dark][id%5];
  const robe=[m.blue,m.paper,m.wine,m.ochre,m.blue][id%5];
  const d=id%2?1:-1;
  const place=(u:number,v:number):Point=>[x+d*u*h,y+v*h];
  const shape=(p:Plan):Plan=>p.map(([u,v])=>place(u,v));
  panel(m.gold,f,ring(x,y+h*.836,.154*h,9),z,0);
  panel(m.dark,f,shape([[-.095,.833],[-.058,.919],[.053,.937],[.105,.886],[.087,.724],[-.065,.701]]),z+.002,0);
  panel(m.ochre,f,shape([[-.076,.842],[.021,.88],[.057,.821],[.039,.761],[-.045,.752],[-.078,.791]]),z+.004,0);
  panel(cloth,f,shape([[-.087,.731],[.09,.745],[.195,.604],[.128,.429],[.193,0],[-.21,0],
    [-.133,.482],[-.174,.631]]),z+.006,0);
  panel(robe,f,shape([[.107,.745],[.176,.63],[-.043,.351],[-.131,.028],[-.161,.053],[-.088,.514]]),z+.008,0);
  panel(m.paper,f,shape([[-.163,.644],[-.128,.511],[.034,.573],[-.021,.538],[-.141,.461],[-.182,.565]]),z+.011,0);
  panel(m.gold,f,shape([[.054,.523],[.087,.473],[.129,.511],[.085,.568]]),z+.014,0);
  panel(m.dark,f,shape([[.037,.305],[.054,.026],[.134,.053]]),z+.016,0);
}

function leaf(k:Workshop,f:Face,x:number,y:number,w:number,h:number,n:number) {
  const { m,box,panel,band }=k;
  const mid=y+h/2;
  box(m.gold,x,mid,.031,w,h,.082,f);
  const blue=n%3===1;
  const r=w/2-.094;
  panel(blue?m.blue:m.wine,f,rect(x,w-.113,y+.054,h-.108),.078,0);
  const chamber:Plan=[[x-r,y+.099],...arc(x,y+h*.755,r,h*.193,10),[x+r,y+.099]];
  panel(blue?m.dark:m.blue,f,chamber,.084,0);
  band(m.gold,f,arc(x,y+h*.755,r,h*.193,10),arc(x,y+h*.755,r+.029,h*.193+.036,10),.092,0);
  // Gold ground at the foot of a pair of smaller scenes.
  panel(m.ochre,f,[[x-r,y+.073],[x-r,y+.28],[x+.144*w,y+.152],[x+r,y+.459],[x+r,y+.073]],.09,0);
  if(n===7) {
    panel(m.gold,f,ring(x,mid,w*.356,14,h*.403),.097,0);
    panel(m.blue,f,ring(x,mid,w*.313,14,h*.36),.103,0);
    figure(k,f,x,y+h*.123,.119,h*.783,n);
  } else {
    const scale=Math.min(.617*w,.72*h);
    figure(k,f,x-w*.172,y+.157,.094,scale,n);
    figure(k,f,x+w*.141,y+.122,.117,scale*1.041,n+1);
  }
  for(const s of signs) {
    box(m.gold,x+s*(w/2-.059),mid,.101,.046,h-.047,.058,f);
    box(m.bronze,x,mid+s*(h/2-.061),.104,w-.107,.035,.04,f);
  }
}

export function retable(k:Workshop) {
  const { m,box,shaft,panel,band }=k;
  const f=localFace(0,-24.919,0);
  // Stepped silhouette of the gold ground polyptych. The two top panels
  // sit under the narrower part of the sanctuary vault.
  box(m.wall,0,5.145,-.341,8.765,7.329,.676,f);
  box(m.sill,0,1.606,-.413,8.866,1.58,.747,f);
  box(m.dark,0,2.426,.056,8.905,.284,.57,f);
  box(m.gold,0,2.56,.122,8.963,.067,.488,f);
  box(m.dark,0,9.772,-.347,4.683,2.414,.69,f);
  for(const i of indexes(3)) {
    const y=2.599+i*2.054;
    for(const s of signs) {
      leaf(k,f,s*3.267,y,2.121,2.047,2*i+(s<0?1:2));
    }
  }
  leaf(k,f,0,4.689,4.329,4.061,7);
  for(const s of signs) {
    leaf(k,f,s*1.099,2.599,2.181,2.047,s<0?8:9);
    leaf(k,f,s*1.123,8.862,2.214,2.057,s<0?10:11);
    const x=2.193*s,z=-24.732;
    shaft(m.gold,x,z,[[.109,2.502],[.116,2.744],[.077,2.821],[.079,8.36],[.133,8.442],[.133,8.559]],6);
    box(m.gold,s*3.287,8.816,.069,2.277,.123,.252,f);
    box(m.dark,s*4.395,5.684,-.015,.109,6.221,.352,f);
  }
  box(m.gold,0,10.999,.02,4.821,.129,.376,f);
  box(m.gold,0,8.759,.021,4.684,.178,.428,f);
  const star=(i:number):Point=>[Math.cos(i*pi/12)*(i%2?.351:.834),8.657+Math.sin(i*pi/12)*(i%2?.291:.601)];
  panel(m.gold,f,indexes(24).map(star),.284,0);
  band(m.bronze,f,ring(0,8.661,.342,14),ring(0,8.661,.281,14),.296,.034,true);
  box(m.bronze,0,8.703,.341,.068,.466,.046,f);
  box(m.bronze,0,8.789,.345,.32,.067,.047,f);
}

export function stations(k:Workshop) {
  const { m,box,panel }=k;
  // Seven small peaked stations on each wall. Unlike the reredos these
  // are shallow wooden frames, mounted below the side fanlights.
  for(const s of signs) {
    const f=localFace(s*(half-walls),0,s*pi/2);
    const stops=[-14.194,-8.188,-2.807,4.212,7.261,12.352,15.042];
    for (const [i,z] of stops.entries()) {
      const x=s*z,y=2.58;
      const frame=(r:number):Plan=>[[x-r,y-.101],[x+r,y-.101],[x+r,y+1.152],[x,y+1.497],[x-r,y+1.152]];
      panel(m.dark,f,frame(.491),-.019,.101);
      panel(m.gold,f,frame(.438).map(([x,y])=>[x,y-.011]),.091,0);
      panel(m.blue,f,rect(x,.783,y+.034,1.064),.104,0);
      figure(k,f,x-.166,y+.089,.124,.819,i+1);
      figure(k,f,x+.112,y+.096,.146,.926,i+3);
      box(m.bronze,x,y+1.578,.05,.041,.286,.041,f);
      box(m.bronze,x,y+1.631,.051,.144,.04,.046,f);
    }
    const g=localFace(s*5.83,2.815,0);
    box(m.dark,0,3.345,.073,1.436,2.013,.168,g);
    panel(m.gold,g,rect(0,1.332,2.413,1.871),.161,0);
    panel(s<0?m.wine:m.blue,g,rect(0,1.194,2.49,1.739),.167,0);
    figure(k,g,0,2.503,.183,1.726,s<0?1:4);
  }
}
