import { Vector3, type PerspectiveCamera } from 'three';
import { officeField, officeFootfall, type ShoeContact } from './space-company-sound';
import { mixCybercab } from './cybercab/sound';
import type { BundJourney } from './space-bund-journey';
import type { Swim } from './space-swim';
import { STEP_METRES } from './space-bund-traveller';
import type { Navigation } from './space-scene';
import { SpaceSoundMixer } from './space-sound-mixer';
import { TravelAcoustics } from './space-travel-acoustics';
import { VesselAudio, type VesselMotion } from './space-vessel-audio';
import type { SpaceWeather } from './space-weather';

export const SOUND_KEY = 'cuberoot.space.travel-sound.v1';
export type SoundSettings = { enabled: boolean; volume: number };
export function loadSound(): SoundSettings {
  try {
    const s = JSON.parse(localStorage.getItem(SOUND_KEY) ?? 'null');
    if (typeof s?.enabled === 'boolean' && Number.isInteger(s.volume) && s.volume >= 1 && s.volume <= 100) return s;
  } catch { /* Storage is optional. */ }
  return {enabled:true,volume:65};
}

type Ride = ReturnType<BundJourney['tick']>;
type Surroundings = ReturnType<TravelAcoustics['sample']>;
const random = (low: number, high: number) => low + Math.random()*(high-low);
const unit = (x: number) => Math.max(0, Math.min(1,x));

// A short sheet of water followed by a cloud of decaying air bubbles.
// The mixer caches this mono buffer. Vary playback for each hand and kick.
function splash(ctx:AudioContext) {
  const rate=ctx.sampleRate, clip=ctx.createBuffer(1,Math.ceil(rate*.83),rate);
  const samples=clip.getChannelData(0);
  let low=0,mid=0;
  for (let i=0;i<samples.length;i++) {
    const t=i/rate, noise=Math.random()*2-1;
    mid+=.48*(noise-mid);
    low+=.074*(mid-low);
    samples[i]=(1-Math.exp(-83*t))*(.63*mid*Math.exp(-10*t)+1.34*low*Math.exp(-5*t));
  }
  for (let i=0;i<90;i++) {
    const offset=Math.floor(Math.random()**2*rate*.63),hz=random(310,3600),level=random(.014,.072);
    for (let j=0;j<rate*.085;j++) {
      const t=j/rate;
      samples[offset+j]+=level*Math.sin(2*Math.PI*hz*t*(1+t*1.35))*Math.exp(-(66+hz*.073)*t);
    }
  }
  return clip;
}

export class TravelAudio {
  private mix?: SpaceSoundMixer;
  private active = false;
  private volume = 0;
  private acoustics = new TravelAcoustics();
  private previous = new Vector3();
  private mode = '';
  private nextSample = 0;
  private nextHorn = 0;
  private nextThunder = 0;
  private step = 0;
  private left = false;
  private lastShoe = -1;
  private officeStep = 0;
  private officeTime = 0;
  private readonly right = new Vector3();
  private bump = 0;
  private braking = false;
  private rolling = false;
  private lastSpeed = 0;
  private lastTime = 0;
  private ride?: Ride;
  private ship?: VesselAudio;
  private swimmer?:Swim;
  private lastStroke=0;

  swim(swimmer:Swim|undefined) {
    const mix=this.active && this.volume ? this.mix : undefined;
    if (swimmer!==this.swimmer) {
      this.swimmer=swimmer;
      this.step=this.lastStroke=this.nextSample=0;
      if (swimmer) {
        // The procedural impact gives a sharp transient. A short, filtered
        // river-bed layer supplies the broad sheet of displaced water without
        // downloading a separate splash file.
        mix?.play(splash,.54+.48*swimmer.impact,.69,-.18,9400);
        mix?.play(splash,.61,.47,.19,1900,0,undefined,.095);
        mix?.play('bank',.16+.2*swimmer.impact,random(.76,.94),random(-.22,.22),4200,
          random(0,7),.74,.045,true);
      }
    } else if (swimmer && swimmer.strokes!==this.lastStroke) {
      this.lastStroke=swimmer.strokes;
      const volume=.17+.31*swimmer.effort;
      for (const side of [-1,1]) mix?.play(splash,volume,random(1.02,1.23),side*.59,6300,0,.53,random(0,.048));
      mix?.play(splash,.22,.71,0,1130,0,.49,.39);
      mix?.play('bank',.07+.1*swimmer.effort,random(.84,1.08),0,2500,random(0,8),.36,.035,true);
    }
  }

  constructor(private invalidate: () => void) {}

