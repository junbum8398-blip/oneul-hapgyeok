import type { CandidateProfile } from '@/types/hr';

const AVATAR_POOL = [
  '/avatars/avatar-ace.webp',       // 에이스 (딥포레스트 정장 + 빨간 넥타이)
  '/avatars/avatar-veteran.webp',   // 베테랑 (안경 + 가디건)
  '/avatars/avatar-contender.webp', // 유력 후보 (포레스트 스카프)
  '/avatars/avatar-rookie.webp',    // 신입 다크호스 (새싹 핀)
  '/avatars/avatar-hidden.webp',    // 개성파 히든카드 (테라코타 베레모)
  '/avatars/avatar-steady.webp',    // 성실한 실력파 (세이지 조끼)
  '/avatars/avatar-smart.webp',     // 스마트 분석가 (안경 + 딥포레스트 자켓)
  '/avatars/avatar-artisan.webp',   // 따뜻한 장인 (세이지 가디건 + 테라코타 핀)
  '/avatars/avatar-trendy.webp',    // 트렌디 크리에이터 (머리핀 + 세이지 터틀넥)
  '/avatars/avatar-classic.webp',   // 클래식 젠틀 (카라멜 자켓 + 보타이)
] as const;

type AvatarTarget = Pick<CandidateProfile, 'id' | 'name' | 'rank'>;

function hash(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return h;
}

/**
 * 지원자 증명사진(3D 클레이 캐릭터) 경로.
 * 순위가 아니라 지원자 이름으로 정해서, 순위가 바뀌어도 같은 곳은 같은 얼굴입니다.
 * 같은 명단(최대 10명) 안에서는 겹치지 않도록 순위 순서대로 빈 얼굴을 찾아 줍니다.
 */
export function candidateAvatarSrc(candidate: AvatarTarget, roster: readonly AvatarTarget[] = [candidate]): string {
  const used = new Set<number>();
  const ordered = [...roster].sort((a, b) => a.rank - b.rank);
  if (!ordered.some((c) => c.id === candidate.id)) ordered.push(candidate);
  for (const c of ordered) {
    let idx = hash(c.name) % AVATAR_POOL.length;
    while (used.has(idx) && used.size < AVATAR_POOL.length) idx = (idx + 1) % AVATAR_POOL.length;
    used.add(idx);
    if (c.id === candidate.id) return AVATAR_POOL[idx];
  }
  return AVATAR_POOL[0];
}
