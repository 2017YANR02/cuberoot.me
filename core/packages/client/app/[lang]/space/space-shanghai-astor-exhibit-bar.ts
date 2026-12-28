import { lobby, pair, seq, shift, type Mat } from './space-bund-astor-kit';
import type { Face } from './space-shanghai-block';
import { barCenter, displayZ, room } from './space-shanghai-astor-exhibit-plan';
import { cover } from './space-shanghai-astor-exhibit-books';
import { bridgePrint, flowerJar } from './space-shanghai-astor-exhibit-objects';
import type { ReadingKit } from './space-shanghai-astor-exhibit-kit';

// A single coplanar plate behind the east lattice can use the existing
// near mirror. The splayed silvering over the old bar stays an opaque finish.
function glassGrid(k: ReadingKit, f: Face, width: number, height: number, finish: Mat) {
  const {g,box,m}=k;
  const w=width*.5, h=height*.5;
  k.print(f,0,0,0,width,height,finish);
  for (const s of pair) {
    box(f,s*w,0,.024,.061,height+.11,.092,m.wood);
    box(f,0,s*h,.033,width+.103,.081,.096,m.wood);
  }
  const spacing=.619;
  for(const slope of pair) {
    const count=Math.ceil((w+h)/spacing);
    for(let i=1-count;i<count;i++) {
      const t=i*spacing;
      const a=Math.max(-w,-h-t), b=Math.min(w,h-t);
      if (b-a<.041) continue;
      if (finish===m.mirror) g.beam(f(a,slope*(a+t),.014),f(b,slope*(b+t),.014),.012,m.bronze,.012);
      else k.stroke(f,[a,slope*(a+t)],[b,slope*(b+t)],.014,.012,m.bronze);
      if (slope>0) for(let j=Math.ceil(2*a/spacing);j<2*b/spacing;j++) {
        const x=j*spacing*.5;
        k.diamond(f(x,x+t,.019),.021,.021,m.gilt);
      }
    }
  }
}

function uprights(k: ReadingKit, f: Face) {
  const {m,box,profile}=k;
  box(f,0,2.128,0,.394,2.363,.326,m.wood,1,4);
  const col=shift(f,0,0,.186);
  profile(col,[[3.278,.183],[3.229,.149],[3.113,.141],[3.072,.153],
    [2.996,.133],[1.296,.147],[1.263,.161],[1.222,.142],[1.17,.184],[1.108,.169]],m.oak,9,Math.PI*1.19);
  for(const i of seq(9)){
    const a=(i-4)*Math.PI/9;
    const v=shift(col,.145*Math.sin(a),0,.145*Math.cos(a),-a);
    box(v,0,1.788,0,.019,.974,.018,m.wood);
  }
}

function cabinetInlay(k: ReadingKit, f: Face) {
  const {m,box,print}=k;
  box(f,0,.539,.012,.584,1.077,.072,m.wood);
  for(const s of pair){
    const side=shift(f,s*.133,.494,.05);
    print(side,0,0,0,.203,.733,m.cloth);
    k.cutout(side,[[-.102,-.368],[-.089,-.187],[.024,-.128],[.102,-.229],[.102,-.368]],.003,m.pine);
    for(const i of [-1,0,1]){
      const y=i*.217;
      k.cutout(side,[[0,y-.052],[.036,y],[0,y+.052],[-.036,y]],.004,m.bronze);
      k.cutout(side,[[0,y-.03],[.021,y],[0,y+.03],[-.021,y]],.006,m.white);
      print(side,0,y+.103,.006,.009,.117,m.bronze);
      print(side,0,y,.003,.203,.007,m.wood);
    }
  }
  box(f,0,.972,.079,.133,.024,.045,m.gilt);
}

