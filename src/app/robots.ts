import type { MetadataRoute } from 'next';

/** 검색 로봇이 자리마다 API를 불러 GenRank 호출 한도를 쓰거나, 결재 링크를 수집하지 않게 합니다. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/approve'] } };
}
