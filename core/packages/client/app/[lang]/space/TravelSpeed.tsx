import { GlassSlider } from '@cuberoot/app-ui/appearance';
import { Minus, Plus, RotateCcw } from '@app-foundation/icons/lucide';
import { tr } from '@/i18n/tr';
import NumberCommitInput from '@/components/NumberCommitInput';
import { SettingSwitch } from './SpaceWeather';
import { defaultControls, isFlight, nextSpeed, speedSteps, type ControlMode, type TravelSettings } from './space-travel-settings';

type Options = {
  mode:ControlMode;
  settings:TravelSettings;
  change:(settings:Partial<TravelSettings>)=>void;
  limit?:number;
};

const label = (mode:ControlMode)=>isFlight(mode)?tr({zh:'飞行速度',en:'Flight speed'}):
  mode==='walk'?tr({zh:'步行速度',en:'Walking speed'}):
  mode==='ship'?tr({zh:'航速倍率',en:'Ship speed scale'}):
  mode==='cruise'?tr({zh:'巡游速度',en:'Tour speed'}):
  mode==='motorcycle'?tr({zh:'摩托车速度',en:'Motorcycle speed'}):mode==='bike'?tr({zh:'骑行速度',en:'Cycling speed'}):tr({zh:'驾驶速度',en:'Driving speed'});

export function SpeedControl({mode,settings,change,limit,open,expanded}:Options & {open:()=>void;expanded:boolean}) {
  const speed=settings.speed, value=Math.min(limit??Infinity,speed);
  const text=Number(value.toFixed(2))+(isFlight(mode)?' m/s':'×');
  const step=(sign:number)=>change({speed:nextSpeed(mode,value,sign)});
  // Keep focus on the canvas so tapping + while holding W does not stop travel.
  return <div className="space-speed-control" role="group" aria-label={label(mode)}>
    <button type="button" className="space-speed-button" disabled={nextSpeed(mode,value,-1)===value} onPointerDown={e=>e.preventDefault()}
      aria-label={tr({zh:'降低速度',en:'Decrease speed'})} aria-keyshortcuts="[" onClick={()=>step(-1)}><Minus size={16}/></button>
    <button type="button" className="space-speed-button space-speed-value" data-space-panel="pace" onClick={open}
      aria-expanded={expanded} aria-label={label(mode)+' '+text}>{text}</button>
    <button type="button" className="space-speed-button" disabled={limit!==undefined && value>=limit || nextSpeed(mode,value,1)===value}
      onPointerDown={e=>e.preventDefault()} aria-label={tr({zh:'提高速度',en:'Increase speed'})}
      aria-keyshortcuts="]" onClick={()=>step(1)}><Plus size={16}/></button>
  </div>;
}

export function TravelSpeed({mode,settings,change,limit,zoom,setZoom,resetLens,done}:Options & {
  done:()=>void;
  resetLens:()=>void;
  zoom:number;setZoom:(zoom:number)=>void;
}) {
  const flight=isFlight(mode);
  const steps=speedSteps(mode), min=steps[0], max=steps[steps.length-1];
  const setSpeed=(speed:number)=>change({speed});
  // A linear slider would squeeze all street-level speeds into the first pixel.
  const ratio=Math.log(settings.speed/min)/Math.log(max/min);
  const slider=(text:string,value:number,lo:number,hi:number,apply:(n:number)=>void)=>
    <div className="space-pace-line">
      <span>{text}</span>
      <GlassSlider min={lo} max={hi} step={.05} value={value} aria-label={text} onValueChange={apply}/>
      <output>{Math.round(value*100)}%</output>
    </div>;
  return <div className="space-pace-options">
    <label className="space-pace-caption">
      <strong>{label(mode)}</strong>
      <NumberCommitInput className="space-pace-input" value={settings.speed} min={min} max={max} step="any" allowDecimal inputMode="decimal"
        aria-label={label(mode)} onCommit={setSpeed}
        onKeyDown={event=>{if (event.key==='Enter' || event.key==='Escape') done();}}/>
      <span>{flight?'m/s':'×'}</span>
    </label>
    <GlassSlider aria-label={label(mode)} min={flight?0:min} max={flight?1000:max} step={flight?1:.05}
      value={flight?Math.round(1000*ratio):settings.speed}
      onValueChange={n=>setSpeed(flight?Number((min*Math.pow(max/min,n/1000)).toPrecision(3)):Number(n.toFixed(2)))}/>
    <div className="space-speed-presets">
      {(flight?[2,10,50,200,500]:[.25,.5,1,1.5,2]).map(n=>
        <button type="button" className="space-control" key={n} onClick={()=>setSpeed(n)}
          aria-pressed={settings.speed===n}>{n}{!flight && '×'}</button>)}
    </div>
    {limit!==undefined && <p className="space-note">{tr({
      zh:'自动航拍限速 '+limit+' m/s，退出后恢复自由飞行速度。',en:'This shot is limited to '+limit+' m/s. Free flight resumes at your setting.',
    })}</p>}
    {mode!=='cruise' && <>
      {flight && slider(tr({zh:'升降速度',en:'Climb rate'}),settings.vertical,.1,2,vertical=>change({vertical}))}
      {['bike','motorcycle','car','ship'].includes(mode) && slider(tr({zh:'转向灵敏度',en:'Steering'}),settings.steering,.5,1.5,steering=>change({steering}))}
      {slider(tr({zh:'视角灵敏度',en:'Look speed'}),settings.sensitivity,.25,3,sensitivity=>change({sensitivity}))}
      <div className="space-pace-line">
        <span>{tr({zh:'视野',en:'Field of view'})}</span>
        <GlassSlider min={15} max={90} step={1} value={Math.round(90-zoom*.75)} aria-label={tr({zh:'视野',en:'Field of view'})}
          onValueChange={fov=>setZoom((90-fov)/.75)}/>
        <output>{Math.round(90-zoom*.75)}°</output>
      </div>
      <SettingSwitch label={tr({zh:'反转上下视角',en:'Invert vertical look'})} value={settings.invert} onChange={invert=>change({invert})}/>
      {!flight && <SettingSwitch label={tr({zh:'稳定镜头',en:'Steady camera'})} value={settings.steady} onChange={steady=>change({steady})}/>}
    </>}
    <div className="space-pace-footer">
      <span><kbd>[</kbd> <kbd>]</kbd> {tr({zh:'调速',en:'Adjust speed'})}</span>
      <button type="button" className="space-control" onClick={()=>{change(defaultControls(mode));if (mode!=='cruise') resetLens();}}>
        <RotateCcw size={14}/>{tr({zh:'恢复默认操控',en:'Reset controls'})}
      </button>
    </div>
    <button type="button" className="btn-primary" onClick={done}>{tr({zh:'完成',en:'Done'})}</button>
  </div>;
}
