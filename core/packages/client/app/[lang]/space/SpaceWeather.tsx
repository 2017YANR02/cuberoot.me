import {
  Cloud, CloudDrizzle, CloudFog, CloudHail, CloudLightning, CloudMoon, CloudRain, CloudRainWind,
  CloudSnow, CloudSun, Cloudy, Moon, Mountain, Rainbow, Snowflake, Sun, Tornado, Volume2, VolumeX, Wind, Zap,
} from '@app-foundation/icons/lucide';
import { GlassSlider, GlassSwitch } from '@cuberoot/app-ui/appearance';
import type { SpaceQuality } from './space-save';
import type { SoundSettings } from './space-travel-audio';
import { CompactSelect } from '@/components/CompactSelect';
import { tr } from '@/i18n/tr';
import { jackets, type Outfit } from './space-bund-outfit';
import {
  BRIDGE_LIGHTS, DEFAULT_BRIDGE_LIGHT, layoutTime, RIVER_COLORS, WEATHER, type BridgeLight,
  type Layout, type RiverColor, type Weather,
} from './space-state';

const times = [
  { time: '06:25', zh: '清晨', en: 'Dawn' },
  { time: '10:45', zh: '白天', en: 'Day' },
  { time: '17:45', zh: '黄昏', en: 'Dusk' },
  { time: '19:25', zh: '夜景', en: 'Night' },
] as const;
const icons = {
  sunny: Sun, cloudy: CloudSun, overcast: Cloudy, windy: Wind, drizzle: CloudDrizzle, rain: CloudRain,
  downpour: CloudRainWind, lightning: Zap, thunderstorm: CloudLightning, fog: CloudFog, snow: CloudSnow,
  blizzard: Snowflake, sleet: CloudHail, hail: CloudHail, sandstorm: Wind, typhoon: CloudRainWind,
  tornado: Tornado, mudslide: Mountain, rainbow: Rainbow,
} satisfies Record<Weather, typeof Cloud>;
export function weatherIcon(key: Weather, time: string) {
  if (time < '05:30' || time >= '18:30') {
    if (key === 'sunny') return Moon;
    if (key === 'cloudy') return CloudMoon;
  }
  return icons[key];
}

export function SettingSwitch({ label, value, onChange }: {
  label: string; value: boolean; onChange:(next: boolean)=>void;
}) {
  return <label className="space-setting"><span>{label}</span>
    <GlassSwitch aria-label={label} checked={value} onCheckedChange={onChange} className="touch-target"/>
  </label>;
}

type SettingProps<T extends string> = {
  label:string; values:Record<T,{zh:string;en:string}>; value:T; onChange:(value:T)=>void;
};
function SettingChoice<T extends string>({label,values,value,onChange}:SettingProps<T>) {
  return <div className="space-setting"><span>{label}</span>
    <CompactSelect variant="plain" showArrow label={tr(values[value])} ariaLabel={label} value={value}
      valueText={tr(values[value])} items={(Object.keys(values) as T[]).map(k=>({value:k,label:tr(values[k])}))}
      onChange={onChange}/>
  </div>;
}
type PlaybackProps = {
  sound:SoundSettings; changeSound:(next: SoundSettings)=>void;
  quality:SpaceQuality; changeQuality:(next: SpaceQuality)=>void;
};

export function PlaybackSettings({sound,changeSound,quality,changeQuality}:PlaybackProps) {
  const volume = tr({zh:'漫游音量',en:'Travel volume'});
  const toggle = sound.enabled ? tr({zh:'静音',en:'Mute travel sounds'}) : tr({zh:'开启漫游声音',en:'Unmute travel sounds'});
  return <>
    <div className="space-zoom space-setting">
      <button className="space-icon" type="button" aria-label={toggle} title={toggle}
        onClick={()=>changeSound({...sound,enabled:!sound.enabled})}>
        {sound.enabled ? <Volume2 size={19}/> : <VolumeX size={19}/>}
      </button>
      <GlassSlider min={0} max={100} step={1} value={sound.enabled ? sound.volume : 0}
        aria-label={volume} onValueChange={value=>changeSound({enabled:value>0,volume:Math.round(value)||sound.volume})}/>
      <span>{volume} {sound.enabled ? sound.volume : 0}%</span>
    </div>
    <SettingChoice<SpaceQuality> label={tr({zh:'画质',en:'Graphics'})} value={quality} onChange={changeQuality}
      values={{auto:{zh:'自动',en:'Auto'},low:{zh:'流畅',en:'Performance'},
        medium:{zh:'均衡',en:'Balanced'},high:{zh:'精细',en:'High detail'}}}/>
  </>;
}

