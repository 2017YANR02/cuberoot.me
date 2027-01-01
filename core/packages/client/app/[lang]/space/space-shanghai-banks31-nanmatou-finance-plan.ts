import type { Plan, Point } from './space-shanghai-block';

// Ground halls and pillars, in the same +u,+v coordinates as the elevations.
// Clipped corners leave daylight at the portals and small exterior plazas.
function hall(a: number, v: number, b: number, r: number, h: number, base: number,
  posts: Point[] = [], cut = 0) {
  const footprint: Plan = cut > 0 ?
    [[a+cut,v],[b-cut,v],[b,v+cut],[b,r-cut],[b-cut,r],[a+cut,r],[a,r-cut],[a,v+cut]] :
    [[a,v],[b,v],[b,r],[a,r]];
  return {a,v,b,r,h,base,posts,footprint};
}
function colonnade(a: number,b: number,n: number,l: number,r: number,reverse=false) {
  const out: Point[] = [];
  for (let i=0; i<=n; i++) {
    const x = a+(b-a)*i/n;
    for (const z of [l,r]) out.push(reverse ? [z,x] : [x,z]);
  }
  return out;
}

export const yongcheng = {
  key:'nanmatouYongcheng', way:1502437954, letter:'Yongcheng',
  bodies:[hall(4.21,3.26,27.18,62.44,57.87,7.19,colonnade(2.47,63.14,10,1.72,29.03,true))],
};
export const hangrong = {
  key:'nanmatouHangrong', way:1502437955, letter:'Hangrong Shengtong',
  bodies:[hall(6.78,5.91,59.37,39.28,79.95,7.86,
    [[5.07,5.71],[6.91,39.61],[56.14,4.27],[57.38,40.29],[62.22,13.46],[62.22,32.33]],3.44)],
};
export const shenneng = {
  key:'nanmatouShenneng', way:1502437956, letter:'Shenneng Finance',
  bodies:[
    hall(4.71,10.74,44.46,58.28,79.99,8.21,colonnade(3.38,45.38,6,9.26,60.76)),
    hall(13.16,-16.31,61.49,3.12,28.2,5.78,colonnade(12.61,61.87,6,-17.1,4.65)),
    hall(15.96,2.68,40.74,11.33,18.32,5.32),
  ],
};
export const huatai = {
  key:'nanmatouHuatai', way:899640616, letter:'Huatai Finance',
  bodies:[
    hall(3.46,4.18,62.81,37.13,48.76,6.31,colonnade(2.51,64.37,8,2.12,38.39)),
    hall(9.89,-28.64,33.56,-9.26,26.41,5.87,[[7.82,-27.36],[7.82,-10.71]]),
    hall(39.09,-49.84,63.67,-1.47,26.69,5.46,colonnade(-48.33,-1.31,6,37.61,65.04,true)),
  ],
};
export const financeLots = [yongcheng,hangrong,shenneng,huatai];

export const hualinKey = 'nanmatouHualin';
export const hualinBuildings = [
  { way:1269024682, corner:0, axis:[[-747.7,7133.2],[-780.5,7176.9]] as [Point,Point],
    h:48, base:6.16, levels:10,
    wall:[[1.17,1.13],[53.51,1.13],[53.52,10.76],[32.93,10.76],[32.93,56.05],[1.18,56.05]] as Plan,
    hall:[[3.76,3.11],[51.51,3.11],[51.52,9.28],[30.73,9.28],[30.73,53.86],[3.76,53.86]] as Plan },
  { way:1269024681, corner:1, axis:[[-842.6,7062.1],[-805,7088.6]] as [Point,Point],
    h:24.71, base:5.54, levels:5,
    wall:[[1.08,1.15],[44.94,1.17],[44.94,31.77],[7.16,30.67],[5.98,54.68],[-8.43,51.42]] as Plan,
    hall:[[3.22,3.21],[42.55,3.21],[42.55,29.13],[4.74,28.43],[3.91,52.11],[-5.86,49.79]] as Plan },
];
