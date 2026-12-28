import type { Face, Plan } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { leaf, seq, shifted, signs, type Kit } from './space-bund-jardine-kit';

function lantern(k:Kit,f:Face) {
  const {g,m,box,turn,cyl,ring,section}=k;
  box(f,0,3.51,.26,.42,.81,.22,m.iron);
  const side=shifted(f,.096,.29,Math.PI/2);
  section(side,[[0,3.68],[.62,3.68],[.68,3.59],[.41,3.42],[.25,3.24],[0,3.19]],0,.192,m.bronze);
  for(const x of [0,.21])ring(side,.17,3.41,x,.131,.038,m.iron);
  turn(f,0,.808,[[.037,3.29],[.094,3.36],[.057,3.47],[.14,3.55],[.15,3.62],[.31,3.69],[.31,3.77]],m.iron,8);
  cyl(f,0,4.082,.808,.274,.637,m.lamp,.361,8);
  for(const i of seq(8)){
    const a=Math.PI*i/4,s=Math.sin(a),c=Math.cos(a);
    g.beam(f(.277*s,3.747,.808+.277*c),f(.36*s,4.41,.808+.36*c),.041,m.iron);
  }
  turn(f,0,.808,[[.36,4.39],[.427,4.415],[.427,4.464],[.35,4.49],[.082,4.615],[.029,4.696]],m.iron,8);
  cyl(f,0,4.68,.808,.038,.09,m.brass,.015,8);
}

function foyer(k:Kit,f:Face) {
  const {m,box,rect,lip,cyl}=k;
  // The open inner doors and their fixed sidelights belong to bund27Hall.
  box(f,0,.208,-2.16,3.13,.127,5.39,m.pavement);
  box(f,0,.252,-1.732,3.05,.09,.29,m.bronze);
  for(const s of signs){
    const wall=shifted(f,s*1.521,-3.21,s*Math.PI/2);
    rect(wall,0,2.01,0,3.31,3.56,m.warm);
    lip(wall,0,.58,.044,3.3,.63,.062,m.bronze);
    lip(wall,s*.84,1.57,.433,1.19,2.58,.444,m.iron);
    lip(wall,s*.84,1.57,.453,1.011,2.414,.023,m.bronze);
    for(const t of signs)lip(wall,s*.84+t*.416,1.57,.466,.036,2.22,.017,m.iron);
    box(f,s*1.286,1.629,-1.63,.447,2.753,.247,m.bronze);
    for(const u of [1.078,1.159,1.449])
      lip(f,s*u,1.629,-1.463,.044,2.75,.046,m.iron);
    lip(f,s*1.292,.469,-1.404,.508,.43,.163,m.iron);
    for(const z of [-1.209,-.86])cyl(f,s*1.265,.281,z,.088,.027,m.iron,.086,10);
  }
  box(f,0,3.39,-3.195,3.121,.18,3.316,m.shadow);
  box(f,0,3.31,-3.27,2.82,.11,2.46,m.warm);
  box(f,0,3.25,-3.27,2.12,.048,.386,m.alcove);
}

