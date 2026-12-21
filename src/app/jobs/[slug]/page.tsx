import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { HiringApp } from '@/components/HiringApp';
import { PageShell, UnavailableNotice } from '@/components/PageShell';
import { CATEGORY_SLUG_PREFIX } from '@/lib/live-positions';
import { isNotFound, loadCandidatePayload, messageOf } from '@/lib/page-data';
import { pageMeta } from '@/lib/page-meta';
import { decodeParam, positionPath } from '@/lib/paths';
import { sourceLine } from '@/lib/source-text';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = decodeParam((await params).slug);
  try {
    const { position, candidates, weekStart, mode } = await loadCandidatePayload(slug);
    const names = candidates.slice(0, 3).map((c) => c.name).join(', ');
    return pageMeta(
      `${position.title} 지원자 ${candidates.length}명 면접 | 오늘의 합격`,
      `“${position.questionText}”에 AI들이 답한 ${names} 등 ${candidates.length}곳을 같은 질문으로 면접 보고 한 곳을 뽑으세요. ${sourceLine(mode, weekStart)}`,
      positionPath(slug)
    );
  } catch {
    return { title: '지원자 명단 | 오늘의 합격' };
  }
}

export default async function JobPage({ params }: Props) {
  const slug = decodeParam((await params).slug);
  if (slug.startsWith(CATEGORY_SLUG_PREFIX)) redirect(positionPath(slug));
  let payload;
  try {
    payload = await loadCandidatePayload(slug);
  } catch (err) {
    if (isNotFound(err)) notFound();
    return (
      <PageShell>
        <UnavailableNotice message={messageOf(err, '지원자 명단을 불러오지 못했습니다.')} />
      </PageShell>
    );
  }
  return <HiringApp key={slug} payload={payload} />;
}
