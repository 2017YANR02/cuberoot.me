import { preload } from 'react-dom';
import { useEffect, useState } from 'react';
import { companyPlaces } from './space-company';
import { opensInShanghai } from './space-storage';
import { silhouetteFile } from './space-shanghai-silhouettes';
import { cityMapPath, citySourcePath, cityStreamPath, useCityStream } from './space-shanghai-policy';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { posters } from './space-shanghai-photos';

export function ShanghaiPoster({camera}:{camera:string}) {
  if (!posters.has(camera)) return null;
  const src='/assets/space/shanghai-v1/posters/'+camera+'.jpg';
  preload(src,{as:'image',fetchPriority:'high'});
  return <div aria-hidden="true" style={{backgroundImage:`url(${src})`,backgroundSize:'cover',
    backgroundPosition:'center',position:'absolute',inset:0,pointerEvents:'none'}} />;
}

// The route shell is intentionally independent of Three.js. Begin the
// mandatory city requests while the rest of the client is being parsed.
export function SpaceLoading() {
  const [camera,setCamera]=useState<string|null>(null);
  useEffect(()=>{
    const params = new URLSearchParams(location.search);
    if (companyPlaces.some(place => params.get('company') === place)) return;
    const requested = params.get('shanghai');
    setCamera(requested ?? (opensInShanghai() ? 'northBund' : null));
  },[]);
  if (camera) {
    const options={as:'fetch',crossOrigin:'anonymous'} as const;
    preload(cityMapPath,options);
    if (useCityStream) {
      preload(cityStreamPath+'index.json',options);
      preload(citySourcePath,options);
    } else if (process.env.NODE_ENV==='production' && process.env.NEXT_PUBLIC_SPACE_BLENDER!=='1') {
      preload('/assets/space/shanghai-v1/skyline-261218.json.gz',options);
      preload('/assets/space/shanghai-v1/'+silhouetteFile,options);
    }
  }
  return <>
    <ClientLoadStatus label={{ zh: '正在打开魔方空间…', en: 'Opening Cube space…' }} />
    {camera && posters.has(camera) && <div style={{position:'relative',height:'100dvh'}}>
      <ShanghaiPoster camera={camera} />
    </div>}
  </>;
}
