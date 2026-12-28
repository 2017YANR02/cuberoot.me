import { ends, panorama as y, type Cmg } from './space-shanghai-west-spire-kit';
import { bench, display, galleryDesk, workFloor } from './space-shanghai-west-spire-office';
import { flowerPosy, pot } from './space-shanghai-west-spire-garden';

function exhibition(k: Cmg) {
  const { m,box,plane } = k;
  // A row of easels on the polished strip, in front of the raised cove.
  // The miniature compositions use plain colour fields, not photographs.
  box(m.floor,18.31,y-.038,1.11,2.913,.094,12.776);
  box(m.ivory,18.403,y+2.892,1.059,3.162,.306,12.761);
  box(m.ink,19.788,y+2.843,1.069,.101,.17,12.317);
  box(m.lamp,19.889,y+2.858,1.047,.095,.119,12.422);
  const colors=[m.grey,m.walnut,m.navy,m.steel,m.rug,m.gold,m.vent];
  for(let j=0;j<7;j++) {
    const z=-3.813+j*1.628;
    const {f,piece}=plane(18.026,z,-Math.PI/2+.056);
    for (const s of ends) m.walnut.strut(f(.385*s,y+.02,.172),f(.067*s,y+1.716,-.02),.047);
    m.walnut.strut(f(0,y+.017,-.511),f(0,y+1.49,-.026),.047);
    piece(m.walnut,0,y+.781,.14,1.066,.081,.141);
    piece(m.ink,0,y+1.231,.11,1.083,.821,.056);
    piece(m.ivory,0,y+1.229,.142,1.036,.776,.017);
    piece(colors[j],0,y+1.227,.157,.925,.649,.021);
    for(let i=0;i<7;i++) {
      const h=.119+.214*(1+Math.sin(.63+i*4+j));
      piece(i%3===0?m.edge:colors[(i+j+1)%7],-.372+i*.126,y+.948+h/2,.172,.104,h,.014);
    }
    piece(m.ink,0,y+.631,.139,.536,.133,.028);
    piece(m.ivory,-.065,y+.632,.158,.253,.023,.016);
    m.ink.strut([18.815,y+2.823,z],[18.73,y+2.603,z],.089,8);
    box(m.lamp,18.712,y+2.574,z,.081,.057,.077);
  }
}

export function skyGallery(k:Cmg) {
  const {m,box,inlay,drum}=k;
  const {back}=workFloor(k,true);
  galleryDesk(k,y);
  flowerPosy(k,11.971,y+.874,-11.902,1.421);
  // Blue runner on the river side, true vision glass beyond it.
  box(m.navy,26.086,y+.014,.83,1.931,.029,14.3);
  inlay(m.ivory,'CMG',[26.193,y+.034,.083],1.45,.406);
  inlay(m.ivory,'SHANGHAI',[25.742,y+.034,.083],1.293,.168);
  exhibition(k);
  box(m.rug,-4.189,y+.011,-10.117,13.067,.023,8.822);
  bench(k,-5.996,y+.018,-8.234,0,4,m.navy);
  bench(k,-5.729,y+.018,-12.149,Math.PI,3,m.rug);
  drum(m.ink,-5.821,y+.327,-10.221,.288,.619);
  drum(m.ivory,-5.821,y+.639,-10.221,.758,.074,18);
  pot(k,-9.392,y,-6.447,1.025);
  pot(k,17.969,y,-7.142,1.141);
  display(k,1.407,y+1.54,-5.343,Math.PI,3.657);
  // Sliding white partitions close off unmodelled tenant space.
  box(m.stone,-17.94,y+1.534,.914,.159,3.071,34.421);
  box(m.ivory,-.602,y+1.541,9.042,34.694,3.069,.241);
  for (const z of [-13.231,3.36,13.19]) {
    box(m.steel,-17.85,y+1.534,z,.043,3.075,.098);
  }
  for (const x of [-15.68,-8.46,-1.24,5.98,13.2]) {
    box(m.steel,x,y+1.536,9.19,.124,3.072,.068);
    box(m.ink,x+1.265,y+.07,9.187,2.271,.146,.056);
    box(m.ivory,x+1.265,y+.878,9.493,2.274,1.583,.658);
    box(m.steel,x+1.265,y+1.688,9.483,2.289,.076,.675);
  }
  box(m.rug,4.417,y+.009,back-5.12,16.697,.022,5.66);
  bench(k,5.13,y+.022,back-6.47,Math.PI,6,m.rug);
}
