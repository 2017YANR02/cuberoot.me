import { block, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Yaohua Park, north of the riverside post. OSM ways 298135192 and
// 71118319 share this edge. The two concrete fingers, chamfered basin,
// meadow and the pale lines through the grass are visible in the ortho.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214325/439040
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214326/439040
// https://www.iflaapr.com/sites/default/files/content-files/IFLA%20APR%202019%20LA%20Excellence/IFLA_APR_LA_ParksOpenSpace_EX_P2.pdf#page=7
const north = 9006.3, bend = 9069.4, south = 9160.7;
const bank = (z: number) => z < bend ? -3252.3 + (z - north) * 20.1 / 63.1
  : -3232.2 + (z - bend) * 34.6 / 91.3;
const track: Plan = [
  [-3177,north],[-3173,9015],[-3167,9029],[-3161,9041],[-3152,9053],
  [-3143,9064],[-3135,9078],[-3126,9094],[-3121,9106],[-3119,9114],
  [-3118,9122],[-3115,9132],[-3110,9140],[-3105,9147],[-3098,south],
];
const at = (x: number, y: number, z: number): Vec3 => [x + 3180, y, z - 9080];
const edge = (z: number, dx: number, y: number) => at(bank(z) + dx, y, z);

export const bankAA09: ShanghaiSite = {
  key: 'bankAA09', ways: [],
  build(lots, material) {
    const { g, finish, group } = block('Yaohua meadow and old landing', [-3180,9080], lots, material);
    const stone = new Members(g, exteriorFinish(finish('Promenade coping',0xcecbc0,.02,.86,.045),'court'));
    const cast = new Members(g, exteriorFinish(finish('Old pile caps',0x90877b,.025,.9,.03),'cladding'));
    const iron = new Members(g, finish('Dark rails and trunks',0x373b34,.14,.78,.025));
    const lamp = new Members(g, finish('Shielded warm lenses',0xffdc9b,.04,.41,2.32));
    const red = new Members(g, exteriorFinish(finish('Jogging surface',0xb26062,.01,.92,.038),'tarmac'));
    const pine = new Members(g, bedding(finish('Deep shelter',0x305b38,.01,.94,.05)));
    const leaf = new Members(g, bedding(finish('Camphor',0x507f40,.01,.91,.056)));
    const grass = new Members(g, bedding(finish('Meadow and fresh growth',0x85a950,.01,.94,.062)));
    const spray = new Members(g, plantMaterial(finish('Fine branch sprays',0xd5e6b8,.01,.89,.017)));

    // Section widths at constant z keep both neighbouring decks continuous.
    // The retaining edge draws in around existing building way/865188862.
    const section = (z: number) => {
      const f = Math.min(1, Math.max(0, (z - 9140) / (south - 9140)));
      const toe = z < 9096 || z > 9118 ? 11.5 : 11.5 - 5.4 * Math.min(1,(z-9096)/5,(9118-z)/5);
      const outer = -.295*1.07 - .27*f, c = -.34*1.07 - .31*f;
      const lane = 4.14*1.07*(1-f) + 3.8*f;
      return { outer, c, lane, toe };
    };
    const stations = [north,bend,9096,9101,9113,9118,9140,south];
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i-1], b = stations[i], p = section(a), q = section(b);
      // West face on the left, upper surfaces read from the river inland.
      const strip = (m: Members, l: number, r: number, y: number, u: number, v: number, h: number) =>
        m.quad(edge(a,l,y),edge(b,r,y),edge(b,v,h),edge(a,u,h));
      strip(cast,p.outer,q.outer,-1.23,p.outer,q.outer,2.695);
      strip(iron,p.outer-.016,q.outer-.016,.07,p.outer-.016,q.outer-.016,.43);
      strip(iron,p.outer-.012,q.outer-.012,2.51,p.outer-.012,q.outer-.012,2.61);
      strip(stone,p.outer,q.outer,2.695,p.c,q.c,2.695);
      strip(stone,p.c,q.c,2.695,p.c,q.c,2.985);
      strip(stone,p.c,q.c,2.985,p.c+.7276,q.c+.7276,2.985);
      strip(stone,p.c+.7276,q.c+.7276,2.985,p.c+.7276,q.c+.7276,2.72);
      strip(stone,p.c+.7276,q.c+.7276,2.72,p.lane,q.lane,2.72);
      strip(grass,p.lane,q.lane,2.72,p.toe,q.toe,-.18);
      // Cut all four rail faces at the same station as the coping.
      for (const height of [3.31,3.62,3.96]) {
        const r=height>3.9 ? .037 : .018, l=p.c+.36, t=q.c+.36;
        strip(iron,l-r,t-r,height-r,l-r,t-r,height+r);
        strip(iron,l-r,t-r,height+r,l+r,t+r,height+r);
        strip(iron,l+r,t+r,height+r,l+r,t+r,height-r);
        strip(iron,l+r,t+r,height-r,l-r,t-r,height-r);
      }
    }
    for (let z = north+1.38; z < south; z+=2.76) {
      const d = section(z).c+.36;
      iron.strut(edge(z,d,2.97),edge(z,d,3.96),.062);
    }
    for (const z of [9018,9045,9073,9099,9127,9153]) {
      const d = section(z).lane-.19;
      iron.strut(edge(z,d,2.71),edge(z,d,6.85),.112,6);
      iron.strut(edge(z,d,2.71),edge(z,d,3.12),.205,6);
      iron.strut(edge(z,d,6.8),edge(z,d-.95,6.8),.132,4,.21);
      lamp.strut(edge(z,d-.33,6.705),edge(z,d-.93,6.705),.075,4,.185);
      // Recessed light under the cap, clear of the old landing decks.
      if (z<9068 || z>9122) {
        const face=section(z).outer-.057;
        lamp.strut(edge(z-.53,face,2.448),edge(z+.53,face,2.448),.088);
      }
    }
    // Footway 1382595827 crosses the bank diagonally. Keep each tread
    // above the planted grade and end level with the existing lower path.
    const tread = (n: number, h: number, side: number) => {
      const z = 9086.8 - n*4.52/16 + side*1.34;
      return edge(z,4.4298 + n*(11.5-4.4298)/16,h);
    };
    for (let j=0;j<16;j++) {
      const y = 2.72-j*2.71/16, lo = 2.72-(j+1)*2.71/16;
      stone.quad(tread(j,y,-1),tread(j,y,1),tread(j+1,y,1),tread(j+1,y,-1));
      cast.quad(tread(j+1,y,-1),tread(j+1,y,1),tread(j+1,lo,1),tread(j+1,lo,-1));
      for (const s of [-1,1]) {
        const u=tread(j,y,s), v=tread(j+1,y,s);
        const base=tread(j,2.706-j*2.9/16,s), toe=tread(j+1,2.706-(j+1)*2.9/16,s);
        if (s>0) stone.quad(u,base,toe,v);
        else stone.quad(u,v,toe,base);
      }
    }
    for (const s of [-1,1]) {
      iron.strut(tread(0,3.69,s),tread(16,.98,s),.07);
      for (let n=0;n<=16;n+=4) {
        const y = 2.72-n*2.71/16;
        iron.strut(tread(n,y-.03,s),tread(n,y+.97,s),.056);
      }
    }
    // Keep the separations between the narrow head, the open basin and
    // the old quay. The pile grid and section depths are estimates.
    const landing = (outline: Plan) => {
      const points: Plan = outline.map(([x,z])=>[x+3180,z-9080]);
      g.extrude({points},1.87,.62,cast.material);
    };
    landing([[-3262.6,9080.3],[bank(9068.9)-.25,9068.9],[bank(9073.2)-.25,9073.2],[-3260.9,9084.1]]);
    landing([[-3253.9,9101.8],[bank(9091.1)-.25,9091.1],[bank(9098.4)-.25,9098.4],
      [-3241.3,9105.9],[-3244,9111.7],[-3240.3,9121.6],[-3234.5,9124.1],
      [bank(9116.5)-.25,9116.5],[bank(9121.9)-.25,9121.9],
      [-3236,9131.1],[-3234.1,9136],[-3240.3,9137.9]]);
    const piles = (x: number, z: number, dx: number, dz: number, count: number, width: number) => {
      for (let i=0;i<count;i++) {
        const u=x+dx*i, v=z+dz*i;
        cast.strut(at(u,-.84,v),at(u,1.92,v),width);
        iron.strut(at(u,.04,v),at(u,.49,v),width+.052);
      }
    };
    piles(-3260.1,9081.8,5.25,-2.09,6,.86);
    piles(-3251.7,9102.4,5.21,-1.99,6,.94);
    piles(-3250,9106.5,5.21,-1.99,6,.94);
    piles(-3240,9130.5,5.1,-1.97,6,.9);
    piles(-3248.2,9111.8,2.23,5.65,5,1.07);
    for (let j=0;j<7;j++) {
      const z=9102.85+5.37*j, x=-3253.9+(z-9101.8)*13.6/36.1-.115;
      iron.strut(at(x,-.57,z),at(x,2.44,z),.37);
    }

    // Transverse pile caps below the exposed outer gallery.
    for(let j=0;j<6;j++) {
      const x=-3252.8+2.24*j, z=9104.6+5.68*j;
      cast.strut(at(x,1.64,z),at(x+5.3,1.64,z-2.04),.78,4,.56);
    }
    for (let i=1;i<track.length;i++) {
      const [x,z]=track[i-1], [u,v]=track[i];
      const pave = (m: Members,l: number,r: number) => m.quad(at(x+l,.036,z),at(u+l,.036,v),
        at(u+r,.036,v),at(x+r,.036,z));
      pave(stone,-1.5,-1.425); pave(red,-1.425,1.425); pave(stone,1.425,1.5);
    }

    // OSM 441860473, smooth asphalt over the original two-metre trace.
    const cycle: Plan = [[-3133.16,north],[-3132,9008.6],[-3130.6,9011.3],
      [-3104.3,9061.7],[-3090.4,9088.6],[-3077,9120.7],[-3068.5,9141.6],[-3060.62,south]];
    for (let i=1;i<cycle.length;i++) {
      const [x,z] = cycle[i-1], [u,v] = cycle[i];
      iron.quad(at(x-2.55,.047,z),at(u-2.55,.047,v),at(u+2.55,.047,v),at(x+2.55,.047,z));
      const marking = (dx: number, a: number, b: number) => {
        const p = (d: number, t: number) => at(x+dx+d+t*(u-x),.065,z+t*(v-z));
        stone.quad(p(-.04,a),p(-.04,b),p(.04,b),p(.04,a));
      };
      for (const side of [-2.36,2.36]) marking(side,0,1);
      const n = Math.max(1,Math.round(Math.hypot(u-x,v-z)/4));
      for (let j=0;j<n;j++) marking(0,(j+.12)/n,(j+.55)/n);
    }
    // The old grass is at local -.10, paths at .01. The new meadow
    // meets the verge at the north seam and stays below every original walk.
    function east(line:Plan,z:number) {
      const i=Math.max(1,line.findIndex(p=>p[1]>=z));
      const [x0,z0]=line[i-1], [x1,z1]=line[i];
      return x0+(x1-x0)*(z-z0)/(z1-z0);
    }
    const cuts=[...new Set([...stations,...cycle.map(p=>p[1]),...track.map(p=>p[1])])].sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i++) {
      const z=cuts[i-1], v=cuts[i];
      const toe=(a:number)=>edge(a,section(a).toe-.27,-.053);
      const inner=(a:number,d:number)=>at(east(track,a)+d,-.053,a);
      const rim=(a:number)=>at(east(cycle,a)-2.53,-.053,a);
      grass.quad(toe(z),toe(v),inner(v,-1.49),inner(z,-1.49));
      grass.quad(inner(z,1.49),inner(v,1.49),rim(v),rim(z));
    }
    // Crown centres in the four belts, estimated from the orthophoto.
    // Preserve both diagonal footways and the wide opening in the meadow.
    const westGrove: Plan = [
      [-3228,9012],[-3203.2,9014.1],[-3221.9,9019.5],[-3232.1,9022.2],[-3218.8,9028.7],
      [-3210.7,9031.4],[-3224.3,9034.2],[-3195.4,9034.8],[-3231.1,9035.2],[-3203.2,9041.3],
      [-3228,9042.3],[-3217.1,9044],[-3201.2,9048.8],[-3210.7,9050.5],[-3225.6,9050.8],
      [-3195.7,9053.2],[-3216.1,9056.3],[-3208.6,9061.4],[-3221.2,9062.1],[-3219.5,9068.2],
      [-3186.5,9073.3],[-3215.8,9077.1],[-3197.1,9078.4],[-3203.9,9085.6],[-3192,9086.3],
      [-3208.3,9089],[-3193,9094.1],[-3198.4,9100.2],[-3188.2,9106],[-3195.4,9113.2],
      [-3178.7,9114.2],[-3188.9,9125.1],[-3192.7,9129.5],[-3182.8,9137.4],[-3190.3,9141.1],
      [-3177.3,9153.4],[-3183.5,9153.4],
    ];
    const eastGrove: Plan = [
      [-3179,9014.1],[-3163.1,9015.8],[-3155.6,9018.8],[-3180.4,9021.2],[-3164.4,9021.6],
      [-3161.7,9028.4],[-3171.9,9029.1],[-3139.3,9034.8],[-3151.8,9035.2],[-3130.4,9035.9],
      [-3144.4,9041],[-3151.2,9047.8],[-3124.3,9048.5],[-3136.5,9048.8],[-3130.7,9056],
      [-3143,9056.6],[-3121.6,9059.4],[-3153.9,9059.7],[-3114.4,9063.8],[-3130.1,9066.2],
      [-3145.7,9066.2],[-3121.9,9073.3],[-3112.7,9076.4],[-3127.7,9083.2],[-3106.6,9084.2],
      [-3120.9,9088.3],[-3106.3,9093.4],[-3112,9112.5],[-3097.4,9113.5],[-3089.3,9120.3],
      [-3103.9,9123.4],[-3127.7,9125.4],[-3094.7,9128.5],[-3085.9,9130.6],[-3108.3,9130.9],
      [-3100.1,9136.3],[-3088.2,9140.4],[-3103.2,9143.8],[-3079.4,9144.9],[-3091.3,9150],
      [-3073.9,9151.3],[-3084.1,9154.4],
    ];
    const southGrove: Plan = [
      [-3137.6,9126.8],[-3142.7,9129.5],[-3133.5,9131.9],[-3150.1,9137.4],[-3141.6,9139.7],
      [-3112.4,9142.5],[-3163.1,9144.2],[-3153.5,9144.5],[-3134.5,9145.5],[-3117.8,9148.3],
      [-3098.8,9148.6],[-3154.6,9150.6],[-3162.4,9151.3],[-3139.3,9153],[-3131.8,9153],
      [-3114.1,9153.7],[-3122.2,9153.7],[-3169.5,9155.4],[-3106.6,9155.4],
    ];
    const northGrove: Plan = [
      [-3187.9,9011.7],[-3195,9017.1],[-3189.3,9018.8],[-3201.8,9029.1],[-3201.2,9035.9],
      [-3183.8,9035.9],[-3193,9044.7],[-3185.9,9049.8],[-3163.1,9054.3],[-3173.9,9057],
      [-3156.6,9065.8],[-3172.2,9066.2],
    ];

    let seed=1382595827;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const signed=()=>2*rand()-1;
    const turn=2*Math.PI;
    const off=([x,y,z]:Vec3, a:number, d:number, h:number):Vec3=>
      [x+d*Math.cos(a),y+h,z+d*Math.sin(a)];
    // Blend only the normals belonging to a single leafy fork. Keep the
    // hard edges of the coping and the darker undersides of the crowns.
    grass.flush();
    const shadows = new Members(g,pine.material);
    const normals = new Map<Members,number[]>([[leaf,[]],[grass,[]],[pine,[]]]);
    // A crown is built from asymmetric forks. The lower bowls darken
    // towards their common trunk. Real branch cutouts break up the rims.
    function bough(c:Vec3,r:number,h:number,tone:Members,n:number,phase:number) {
      const facet = (m:Members,a:Vec3,b:Vec3,d:Vec3) => {
        m.triangle(a,b,d);
        const values=normals.get(m)!;
        for (const p of [a,b,d]) {
          const x=(p[0]-c[0])/r, y=(p[1]-c[1])/h+.08, z=(p[2]-c[2])/r;
          const w=.78/Math.hypot(x,y,z);
          values.push(x*w,y*w,z*w);
        }
      };
      const foot=off(c,phase,-.12*r,-.83*h), peak=off(c,phase+.33,.22*r,.94*h);
      const low:Vec3[]=[], high:Vec3[]=[];
      for(let j=0;j<n;j++) {
        const a=phase+turn*(j+.089*signed())/n;
        low.push(off(c,a,r*(.93+.16*signed()),h*(-.2+.21*signed())));
        high.push(off(c,a+.27,r*(.76+.18*signed()),h*(.47+.19*signed())));
      }
      for(let j=0;j<n;j++) {
        const k=(j+1)%n;
        facet(pine,foot,low[j],low[k]);
        const sideTone=rand()<.13 ? pine : tone;
        facet(sideTone,low[j],high[j],high[k]);
        facet(sideTone,low[j],high[k],low[k]);
        facet(rand()<.11 ? grass : tone,peak,high[k],high[j]);
        if (j%2===0 && n<6) continue;
        const a=phase+j*turn/n, t=off(c,a,r*.51,h*(j%2?.14:-.31));
        const tip=off(t,a+.34*signed(),r*(.74+.14*signed()),h*(j%2?.81:.31)+.18*signed());
        const roll=.32*r*signed(), w=.39*r;
        const side = (p:Vec3,s:number) => off(p,a+Math.PI/2,s*w,s*roll);
        spray.quad(side(t,-1),side(tip,-1),side(tip,1),side(t,1),.002,.995,.445,.005);
      }
    }
    function tree([x,z]:Point,baseHeight:number,span:number) {
      const spin=turn*rand(), h=baseHeight*(1+.234*signed());
      // Circumscribed radius of way/865188862, with room for the sprays.
      const shedGap=Math.hypot(x+3206.85,z-9106.45)-5.75;
      const margin=Math.min(z-north,south-z,shedGap);
      const r=Math.min(margin*.67,span*(.87+.23*rand())+.078*(h-baseHeight));
      const root=at(x,-.24,z), fork=off(root,spin,.11*r,.34*h);
      const crown=off(fork,spin+.67,.13*r,.34*h);
      iron.strut(root,fork,h*.036,5);
      const light=rand(), tone=light<.23?pine:light>.84?grass:leaf;
      bough(crown,r*.81,h*.35,tone,6,spin);
      for(const s of [-1,1]) {
        const a=spin+s*(1.73+.39*signed()), end=off(fork,a,r*.56,h*(.18+.042*signed()));
        iron.strut(fork,end,h*.022,3);
        bough(end,r*(.58+.086*signed()),h*.211,s<0 && light<.67?pine:leaf,4,a);
      }
      // Contact shade lies between existing grass (-.10) and walk (.01).
      const shade=at(x,-.018,z), bounds:Vec3[]=[];
      for(let i=0;i<6;i++) bounds.push(off(shade,spin+turn*i/6,r*(.89+.14*signed()),-.021));
      for(let i=0;i<6;i++) shadows.triangle(shade,bounds[(i+1)%6],bounds[i]);
    }
    westGrove.forEach(p=>tree(p,11.4,6.68));
    eastGrove.forEach(p=>tree(p,12.3,6.43));
    southGrove.forEach(p=>tree(p,9.8,5.51));
    northGrove.forEach(p=>tree(p,9.7,5.27));
    const fringe:Plan = [[-3238,9014.2],[-3235,9028.8],[-3223,9045.5],[-3204.7,9096],
      [-3201.2,9116],[-3197,9122],[-3185.4,9146.6]];
    fringe.forEach(p=>tree(p,8.6,4.19));
    for(const [m,values] of normals) m.flush(geometry=>{
      const normal=geometry.getAttribute('normal');
      for(let i=0;i<normal.count;i++) {
        const x=values[3*i]+normal.getX(i)*.22;
        const y=values[3*i+1]+normal.getY(i)*.22;
        const z=values[3*i+2]+normal.getZ(i)*.22;
        const n=Math.hypot(x,y,z);
        normal.setXYZ(i,x/n,y/n,z/n);
      }
    });
    shadows.flush();

    // Broken understory follows the west windbreak and edges of the
    // clearing. Keep the ramps, running surface and diagonal paths open.
    const thickets:Plan = [
      [-3236,9015],[-3234,9020],[-3231,9024],[-3230,9034],[-3226,9040],
      [-3223,9049],[-3220,9055],[-3216,9065],[-3215,9071],[-3215.7,9073],
      [-3207,9095],[-3199,9098],[-3194,9104],[-3198,9116],[-3195,9120],
      [-3191,9129],[-3187,9136],[-3185,9144],[-3180,9151],
      [-3198,9078],[-3189,9085],[-3186,9092],[-3182,9101],[-3177,9114],
      [-3170,9148],[-3162,9144],[-3154,9138],[-3145,9132],[-3139,9127],
      [-3132,9122],[-3143,9076],[-3148,9070],[-3151,9066],[-3164,9059],
      [-3187,9023],[-3196,9028],[-3193,9041],[-3208,9055],[-3201,9051],
    ];
    for(const [x,z] of thickets) {
      const radius=2.27+.94*rand(), h=.81+1.62*rand();
      const base=at(x,-.14,z), crown=off(base,turn*rand(),.63,h);
      const roots:Vec3[]=[], rim:Vec3[]=[];
      for(let j=0;j<6;j++) {
        const a=turn*j/6+.23*signed(), d=radius*(1+.18*signed());
        roots.push(off(base,a,d,0));
        rim.push(off(base,a+.24,.84*d,h*(.63+.21*signed())));
      }
      for(let j=0;j<6;j++) {
        const k=(j+1)%6;
        (rand()<.4?leaf:pine).quad(roots[j],rim[j],rim[k],roots[k]);
        (rand()<.21?grass:leaf).triangle(crown,rim[k],rim[j]);
        if(j%2===0) {
          const side=(s:number,y:number)=>off(rim[j],j*turn/6+Math.PI/2,s*.68,y);
          spray.quad(side(-1,-.49),side(-1,.73),side(1,.73),side(1,-.49),.002,.995,.445,.005);
        }
      }
    }

    // The middle of the opening is taller grass with a narrow mown
    // perimeter. Tuck its outer contour into the level turf on all sides.
    const beds = [
      [-3172,-3162,9070],[-3179,-3152,9076],[-3176,-3147,9083],
      [-3172,-3146,9091],[-3169,-3141,9097],[-3167,-3137,9103],
      [-3165,-3139,9110],[-3160,-3145,9118],[-3158,-3150,9122],
    ];
    let previous:Vec3[]=[];
    for (let i=0;i<beds.length;i++) {
      const [left,right,z]=beds[i], row:Vec3[]=[];
      for (let j=0;j<=6;j++) {
        const border=!i || i===beds.length-1 || !j || j===6;
        const x=left+(right-left)*(j+.22*signed())/6;
        const y=border ? -.067 : .13+.39*rand();
        const point=at(x,y,z+1.38*signed());
        row.push(point);
        if (i && j) grass.quad(previous[j-1],row[j-1],point,previous[j]);
        if (!border) {
          const a=rand()*turn;
          const side=(d:number,h:number)=>off(point,a,d,h);
          spray.quad(side(-.48,-.23),side(-.48,.46),side(.48,.46),side(.48,-.23),.002,.995,.445,.005);
        }
      }
      previous=row;
    }
    for (const m of [stone,cast,iron,lamp,red,pine,leaf,grass,spray]) m.flush();
    return group();
  },
};
