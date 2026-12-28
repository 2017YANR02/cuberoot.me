import { type Atelier, pi, both, soffit,topCeiling } from './space-shanghai-bund-33-hall-kit';
import { chandelier, lake, pilasters, shade } from './space-shanghai-bund-33-hall-fittings';
import { chair,sofa,table,writingDesk } from './space-shanghai-bund-33-hall-furniture';
import { domeCase, flatCase, hearth, longCase, worldTimes } from './space-shanghai-bund-33-hall-cabinets';
import { consoleTable, cordoba, service, setting } from './space-shanghai-bund-33-hall-details';
import { bayFloor, rise } from './space-shanghai-bund-33-hall-layout';

export function exhibitions(k:Atelier) {
  const {m,carpet,bar,trim,place}=k;
  // The approach is deliberately offset from the centre table and chandelier.
  // The left salon, stair and right-hand exhibition remain separately reachable.
  pilasters(k);
  consoleTable(k);
  chandelier(k,-1.192,soffit,5.703,1.126,10,true);
  carpet(-1.202,5.897,5.39,4.664);
  table(k,-1.192,5.703,.824,.735,.739,true);
  lake(k,2.744,2.294,6.337,pi/2,2.908,1.684);
  lake(k,-4.944,2.261,8.663,-pi/2,1.459,1.277,'evening');
  lake(k,-2.104,rise+1.968,-7.299,0,2.462,1.824,'fountain');
  lake(k,1.195,2.392,-6.512,0,2.181,1.405,'evening');

  // Left-hand reception, Cordoba leather, gilded panels and velvet seating.
  carpet(-8.143,6.512,4.842,5.924);
  sofa(k,-10.162,6.419,-pi/2,m.aqua);
  chair(k,-7.706,4.578,.292,m.ochre,true);
  chair(k,-7.084,8.044,pi-.641,m.ochre,true);
  table(k,-8.366,6.408,.521,.528,.687,true);
  chandelier(k,-8.241,soffit,6.58,.759,6);
  lake(k,-11.017,2.433,6.476,-pi/2,2.261,1.342,'evening');
  cordoba(k);
  bar(m.walnut,-10.236,.792,4.406,.776,.095,.633);
  for(const s of both)bar(m.maple,-10.236+s*.303,.371,4.406,.069,.756,.472);
  shade(k,-10.236,.844,4.406);

  // Standing display cases and the two adjoining sales rooms.
  chandelier(k,7.03,soffit,-1.65,.923,8);
  for(const [j,x] of [5.41,8.211].entries())for(const [i,z] of [-1.49,-3.887].entries())
    flatCase(k,x,z,i?pi:0,j*2+i);
  for(const [i,z] of [-4.244,-1.698,.845].entries())longCase(k,10.714,z,pi/2,i!==1);
  lake(k,3.064,2.249,-2.895,-pi/2,3.512,1.991,'fountain');
  hearth(k,3.056,6.903,true);
  carpet(5.665,6.989,4.092,5.566);
  writingDesk(k,6.039,7.301,.094);
  chandelier(k,5.633,soffit,6.755,.615,5);

  hearth(k,.609,-10.277,false);
  carpet(5.162,-10.314,8.152,5.94);
  for(const s of both)writingDesk(k,4.399,-10.268+s*1.637,pi/2,true);
  chandelier(k,5.428,soffit,-10.291,.882,7);
  lake(k,3.039,2.341,-6.853,pi,2.718,1.433,'evening');

  place(0,rise,0,0,()=>{
    // Rare handcrafts, with sample enamel and metal dome clocks inspired
    // by the documented displays. The terrace connects to the west salon.
    chandelier(k,.977,topCeiling,5.392,.927,7);
    for(const [i,x] of [-1.175,.977,3.129].entries())domeCase(k,x,5.392,pi,i);
    for(const s of both)longCase(k,.978+s*5.012,3.478,s*pi/2,true);
    for(const s of both)flatCase(k,.978+s*2.093,8.253,pi,3+s);
    lake(k,-1.382,2.323,1.023,0,2.721,1.616);
    lake(k,5.013,2.166,-7.281,0,2.788,1.405,'evening');
    lake(k,6.603,2.344,3.348,-pi/2,2.142,1.56,'fountain');
    // The secondary exhibition space accommodates a temporary display.
    // The historic Shanghai pair provides a subject for the cabinet.
    worldTimes(k,9.088,6.484);
    chandelier(k,9.091,topCeiling,6.484,.638,5);
    for(const s of both) {
      const z=-2.217+s*2.172;
      chair(k,11.538,z,s<0?.44:pi-.403,m.aqua,true,bayFloor);
      table(k,12.62,z,.636,.44,.423,false,bayFloor);
    }

    carpet(-8.024,5.398,5.16,4.119);
    sofa(k,-8.143,3.794,0,m.ochre);
    chair(k,-9.669,5.478,-pi/2+.176,m.aqua,true);
    chair(k,-6.408,5.429,pi/2-.178,m.aqua,true);
    table(k,-8.05,5.319,.506,.724,.538,true);
    chandelier(k,-8.016,topCeiling,5.313,.701,6);
    lake(k,-8.139,2.532,3.049,0,2.614,1.429,'evening');
    lake(k,-11.019,2.512,8.138,-pi/2,2.215,1.315,'fountain');
    place(-10.574,0,8.122,-pi/2,()=>{
      bar(m.walnut,0,.548,0,3.412,1.096,.731);
      bar(m.shale,0,1.126,0,3.52,.087,.817);
      for(let i=-1;i<=1;i++){
        trim(m.maple,1.096*i,.552,.37,1.029,.852,.048,.039);
        bar(m.gold,1.096*i,.879,.405,.165,.031,.037);
      }
      for(const s of both)shade(k,s*1.359,1.17,0);
      service(k);
    });
    carpet(7.908,-10.603,4.33,4.867);
    sofa(k,7.896,-12.347,0,m.aqua);
    table(k,7.92,-10.86,.527,.64,.427,true);
    chair(k,6.873,-9.842,-.39+pi,m.ochre,true);
    chair(k,9.247,-9.876,pi+.43,m.ochre,true);
    lake(k,5.533,2.342,-10.688,-pi/2,2.773,1.448,'fountain');
    lake(k,7.92,2.382,-13.775,0,2.395,1.432);
    chandelier(k,7.92,topCeiling,-10.704,.624,5);
    // The function room uses a dining setting. Its exact seating and
    // table arrangement are not fixed by the published descriptions.
    const x=-1.085,z=-10.627;
    carpet(x,z,10.74,4.99,m.rug);
    k.oblong(m.walnut,x,.764,z,7.27,1.627,.12,.494);
    k.oblong(m.maple,x,.832,z,7.221,1.582,.022,.451);
    for(const s of both) {
      bar(m.walnut,x+s*2.352,.391,z,.313,.77,1.042);
      for(const i of [-1.5,-.5,.5,1.5]) {
        const seat=x+i*1.768,yaw=s>0?pi:0;
        chair(k,seat,z+s*1.192,yaw,m.aqua);
        setting(k,seat,z+s*.549,yaw);
      }
      chandelier(k,x+2*s,topCeiling,z,.671,5);
    }
    lake(k,-7.373,2.382,z,-pi/2,3.287,1.798,'evening');
  });
}
