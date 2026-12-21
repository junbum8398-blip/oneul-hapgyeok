import type { Metadata } from 'next';

/** 페이지마다 제목·설명·대표 주소를 같은 모양으로 답니다. 공유 그림은 각 폴더의 opengraph-image가 붙입니다. */
export function pageMeta(title: string, description: string, path: string, images?: string[]): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', locale: 'ko_KR', siteName: '오늘의 합격', title, description, url: path, ...(images ? { images } : {}) },
    twitter: { card: 'summary_large_image', title, description, ...(images ? { images } : {}) },
  };
}
