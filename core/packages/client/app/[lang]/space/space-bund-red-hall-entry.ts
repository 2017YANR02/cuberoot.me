import { localFace } from './space-shanghai-block';
import { both, each, face, pitch, stoop, terrace, type Studio } from './space-bund-red-hall-craft';

function stringers(yard:Studio) {
  const {box,m,skin}=yard;
  // Four stone cheeks continue the four lower pilasters. Their inclined
  // capstones follow the nine steps without cutting into the door paths.
  for(const n of [-1.5,-.5,.5,1.5]){
    const x=pitch*n;
    const f=localFace(x,0,Math.PI/2);
    skin(f,[[12.032,terrace],[12.032,6.242],[12.227,6.242],[15.467,4.698],
      [15.712,4.698],[15.712,terrace]],-.179,.179,m.ochre);
    skin(f,[[12.039,6.181],[12.039,6.281],[12.247,6.281],[15.484,4.744],
      [15.743,4.744],[15.743,4.663],[15.466,4.663],[12.227,6.181]],-.204,.204,m.light);
    box(face,x,4.538,15.605,.411,.314,.368,m.carve);
    box(face,x,4.53,15.791,.267,.158,.021,m.rail);
    box(face,x,4.568,15.814,.207,.039,.031,m.gold);
    box(face,x,5.648,12.105,.522,1.322,.441,m.ochre);
    box(face,x,6.314,12.087,.592,.127,.543,m.light);
  }
}

function lanterns(yard:Studio) {
  const {m,box,drum,rod}=yard;
  // Each hexagonal luminaire has a canopy, suspension, glazing strips,
  // metal hood and a low finial. Leave the arcade's headroom intact.
  function pendant(x:number,z:number,y:number,size:number) {
    const h=(v:number)=>y+size*v;
    const shade=(dy:number,r:number,d:number,rTop:number,mat=m.rail)=>
      drum(face,x,h(dy),z,size*r,size*d,mat,size*rTop,6);
    const low=h(-.223),high=h(.223);
    shade(-.344,.031,.069,.082,m.brass);
    shade(-.285,.067,.091,.192);
    shade(-.229,.204,.044,.204,m.brass);
    shade(.021,.176,.451,.149,m.gold);
    shade(.243,.181,.056,.181,m.brass);
    shade(.331,.217,.132,.061);
    shade(.433,.034,.126,.034,m.brass);
    for(const i of each(6)){
      const a=i*Math.PI/3,s=Math.sin(a)*size,c=Math.cos(a)*size;
      rod(face,[x+.176*s,low,z+.176*c],[x+.149*s,high,z+.149*c],.023,m.rail);
    }
  }
  for(const i of [-3,-1,1,3]){
    const u=i*pitch;
    const y=9.377,z=9.964;
    pendant(u,z,y,.928);
    drum(face,u,10.003,z,.019,.376,m.gutter,.019,6);
    drum(face,u,10.241,z,.114,.126,m.gutter,.176,9);
  }
  for(const s of both){
    const x=s*1.443;
    box(face,x,8.535,7.978,.189,.703,.143,m.rail);
    box(face,x,8.702,8.211,.069,.074,.497,m.brass);
    rod(face,[x,8.287,8.031],[x,8.684,8.314],.044,m.rail);
    pendant(x,8.416,8.335,.778);
  }
}

function portal(yard:Studio) {
  const {box,m,arch,ring,rod}=yard;
  const f=localFace(0,7.92,0);
  const line=8.913;
  arch(f,0,line,-.156,1.264,.439,.113,.316,m.frame,18);
  arch(f,0,line,.121,1.373,.553,.062,.087,m.oak,18);
  arch(f,0,line,.183,1.427,.618,.029,.051,m.brass,18);
  box(f,0,line,-.173,2.617,.122,.473,m.frame);
  box(f,0,line+.019,.089,2.676,.037,.061,m.brass);
  // Chamfered timber jambs and a brass-plated kick rail.
  for(const s of both){
    const x=1.296*s;
    box(f,x,7.395,-.098,.119,3.044,.462,m.frame);
    box(f,x+s*.062,7.395,.141,.075,3.034,.099,m.oak);
    box(f,x+s*.103,7.395,.176,.021,2.971,.034,m.brass);
    for(const y of [6.042,8.866]){
      box(f,x,y,.083,.242,.141,.317,m.oak);
      box(f,x,y+.083,.114,.253,.044,.334,m.brass);
    }
    const center=s*.624;
    box(f,center,stoop+.154,-.256,1.129,.078,.081,m.brass);
    box(f,center,stoop+.688,-.274,1.157,.06,.067,m.oak);
    for(const t of both){
      const u=center+t*.496;
      box(f,u,7.738,-.254,.061,2.273,.098,m.oak);
      box(f,u,7.753,-.179,.018,2.184,.024,m.brass);
    }
    for(const a of [6.659,8.274,8.797]){
      box(f,center,a,-.252,1.013,.044,.067,m.oak);
    }
    for(const k of each(5)){
      const x=center+(k-2)*.177;
      ring(f,x,8.526,-.219,.074,.011,m.brass,10,1.33);
      for(const side of both)box(f,x,8.533+side*.181,-.221,.019,.151,.041,m.brass);
    }
    for(const y of [6.953,7.384]){
      box(f,s*.112,y,-.204,.121,.166,.134,m.oak);
      ring(f,s*.112,y,-.126,.048,.012,m.brass,9);
    }
    box(f,s*.112,7.169,-.081,.053,.489,.068,m.plaque);
    for(const y of [6.956,7.382])
      box(f,s*.112,y,-.129,.059,.059,.111,m.brass);
  }
  // Brass fan over a dark wood sunburst. Authored as solid strips rather
  // than a flat decal so the grille casts a shadow inside the deep reveal.
  arch(f,0,line+.023,-.242,.347,.141,.027,.067,m.brass,12);
  for(const j of [-3,-2,-1,0,1,2,3]) {
    const a=Math.PI*j/8;
    rod(f,[.354*Math.sin(a),line+.141*Math.cos(a)+.023,-.211],
      [1.194*Math.sin(a),line+.368*Math.cos(a),-.211],.017,m.brass);
  }
  box(f,0,stoop+.011,.057,2.601,.027,.981,m.trim);
  box(f,0,stoop+.024,.586,2.123,.027,.806,m.gutter);
  for(const j of each(15))box(f,0,stoop+.042,.237+.049*j,2.046,.016,.013,m.ochre);
}

export function riverEntry(yard:Studio) {
  stringers(yard);
  lanterns(yard);
  portal(yard);
}
