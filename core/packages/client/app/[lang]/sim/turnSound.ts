import { TurnVoice } from '@cuberoot/puzzle-render-core/engine/nxn/turn-voice';
import type { FactoryHardware, MaglevSettings } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { factoryTimbre, turnTimbre } from './turnTimbre';
import { DetentSound } from './detentSound';

export class TurnSound extends TurnVoice {
  readonly dial: DetentSound;

  constructor(ctx: BaseAudioContext, order: number, tuning?: MaglevSettings, factory?: FactoryHardware) {
    super(ctx, order, tuning, factory, turnTimbre);
    if (factory && !tuning) this.factoryTone = factoryTimbre(factory, order);
    const mechanism = factory?.brand === 'MoYu' ? 'weilong-v11'
      : factory?.brand === 'QiYi' || factory?.brand === 'X-Man Design' ? 'mfg-large' : undefined;
    this.dial = new DetentSound(this.output, tuning ? tuning.model : mechanism, tuning ? undefined : factory);
  }

  // A design can change hardware without switching models. Continuous
  // parameters already affect gain and pitch in play(), so only invalidate
  // the synthesized grains when the physical parts have changed.
  retune(factory?: FactoryHardware) {
    const oldLoad = this.factory?.alignment;
    const before = this.factory?.design;
    this.factory = factory;
    const d = factory?.design;
    if (!d) return;
    if (!before || oldLoad !== factory.alignment || d.suspension !== before.suspension || d.hub !== before.hub ||
        d.foot !== before.foot || d.skin !== before.skin) {
      this.factoryTone = factoryTimbre(factory, this.order);
    }
    this.dial.retuneDesign(factory);
  }
}
