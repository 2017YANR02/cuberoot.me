'use client';

import dynamic from 'next/dynamic';
import { Suspense, useState } from 'react';
import { parseAsStringEnum, useQueryState } from 'nuqs';
import SpaceRecoveryBoundary from './SpaceRecoveryBoundary';
import { SpaceLoading } from './ShanghaiLoading';
import { CybercabWorkshop } from './cybercab/CybercabWorkshop';
import './space.css';

const SpacePage = dynamic(() => import('./SpacePage').then(module => module.LinkedSpacePage), {
  ssr: false,
  loading: SpaceLoading,
});

function SpaceEntry() {
  const [vehicle,setVehicle]=useQueryState('vehicle',parseAsStringEnum(['cybercab']).withOptions({history:'push'}));
  // Opening a vehicle link should not start a second renderer or request
  // the city. Entering from a ride keeps that scene parked behind the dialog.
  const [direct,setDirect]=useState(!!vehicle);
  if (direct && vehicle) return <main className="cube-space" data-glisse-refraction="off">
    <CybercabWorkshop standalone onClose={()=>void setVehicle(null,{history:'replace'})}/>
  </main>;
  return <SpacePage workshop={!!vehicle} setWorkshop={open=>{
    if (open) {
      setDirect(false);
      void setVehicle('cybercab');
    } else if (window.history.length>1) window.history.back();
    else void setVehicle(null,{history:'replace'});
  }}/>;
}

export default function Page() { return <Suspense fallback={null}><SpaceRecoveryBoundary><SpaceEntry/></SpaceRecoveryBoundary></Suspense>; }
