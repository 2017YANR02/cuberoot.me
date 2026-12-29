import type { SpaceSoundMixer } from './space-sound-mixer';
import type { TravelAcoustics, VesselPose } from './space-travel-acoustics';
import { vesselSpecs, type VesselKind } from './vessels/specs';

type Sources = ReturnType<TravelAcoustics['ship']>;
export type VesselMotion = VesselPose & {
  speed: number; // Signed m/s through the water.
  throttle?: number; // -1 to 1, independent of coasting speed.
  cabin?: boolean;
  horn?: boolean;
};

const tau = Math.PI*2;
const rate = 12000;
const seconds = 3;
const unit = (x:number) => Math.min(1,Math.max(0,x));

// The passenger boat's twin engines beat slightly out of phase. Use whole
// cycles so all partials meet at the loop seam.
function diesel(ctx:BaseAudioContext, bulk:boolean, strokes:number) {
  const buffer = ctx.createBuffer(1,seconds*rate,rate), wave = buffer.getChannelData(0);
  for (let i=0; i<wave.length; i++) {
    const t = tau*i/wave.length;
    if (bulk) {
      const firing = strokes*t+.06*Math.sin(3*t)+.025*Math.sin(5*t);
      const stroke = (.5+.5*Math.cos(firing))**3;
      wave[i] = .093*Math.sin(6*firing)+.072*Math.sin(9*firing+.42)
        + (.3+stroke)*(.088*Math.sin(14*firing)+.061*Math.sin(21*firing+.27)+.032*Math.sin(29*firing));
    } else {
      const port = strokes*t+.17*Math.sin(4*t), starboard = (strokes+3)*t+.12*Math.sin(7*t);
      wave[i] = .098*Math.sin(port)+.044*Math.sin(starboard)
        + .064*Math.sin(2*port+.42)+.043*Math.sin(3*starboard)+.022*Math.sin(5*port+.6);
    }
  }
  return buffer;
}

// Blade passages modulate the broadband turbulence. Taper just the noise
// at the join so the low mechanical component stays continuous.
function propeller(ctx:BaseAudioContext, bulk:boolean, turns:number, blades:number) {
  const buffer = ctx.createBuffer(1,seconds*rate,rate), wave = buffer.getChannelData(0);
  const passes = turns*blades;
  let foam = 0, wash = 0;
  for (let i=0; i<wave.length; i++) {
    const t = tau*i/wave.length;
    const blade = passes*t+.13*Math.sin(4*t);
    const flutter = .75+.36*Math.cos(blade)+.13*Math.sin((bulk ? turns : passes+1)*t);
    foam += (bulk ? .17 : .31)*(Math.random()*2-1-foam);
    wash += .039*(foam-wash);
    const taper = Math.min(1,i/64,(wave.length-i-1)/64);
    wave[i] = flutter*((foam-wash)*.62*taper+.057*Math.sin(blade*(bulk ? 9 : 4)));
  }
  return buffer;
}

// The air valve opens before the diaphragm settles. A short reflection
// trails the direct blast. Both share a single cancellable mixer voice.
function whistle(ctx:BaseAudioContext, bulk:boolean) {
  const hold = bulk ? 1.38 : .77, pitch = bulk ? 94 : 264;
  const buffer = ctx.createBuffer(1,Math.ceil((hold+1)*rate),rate), wave = buffer.getChannelData(0);
  const echo = Math.round((bulk ? .29 : .21)*rate);
  let air = 0;
  for (let i=0; i<wave.length; i++) {
    const t = i/rate, open = 1-Math.exp(-t/(bulk ? .072 : .034));
    const pressure = open*Math.exp(-Math.max(0,t-hold)/(bulk ? .13 : .083));
    const phase = tau*pitch*(t-.0029*open)+.037*Math.sin(31*t);
    air += .54*(Math.random()*2-1-air);
    const brass = .224*Math.sin(phase)+.135*Math.sin(2*phase+.25)
      + .076*Math.sin(3*phase+.77)+.047*Math.sin(5*phase)+.021*Math.sin(7*phase);
    wave[i] = pressure*(brass+air*(.038+.17*(1-open)))+(i>=echo ? .145*wave[i-echo] : 0);
  }
  return buffer;
}

function voices(kind:VesselKind) {
  // Model assumptions: five cylinders firing once per revolution on the
  // direct drive, six firing every other turn on each 4:1 geared drive.
  const bulk = kind === 'antonis';
  const {rpm,reduction,blades} = vesselSpecs[kind];
  const rotations = rpm*seconds/(60*reduction);
  const turns = Math.round(rotations);
  const strokes = turns*reduction*(bulk ? 5 : 3);
  return {
    nominal: rotations/turns,
    engine:(ctx:BaseAudioContext) => diesel(ctx,bulk,strokes),
    screw:(ctx:BaseAudioContext) => propeller(ctx,bulk,turns,blades),
    horn:(ctx:BaseAudioContext) => whistle(ctx,bulk),
  };
}
const sounds = { star:voices('star'), antonis:voices('antonis') };

