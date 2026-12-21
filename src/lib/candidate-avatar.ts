import type { CandidateProfile } from '@/types/hr';

const AVATAR_POOL = [
  '/avatars/avatar-ace.png',       // 1위 에이스 (딥포레스트 정장 + 빨간 넥타이)
  '/avatars/avatar-veteran.png',   // 2위 베테랑 (안경 + 가디건)
  '/avatars/avatar-contender.png', // 3위 유력 후보 (포레스트 스카프)
  '/avatars/avatar-rookie.png',    // 4위 신입 다크호스 (새싹 핀)
  '/avatars/avatar-hidden.png',    // 5위 개성파 히든카드 (테라코타 베레모)
  '/avatars/avatar-steady.png',    // 6위 성실한 실력파 (세이지 조끼)
] as const;

/**
 * 지원자 증명사진 3D 클레이 캐릭터 경로를 반환합니다.
 * 1~6위(특히 합동 면접실 1~3위)에서 얼굴이 절대 겹치지 않도록 순위 기반으로 고유 배정합니다.
 */
export function candidateAvatarSrc(candidate: Pick<CandidateProfile, 'rank' | 'isNewEntry' | 'aiCount'>): string {
  const idx = Math.max(0, candidate.rank - 1) % AVATAR_POOL.length;
  return AVATAR_POOL[idx];
}
