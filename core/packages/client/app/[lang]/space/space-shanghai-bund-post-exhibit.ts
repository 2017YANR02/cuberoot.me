import { planPoint, type Face, type Plan } from './space-shanghai-block';
import { flat, signs, trading, turn, type PostOffice } from './space-shanghai-bund-post-kit';

function museumModel(k: PostOffice) {
  const {box,m,sheet,disc,lathe,print,lamps}=k;
  const f=turn(flat,-24.082,-50.77,-.491);
  box(f,0,trading+.434,0,4.186,.892,3.121,m.nero);
  box(f,0,trading+.929,0,4.344,.113,3.206,m.ochre);
  box(f,0,trading+.989,0,4.168,.059,3.086,m.white);
  box(f,0,trading+1.907,0,4.172,1.811,3.117,m.glass);
  for(const s of signs) {
    box(f,0,trading+2.821,s*1.57,4.224,.041,.039,m.metal);
    box(f,s*2.079,trading+2.821,0,.044,.038,3.102,m.metal);
    for(const t of signs) box(f,s*2.091,trading+1.886,t*1.569,.033,1.838,.038,m.metal);
  }
  const y=trading+1.018;
  for(const s of signs) {
    box(f,0,y+.344,s*.785,3.319,.694,.672,m.marble);
    box(f,0,y+.671,s*.785,3.404,.093,.724,m.white);
    box(f,s*1.338,y+.335,0,.654,.673,1.341,m.marble);
    const longSide=turn(f,0,s*1.126,s===1?0:Math.PI);
    for(let j=0;j<3;j++) sheet(longSide,0,y+.163+j*.191,0,3.109,.137,m.ink);
    for(let j=0;j<7;j++) {
      const side=turn(f,s*1.676,0,-s*Math.PI/2);
      sheet(side,(j-3)*.278,y+.331,0,.183,.484,m.ink);
    }
  }
  for(let i=0;i<12;i++) box(f,-1.589+i*.261,y+.294,1.146,.095,.596,.092,m.light);
  const spire=turn(f,1.483,.974,-.653);
  box(spire,0,y+.559,0,.428,1.124,.497,m.white);
  disc(spire,0,y+.902,.259,.073,.022,m.ink,10);
  for(const s of signs) for(const t of signs) box(spire,s*.135,y+1.28,t*.135,.048,.426,.048,m.light);
  lathe(spire(0,y,0),[[.262,1.445],[.271,1.511],[.137,1.603],[.093,1.717],[.012,1.751]],m.copper,8);
  print(f,'1924',[0,trading+.576,1.571],.664,.178,m.brass);
  lamps.push(f(0,trading+2.617,1));
}

function postalPillars(k: PostOffice,f: Face) {
  const {m,box,sheet,lathe,disc,print,relief}=k;
  box(f,0,trading+.09,0,8.026,.18,1.681,m.nero);
  const base=trading+.18;
  // Distinct exhibition pieces from the gallery photos. The freestanding
  // yellow, pillar red, and blue boxes sit beside a raised red collection box.
  for (const [j,color] of [m.post,m.ochre,m.red,m.cobalt,m.red].entries()) {
    const x=(j-2)*1.489;
    if(j===0||j===2) {
      const head=j===0?1.041:1.124;
      lathe(f(x,base,0),[[.39,0],[.411,.119],[.338,.181],[.337,1.378],[.412,1.425],
        [.406,1.531],[.286,1.626],[.067,1.592*head],[.031,1.678*head]],color,12);
      for(const t of [.266,1.174]) lathe(f(x,base+t,0),[[.341,0],[.35,.013],[.35,.056]],m.brass,12);
      box(f,x,base+1.313,.323,.411,.099,.111,m.nero);
      box(f,x,base+1.37,.359,.426,.029,.122,m.brass);
      if(!j) disc(f,x,base+.841,.334,.136,.046,m.brass,10);
    } else if(j===3) {
      const side=turn(f,x,0,Math.PI/2);
      const hood:Plan=Array.from({length:11},(_,i)=>[.324*Math.cos(i*Math.PI/10),
        base+1.123+.324*Math.sin(i*Math.PI/10)]);
      relief(side,hood,-.38,.76,color);
      box(f,x,base+.67,0,.757,.922,.646,color);
      for(const s of signs)for(const t of signs) box(f,x+s*.35,base+.135,.296*t,.059,.279,.066,color);
      sheet(f,x,base+1.186,.308,.563,.099,m.ink);
      box(f,x,base+1.248,.294,.611,.045,.128,color);
      sheet(f,x,base+.792,.327,.411,.226,m.marble);
      relief(f,[[x-.163,base+.734],[x+.166,base+.847],[x-.057,base+.849]],.333,0,color);
    } else {
      const w=j===1?.847:.775,h=j===1?1.604:.728,y=base+1.604;
      if(j===4) box(f,x,base+.453,0,.172,.912,.168,m.metal);
      box(f,x,y-h/2,0,w,h,.583,color);
      box(f,x,y,0,w+.062,.07,.633,j===1?m.metal:color);
      sheet(f,x,y-.186,.304,w*.71,.086,m.nero);
      box(f,x,y-.137,.355,w*.741,.036,.106,m.brass);
      if(j===1) {
        sheet(f,x,y-.846,.308,.763,.019,m.teak);
        print(f,'Ptt',[x,y-.571,.32],.384,.244,m.cobalt);
      } else sheet(f,x+.077,y-.431,.307,.317,.283,m.marble);
    }
    box(f,x,base+.289,.577,.045,.589,.05,m.metal);
    box(f,x,base+.591,.588,.486,.274,.041,m.ink);
    for(let t=0;t<4;t++) sheet(f,x-.024*(t%2),base+.659-t*.047,.612,.367-.05*(t%2),.017,m.marble);
  }
}