export function SpaceWeather({ layout, outfit, dress, setTime, update, crossing, setCrossing, ...playback }: PlaybackProps & {
  layout:Layout; outfit:Outfit; dress:(value:Outfit)=>void; setTime:(time:string)=>void;
  crossing:boolean; setCrossing:(next:boolean)=>void;
  update:(patch:PickWeather)=>void;
}) {
  const weather=layout.weather??'sunny';
  const time=layoutTime(layout);
  const city=layout.environment==='shanghai';
  return <>
    <PlaybackSettings {...playback}/>
    {city && <SettingSwitch label={tr({zh:'自由穿行（穿墙、跨水面）',en:'Pass through walls and water'})}
      value={crossing} onChange={setCrossing}/>}
    <div className="space-weather-time">
      <label className="space-setting">{tr({ zh: '时间', en: 'Time' })}
        <input className="space-time-input" type="time" aria-label={tr({ zh: '场景时间', en: 'Scene time' })}
          min="00:00" max="23:59" step={60} required value={time} onChange={e=>setTime(e.currentTarget.value)}/>
      </label>
      <div className="space-options" role="group" aria-label={tr({ zh: '快捷时段', en: 'Time presets' })}>
        {times.map(preset=><button key={preset.time} className="space-control"
          type="button" aria-pressed={time===preset.time} onClick={()=>setTime(preset.time)}>
          {tr(preset)}
        </button>)}
      </div>
    </div>
    <section className="space-group">
      <h3>{tr({zh:'天气',en:'Weather'})}</h3>
      <div className="space-options space-weather-grid" role="group" aria-label={tr({zh:'切换天气',en:'Change weather'})}>
        {(Object.keys(WEATHER) as Weather[]).map(key=>{
          const Icon=weatherIcon(key,time);
          return <button key={key} type="button" className="space-control" aria-pressed={weather===key}
            onClick={()=>update({weather:key})}><Icon size={20} aria-hidden="true"/>{tr(WEATHER[key])}</button>;
        })}
      </div>
      {(weather!=='sunny'||layout.environment && layout.environment!=='original') &&
        <SettingSwitch label={tr({zh:'动态天气',en:'Animate weather'})} value={layout.weatherMotion??true}
          onChange={weatherMotion=>update({weatherMotion})}/>}
      {weather==='rainbow' && <p className="space-note">{tr({zh:'背向太阳看彩虹，清晨或傍晚最清楚。夜间不显示。',en:'Look away from the sun at dawn or dusk to see the rainbow. It is hidden at night.'})}</p>}
    </section>
    {city && <>
      <section className="space-group">
        <h3>{tr({zh:'黄浦江',en:'Huangpu River'})}</h3>
        <SettingChoice<RiverColor> label={tr({zh:'江水颜色',en:'River color'})} values={RIVER_COLORS}
          value={layout.riverColor??'huangpu'} onChange={riverColor=>update({riverColor})}/>
        <SettingChoice<BridgeLight> label={tr({zh:'外白渡桥夜灯',en:'Waibaidu at night'})} values={BRIDGE_LIGHTS}
          value={layout.bridgeLight??DEFAULT_BRIDGE_LIGHT} onChange={bridgeLight=>update({bridgeLight})}/>
      </section>
      <section className="space-group">
        <h3>{tr({zh:'我的装扮',en:'My outfit'})}</h3>
        <SettingChoice<Outfit['jacket']> label={tr({zh:'我的外套',en:'My jacket'})} values={jackets}
          value={outfit.jacket} onChange={jacket=>dress({...outfit,jacket})}/>
        <SettingSwitch label={tr({zh:'戴眼镜',en:'Glasses'})} value={outfit.glasses} onChange={glasses=>dress({...outfit,glasses})}/>
      </section>
    </>}
  </>;
}
type PickWeather = Partial<Pick<Layout, 'weather' | 'weatherMotion' | 'riverColor' | 'bridgeLight'>>;
