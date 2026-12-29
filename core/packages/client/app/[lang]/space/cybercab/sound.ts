import type { SpaceSoundMixer } from '../space-sound-mixer';
import { axles, body, reductionRatio } from './kit';

export type DriveLoop = 'traction' | 'regen';
type Motion = { speed:number; powered:boolean; brake:boolean; steer:number };
const referenceHz = 48;
const frontCircumference = 2*Math.PI*axles[0].radius;
const unit = (x:number) => Math.max(0,Math.min(1,x));

// One second of integer orders for seamless, pitch-continuous playback.
// The tonal balance is illustrative. The reduction and wheel radius come
// from the same model as the visible drive unit and front tires.
export function driveBuffer(ctx:BaseAudioContext, key:DriveLoop) {
  const rate=16000, clip=ctx.createBuffer(1,rate,rate);
  const wave=clip.getChannelData(0);
  const generating=key==='regen';
  for (let i=0;i<rate;i++) {
    const t=2*Math.PI*i/rate;
    const shaft=referenceHz*t;
    const vibration=.21*Math.sin(5*t)+.08*Math.sin(13*t);
    const housing=(generating ? .028 : .052)*Math.sin(shaft*2+vibration);
    const field=(generating ? .063 : .062)*Math.sin(shaft*4+.66+vibration)
      +(generating ? .043 : .026)*Math.sin(shaft*8-1.02+2*vibration);
    const mesh=.016*Math.sin(shaft*18+3*vibration+.32*Math.sin(shaft));
    wave[i]=housing+field+mesh;
  }
  return clip;
}

export function mixCybercab(mix:SpaceSoundMixer, ride:Motion|undefined, acceleration:number,
  breeze:number, wet:boolean, exterior?:{gain:number;pan:number}) {
  const speed=ride?.speed ?? 0;
  // Journey speed is in m/s in either direction. The electric motor has
  // no idle or shift points. Keep the cabin quiet at parking speed.
  const rate=speed/frontCircumference*reductionRatio/referenceHz;
  const rolling=unit(speed/15.3), load=unit(acceleration/3.64);
  const lifting=ride?.brake ? 1 : unit(-acceleration/3.64);
  const pull=ride?.powered ? (.048+.2*load)*(1-lifting) : 0;
  const recovery=unit(speed/3.5)*lifting;
  const gain=exterior?.gain ?? 1, pan=exterior?.pan ?? -.08;
  mix.loop('traction',gain*unit(speed/3)*(.018+pull),rate,pan,exterior ? 2900 : 860);
  mix.loop('regen',gain*.21*recovery,rate,pan,exterior ? 3400 : 960);

  // Lateral acceleration changes the contact patch sound. Let wet tire
  // hiss and wind at the seals come forward as speed builds.
  const lateral=speed*speed*Math.tan(ride?.steer ?? 0)/body.wheelbase;
  const corner=unit(Math.abs(lateral)/7);
  const tires=Math.sqrt(rolling)*(.265+.064*corner+.04*recovery);
  mix.loop('rubber',gain*tires*(wet ? 1.36 : 1),.67+.55*rolling,exterior?.pan ?? Math.tanh(lateral/7)*.16,
    exterior ? (wet ? 9800 : 6200) : (wet ? 1980 : 850)+550*rolling+240*corner);
  mix.loop('cabin',exterior ? 0 : .065+.29*rolling,.85+.17*rolling,0,740);
  mix.loop('air',gain*(.04*breeze+.17*rolling*rolling),.87+.49*breeze,exterior?.pan ?? 0,exterior ? 3300 : 815+880*rolling);
}
