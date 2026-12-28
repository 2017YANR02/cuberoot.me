import { Vector3 } from 'three';
import { mixCybercab } from './cybercab/sound';
import type { BundJourney } from './space-bund-journey';
import { STEP_METRES } from './space-bund-traveller';
import type { Navigation } from './space-scene';
import { SpaceSoundMixer } from './space-sound-mixer';
import { TravelAcoustics } from './space-travel-acoustics';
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
  private bump = 0;
  private braking = false;
  private rolling = false;
  private lastSpeed = 0;
  private lastTime = 0;
  private ride?: Ride;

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
    if (weather.wet && !indoor) mix.play('rain',.31,random(.62,.86),pan,9700,random(0,8),.104);
    if (weather.snow && !indoor) mix.play('cycle',.23,.52,pan,5700,random(0,7),.11);
  }

  update(time: number, navigation: Navigation, stride: number, weather: SpaceWeather,
    ...scene: Parameters<TravelAcoustics['sample']>) {
    const mix = this.mix;
    if (!mix || !this.active || !this.volume || mix.ctx.state !== 'running') return;
    const [camera,city] = scene;
    const cruise = city?.cruising ? city.cruiseView : undefined;
    const mode = cruise ?? navigation;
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
    const speed = ride?.speed ?? 0;
    if (walk && stride > 0 && stride < 1.6) this.step += stride;
    const step = walk && this.step >= STEP_METRES;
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
    const stopped = this.rolling && !speed;
    this.rolling = !!speed;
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
    const cabin = car || cruise === 'helm';
    mix.shelter(indoor ? 860 : cabin ? 1320 : 18500, indoor ? .19 : cabin ? .37 : 1);
    const ground = 1/(1+Math.max(0,eye.y-8)/92);
    const motion = bike || car ? speed : flight ? Math.min(21,distance/dt) :
      walk ? Math.min(2.2,distance/dt) : cruise ? 9.6 : 0;
    const rolling = unit(speed/(bike ? 6 : 11));
    const breeze = unit((wet.wind + motion*.91 + (flight ? 3 : 0))/15);
    const gust = .96 + .08*Math.sin(now*1.4) + .09*Math.sin(now*.53);
    mix.loop('wind',(.15+.53*breeze)*gust,.91+.39*breeze,Math.sin(now*.36)*.19,2450+breeze*7900);
    if (car) {
      const acceleration=changed || dt>.4 ? 0 : (speed-this.lastSpeed)/dt;
      mixCybercab(mix,ride,acceleration,breeze,wet.wet);
    } else {
      if (changed) { mix.loop('traction',0); mix.loop('regen',0); }
      mix.loop('air',indoor ? .12 : (.36*breeze+.12*unit(motion/6)),indoor ? .61 : .96+.7*breeze,0,indoor ? 470 : 1650);
      mix.loop('cabin',aboard ? .39 : 0,.79,0,1050);
      mix.loop('rubber',Math.sqrt(rolling)*.23*(wet.wet ? 1.36 : 1),.69+rolling*.55,0,8200);
    }
    this.lastSpeed=speed;
    mix.loop('street',city ? (.18+.17*wet.day)*ground : 0,.97,0,wet.snow ? 2850 : 12400);
    mix.loop('leaves',(.075+.30*place.trees)*wet.day*(1-wet.rain)**2*ground,.98,place.treesPan);
    mix.loop('bank',.51*place.shore*(1-wet.rain*.56),1,place.waterPan);
    mix.loop('rain',.65*wet.rain**.73,wet.hail ? 1.52 : .82+.25*wet.rain,0,wet.hail ? 15600 : 11900);
    if (wet.storm) mix.prepare('thunder');
    if (place.vessel && (place.shore > .1 || aboard)) {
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
    mix.loop('wake',aboard ? cruise === 'stern' ? .6 : cruise === 'helm' ? .14 : .36 : 0,1.37,.08);
    if (ride && speed > 1 && distance < 8 && (this.bump -= distance) <= 0) {
      mix.play('steps',.115+rolling*.1,car ? .56 : .91,random(-.3,.3),car ? 300 : 2100,4,.34);
      this.bump = random(8,24);
    }
  }

  dispose() { this.mix?.dispose(); }
}