export class VesselAudio {
  private revs = 0;
  private pressed = false;
  private nextHorn = 0;
  private nextSlap = 0;
  private hornSource:Sources['horn'] = {pan:0,gain:1};

  readonly kind:VesselKind;
  constructor(public frame:VesselMotion) { this.kind = frame.kind; }

  // Check every input frame, including while muted, so a tap between two
  // spatial samples is heard once and a held key cannot retrigger on unmute.
  input(frame:VesselMotion, mix?:SpaceSoundMixer) {
    this.frame = frame;
    const {horn,cabin} = frame;
    const start = !!horn && !this.pressed;
    this.pressed = !!horn;
    if (!mix || !start || mix.ctx.currentTime < this.nextHorn) return;
    const {pan,gain} = this.hornSource;
    this.nextHorn = mix.ctx.currentTime + (this.kind === 'antonis' ? 1.42 : .82);
    mix.play(sounds[this.kind].horn,gain*(cabin ? .54 : .79),1,pan,cabin ? 1100 : 5300);
  }

  stop(mix:SpaceSoundMixer) {
    const {engine,screw} = sounds[this.kind];
    mix.loop(engine,0);
    mix.loop(screw,0);
  }

  update(mix:SpaceSoundMixer, sources:Sources, dt:number, breeze:number, rain=0) {
    const {kind,speed,throttle,cabin} = this.frame;
    const bulk = kind === 'antonis', now = mix.ctx.currentTime;
    this.hornSource = sources.horn;
    const {engine,screw,nominal} = sounds[kind];
    const headway = speed/vesselSpecs[kind].ahead;
    const flow = unit(Math.abs(headway)*.5);
    const load = unit(Math.abs(throttle ?? headway));
    const opposing = speed*(throttle ?? 0)<0 ? Math.min(1,flow*4)*load : 0;
    if (!this.nextSlap) {
      this.revs = load;
      this.nextSlap = now+.5;
    }
    // Engine and shaft respond to power. The bow wave and wind persist as
    // the hull coasts. Going astern against headway increases cavitation.
    // A collision or reset can be the last rendered frame. Release the
    // screw on the mixer clock even if there is no subsequent scene tick.
    if (!speed && !load) this.revs = 0;
    else this.revs += (load-this.revs)*(1-Math.exp(-dt/(bulk ? .94 : .37)));
    const rpm = this.revs;
    const flutter = 1+.007*Math.sin(now*2.4)+.004*Math.sin(now*5.3);
    const pitch = nominal*(bulk ? .56+.44*rpm : .43+.57*rpm)*flutter;
    mix.loop(engine,sources.engine.gain*((bulk ? .16+.34*Math.sqrt(rpm) : .21+.19*rpm)+.09*load),
      pitch,sources.engine.pan*.58,460+910*load,cabin);
    // Match the shaft rotation in VesselRide. Coasting still turns the
    // screw, and opposite orders can cancel headway before the hull stops.
    const shaft=Math.abs(.48*(throttle ?? headway)+.52*headway);
    mix.loop(screw,sources.screw.gain*(.37*Math.sqrt(unit(shaft))+.18*opposing)*(cabin ? .54 : 1),
      nominal*Math.max(.12,shaft)*flutter,sources.screw.pan,(cabin ? 620 : 1850)+1100*opposing,cabin);
    mix.loop('cabin',cabin ? .19+.1*load : 0,.72+.19*rpm,0,730);
    mix.loop('air',breeze*(cabin ? .16 : .43),.88+.62*breeze,0,cabin ? 710 : 2300);
    const swell = .96+.11*Math.sin(now*1.76)+.075*Math.sin(now*3.67);
    const chop = unit(flow+.5*breeze+.24*rain);
    mix.loop('wake',sources.screw.gain*(.095+.39*Math.sqrt(flow)+.11*opposing+.08*chop)*swell*(cabin ? .32 : 1),
      (bulk ? .76 : .99)+.58*flow,.46*sources.screw.pan+.12*Math.sin(now*.83),cabin ? 910 : 8500);
    if (now >= this.nextSlap) {
      this.nextSlap = now+(1.8+Math.random()*2.9)/(1+chop*2.2);
      const side = Math.random()<.5 ? sources.port : sources.starboard;
      mix.play('bank',side.gain*(.12+.21*chop),(bulk ? .64 : .88)+Math.random()*.31,
        side.pan,4300,Math.random()*9,.47+Math.random()*.4,0,true);
    }
  }
}
