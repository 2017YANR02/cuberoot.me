// One filename drives the preload, fetch and offline builder. Integer
// deltas compress well even when a mesh spans hundreds of metres. Mirrors
// with fractional positions are kept verbatim for plane fitting.
export const silhouetteFile='districts-270101-04.json.gz';
type Lists={points:number[]; ix:number[]; exact:boolean};

export function encodeSilhouette({points,ix,exact}:Lists) {
  for(let i=ix.length-1;i>0;i--)ix[i]-=ix[i-1];
  if (!exact)for(let i=points.length-1;i>=3;i--)points[i]-=points[i-3];
}

export function decodeSilhouette({points,ix,exact}:Lists) {
  for(let i=1;i<ix.length;i++)ix[i]+=ix[i-1];
  if (!exact)for(let i=3;i<points.length;i++)points[i]+=points[i-3];
}
