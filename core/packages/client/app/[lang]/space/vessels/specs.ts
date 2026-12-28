// Metres from still water. Keep these data usable without loading Three.js.
// Trial dimensions supersede the 49.65 m design length in the launch report.
// https://js.msa.gov.cn/art/2024/4/16/art_290_1494350.html
// http://sh.people.com.cn/n2/2023/1122/c176737-40650907.html
// https://news.sina.com.cn/money/9907/070846.html gives Antonis' full-load
// draught as 13.6 m. Her 1999 river passage was at partial load. The model's
// waterline, mast clearance and internal layout are visual estimates.
// Drive speeds and ratios are for animation and audio. Ahead is in m/s. See machinery.ts.
export const vesselSpecs = {
  star: {
    name: { zh:'上海之星', en:'Shanghai Star' },
    rpm:1500, reduction:4, blades:4, ahead:6.17,
    helm:[0,9.35,-9.53], bow:[0,12.26,-11.55],
    length:49.9, beam:14, draft:1.6, deck:1.65, airDraft:15,
  },
  antonis: {
    name: { zh:'安东尼斯', en:'Antonis' },
    rpm:83, reduction:1, blades:4, ahead:7.2,
    helm:[.17,22.48,77.1], bow:[0,11.08,-102],
    length:225, beam:32.2, draft:9.2, deck:9.4, airDraft:43,
  },
} as const;

export type VesselKind = keyof typeof vesselSpecs;
