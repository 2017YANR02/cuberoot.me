import type { Plan } from './space-shanghai-block';
import type { Drawing, Kit } from './space-shanghai-bund13-kit';

type Mat = Kit['m']['sail'];
const twoPi = Math.PI*2;

// Sloped panels are mapped to nominal 2.40 by 1 coordinates. The eight
// pairs vary in rig, bearing, cargo, sail colour and distant coastline.
export function paintedJunks(d: Drawing, m: Kit['m'], i: number) {
  const {rect,shape,disc,line} = d;
  const horizon = .329+.015*Math.sin(i*2.2);
  rect(m.sky,0,.5,2.4,1);
  rect(m.wave,0,horizon/2,2.4,horizon,.0012);
  rect(m.sea,0,.093,2.4,.186,.0025);
  rect(m.ivory,0,horizon,2.4,.009,.0038);
  if(i===2 || i===6 || i===7) {
    const s = i===6?-1:1;
    const coast: Plan = [[-1.2,horizon],[-1.2,.8],[-1.01,.812],[-.86,.711],[-.724,.724],
      [-.537,.485],[-.47,.479],[-.401,.414],[-.26,.396],[-.054,horizon]];
    shape(m.mist,coast.map(([x,y])=>[x*s,y]),.002);
    shape(m.leaf,coast.map(([x,y])=>[x*s,horizon+(y-horizon)*.801]),.0032);
    for(let j=0;j<15;j++) {
      const x=-1.134+j*.051;
      line(j%3?m.wave:m.ochre,[[x*s,horizon+.021+(.72-j*.04)*(.18+.131*Math.cos(j*2))],
        [(x+.047)*s,horizon+.04+.009*(14-j)]],.011,.0044);
    }
  } else {
    const side = i%2===0 ? -1 : 1;
    const x = side*(.914+.07*Math.sin(i));
    shape(m.sail,[[x-.239,horizon+.003],[x-.117,horizon+.038],[x+.002,horizon+.065],
      [x+.091,horizon+.061],[x+.207,horizon+.002]],.0028);
    if(i===0 || i===3 || i===5) {
      rect(m.ivory,x,horizon+.092,.038,.113,.004);
      rect(m.red,x,horizon+.132,.039,.031,.005);
      rect(m.caramel,x,horizon+.152,.06,.012,.0055);
      disc(m.gold,x,horizon+.167,.014,.015,.005,7);
    }
  }
  // Fragments of reflected sails, bow waves and shimmer in the channel.
  for(let row=0;row<9;row++) {
    const y=.034+row*.0315;
    for(let j=0;j<7;j++) {
      const x=-1.046+j*.342+.059*Math.sin(12.3*j+.79*row+4*i);
      const span=.071+.028*Math.cos(3.46*row+j+i);
      line([m.ivory,m.sky,m.wave,m.mist,m.sea][(j+row*3+i)%5],
        [[x-span,y],[x,y+.006*Math.sin(j+row)],[x+span,y+.001]],.009+(j%2)*.004,.0048);
    }
  }
  function boat(mid: number, scale: number, dir: number, height: number, cloth: Mat, type: number) {
    const pt = (x: number,y:number):[number,number]=>[mid+dir*x*scale,height+scale*y];
    const fill=(mat:Mat,z:number,path:Plan)=>shape(mat,path.map(([x,y])=>pt(x,y)),z);
    const stroke=(mat:Mat,z:number,weight:number,path:Plan)=>
      line(mat,path.map(([x,y])=>pt(x,y)),weight*scale,z);
    fill(m.black,.008, [[-.43,.147],[-.345,.115],[-.12,.096],[.145,.102],[.38,.178],
      [.34,.118],[.256,.042],[.184,.008],[-.25,.007],[-.353,.039]]);
    fill(m.caramel,.0095,[[-.417,.124],[-.241,.073],[.116,.081],[.329,.14],[.276,.077],
      [.103,.037],[-.294,.035]]);
    fill(m.red,.0107,[[-.445,.169],[-.249,.102],[-.26,.049],[-.391,.089]]);
    fill(m.ochre,.011,[[-.223,.105],[-.165,.15],[.091,.152],[.141,.098]]);
    stroke(m.gold,.012,.009,[[-.45,.162],[-.266,.104],[.008,.086],[.19,.112],[.39,.184]]);
    stroke(m.mist,.012,.007,[[-.362,.05],[-.182,.019],[.077,.02],[.184,.033],[.268,.068],[.349,.139]]);
    stroke(m.wood,.013,.012,[[-.222,.149],[.097,.152]]);
    for(let j=0;j<5;j++) stroke(m.sail,.014,.008,[[-.15+j*.049,.098],[-.15+j*.049,.148]]);
    for (const x of [-.357,.289]) {
      const [u,v]=pt(x,x<0?.112:.124);
      disc(m.ivory,u,v,.013*scale,.013*scale,.0142,7);
      disc(m.black,u,v,.007*scale,.007*scale,.0155,6);
    }
    function sail(x: number, top: number, bottom: number, w: number, color: Mat, lean: number, square: boolean) {
      const inward=(q:number)=>x+lean*q;
      const foot=(q:number)=>bottom+(top-bottom)*q;
      const skirt=(q:number)=>inward(q)+w*(q<.1?.93:q>.85?.48:1);
      const luff=(q:number)=>inward(q)-.147*w;
      const side:Plan=[[luff(0),bottom],[skirt(0),bottom+.027],[skirt(.28),foot(.28)],
        [skirt(.5)-.008,foot(.5)],[skirt(.71),foot(.71)],
        [square?skirt(.71):skirt(.97),foot(.97)],[inward(1),top-.026],[luff(.78),foot(.788)]];
      fill(color,.016,side);
      stroke(m.sail,.0168,.005,[side[1],side[2],side[3],side[4],side[5]]);
      stroke(m.caramel,.0181,.008,[[x,.1],[inward(1),top]]);
      for(let j=0;j<5;j++) {
        const q=j*.17+.017;
        stroke(color===m.sail?m.gold:m.ochre,.018,.0055,
          [[luff(q),foot(q)],[inward(q)+w*.36,foot(q)+.012],[skirt(q)-.009,foot(q)+.025]]);
      }
      fill(m.red,.0186,[[inward(1),top],[inward(1)-.044,top-.021],[inward(1),top-.016]]);
    }
    if(type===0){
      sail(-.32,.512,.169,.167,m.rust,-.041,true);
      sail(-.092,.714,.178,.267,cloth,.018,false);
      sail(.251,.477,.214,.112,cloth,.018,false);
    }else if(type===1){
      sail(-.263,.615,.198,.211,cloth,-.02,false);
      sail(.004,.672,.177,.217,cloth,.056,true);
      stroke(m.sail,.016,.004,[[.057,.626],[.325,.156]]);
    }else{
      sail(-.272,.562,.212,.149,m.rust,-.177,false);
      sail(-.012,.678,.174,.173,cloth,-.164,false);
      sail(.233,.382,.187,.079,m.sail,-.055,false);
    }
    stroke(m.ivory,.009,.012,[[-.446,.008],[-.272,-.002],[.16,-.009],[.424,.011]]);
    for(let j=0;j<7;j++) {
      const x=.059*Math.cos(j*1.83+.54*mid),y=-.036-.028*j;
      const span=.26-j*.02;
      stroke(j<2?m.shadow:j%2?cloth:m.ochre,.007,.013,
        [[x-span,y],[x-.085,y-.001],[x-.038,y-.012],[x+.056,y+.004],[x+span,y+.003]]);
    }
  }
  const bearing=[1,-1,-1,1,1,-1,1,-1];
  boat(-.555+.093*Math.sin(i*1.97),.71+.116*Math.cos(i*twoPi/5),bearing[i],horizon-.048,
    i%3===1?m.rust:m.sail,i%3);
  boat(.563+.08*Math.cos(i*2),.82+.138*Math.sin(i*1.7),bearing[(i+3)%8],horizon-.086,
    i%3===2?m.sail:m.rust,(i+2)%3);
  if(i%2===0) {
    const x=.04*Math.cos(i);
    shape(m.gold,[[x-.044,horizon+.022],[x+.051,horizon+.035],[x+.008,horizon+.106]],.0061);
    rect(m.wood,x,horizon+.01,.105,.014,.0065);
  }
  // Narrow grout lines on a separate relief plane keep the blue ground and
  // the reflected hulls visibly tessellated at a grazing angle, without maps.
  for(let j=-43;j<=43;j++) {
    const x=j*.02745;
    line(m.shadow,[[x,.001],[x+.007,.529],[x,.999]],.00105,.0215);
  }
  for(let j=1;j<=35;j++) rect(m.shadow,0,j/36,2.398,.001,.0228);
}
