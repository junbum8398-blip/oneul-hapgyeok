import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { loadPositions } from '@/lib/page-data';
import { areaPath, positionPath, regionOf, SITE_URL } from '@/lib/paths';

/** 첫 화면, 지역, 전체 종류, 종류별, 식당 자리의 주소. 지원자와 세부 질문 주소는 각 화면의 링크로 이어집니다. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const { mode, positions, weekStart } = await loadPositions();
  // 지어낸 예시 자리는 검색에 올리지 않습니다.
  const live = mode === 'live' ? positions : [];
  const areas = new Set(live.filter((p) => p.kind === 'restaurant').map((p) => regionOf(p.slug)).filter((r) => r !== null));
  const paths = ['/', '/categories', ...[...areas].map(areaPath), ...live.map((p) => positionPath(p.slug))];
  return paths.map((path) => ({
    url: `${SITE_URL}${path}`,
    ...(weekStart ? { lastModified: weekStart } : {}),
    changeFrequency: 'weekly' as const,
  }));
}
