import { OG_SIZE, renderOgImage } from '@/lib/og-image';
import { loadCandidatePayload } from '@/lib/page-data';
import { decodeParam } from '@/lib/paths';
import { sourceLine } from '@/lib/source-text';

export const alt = '이번 주 지원자 명단';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const payload = await loadCandidatePayload(decodeParam((await params).slug)).catch(() => null);
  if (!payload) return renderOgImage({ kicker: '채용 공고', title: '오늘의 합격', detail: 'AI가 추천한 식당·물건을 면접 보고 뽑습니다' });
  return renderOgImage({
    kicker: `이번 주 지원자 ${payload.candidates.length}명`,
    title: payload.position.title,
    detail: payload.candidates.slice(0, 3).map((c) => c.name).join(' · '),
    source: sourceLine(payload.mode, payload.weekStart),
  });
}
