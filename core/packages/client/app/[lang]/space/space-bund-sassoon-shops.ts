import type { Face, Point } from './space-shanghai-block';
import { offset, pi, sides, type Sassoon } from './space-bund-sassoon-kit';
import { spacing } from './space-bund-sassoon-nanjing';

// The pilaster rhythm continues through all three entrances. Between them
// curtain-backed windows alternate with the public displays and cafe panes.
function shop(k:Sassoon, f:Face, width:number, kind:'curtain'|'salon'|'display'|'blind') {
  const { box, pane, rim, cut, shade, base, edgeStone, drape, iron, patina, dark, copper }=k;
  const w=width-.93;
  box(f,0,8.011,.298,width+.011,1.135,.694,k.stone);
  box(f,0,7.369,.433,w+.419,.257,.566,cut);
  box(f,0,-.053,.292,width-.014,.834,.746,base);
  box(f,0,.369,.514,w+.277,.068,.43,edgeStone);
  for (const s of sides) {
    k.jamb(f,s*(width/2-.232),.352,7.44,.471,-.028,.652,cut);
    box(f,s*(w/2+.074),3.88,.543,.145,6.981,.348,edgeStone);
    box(f,s*(w/2-.031),3.804,.495,.084,6.821,.219,iron);
  }
  // Recessed transom, cast fascias, and the louvred strip below each fascia.
  box(f,0,5.104,.416,w+.05,1.795,.145,iron);
  rim(f,0,5.473,.508,w-.201,.812,.035,.036,patina);
  for(const side of sides) {
    const x=side*(w/2-.28);
    for(let j=0;j<3;j++) {
      const y=5.25+j*.198;
      k.relief(f,[[x-.063,y],[x,y+.084],[x+.063,y],[x,y-.084]],.491,.025,patina);
    }
  }
  for(let j=0;j<6;j++) pane(f,0,4.339+j*.102,.497,w-.164,.029,patina);
  for(const s of sides) box(f,s*w/6,4.606,.498,.047,.751,.044,iron);
  for(const y of [4.186,4.992,5.966,7.169]) box(f,0,y,.492,w,.078,.174,iron);
  for(let j=0;j<5;j++){
    const x=(j-2)*w/5;
    pane(f,x,6.563,.424,w/5-.012,1.202,j===0&&kind==='blind'?k.unlit:drape);
    pane(f,x,6.966,.449,w/5,.039,iron);
    for(const s of sides) pane(f,x+s*w*.078,6.558,.466,.024,1.099,patina);
    if(j) k.jamb(f,x-w/10,5.971,7.159,.079,.416,.544,iron);
  }
  const face=kind==='display'?k.display:kind==='salon'?k.bedroom:kind==='blind'?k.unlit:drape;
  // Separate transparent front pane, sill and back surface. Keep the limited
  // display depth outside the existing occupied ground floor.
  for (let j=0;j<3;j++) {
    const x=(j-1)*w/3;
    pane(f,x,2.271,.062,w/3,3.783,face);
    if(kind==='curtain') {
      for (let l=0;l<9;l++) {
        const u=x+w/3*(l-4)/9;
        pane(f,u,2.28,.078,.036+(l%3)*.009,3.71,l%4===0?base:shade);
      }
    } else if(kind==='display') {
      const y=1.687+(j%2)*.113;
      box(f,x,y,.113,w*.235,1.699,.059,dark);
      pane(f,x,y,.15,w*.214,1.598,k.drape);
      box(f,x,y-.893,.264,w*.257,.136,.319,patina);
      for (const s of sides) box(f,x+s*w*.107,y+.094,.215,.016,1.627,.028,copper);
      box(f,x,3.996,.211,.885,.059,.118,k.opal);
    } else if(kind==='salon') {
      // Slim curls on the glass echo the etched panels in the 2025 view.
      for(const s of sides) {
        const u=x+s*.274;
        const curl: Point[]=[];
        for(let n=0;n<17;n++) {
          const a=n*.453,r=.268-.012*n;
          curl.push([u+s*r*Math.cos(a),3.592+r*.617*Math.sin(a)]);
        }
        const inner=curl.map(([a,b]):Point=>[u+(a-u)*.866,3.592+(b-3.592)*.863]);
        k.relief(f,[...curl,...inner.reverse()],.457,0,k.ivory);
      }
      box(f,x,2.066,.131,.091,3.21,.082,patina);
      box(f,x,1.229,.184,w/3-.046,.061,.083,copper);
    }
    if(j) k.jamb(f,x-w/6,.383,4.169,.052,.371,.481,iron);
    pane(f,x,2.271,.451,w/3-.012,3.821,k.clear);
  }
  box(f,0,4.06,.478,w-.082,.207,.124,iron);
  box(f,0,.467,.383,w-.077,.124,.197,patina);
}