  settings({enabled,volume}: SoundSettings) {
    this.volume = enabled ? (volume/100)**1.4 : 0;
    if (!this.active) return;
    if (this.mix) this.mix.level(this.volume);
    this.unlock();
    this.refresh();
  }

  // Arm while the gesture that requests the ride is still on the stack.
  // A deep link can arrive before any gesture. In that case the first key,
  // click or touch on the scene retries without silently autoplaying.
  enable(active: boolean) {
    if (this.active === active) return;
    this.active = active;
    this.mode = '';
    if (!active) {
      this.mix?.level(0);
      this.acoustics = new TravelAcoustics();
      this.ship = undefined;
    } else if (this.mix) this.mix.level(this.volume);
    else if (navigator.userActivation?.hasBeenActive !== false) this.unlock();
  }

  unlock() {
    if (!this.active || !this.volume || typeof AudioContext === 'undefined') return;
    if (this.mix) { this.mix.resume(); return; }
    try {
      this.mix = new SpaceSoundMixer(this.refresh);
      this.mix.level(this.volume);
      this.refresh();
    } catch (error) { console.warn('Space audio unavailable',error); }
  }

  private refresh = () => { this.nextSample = 0; this.invalidate(); };

  vehicle(ride: Ride) { this.ride = ride; }

  vessel(frame: VesselMotion) {
    if (this.ship?.kind !== frame.kind) {
      if (this.mix) this.ship?.stop(this.mix);
      this.ship = new VesselAudio(frame);
      this.nextSample = 0;
    } else if (this.ship.frame.cabin !== frame.cabin) this.nextSample = 0;
    this.ship.input(frame,this.active && this.volume ? this.mix : undefined);
  }

  land() {
    // Sample the surface at contact, including its indoor reflections.
    this.step=STEP_METRES;
  }

  office(time: number, camera: PerspectiveCamera, stride: number, tour?: { footfall?: ShoeContact }) {
    const mix = this.mix;
    if (!mix || !this.active || !this.volume || mix.ctx.state !== 'running') return;
    const mode = tour ? 'office-tour' : 'office-walk';
    if (mode !== this.mode) {
      if (this.mode && !this.mode.startsWith('office-')) mix.silence();
      this.mode = mode;
      this.step = STEP_METRES * .7;
      this.officeTime = time;
      this.nextSample = 0;
      mix.prepare('x5-shoes');
    }
    if (time >= this.nextSample) {
      this.nextSample = time + 54;
      this.right.set(1, 0, 0).applyQuaternion(camera.quaternion);
      officeField(mix, camera.position, this.right);
    }
    if (tour) {
      if (tour.footfall !== undefined) officeFootfall(mix, camera.position, tour.footfall);
    } else {
      if (stride > 0 && stride < 1.6) this.step += stride;
      if (this.step >= STEP_METRES) {
        this.step %= STEP_METRES;
        const speed = stride * 1000 / Math.max(1, time - this.officeTime);
        officeFootfall(mix, camera.position, { step: this.officeStep++, speed });
      }
      this.officeTime = time;
    }
  }

  private footfall(mix: SpaceSoundMixer, place: Surroundings, weather: SpaceWeather['sound']) {
    const {indoor,finish} = place;
    const soft = /carpet|rug|wool|tatami|grass|lawn|fabric|felt|japanese|地毯|草坪/i.test(finish) || !indoor && weather.snow;
    const wood = /wood|board|deck|parquet|timber|oak|vintage|木/i.test(finish);
    const shoe = (this.lastShoe+1+Math.floor(Math.random()*(soft ? 6 : 7))) % (soft ? 7 : 8);
    this.lastShoe = shoe;
    this.left = !this.left;
    const pan = this.left ? -.16 : .16;
    const offset = .5 * (shoe + (soft ? 8 : 0));
    const rate = random(.95,1.07) * (wood ? .86 : 1);
    const gain = random(.85,1.06) * (soft ? .63 : .94);
    const cutoff = soft ? 2200 : wood ? 5900 : 14300;
    mix.play('steps',gain,rate,pan,cutoff,offset,.47);
    if (indoor && !soft) {
      // Wall and ceiling reflections are short enough to fuse with the step.
      mix.play('steps',.17*gain,rate,-.55,3700,offset,.41,.028);
      mix.play('steps',.105*gain,rate,.43,2400,offset,.37,.053);
    }
    if (!indoor && place.bridge > .08) {
      // A low soffit returns a quiet, delayed reflection. It is intentionally
      // softer than an indoor wall and follows the bridge's side in the mix.
      const reflection = gain * (.09 + .13 * place.bridge);
      const reflectionPan = Math.max(-.82,Math.min(.82,place.bridgePan + pan*.18));
      mix.play('steps',reflection,rate,reflectionPan,1700,offset,.34,.065 + .08 * place.bridge);
    }
    if (weather.wet && !indoor) mix.play('rain',.31,random(.62,.86),pan,9700,random(0,8),.104);
    if (weather.snow && !indoor) mix.play('cycle',.23,.52,pan,5700,random(0,7),.11);
  }

