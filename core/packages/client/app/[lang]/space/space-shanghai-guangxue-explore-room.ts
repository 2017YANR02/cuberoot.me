import { facing, signs, type TeaRoom } from './space-shanghai-guangxue-explore-kit';

export const floorLevel = .131;
export const transition = 12.309;
export const track = (index: number) => -.481 - .704 * index;

// The two finish zones have one continuous slab. The small skew at the
// southwest corner follows the two existing street edges.
export function envelope(room: TeaRoom) {
  const { m, shop: f, huqiu, flank, box, quad, rect, top } = room;
  const y = floorLevel, bed = y - .002;
  box(f,9.289,.049,-3.265,17.67,.16,6.292,m.joint);
  const xAt = (n: number) => .031 + .0611 * n;
  quad(m.joint, f(xAt(.129),bed,-.129), f(.454,bed,-.129),
    f(.454,bed,-6.409), f(xAt(6.409),bed,-6.409));
  // Stacked bond like the fired pavers photographed beside the island.
  const columns = 90, rows = 26;
  const sx = (transition-.481)/columns, sz = 6.184/rows;
  for (let j=0; j<rows; j++) {
    const a = -.166 - (j+1)*sz;
    for (let i=0; i<columns; i++) {
      const x = .481+i*sx;
      const mat = ((i*37+j*17+i*j*5) % 19 < 3) ? m.warm : m.brick;
      top(f,x+.0017,x+sx-.0017,a+.0016,a+sz-.0016,y,mat);
    }
  }
  for (let j=0; j<31; j++) {
    const d = -.146-j*.201;
    const pitch = 1.727+j%4*.073;
    for (let i=-1; i<4; i++) {
      const x = transition+i*pitch+(j%3)*.568;
      const a = Math.max(transition+.008,x+.0017), b = Math.min(18.087,x+pitch-.0017);
      if (b>a+.025) top(f,a,b,d-.198,d,y,(i+j*3)%7===0 ? m.walnut : m.wood);
    }
  }
  box(f,transition,.127,-3.254,.014,.011,6.171,m.bronze);

  // Warm mineral plaster turns to a white lounge at the bar. Both rear
  // walls terminate before the existing service core and ground-floor cap.
  box(f,6.417,1.529,-6.423,11.898,3.058,.146,m.clay);
  box(f,15.23,1.534,-6.426,5.779,3.067,.143,m.wood);
  box(f,18.105,1.549,-3.39,.142,3.082,6.166,m.plaster);
  box(f,17.995,.165,-2.658,.081,.081,4.202,m.wood);
  box(f,.646,1.538,-6.222,.509,3.083,.261,m.clay);
  box(f,.647,1.524,-.744,.222,3.072,.229,m.dark);
  box(f,.752,1.538,-.719,.356,3.041,.262,m.clay);
  // Deep masonry piers stay in the original building. These are the
  // plaster reveals on their inner faces, including the skewed corner.
  for (const [l,r,side] of [[4.422,4.873,0],[9.433,9.889,0],[12.211,12.667,1],[17.969,18.121,1]]) {
    const c=(l+r)/2, mat=side ? m.plaster : m.clay;
    box(f,c,1.58,-.674,r-l+.005,2.919,.135,mat);
    for (const s of signs) {
      box(f,c+s*((r-l)*.5+.009),1.577,-.422,.019,2.912,.598,mat);
    }
  }
  // Bronze ceiling margin next to Huqiu. The two street walls are
  // about 3.5 degrees out of square, hence a varying transom depth.
  box(f,.788,2.998,-3.158,.608,.105,5.772,m.dark);
  box(huqiu,(flank*.378+flank-.731)*.5,3.007,-.438,5.412,.146,.659,m.dark);
  box(f,9.549,2.989,-.281,17.481,.148,.377,m.dark);
  box(f,9.49,2.841,-5.604,17.32,.455,1.816,m.plaster);
  box(f,6.301,2.711,-4.717,10.835,.201,.067,m.clay);
  // Long slotted supply grille above the retail recesses. Each line
  // has its own shadow and is divided by slender bronze stiles.
  for (const [l,r] of [[.882,9.611],[9.805,12.183],[12.419,17.946]]) {
    rect(f,l,r,2.58,2.777,-4.675,m.wood);
    for (let row=0; row<9; row++) {
      const b=2.582+row*.0221;
      rect(f,l+.006,r-.006,b,b+.012,-4.668,m.clay);
    }
    const count = Math.round((r-l)/.353);
    for (let i=0; i<=count; i++) box(f,l+i*(r-l)/count,2.677,-4.663,.009,.192,.014,m.bronze);
  }
  box(f,9.528,2.565,-4.745,17.063,.033,.174,m.ledge);

  // Six shallow circular vaults run parallel with Hong Kong Road. The
  // soffit is formed by actual inward-facing segments, not flat strips.
  const pitch = .704, rise = .168, span = pitch-.022, radius = span*span/(8*rise)+rise*.5;
  const arc = (i: number) => {
    const d = (i/14-.5)*span;
    return 2.772+rise+Math.sqrt(radius*radius-d*d)-radius;
  };
  for (let course=0; course<6; course++) {
    const z0=track(course)-.011;
    for (let i=0; i<14; i++) {
      const a=z0-span*i/14, b=z0-span*(i+1)/14;
      const u=arc(i), v=arc(i+1);
      for (let k=0; k<4; k++) {
        const l=1.051+k*4.253, r=l+4.253;
        quad(m.plaster,f(l,u,a),f(l,v,b),f(r,v,b),f(r,u,a));
      }
      // Dark backing above the west edge of the vaults.
      quad(m.dark,f(1.051,u,a),f(1.051,v,b),f(1.051,3.011,b),f(1.051,3.011,a));
    }
  }
  for (let course=0; course<=6; course++) {
    const z=track(course);
    box(f,9.548,2.867,z,17.014,.232,.025,m.dark);
    box(f,9.556,2.748,z,17.028,.018,.033,m.steel);
  }
  for (const x of [2.038,5.424,8.813,11.952,14.591,16.744]) {
    box(f,x,2.619,-2.598,.023,.023,4.471,m.bronze);
    for (const index of [0,3,6]) box(f,x,2.692,track(index),.007,.14,.007,m.dark);
  }
  spots(room);

  // Conceal the jamb beside the bar recess between the smoked oak
  // cabinetry and the lounge. The bright return is visible from Huqiu.
  const end = facing(f,17.851,-5.396,-Math.PI/2);
  box(end,0,1.367,-.018,1.854,2.476,.252,m.plaster);
}

function spots({ m, shop: f, post }: TeaRoom) {
  // A small mix of single and twin heads hangs from the track. The
  // lower discs provide the fixture reference for the indoor lighting.
  for (const [index, xs] of [
    [1,[3.196,7.214,11.214,15.476]],
    [2,[2.676,5.621,7.325,11.356,12.898,16.354]],
    [3,[3.076,6.314,8.226,10.962,13.298,15.496]],
    [4,[3.387,7.508,10.354,12.426,15.814]],
    [5,[1.694,4.023,5.829,8.334,11.318,13.976,16.118]],
  ] as const) {
    for (const x of xs) {
      post(f,x,2.702,track(index),.007,.091,m.dark,7);
      post(f,x,2.621,track(index),.031,.089,m.plaster,10);
      post(f,x,2.575,track(index),.026,.006,m.light,10);
    }
  }
  for (const x of [1.518,3.127,5.541,7.154,9.137,10.708,12.898,14.234,15.535,16.752]) {
    post(f,x,2.611,-5.183,.041,.007,m.bronze);
    post(f,x,2.605,-5.183,.027,.006,m.light);
  }
}
