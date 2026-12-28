import { axis, endWall, entry, galleryY, rise, sides, type Stage } from './space-shanghai-mifa-stage-kit';
import { backStart, level } from './space-shanghai-mifa-stage-seats';

const wall = 12.51, soffit = 15.13;
const balcony = 21.54, inner = 8.53;

// Short edge of the room, next to the shipyard cross-aisle. Match the
// mifaHall nib and the 5.44 m level at the open west door without needing
// either module to import its neighbour.
function vestibule(k:Stage) {
  const { m,box,span }=k;
  const left=22.80-axis, right=25.50-axis;
  span(m.plaster,-wall,left,0,soffit,entry-.24,entry);
  span(m.plaster,right,wall,0,soffit,entry-.24,entry);
  span(m.plaster,left,right,2.80,soffit,entry-.24,entry);
  for (const side of sides) {
    const x=side<0 ? left : right;
    box(m.iron,x,1.39,entry-.139,.105,2.78,.268);
    box(m.graphite,x+side*.024,1.31,entry-.865,.106,2.616,1.257);
    for (const h of [.19,2.36]) box(m.iron,x-side*.032,h,entry-.86,.037,.126,1.193);
    box(m.metal,x-side*.061,1.05,entry-1.334,.035,.46,.05);
    box(m.iron,x-side*.063,.149,entry-.862,.04,.146,1.17);
    for(const h of [.29,1.26,2.26]) box(m.metal,x-side*.056,h,entry-.236,.042,.137,.048);
  }
  box(m.iron,(left+right)/2,2.736,entry-.158,right-left+.12,.128,.305);
  box(m.shadow,(left+right)/2,2.993,entry-.312,.654,.238,.152);
  box(m.mark,(left+right)/2,2.993,entry-.393,.497,.118,.013);
  for(const t of [.19,.342]) box(m.metal,(left+right)/2,.005,entry-t,right-left,.01,.028);

  // Fold-away seating stows at the back under the projecting upper tier.
  // The ledge above the stalls carries a run of curtained apertures.
  const rear=28.05;
  span(m.plaster,-9.78,9.78,0,galleryY-.34,rear, rear+.21);
  for (let j=-2;j<=2;j++) {
    box(m.shadow,j*2.09,5.328,rear-.062,2.03,.818,.122);
    for(let i=0;i<10;i++) {
      const s=j*2.09+(i-4.5)*.198;
      box(m.cloth,s,5.326,rear-.15-.016*(i%3),.193,.756,.066);
    }
    box(m.iron,j*2.09,5.787,rear-.139,2.086,.062,.195);
  }
  for (const side of sides) {
    const s=side*8.985;
    box(m.graphite,s,4.481,rear-.089,1.21,2.08,.173);
    box(m.shadow,s,4.517,rear-.193,1.079,1.954,.042);
    box(m.metal,s-side*.38,level(16)+.975,rear-.225,.16,.036,.061);
  }
}

function factoryWalls(k:Stage) {
  const { m,box,span,beam } = k;
  span(m.floor,-wall,wall,-.127,0,endWall,entry);
  span(m.shadow,-wall-.09,wall+.09,soffit,soffit+.185,endWall,entry-.25);
  for(const side of sides) {
    const x=side*wall;
    box(m.plaster,x+side*.078,2.15,(entry+endWall)/2,.156,4.30,entry-endWall);
    box(m.brick,x+side*.078,(soffit+4.30)/2,(entry+endWall)/2,.156,soffit-4.30,entry-endWall);
    box(m.iron,x-side*.012,.072,(entry+endWall)/2,.045,.144,entry-endWall);
    box(m.graphite,x-side*.076,4.285,(entry+endWall)/2,.178,.166,entry-endWall);
    // Paired sound-lock leaves, kept closed on both sides of the stage.
    for(const d of [4.265,15.78,25.84]) {
      box(m.shadow,x-side*.056,1.202,d,.126,2.404,2.20);
      for(const j of sides) {
        box(m.iron,x-side*.126,1.146,d+j*.513,.043,2.28,1.012);
        box(m.metal,x-side*.168,1.067,d+j*.143,.064,.028,.189);
        box(m.graphite,x-side*.152,.133,d+j*.51,.017,.174,.958);
      }
    }
    for(const d of [-10.66,1.17,13.00,24.83]) {
      box(m.pier,x-side*.194,9.72,d,.414,10.81,.56);
      for (const h of [8.18,11.44,13.67]) {
        box(m.graphite,x-side*.254,h,d,.53,.175,.758);
        box(m.pier,x-side*.254,h-.209,d,.469,.24,.685);
      }
      for (const j of sides) {
        beam(m.pier,[x-side*.173,13.96,d+j*.226],[x-side*.173,12.42,d+j*3.95],.136,.208);
      }
    }
    for(const d of [-4.74,7.09,18.92]) {
      box(m.shadow,x-side*.029,9.953,d,.079,1.56,9.821);
      for (const h of [9.086,10.849,14.07]) box(m.graphite,x-side*.102,h,d,.226,.122,11.51);
    }
  }
}

