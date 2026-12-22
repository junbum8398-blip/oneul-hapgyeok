/**
 * weekly-findings.ts
 * 이번 주 여러 자리에 같은 탈락 면접을 돌려, 순위표만으로는 알 수 없는 사실을 모읍니다.
 * "종합 1위가 AI 원문 근거로 끝까지 남는가"를 자리마다 계산합니다. AI 서비스끼리 견주지 않습니다.
 */

import { leaderDrop, runElimination } from '@/lib/interview';
import type { CandidateListPayload } from '@/types/hr';

export interface FindingSpot {
  slug: string;
  label: string;
  weekStart: string;
  /** 처음 지원자 수 */
  total: number;
  /** 마지막에 남은 수 */
  left: number;
  /** 던진 질문 수 */
  questions: number;
  /** 한 곳만 남았을 때 그곳과 종합 순위 */
  winner: { name: string; rank: number } | null;
  /** 종합 1위와, 떨어졌다면 몇 번째 질문(1부터)에서인지 */
  leader: { name: string; droppedAt: number | null };
}

export interface WeeklyFindings {
  weekStart: string;
  spots: FindingSpot[];
  /** 종합 1위가 끝까지 남은 자리 수 */
  leaderSurvived: number;
  /** 종합 1위가 떨어진 자리 수 */
  leaderDropped: number;
}

/** 자리 하나에 탈락 면접을 돌린 결과. 지원자가 2곳 미만이거나 가를 질문이 없으면 null */
export function summarizeSpot(payload: CandidateListPayload): FindingSpot | null {
  const { candidates, position } = payload;
  if (candidates.length < 2) return null;
  const rounds = runElimination(candidates, position.kind, position.recommendedQuestions);
  if (rounds.length === 0) return null;
  const kept = rounds[rounds.length - 1].kept;
  const leaderProfile = candidates.reduce((a, b) => (b.rank < a.rank ? b : a));
  const drop = leaderDrop(candidates, rounds);
  const winnerProfile = kept.length === 1 ? candidates.find((c) => c.id === kept[0].id) : undefined;
  return {
    slug: position.slug,
    label: `${position.groupLabel} ${position.situationLabel}`.replace(/\s*\([^)]*\)\s*/g, ' ').trim(),
    weekStart: payload.weekStart,
    total: candidates.length,
    left: kept.length,
    questions: rounds.length,
    winner: winnerProfile ? { name: winnerProfile.name, rank: winnerProfile.rank } : null,
    leader: { name: leaderProfile.name, droppedAt: drop ? drop.index + 1 : null },
  };
}

/** 여러 자리를 모아 이번 주 사실로 정리합니다. 실제 자료(live)만 씁니다. */
export function summarizeWeek(payloads: Array<CandidateListPayload | null | undefined>): WeeklyFindings | null {
  const spots = payloads
    .filter((p): p is CandidateListPayload => !!p && p.mode === 'live')
    .map(summarizeSpot)
    .filter((s): s is FindingSpot => s !== null);
  if (spots.length < 2) return null;
  const leaderDropped = spots.filter((s) => s.leader.droppedAt !== null).length;
  return {
    weekStart: spots[0].weekStart,
    spots,
    leaderSurvived: spots.length - leaderDropped,
    leaderDropped,
  };
}
