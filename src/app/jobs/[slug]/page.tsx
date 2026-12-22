import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { HiringApp } from '@/components/HiringApp';
import { PageShell, UnavailableNotice } from '@/components/PageShell';
import { CATEGORY_SLUG_PREFIX } from '@/lib/live-positions';
import { isNotFound, loadCandidatePayload, messageOf } from '@/lib/page-data';
import { pageMeta } from '@/lib/page-meta';
import { decodeParam, positionPath } from '@/lib/paths';
import { sourceLine } from '@/lib/source-text';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

const list = (v: string | string[] | undefined): string[] =>
  (Array.isArray(v) ? v : v ? [v] : []).map((s) => s.slice(0, 80)).slice(0, 6);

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

export default async function JobPage({ params, searchParams }: Props) {
  const slug = decodeParam((await params).slug);
  const sp = (await searchParams) ?? {};
  // 탈락 면접 조건(?q=)과 뺄 지원자(?x=). 같은 주소면 언제 열어도 같은 결과가 나옵니다.
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 40) || undefined;
  // 링크를 만든 주(?w=)와 그때 남은 곳(?r=). 주차가 바뀌면 달라진 결과를 알려 줍니다.
  const conditions = { questions: list(sp.q), excluded: list(sp.x), week: one(sp.w), winner: one(sp.r) };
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
  return <HiringApp key={slug} payload={payload} conditions={conditions} />;
}
