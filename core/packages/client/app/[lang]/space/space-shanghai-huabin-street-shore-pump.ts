import { shoreOrigin } from './space-shanghai-huabin-street-shore-plan';
import { pumpKey, pumpTrack, type PumpDetail } from './space-shanghai-huabin-street-shore-pump-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const huabinLongtengPump:ShanghaiSite={
  key:pumpKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...shoreOrigin,'S1 pump track');
    p.surface('shadow','road',0x525456,.022,.91,.018);
    p.surface('matte','road',0x595b5d,.023,.884,.021);
    p.surface('grain','road',0x616363,.028,.854,.024);
    p.surface('wear','road',0x696b6b,.032,.823,.026);
    p.surface('crown','road',0x747575,.042,.786,.028);
    p.surface('lip','road',0x938e7c,.02,.911,.027);
    p.surface('edge','verge',0x79703d,.017,.956,.011);
    p.surface('shoulder','turf',0x667f43,.013,.951,.012);
    const detail:PumpDetail={base:[],finishes:new Map(),grass:[]};
    const {track,shoulder}=pumpTrack(detail);
    for(const face of detail.base)p.tri('grain',...face);
    for(const face of track)p.tri(detail.finishes.get(face)??'shadow',...face);
    for(const face of shoulder)p.tri(detail.finishes.get(face)??'edge',...face);
    const low=new Plants(p);
    for(const [[x,z],y] of detail.grass)
      low.tuft(leaf.blade,x,y-.032,z,.319+.166*p.random(),.114+.115*p.random(),3,.193);
    low.flush();
    return p.finish();
  },
};
