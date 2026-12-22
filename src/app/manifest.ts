import type { MetadataRoute } from 'next';

/** 휴대폰 홈 화면에 추가했을 때의 이름과 아이콘 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '오늘의 합격',
    short_name: '오늘의 합격',
    description: 'AI가 추천한 식당·물건, 면접 보고 한 곳만 뽑으세요',
    lang: 'ko',
    start_url: '/',
    display: 'standalone',
    background_color: '#E2E6DA',
    theme_color: '#E2E6DA',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
