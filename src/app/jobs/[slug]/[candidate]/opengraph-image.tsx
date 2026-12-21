import { OG_SIZE, renderOgImage } from '@/lib/og-image';
import { loadCandidatePayload } from '@/lib/page-data';
import { candidateKey, decodeParam } from '@/lib/paths';
import { sourceLine } from '@/lib/source-text';

export const alt = '지원자 이력서';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ slug: string; candidate: string }> }) {
  const { slug, candidate } = await params;
  const payload = await loadCandidatePayload(decodeParam(slug)).catch(() => null);
  // Next.js가 그림 주소의 한글을 두 번 바꿔 적어서 두 번 되돌립니다.
  const key = decodeParam(decodeParam(candidate));
  const found = payload?.candidates.find((c) => candidateKey(c) === key);
  if (!payload || !found) return renderOgImage({ kicker: '이력서', title: '오늘의 합격', detail: 'AI가 추천한 식당·물건을 면접 보고 뽑습니다' });
  return renderOgImage({
    kicker: `이력서 · ${payload.position.title}`,
    title: found.name,
    detail: `AI ${found.totalAiCount}곳 중 ${found.aiCount}곳이 추천`,
    source: sourceLine(payload.mode, payload.weekStart),
    stamp: '검토중',
  });
}
