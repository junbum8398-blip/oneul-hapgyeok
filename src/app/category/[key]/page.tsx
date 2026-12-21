import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PageShell, PositionLinks, UnavailableNotice } from '@/components/PageShell';
import { isNotFound, loadCategory, messageOf } from '@/lib/page-data';
import { pageMeta } from '@/lib/page-meta';
import { decodeParam, positionPath } from '@/lib/paths';
import { sourceLine } from '@/lib/source-text';

type Props = { params: Promise<{ key: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const value = decodeParam((await params).key);
  try {
    const { title, positions, weekStart, mode } = await loadCategory(value);
    return pageMeta(
      `${title} 면접 자리 ${positions.length}개 | 오늘의 합격`,
      `${title} 중에서 ${positions.slice(0, 3).map((p) => p.situationLabel).join(', ')} 자리를 골라, AI들이 추천한 후보를 지원자처럼 면접 보세요. ${sourceLine(mode, weekStart)}`,
      `/category/${encodeURIComponent(value)}`
    );
  } catch {
    return { title: '면접 자리 고르기 | 오늘의 합격' };
  }
}

export default async function CategoryPage({ params }: Props) {
  const value = decodeParam((await params).key);
  let group;
  try {
    group = await loadCategory(value);
  } catch (err) {
    if (isNotFound(err)) notFound();
    return (
      <PageShell>
        <UnavailableNotice message={messageOf(err, '자리 목록을 불러오지 못했습니다.')} />
      </PageShell>
    );
  }
  // 고를 것이 하나뿐이면 바로 명단으로 갑니다.
  if (group.positions.length === 1 && !group.byRegion?.length) redirect(positionPath(group.positions[0].slug));
  return (
    <PageShell mode={group.mode} weekStart={group.weekStart}>
      <PositionLinks group={group} question="어떤 걸 찾으세요?" guide="하나를 고르면 이번 주 지원자 명단이 열려요." categoryKey={value} />
    </PageShell>
  );
}
