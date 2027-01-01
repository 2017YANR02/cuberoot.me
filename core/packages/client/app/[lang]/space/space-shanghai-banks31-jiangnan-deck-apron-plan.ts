// The west gate meets a service lane, then two short parking rows on
// the river side. Clear openings follow the two approaches to the steps.
export const expoApronKey='jiangnanExpoAprons';
export const apronFence=[
  {x:-343.614,z:72.193,w:.311,d:46.721},
  {x:-336.086,z:119.974,w:10.959,d:.311},
  {x:-288.671,z:120.134,w:21.74,d:.311},
  {x:-259.882,z:120.206,w:17.91,d:.311},
  {x:-230.206,z:120.299,w:11.376,d:.311},
].map(v=>({...v,h:1.377,angle:0}));
export const apronRow=-338.531, apronDepth=62.331, apronPitch=2.684;
export const apronCars=[1,4,6,8,9,13].map(j=>({
  x:apronRow,z:apronDepth+j*apronPitch,face:j%3===0?-1:1,
  w:1.782+.047*(j%3),d:4.296+.159*(j%4),h:j%2===0?1.636:1.431,
}));
export const apronSouth=[-322.276,-316.908].map((x,i)=>({
  x:141.876,z:-x,face:i===0?-1:1,w:1.833,d:4.343+.176*i,h:1.473+.177*i,
}));
