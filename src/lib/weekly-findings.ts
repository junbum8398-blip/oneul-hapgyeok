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

/** scripts/seoul-findings.mjs가 만든 서울 식당 자리 전수 집계 (src/data/seoul-findings.json) */
export interface CitywideFindings {
  weekStart: string;
  scope: string;
  total: number;
  leaderDropped: number;
  leaderSurvived: number;
  singleWinner: number;
  winnerIsLeader: number;
  winnerRank10: number;
  highlights: Array<{ slug: string; label: string; leader: string; winner: string; winnerRank: number }>;
}

/**
 * 전수 집계를 첫 화면 문장으로 만듭니다. 지금 화면의 측정 주와 다르면 '지난 ○○ 주 집계'로 적어
 * 다른 주의 숫자가 이번 주 결과처럼 보이지 않게 합니다.
 */
export function citywideLine(c: CitywideFindings, currentWeek: string | null) {
  const pct = Math.round((c.leaderDropped / c.total) * 100);
  const stale = currentWeek !== null && currentWeek !== c.weekStart;
  return {
    pct,
    stale,
    weekLabel: stale ? `지난 ${c.weekStart} 주 집계` : `${c.weekStart} 주 집계`,
    headline: `${c.scope} ${c.total}곳 전부 돌리면 종합 1위가 떨어진 곳 ${c.leaderDropped}곳(${pct}%)`,
  };
}

/** AI 추천의 빈칸 집계 (scripts/seoul-gaps.run.ts → src/data/seoul-gaps.json) */
export interface GapFindings {
  weekStart: string;
  scope: string;
  positions: number;
  candidates: number;
  mentions: number;
  topics: Array<{ key: string; label: string; hit: number; pct: number }>;
  leaders: { total: number; noPractical: number; drawback: number };
}

/**
 * 빈칸 집계를 첫 화면 문장으로 만듭니다. AI가 가장 많이 말한 조건과 가장 적게 말한 조건을 견주고,
 * 측정 주가 지금 화면과 다르면 '지난 ○○ 주 집계'로 적습니다.
 */
export function gapLine(g: GapFindings, currentWeek: string | null) {
  const by = (k: string) => g.topics.find((t) => t.key === k);
  const sorted = [...g.topics].sort((a, b) => b.pct - a.pct);
  const top = sorted[0];
  const drawback = by('drawback') ?? sorted[sorted.length - 1];
  const middle = ['wait', 'parking'].map(by).filter((t): t is NonNullable<typeof t> => !!t && t.key !== drawback.key);
  const stale = currentWeek !== null && currentWeek !== g.weekStart;
  return {
    stale,
    weekLabel: stale ? `지난 ${g.weekStart} 주 집계` : `${g.weekStart} 주 집계`,
    headline: `AI가 추천한 ${g.scope.replace(/ 자리$/, '')} ${g.candidates}곳 중 단점을 말한 곳은 ${drawback.hit}곳(${drawback.pct}%)뿐이에요`,
    detail: `${top.label}는 ${top.pct}%가 말했지만 ${middle.map((t) => `${t.label} ${t.pct}%`).join(', ')}`,
  };
}

/**
 * 첫 화면 제목 아래 한 줄: 왜 면접이 필요한지를 빈칸 집계 숫자로 말합니다.
 * 숫자는 src/data/seoul-gaps.json에서 읽고, 메뉴·단점 조건이 없으면 null을 돌려 문장을 쓰지 않습니다.
 */
export function silenceLine(g: GapFindings): string | null {
  const menu = g.topics.find((t) => t.key === 'menu');
  const drawback = g.topics.find((t) => t.key === 'drawback');
  if (!menu || !drawback || g.candidates < 2) return null;
  return `AI가 추천한 ${g.scope.replace(/ 자리$/, '')} ${g.candidates}곳, 메뉴 자랑은 ${menu.pct}%인데 단점은 ${drawback.pct}%만 말했어요.`;
}
