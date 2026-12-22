import type { Metadata } from 'next';
import { connection } from 'next/server';
import { HiringApp } from '@/components/HiringApp';
import { Splash } from '@/components/Splash';
import { loadCandidatePayload, loadPositions } from '@/lib/page-data';
import { pageMeta, SCREENS_OG } from '@/lib/page-meta';
import { summarizeWeek } from '@/lib/weekly-findings';

export const metadata: Metadata = pageMeta(
  '오늘의 합격 | AI가 추천한 식당·물건, 면접 보고 한 곳만 뽑기',
  '단톡방에 “아무거나”만 올라오는 저녁, 여러 AI가 추천한 식당과 물건을 지원자로 불러 같은 질문을 던지고 딱 한 곳을 뽑습니다. 출처: GenRank.com',
  '/',
  [SCREENS_OG]
);

/** 첫 화면에서 보여 줄 이번 주 지원자. 목록에 있는 자리일 때만 불러옵니다. */
const FEATURED = 'places-dining--seoul-seongdong';

/**
 * 이번 주 같은 탈락 면접을 돌려 볼 자리. 명단 화면과 같은 저장 자료를 쓰므로 GenRank를 새로 부르는 일은 거의 없습니다.
 * (키 한도가 분당 10번이라 자리 수를 늘리지 않습니다.)
 */
const FINDING_SLUGS = [
  FEATURED,
  'services-health-dental--seoul-gangnam',
  'places-dining-chinese--busan',
  'ai-assistants-best-general',
  'film-korean-best-general',
];

export default async function HomePage() {
  await connection();
  const home = await loadPositions();
  const featured = home.positions.some((p) => p.slug === FEATURED)
    ? await loadCandidatePayload(FEATURED).catch(() => null)
    : null;
  const findings =
    home.mode === 'live'
      ? summarizeWeek(
          await Promise.all(
            FINDING_SLUGS.map((s) =>
              s === FEATURED ? Promise.resolve(featured) : loadCandidatePayload(s).catch(() => null)
            )
          )
        )
      : null;
  // 입장 화면은 첫 화면(/)에서만. 링크로 바로 들어온 자리·지원자 화면은 가리지 않습니다.
  return (
    <>
      <Splash />
      <HiringApp home={home} featured={featured} findings={findings} />
    </>
  );
}
