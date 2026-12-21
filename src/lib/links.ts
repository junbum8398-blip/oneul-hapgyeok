/**
 * links.ts
 * 채용 완료 화면에서 바로 이동할 수 있는 외부 링크를 URL 인코딩하여 생성합니다.
 */

import { regionOf } from '@/lib/paths';
import { topicOf } from '@/lib/topics';
import type { DomainKind } from '@/types/hr';

export interface ActionLink {
  label: string;
  description: string;
  href: string;
}

export function buildExternalActionLinks(
  kind: DomainKind,
  candidateName: string,
  groupLabel: string,
  source: { positionSlug?: string; categoryKey?: string } = {}
): ActionLink[] {
  if (kind === 'other' && !regionOf(source.positionSlug ?? '')) return topicLinks(candidateName, source.categoryKey);
  if (kind !== 'product') {
    const query = `${groupLabel} ${candidateName}`.trim();
    const reserveQuery = `${query} 예약`;
    return [
      {
        label: '네이버 지도 열기',
        description: '위치·영업시간·길찾기 확인',
        href: `https://map.naver.com/p/search/${encodeURIComponent(query)}`,
      },
      {
        label: '카카오맵 열기',
        description: '지도 위치 및 주변 정보 확인',
        href: `https://map.kakao.com/link/search/${encodeURIComponent(query)}`,
      },
      {
        label: '예약 검색 (네이버)',
        description: '예약 가능 여부·웨이팅 확인',
        href: `https://search.naver.com/search.naver?query=${encodeURIComponent(reserveQuery)}`,
      },
    ];
  }

  const reviewQuery = `${candidateName} 구매처 후기`;
  return [
    {
      label: '다나와 최저가 보기',
      description: '가격 비교 및 상세 스펙 확인',
      href: `https://search.danawa.com/dsearch.php?query=${encodeURIComponent(candidateName)}`,
    },
    {
      label: '구매처·후기 검색 (네이버)',
      description: '실사용 후기 및 판매처 확인',
      href: `https://search.naver.com/search.naver?query=${encodeURIComponent(reviewQuery)}`,
    },
  ];
}

const naver = (label: string, description: string, query: string): ActionLink => ({
  label, description, href: `https://search.naver.com/search.naver?query=${encodeURIComponent(query)}`,
});
const youtube = (label: string, description: string, query: string): ActionLink => ({
  label, description, href: `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
});

/** 지역이 없는 자리는 종류마다 다음에 할 일이 다릅니다. */
function topicLinks(name: string, categoryKey?: string): ActionLink[] {
  switch (topicOf(categoryKey)?.id) {
    case 'watch':
      return [youtube('예고편 보기 (유튜브)', '어떤 분위기인지 확인', `${name} 예고편`), naver('볼 수 있는 곳 검색 (네이버)', 'OTT·상영관 확인', `${name} OTT`)];
    case 'read':
      return [naver('책·작품 정보 검색 (네이버)', '줄거리와 파는 곳 확인', `${name} 작품 정보`)];
    case 'play':
      return [youtube('플레이 영상 보기 (유튜브)', '실제 화면 확인', `${name} 플레이`), naver('받는 곳·가격 검색 (네이버)', '지원 기기와 가격 확인', `${name} 게임 다운로드`)];
    case 'music':
      return [youtube('들어 보기 (유튜브)', '대표곡 확인', name)];
    case 'outing':
      return [
        { label: '네이버 지도 열기', description: '위치·길찾기 확인', href: `https://map.naver.com/p/search/${encodeURIComponent(name)}` },
        naver('일정·예약 검색 (네이버)', '운영일과 예약 확인', `${name} 예약`),
      ];
    default:
      return [naver('공식 사이트 검색 (네이버)', '정확한 조건 확인', `${name} 공식 홈페이지`), naver('후기 검색 (네이버)', '실제 사용 후기 확인', `${name} 후기`)];
  }
}