export function mainPortal(k:Kit,f:Face) {
  const {m,box,rect,lip,section,raised,print,ring}=k;
  foyer(k,f);
  for(const s of signs){
    lantern(k,shifted(f,2.54*s));
    // Shallow relief of the bundled staves on the granite jamb.
    const jamb=shifted(f,s*1.531,-.784,s*Math.PI/2);
    for(const u of [-.532,.532]){
      lip(jamb,u,3.118,.044,.13,5.214,.06,m.warm);
      for(const i of seq(8)){
        const y=.591+i*.641;
        lip(jamb,u,y,.065,.156,.081,.038,m.edge);
        for(const d of signs)
          section(jamb,[[u-.06*d,y+.102],[u+.062*d,y+.48],[u+.062*d,y+.57],[u-.06*d,y+.185]],.054,.018,m.edge);
      }
    }
    lip(jamb,0,5.77,.068,1.216,.157,.089,m.rock);
    // Two staggered projectors on the inner cheek illuminate the lettering.
    for(const y of [3.284,3.939]){
      const light=shifted(jamb,-.146*s,.081,s*.78);
      box(jamb,-.146*s,y-.096,.051,.136,.139,.092,m.steel);
      lip(light,0,y-.039,.057,.075,.189,.094,m.steel);
      lip(light,0,y+.041,.139,.171,.108,.124,m.steel);
      rect(light,0,y+.041,.143,.128,.073,m.alcove);
    }
    for(const u of [-.492,.492])ring(jamb,u,5.806,.079,.074,.026,m.edge,undefined,8);
    box(f,s*.838,5.426,-1.456,.128,1.944,.189,m.iron);
    lip(f,s*.839,6.282,-1.308,.173,.26,.077,m.bronze);
    lip(f,s*.852,4.973,-1.268,.152,.09,.12,m.bronze);
    for(const x of [.32,.48,.64,.8])
      lip(f,s*x,3.347,-1.415,.023,.68,.047,m.bronze);
    for(const j of seq(8))
      lip(f,s*(.234+.082*j),4.141,-1.387,.042,.265,.06,m.iron);
    for(const a of [.87,1.57,2.27])section(f,leaf(s*.859,4.143,s*a,.113,.243),-1.408,.036,m.bronze);
  }
  const left=shifted(f,-1.531,-.819,-Math.PI/2);
  lip(left,0,2.044,.076,.338,.466,.069,m.brass);
  print(left,'27',0,2.088,.086,.183,.127,m.bronze);
  print(left,labels.bundZhongshan,0,1.982,.087,.238,.046,m.bronze);

  const span=3.073;
  rect(f,0,3.366,-1.475,span,.824,m.window[0]);
  lip(f,0,4.161,-1.441,span,.537,.166,m.bronze);
  for(const [y,h,z] of [[2.969,.131,-1.326],[3.08,.051,-1.38],[3.696,.071,-1.349],
      [3.816,.166,-1.363],[3.93,.04,-1.342],[4.404,.083,-1.326],[4.512,.138,-1.279]])
    lip(f,0,y,z,span,h,.284,m.bronze);
  for(const y of [3.274,3.637])lip(f,0,y,-1.362,2.891,.023,.06,m.bronze);
  for(const y of [3.194,3.436])lip(f,0,y,-1.324,2.882,.014,.145,m.bronze);
  lip(f,0,4.141,-1.327,.426,.38,.114,m.fabric);
  print(f,'27',0,4.187,-1.313,.237,.143,m.bronze);
  print(f,labels.bundZhongshan,0,4.042,-1.312,.318,.059,m.bronze);
  raised(f,labels.bundJardineLintel,0,3.46,-1.321,2.093,.312,m.brass,.035);
  print(f,labels.bundJardineCaption,0,3.19,-1.318,1.494,.119,m.brass);

  // Pediment within the lunette. The deep arch above is coffered.
  section(f,[[-.998,6.324],[0,6.724],[.998,6.324]],-1.51,.174,m.bronze);
  for(const s of signs){
    section(f,[[0,6.725],[s*1.092,6.289],[s*1.092,6.418],[0,6.857]],-1.45,.196,m.iron);
    section(f,leaf(0,6.438,s*1.316,.102,.363),-1.349,.047,m.iron);
  }
  lip(f,0,6.34,-1.269,2.18,.102,.273,m.iron);
  ring(f,0,6.536,-1.298,.084,.028,m.iron);
  // Each rosette sits on a facet tangent to the arch. Its local normal
  // points toward the centre of the opening, so it is visible from below.
  for(const i of seq(11)) {
    const a=(i-5)*Math.PI/13,c=Math.cos(a),s=Math.sin(a);
    const soffit:Face=(u,v,d=0)=>f((1.501-d)*s+u*c,6.25+(1.501-d)*c-u*s,v);
    for(const z of [-.409,-1.131]){
      lip(soffit,0,z,.013,.326,.545,.042,m.shadow);
      ring(soffit,0,z,.047,.103,.029,m.rock,.135,8);
      section(soffit,seq(12).map(j=>{
        const r=j%2?.053:.113;
        return [r*Math.sin(j*Math.PI/6),z+r*Math.cos(j*Math.PI/6)];
      }),.022,.034,m.warm);
    }
  }
}

export function cornerPortal(k:Kit,f:Face){
  const {m,box,lip,rect,section}=k;
  box(f,0,.18,-.297,3.76,.193,1.494,m.pavement);
  rect(f,0,2.084,-.649,3.073,3.801,m.bronze);
  lip(f,0,2.043,-.649,2.696,3.72,-.448,m.bronze);
  const bronzeDoor:Plan=[[-.18,-.16],[.18,-.16],[.18,.16],[-.18,.16]];
  for(const s of signs) {
    box(f,s*1.591,2.042,.028,.471,3.643,.592,m.rock);
    lip(f,s*1.591,2.025,.381,.274,3.32,.071,m.warm);
    lip(f,s*1.59,3.786,.429,.687,.215,.613,m.edge);
    lip(f,s*1.59,.537,.42,.583,.576,.521,m.warm);
    lip(f,s*1.335,1.942,-.187,.136,3.317,.522,m.bronze);
    rect(f,s*.655,1.979,-.593,1.306,3.47,m.iron);
    for(const col of seq(3))for(const row of seq(7)){
      const x=s*(.222+.41*col), y=.598+.427*row;
      lip(f,x,y,-.551,.367,.354,.062,m.bronze);
      section(f,bronzeDoor.map(([u,v])=>[x+u*.763,y+v*.81]),-.546,0,m.iron);
    }
    lip(f,s*.109,1.768,-.412,.066,.523,.159,m.brass);
  }
  box(f,0,4.066,-.134,3.956,.473,1.09,m.rock);
  box(f,0,4.375,.133,4.413,.161,1.016,m.edge);
  lip(f,0,4.753,.212,3.839,.625,.867,m.warm);
  lip(f,0,5.132,.305,4.021,.139,.976,m.edge);
}
