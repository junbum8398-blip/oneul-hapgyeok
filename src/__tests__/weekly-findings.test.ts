import { describe, expect, it } from 'vitest';
import { buildDemoQuestionHistory, buildDemoQuestionResults, DEMO_POSITIONS } from '@/lib/demo-data';
import { buildCandidateProfiles } from '@/lib/ranking';
import { summarizeSpot, summarizeWeek } from '@/lib/weekly-findings';
import type { CandidateListPayload, CandidateProfile } from '@/types/hr';

const base = buildCandidateProfiles(
  buildDemoQuestionResults('dinner-for-two--seongsu')!,
  buildDemoQuestionHistory('dinner-for-two--seongsu')!
);
const say = (c: CandidateProfile, excerpt: string): CandidateProfile => ({
  ...c,
  recommendedBy: [{ modelId: 'm', modelName: 'Claude', position: 1, excerpt }],
});
const position = DEMO_POSITIONS.find((p) => p.slug === 'dinner-for-two--seongsu')!;
const payload = (candidates: CandidateProfile[], mode: 'live' | 'demo' = 'live'): CandidateListPayload => ({
  mode,
  weekStart: '2026-12-20',
  position,
  candidates,
  rankingFormula: '',
  notice: '',
});

describe('이번 주 여러 자리의 탈락 면접', () => {
  const [a, b, c, d] = base;
  // 종합 1위(a)는 웨이팅 근거가 없어 떨어지고, 2위(b)가 남는 자리
  const leaderFalls = payload([
    say(a, '대표 메뉴는 파스타입니다.'),
    say(b, '예약 필수이며 웨이팅이 깁니다. 분위기가 조용합니다.'),
    say(c, '분위기가 좋습니다.'),
    say(d, '대표 메뉴는 스테이크입니다.'),
  ]);
  // 종합 1위(a)가 끝까지 남는 자리
  const leaderStays = payload([
    say(a, '예약 필수이며 웨이팅이 깁니다. 분위기가 조용합니다.'),
    say(b, '대표 메뉴는 피자입니다.'),
    say(c, '분위기가 좋습니다.'),
    say(d, '대표 메뉴는 스테이크입니다.'),
  ]);

  it('자리마다 1위가 몇 번째 질문에서 떨어졌는지와 남은 곳의 종합 순위를 센다', () => {
    const s = summarizeSpot(leaderFalls)!;
    expect(s.total).toBe(4);
    expect(s.leader.name).toBe(a.name);
    expect(s.leader.droppedAt).toBeGreaterThan(0);
    expect(s.winner?.name).toBe(b.name);
    expect(s.winner?.rank).toBe(b.rank);
    expect(summarizeSpot(leaderStays)!.leader.droppedAt).toBeNull();
  });

  it('실제 자료만 모아 1위가 남은 자리와 떨어진 자리를 센다', () => {
    const w = summarizeWeek([leaderFalls, leaderStays, payload(leaderFalls.candidates, 'demo'), null])!;
    expect(w.spots).toHaveLength(2);
    expect(w.leaderDropped).toBe(1);
    expect(w.leaderSurvived).toBe(1);
  });

  it('자리가 2곳보다 적으면 사실로 내세우지 않는다', () => {
    expect(summarizeWeek([leaderFalls])).toBeNull();
  });
});