function balconyDeck(k:Stage) {
  const { m,box,span,tube } = k;
  const h=galleryY;
  span(m.floor,-wall,wall,h-.329,h,balcony,entry-.25);
  for(const side of sides) {
    const s=side*inner;
    box(m.floor,side*(inner+wall)/2,h-.165,(3.41+balcony)/2,wall-inner,.33,balcony-3.41);
    // Long galleries with perforated fascia, projecting returns and a
    // handrail above the panel. Rows below look through the open centre.
    box(m.graphite,s,h+.269,(3.41+balcony)/2,.081,1.32,balcony-3.41);
    box(m.iron,s,h+1.055,(3.41+balcony)/2,.055,.048,balcony-3.38);
    box(m.iron,s,h-.378,(3.41+balcony)/2,.138,.078,balcony-3.38);
    box(m.graphite,side*(inner+wall)/2,h+.28,3.42,wall-inner,1.343,.091);
    box(m.iron,side*(inner+wall)/2,h+1.055,3.42,wall-inner,.055,.063);
    for(let i=0;i<=14;i++) {
      const d=3.46+(balcony-3.48)*i/14;
      box(m.iron,s-side*.045,h+.327,d,.06,1.465,.047);
      box(m.iron,side*(wall+inner)/2,h-.421,d,wall-inner,.192,.102);
      if(i<14) {
        const ls=side*(i%2?10.35:8.94);
        box(m.iron,ls,h-.366,d+.65,.198,.082,.195);
        box(m.lens,ls,h-.414,d+.65,.12,.016,.122);
      }
    }
    for (const d of [8.009,20.289]) {
      const x=side*10.18;
      tube(m.graphite,[x,0,d],[x,h-.359,d],.159,12);
      tube(m.iron,[x,.013,d],[x,.161,d],.235,12);
      tube(m.iron,[x,h-.68,d],[x,h-.331,d],.163,12,.292);
    }
    // A shallow return protects the raised portion behind the last row.
    box(m.iron,side*8.379,h+1.38,27.767,.045,.061,1.53);
    for(const d of [27.06,27.77,28.48])box(m.iron,side*8.379,h+1.16,d,.047,.45,.037);
  }
  box(m.graphite,0,h+.269,balcony,inner*2,1.32,.081);
  box(m.iron,0,h+1.055,balcony,inner*2,.048,.055);
  box(m.iron,0,h-.378,balcony,inner*2,.078,.145);
  for(let i=-8;i<=8;i++) {
    box(m.iron,i*1.043,h+.321,balcony-.041,.047,1.465,.061);
    box(m.iron,i*1.043,h-.406,24.78,.077,.157,6.357);
    for(const d of [22.45,24.98,27.06]) {
      box(m.lens,i*1.043,h-.492,d,.068,.022,.173);
    }
  }
  span(m.plaster,-8.583,8.583,h,h+3.473,28.61,28.76);
  for(const x of [-7.46,-4.33,4.33,7.46]) {
    box(m.shadow,x,h+1.996,28.55,1.31,2.058,.125);
    box(m.iron,x,h+1.993,28.479,1.195,1.996,.052);
    box(m.metal,x-.473,h+1.956,28.442,.15,.029,.045);
  }
  // Rear lighting bridge above the upper gallery.
  span(m.iron,-9.05,9.05,11.24,11.464,backStart-.12,28.74);
  box(m.graphite,0,11.87,backStart-.11,18.006,.949,.087);
  for(let i=-8;i<=8;i++) {
    box(m.iron,i*1.096,12.04,backStart-.166,.045,1.435,.055);
    box(m.iron,i*1.096,11.17,25.71,.114,.15,5.96);
    if(i%2===0)box(m.lens,i*1.096,11.081,24.1,.076,.032,.141);
  }
  for(const h0 of [12.48,12.741]) box(m.iron,0,h0,backStart-.166,17.58,.052,.047);
}

export function house(k:Stage) {
  factoryWalls(k);
  balconyDeck(k);
  vestibule(k);
  const { m,span }=k;
  // No false show-window behind the proscenium. The lower edge sits just
  // below the lifted deck. Existing SH1862 jambs continue through the brick.
  for(const side of sides) {
    const s=side*(wall+5.70)/2;
    k.box(m.graphite,s,soffit/2,endWall+.089,wall-5.7,soffit,.17);
  }
  span(m.shadow,-5.7,5.7,5.91,soffit,endWall+.004,endWall+.175);
  span(m.iron,-5.7,5.7,0,rise-.018,endWall+.004,endWall+.175);
}
