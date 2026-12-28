import { displays } from './space-shanghai-pearl-sky-displays';
import { facing, lid, main, shift, side, TAU, west, type Sky } from './space-shanghai-pearl-sky-kit';

// This is just the fixed loading position. The same centre, bearing and
// sill are used by the separate lift opening in the 339 m capsule. The
// shaft above the local ceiling belongs to the restaurant and mast groups.
export function boarding(k: Sky) {
  const { m, profile, plate, label, drum, rod } = k;
  const { badge } = displays(k);
  const f = shift(facing(west,[0,0]), 0, main);
  const cut = .424;
  profile(m.nickel,[[3,main],[3,lid]],40,west+cut,west+TAU-cut);
  profile(m.nickel,[[3,main+2.35],[3,lid]],7,west-cut,west+cut);
  const gate = shift(f,0,0,3.05);
  for (const s of side) {
    plate(gate,m.nickel,[s*1.063,1.198,-.164],[.426,2.393,.335]);
    plate(gate,m.joint,[s*1.105,1.202,.013],[.488,2.402,.072]);
    plate(gate,m.chrome,[s*.883,1.176,.044],[.066,2.352,.116]);
    const wing = shift(gate, s*1.352,1.266);
    badge(wing,m.night,.904,2.444,.125,.166,.179,s*.143);
    badge(wing,m.ice,.821,2.351,.131,.134,0,s*.143);
    badge(wing,m.white,.782,2.312,.137,.124,0,s*.143);
    badge(wing,m.nickel,.544,1.935,.139,.082,0,s*.143);
    badge(wing,m.white,.506,1.893,.143,.069,0,s*.143);
    for (let j=0;j<3;j++) badge(shift(wing,0,-.773+j*.076),m.blue,.349,.039,.146,.013,0,s*.139);
    plate(gate,m.ice,[s*.854,1.15,.118],[.015,2.279,.012]);
    // Sliding leaves are parked in the side pockets. The 1.70 m opening
    // leads into the visible car instead of terminating at a blank plane.
    plate(f,m.chrome,[s*1.007,1.18,2.737],[.299,2.326,.055]);
    plate(f,m.white,[s*1.211,1.292,1.262],[.124,2.594,2.984]);
    plate(f,m.blue,[s*1.139,1.285,1.218],[.031,2.214,2.712]);
    plate(f,m.chrome,[s*1.114,1.285,1.218],[.039,2.172,2.661]);
    for (const y of [.207,2.324]) plate(f,m.cyan,[s*1.089,y,1.21],[.02,.029,2.704]);
    for (const d of [.211,2.106]) rod(f(s*1.114,.982,d),f(s*1.034,.982,d),.039,m.nickel);
    rod(f(s*1.034,.982,.20),f(s*1.034,.982,2.117),.048,m.chrome,8);
  }
  plate(f,m.night,[0,1.294,-.184],[2.429,2.59,.131]);
  badge(shift(f,0,1.302,-.115),m.cyan,2.139,2.144,.017,.243);
  badge(shift(f,0,1.302,-.115),m.chrome,2.102,2.104,.024,.233);
  for (const d of [2.907,2.971,3.035]) plate(f,m.joint,[0,.017,d],[1.713,.006,.012]);
  plate(f,m.nickel,[0,.007,1.475],[2.327,.014,3.245]);
  plate(f,m.night,[0,2.56,1.31],[2.304,.167,2.893]);
  const centre = f(0,2.458,1.272);
  // Concentric blue and opal strips read as the mirrored overhead well.
  for (let i=0;i<6;i++) {
    const r = .852-.132*i, y = main+2.467-.005*i;
    profile(i%2 ? m.cyan : m.ice,[[r-.027,y],[r,y]],28,0,TAU,[centre[0],centre[2]]);
  }
  for (const s of side) for (const d of [.297,2.268]) {
    drum(m.nickel,f(s*.935,2.437,d),.09,.089,10);
    drum(m.lamp,f(s*.935,2.388,d),.06,.022,10);
  }
  plate(gate,m.white,[0,2.527,-.05],[3.362,.354,.541]);
  plate(gate,m.night,[0,2.557,.237],[1.295,.292,.059]);
  label(gate,'351 m',[0,2.564,.271],.748,.189,m.ice);
  // Segmented flying-saucer canopy above the door.
  const c = gate(0,0,-.757);
  const local = (a: number, r: number, y: number) => gate(Math.sin(a)*r,y,Math.cos(a)*r-.757);
  const base: [number,number] = [c[0],c[2]];
  profile(m.joint,[[1.043,main+2.716],[2.06,main+2.716],[2.06,main+2.91],[1.043,main+2.91]],20,west-1.13,west+1.13,base);
  for (let i=0;i<10;i++) {
    const a = -1.13 + .226*i+.014, b = a+.197;
    k.quad(m.ice,local(a,1.223,2.708),local(b,1.223,2.708),local(b,1.943,2.708),local(a,1.943,2.708));
  }
}
