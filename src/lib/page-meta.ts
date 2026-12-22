import type { Metadata } from 'next';

/** 페이지마다 제목·설명·대표 주소를 같은 모양으로 답니다. 공유 그림은 각 폴더의 opengraph-image가 붙입니다. */
type OgImage = string | { url: string; width?: number; height?: number; alt?: string };

/** 첫 화면 공유 그림: 실제 휴대폰 화면 캡처 두 장 */
export const SCREENS_OG: OgImage = {
  url: '/og-screens.png',
  width: 1200,
  height: 630,
  alt: '실제 휴대폰 화면 두 장: 탈락 면접에서 성동구 맛집 10곳이 조건 2개로 1곳(소문난성수감자탕, 종합 3위)만 남고 그 좌석에 스포트라이트가 켜졌으며, 종합 1위 고우성수는 근거 부족으로 탈락. 오른쪽은 짧아진 첫 화면. 출처: GenRank.com 2026-12-20 주',
};

export function pageMeta(title: string, description: string, path: string, images?: OgImage[]): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', locale: 'ko_KR', siteName: '오늘의 합격', title, description, url: path, ...(images ? { images } : {}) },
    twitter: { card: 'summary_large_image', title, description, ...(images ? { images } : {}) },
  };
}
