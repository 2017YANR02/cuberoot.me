import { preload } from 'react-dom';
import { useEffect, useState } from 'react';
import { ClientLoadStatus } from '@/components/StartupStatus';

const posters = new Set([
  'bundNorthEnd', 'regent', 'regentLobby', 'regentRoom', 'regentSuite',
  'regentDoor', 'regentBath', 'regentView', 'regentEntrance', 'regentWindow',
  'regentBar', 'regentSpa', 'regentTerrace', 'astor', 'broadway',
  'waibaiduWalk', 'heroes', 'panorama', 'consulate',
]);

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
  useEffect(()=>{setCamera(new URLSearchParams(location.search).get('shanghai'));},[]);
  if (camera && posters.has(camera)) {
    const options={as:'fetch',crossOrigin:'anonymous'} as const;
    preload('/assets/space/shanghai-v1/huangpu.json?v=20260908-traffic',options);
    if (process.env.NODE_ENV==='production' && process.env.NEXT_PUBLIC_SPACE_BLENDER!=='1' && process.env.NEXT_PUBLIC_SPACE_STREAMING!=='1') {
      preload('/assets/space/shanghai-v1/skyline-261218.json.gz',options);
      preload('/assets/space/shanghai-v1/districts-261224.json.gz',options);
    }
  }
  return <>
    <ClientLoadStatus label={{ zh: '正在打开魔方空间…', en: 'Opening Cube space…' }} />
    {camera && posters.has(camera) && <div style={{position:'relative',height:'max(480px, calc(100dvh - 236px))'}}>
      <ShanghaiPoster camera={camera} />
    </div>}
  </>;
}
