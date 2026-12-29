import { block, front, length, wall, type Face, type Lot } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { box, pane, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { fillet, move } from './space-shanghai-qiantan-media-kit';
import { Members } from './space-shanghai-tower-members';

// The short courtyard wing behind 78 Xiying Road has its own rounded NW
// return and a pale T on the roof. Keep the entrance on the main street
// and the tall residential slabs of Mingzhu Garden outside this outline.
// https://www.openstreetmap.org/way/862247375
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214327/439060
// https://m.huazhu.com/Hotel/Detail/9000028
// https://www.qiantaohotel.com/homeweb/NewHomeWeb/H622502.html
// https://dimg04.c-ctrip.com/images/200m190000015uipq09FC_W_1280_853_R5_Q70.jpg
// Use the photographed frontage and advertised guest floors 2-3 for
// finishes and scale. Court window positions and heights are estimates.
const way = 862247375;
const floor = .12, levels = [floor, 4.74, 8.28, 11.86];
function wing(lots: Lot, material: MaterialFactory) {
  const site = block('Xiying west court', [-1912, 9178], lots, material);
  const { g, finish } = site;
  const m = {
    render: new Members(g, exteriorFinish(finish('Ivory render', 0xe9dfc9, .028, .81, .073), 'dash')),
    trim: new Members(g, finish('Dark anodised trim', 0x373b3f, .37, .36, .037)),
    white: new Members(g, finish('Enamel casings', 0xd6d7cf, .21, .53, .076)),
    roof: new Members(g, exteriorFinish(finish('Weathered felt', 0x615e56, .04, .84, .024), 'court')),
    stone: new Members(g, exteriorFinish(finish('Grey stone', 0x898782, .08, .66, .046), 'ashlar')),
    glass: new Members(g, curtain(finish('Smoked window', 0x355463, .35, .24, .002), 'apartment')),
    shop: new Members(g, curtain(finish('Ground glass', 0x263945, .32, .23, .001), 'entrance')),
    linen: new Members(g, finish('Drawn curtains', 0xadaeaa, .04, .63, .183)),
    light: new Members(g, finish('Shaded lamps', 0xffcd91, .05, .49, .776)),
  };
  return { ...site, m };
}
type Palette = ReturnType<typeof wing>['m'];

function condenser(m: Palette, face: Face, x: number, y: number) {
  box(m.white, face, x, y, .226, .89, .57, .356);
  for (const dx of [-.295, .295]) box(m.stone, face, x+dx, y-.307, .218, .052, .059, .47);
  const hub = x-.113;
  const fan = (u: number) => face(hub+.235*Math.cos(u),y+.235*Math.sin(u),.409);
  for (let j=0; j<12; j++) {
    m.trim.triangle(face(hub,y,.409), fan(j*Math.PI/6), fan((j+1)*Math.PI/6));
  }
  for (let j=-3; j<=3; j++) {
    const w = Math.sqrt(.235**2-(j*.063)**2);
    pane(m.linen, face, hub-w, hub+w, y+.063*j-.012, y+.063*j+.012, .416);
  }
  pane(m.stone, face, x+.242, x+.356, y+.067, y+.153, .415);
}

function bay(m: Palette, f: Face, x: number, span: number, row: number, id: number, entry: boolean) {
  const b = levels[row], t = levels[row+1];
  const width = row ? Math.min(2.19, span*.68) : span-.51;
  const l = x-width/2, r = x+width/2;
  const sill = b+(entry ? .032 : row ? .844 : .53), head = t-(row ? .656 : 1.039);
  const back = entry ? -.643 : -.194;
  const material = row ? m.render : m.stone;
  pane(material, f, x-span/2, l, b, t);
  pane(material, f, r, x+span/2, b, t);
  pane(material, f, l, r, head, t);
  pane(material, f, l, r, b, sill);
  reveal(m.trim, f, l, r, sill, head, back);
  const variant = (id*7+row*19+row*id*3)%29;
  const glass = row ? variant<7 ? m.light : variant<13 ? m.linen : m.glass : m.shop;
  const uv = 5*id, v = row+8;
  glass.quad(f(r,sill,back), f(r,head,back), f(l,head,back), f(l,sill,back), uv+5,v,uv,v+1);
  const bar = head-(row ? .433 : .754);
  pane(m.trim, f, l,r, bar-.041,bar+.041,back+.036);
  if (row) {
    const split = variant%2 ? r-.562 : l+.562;
    pane(m.trim, f, split-.034,split+.034, sill,head,back+.028);
    if (variant<7 || variant>=13) {
      const w = .095+variant*.014;
      pane(m.linen,f,l,l+w,sill,bar,back+.016);
      pane(m.linen,f,r-w*.7,r,sill,bar,back+.016);
    }
    box(m.trim, f, x,sill-.039,.035,width+.16,.085,.168);
    for (const u of [l,r]) pane(m.trim,f,u-.047,u+.047,sill,head,.011);
    pane(m.trim,f,l-.047,r+.047,head,head+.059,.011);
    if (variant%3!==1) condenser(m, f, x+.31, sill-.447);
  } else {
    for (const dx of [-.25,0,.25]) box(m.trim,f,x+dx*width,(sill+head)/2,back+.042,.074,head-sill,.09);
    box(m.trim,f,x,head+.421,.079,span-.064,.692,.208);
    if (entry || (id+3)%5===0) {
      pane(m.light,f,l+.059,r-.059,bar+.066,head-.049,back+.017);
      box(m.white,f,x,bar,back+.058,width,.082,.127);
    }
    if (entry) {
      for (const sign of [-1,1]) box(m.white,f,x+sign*.104,1.33,back+.058,.043,.726,.134);
      box(m.trim,f,x,head+.147,.398,span+.358,.218,.897);
      box(m.light,f,x,head+.035,.674,span-.224,.038,.097);
    }
  }
}

export const bankAF04: ShanghaiSite = {
  key: 'bankAF04',
  ways: [way],
  build(lots, material) {
    const { g, m, group, outline } = wing(lots, material);
    const ring = outline(way);
    const body = fillet(move(ring,-.942), [0,0,0,1.56,1.83,1.93], 3);
    // Three low risers bridge the 47 cm from the shared ground to the
    // raised entrances. Each tread stays inside the parcel, even at the bend.
    g.extrude({points:ring},-.418,.131,m.stone.material);
    for (let i=0;i<3;i++) {
      const y=-.287+i*(floor+.287)/3;
      g.extrude({points:move(body,.686-.284*i)},y-.009,(floor+.287)/3+.009,m.stone.material);
    }
    body.forEach((a,i) => {
      const c = body[(i+1)%body.length], f = front(a,c), w = length(a,c);
      const n = Math.floor(w/3.32);
      if (n===0) {
        pane(m.stone,f,-w/2,w/2,floor,levels[1]);
        pane(m.render,f,-w/2,w/2,levels[1],levels[3]);
        return;
      }
      const span = w/n;
      for (let j=0;j<n;j++) {
        const x = (j+.5)*span-w/2;
        for (let row=0;row<3;row++) {
          const entry = row===0 && (i===0 && j===2 || i===1 && j===n-2 || i===2 && j===3);
          bay(m,f,x,span,row,16*i+j,entry);
        }
        if (j!==0 && j%3===0) {
          const u=x-span/2;
          m.white.strut(f(u,floor,.088),f(u,12.08,.088),.124,7);
          for (const y of [1.03,4.1,7,10.26]) box(m.stone,f,u,y,.08,.18,.059,.173);
        }
      }
    });
    // Follow the survey bends with the plinth and the mechanical grille.
    // A single straight chord would cut back through the curved stonework.
    const arc = body.slice(3);
    const band = (y:number,h:number,d:number,paint:Members) => {
      wall(g,move(body,d).slice(3),y,y+h,paint.material,undefined,false);
    };
    band(floor,.293,.018,m.trim);
    band(3.698,.772,.031,m.trim);
    const vent=move(body,.044).slice(6,12);
    wall(g,vent,1.007,2.429,m.trim.material,undefined,false);
    for (let j=0;j<12;j++) {
      const y=1.068+j*.115;
      wall(g,move(body,.061).slice(6,12),y,y+.056,m.stone.material,undefined,false);
    }
    for (const [x,z] of [arc[2],arc[arc.length-3]]) {
      m.stone.strut([x,floor,z],[x,11.83,z],.148,8);
    }
    const top=levels[3];
    g.extrude({points:move(body,.101)},levels[1]-.161,.19,m.white.material);
    g.extrude({points:move(body,.051)},levels[1]+.031,.094,m.trim.material);
    g.extrude({points:move(body,.019)},top-.125,.228,m.roof.material);
    // In this orientation Three's extrusion preserves winding, including
    // the inner face looking back across the roof.
    g.extrude({points:body,holes:[move(body,-.231).reverse()]},top-.035,.819,m.render.material);
    g.extrude({points:move(body,.057),holes:[move(body,-.275).reverse()]},top+.77,.137,m.trim.material);
    // The light maintenance strip runs along the west bank of units and
    // turns east onto the south part of the roof, as seen from above.
    const east = front(body[0],body[1]), run = length(body[0],body[1]);
    box(m.white,east,0,top+.135,-13.68,run-.88,.082,2.177);
    box(m.white,east,-7.628,top+.138,-6.53,1.121,.085,12.16);
    for (const u of [-13,-11.72,-8.68,-6.13,-2.61,-1.19,3.64,6.77,8.041]) {
      box(m.stone,east,u,top+.193,-15.687,1.095,.192,1.148);
      box(m.white,east,u,top+.626,-15.687,.958,.721,.936);
      box(m.trim,east,u,top+.987,-15.687,.744,.062,.716);
      for (let j=-3;j<=3;j++) box(m.linen,east,u+j*.094,top+1.018,-15.687,.036,.028,.69);
    }
    for (const x of Object.values(m)) x.flush();
    return group();
  },
};
