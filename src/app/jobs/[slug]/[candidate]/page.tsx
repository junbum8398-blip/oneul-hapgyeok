import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { HiringApp } from '@/components/HiringApp';
import { PageShell, UnavailableNotice } from '@/components/PageShell';
import { isNotFound, loadCandidatePayload, messageOf } from '@/lib/page-data';
import { pageMeta } from '@/lib/page-meta';
import { candidateKey, candidatePath, decodeParam } from '@/lib/paths';
import { sourceLine } from '@/lib/source-text';

type Props = { params: Promise<{ slug: string; candidate: string }> };

async function read(params: Props['params']) {
  const { slug, candidate } = await params;
  return { slug: decodeParam(slug), key: decodeParam(candidate) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, key } = await read(params);
  try {
    const { position, candidates, weekStart, mode } = await loadCandidatePayload(slug);
    const found = candidates.find((c) => candidateKey(c) === key);
    if (!found) return { title: '이력서 | 오늘의 합격' };
    return pageMeta(
      `${found.name} 이력서 (${position.title} 지원자) | 오늘의 합격`,
      `AI ${found.totalAiCount}곳 중 ${found.aiCount}곳이 추천한 ${found.name}의 추천 이유, 순위 변화, 참고한 출처를 모은 이력서입니다. ${found.summaryReason} ${sourceLine(mode, weekStart)}`,
      candidatePath(slug, found)
    );
  } catch {
    return { title: '이력서 | 오늘의 합격' };
  }
}

export default async function CandidatePage({ params }: Props) {
  const { slug, key } = await read(params);
  let payload;
  try {
    payload = await loadCandidatePayload(slug);
  } catch (err) {
    if (isNotFound(err)) notFound();
    return (
      <PageShell>
        <UnavailableNotice message={messageOf(err, '이력서를 불러오지 못했습니다.')} />
      </PageShell>
    );
  }
  const candidate = payload.candidates.find((c) => candidateKey(c) === key);
  if (!candidate) notFound();
  return <HiringApp key={`${slug}/${key}`} payload={payload} initialCandidate={candidate} />;
}