// Four tall round-headed windows occupy the eastern stretch of Nanjing Road.
// These belong to the lower commercial floor, not to the room grid above it.
export function bankArch(k:Sassoon,f:Face,width:number) {
  const { relief, box, pane, ring, rim, arc, bar, stone, cut, patina, iron } = k;
  const r=2.407,y=5.32;
  relief(f,[[-width/2,8.584],[width/2,8.584],[width/2,.521],[r,.521],
    ...arc(0,y,r,26),[-r,.521],[-width/2,.521]],-.015,.657,stone);
  ring(f,0,y,.621,r,.202,.084,cut,26);
  box(f,0,.033,.296,width-.011,1.024,.713,cut);
  box(f,0,.489,.532,r*2+.245,.135,.39,k.edgeStone);
  for(const s of sides) box(f,s*(r+.099),2.913,.657,.202,4.809,.101,cut);
  relief(f,arc(0,y,r+.01,24),.422,0,k.unlit);
  for(const radius of [.654,1.342,2.14]) ring(f,0,y,.458,radius,.049,radius>2?.051:0,iron,18);
  for(let j=1;j<8;j++) {
    const c=Math.cos(j*pi/8),s=Math.sin(j*pi/8);
    bar(f,[.658*c,y+.658*s,.455],[2.359*c,y+2.359*s,.455],.051,iron);
  }
  box(f,0,4.685,.401,2*r+.041,1.361,.223,iron);
  rim(f,0,4.69,.517,4.535,1.161,.055,.041,patina);
  for (const s of sides) {
    rim(f,s*1.876,4.7,.535,.389,.933,.052,.028,patina);
    pane(f,s*1.875,4.715,.56,.113,.297,k.copper);
  }
  rim(f,0,4.705,.538,2.999,.943,.029,.03,patina);
  for(let j=-2;j<=2;j++){
    const x=j*.892;
    pane(f,x,2.272,.133,.887,3.52,j===0?k.drape:k.unlit);
    pane(f,x,.994,.17,.719,.75,k.drape);
    pane(f,x,2.291,.468,.881,3.467,k.clear);
    if(j!==2) box(f,x+.446,2.265,.449,.077,3.519,.113,iron);
  }
  for(const s of sides) box(f,s*2.296,2.276,.394,.218,3.535,.232,iron);
  for(const b of [.594,1.424,2.836,3.955]) box(f,0,b,.469,4.655,.064,.117,iron);
}

