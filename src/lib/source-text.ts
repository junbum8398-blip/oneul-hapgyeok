/** 출처 표시 문구와 링크. GenRank 약관(§3 데이터 이용)에 맞춰 한 곳에서 관리합니다. */

export const LIVE_NOTICE =
  'GenRank.com이 모은 AI 답변으로 ‘오늘의 합격’에서 직접 계산한 순서예요. GenRank.com의 공식 순위가 아니며, 맛·품질·판매량 순위도 아닙니다.';

export const DEMO_NOTICE = '가게와 제품, 순위는 모두 체험용으로 지어낸 것이며 GenRank.com의 결과가 아닙니다.';

export const UNPUBLISHED_NOTICE = 'GenRank.com 사이트에는 아직 공개 전이고, API로 제공되는 결과예요.';

export function genRankUrl(categoryKey?: string): string {
  return categoryKey
    ? `https://www.genrank.com/ko-kr/c/${encodeURIComponent(categoryKey)}`
    : 'https://www.genrank.com/ko-kr';
}
