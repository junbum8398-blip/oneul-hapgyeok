/** 배포 서버 앞단(CDN)만 10분 저장하고, 브라우저는 매번 새로 확인합니다. 옛 자료가 화면에 남지 않게 하기 위해서입니다. */
export const SHARED_CACHE = {
  'Cache-Control': 'public, max-age=0, must-revalidate',
  'CDN-Cache-Control': 'public, max-age=600, stale-while-revalidate=3600',
};
