import { localFace, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { baotunAngle, baotunLots, campusAngle, campusOrigin } from './space-shanghai-banks31-jiangnan-plan';

// Both playing areas appear in the south-facing aerial. The court beside
// the two residential slabs turns to follow the Baotun Road garden wall.
// https://www.hixuexiao.net/front/school/20527/intro/field_detail
// https://www.biwuke.com/Public/Home/images/multimage/166451074353087.jpg
export const campusCourt: ShanghaiSite = {
  key: 'bansongGardenCourts', ways: [], requires: baotunLots,
  build(lots, material, _font, roads) {
    const k=landscape('Bansongyuan Garden Courts',campusOrigin,campusAngle,lots,material,roads);
    const { box, light, steel, paving, granite, lawn, fill, strip, alley, shrubs, track }=k;
    const turf=k.paint('Green sports surface',0x437c6c,.017,.841,.074,'tarmac');
    const white=k.paint('Court markings',0xe2ded2,.035,.798,.155);

    // Preserve the walkway between the two courts as well as the open
    // west garden. The broad apron stays under the road finish.
    k.pad(granite,[[-49.926,-22.799],[-33.78,-23.58],[-14.18,-24.21],[10.68,-33.32],[90.13,-91.41],
      [99.696,-85.127],[125.838,-42.286],[81.425,-8.784],[74.157,11.671],[58.993,34.216],
      [47.17,37.293],[46.984,48.799],[5.751,45.298],[-38.123,34.71],[-52.003,32.944]],-.071);
    fill(paving,[[-32.175,-19.917],[1.923,-20.671],[28.928,-31.448],[49.614,-39.263],
      [65.261,-23.126],[70.612,-6.186],[58.005,24.619],[49.526,31.444],[43.961,47.241],
      [5.676,43.712],[.244,30.237],[-6.17,10.439],[-31.132,5.417]],-.037);

    const middle=localFace(38.97,12.431,0);
    const outer=localFace(70.488,-52.19,baotunAngle-campusAngle);
    function outline(f: Face, a: number, b: number): Plan {
      return [planPoint(f,-a,-b),planPoint(f,a,-b),planPoint(f,a,b),planPoint(f,-a,b)];
    }
    function line(f: Face, path: Plan, width=.089, h=.024) {
      strip(white,path.map(([x,z])=>planPoint(f,x,z)),width,h);
    }
    function arc(x: number,z: number,r: number,a: number,b: number,n: number): Plan {
      return Array.from({length:n+1},(_,i):Point=> {
        const angle=a+(b-a)*i/n;
        return [x+r*Math.cos(angle),z+r*Math.sin(angle)];
      });
    }
    function border(f: Face, a: number, b: number) {
      line(f,[[-a,-b],[a,-b],[a,b],[-a,b],[-a,-b]]);
      line(f,[[0,-b],[0,b]]);
      line(f,arc(0,0,1.835,0,2*Math.PI,30));
    }

    fill(turf,outline(middle,15.561,10.611),-.013);
    border(middle,13.731,8.592);
    for (const s of signs) {
      const at: Face=(x,y,z=0)=>middle(s*x,y,s*z);
      line(at,[[13.731,-4.336],[10.372,-4.336],[10.372,4.336],[13.731,4.336]]);
      // Shallow white goal frames, with the open side facing the centre.
      for (const side of signs) {
        white.strut(at(13.73,-.053,side*1.52),at(13.73,1.954,side*1.52),.114,6);
        white.strut(at(14.935,-.057,side*1.52),at(14.029,1.856,side*1.52),.069);
        white.strut(at(14.028,1.84,side*1.52),at(13.737,1.84,side*1.52),.069);
      }
      white.strut(at(13.73,1.95,-1.555),at(13.73,1.95,1.555),.114,6);
      white.strut(at(14.935,.017,-1.555),at(14.935,.017,1.555),.082);
    }

    fill(track,outline(outer,25.053,12.591),-.033);
    fill(turf,outline(outer,15.481,8.912),-.009);
    border(outer,14,7.5);
    for (const r of [9.72,10.808,11.896]) {
      const oval: Plan=[...arc(12.351,0,r,-Math.PI/2,Math.PI/2,20),
        ...arc(-12.351,0,r,Math.PI/2,3*Math.PI/2,20),[12.351,-r]];
      line(outer,oval,.095,.013);
    }
    for (const s of signs) {
      const at: Face=(x,y,z=0)=>outer(s*x,y,s*z);
      fill(track,[[8.23,-2.429],[14,-2.429],[14,2.429],[8.23,2.429]].map(([x,z])=>planPoint(at,x,z)),.004);
      line(at,[[14,-2.429],[8.23,-2.429],[8.23,2.429],[14,2.429]],.085,.038);
      line(at,arc(8.234,0,1.802,0,Math.PI*2,24),.083,.041);
      line(at,arc(12.437,0,6.744,Math.PI/2,Math.PI*1.5,28));
      box(steel,15.156,1.523,0,.213,3.24,.267,at);
      box(granite,15.156,.116,0,.642,.36,.794,at);
      box(steel,14.013,3.047,0,2.422,.133,.175,at);
      steel.strut(at(15.15,2.021),at(13.626,3.007),.135);
      box(white,12.794,3.291,0,.142,1.11,1.795,at);
      box(track,12.63,2.95,0,.288,.094,.152,at);
      const rim=(i: number): Vec3=>at(12.314+.232*Math.cos(i*Math.PI/6),2.959,.232*Math.sin(i*Math.PI/6));
      for (let j=0;j<12;j++) track.strut(rim(j),rim(j+1),.053);
    }

    // Open steps and paths around the sports grounds. The tree rows
    // stop at each porch and the residential access to the southeast.
    strip(granite,[[22.214,-.397],[55.788,-.321],[56.134,25.089],[22.21,24.973],[22.214,-.397]],.488,-.004);
    strip(paving,[[-37.342,-1.394],[-35.145,22.489],[-28.692,31.694],[-4.777,33.398],[7.011,37.345]],3.553,-.02);
    strip(paving,[[-15.701,5.866],[-16.381,12.771],[-26.408,19.172],[-34.621,18.848]],2.816,-.013);
    fill(lawn,[[-47.813,-19.544],[-32.654,-19.118],[-32.029,-3.924],[-40.253,-3.831],
      [-38.362,21.198],[-44.65,30.143],[-49.358,30.302]],-.015);
    alley([-44.711,-17.881],[-45.831,27.838],6,8.526,.791);
    alley([-35.757,-16.661],[-35.318,-6.447],2,5.693);
    fill(lawn,[[-31.811,6.774],[-18.841,7.093],[-18.786,11.739],[-27.366,17.121],[-31.024,17.272]],-.011);
    alley([-31.098,11.542],[-20.234,10.511],2,6.043);
    fill(lawn,[[-31.342,21.322],[-25.269,21.016],[-14.057,13.892],[-13.16,7.185],
      [-6.574,6.842],[-2.241,28.954],[-26.536,29.693]],-.015);
    alley([-25.494,25.091],[-3.441,24.431],3,7.422);
    alley([-10.487,7.194],[-9.179,21.086],2,6.815);
    shrubs([-23.666,26.885],[-5.717,26.391],1.94);
    k.bench([-25.609,20.567],[-22.77,18.763]);
    k.bench([-13.736,28.751],[-10.096,28.853]);

    fill(lawn,[[-31.072,-22.544],[1.386,-22.946],[15.786,-32.802],[35.121,-44.954],
      [54.171,-24.039],[2.042,-19.376],[-31.182,-19.23]],-.019);
    alley([-29.981,-21.197],[.681,-21.616],5,6.241);
    alley([5.727,-22.149],[29.77,-40.11],4,7.832);
    alley([13.893,-23.481],[36.704,-26.423],3,7.349);
    shrubs([3.547,-20.464],[36.579,-23.211],1.827);
    fill(lawn,[[58.811,-25.366],[101.311,-54.163],[108.831,-44.097],[80.014,-20.074],
      [71.114,-16.73],[65.517,-23.373]],-.015);
    alley([65.136,-25.471],[102.819,-50.111],6,7.367,.693);
    alley([75.351,-21.393],[103.617,-44.832],5,6.613,.998);
    shrubs([71.443,-22.081],[97.573,-39.745],2.183);
    fill(lawn,[[58.168,-1.694],[69.752,-2.479],[73.681,11.194],[60.274,29.659],
      [51.527,33.656],[50.635,28.109],[59.14,17.855]],-.016);
    alley([63.281,-.461],[65.714,12.787],2,7.589);
    alley([64.442,15.368],[53.294,29.053],3,6.732);
    shrubs([64.879,13.044],[54.089,26.497],1.978);
    for (const point of [[22.583,.154],[54.796,.415],[55.053,23.289],[22.915,23.538],
      [-33.448,17.747],[-16.171,30.55],[.874,31.348]] as Plan) k.lamp(point,4.369);

    // A low stone curb and bronze rail follow the residential edge.
    // Keep the access gaps open at the corners.
    function rail(f: Face, bays: number, w: number) {
      const pitch=w/bays;
      k.foundation(granite,0,.213,0,w,.387,f);
      box(paving,0,.246,0,w+.093,.138,.446,f);
      for (const y of [.43,1.394]) box(steel,0,y,0,w,.091,.083,f);
      for (let i=0;i<=bays;i++) {
        const x=-w/2+pitch*i;
        if (i%3===0 || i===bays) {
          box(paving,x,.868,0,.386,1.519,.386,f);
          box(granite,x,1.561,0,.532,.112,.528,f);
        } else box(steel,x,.851,0,.11,1.289,.115,f);
        if (i===bays) continue;
        for (let j=1;j<8;j++) {
          const u=x+pitch*j/8;
          steel.strut(f(u,.445),f(u,1.384),.046);
        }
      }
    }
    rail((x,y,z=0)=>outer(x,y,z-14.626),14,47.663);
    rail((x,y,z=0)=>outer(30.057+z,y,-x),6,19.829);
    fill(lawn,[[26.815,-12.184],[31.807,-10.201],[32.364,9.744],[26.801,12.337]]
      .map(([x,z])=>planPoint(outer,x,z)),-.011);
    shrubs(planPoint(outer,28.132,-10.044),planPoint(outer,28.212,9.991),1.571);
    alley(planPoint(outer,28.317,-10.036),planPoint(outer,28.562,10.183),3,6.485);
    shrubs(planPoint(outer,-21.446,-15.608),planPoint(outer,22.593,-15.417),1.244);

    // Baotun Road sidewalk. This section continues the tree pits beside
    // the shops. Stop well short of the Bansongyuan Road intersection.
    const street: Plan=[[83.66,-90.76],[102.798,-64.892],[118.441,-40.773]];
    strip(paving,street,6.811,.033);
    strip(granite,street,.241,.059,2.763);
    strip(granite,street,.219,.069,3.361);
    for (let i=0;i<6;i++) {
      const a=i<4?street[0]:street[1],b=i<4?street[1]:street[2];
      const q=i<4?(i+.624)/4:(i-3.532)/2;
      const f=localFace(a[0]+q*(b[0]-a[0]),a[1]+q*(b[1]-a[1]),Math.atan2(b[1]-a[1],b[0]-a[0]));
      box(granite,0,.019,-1.774,3.258,.154,1.889,f);
      box(lawn,0,.108,-1.774,3.037,.11,1.662,f);
      const pit=planPoint(f,0,-1.774);
      if (!k.tree(pit,6.622,.16)) k.tree(pit,4.213,.16);
      if (i%2===0) {
        box(steel,2.463,2.215,-1.719,.177,4.68,.191,f);
        box(light,2.463,4.487,-1.719,.257,.533,.256,f);
        box(steel,2.463,4.797,-1.719,.508,.114,.49,f);
      }
    }
    return k.build();
  },
};