// The 2025 photograph identifies this as a reconstruction. It shows a
// rectangular, textured cast-iron front and a replacement red number plate.
function boxBank(k: PostOffice,f: Face) {
  const {box,m,sheet,print,disc}=k;
  box(f,0,trading+1.582,0,7.861,3.187,.426,m.teak);
  const bank=turn(f,-2.319,.216);
  for(let j=0;j<6;j++) for(let i=0;i<5;i++) {
    const x=(i-2)*.491,y=trading+.565+.414*j;
    sheet(bank,x,y,.009,.476,.391,m.metal);
    sheet(bank,x,y-.056,.015,.139,.057,m.ochre);
    sheet(bank,x-.184,y,.021,.039,.039,m.brass);
  }
  const y=trading+1.618;
  box(f,0,y,.341,1.694,2.373,.309,m.ink);
  box(f,0,y,.504,1.121,.562,.372,m.metal);
  for(const s of signs) {
    box(f,0,y+s*.259,.694,1.085,.019,.028,m.shaft);
    box(f,s*.534,y,.695,.019,.509,.034,m.shaft);
    box(f,.541,y+s*.18,.712,.036,.117,.042,m.metal);
  }
  // Raised knurling behind the escutcheon, lock cylinder, and inset label.
  for(const s of signs) for(let j=-32;j<=32;j++) {
    const u=.022*j, left=Math.max(-.505,u-.24),right=Math.min(.505,u+.24);
    const h=(x: number)=>y+s*(x-u)*.983;
    k.relief(f,[[left,h(left)],[right,h(right)],[right,h(right)+.004],
      [left,h(left)+.004]],s>0?.694:.698,0,m.granite);
  }
  disc(f,-.461,y,.709,.062,.036,m.ink,10);
  disc(f,-.461,y,.733,.046,.016,m.brass,12);
  sheet(f,-.461,y-.017,.742,.009,.021,m.ink);
  disc(f,0,y+.078,.702,.104,.022,m.granite,16);
  disc(f,0,y+.078,.716,.082,0,m.ink,14);
  for(let j=0;j<18;j++) {
    const t=j*Math.PI/9;
    disc(f,.092*Math.cos(t),y+.078+.092*Math.sin(t),.718,.007,0,m.ink,5);
  }
  k.relief(f,[[-.026,y+.051],[-.02,y+.105],[.023,y+.12],[.029,y+.055]],.721,0,m.metal);
  box(f,0,y-.124,.707,.268,.145,.038,m.granite);
  sheet(f,0,y-.124,.729,.237,.112,m.red);
  print(f,'1741',[0,y-.124,.735],.201,.075,m.white);
  box(f,0,y,.736,1.398,1.658,.638,m.glass);
  box(f,0,y+.821,.735,1.429,.054,.658,m.metal);
  box(f,0,y-.817,.735,1.43,.084,.663,m.nero);
  // The adjoining panel shows four staggered facsimiles with red slips.
  box(f,2.332,y,.243,2.618,1.767,.12,m.ink);
  for(let i=0;i<4;i++) {
    const x=1.397+i*.619,h=y+(i%2?.245:-.249);
    sheet(f,x,h,.317,.544,.769,m.white);
    sheet(f,x,h,.322,.518,.747,i===1?m.ochre:m.marble);
    sheet(f,x+.134,h+.139,.326,.153,.412,m.red);
    for(let j=0;j<5;j++) sheet(f,x+.133,h+.285-j*.07,.33,.072,.032,m.ink);
  }
}

