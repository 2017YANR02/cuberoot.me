'use client';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { useCopy } from '@/hooks/useCopy';
import { installedPetAvailable } from '@/lib/installed-content';

import { useEffect, useState } from 'react';
import { useQueryState, parseAsString } from 'nuqs';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import { Share2, ArrowUpRight } from '@app-foundation/icons/lucide';
import { CompactSelect } from '@/components/CompactSelect';
import AppLink from '@/components/AppLink';
import PageBackLink from '@/components/PageBackLink';
import DeskPetHome from '@/components/DeskPetHome';
import RootBeast3D from '@/components/RootBeast3D';
import { getRootBeastScene } from '@/lib/deskpet-rootbeast';
import DeskPetGallery from '@/components/DeskPetGallery';
import { hasAdminAccess, useAuthUser } from '@/lib/auth-store';
import { getDeskPetCatalog } from '@/lib/deskpet-api';
import { THEMES, THEME_IDS, type ThemeId } from '@/lib/deskpet-themes';
import { resolveDeskPets, type DeskPetCatalog } from '@cuberoot/shared/deskpet';
import { galleryItem } from '@/lib/deskpet-gallery';
import { tr, useLang } from '@/i18n/tr';
import './pets.css';

export default function PetsPage({ gallery = false }: { gallery?: boolean }) {
  const lang = useLang();
  const user = useAuthUser();
  const isAdmin = hasAdminAccess(user);
  const [petId,setPetId] = useQueryState('pet',parseAsString.withDefault('rootbeast'));
  const [scene,setScene] = useQueryState('scene',parseAsString.withOptions({history:'push'}));
  const [collection,setCollection] = useQueryState('collection',parseAsString.withDefault('all'));
  const [catalog,setCatalog] = useState<DeskPetCatalog | null>(null);
  const [failed,setFailed] = useState(false);
  const [retry,setRetry] = useState(0);
  const [shareFailed, setShareFailed] = useState(false);
  const { copied, copy } = useCopy({ scope: JSON.stringify([petId, scene, collection]) });
  useEffect(()=>{
    let active=true;
    const load=()=>{
      setFailed(false);
      void getDeskPetCatalog().then(value=>{if(active){setCatalog(current=>!current || value.revision>=current.revision ? value : current);setFailed(false);}}).catch(()=>{if(active)setFailed(true);});
    };
    load();window.addEventListener('focus',load);
    const timer=window.setInterval(load,60000);
    return ()=>{active=false;clearInterval(timer);window.removeEventListener('focus',load);};
  },[retry,isAdmin]);
  const choices = catalog ? resolveDeskPets(THEME_IDS,catalog.entries).filter(entry=>installedPetAvailable(entry.id) && !entry.removed && (isAdmin || !entry.locked)).map(entry=>({
    ...entry,id:entry.id as ThemeId,label:entry.label ?? THEMES[entry.id as ThemeId].label,
    thumb:THEMES[entry.id as ThemeId].thumb,thumbScale:THEMES[entry.id as ThemeId].thumbScale,
  })) : [];
  const pet=choices.find(p=>p.id===petId) ?? choices[0];
  const route=gallery?'/pets/gallery':'/pets';
  const query=new URLSearchParams({pet:pet?.id ?? 'rootbeast'});
  const sharedScene = gallery && pet && scene ? galleryItem(pet.id, scene) : undefined;
  if(sharedScene && scene)query.set('scene',scene);
  if(gallery && collection!=='all')query.set('collection',collection);
  const shareUrl=`https://cuberoot.me${lang==='zh'?'/zh':''}${route}?${query}`;
  const share=async()=>{
    try {
      if(navigator.share)await navigator.share({title:sharedScene ? tr(sharedScene) : tr({zh:'来认识我的小伙伴',en:'Meet my little companion'}),url:shareUrl});
      else setShareFailed(!await copy(shareUrl));
    } catch(error){if(!(error instanceof DOMException && error.name==='AbortError'))setShareFailed(true);}
  };
  useEffect(()=>{setShareFailed(false);},[petId,scene,collection]);
  const changePet = (id: ThemeId) => {
    if (id === pet?.id) return;
    void setPetId(id);
    void setCollection('all');
    if (scene) void setScene(null, { history: 'replace' });
  };
  const picker = (owned?: string[]) => pet && (
    <h1 className="pets-name">
      <CompactSelect<ThemeId> unstyledTrigger showArrow align="center" keyboardListNavigation
        popupClassName="pets-roster" ariaLabel={tr({ zh: '切换伙伴', en: 'Switch companion' })}
        valueText={tr(pet.label)} label={tr(pet.label)} value={pet.id} onChange={changePet}
        items={choices.map(choice => {
          const status = choice.locked ? tr({zh:'未开放', en:'Preview only'})
            : owned?.includes(choice.id) ? tr({zh:'已领养', en:'Adopted'})
            : !gallery && owned ? tr({zh:'可领养', en:'Available'}) : '';
          return { value: choice.id, label: <span className="pets-choice">
            {choice.id === 'rootbeast' ? <span className="pets-rootbeast-thumb"><RootBeast3D still clip={getRootBeastScene('rootbeast:idle')!}/></span>
              : <img alt="" src={choice.thumb} style={{ transform: `scale(${choice.thumbScale ?? 1})` }}/>}
            {tr(choice.label)}{status && <small>{status}</small>}
          </span> };
        })}
        footer={close => <AppLink className="pets-account" href="/account" onClick={close} prefetch={false}>
          {tr({zh:'我的账号',en:'My account'})}<ArrowUpRight size={14}/>
        </AppLink>}
      />
    </h1>
  );
  const shareButton = <button className="pets-share" type="button" onClick={() => void share()} disabled={!pet}>
    {copied ? <CopySuccessIcon size={17}/> : <Share2 size={17}/>}
    <span role="status">{copied ? tr({zh:'已复制',en:'Copied'}) : tr({zh:'分享',en:'Share'})}</span>
  </button>;
  return <main className="pets-page">
    {!sharedScene && <header className="pets-header">
      <PageBackLink />
      <nav aria-label={tr({zh:'宠物导航',en:'Pet navigation'})}>
        <AppLink href={`/pets?pet=${pet?.id ?? petId}`} prefetch={false} aria-current={!gallery?'page':undefined}>{tr({zh:'陪伴',en:'Companion'})}</AppLink>
        <AppLink href={`/pets/gallery?pet=${pet?.id ?? petId}`} prefetch={false} aria-current={gallery?'page':undefined}>{tr({zh:'图鉴',en:'Gallery'})}</AppLink>
      </nav>
      {shareButton}
    </header>}
    {shareFailed && <label className="pets-share-fallback">{tr({zh:'复制这个链接分享',en:'Copy this link to share'})}<input className="pets-share-url" readOnly value={shareUrl} onFocus={e=>e.currentTarget.select()}/></label>}
    {failed && !catalog ? <div className="pets-empty" role="alert"><p>{tr({zh:'宠物加载失败，请重试。',en:'Could not load the pets. Please try again.'})}</p><button className="pet-primary pets-retry-action" onClick={()=>setRetry(v=>v+1)} type="button">{tr({zh:'再试一次',en:'Try again'})}</button></div>
      : !catalog ? <div className="pets-loading"><ClientLoadStatus label={{ zh: '正在加载宠物…', en: 'Loading pets…' }} /></div>
      : !pet ? <p className="pets-empty">{tr({zh:'新的小伙伴还在准备中。',en:'New companions are on their way.'})}</p>
      : gallery ? <DeskPetGallery character={pet.id} characters={choices} selected={scene}
          picker={picker()} shareButton={shareButton} locked={pet.locked}
          setSelected={value => void setScene(value, scene ? { history: 'replace' } : undefined)}
          collectionId={collection} setCollectionId={value => void setCollection(value)}/>
        : <DeskPetHome key={pet.id} character={pet.id} label={pet.label} locked={pet.locked} picker={picker}/>}
  </main>;
}
