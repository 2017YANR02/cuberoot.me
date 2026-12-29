'use client';

import { GlassSlider } from '@cuberoot/app-ui/appearance';
import { Box, Footprints, RotateCcw, Volume2 } from '@app-foundation/icons/lucide';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { tr } from '@/i18n/tr';
import { Shortcut } from './SpaceChrome';
import { vesselSpecs, type VesselKind } from './vessels/specs';
import type { VesselInfo, VesselAction, VesselView } from './space-vessel-ride';

const shots = {
  chase:{zh:'跟船',en:'Chase'}, helm:{zh:'驾驶室',en:'Bridge'}, bow:{zh:'船头',en:'Bow'},
};

export function ShipHelp() {
  return <>
    {tr({
      zh:'W 和 S 调速，松开保持。A 和 D 转舵，空格减速至停船，H 鸣笛。方向键或拖动画面环顾，V 切换机位，C 回正镜头，R 回到航道。靠近可上岸处按 E 下船。Esc 退出。',
      en:'W and S adjust thrust. Release to hold. A and D steer. Space slows the ship to a stop and H sounds the horn. Use the arrow keys or drag to look around. V changes views, C centres the camera and R returns to the channel. Near a landing, press E to go ashore. Esc exits.',
    })}
    <br/>
    {tr({zh:'手柄用 RT 和 LT 调速，A 或 B 停船，RB 鸣笛，Y 切换机位，X 上岸。',en:'On a controller, RT and LT adjust thrust. A or B stops the ship, RB sounds the horn, Y changes views and X takes you ashore.'})}
  </>;
}

export function VesselControls({vessel, select, action, inspect, land}:{
  vessel:VesselInfo;
  select:(kind:VesselKind)=>void;
  action:(order:VesselAction|number)=>void;
  inspect:()=>void;
  land:()=>void;
}) {
  const {kind,view,knots,order,course,rudder}=vessel;
  const spec=vesselSpecs[kind];
  const label=tr({zh:'车钟',en:'Engine order'});
  const command=order<0 ? tr({zh:'倒航',en:'Astern'}) : order>0 ? tr({zh:'前进',en:'Ahead'}) : tr({zh:'停车',en:'Stop'});
  return <>
    <div className="space-vessel-panel">
      <LiquidGlassChips<VesselKind> ariaLabel={tr({zh:'选择轮船',en:'Select vessel'})}
        value={kind} onChange={select} items={[
          {value:'star',label:tr(vesselSpecs.star.name)},
          {value:'antonis',label:tr(vesselSpecs.antonis.name)},
        ]}/>
      <div className="space-vessel-info">
        <strong>{kind==='star' ? tr({zh:'观光游船',en:'Sightseeing ship'}) : tr({zh:'大型散货船',en:'Bulk carrier'})}</strong>
        <span>{spec.length} × {spec.beam} m</span>
      </div>
      <LiquidGlassChips<VesselView> ariaLabel={tr({zh:'航行视角',en:'Ship camera'})} value={view} onChange={action}
        items={(['chase','helm','bow'] as const).map(value=>({value,label:tr(shots[value])}))}/>
      <div className="space-vessel-info">
        <strong>{label}</strong>
        <output>{command} {order!==0 && Math.abs(order)+'%'}</output>
      </div>
      <GlassSlider min={-100} max={100} step={1} aria-label={label} value={order} onValueChange={n=>action(n/100)}/>
      <div className="space-speed-presets">
        {([-1,-.5,0,.5,1] as const).map((n,i)=><button type="button" key={n} className="space-control"
          onClick={()=>action(n===0?'stop':n)} aria-pressed={order===n*100}>
          {tr({zh:['全退','半退','停车','半进','全进'][i],en:['−100%','−50%','Stop','50%','100%'][i]})}</button>)}
      </div>
      <div className="space-vessel-info">
        <span>{knots.toFixed(1)} {tr({zh:'节',en:'kn'})}</span>
        <span>{tr({zh:'航向',en:'Heading'})} {course}°</span>
        <span>{tr({zh:'舵角',en:'Rudder'})} {rudder}°</span>
      </div>
    </div>
    <Shortcut icon={<Box/>} label={tr({zh:'拆解轮船',en:'Explore ship parts'})} onClick={inspect}/>
    <Shortcut icon={<Volume2/>} label={tr({zh:'鸣笛',en:'Sound horn'})} hint={<kbd>H</kbd>} onClick={()=>action('horn')}/>
    <Shortcut icon={<RotateCcw/>} label={tr({zh:'回到航道',en:'Return to channel'})} hint={<kbd>R</kbd>} onClick={()=>action('recover')}/>
    <Shortcut icon={<Footprints/>} label={tr({zh:'上岸步行',en:'Go ashore'})} hint={<kbd>E</kbd>} onClick={land}/>
    <p className="space-note"><ShipHelp/></p>
  </>;
}
