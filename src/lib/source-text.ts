/** 출처 표시 문구와 GenRank.com 링크. GenRank 약관(§3 데이터 이용)에 맞춰 한 곳에서 관리합니다. */

import { CATEGORY_SLUG_PREFIX } from '@/lib/live-positions';

export const LIVE_NOTICE =
  'GenRank.com이 모은 AI 답변으로 ‘오늘의 합격’에서 직접 계산한 순서예요. GenRank.com의 공식 순위가 아니며, 맛·품질·판매량 순위도 아닙니다.';

export const DEMO_NOTICE = '가게와 제품, 순위는 모두 체험용으로 지어낸 것이며 GenRank.com의 결과가 아닙니다.';

/** GenRank의 published: false. 사이트에서도 '임시 순위'로 보여 주는 결과입니다. */
export const PROVISIONAL_NOTICE = '측정한 기간이 아직 짧아 GenRank.com이 정식 순위로 치지 않는 결과예요.';

const SITE = 'https://www.genrank.com/ko-kr';

/**
 * 화면의 데이터가 실제로 나온 GenRank.com 페이지를 고릅니다.
 * 질문 페이지를 가장 먼저 쓰고, 질문이 정해지지 않은 화면에서만 분류 페이지나 첫 화면을 씁니다.
 */
export function genRankUrl(source: { questionSlug?: string; categoryKey?: string } = {}): string {
  const { questionSlug, categoryKey } = source;
  // 명단·면접·탈락 면접의 데이터는 질문 하나의 AI 답변에서 나오므로 그 질문 페이지(/q/)로 갑니다.
  if (questionSlug && !questionSlug.startsWith(CATEGORY_SLUG_PREFIX)) return `${SITE}/q/${encodeURIComponent(questionSlug)}`;
  if (categoryKey) return `${SITE}/c/${encodeURIComponent(categoryKey)}`;
  return SITE;
}

/** 분류 하나의 GenRank.com 순위 페이지 */
export const genRankCategoryUrl = (key: string): string => `${SITE}/c/${encodeURIComponent(key)}`;

/** 지역 자리(places-dining--seoul-seongdong)의 지역 순위 페이지(/c/places-dining/r/seoul-seongdong). 지역 자리가 아니면 null */
export function genRankRegionUrl(questionSlug?: string): string | null {
  const cut = questionSlug?.lastIndexOf('--') ?? -1;
  if (!questionSlug || cut <= 0) return null;
  const leaf = questionSlug.slice(0, cut).replace(CATEGORY_SLUG_PREFIX, '');
  return `${SITE}/c/${encodeURIComponent(leaf)}/r/${encodeURIComponent(questionSlug.slice(cut + 2))}`;
}

/** 가게나 제품 하나의 GenRank.com 페이지 */
export const genRankBrandUrl = (slug: string): string => `${SITE}/e/${encodeURIComponent(slug)}`;

/** 검색 설명과 공유 그림에 붙이는 출처 한 줄. 지어낸 예시에는 GenRank.com을 적지 않습니다. */
export const sourceLine = (mode: 'live' | 'demo', weekStart: string): string =>
  mode === 'demo' ? '체험용으로 지어낸 예시' : `${weekStart} 주 측정, 출처: GenRank.com`;