function stampCases(k: PostOffice,f: Face) {
  const {box,m,sheet,disc,inlay,relief}=k;
  const paper=(x: number,z: number,w: number,d: number,y: number,mat=m.white) =>
    inlay([planPoint(f,x,z),planPoint(f,x+w,z),planPoint(f,x+w,z+d),planPoint(f,x,z+d)],trading+y,mat);
  const inks=[m.red,m.teak,m.post,m.cobalt,m.aqua];
  for(let j=-2;j<=2;j++) {
    const x=j*3.036;
    box(f,x,trading+1.323,0,2.86,2.672,.294,m.ink);
    sheet(f,x,trading+1.865,.15,2.581,1.203,j%2?m.ochre:m.teak);
    sheet(f,x+.814,trading+1.852,.155,.944,1.194,j%2?m.teak:m.post);
    for(let i=0;i<5;i++) sheet(f,x+.768-(i===4?.083:0),trading+2.007-.075*i,.163,i===4?.489:.655,.024,m.white);
    box(f,x,trading+2.472,.208,2.663,.036,.14,m.lamp);
    for(let i=0;i<3;i++) {
      const u=x-.918+.427*i;
      sheet(f,u,trading+1.873,.167,.374,.527,m.marble);
      const color=inks[(i+j+2)%5];
      sheet(f,u,trading+1.873,.173,.319,.477,color);
      // Small graphic vignettes keep the postage series distinguishable
      // without reproducing stamp artwork or setting miniature strings.
      const y=trading+1.831;
      if(i===0) {
        disc(f,u-.063,y+.133,.18,.053,0,m.ochre,8);
        relief(f,[[u-.142,y-.045],[u-.068,y+.041],[u-.018,y+.013],[u+.052,y+.114],
          [u+.141,y-.045]],.183,0,m.marble);
      } else if(i===1) {
        sheet(f,u,y+.011,.178,.253,.112,m.ochre);
        sheet(f,u+.073,y+.081,.181,.078,.173,m.marble);
        disc(f,u+.073,y+.123,.185,.022,0,m.metal,6);
        for(let a=-2;a<=1;a++) sheet(f,u+a*.042-.013,y+.008,.187,.022,.079,m.teak);
      } else {
        disc(f,u,y+.06,.182,.106,0,m.ochre,10);
        disc(f,u,y+.06,.186,.085,0,color,10);
        for(let a=-1;a<=1;a++) sheet(f,u,y+.06+a*.037,.189,.183,.013,m.white);
      }
      sheet(f,u,trading+1.731,.192,.212,.024,m.white);
      for(const s of signs) for(let r=0;r<5;r++) sheet(f,u+.071*(r-2),trading+1.873+s*.257,
        .178,.027,.022,j%2?m.ochre:m.teak);
    }
    box(f,x,trading+.429,.589,2.34,.838,.723,m.teak);
    box(f,x,trading+.869,.644,2.748,.089,.929,m.nero);
    box(f,x,trading+.929,.643,2.583,.055,.909,m.marble);
    for(let n=0;n<4;n++) {
      const u=x+(n-1.5)*.606;
      box(f,u,trading+.973,.618,.568,.036,.639,n%2?m.ochre:m.teak);
      const color=inks[(j+n+2)%5];
      if(n%2) {
        paper(u-.232,.476,.464,.276,.994);
        paper(u+.129,.49,.074,.092,.998,color);
        for(let i=0;i<3;i++) paper(u-.138,.58+i*.038,.219,.013,.999,m.ink);
      } else {
        paper(u-.189,.36,.378,.506,.995);
        for(let a=0;a<2;a++)for(let b=0;b<3;b++)
          paper(u-.149+a*.156,.399+b*.148,.138,.122,.998,inks[(a+b+j+2)%5]);
      }
    }
    box(f,x,trading+1.052,.644,2.674,.262,.953,m.glass);
  }
}

