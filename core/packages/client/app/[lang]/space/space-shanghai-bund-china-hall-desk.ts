import * as THREE from 'three';
import { localFace, onFace, type Face } from './space-shanghai-block';
import { at, pair, row, side, type Hall, type Surface } from './space-shanghai-bund-china-hall-kit';
import { chair, cushion, screen } from './space-shanghai-bund-china-hall-furnishings';

const hub=-5.782;
const axis=31.18;
const a=3.235;
const b=6.127;

// The modern walnut canopy is elliptical in plan. A continuous illuminated
// strip runs below the bent fascia, while the black piers pass through it.
function canopy(k:Hall) {
  const {m,g,box,quad}=k;
  const count=48;
  const rim=(i:number,y:number,shift:number)=>{
    const theta=i*2*Math.PI/count;
    return at(hub+(a+shift)*Math.sin(theta),y,axis-(b+shift)*Math.cos(theta));
  };
  const lid=(y:number,up:boolean,mat:Surface)=>{
    g.add(new THREE.CircleGeometry(1,count).scale(a,b,1).rotateX((up?-1:1)*Math.PI/2),mat,at(hub,y,axis));
  };
  for(const i of row(count)){
    for(const [h0,h1,r0,r1,mat] of [
      [3.028,3.058,-.041,0,m.oak],[3.058,3.086,0,0,m.wick],
      [3.086,3.113,0,.027,m.copper],[3.113,3.34,.027,.029,m.timber],
      [3.34,3.37,.029,0,m.oak],[3.37,3.381,0,-.062,m.copper],
    ] as const)quad(mat,rim(i,h0,r0),rim(i+1,h0,r0),rim(i+1,h1,r1),rim(i,h1,r1));
  }
  lid(3.028,false,m.ivory);
  lid(3.379,true,m.oak);
  // Bend the bilingual information sign onto the inner-facing ellipse.
  // Each glyph follows the curved fascia, clear of its retaining bands.
  const edge:Face=(u,y,z=0)=>[hub+(a+.03)*Math.sqrt(1-(u/(b+.03))**2)+z,y,-axis-u];
  k.label(edge,'咨询台',-.619,3.226,.006,.567,.153,m.lamp);
  k.label(edge,'INFORMATION',.35,3.223,.006,1.232,.109,m.lamp);
  // Inset cross rails terminate just inside the curved flashing.
  for(const i of row(11)){
    const x=(i-5)*.553;
    const width=b*2*Math.sqrt(1-(x/a)**2)-.22;
    box(hub+x,3.016,axis,.03,.027,width,m.chalk);
  }
  for(const i of row(21)){
    const d=(i-10)*.552;
    const width=a*2*Math.sqrt(1-(d/b)**2)-.22;
    box(hub,3.008,axis+d,width,.032,.03,m.chalk);
  }
  for(const i of row(5))for(const s of pair){
    const d=axis+(i-2)*1.141;
    k.round(hub+1.941*s,2.994,d,.137,.039,m.copper,.137,12);
    k.round(hub+1.941*s,2.965,d,.106,.037,m.lamp,.106,12);
  }
}

function sign(k:Hall,f:Face) {
  const {m,panel,disk,label}=k;
  disk(f,axis,1.721,.192,.541,m.gold,48);
  disk(f,axis,1.721,.198,.51,m.lamp,48);
  const coin=new THREE.RingGeometry(.121,.155,32).translate(axis,1.92,.214);
  onFace(k.g,f,coin,m.red);
  for(const s of pair){
    panel(f,axis,1.92+s*.053,.216,.151,.022,.009,m.red);
    panel(f,axis+s*.067,1.92,.216,.022,.096,.008,m.red);
    panel(f,axis,1.92+s*.095,.216,.027,.081,.008,m.red);
  }
  label(f,'中国银行',axis,1.635,.219,.708,.139,m.ink);
  label(f,'BANK OF CHINA',axis,1.488,.219,.661,.054,m.ink);
}

