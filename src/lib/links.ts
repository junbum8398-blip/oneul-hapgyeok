/**
 * links.ts
 * 채용 완료 화면에서 바로 이동할 수 있는 외부 링크를 URL 인코딩하여 생성합니다.
 */

import type { DomainKind } from '@/types/hr';

export interface ActionLink {
  label: string;
  description: string;
  href: string;
}

export function buildExternalActionLinks(
  kind: DomainKind,
  candidateName: string,
  groupLabel: string
): ActionLink[] {
  if (kind === 'restaurant') {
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
