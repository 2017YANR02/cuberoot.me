import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, planPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { both, newsKit, shift, span, type NewsKit } from './space-bund-news-kit';
import { newsPortico } from './space-bund-news-portico';
import { newsAttic } from './space-bund-news-attic';
import { atlant } from './space-bund-news-carvings';
import signs from './space-shanghai-inscriptions.json';

// Former North China Daily News, No. 17. Huangpu District Archives give
// 40.2 m and eight storeys plus the mezzanine and lanterns. Sill levels and
// the alignment of the two orders follow the river elevation in Suicasmo's
// North China Daily News Building 20250501.jpg and the 2024 street views.
const offices = [10.48, 13.96, 17.44, 20.92, 24.40];

function riverElevation(k: NewsKit) {
  const {m, east, half, box, flat, cut, sill, type} = k;
  const back = -.392;
  const wing = 4.012;
  const w = half - wing;
  const outer = (wing + half) / 2;
  const panes = [
    [1,0,2,0,2,1,2], [0,2,0,1,0,2,0], [3,0,2,2,2,0,1], [0,3,1,0,1,2,0], [2,0,1,2,0,3,2],
  ];
  function sash(x:number, z:number, y:number, width:number, height:number, pane:number) {
    const setback = z - .187;
    const frame = width > .75 ? .05 : .031;
    const mid = y + height/2;
    cut(east,x,mid,z,width,height,.216,m.cove);
    flat(east,x,mid,z-.213,width+.009,height+.009,m.glazing[pane]);
    for (const sign of both) {
      box(east,x + sign*(width-frame)/2,mid,setback,frame,height,.035,m.metal);
      box(east,x,y+height*(sign+1)/2-sign*.027,setback+.002,width,.055,.034,m.metal);
      if (width > .75) {
        flat(east,x+sign*.087,mid,setback+.021,.022,height-.056,m.metal);
        flat(east,x+sign*(width*.5-.113),mid,setback+.012,.016,height-.091,m.iron);
      }
      flat(east,x,y+height*.677+sign*.086,setback+.034,width-.08,.025,m.metal);
    }
    box(east,x,mid,setback+.024,.041,height-.05,.049,m.metal);
    box(east,x,y+height*.677,setback+.046,width,.047,.054,m.metal);
  }

  for (const side of both) {
    const ax = outer*side;
    const start = 9.51;
    const face = shift(east,ax);
    // The two thin projecting window surrounds end at a carved band above
    // the sixth floor. Only the seventh floor sits up against the consoles.
    box(face,0,18.9,-.382,w,18.84,.47,m.wall);
    for(const sign of both) {
      box(face,sign*(w+2.06)/4,18.824,.012,(w-2.06)/2,18.643,.52,m.wall);
      box(face,sign*.862,17.214,.104,.344,15.415,.23,m.wall);
      box(face,sign*.862,26.33,.085,.344,3.094,.23,m.wall);
    }
    let bottom = start;
    offices.forEach((level,i)=>{
      const y=i===4?24.87:level;
      const h=i===4?1.659:2.118;
      box(face,0,(bottom+y)/2,.096,1.38,y-bottom,.47,m.wall);
      sash(ax,.098,y,1.378,h,panes[i][side<0?0:6]);
      sill(face,0,y+.018,.096,1.681,.117,.12,m.trim);
      bottom=y+h;
    });
    box(face,0,(bottom+28.08)/2,.096,1.38,28.08-bottom,.47,m.wall);
    box(face,0,24.104,.165,2.179,.156,.259,m.trim);
    box(face,0,24.181,.216,2.214,.047,.287,m.edge);
    for(const i of span(5)) {
      const c=(i-2)*.421;
      box(face,c,24.285,.147,.396,.193,.132,m.sandstone);
      for(const dir of both) {
        k.rod(face,[c,24.207,.157],[c+dir*.161,24.332,.157],.035,m.edge);
        k.oval(face,c+dir*.103,24.265,.165,.064,.034,.025,m.trim,-dir*.35,5,3);
      }
    }
    box(face,0,26.64,.13,2.138,.202,.204,m.trim);
    box(face,0,26.779,.164,2.193,.071,.238,m.edge);
    box(face,0,27.223,.146,2.201,.812,.265,m.wall);
    for(const dir of both) atlant(k,shift(face,dir*1.704,.012),side*dir,side);
  }

  // Seven lights in five bays. The narrow pair flanks the central sash
  // and shares one sill with it. Straight reveals face an inset wall.
  const windows = [[-2.954,.946],[-.961,.476],[0,.953],[.961,.476],[2.954,.946]];
  let bottom=9.485;
  offices.forEach((y,i)=>{
    const h=i===4?1.74:2.121;
    flat(east,0,(bottom+y)/2,back,2*wing,y-bottom,m.wall);
    let previous=-wing;
    windows.forEach(([x,width],j)=>{
      const left=x-width/2;
      flat(east,(left+previous)/2,y+h/2,back,left-previous,h,m.wall);
      sash(x,back,y,width,h,panes[i][j+1]);
      if(j===0||j===2||j===4)
        sill(east,x,y+.018,back,j===2?2.819:1.373,.106,.127,m.trim);
      previous=x+width/2;
    });
    flat(east,(previous+wing)/2,y+h/2,back,wing-previous,h,m.wall);
    bottom=y+h;
  });
  flat(east,0,(bottom+28.58)/2,back,2*wing,28.58-bottom,m.wall);
  box(east,0,26.254,back+.032,8.037,.208,.094,m.trim);
  box(east,0,26.432,back+.049,8.049,.16,.104,m.wall);
  box(east,0,26.549,back+.082,8.059,.063,.13,m.edge);
  box(east,0,27.16,back+.041,8.041,1.162,.129,m.wall);
  type(east,signs.bundAia,.454,27.096,back+.052,2.868,.546,m.red,.075);
  // Circular mountain stamp preceding the lettering on the name band.
  const logo=shift(east,-1.574,back+.045);
  const point=(i:number):[number,number,number]=>[
    .299*Math.cos(i*Math.PI/12),27.098+.291*Math.sin(i*Math.PI/12),.041,
  ];
  for(let i=-1;i<13;i++) k.rod(logo,point(i),point(i+1),.045,m.red,.065);
  for(const sign of both) {
    k.rod(logo,[sign*.248,27.043,.033],[sign*.012,27.258,.033],.064,m.red,.068);
    k.rod(logo,[sign*.08,27.163,.035],[sign*.119,27.231,.035],.042,m.red,.052);
  }
  type(logo,'AIA',0,26.979,.009,.398,.191,m.red,.073);
}