export function archiveBar(k: ReadingKit) {
  const {m,box,section}=k;
  const f=lobby(barCenter,room.bar);
  const width=room.right-room.left;
  // The restaurant joinery still separates the reading floor and the
  // recessed archive shelves. Keep both side openings full-height.
  box(f,0,2.015,-.039,7.281,4.03,.247,m.wood,7,3);
  box(f,0,4.422,0,width,1.877,.287,m.ivory,11,3);
  for (const s of pair) {
    box(f,s*6.146,1.844,0,.981,3.688,.331,m.wood);
    for(const x of [2.194,2.576,3.461,5.872]) uprights(k,shift(f,s*x,0,.176));
    for(const x of [2.994,5.491]) {
      const panel=shift(f,s*x,0,.243);
      box(panel,0,1.648,0,.463,3.296,.226,m.wood);
      for(const i of seq(4)){
        const h=1.259+i*.438;
        box(panel,0,h,.146,.458,.046,.296,m.oak);
        cover(k,shift(panel,0,h+.025,.24),.186,.256,8,true);
      }
    }
    for (const i of seq(3)) cabinetInlay(k,shift(f,s*(2.157+.589*i),0,.529));
    const x=s*4.617;
    box(f,x,3.456,.122,2.094,.239,.504,m.wood);
    box(f,x,3.32,.331,2.182,.051,.14,m.oak);
    for(const q of pair) box(f,x+q*.89,1.694,.058,.142,3.398,.43,m.wood);
    box(f,s*2.756,1.101,.461,1.852,.084,.48,m.leather);
    box(f,s*2.756,.067,.436,1.893,.131,.439,m.leather);
    glassGrid(k,shift(f,s*4.645,4.19,.177),3.264,1.034,m.silver);
  }
  box(f,0,.559,.411,3.798,1.112,.415,m.wood,5,2);
  box(f,0,1.136,.434,4.12,.089,.645,m.leather);
  box(f,0,1.181,.426,4.17,.035,.672,m.cool);
  box(f,0,.509,.63,3.341,.829,.028,m.oak);
  for(const i of seq(9)) box(f,(i-4)*.402,.511,.646,.019,.822,.027,m.wood);
  for(const y of [.072,.969])box(f,0,y,.628,3.823,.077,.093,m.leather);
  k.print(f,0,2.261,.109,4.008,2.149,m.silver);
  for(const y of [1.763,2.594,2.721])box(f,0,y,.219,4.093,.037,.159,m.bronze);
  bridgePrint(k,shift(f,0,1.667,.512),1.393);
  for(const s of pair)flowerJar(k,shift(f,s*1.62,1.198,.336),true);
  const head: [number,number][]=[[-2.078,3.166],[-1.943,3.376],[-1.601,3.439],[-1.423,3.638],
    [1.423,3.638],[1.601,3.439],[1.943,3.376],[2.078,3.166]];
  section(f,head,.231,.228,m.oak);
  for(const s of pair)box(f,s*2.793,3.429,.283,1.656,.351,.462,m.oak);
  for(const [y,h,d,mat] of [[3.603,.073,.537,m.leather],[3.699,.119,.578,m.wood],
    [3.771,.025,.649,m.bronze]] as const) box(f,0,y,.215,width,h,d,mat);
  glassGrid(k,shift(f,0,4.264,.186),5.787,.889,m.silver);
  k.brackets(shift(f,0,3.677,.481),53,.237,.071,.109,.059,m.oak);

  const lookingGlass=lobby(room.right-.047,displayZ,Math.PI/2);
  box(lookingGlass,0,1.831,-.022,4.201,3.662,.055,m.wood);
  glassGrid(k,shift(lookingGlass,0,2.034,.027),3.923,2.67,m.mirror);
  for(const [h,d] of [[.688,.235],[.774,.19],[3.438,.174],[3.568,.222]]) {
    box(lookingGlass,0,h,d*.5,4.297,.089,d,m.wood);
  }
  box(lookingGlass,0,.359,.084,4.219,.707,.205,m.wood);
  for(const j of seq(7)) box(lookingGlass,(j-3)*.561,.361,.193,.473,.445,.036,m.oak);

  for(const s of pair) {
    const passage=lobby(barCenter+s*4.569,-15.21);
    // The ropes are set in front of the collection. The reading room
    // remains separate from the museum's Huangpu Road admission entrance.
    for(const side of pair) {
      const post=shift(passage,side*.911,0,-.472);
      k.cyl(post,0,.031,0,.152,.062,m.leather,.117,10);
      k.cyl(post,0,.486,0,.026,.911,m.bronze,.021,8);
      k.diamond(post(0,.966,0),.064,.08,m.bronze);
    }
    k.tube([passage(-.911,.908,-.472),passage(0,.714,-.472),passage(.911,.908,-.472)],.021,m.red,8,5);
    k.cyl(passage,0,4.522,0,.022,1.686,m.bronze,.022,7);
    k.cyl(passage,0,3.676,0,.279,.061,m.bronze,.2,12);
    k.profile(passage,[[3.657,.252],[3.556,.188],[3.495,.019]],m.light,10);
    k.spark(passage(0,3.36,-.201),.827);
  }
}
