import type { Face } from './space-shanghai-block';
import { at, both, frame } from './space-shanghai-bund-communications-hall-kit';
import { left, pier, side, width, type Mat, type Museum } from './space-shanghai-bund-communications-exhibit-kit';
import { title, type Theme } from './space-shanghai-bund-communications-exhibit-letters';

function portrait(k:Museum,f:Face,x:number,y:number,size:number,index:number,coat:Mat) {
  const {m,quad,ring,sheet,tri}=k;
  const s=size,d=-.133;
  const p=(u:number,v:number,z=0)=>at(f,x+u*s,y+v*s,d-z);
  const livery=index%5===0?m.gold:index%3===1?m.white:m.ice;
  const dark=index%3===0?m.navy:m.shadow;
  const hardHat=index%7<2;
  const pose=Math.sin(index*2.39996)*.077;
  const face=index%4===0?m.maple:index%4===2?m.warm:m.rose;
  // Small anonymous profiles assembled from flat shapes. The varying
  // jackets, helmets and collars keep individual panels distinguishable.
  quad(p(-.41,0),p(.42,0),p(.33,.281),p(-.32,.283),coat);
  quad(p(-.326,.28),p(.334,.28),p(.153,.389),p(-.155,.391),coat);
  sheet(f,x,y+.317*s,d-.001,.158*s,.173*s,face);
  ring(f,x+pose*s,y+.547*s,d-.002,.172*s,.181*s,dark,9);
  ring(f,x+pose*s,y+.522*s,d-.003,.143*s,.161*s,face,9);
  tri(p(-.16,.39,.005),p(.02,.128,.005),p(.15,.39,.005),livery);
  tri(p(-.061,.321,.006),p(.014,.211,.006),p(.06,.322,.006),index%3?m.blue:m.red);
  const cap=hardHat?m.gold:dark;
  ring(f,x+pose*s,y+.578*s,d-.004,.177*s,.183*s,cap,6,0,Math.PI);
  if(hardHat)sheet(f,x+pose*s,y+.551*s,d-.005,.396*s,.044*s,cap);
  else tri(p(pose-.163,.583,.005),p(pose-.15,.529,.005),p(pose+.056,.584,.005),dark);
  if(index%4===1)sheet(f,x+.183*s,y+.163*s,d-.002,.099*s,.034*s,m.gold);
}

function portraitPanel(k:Museum,f:Face,id:number,theme:Theme,signature:boolean) {
  const {m,box,sheet,quad,stroke}=k;
  const bg=[m.rose,m.ice,m.mist,m.pale][theme];
  const accent=[m.red,m.navy,m.blue,m.orange][theme];
  const paper=theme===1?m.ice:theme===2?m.mist:m.rose;
  const jackets=[m.navy,m.steel,m.azure,m.blue,m.red,m.sage,m.navy,m.oak];
  const shade=jackets[id%jackets.length];
  box(f,0,.662,-.052,.782,1.337,.109,m.maple);
  sheet(f,0,.672,-.11,.756,1.317,m.white);
  sheet(f,0,.704,-.114,.684,1.246,m.shadow);
  sheet(f,0,.717,-.117,.659,1.216,bg);
  const p=(x:number,y:number,d:number)=>at(f,x,y,-d);
  quad(p(-.321,.808,.118),p(.322,.926,.118),p(.322,1.119,.118),p(-.321,.979,.118),paper);
  if(signature)title(k,f,0,1.851,-.122,.312,accent,theme);
  else {
    sheet(f,-.147,1.848,-.12,.281,.018,accent);
    sheet(f,-.188,1.811,-.12,.197,.008,accent);
  }
  const number=id%7<2?1:id%7<5?2:3;
  for(let j=0;j<number;j++) {
    const x=(j-(number-1)/2)*(.595/number);
    const h=.377+.114*Math.sin(id+j),y=1.077+.062*(j%2);
    const colour=theme===1?m.azure:theme===2?m.gold:theme===3?m.warm:m.pale;
    sheet(f,x,y,-.124,.533/number,h,colour);
    const scale=number===1?.548:number===2?.311:.215;
    portrait(k,f,x,y+.011,scale,id+j,j===0?shade:jackets[(id*3+j)%8]);
    sheet(f,x,y-.035,-.126,.361/number,.012,accent);
    sheet(f,x,y-.068,-.127,.445/number,.005,m.navy);
  }
  const rule=.108+.058*Math.cos(id*5.71);
  sheet(f,-.283+rule*.5,.924,-.127,rule,.024,accent);
  for(let j=0;j<3;j++) {
    const w=.333+.111*Math.sin(id*1.66+j);
    sheet(f,-.283+w*.5,.891-.023*j,-.128,w,.007,m.azure);
  }
  stroke(f,.211,.85,.277,.883,-.128,.008,m.white);
  stroke(f,.277,.883,.212,.937,-.128,.008,m.white);
  sheet(f,0,.747,-.12,.468,.009,m.white);
}

// 110 portrait displays and the freestanding lookup terminal in the last
// gallery. The large medal projection in the vestibule is a separate wall.
export function screens(k:Museum) {
  const {entry:f,lane:l}=k;
  let idx=0;
  function row(wall:Face,len:number,n:number,theme:Theme) {
    for(let i=0;i<n;i++) {
      const pitch=len/n,offset=(i+.5-.5*n)*pitch;
      portraitPanel(k,frame(wall,offset,0),idx++,theme,i===Math.floor((n-1)*.5));
    }
  }
  row(frame(f,left,13.324,side),8.13,8,0);
  row(frame(f,-7.263,9.138,Math.PI),6.412,6,0);
  row(frame(f,-5.861,11.923),3.783,4,0);
  row(frame(f,-5.071,12.066,Math.PI),1.999,2,0);
  row(frame(f,-3.963,12.778,-side),1,1,0);
  row(frame(f,-4.502,14.836),1,1,0);
  for(const s of both) {
    const first=s<0?1:3,second=s<0?1:2;
    for(const [x,a] of [[s*width,-s*side],[s*pier,s*side]]) {
      row(frame(l,x,4.165,a),8.158,9,first);
      row(frame(l,x,15.655,a),7.386,8,second);
    }
    row(frame(l,s*3.92,8.348),2.189,2,first);
    row(frame(l,s*2.24,11.799,Math.PI),2.187,2,second);
    row(frame(l,s*3.92,19.538),2.189,2,second);
  }
  row(frame(f,-.989,14.99,Math.PI),9.161,8,3);
}
