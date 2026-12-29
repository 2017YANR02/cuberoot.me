'use client';

import dynamic from 'next/dynamic';
import { Suspense, useState } from 'react';
import { parseAsStringEnum, useQueryState } from 'nuqs';
import SpaceRecoveryBoundary from './SpaceRecoveryBoundary';
import { SpaceLoading } from './ShanghaiLoading';
import { CarWorkshop } from './road-fleet/CarWorkshop';
import { carModels, type CarModel } from './road-fleet/kit';
import './space.css';

const SpacePage = dynamic(() => import('./SpacePage').then(module => module.LinkedSpacePage), {
  ssr: false,
  loading: SpaceLoading,
});

function SpaceEntry() {
  const [vehicle,setVehicle]=useQueryState('vehicle',parseAsStringEnum<CarModel>([...carModels]).withOptions({history:'push'}));
  // Opening a vehicle link should not start a second renderer or request
  // the city. Entering from a ride keeps that scene parked behind the dialog.
  const [direct,setDirect]=useState(!!vehicle);
  if (direct && vehicle) return <main className="cube-space" data-glisse-refraction="off">
    <CarWorkshop model={vehicle} standalone onClose={()=>void setVehicle(null,{history:'replace'})}/>
  </main>;
  return <SpacePage workshop={vehicle} setWorkshop={model=>{
    if (model) {
      setDirect(false);
      void setVehicle(model);
    } else if (window.history.length>1) window.history.back();
    else void setVehicle(null,{history:'replace'});
  }}/>;
}

export default function Page() { return <Suspense fallback={null}><SpaceRecoveryBoundary><SpaceEntry/></SpaceRecoveryBoundary></Suspense>; }
