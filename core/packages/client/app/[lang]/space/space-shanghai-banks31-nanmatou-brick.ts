import { pavementBottom } from './space-shanghai-banks31-nanmatou-axes';
import {
  atBrick, brickAxis, brickFifth, brickFourth, brickKey, brickPlan, fifthPlan,
} from './space-shanghai-banks31-nanmatou-brick-plan';
import { brickWindows } from './space-shanghai-banks31-nanmatou-brick-windows';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import { cycleShop } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

export const nanpuBrick:ShanghaiSite={
  key:brickKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...atBrick(27,9),'Nanpu north brick wing').palette();
    exteriorFinish(p.paint('brick-red',0x813a29,.021,.841,.06),'brick');
    p.surface('sill','concrete',0xdacfc0,.032,.757,.054);
    p.surface('mullion','aluminium',0x232c32,.383,.543,.032);
    p.surface('blue-pane','glazing',0x465e6b,.494,.228,.083);
    p.surface('dark-pane','glazing',0x263941,.472,.269,.054);
    const f=stations(p,brickAxis);
    p.slab('brick-red',brickPlan.map(q=>atBrick(...q)),pavementBottom,brickFourth);
    p.slab('brick-red',fifthPlan.map(q=>atBrick(...q)),brickFourth,brickFifth);
    brickWindows(f);
    return p.finish();
  },
};
