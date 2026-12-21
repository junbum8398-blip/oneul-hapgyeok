import { describe, expect, it } from 'vitest';
import { buildDemoQuestionHistory, buildDemoQuestionResults } from '@/lib/demo-data';
import {
  answerInterviewQuestion,
  MAX_CUSTOM_QUESTION_LENGTH,
  sanitizeCustomQuestion,
} from '@/lib/interview';
import { buildCandidateProfiles } from '@/lib/ranking';

describe('interview.ts - 순위 직접 계산 및 원문 근거 면접', () => {
  const candidates = buildCandidateProfiles(
    buildDemoQuestionResults('dinner-for-two--seongsu')!,
    buildDemoQuestionHistory('dinner-for-two--seongsu')!
  ).slice(0, 2);

  it('순위 변동 질문은 데이터에서 직접 계산해 답한다', async () => {
    const answers = await answerInterviewQuestion(candidates, '순위가 흔들렸나요?', false);
    expect(answers).toHaveLength(2);
    expect(answers[0].sourceKind).toBe('rank_data');
    expect(answers[0].answer).toContain('1위');
    expect(answers[0].answer).toContain('6곳');
  });

  it('AI 답변 원문에 있는 대표 메뉴 질문에는 원문 근거로 답한다', async () => {
    const answers = await answerInterviewQuestion(candidates, '대표 메뉴가 뭔가요?', false);
    expect(answers[0].grounded).toBe(true);
    expect(answers[0].answer).toContain('파스타');
  });

  it('AI 답변 자료에 없는 질문에는 지어내지 않고 모른다고 답한다', async () => {
    const answers = await answerInterviewQuestion(candidates, '사장님 MBTI와 발렛파킹 요금이 얼마인가요?', true);
    expect(answers[0].grounded).toBe(false);
    expect(answers[0].sourceKind).toBe('not_in_source');
    expect(answers[0].answer).toContain('없어서');
  });

  it('직접 질문 글자 수 제한(80자)을 검사한다', () => {
    const tooLong = '가'.repeat(MAX_CUSTOM_QUESTION_LENGTH + 1);
    expect(sanitizeCustomQuestion(tooLong).ok).toBe(false);
    expect(sanitizeCustomQuestion('주차 가능한가요?').ok).toBe(true);
  });

  const top3 = (slug: string) =>
    buildCandidateProfiles(buildDemoQuestionResults(slug)!, buildDemoQuestionHistory(slug)!).slice(0, 3);

  it('음식 속도를 물으면 메뉴가 아니라 속도로 답한다', async () => {
    const answers = await answerInterviewQuestion(top3('solo-meal--gangnam'), '음식이 빨리 나오나요?');
    for (const a of answers.filter((x) => x.grounded)) expect(a.answer).toMatch(/분|회전율|빠르/);
    expect(answers.some((a) => a.grounded)).toBe(true);
    const seongsu = await answerInterviewQuestion(top3('dinner-for-two--seongsu'), '음식이 빨리 나오나요?');
    expect(seongsu.every((a) => !a.grounded)).toBe(true);
  });

  it('"유명"의 "명"을 회식 인원으로 착각하지 않는다', async () => {
    const answers = await answerInterviewQuestion(top3('dinner-for-two--seongsu'), '회식하기 좋나요?');
    expect(answers[0].grounded).toBe(false);
  });

  it('단점은 자랑하는 말투로 말하지 않는다', async () => {
    for (const slug of ['wireless-earbuds-commute', 'cordless-vacuum-home', 'laptop-portable-work']) {
      for (const a of await answerInterviewQuestion(top3(slug), '단점이 뭔가요?')) {
        expect(a.answer).toContain('단점');
        expect(a.answer).not.toMatch(/자신 있게|강점/);
      }
    }
  });
});