function consoleDesk(k:Hall,s:number) {
  const {m,panel}=k;
  const f=side(s*3.506);
  const u=-s*(s<0?49.78:63.11);
  const [x,,z]=f(u,0);
  k.contact(x,-z);
  cushion(k,f,u,.052,0,1.903,.084,.618,m.nero);
  cushion(k,f,u,.139,0,1.727,.119,.477,m.copper);
  cushion(k,f,u,.519,0,1.55,.671,.396,m.timber);
  cushion(k,f,u,.853,0,1.967,.094,.754,m.pearl);
  panel(f,u+.33,.908,.067,.339,.012,.269,m.paper);
  for(const j of row(4))panel(f,u+.322,.915,.016+.04*j,.231-.016*j,.004,.003,m.smoke);
  panel(f,u+.582,.924,.048,.017,.018,.194,m.ink);
  panel(f,u-.284,.936,-.205,.634,.079,.195,m.oak);
  for(const j of row(3)){
    const a=u-.474+j*.19;
    panel(f,a,1.029,-.161,.166,.185,.032,m.paper);
    panel(f,a,1.096,-.141,.161,.031,.018,m.red,false);
    for(const h of [1.045,1.012])
      panel(f,a,h,-.14,.13,.008,.006,m.satin,false);
  }
}

// A small loose directory beside the reception sign, and the slatted
// screens seen on either side of the curved timber service counter.
export function reception(k:Hall) {
  const {box,m,panel}=k;
  canopy(k);
  const f=side(-4.322);
  panel(f,axis,1.518,0,1.972,3.047,.362,m.timber);
  for(const s of pair){
    for(const j of row(6)){
      const u=axis+s*(1.077+.143*j);
      const setback=.129*j*j*.0166;
      panel(f,u,1.507,.032-setback,.081,3.015,.175,m.timber);
      panel(f,u,1.505,.124-setback,.022,3.011,.015,m.gold);
    }
    panel(f,axis+s*1.412,.084,0,.894,.169,.288,m.oak);
    const centre=axis+s*3.145;
    // Offset each station behind its pier. Only the broad canopy above
    // surrounds the column, leaving the desktop and screen uninterrupted.
    const station=-2.593;
    cushion(k,f,centre,.098,station,2.311,.167,.915,m.nero);
    cushion(k,f,centre,.481,station,2.278,.623,.861,m.timber);
    cushion(k,f,centre,.833,station,2.451,.093,.961,m.pearl);
    const staff=localFace(-4.322,0,Math.PI/2);
    screen(k,staff,-centre-.21,.882,-station+.086);
    chair(k,f,centre+.21,0,station-1.122,m.wool);
    panel(f,centre-.57,.893,station+.131,.278,.024,.269,m.paper);
    box(-8.887,1.543,centre,.173,3.085,2.871,m.timber);
    for(const y of [.08,2.823])box(-8.787,y,centre,.06,.089,2.806,m.copper);
    for(const j of [-1,1])box(-8.788,1.431,centre+.913*j,.056,2.733,.019,m.gold);
  }
  sign(k,f);
  const d=axis+1.627,x=-3.274;
  box(x,.044,d,.481,.083,.514,m.satin);
  box(x,.648,d,.146,1.21,.294,m.satin);
  box(x+.083,.701,d,.023,.831,.233,m.chalk);
  const rack=localFace(x,-d,-Math.PI/2);
  panel(rack,0,1.353,0,.59,.392,.142,m.iron);
  panel(rack,0,1.347,.078,.543,.327,.023,m.paper);
  panel(rack,0,1.437,.098,.545,.118,.014,m.red,false);
  k.label(rack,'咨询',0,1.439,.113,.186,.072,m.paper);
  for(const j of [-1,0,1])panel(rack,0,1.289+.038*j,.098,.443,.009,.006,m.smoke,false);
  k.contact(x,d);
  for(const s of pair)consoleDesk(k,s);
}