  update(time: number, navigation: Navigation, stride: number, weather: SpaceWeather,
    ...scene: Parameters<TravelAcoustics['sample']>) {
    const mix = this.mix;
    if (!mix || !this.active || !this.volume || mix.ctx.state !== 'running') return;
    const [camera, city, , room] = scene;
    if (!city && navigation === 'walk' && room?.style === 'company' && room.environment === 'original') {
      this.office(time, camera, stride);
      return;
    }
    if (this.mode.startsWith('office-')) mix.silence();
    const cruise = navigation !== 'ship' && city?.cruising ? city.cruiseView : undefined;
    const mode = cruise ?? navigation;
    if (this.ship && mode !== 'ship') {
      this.ship.stop(mix);
      this.ship = undefined;
    }
    if (mode === 'orbit') return;
    const now = mix.ctx.currentTime;
    const changed = mode !== this.mode;
    if (changed) {
      this.mode = mode;
      this.step = STEP_METRES*.72;
      this.previous.copy(camera.position);
      this.nextHorn = now+random(7,18);
      this.nextThunder = 0;
      this.bump = random(5,14);
      this.braking = false;
      if (mode === 'walk') mix.prepare('steps');
      if (mode === 'bike') { mix.prepare('cycle'); mix.prepare('drive'); }
    }
    const walk = mode === 'walk', bike = mode === 'bike', car = mode === 'car';
    const ride = bike || car ? this.ride : undefined;
    const ship = this.ship;
    const speed = ride?.speed ?? 0;
    if (walk && stride > 0 && stride < 1.6) this.step += stride;
    const step = walk && !this.swimmer && this.step >= STEP_METRES;
    const wet = weather.sound;
    if (wet.storm && wet.flash > .01 && now > this.nextThunder) {
      this.nextThunder = now + 4;
      mix.play('thunder',random(.56,.81),random(.78,1.06),random(-.6,.6),6200,0,undefined,random(1.25,3.2),true);
    }
    if (!this.braking && ride?.brake && speed > (bike ? .3 : 6))
      mix.play('rubber',bike ? .27 : .075,bike ? 1.65 : 1.08,-.1,bike ? 3800 : 1420,1.4,.54);
    const changedBrake = !!ride?.brake !== this.braking;
    this.braking = !!ride?.brake;
    // Never skip a footfall, stop or brake for a spatial update throttle.
    const moving = !!(ship ? ship.frame.speed || ship.frame.throttle : speed);
    const stopped = this.rolling && !moving;
    this.rolling = moving;
    if (!changed && time < this.nextSample && !step && !changedBrake && !stopped) return;
    this.nextSample = time + 78;
    const dt = Math.max(.015,(time-this.lastTime)/1000);
    this.lastTime = time;
    const eye = camera.position;
    const distance = this.previous.distanceTo(eye);
    this.previous.copy(eye);
    const place = this.acoustics.sample(...scene);
    if (step) {
      this.step %= STEP_METRES;
      this.footfall(mix,place,wet);
    }
    const flight = mode === 'drone', aboard = !!cruise && cruise !== 'air';
    const indoor = walk && place.indoor;
    const cabin = car || cruise === 'helm' || ship?.frame.cabin;
    const submerged=this.swimmer ? unit((this.swimmer.depth+.045)/.12) : 0;
    const bridgeShelter = unit(place.bridge);
    const outsideCutoff = 18500*(.016**submerged);
    const bridgeMix = Math.sqrt(bridgeShelter);
    const bridgeCutoff = outsideCutoff*(1-bridgeMix) + 2400*bridgeMix;
    mix.shelter(indoor ? 860 : cabin ? 1320 : Math.min(outsideCutoff, bridgeCutoff),
      indoor ? .19 : cabin ? .37 : (1-.77*submerged) * (1-.16*bridgeShelter));
    // Indoor rooms have a short, warm tail. A low bridge gives a little more
    // delay and less high end, while the open river stays nearly anechoic.
    const reflection = indoor ? .48 : cabin ? .24 : .035 + .33 * bridgeMix;
    mix.reverb(reflection,
      indoor ? .095 : cabin ? .11 : .145 + .11 * bridgeMix,
      indoor ? .2 : cabin ? .16 : .18 + .16 * bridgeMix,
      indoor ? 2050 : cabin ? 1800 : 3100 - 1050 * bridgeMix);
    const ground = 1/(1+Math.max(0,eye.y-8)/92);
    const motion = ship ? Math.abs(ship.frame.speed) : bike || car ? speed : flight ? Math.min(21,distance/dt) :
      walk ? Math.min(2.2,distance/dt) : cruise ? 9.6 : 0;
    const rolling = unit(speed/(bike ? 6 : 11));
    const breeze = unit((wet.wind + motion*.91 + (flight ? 3 : 0))/15);
    const gust = .96 + .08*Math.sin(now*1.4) + .09*Math.sin(now*.53);
    const windShelter = 1-.56*bridgeShelter;
    mix.loop('wind',(.15+.53*breeze)*gust*windShelter,.91+.39*breeze,Math.sin(now*.36)*.19,
      2450+breeze*7900-1200*bridgeShelter);
    if (car) {
      const acceleration=changed || dt>.4 ? 0 : (speed-this.lastSpeed)/dt;
      mixCybercab(mix,ride,acceleration,breeze,wet.wet);
    } else {
      if (changed) { mix.loop('traction',0); mix.loop('regen',0); }
      if (ship) ship.update(mix,this.acoustics.ship(camera,ship.frame),dt,breeze);
      else {
        mix.loop('air',indoor ? .12 : (.36*breeze+.12*unit(motion/6)),indoor ? .61 : .96+.7*breeze,0,indoor ? 470 : 1650);
        mix.loop('cabin',aboard ? .39 : 0,.79,0,1050);
      }
      mix.loop('rubber',Math.sqrt(rolling)*.23*(wet.wet ? 1.36 : 1),.69+rolling*.55,0,8200);
    }
    this.lastSpeed=speed;
    mix.loop('street',city ? (.18+.17*wet.day)*ground : 0,.97,0,wet.snow ? 2850 : 12400);
    mix.loop('leaves',(.075+.30*place.trees)*wet.day*(1-wet.rain)**2*ground,.98,place.treesPan);
    const waterPulse = 1 + .12*Math.sin(now*.43) + .06*Math.sin(now*.91);
    mix.loop('bank',.51*place.shore*(1-wet.rain*.56)*waterPulse,1+.025*Math.sin(now*.37),place.waterPan,
      12400-2600*submerged-1900*bridgeShelter);
    mix.loop('bridge',place.bridge * (.11 + .2*place.shore) * (1-wet.rain*.24),.76+.08*wet.wind,
      place.bridgePan,1450-420*submerged);
    mix.loop('rain',.65*wet.rain**.73,wet.hail ? 1.52 : .82+.25*wet.rain,0,wet.hail ? 15600 : 11900);
    if (wet.storm) mix.prepare('thunder');
    if (!ship && place.vessel && (place.shore > .1 || aboard)) {
      mix.prepare('ship');
      if (now > this.nextHorn) {
        mix.play('ship',.32/(1+place.vessel.distance/340),random(.8,1.04),place.vessel.pan,2400,0,undefined,0,true);
        this.nextHorn = now+random(46,104);
      }
    }
    const traffic = place.passing;
    const pass = traffic ? place.traffic/(1+(traffic.distance/12)**2) : 0;
    mix.loop('passing',pass*(wet.wet ? .85 : .69),1.26+place.approach*.009,traffic?.pan,2100+pass*8700);

    const pedal = ride?.powered && !ride.brake;
    mix.loop('drive',bike && pedal ? .34*Math.sqrt(rolling) : 0,.57+rolling*.77,.12);
    mix.loop('cycle',bike ? Math.sqrt(rolling)*(pedal ? .17 : .52) : 0,.56+rolling*.83,-.08);
    mix.loop('motor',aboard ? .22 : 0,.71,0,560);
    mix.loop('rotor',flight ? .22 : 0,1+.16*unit(motion/10)+.014*Math.sin(now*2.9));
    if (this.swimmer) {
      const speed=unit(this.swimmer.speed/2.2);
      mix.loop('wake',(.26+.38*speed+.26*submerged)*this.swimmer.floating,.74+.44*speed-.23*submerged,0,6800*(.092**submerged));
    } else if (!ship) mix.loop('wake',aboard ? cruise === 'stern' ? .6 : cruise === 'helm' ? .14 : .36 : 0,1.37,.08);
    if (ride && speed > 1 && distance < 8 && (this.bump -= distance) <= 0) {
      mix.play('steps',.115+rolling*.1,car ? .56 : .91,random(-.3,.3),car ? 300 : 2100,4,.34);
      this.bump = random(8,24);
    }
  }

  dispose() { this.mix?.dispose(); }
}
