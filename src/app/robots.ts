import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/paths';

/** 모든 화면을 검색에 열어 둡니다. 화면이 아닌 /api/ 응답만 수집 대상에서 뺍니다. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: '/api/' }, sitemap: `${SITE_URL}/sitemap.xml` };
}