function streetCornice(k: NewsKit, f: Face, width: number, inset: boolean, depth = 0,
  corner?: { side: number, facing: Face }) {
  const {box,m}=k;
  const height=inset?-.251:0;
  const band=(y:number,h:number,projection:number,mat:typeof m.dark) => {
    if (inset) {
      box(f,0,y+height,depth+projection,width,h,projection+.245,mat);
      return;
    }
    if(!corner) {
      box(f,0,y+height,depth+projection,width,h,projection+.245,mat);
      return;
    }
    // Miter the eleven different projections on the actual corner angle.
    // A right-angle return here would expose the square ends of the stones.
    const {side,facing}=corner;
    const turn=(out:number):Plan=>{
      const p=planPoint(f,side*width/2), q=planPoint(f,side*width/2,1);
      const r=planPoint(facing,-side*4.353/2,1);
      const a=[q[0]-p[0],q[1]-p[1]], b=[r[0]-p[0],r[1]-p[1]];
      const d=out/(1+a[0]*b[0]+a[1]*b[1]);
      const join:Point=[p[0]+(a[0]+b[0])*d,p[1]+(a[1]+b[1])*d];
      return [planPoint(f,-side*width/2,out),join,planPoint(facing,side*4.353/2,out)];
    };
    k.floor(turn(projection).concat(turn(-.245).reverse()),y+h/2,h,mat);
  };
  band(27.873,.367,.083,m.trim);
  band(28.088,.106,.152,m.edge);
  band(28.284,.302,.163,m.sandstone);
  band(28.472,.091,.231,m.trim);
  band(28.648,.291,.194,m.cove);
  band(28.868,.157,.665,m.trim);
  band(29.097,.326,.752,m.sandstone);
  band(29.295,.071,.789,m.edge);
  band(29.424,.201,.821,m.sandstone);
  band(29.616,.221,.918,m.trim);
  band(29.795,.151,.986,m.edge);
  const n=Math.round(width/.579);
  for(let i=0;i<n;i++){
    const x=((i+.5)/n-.5)*width;
    box(f,x,28.681+height,depth+.703,.259,.254,.568,m.trim);
    box(f,x,28.556+height,depth+.639,.197,.069,.345,m.sandstone);
  }
  const count=Math.round(width/.203);
  for(let i=0;i<count;i++){
    const x=((i+.5)/count-.5)*width;
    box(f,x,27.999+height,depth+.215,.128,.152,.181,m.trim);
    k.oval(f,x,28.284+height,depth+.172,.073,.107,.047,m.edge,0,6,3);
  }
}

