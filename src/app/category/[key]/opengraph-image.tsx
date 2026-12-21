import { OG_SIZE, renderOgImage } from '@/lib/og-image';
import { loadCategory } from '@/lib/page-data';
import { decodeParam } from '@/lib/paths';
import { sourceLine } from '@/lib/source-text';

export const alt = '면접 자리 목록';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ key: string }> }) {
  const group = await loadCategory(decodeParam((await params).key)).catch(() => null);
  return renderOgImage({
    kicker: '채용 공고',
    title: group ? `${group.title} 면접 자리` : '오늘의 합격',
    detail: group
      ? group.positions.slice(0, 3).map((p) => p.situationLabel).join(' · ')
      : 'AI가 추천한 식당·물건을 면접 보고 뽑습니다',
    stamp: '모집중',
    source: group ? sourceLine(group.mode, group.weekStart) : undefined,
  });
}