export function stonePortal(k:Sassoon,f:Face,w:number,corner?:'south'|'north') {
  const { box, pane, rim, bar, cut, edgeStone, shade, iron, patina, copper }=k;
  const slot=Math.min(2.376,w*.64);
  box(f,0,6.258,.285,w-.003,4.649,.598,k.stone);
  box(f,0,-.184,.314,w-.011,.558,.721,shade);
  box(f,0,2.067,.055,slot,4.078,.09,k.dark);
  for (const s of sides) {
    box(f,s*(w+slot)/4,1.983,.314,(w-slot)/2,4.019,.639,cut);
    box(f,s*(slot+.187)/2,2.142,.483,.137,4.125,.383,edgeStone);
    box(f,s*slot*.204,2.01,.173,slot*.387,3.719,.115,k.unlit);
    rim(f,s*slot*.204,2.01,.225,slot*.407,3.814,.061,.105,iron);
    box(f,s*.116,1.47,.323,.036,.512,.126,copper);
    if(corner) {
      const u=s*slot*.204;
      for(const [b,h] of [[.982,1.438],[2.279,.991],[3.377,.568]]) {
        rim(f,u,b,.294,.694,h,.036,.055,patina);
        const a=h*.284;
        k.relief(f,[[u-.257,b],[u,b+a],[u+.257,b],[u,b-a]],.308,0,patina);
        k.relief(f,[[u-.19,b],[u,b+a*.74],[u+.19,b],[u,b-a*.74]],.318,0,iron);
      }
      for(let j=0;j<10;j++) box(f,s*(slot+.171)/2,.401+j*.356,.679,.121,.228,.11,cut);
      box(f,s*slot*.204,2.86,.239,slot*.419,.193,.173,iron);
    } else {
      box(f,s*.497,6.462,.609,.661,1.631,.095,shade);
      pane(f,s*.497,6.462,.663,.509,1.542,k.unlit);
      box(f,s*.497,6.995,.686,.511,.049,.094,iron);
      bar(f,[s*(slot+.488)/2,2.862,.516],[s*(slot+.488)/2,2.862,.802],.052,patina);
      box(f,s*(slot+.488)/2,2.902,.81,.097,.256,.12,iron);
    }
  }
  if(corner) {
    // Both chamfered doors have a single square opening above the sign.
    // On the Nanjing corner it is covered by horizontal dark louvres.
    box(f,0,6.452,.593,2.26,1.911,.102,iron);
    rim(f,0,6.452,.662,2.253,1.923,.061,.055,patina);
    if(corner==='south') {
      for(let j=0;j<24;j++) pane(f,0,5.591+.075*j,.661,2.139,.031,patina);
      k.script(f,'FANCL',[0,4.807,.639],1.619,.431,k.ivory,.061);
    } else {
      for(let j=-3;j<=3;j++) pane(f,.317*j,6.452,.651,.289,1.788,k.unlit);
      k.script(f,'华祥苑',[0,6.459,.659],1.444,.386,k.gold);
    }
  }
  box(f,0,5.394,.563,slot+.662,.18,.47,edgeStone);
  box(f,0,4.804,.586,slot+.176,.864,.126,shade);
  box(f,0,4.225,.592,slot+.479,.21,.384,edgeStone);
  for (let i=-6;i<=6;i++) box(f,i*.178,4.072,.608,.111,.167,.188,cut);
}

export function nanjingShops(k:Sassoon) {
  const { south, corner, northCorner, box }=k;
  const w=(spacing-7.8)/3;
  for (const side of sides) {
    const kinds=side===1 ? ['curtain','salon','salon'] as const : ['curtain','display','blind'] as const;
    kinds.forEach((kind,i)=>shop(k,offset(south,side*(3.9+(i+.5)*w)),w,kind));
  }
  for(let i=0;i<3;i++) shop(k,offset(south,-31.9-(i+.5)*w),w,i===0?'blind':i===1?'display':'curtain');
  stonePortal(k,offset(south,-55.96),7.73);
  shop(k,offset(south,31.9+w/2),w,'salon');
  stonePortal(k,offset(south,40.83),4.394);
  for(let i=0;i<4;i++) bankArch(k,offset(south,43.027+(i+.5)*7.619),7.619);
  // The original eastern window reveals protrude beyond the footprint.
  // Shorten the SE chamfer on its east end so the full arch remains clear.
  for (const [f,d,key] of [[offset(corner,-.55),4.45,'south'],[northCorner,8.346,'north']] as const) {
    stonePortal(k,f,d,key);
    box(f,0,8.777,.279,d+.023,.572,.807,k.cut);
    box(f,0,9.116,.375,d+.063,.159,.841,k.edgeStone);
  }
}