function flank(k: NewsKit, f: Face, width: number, end: number) {
  const {box, flat, cut, sill, m, rail}=k;
  const start = end?4.353:0;
  const length=width-start, offset=-end*start/2;
  const rear=shift(f,offset);
  const corner=shift(f,end*length/2);
  // Window spacings on the south return follow the pairs under the long
  // balconies. The number of bays in the hidden western half is estimated.
  const n=end?15:5;
  const pitch=(length-.49)/n;
  const row=(i:number,y:number,h:number,lo:number) => {
    const upper=i===6, small=i===5;
    const base=upper||small?m.dark:i<0?m.sandstone:m.wall;
    const z=end?-.133:-.035;
    const joint = small ? 27.85 : i===0 ? 9.713 : lo;
    if (joint>lo) flat(rear,0,(lo+joint)*.5,z,length,joint-lo,small?m.wall:m.sandstone);
    flat(rear,0,(joint+y)*.5,z,length,y-joint,base);
    let left=-length/2;
    for(let j=0;j<n;j++){
      const bay=end===1?n-1-j:j;
      const x=(j-(n-1)/2)*pitch;
      const opens=!(i<0 && (bay%6===2 || bay%6===3));
      if(!opens) continue;
      const w=upper?1.395:small?1.41:bay%5===2?1.54:1.12;
      const dx=x-.5*w;
      flat(rear,(dx+left)/2,y+h/2,z,dx-left,h,base);
      const pick=(11*bay+7*i+17+end*3)%13;
      cut(rear,x,y+h/2,z,w,h,.114,m.cove);
      flat(rear,x,y+h/2,z-.111,w,h,m.glazing[pick<2?3:pick%3]);
      flat(rear,x,y+h/2,z-.09,.051,h,m.metal);
      flat(rear,x,y+h*.732,z-.083,w,.051,m.metal);
      if(!small) {
        flat(rear,x,y+h-.033,z-.091,w,.066,m.metal);
        sill(rear,x,y+.005,z,w+.171,.081,.073,m.trim);
      }
      left=x+w/2;
    }
    flat(rear,(left+length/2)/2,y+h/2,z,length/2-left,h,base);
  };
  let base=-.245;
  for(const [i,y,h] of [[-2,1.121,3.044],[-1,6.383,1.473],...offices.map((y,i)=>[i,y,i===4?1.7:2.03]),
    [5,30.019,.918],[6,31.664,2.385]]){
    row(i,y,h,base);
    base=y+h;
  }
  flat(rear,0,(base+35.723)/2,end?-.133:-.035,length,35.723-base,m.dark);
  // Corner closure, rain pipes and a less elaborate string course around
  // the office and service elevations.
  for(const dir of both) {
    box(rear,dir*(length/2-.106),17.616,.027,.262,36.044,.367,m.sandstone);
    box(rear,dir*(length/2-.235),17.433,.136,.067,34.832,.171,m.cove);
  }
  for(const [level,h,out] of [[9.487,.281,.133],[9.701,.126,.215],[27.769,.164,.084],
    [28.084,.336,.131],[28.441,.349,.264],[28.703,.135,.365],[29.797,.183,.322],
    [34.68,.132,.066],[35.014,.423,.211],[35.369,.186,.309],[35.668,.134,.327]]){
    box(rear,0,level,out,length+.246,h,out+.245,m.sandstone);
  }
  if(!end) {
    box(rear,0,.308,.066,length,.798,.261,m.sandstone);
    box(rear,0,.73,.093,length,.079,.277,m.trim);
    return;
  }
  box(rear,0,.311,.067,length,.792,.261,m.sandstone);
  box(rear,0,.726,.082,length,.074,.277,m.trim);
  for(const j of [0,2,4]){
    const x=end*((n-2)/2-j)*pitch;
    const w=pitch+1.784;
    if(j===2) {
      const u=x+end*(pitch+.084);
      box(rear,u,32.131,.218,.106,6.242,.174,m.trim);
      k.rod(rear,[u,35.248,.161],[u+.755*end,35.93,-.269],.096,m.trim);
    }
    box(rear,x,31.413,1.032,w,.227,1.205,m.dark);
    box(rear,x,31.547,1.077,w+.041,.071,1.148,m.trim);
    rail(rear,x,31.561,1.005,w,.9,true);
    for(const sign of both) {
      const u=x+sign*(w/2-.028);
      k.rod(rear,[u,32.47,-.134],[u,32.47,1.005],.046,m.iron);
      for (const v of span(7)) box(rear,u,32.036,v*.147,.029,.815,.033,m.metal);
      box(rear,x+sign*1.593,31.216,.65,.29,.239,.818,m.cove);
    }
  }
  const cornerX=length*.5*end;
  for(const side of both) {
    atlant(k,shift(corner,side*1.566,.012),end*side,-end);
    box(f,cornerX+side*1.578,18.665,.029,1.206,18.572,.26,m.wall);
  }
  streetCornice(k,corner,start,false);
  // Continue the rusticated base around the corner. The side lights sit
  // high in the stonework and line up with the street-facing fanlights.
  box(corner,-end*.096,4.97,-.234,start-.224,10.406,.113,m.sandstone);
  for(let j=0;j<17;j++) {
    const y=.821+.494*j;
    const split=j>11 && j<=14;
    const w=split?(start-1.429)/2:start;
    for(const x of split?[-(start-w)/2,(start-w)/2]:[0]){
      box(corner,x,y,-.011,w,.491,.304,m.sandstone);
      box(corner,x,y,.051,w-.015,.35,.074,m.block);
    }
  }
  box(corner,-end*.036,.168,.04,start-.072,.808,.362,m.sandstone);
  flat(corner,0,7.243,-.16,1.431,1.55,m.glazing[0]);
  box(corner,0,7.243,-.11,.065,1.53,.096,m.metal);
  box(corner,0,7.592,-.098,1.444,.053,.107,m.metal);
  box(corner,0,9.376,.078,start,.632,.407,m.sandstone);
  box(corner,0,9.748,.181,start,.179,.479,m.trim);
  let low=9.765;
  for (const [i,y] of offices.entries()) {
    const h=i===4?1.66:2.118;
    const startY=i===4?24.87:y;
    flat(corner,0,(low+startY)/2,.011,1.985,startY-low,m.wall);
    for (const dir of both) {
      flat(corner,dir*.846,startY+h/2,.011,.297,h,m.wall);
      flat(corner,dir*.105,startY+h/2,-.106,.024,h,m.metal);
    }
    cut(corner,0,startY+h/2,.011,1.396,h,.14,m.cove);
    flat(corner,0,startY+h/2,-.128,1.396,h,m.glazing[i%3]);
    flat(corner,0,startY+h*.663,-.084,1.395,.066,m.metal);
    flat(corner,0,startY+h/2,-.096,.063,h,m.metal);
    sill(corner,0,startY+.013,.011,1.731,.119,.126,m.trim);
    low=startY+h;
  }
  flat(corner,0,(low+28.18)/2,.011,1.985,28.18-low,m.wall);
  box(corner,0,24.113,.127,2.079,.126,.198,m.trim);
}

