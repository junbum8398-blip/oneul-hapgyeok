import type { Metadata } from 'next';
import { connection } from 'next/server';
import { HiringApp } from '@/components/HiringApp';
import { loadCandidatePayload, loadPositions } from '@/lib/page-data';
import { pageMeta, SCREENS_OG } from '@/lib/page-meta';

export const metadata: Metadata = pageMeta(
  '오늘의 합격 | AI가 추천한 식당·물건, 면접 보고 한 곳만 뽑기',
  '단톡방에 “아무거나”만 올라오는 저녁, 여러 AI가 추천한 식당과 물건을 지원자로 불러 같은 질문을 던지고 딱 한 곳을 뽑습니다. 출처: GenRank.com',
  '/',
  [SCREENS_OG]
);

/** 첫 화면에서 보여 줄 이번 주 지원자. 목록에 있는 자리일 때만 불러옵니다. */
const FEATURED = 'places-dining--seoul-seongdong';

export default async function HomePage() {
  await connection();
  const home = await loadPositions();
  const featured = home.positions.some((p) => p.slug === FEATURED)
    ? await loadCandidatePayload(FEATURED).catch(() => null)
    : null;
  return <HiringApp home={home} featured={featured} />;
}
