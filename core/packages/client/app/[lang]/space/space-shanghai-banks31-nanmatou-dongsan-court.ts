import { parkedCars } from './space-shanghai-banks31-nanmatou-cars';
import {
  bayPitch, courtArc, courtAxis, courtBays, courtBlocks, courtKey, courtParkingKey, courtPlanter, dongsanAxis,
} from './space-shanghai-banks31-nanmatou-dongsan-plan';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import { plant, rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { plinthBottom, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import { xisanWays } from './space-shanghai-banks31-nanmatou-xisan-plan';
import { length, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { Plot } from './space-xuhui-plot';

// Match the different lengths of the two roofs and their visible steps.
// The narrow roof has a light perimeter and a clipped roof terrace. The
// long block has a flat plant platform and a low semi-circular landing.
export const dongsanCourtSite: ShanghaiSite = {
  key:courtKey, ways:[], requires:xisanWays,
  build(lots,material) {
    const at = siteAxis(courtAxis), anchor = at(27,17);
    const k = riverLot('Dongsan Street court',lots,material,
      {anchor,perimeter:rect(0,0,57,18).map(p=>at(...p))},0,0x526a78,0xd6d2c7,0x865548);
    const {m,g,finish} = k;
    const render = new Members(g,finish('Pale court walls',0xe7e3dc,.065,.642,.066));
    const coping = new Members(g,finish('Terrazzo steps',0xa49181,.048,.693,.073));
    courtBlocks.forEach(({wall,axis,h,floors},i)=>{
      const place = siteAxis(axis);
      const part = i===2 ? k.axes({anchor,perimeter:rect(0,0,26,22).map(p=>place(...p))},0) : k;
      const {slab,face,band,box} = part;
      const base = i===2 ? 4.186 : 4.459, rise = (h-base)/(floors-1);
      const plaster = i===0 ? m.fascia : render;
      slab(m.stone,wall,plinthBottom,.176);
      slab(plaster,wall,.165,h);
      band(m.stone,wall,.183,.422,.088);
      band(m.fascia,wall,base-.581,.496,.342);
      band(render,wall,h-.487,.699,.254);
      band(m.trim,wall,h+.143,.138,.291);
      for (const [j,a] of wall.entries()) {
        const b = wall[(j+1)%wall.length], w = length(a,b);
        if (w<2.106) continue;
        const f = face(...a,...b), n = Math.max(1,Math.floor(w/3.046)), pitch = (w-.612)/n;
        const entry = j===(i===0?4:2);
        const centre = i===0 ? 6.917 : 0;
        const curtain = i===1 && (j===0 || j===2);
        const shops = i===2 && j===2;
        if (i===0 && entry) {
          sheet(m.shade,f,base-.063,h-.418,centre-3.27,centre+3.27,.064);
          sheet(m.clear,f,base+.068,h-.532,centre-3.14,centre+3.14,.121,0,0,5,4);
          for (const s of [-1,1]) {
            box(m.stone,37.02+s*3.311,.162,h*.5,.384,.578,h-.208);
            box(m.glow,37.02+s*2.883,.27,2.04,.109,.117,1.638);
          }
          for (let l=-2; l<=2; l++)
            box(m.trim,37.02+l*1.23,.113,(h+base)/2,.117,.322,h-base-.11);
          for (let l=1; l<4; l++)
            box(m.fascia,37.02,.084,base+rise*l,6.372,.331,.372);
        }
        if (entry) {
          k.door(face((a[0]+b[0])/2+centre+3.82,a[1],(a[0]+b[0])/2+centre-3.82,a[1]),4.541,2.017);
          if (i!==0) box(m.trim,(a[0]+b[0])/2+centre,a[1]+.287,4.017,6.556,.643,.281);
        }
        for (let l=0;l<n;l++) {
          const x = pitch*(l+.5-n*.5);
          if (!entry || Math.abs(x-centre)>3.399) {
            const u = x-pitch*.415, v = x+pitch*.415;
            if (shops || curtain) {
              sheet(m.clear,f,.191,base-.682,u,v,.101,2*l,0,2*l+2,1);
              sheet(m.shade,f,.271,.439,u,v,.171);
              sheet(m.trim,f,.238,base-.706,x-.055,x+.055,.169);
            } else {
              sheet(m.skin,f,1.133,base-.781,u+.256,v-.256,.061,2*l,0,2*l+2,1);
              sheet(m.trim,f,1.064,1.177,u+.191,v-.191,.173);
            }
          }
          if (i===0 && entry && Math.abs(x-centre)<3.856) continue;
          if (entry && shops) sheet(m.shade,f,base-.627,base-.202,x-pitch*.471,x+pitch*.471,.377);
          for (let r=1; r<floors; r++) {
            const y = base+(r-1)*rise;
            const radius = pitch*(curtain ? .469 : i ? .346 : .369);
            sheet(curtain?m.clear:m.skin,f,y+.816,y+rise-.638,x-radius,x+radius,.062,3*l,r,3*l+3,r+1);
            sheet(m.trim,f,y+.743,y+.832,x-radius-.128,x+radius+.128,.176);
            sheet(plaster,f,y+.847,y+rise-.643,x-.046,x+.046,.126);
            if (i===0 && !entry && (r+l)%5===1) {
              sheet(m.grille,f,y+.146,y+.687,x-.361,x+.543,.242);
              m.trim.strut(f(x-.422,y+.098,.188),f(x+.611,y+.098,.188),.464,4,.097);
            }
            if (curtain) m.trim.strut(f(x-pitch*.475,y+.131,.267),f(x-pitch*.475,y+rise-.09,.267),.12);
          }
          if (i===0 && j===4 && l%4===0)
            m.stone.strut(f(x-pitch*.419,.176,.148),f(x-pitch*.419,h-.288,.148),.261,4,.381);
        }
      }
      if (i===0) {
        box(m.stone,24.15,-6.81,h+.056,48.97,12.401,.143);
        box(m.shade,24.15,-6.81,h+.139,48.218,11.716,.117);
        box(coping,24.15,-6.81,h+.224,47.706,11.347,.097);
        for (const z of [-11.27,-2.316]) for (let j=0; j<15; j++) {
          const x = 3.325+j*3.018;
          box(m.trim,x,z,h+.338,1.544,1.078,.261);
          box(m.grille,x,z,h+.493,1.137,.811,.096);
        }
        plant({...part,m},54.81,-6.371,h,6.78,7.18);
      } else if (i===1) {
        box(m.shade,27.86,-24.584,h+.121,36.942,6.836,.204);
        for (const u of [15.73,35.02])
          box(m.trim,u,-24.584,h+.233,.18,6.816,.137);
        for (const u of [19.27,38.3]) box(m.grille,u,-24.331,h+.487,.978,2.016,.623);
      } else {
        box(render,-58.97,-18.174,h+.054,26.471,21.818,.124);
        plant({...part,m},-66.49,-23.6,h,4.153,7.683);
        plant({...part,m},-54.493,-18.5,h,8.361,8.695);
        for (let j=0; j<5; j++) box(m.grille,-50.63+j*.947,-26.812,h+.63,.774,1.58,1.173);
      }
    });

    // The curved bands are outside the rectangular wall line. They face
    // the green, opposite the rows of cars, with the cut-through left clear.
    for (let i=0; i<4; i++) {
      const ring: Plan = [...courtArc(-i*.313),...courtArc(-i*.313-.319).reverse()];
      k.slab(i%2 ? m.stone : coping,ring,plinthBottom,.207+.143*i);
    }
    k.slab(m.bed,courtPlanter,plinthBottom,.677);
    render.flush();
    coping.flush();
    return k.group();
  },
};

export const dongsanBaysSite: ShanghaiSite = {
  key:courtParkingKey, ways:[], requires:xisanWays,
  build(_lots,material,font) {
    const p = new Plot(material,font,...siteAxis(dongsanAxis)(-73,-62),'Dongsan Street parking').palette();
    p.surface('asphalt','road',0x727574,.046,.855,.045);
    const grade = -.567;
    for (const {axis,v,count,cars} of courtBays) {
      const {box} = stations(p,axis), centre = (count-1)*bayPitch/2;
      box('asphalt',centre,v,grade-.124,count*bayPitch+.31,5.072,.248);
      for (let j=0; j<=count; j++) box('shell',(j-.5)*bayPitch,v,grade+.017,.083,4.921,.018);
      for (const side of [-1,1]) box('shell',centre,v+side*2.437,grade+.022,count*bayPitch,.095,.019);
      parkedCars(p,axis,grade,cars);
    }
    return p.finish();
  },
};
