import { FORMULA_RECOGNITION_IDS } from '@cuberoot/shared/timer/training-set-metadata';
import RecognizeTrainer from '@/components/RecognizeTrainer';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return FORMULA_RECOGNITION_IDS.map(algSetId => ({ algSetId }));
}

export default async function Page({ params }: {
  params: Promise<{ algSetId: string }>;
}) {
  const { algSetId } = await params;
  return <RecognizeTrainer algSetId={algSetId} />;
}
