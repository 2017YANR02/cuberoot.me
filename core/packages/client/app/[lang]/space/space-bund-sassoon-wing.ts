import { localFace, ribbon, type Face, type Point } from './space-shanghai-block';
import { bundFlag } from './space-bund-flag';
import { offset, pi, sides, type Sassoon } from './space-bund-sassoon-kit';
import { spacing } from './space-bund-sassoon-nanjing';

// Disc and flanking wings from the restored stone frieze. Individual
// shadows come from the projecting boss and the lip above the carving.
function roundels(k:Sassoon,f:Face,w:number,y:number,d:number,pitch:number) {
  const {box,relief,arc,pane,shade,cut,edgeStone}=k;
  const n=Math.max(1,Math.round(w/pitch)),p=w/n;
  box(f,0,y,d-.092,w,.478,.188,cut);
  box(f,0,y-.246,d-.013,w,.073,.15,shade);
  box(f,0,y+.259,d+.016,w,.095,.189,edgeStone);
  for(let i=0;i<n;i++) {
    const x=(i-(n-1)/2)*p;
    const shield=i%4===3;
    const outline:Point[]=shield?[[x-.155,y-.114],[x,y-.197],[x+.155,y-.114],[x+.169,y+.19],[x-.169,y+.19]]
      :arc(x,y,.186,8,0,2*pi).slice(0,-1);
    const front=d+(shield?.082:.061);
    relief(f,outline,front,0,edgeStone);
    const section=(z:number)=>[...outline,outline[0]].map(([a,b])=>f(a,b,z));
    ribbon(k.g,section(front),section(d-.003),edgeStone);
    for(const s of sides) {
      const a=x+s*.172,b=x+s*(p*.5-.055);
      relief(f,[[a,y+.102],[b,y+.102],[b,y+.044],[a,y-.126]],d+.009,0,shade);
      pane(f,b,y,.022+d,.051,.336,cut);
    }
  }
}

function attic(k:Sassoon, f:Face, w:number, tower:boolean) {
  const { box,pane,edgeStone,shade,stone,cut,iron,patina }=k;
  const y=tower?41.066:36.972;
  if (tower) {
    box(f,0,39.753,-2.686,w,3.91,6.618,stone);
    box(f,0,38.036,.617,w+.201,.316,.483,edgeStone);
    pane(f,0,39.128,.634,3.955,1.596,iron);
    const slot:Point[]=[[-1.777,38.372],[1.777,38.372],[1.777,39.427],[1.369,39.795],
      [-1.369,39.795],[-1.777,39.427]];
    k.relief(f,slot,.636,.076,patina);
    for(let j=-5;j<=5;j++) {
      const h=Math.abs(j)===5?.903:1.255;
      box(f,j*.286,38.452+h/2,.724,.214,h,.045,k.dark);
    }
    for(const b of [38.622,39.109,39.508]) box(f,0,b,.761,3.179,.041,.061,patina);
    box(f,0,41.669,-2.651,w+.276,.285,6.892,cut);
    box(f,0,41.829,-2.664,w+.446,.093,7.097,edgeStone);
    for(const s of sides) {
      box(f,s*(w/2-.115),39.249,-2.568,.369,2.356,6.638,cut);
      box(f,s*w/2,40.845,-2.636,.263,.259,6.837,shade);
    }
  }
  box(f,0,y,.543,w+.029,1.577,.383,stone);
  for (const [dy,h,d] of [[-.691,.083,.74],[-.553,.11,.796],[.433,.13,.832],[.675,.356,.742]])
    box(f,0,y+dy,d-.128,w+.047,h,.336,dy<0?shade:edgeStone);
  const count=Math.round(w/.681);
  for(let i=0;i<count;i++) {
    const x=((i+.5)/count-.5)*w;
    k.jamb(f,x,y-.516,y+.419,.248,.667,.835,i%7===0?shade:cut);
    pane(f,x,y+.107,.844,.163,.509,shade);
    pane(f,x,y+.169,.851,.09,.355,edgeStone);
  }
}

