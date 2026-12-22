import { describe, expect, it } from 'vitest';
import { buildDemoQuestionHistory, buildDemoQuestionResults } from '@/lib/demo-data';
import { buildEvidenceBoard } from '@/lib/interview';
import { buildCandidateProfiles } from '@/lib/ranking';
import type { CandidateProfile } from '@/types/hr';

const demo = buildCandidateProfiles(
  buildDemoQuestionResults('dinner-for-two--seongsu')!,
  buildDemoQuestionHistory('dinner-for-two--seongsu')!
);

const withExcerpt = (c: CandidateProfile, excerpt: string): CandidateProfile => ({
  ...c,
  recommendedBy: [{ modelId: 'm', modelName: 'Claude', position: 1, excerpt }],
});

describe('면접 결과표', () => {
  it('몇 곳만 답이 있는 질문을 고르고, 답이 있는 곳과 원문 근거를 보여 준다', () => {
    const [a, b, c] = demo;
    const roster = [
      withExcerpt(a, '대표 메뉴는 파스타입니다. 건물 뒤 전용 주차장이 있어 편합니다.'),
      withExcerpt(b, '대표 메뉴는 화덕 피자입니다.'),
      withExcerpt(c, '대표 메뉴는 리조또입니다.'),
    ];
    const board = buildEvidenceBoard(roster, 'restaurant');
    const parking = board.find((row) => row.question.includes('주차'));
    expect(parking?.hits.map((h) => h.name)).toEqual([a.name]);
    expect(parking?.hits[0].sentence).toContain('주차장');
    expect(parking?.hits[0].model).toBe('Claude');
    // 모두가 답하는 질문(대표 메뉴)은 고르는 데 도움이 안 되어 빼고, 답이 적은 질문을 앞에 둔다
    expect(board.some((row) => row.question.includes('대표 메뉴'))).toBe(false);
    for (let i = 1; i < board.length; i++) expect(board[i].hits.length).toBeGreaterThanOrEqual(board[i - 1].hits.length);
  });

  it('왜 추천받았나요, 순위 질문은 넣지 않고 지어낸 답도 넣지 않는다', () => {
    const board = buildEvidenceBoard(demo, 'restaurant', ['왜 추천받았나요?', '순위가 흔들렸나요?']);
    for (const row of board) {
      expect(row.question).not.toMatch(/왜 추천|순위/);
      expect(row.hits.length).toBeGreaterThan(0);
      expect(row.hits.length).toBeLessThan(row.total);
    }
  });

  it('지원자가 한 명이면 비교할 게 없어 비운다', () => {
    expect(buildEvidenceBoard(demo.slice(0, 1), 'restaurant')).toEqual([]);
  });
});
