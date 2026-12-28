// One orientation dictionary for readers, proof builders and explanations.
// Keep aliases out of the inverse mapping so the displayed name is stable.
export const faceNames={U:'上',D:'下',L:'左',R:'右',F:'前',B:'后'} as const;
export type OuterFace=keyof typeof faceNames;
export const oppositeFace:Readonly<Record<OuterFace,OuterFace>>={U:'D',D:'U',L:'R',R:'L',F:'B',B:'F'};
export const layerSymbols:Readonly<Record<string,OuterFace>>=Object.freeze({
  ...Object.fromEntries(Object.entries(faceNames).map(([symbol,name])=>[name,symbol as OuterFace])),
  顶:'U',底:'D',背:'B'
});
