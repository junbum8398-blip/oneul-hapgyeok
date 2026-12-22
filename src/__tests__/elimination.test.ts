import { describe, expect, it } from 'vitest';
import { buildDemoQuestionHistory, buildDemoQuestionResults } from '@/lib/demo-data';
import { eliminate, eliminationChoices, runElimination } from '@/lib/interview';
import { buildCandidateProfiles } from '@/lib/ranking';
import type { CandidateProfile } from '@/types/hr';

const demo = buildCandidateProfiles(
  buildDemoQuestionResults('dinner-for-two--seongsu')!,
  buildDemoQuestionHistory('dinner-for-two--seongsu')!
);
const say = (c: CandidateProfile, excerpt: string, modelName = 'Claude'): CandidateProfile => ({
  ...c,
  recommendedBy: [{ modelId: modelName, modelName, position: 1, excerpt }],
});

describe('탈락 면접', () => {
  const [a, b, c, d] = demo;
  const roster = [
    say(a, '대표 메뉴는 파스타입니다. 예약 필수이며 웨이팅이 깁니다. 1인 2만 원대 가격입니다.'),
    say(b, '대표 메뉴는 피자입니다. 웨이팅이 있을 수 있어요.', 'GPT'),
    say(c, '대표 메뉴는 리조또입니다. 분위기가 조용합니다.'),
    say(d, '대표 메뉴는 스테이크입니다.'),
  ];

  it('질문마다 원문에 답이 없는 곳을 떨어뜨리고, 남은 곳의 근거를 남긴다', () => {
    const rounds = runElimination(roster, 'restaurant');
    expect(rounds.length).toBeGreaterThan(0);
    let left = roster.length;
    for (const r of rounds) {
      expect(r.before).toBe(left);
      expect(r.kept.length + r.dropped.length).toBe(left);
      expect(r.kept.length).toBeGreaterThan(0);
      expect(r.dropped.length).toBeGreaterThan(0);
      for (const k of r.kept) expect(k.sentence.length).toBeGreaterThan(0);
      left = r.kept.length;
    }
    // 웨이팅과 가격을 모두 말한 곳만 끝까지 남는다
    expect(rounds.at(-1)!.kept.map((k) => k.name)).toEqual([a.name]);
  });

  it('같은 질문을 두 번 묻지 않고, 모두 답하는 질문(대표 메뉴)으로는 거르지 않는다', () => {
    const rounds = runElimination(roster, 'restaurant');
    const qs = rounds.map((r) => r.question);
    expect(new Set(qs).size).toBe(qs.length);
    expect(qs.some((q) => q.includes('대표 메뉴'))).toBe(false);
  });

  it('직접 고른 질문으로도 거를 수 있다', () => {
    const row = eliminationChoices(roster, 'restaurant').find((r) => r.question.includes('웨이팅'))!;
    const round = eliminate(roster, row);
    expect(round.kept.map((k) => k.name)).toEqual([a.name, b.name]);
    expect(round.dropped.map((x) => x.name)).toEqual([c.name, d.name]);
  });

  it('가를 질문이 없으면 멈춘다', () => {
    expect(runElimination(roster.slice(3), 'restaurant')).toEqual([]);
  });
});
