import { front, length, localFace, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { baotunLots, campusAngle, campusOrigin, cornerBearing, cornerCanopy, cornerCars,
  cornerGardenKey, cornerPiers, cornerStart, cornerStreet, parkingBay } from './space-shanghai-banks31-jiangnan-plan';
import { parkedCars } from './space-shanghai-banks31-jiangnan-vehicles';

// Curve of the light canopy, parking row and planted setback along the
// outside of the triangular block. Bansongyuan Road runs past its tip.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214274/439076
export const cornerCourt: ShanghaiSite = {
  key:cornerGardenKey, ways:[], requires:baotunLots,
  build(lots,material,_font,roads) {
    const k=landscape('Bansongyuan Corner Gardens',campusOrigin,campusAngle,lots,material,roads);
    const {box,fill,strip,paving,granite,lawn,light,steel,shrubs,alley}=k;
    const white=k.paint('Light stone',0xe4dccd,.102,.671,.117,'cladding');
    const asphalt=k.paint('Parking asphalt',0x555557,.04,.829,.08,'tarmac');
    const along=localFace(...cornerStreet,cornerBearing);
    const inward=localFace(...cornerStreet,cornerBearing+Math.PI/2);
    const point=(q:number,v:number)=>planPoint(along,q,v);
    const plan=(p:Plan)=>p.map(([q,v])=>point(q,v));

    k.pad(granite,[[47.171,37.269],[58.971,34.107],[74.129,11.568],[81.26,-8.759],
      [125.485,-42.196],[143.647,-14.331],[148.736,-4.289],point(133.564,2.416),
      point(135.413,37.724),[38.642,48.124],[47.125,48.802]],-.094);
    fill(paving,[[47.232,37.565],[58.779,34.485],[74.238,11.802],[81.727,-8.357],
      [122.217,-38.432],[139.826,-11.278],[135.637,-3.151],point(48.68,24.273),
      point(65.962,16.616),point(124.739,17.132),point(129.611,30.084),[41.617,46.944],[46.876,47.315]],-.052);

    // The setback runs on two different bearings and wraps the street
    // corner. Sidewalks reach the curb without changing either roadway.
    const walk:Plan=[[118.441,-40.773],[138.295,-10.169],point(6.544,8.524)];
    strip(paving,walk,6.811,.033);
    strip(granite,walk,.241,.059,2.763);
    strip(granite,walk,.219,.069,3.361);
    const main=plan([[6.431,8.527],[133.611,8.527]]);
    strip(paving,main,5.586,.029);
    for (const side of signs) strip(granite,main,.264,.057,side*2.647);

    // Small planted bays shade each of the two pavements. Use the
    // smaller trees only where the larger crown would reach asphalt.
    function pit(p:Point,angle:number) {
      const f=localFace(...p,angle);
      box(granite,0,.043,0,2.751,.187,1.676,f);
      box(lawn,0,.139,0,2.469,.103,1.428,f);
      if (!k.tree(p,6.795,.173) && !k.tree(p,4.918,.173)) k.tree(p,3.984,.173);
    }
    const end=localFace(118.441,-40.773,Math.atan2(30.604,19.854));
    for (const q of [5.014,12.696,24.615,31.112])
      pit(planPoint(end,q,-1.774),Math.atan2(30.604,19.854));
    for (const q of [11.245,18.593,25.964,33.471,41.114,61.831,70.041,78.574,86.631,
      94.899,103.572,111.865,124.68,131.171]) pit(point(q,10.128),cornerBearing);
    for (const q of [15.487,31.129,45.481,64.697,81.719,99.619,117.714,130.119])
      k.lamp(point(q,6.488),5.041);

    // The aerial shows one row of cars. Empty bays and the entrance
    // driveway through to the apartments are part of the walking surface.
    fill(asphalt,plan([[49.047,5.719],[56.544,5.719],[59.936,11.491],[115.105,11.491],
      [121.242,8.076],[121.242,17.162],[115.073,20.637],[83.161,20.761],
      [77.411,20.397],[63.984,22.348],[58.033,23.877],[53.973,20.419]]),-.022);
    strip(asphalt,plan([[52.745,5.743],[52.745,8.485],[55.938,13.861],[61.532,17.982]]),6.451,.071);
    strip(asphalt,plan([[116.249,5.788],[116.236,16.071],[112.909,19.122]]),5.217,.069);
    const start=cornerStart-parkingBay/2;
    strip(white,plan([[start,11.875],[start+19*parkingBay,11.875]]),.118,.005);
    for (let i=0;i<20;i++) {
      const q=start+i*parkingBay;
      strip(white,plan([[q,11.855],[q,16.872]]),.093,.007);
      if (i===19) break;
      box(granite,q+parkingBay/2,.048,12.491,1.042,.149,.161,along);
    }
    parkedCars(k,white,steel,cornerCars,inward);

    // The pale roof hooks back over the garden entrance. Its inner side
    // rests on four stone piers. The walkway stays open under the eave.
    const canopy=plan(cornerCanopy);
    strip(granite,canopy,3.377,.014);
    strip(white,canopy,3.647,4.21);
    strip(granite,canopy,3.113,4.273);
    const rim=signs.map(s=>k.parallel(canopy,s*1.8235));
    for (let i=1;i<canopy.length;i++) {
      const a=rim[0][i-1],b=rim[0][i],c=rim[1][i],d=rim[1][i-1];
      const underside=3.823;
      paving.quad([a[0],underside,a[1]],[d[0],underside,d[1]],[c[0],underside,c[1]],[b[0],underside,b[1]]);
      const f=front(canopy[i-1],canopy[i]);
      box(steel,0,3.803,0,.131,.147,3.507,f);
      box(light,0,3.711,-.268,.119,.082,1.784,f);
      for (const edge of rim) {
        const q=front(edge[i-1],edge[i]);
        box(white,0,4.061,0,length(edge[i-1],edge[i])+.154,.512,.183,q);
      }
    }
    for (const j of [0,canopy.length-1]) {
      const a=rim[0][j],b=rim[1][j];
      box(white,0,4.061,0,length(a,b)+.042,.512,.183,front(a,b));
    }
    for (const {x,z,w,d,h} of cornerPiers) {
      k.foundation(white,x,h,z,w,d,inward);
      k.foundation(granite,x,.612,z,w+.129,d+.129,inward);
      box(paving,x,3.719,z,w+.313,.236,d+.311,inward);
    }

    // Planted corner facing the Expo buildings. Keep the shortest route
    // to the shops and a through path behind the covered walk.
    fill(lawn,plan([[9.682,12.149],[44.219,12.175],[47.024,17.973],[41.892,23.994],
      [19.636,24.447],[10.406,22.896]]),-.014);
    strip(paving,plan([[47.083,11.149],[35.643,19.229],[27.714,23.489],[26.929,29.122]]),2.359,.011);
    alley(point(13.817,16.586),point(34.978,15.436),4,7.083);
    alley(point(11.562,21.749),point(23.648,21.118),2,6.533);
    alley(point(36.278,21.379),point(44.341,19.684),2,6.118);
    shrubs(point(12.514,13.818),point(36.248,13.887),1.692);
    shrubs(point(10.518,21.762),point(22.159,22.746),1.571);
    fill(lawn,plan([[44.514,26.93],[50.638,23.814],[55.243,29.251],[66.745,28.991],
      [74.349,26.504],[80.453,30.128],[82.826,39.833],[75.469,42.986],[60.347,39.841],
      [50.277,38.291]]),-.018);
    strip(paving,plan([[52.641,22.691],[58.826,30.661],[62.372,42.147],[66.833,53.22]]),3.417,.011);
    alley(point(47.129,28.713),point(53.779,35.822),2,6.238);
    alley(point(66.576,32.876),point(79.481,33.237),2,7.883);
    alley(point(65.246,38.092),point(79.062,38.631),2,7.492);
    shrubs(point(61.479,30.483),point(73.735,28.424),1.869);
    shrubs(point(68.426,40.277),point(77.135,41.527),1.736);
    fill(lawn,plan([[120.013,19.767],[132.132,14.183],[134.731,34.688],[126.346,34.696],
      [124.473,27.376]]),-.017);
    alley(point(127.126,18.429),point(128.457,33.794),2,7.638);
    shrubs(point(122.783,21.367),point(132.139,17.769),1.718);
    for (const q of [20.977,35.687,69.488,77.298])
      k.bench(point(q-1.438,q<40 ? 24.923 : 29.417),point(q+1.438,q<40 ? 24.923 : 29.417));
    return k.build();
  },
};