export function postalGalleries(k: PostOffice) {
  const {box,m,lamps,sheet}=k;
  // Reopened exhibition, Tiantong Road wing upstairs. The north corridor
  // loops around both ends of the free-standing displays.
  box(flat,-37.862,11.079,-50.705,60.326,.478,17.527,m.ink);
  k.inlay([[-68.21,-59.398],[-9.418,-59.398],[-9.418,-42.296],[-68.21,-42.296]],trading+.007,m.granite);
  box(flat,-38.342,8.535,-59.386,60.874,5.095,.529,m.teak);
  box(flat,-68.317,8.58,-50.524,.316,5.127,17.74,m.ink);
  box(flat,-6.13,8.553,-54.539,16.521,5.115,.33,m.ink);
  box(flat,-29.774,8.502,-42.598,26.391,5.192,.357,m.post);
  box(flat,-57.431,8.581,-42.569,22.615,5.139,.319,m.ink);
  box(flat,-24.031,8.06,-56.902,10.215,3.987,.212,m.post);
  k.print(flat,'上海邮政',[ -24.021,8.467,-56.782],4.762,.92,m.ochre);
  for(const s of signs) {
    const z=-50.733+s*4.497;
    box(flat,-39.615,10.771,z,55.582,.176,.087,m.nero);
    for(let i=0;i<13;i++) {
      const x=-13.435-4.286*i;
      box(flat,x,10.604,z,.314,.339,.312,m.ink);
      box(flat,x,10.425,z,.281,.059,.252,m.lamp);
      lamps.push([x,9.738,z]);
    }
  }
  for(let i=0;i<7;i++) {
    const x=-13.02-i*5.962;
    box(flat,x,10.614,-16.762,.211,.095,1.107,m.lamp);
  }
  // A lighted section across the east corridor keeps the route from the
  // stair identifiable without adding signs to the historic masonry.
  for(let i=0;i<6;i++) {
    const z=-18.291-5.537*i;
    box(flat,-4.539,11.212,z,1.146,.205,.243,m.brass);
    box(flat,-4.539,11.092,z,1.085,.061,.201,m.lamp);
    lamps.push([-4.54,10.637,z]);
  }
  // Illuminated archive vitrines on the gallery wall opposite the model.
  for(let i=0;i<3;i++) {
    const f=turn(flat,-20.483-i*7.067,-42.86,Math.PI);
    box(f,0,7.866,0,5.892,2.061,.212,m.teak);
    sheet(f,0,7.91,.112,5.621,1.697,m.ink);
    for(let n=0;n<4;n++) {
      const x=(n-1.5)*1.304;
      sheet(f,x,7.937,.129,1.081,1.399,(n+i)%2?m.ochre:m.white);
      sheet(f,x,8.43,.137,.606,.076,m.teak);
      for(let t=0;t<6;t++) sheet(f,x,8.216-t*.126,.145,.736-(t%3)*.036,.026,m.ink);
      sheet(f,x+.332,7.414,.159,.119,.132,m.red);
    }
    box(f,0,7.928,.176,5.638,1.733,.042,m.glass);
    box(f,0,8.828,.134,5.689,.038,.191,m.lamp);
  }
  museumModel(k);
  const post=turn(flat,-37.268,-55.959);
  box(post,0,trading+1.21,-.811,8.18,2.423,.376,m.teak);
  postalPillars(k,post);
  boxBank(k,turn(flat,-51.088,-54.52));
  stampCases(k,turn(flat,-56.966,-43.872,Math.PI));
  for(let i=0;i<6;i++) {
    const x=-61.68+i*1.112;
    box(flat,x,7.956,-55.117,1.032,3.759,.234,m.ochre);
    for(let n=0;n<7;n++) sheet(flat,x,9.294-n*.346,-54.995,.374,.211,m.teak);
  }
}