export function newsBuilding(lots: Lot, material: MaterialFactory, font: Font) {
  const k=newsKit(lots,material,font);
  const {g,group,m,east,ends,half,floor}=k;
  const corners: Plan = [planPoint(east,-half),planPoint(east,half),
    planPoint(ends[2].face,-ends[2].width/2),planPoint(ends[2].face,ends[2].width/2)];
  const middle = between(corners[0],corners[2],.5);
  // The caps seal the skew lot. The open gallery sits behind the east wall.
  floor(corners.map(p=>between(p,middle,.008)),.018,.284,m.deck);
  // Back the window apertures without carrying the roof slab through the
  // 2.74 m deep gallery or the 1.33 m deep entry stairs.
  const core = (inset: number) => corners.map((p,i)=>between(p,middle,i<2?inset:.063));
  // Retain the complete backing behind the offices. Leave a notch only
  // in the lower east end for the entrance, the hall and its shallow dome.
  const base = core(.07), cap = 5.98;
  floor([base[0],between(base[0],base[1],.012),planPoint(east,-8.08,-12.80),
    planPoint(east,5.64,-12.80),between(base[0],base[1],.86),...base.slice(1)],
    cap,cap+.141,m.recess);
  floor(base,29.543,29.543-cap,m.recess);
  floor(core(.119),35.269,5.573,m.recess);
  floor(corners.map(p=>between(p,middle,.014)),29.755,.317,m.cove);
  floor(corners.map(p=>between(p,middle,.013)),35.501,.291,m.deck);
  const wing=half-4.012;
  streetCornice(k,east,8.052,true,-.392);
  for(const {face,width,end} of ends) if(end) {
    const side=-end, x=side*(4.012+half)/2;
    const facing=shift(face,end*(width-4.353)/2);
    streetCornice(k,shift(east,x),wing,false,0,{side,facing});
  }
  riverElevation(k);
  for(const {face,width,end} of ends) flank(k,face,width,end);
  newsPortico(k);
  newsAttic(k);
  g.group.userData.osmIds = ['way/1196704497'];
  g.group.userData.signTexts = ['AIA', signs.bundAia, signs.bundAiaBuildingCarving, '17'];
  return group();
}
