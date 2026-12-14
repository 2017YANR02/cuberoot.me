'use client';

import MoreToggle from '@/components/MoreToggle';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Apple, Hand, Heart, Moon, Sparkles, Star, Check, Loader2 } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import PetLevelBadge from '@/components/PetLevelBadge';
import { tr, useLang } from '@/i18n/tr';
import { useAuthUser } from '@/lib/auth-store';
import { adoptPet, careForPet, getMyPets, type AdoptedPet } from '@/lib/deskpet-api';
import { CARE_ACTIONS, careWait, currentCare, petLevel, type CareAction } from '@/lib/deskpet-care';
import { petCareArt, petCareDuration, type ThemeId } from '@/lib/deskpet-themes';
import RootBeast3D from './RootBeast3D';
import { getRootBeastScene, ROOTBEAST_SCENES } from '@/lib/deskpet-rootbeast';
import './DeskPetHome.css';

const ACTIONS = {
  feed: { icon: Apple, label: { zh: '喂食', en: 'Feed' }, reply: { zh: '吃饱啦，谢谢你的点心。', en: 'That was delicious. Thank you!' } },
  pet: { icon: Hand, label: { zh: '摸摸', en: 'Pet' }, reply: { zh: '再摸一下，好不好？', en: 'One more little head scratch?' } },
  play: { icon: Sparkles, label: { zh: '玩耍', en: 'Play' }, reply: { zh: '和你一起玩，最开心。', en: 'Playing together is my favorite.' } },
  rest: { icon: Moon, label: { zh: '小睡', en: 'Nap' }, reply: { zh: '眯一会儿，醒来再找你。', en: 'A tiny nap. See you in a moment.' } },
};

