import { Mesh } from 'three';
import { FontLoader, type Font } from 'three/addons/loaders/FontLoader.js';
import { lujiazuiSites } from './space-shanghai-lujiazui';
import { siteMaterial } from './space-shanghai-site-material';
import type { ShanghaiData } from './space-shanghai';

export type Detail = {
  name: string;
  position: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
  index?: Uint16Array | Uint32Array;
};
export type Result = { key: string; details?: Detail[]; error?: string };

let sites: ReturnType<typeof lujiazuiSites>, font: Font;
self.onmessage = ({data}: MessageEvent<{map: ShanghaiData; font: Font['data']} | string>) => {
  if (typeof data !== 'string') {
    sites = lujiazuiSites(data.map.polygons,data.map.roads);
    font = new FontLoader().parse(data.font);
    return;
  }
  try {
    const site = sites.find(s => s.key === data);
    if (!site) throw Error('Unknown Shanghai district ' + data);
    const group = site.create(siteMaterial,font);
    const transfers = new Set<ArrayBuffer>();
    const details = group.children.map(mesh => {
      if (!(mesh instanceof Mesh)) throw Error('Invalid district mesh');
      const { attributes, index } = mesh.geometry;
      const part: Detail = { name:mesh.name, position:attributes.position.array, normal:attributes.normal.array,
        uv:attributes.uv.array, index:index?.array };
      for (const attr of [part.position,part.normal,part.uv,part.index])
        if (attr) transfers.add(attr.buffer as ArrayBuffer);
      return part;
    });
    self.postMessage({key:data,details} satisfies Result, {transfer:[...transfers]});
  } catch (error) {
    self.postMessage({key:data,error:String(error)} satisfies Result);
  }
};
