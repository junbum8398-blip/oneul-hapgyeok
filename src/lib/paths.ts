/** 앱 안의 주소. 자리(질문), 지원자(가게·제품), 물건 종류, 지역마다 따로 열리는 주소가 있습니다. */

import { CATEGORY_SLUG_PREFIX } from '@/lib/live-positions';

/** 공유 링크와 검색 결과에 쓰는 대표 주소 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'https://oneul-hapgyeok.vercel.app');

export function positionPath(slug: string): string {
  return slug.startsWith(CATEGORY_SLUG_PREFIX)
    ? `/category/${encodeURIComponent(slug.slice(CATEGORY_SLUG_PREFIX.length))}`
    : `/jobs/${encodeURIComponent(slug)}`;
}

export const candidateKey = (c: { id: string; slug: string | null }): string => c.slug ?? c.id;

export const candidatePath = (positionSlug: string, c: { id: string; slug: string | null }): string =>
  `${positionPath(positionSlug)}/${encodeURIComponent(candidateKey(c))}`;

/** 'places-dining--seoul-seongdong' → 'seoul-seongdong' */
export const regionOf = (positionSlug: string): string | null => {
  const cut = positionSlug.lastIndexOf('--');
  return cut < 0 ? null : positionSlug.slice(cut + 2);
};

export const areaPath = (region: string): string => `/area/${encodeURIComponent(region)}`;

/** 주소창에서 온 값. 깨진 % 표기가 들어와도 오류 화면 대신 '없는 자리'로 다룹니다. */
export function decodeParam(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return '';
  }
}
