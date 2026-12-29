import PageHeading from '@/components/PageHeading';
import { useTrainingHost } from '@/lib/training-host';

/** 计时器顶栏已包含导航与页面名称，嵌入时只保留读屏标题。 */
export default function ProgressHeading({ title, backHref }: { title: string; backHref: string }) {
  const host = useTrainingHost();
  if (host) return <h1 className="sr-only">{title}</h1>;
  return (
    <div className="alg-cat-header">
      <PageHeading backHref={backHref} titleClassName="alg-cat-title">{title}</PageHeading>
    </div>
  );
}
