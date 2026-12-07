import type { ComponentProps } from 'react';
import PersonLink from '@/components/PersonLink';
import { Flag } from '@/components/Flag';
import { countryName } from '@/lib/country-name';
import { countryToIso2 } from '@cuberoot/shared/country-flag';
import { personFlagIso2 } from '@/lib/country-flags';

export function ResultsTable({className = '', ...props}:ComponentProps<'table'>) {
  return <table {...props} className={`wse-table ${className}`.trim()}/>;
}

export function ResultPerson({id,name,isZh,country,showCountryName=false}:{id:string;name:string;isZh:boolean;country?:string;showCountryName?:boolean}) {
  const iso2 = country || personFlagIso2(id);
  return <><PersonLink wcaId={id} name={name} isZh={isZh} flag={iso2 && <>
    <Flag iso2={iso2} spanClassName="country-flag" imgClassName="country-flag-ct"/>{' '}
  </>}/>{iso2 && showCountryName && <>{' '}{countryName(countryToIso2(iso2) || iso2,isZh)}</>}</>;
}