export default function DeskPetHome({ character, label, locked = false, picker }: {
  character: ThemeId; label: { zh: string; en: string }; locked?: boolean; picker: (owned?: string[]) => ReactNode;
}) {
  const user = useAuthUser();
  const lang = useLang();
  const owner = user ? String(user.uid ?? user.wcaId) : '';
  const [record, setRecord] = useState<{ owner: string; pets: AdoptedPet[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(0);
  const [reaction, setReaction] = useState<{ action: CareAction; at: number; src: string; duration: number; gained: boolean; leveled: boolean } | null>(null);
  const generation = useRef(0);
  const readVersion = useRef(0);
  const [reload, setReload] = useState(0);
  const busy = useRef(false);
  const selected = record?.owner === owner ? record.pets.find(p => p.id === character) : undefined;
  const care = selected && currentCare(selected.care, now || selected.care.updatedAt);
  const rank = petLevel(care?.bond ?? 0);
  useEffect(() => {
    const g = ++generation.current;
    busy.current = false; setSaving(false); setReaction(null); setError(''); setLoading(true);
    const load = () => {
      if (busy.current) return;
      const read = ++readVersion.current;
      if (!owner) { setRecord(null); setLoading(false); return; }
      void getMyPets().then(pets => {
        if (generation.current === g && readVersion.current === read && !busy.current) { setRecord({ owner, pets }); setError(''); }
      }).catch(() => { if (generation.current === g && readVersion.current === read) setError(tr({ zh: '暂时没能连上小窝，请重试。', en: 'Could not reach your pet home. Please retry.' })); })
        .finally(() => { if (generation.current === g && readVersion.current === read) setLoading(false); });
    };
    load(); setNow(Date.now());
    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    window.addEventListener('focus', load);
    return () => { generation.current++; clearInterval(clock); window.removeEventListener('focus', load); };
  }, [owner, character, reload]);
  useEffect(() => {
    if (!reaction) return;
    const timer = setTimeout(() => setReaction(null), Math.max(0,reaction.at+reaction.duration-Date.now()));
    return () => clearTimeout(timer);
  }, [reaction]);
  const update = (pet: AdoptedPet) => setRecord(old => ({ owner, pets: [...(old?.owner === owner ? old.pets.filter(p=>p.id!==pet.id) : []),pet] }));
  const interact = async (action?: CareAction) => {
    if (!owner || locked || busy.current || reaction || loading || error || (action && !selected)) return;
    busy.current = true; readVersion.current++; setSaving(true);
    const g = generation.current;
    try {
      if (!action) {
        const pet = await adoptPet(character);
        if (g !== generation.current) return;
        update(pet); setNow(Date.now());
        setReaction({ action: 'pet', at: Date.now(), src: petCareArt(character,'pet'), duration: petCareDuration(character,'pet'), gained: false, leveled: false });
      } else {
        const result = await careForPet(character, action);
        if (g !== generation.current) return;
        update(result.pet); setNow(Date.now());
        if (result.accepted) {
          const special = character === 'rootbeast' ? getRootBeastScene(action==='rest' && rank.level>=4 ? 'rootbeast:moon-hug' : action==='play' && rank.level>=16 ? 'rootbeast:dance' : undefined) : undefined;
          const src = special?.src ?? petCareArt(character,action);
          setReaction({ action, at: Date.now(), src, duration: special?.durationMs ?? petCareDuration(character,action), gained: result.gained, leveled: petLevel(result.pet.care.bond).level > rank.level });
        }
      }
      window.dispatchEvent(new Event('pets:updated'));
    } catch { if (g === generation.current) setError(tr({ zh: '这次没有保存成功，请重试。', en: 'Could not save. Please retry.' })); }
    finally { if (g === generation.current) { busy.current=false; setSaving(false); } }
  };
  const days = selected && now ? Math.max(1, Math.floor((now-new Date(selected.adoptedAt).getTime())/86400000)+1) : 1;
  const tip = care && !locked && (
    care.energy < 15 ? { action: 'rest', zh: '困了，陪我眯一会儿吧。', en: 'Time for a little nap?' }
      : care.food < 45 ? { action: 'feed', zh: '有点饿了，想吃一口点心。', en: 'I could use a little snack.' }
      : care.mood < 45 ? { action: 'play', zh: '来陪我玩一会儿吧。', en: 'Can we play for a bit?' }
      : care.energy < 35 ? { action: 'rest', zh: '打个盹，等会儿再玩。', en: 'A quick nap before we play again.' }
      : null
  );
  const message = reaction ? reaction.leveled ? tr({zh:`升级啦！现在是 Lv.${rank.level}`,en:`Level up! Now Lv.${rank.level}`})
    : reaction.action==='feed' && now-reaction.at < reaction.duration*.9 ? tr({zh:'咔嚓，慢慢嚼……',en:'Crunch, crunch…'}) : tr(ACTIONS[reaction.action].reply)
    : locked ? tr({ zh: '还未开放领养，先看看我的表情吧。', en: 'Adoption is coming later. See my expressions for now.' })
    : tip ? tr(tip)
    : selected ? tr({zh:'你来啦，今天过得怎么样？', en:'How was your day?'})
    : owner && loading ? '' : tr({zh:'你好呀，要一起回家吗？',en:'Hi! Can I come home with you?'});
  const src = reaction?.src ?? petCareArt(character, 'idle');
  const clip = character === 'rootbeast' && ROOTBEAST_SCENES.find(scene => scene.src === src);
  return <section className="pet-home" aria-label={tr({zh:'宠物小窝',en:'Pet home'})}>
    {picker(record?.owner === owner ? record.pets.map(p => p.id) : owner ? undefined : [])}
    <div className="pet-home-caption">
      {care && <><span>{tr({zh:`相伴第 ${days} 天`,en:`Day ${days} together`})}</span>
        <PetLevelBadge bond={care.bond}/></>}
    </div>
      <button type="button" className="pet-home-stage" data-pet={character} data-idle={!reaction} onClick={()=>void interact('pet')}
        disabled={!!(care && careWait(care,'pet',now)>0) || !selected || !!reaction || saving || locked || loading || !!error} aria-label={tr({zh:'摸摸宠物',en:'Pet your companion'})}>
        {clip ? <RootBeast3D key={reaction?.at ?? 'idle'} clip={clip} label={tr(label)} />
          : <img key={`${character}-${reaction?.at ?? 'idle'}`} src={src} alt={tr(label)} draggable={false} />}
        {reaction?.gained && <span className="pet-home-gain" key={reaction.at}><Star size={16}/>+1 XP</span>}
      </button>
      <p className="pet-home-message" role="status">{message}</p>
    {care ? <>
      <div className="pet-home-needs">
        {([{key:'food',label:{zh:'饱腹',en:'Food'}},{key:'mood',label:{zh:'心情',en:'Mood'}},{key:'energy',label:{zh:'活力',en:'Energy'}}] as const).map(({key,label}) =>
          <div key={key}>
            <span>{tr(label)} <b>{Math.round(care[key])}</b></span>
            <meter min={0} max={100} value={care[key]} aria-label={tr(label)}/>
          </div>)}
      </div>
      <div className="pet-home-actions">
        {CARE_ACTIONS.map(action => {
          const {icon:Icon,label:actionLabel}=ACTIONS[action];
          const wait = Math.ceil(careWait(care,action,now)/1000);
          const done = care.rewarded.includes(action);
          return <button className="pet-home-care-action" type="button" key={action}
            aria-label={wait ? `${tr(actionLabel)} ${wait}s` : undefined}
            data-suggested={!!tip && tip.action === action}
            disabled={saving || !!reaction || wait>0 || locked || !!error || (action==='play' && care.energy<15)}
            onClick={()=>void interact(action)}>
            <span><Icon size={25} strokeWidth={1.75}/>{done && <Check size={12} className="pet-home-action-done" aria-label={tr({zh:'今日已获得经验',en:'XP earned today'})}/>}</span>
            {wait ? `${wait}s` : tr(actionLabel)}
          </button>;
        })}
      </div>
      <details className="pet-home-growth">
        <MoreToggle as="summary">
          {tr({zh:`今日陪伴 ${care.rewarded.length}/4`,en:`Today ${care.rewarded.length}/4`})}
          {rank.next!==null && <span>{tr({zh:`再 ${rank.next-rank.xp} XP 升级`,en:`${rank.next-rank.xp} XP to level up`})}</span>}
        </MoreToggle>
        <progress value={rank.progress} max={1} aria-label={tr({zh:'等级进度',en:'Level progress'})}/>
        {character==='rootbeast' && rank.level < 16 && <p>{rank.level<4
          ? tr({zh:'Lv.4 解锁抱月小睡',en:'Lv.4 unlocks a moonlit nap'})
          : tr({zh:'Lv.16 解锁开心舞步',en:'Lv.16 unlocks a happy dance'})}</p>}
        <p>{tr({zh:'每种互动每天首次可得 1 XP。四颗星换一个月亮，四个月亮换一个太阳。休息几天也不会掉级。',en:'Each action earns 1 XP once a day. Four stars make a moon and four moons make a sun. Time away never lowers your level.'})}</p>
      </details>
    </> : loading && owner ? <p className="pet-home-status"><Loader2 size={16}/>{tr({zh:'正在打开小窝…',en:'Opening your home…'})}</p>
        : locked ? <AppLink className="pet-primary" href={`/pets/gallery?pet=${character}`} prefetch={false}>{tr({zh:'查看表情', en:'View gallery'})}</AppLink>
        : owner ? <button type="button" className="pet-primary" onClick={()=>void interact()} disabled={saving || !!error}>{saving ? <Loader2 size={18}/> : <Heart size={18}/>} {tr({zh:`领养${label.zh}`,en:`Adopt ${label.en}`})}</button>
        : <AppLink className="pet-primary" href={`/account?next=${encodeURIComponent(`${lang==='zh'?'/zh':''}/pets?pet=${character}`)}`} prefetch={false}><Heart size={18}/>{tr({zh:'登录并领养',en:'Sign in to adopt'})}</AppLink>}
      {error && <div className="pet-home-error" role="alert"><p>{error}</p><button className="pet-home-retry" type="button" onClick={()=>setReload(value=>value+1)}>{tr({zh:'重试',en:'Retry'})}</button></div>}
  </section>;
}