// Nine narrow window axes between the three taller bays. Six main room
// storeys, a lowered top course and the screened openings on the parapets
// reproduce the different heights of the 2025 south elevation.
function windowRun(k:Sassoon,f:Face,w:number,n:number,tower=false,corner=false) {
  const { box,pane,stone,shade,cut,iron,patina,edgeStone,bedroom,unlit,drape }=k;
  const strip=tower?4.77:corner?3.39:w;
  const pitch=strip/n,gap=tower?1.033:corner?1.102:1.127;
  const front=tower?.892:.782, recess=tower?.515:.477;
  const pier=pitch-gap;
  box(f,0,23.372,.112,w-.013,28.719,.423,stone);
  const finish=tower?cut:stone;
  // Horizontal belt at Y=11.2 on the source shell is behind the reveals.
  // Each horizontal spandrel runs behind the piers, so neighbouring
  // openings share the same lower and upper return surfaces.
  for(let row=0;row<6;row++)
    box(f,0,12.284+row*4,recess+.027,strip-.019,1.82,.138,shade);
  for(let j=0;j<=n;j++) {
    const x=(j-n/2)*pitch;
    const bw=(j===0||j===n)?(w-strip+pier)/2:pier;
    const u=j===0?-w/2+bw/2:j===n?w/2-bw/2:x;
    k.jamb(f,u,9.066,36.679,bw+.003,.294,front,finish);
  }
  for (let j=0;j<n;j++) {
    const x=(j-(n-1)/2)*pitch;
    for(let row=0;row<7;row++) {
      const top=row===6, h=top?1.794:2.198, y=top?34.383:10.284+row*4;
      const [east,,south]=f(x,y);
      const seed=Math.sin(east*12.9898+south*78.233+row*4.115)*43758.5453;
      const t=seed-Math.floor(seed);
      const light=t<.242?bedroom:t>.937?drape:unlit;
      // A single complete glass sheet behind each mullion. Layering a second
      // full sheet a few millimetres in front shimmers from across the river.
      pane(f,x,y,recess,gap+.037,h+.057,light);
      pane(f,x,y+.263*h,recess+.073,gap-.02,.056,iron);
      pane(f,x,y-.124*h,recess+.069,.047,h*.764,patina);
      if(top) continue;
      const b=y+2;
      if (row===5 && !tower) continue;
      box(f,x,b+.016,recess+.115,gap-.158,1.535,.097,cut);
      pane(f,x+.295*gap,b,recess+.197,.031,1.43,shade);
      pane(f,x-.295*gap,b,recess+.195,.031,1.43,edgeStone);
    }
  }
  if(!tower) {
    box(f,0,32.69,.508,w-.009,1.46,.338,stone);
    box(f,0,33.261,.556,w+.02,.349,.476,cut);
    box(f,0,33.421,.652,w+.026,.091,.334,edgeStone);
  } else {
    // Long jambs run uninterrupted over the top-floor belt.
    for(const s of sides) {
      box(f,s*3.723,22.933,.681,.341,27.751,.383,stone);
      box(f,s*2.523,22.656,.689,.227,26.985,.33,cut);
    }
    box(f,0,35.561,.581,w-.076,.556,.414,cut);
    box(f,0,37.012,.604,w-.02,2.46,.427,stone);
    box(f,0,37.933,.626,w+.108,.139,.589,edgeStone);
  }
  box(f,0,35.807,.529,w-.025,.82,.343,stone);
  attic(k,f,w,tower);
}

function parapetMast(k:Sassoon,upper:Face,u:number) {
  const f=offset(upper,u);
  k.relief(f,[[-.968,37.77],[.968,37.77],[.576,38.351],[.272,38.616],[-.272,38.616],
    [-.576,38.351]],.254,.636,k.cut);
  k.box(f,0,38.622,.591,.647,.122,.78,k.edgeStone);
  k.box(f,0,38.141,.899,.213,.568,.057,k.shade);
  for(const s of sides) k.box(f,s*.257,38.102,.923,.095,.513,.094,k.edgeStone);
  bundFlag(k.g,k.finish,f(0,38.671,.724),7.678,2.571,.044);
}

// A low stepped roof room and a short iron railing are visible behind the
// cornice between the main entrance bay and the bay to the east.
function terraceRoom(k:Sassoon) {
  const f=offset(k.south,14.06,-1.27);
  const { box,pane,iron,stone,cut,edgeStone }=k;
  k.relief(f,[[-3.635,37.612],[3.635,37.612],[3.635,38.788],[2.781,39.512],
    [-2.781,39.512],[-3.635,38.788]],-4.372,4.367,stone);
  box(f,0,39.482,-2.195,5.537,.118,4.519,cut);
  box(f,0,38.245,.012,1.861,1.028,.071,k.shade);
  for(let j=-1;j<=1;j++) pane(f,j*.568,38.237,.061,.524,.963,k.unlit);
  for(const side of sides) {
    box(f,side*1.633,38.73,-.074,.51,2.141,.633,cut);
    box(f,side*1.713,38.764,.257,.133,2.09,.116,edgeStone);
    k.bar(f,[side*2.711,39.43,.019],[side*3.53,38.693,.019],.077,cut);
    box(f,side*3.517,38.207,.021,.073,1.003,.088,cut);
    const rail=offset(f,side*6.842,-2.667);
    box(rail,0,38.194,0,6.771,.942,.497,stone);
    box(rail,0,38.65,0,6.778,.098,.684,edgeStone);
    for(const h of [39.201,39.303]) box(rail,0,h,.012,6.772,.043,.054,iron);
    for(let j=0;j<=8;j++) {
      const u=(j-4)*.823;
      box(rail,u,38.991,0,.041,.604,.061,iron);
      for(const s of sides) pane(rail,u+s*.221,38.971,.037,.024,.583,iron);
    }
  }
}

