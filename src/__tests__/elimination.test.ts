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

import { applyQuestions, leaderDrop, maskBlindAnswer, summarizeEvidenceGaps, withoutQuestion } from '@/lib/interview';

describe('조건을 주소로 받아 다시 계산', () => {
  const [a, b, c, d] = demo;
  const roster = [
    say(a, '대표 메뉴는 파스타입니다. 예약 필수이며 웨이팅이 깁니다. 1인 2만 원대 가격입니다.'),
    say(b, '대표 메뉴는 피자입니다. 웨이팅이 있을 수 있어요.', 'GPT'),
    say(c, '대표 메뉴는 리조또입니다. 분위기가 조용합니다.'),
    say(d, '대표 메뉴는 스테이크입니다.'),
  ];
  const wait = eliminationChoices(roster, 'restaurant').find((r) => r.question.includes('웨이팅'))!.question;
  const price = eliminationChoices(roster, 'restaurant').find((r) => r.question.includes('가격'))!.question;

  it('같은 조건이면 언제 열어도 같은 결과가 나온다', () => {
    const one = applyQuestions(roster, 'restaurant', [wait, price]);
    const two = applyQuestions(roster, 'restaurant', [wait, price]);
    expect(one.remaining.map((x) => x.name)).toEqual([a.name]);
    expect(two).toEqual(one);
  });

  it('없는 질문, 같은 질문 두 번, 아무도 못 가르는 질문은 건너뛴다', () => {
    const r = applyQuestions(roster, 'restaurant', ['사장님 MBTI?', wait, wait, '대표 메뉴가 뭔가요?']);
    expect(r.rounds.map((x) => x.question)).toEqual([wait]);
    expect(r.skipped).toEqual(['사장님 MBTI?', wait, '대표 메뉴가 뭔가요?']);
  });

  it('한 질문을 빼면 누가 남는지 다시 계산한다', () => {
    expect(withoutQuestion(roster, 'restaurant', [wait, price], price).map((x) => x.name)).toEqual([a.name, b.name]);
  });

  it('순위 1위가 떨어진 질문을 찾는다', () => {
    const r = applyQuestions([roster[1], roster[0], roster[2]], 'restaurant', [price]);
    const lead = [roster[0], roster[1], roster[2]].reduce((x, y) => (y.rank < x.rank ? y : x));
    const drop = leaderDrop([roster[0], roster[1], roster[2]], r.rounds);
    if (lead.id === a.id) expect(drop).toBeNull();
    else expect(drop?.question).toBe(price);
  });

  it('추천된 곳 전체에서 조건마다 원문 근거가 있는 곳 수를 센다', () => {
    const gap = summarizeEvidenceGaps(roster, 'restaurant');
    expect(gap).not.toBeNull();
    expect(gap!.stats.length).toBeGreaterThan(0);
    expect(gap!.summary).toContain('근거를 찾은 곳');
    expect(gap!.summary).not.toMatch(/AI \d+곳 중/);
  });

  it('블라인드 채용 모드에서 지원자 이름과 순위 숫자를 가린다', () => {
    const masked = maskBlindAnswer('소문난성수감자탕은 이번 주 3위입니다.', '소문난성수감자탕', '지원자 B');
    expect(masked).not.toContain('소문난성수감자탕');
    expect(masked).not.toContain('3위');
    expect(masked).toContain('지원자 B');
    expect(masked).toContain('비공개 순위');
    // 이름 조각(메뉴·지역명과 겹치는 부분)으로도 정체가 드러나지 않음
    expect(maskBlindAnswer('대표 메뉴는 미나리곰탕이에요.', '능동미나리 성수점', '지원자 A')).not.toContain('미나리');
    expect(maskBlindAnswer('뼈해장국과 감자탕이 유명해요.', '소문난성수감자탕', '지원자 B')).not.toContain('감자탕');
  });
});
