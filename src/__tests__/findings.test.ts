import { describe, expect, it } from 'vitest';
import { buildDemoQuestionHistory, buildDemoQuestionResults } from '@/lib/demo-data';
import { buildFindings } from '@/lib/findings';
import { buildCandidateProfiles } from '@/lib/ranking';
import type { CandidateProfile } from '@/types/hr';

const demo = buildCandidateProfiles(
  buildDemoQuestionResults('dinner-for-two--seongsu')!,
  buildDemoQuestionHistory('dinner-for-two--seongsu')!
);

const pick = (c: CandidateProfile, list: Array<[string, number]>, total = 3): CandidateProfile => ({
  ...c,
  totalAiCount: total,
  aiCount: list.length,
  recommendedBy: list.map(([modelName, position]) => ({ modelId: modelName, modelName, position, excerpt: '' })),
});

describe('AI끼리 의견이 갈린 정도', () => {
  const [a, b, c] = demo;

  it('AI마다 1위가 다르면 그렇다고 말하고, AI별 1위를 나란히 준다', () => {
    const f = buildFindings([
      pick(a, [['Claude', 1], ['GPT', 2], ['Gemini', 3]]),
      pick(b, [['GPT', 1]]),
      pick(c, [['Gemini', 1], ['Claude', 2]]),
    ])!;
    expect(f.headline).toBe('AI 3곳에 물었더니 1위가 모두 달라요');
    expect(f.firstPicks).toHaveLength(3);
    expect(f.consensus).toBe(1);
    expect(f.solo).toBe(1);
  });

  it('여럿이 같은 곳을 1위로 꼽으면 몇 곳인지 센다', () => {
    const f = buildFindings([
      pick(a, [['Claude', 1], ['GPT', 1], ['Gemini', 2]]),
      pick(b, [['Gemini', 1]]),
    ])!;
    expect(f.headline).toMatch(new RegExp(`^AI 3곳 중 2곳만 ${a.name}(을|를|을\\(를\\)) 1위로 꼽았어요$`));
  });

  it('실제 모양의 예시 데이터에서도 빈 값 없이 만든다', () => {
    const f = buildFindings(demo);
    expect(f?.headline.length).toBeGreaterThan(5);
  });

  it('지원자가 한 명이면 비교하지 않는다', () => {
    expect(buildFindings(demo.slice(0, 1))).toBeNull();
  });
});