// The old copper top and upper east facade already have their own lamps,
// railings and reliefs. Finish the three exposed returns at each setback
// against the actual 1.4 m by 2.7 m glazing of the inherited shell.
function terraces(k:Sassoon) {
  const { box,pane,edgeStone,shade,iron,patina }=k;
  for (const [w,d,b,h] of [[30,29,38.5,6],[26,25,44.5,5.5],[23,22,50,8]]) {
    const y=b+h/2;
    for(const [f,width] of [
      [localFace(58,d/2,0),w],[localFace(58,-d/2,pi),w],[localFace(58-w/2,0,pi/2),d],
    ] as const) {
      for (let j=-1.5;j<=1.5;j++) {
        const x=j*5;
        box(f,x,y-1.385,.128,1.756,.143,.39,edgeStone);
        box(f,x,y+1.376,.102,1.581,.13,.224,shade);
        pane(f,x,y,.105,1.407,2.695,Math.abs(j)===1.5?k.bedroom:k.unlit);
        pane(f,x,y-.372,.167,.061,1.96,patina);
        pane(f,x,y+.628,.17,1.435,.101,iron);
        for(const s of sides) pane(f,x+s*.692,y,.17,.073,2.694,iron);
      }
      box(f,0,b+h-.509,.126,width+.334,.126,.395,shade);
      box(f,0,b+h-.375,.221,width+.504,.139,.464,edgeStone);
      // Short vertical supports below the projecting head of the uppermost
      // terrace, in line with the east cornice under the copper roof.
      if (h===8) for(let j=-6;j<=6;j++) {
        box(f,j*1.721,57.37,.16,.27,.531,.417,k.cut);
      }
    }
  }
  for(const s of sides) {
    const u=s*2.993;
    const cross:Face=(x,b,v=0)=>k.east(u-s*v,b,-1.503+s*x);
    k.relief(cross,[[-.04*s,47.106],[.719*s,47.106],[.719*s,46.846],[.464*s,46.669],
      [.416*s,46.444],[.256*s,46.264],[.116*s,45.944],[-.04*s,45.944]],-.193,.386,k.cut);
    for(const [y,d] of [[46.989,.724],[46.606,.461],[46.133,.198]]) {
      box(k.east,u,y,-1.503+d,.48,.128,.152,edgeStone);
    }
  }
}

export function southWing(k:Sassoon) {
  const { south, east, box, cut, shade, edgeStone }=k;
  // Individual entrance bays project through the belt. The eastern shop
  // return is longer than the western infill adjoining the newer extension.
  const span=7.8;
  for(const a of [-spacing,0,spacing]) {
    const f=offset(south,a);
    windowRun(k,f,span,3,true);
    box(f,0,8.87,.503,span,.621,.801,cut);
    box(f,0,8.875,.909,4.441,.341,.038,shade);
    box(f,0,8.875,.927,4.257,.296,.021,cut);
    for(const s of sides) roundels(k,offset(f,3.076*s),1.651,8.877,.922,1.262);
    box(f,0,9.165,.632,span+.061,.092,.722,edgeStone);
  }
  for(const a of [-14,14]) {
    const f=offset(south,a);
    windowRun(k,f,spacing-span,9);
    roundels(k,f,spacing-span,8.877,.694,1.159);
  }
  const runs = [[-59.838,-31.9,12],[31.9,43.027,4],[43.027,73.5,12]];
  for(const [a,b,n] of runs) {
    const f=offset(south,(a+b)/2);
    windowRun(k,f,b-a,n);
    roundels(k,f,b-a,8.877,.699,1.147);
  }
  // The cornice of the old square river frontage was trimmed to 46 cm
  // outside each chamfer. Its upper walls still extend further at the
  // north edge, so the two sets of reveals need different offsets.
  for(const [side,chamfer,upper,w,lip,end] of [
    [-1,offset(k.corner,-.55),offset(k.corner,-.711,.23),4.288,4.45,10.443],
    [1,k.northCorner,offset(k.northCorner,.17,.633),7.704,8.364,10.861],
  ] as const) {
    windowRun(k,upper,w,2,false,true);
    parapetMast(k,upper,side<0?0:1.397);
    box(upper,0,9.024,.179,w,.286,1.171,cut);
    box(upper,0,9.134,.594,w+.03,.093,.534,edgeStone);
    roundels(k,chamfer,lip,8.864,.746,1.066);
    // Split the retained, relatively short river stringcourse on either
    // side of the new shield instead of running behind the raised lettering.
    const fascia=offset(east,side*(end+3)/2);
    roundels(k,fascia,end-3,8.481,.251,1.137);
    box(fascia,0,8.717,.152,end-2.996,.073,.481,edgeStone);
  }
  terraceRoom(k);
  terraces(k);
}
