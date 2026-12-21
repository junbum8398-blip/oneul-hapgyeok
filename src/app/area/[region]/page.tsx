import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageShell, PositionLinks, UnavailableNotice } from '@/components/PageShell';
import { isNotFound, loadArea, messageOf } from '@/lib/page-data';
import { pageMeta } from '@/lib/page-meta';
import { areaPath, decodeParam } from '@/lib/paths';
import { sourceLine } from '@/lib/source-text';

type Props = { params: Promise<{ region: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const value = decodeParam((await params).region);
  try {
    const { title, positions, weekStart, mode } = await loadArea(value);
    return pageMeta(
      `${title} 식당 면접 자리 ${positions.length}개 | 오늘의 합격`,
      `${title}에서 ${positions.slice(0, 3).map((p) => p.situationLabel).join(', ')} 자리를 골라, AI들이 추천한 가게를 지원자처럼 면접 보세요. ${sourceLine(mode, weekStart)}`,
      areaPath(value)
    );
  } catch {
    return { title: '면접 자리 고르기 | 오늘의 합격' };
  }
}

export default async function AreaPage({ params }: Props) {
  const value = decodeParam((await params).region);
  let group;
  try {
    group = await loadArea(value);
  } catch (err) {
    if (isNotFound(err)) notFound();
    return (
      <PageShell>
        <UnavailableNotice message={messageOf(err, '자리 목록을 불러오지 못했습니다.')} />
      </PageShell>
    );
  }
  return (
    <PageShell mode={group.mode} weekStart={group.weekStart}>
      <PositionLinks group={group} question="어떤 자리인가요?" guide="먹을 것을 고르면 이번 주 지원자 명단이 열려요."  />
    </PageShell>
  );
}
