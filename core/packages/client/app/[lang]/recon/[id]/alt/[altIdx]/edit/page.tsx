'use client';
// /recon/[id]/alt/[altIdx]/edit — edit existing alternative solution.

import { useParams } from 'next/navigation';
import { originalReconId } from '@cuberoot/shared/recon-identity';
import { parseReconId } from '@/lib/recon-seo';
import AltSubmitForm from '../../AltSubmitForm';

export default function EditAltPage() {
  const params = useParams<{ id: string; altIdx: string }>();
  const rawSeg = (Array.isArray(params?.id) ? params.id[0] : params?.id) ?? '';
  const id = parseReconId(rawSeg); // strip cosmetic slug suffix → numeric id
  const altIdxStr = (Array.isArray(params?.altIdx) ? params.altIdx[0] : params?.altIdx) ?? '';
  const parentId = originalReconId(Number(id));
  return <AltSubmitForm parentId={String(parentId)} editIdx={Number(altIdxStr)}
    sourceParentId={parentId === Number(id) ? undefined : Number(id)} />;
}
