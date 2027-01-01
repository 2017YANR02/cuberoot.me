import Image from 'next/image';
import { Box, CarFront, Check } from '@app-foundation/icons/lucide';
import { tr } from '@/i18n/tr';
import {carModels, type CarModel} from './kit';
import './garage.css';

export const carNames:Record<CarModel,string>={cybercab:'Cybercab',u9x:'U9 Xtreme',tractor:'6R 185'};

export function Garage({current,choose,inspect}:{current?:CarModel;choose:(m:CarModel)=>void;inspect:(m:CarModel)=>void}) {
  const classes={
    cybercab:tr({zh:'纯电双座',en:'Electric two-seater'}),
    u9x:tr({zh:'仰望四电机超跑',en:'Yangwang electric hypercar'}),
    tractor:tr({zh:'约翰迪尔拖拉机',en:'John Deere tractor'}),
  };
  return <div className="space-garage">
    {carModels.map(id=><section key={id} data-current={current===id||undefined}>
      <Image unoptimized alt="" src={'/assets/space/vehicles/'+id+'.webp'} width={368} height={220}/>
      <div>
        <h3>{carNames[id]}{current===id&&<Check size={16} aria-label={tr({zh:'当前车辆',en:'Current vehicle'})}/>}</h3>
        <span>{classes[id]}</span>
        <div className="space-garage-actions">
          <button className="space-garage-action" type="button" onClick={()=>choose(id)} aria-label={tr({zh:'驾驶',en:'Drive'})+' '+carNames[id]}>
            <CarFront size={15}/>{current===id?tr({zh:'继续',en:'Resume'}):tr({zh:'驾驶',en:'Drive'})}
          </button>
          <button className="space-garage-action" type="button" onClick={()=>inspect(id)} aria-label={tr({zh:'拆解',en:'Inspect'})+' '+carNames[id]}>
            <Box size={15}/>{tr({zh:'拆解',en:'Inspect'})}
          </button>
        </div>
      </div>
    </section>)}
  </div>;
}
