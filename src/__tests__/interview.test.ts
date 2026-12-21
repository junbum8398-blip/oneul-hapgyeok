import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildDemoQuestionHistory, buildDemoQuestionResults } from '@/lib/demo-data';
import {
  answerInterviewQuestion,
  MAX_CUSTOM_QUESTION_LENGTH,
  sanitizeCustomQuestion,
} from '@/lib/interview';
import { parseAiAnswers, takeTurn } from '@/lib/ai-answer';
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

  it('AI 답변 자료에 없는 질문에는 없다고 밝히고 가까운 내용을 알려 준다', async () => {
    const answers = await answerInterviewQuestion(candidates, '사장님 MBTI와 발렛파킹 요금이 얼마인가요?', true);
    expect(answers[0].grounded).toBe(false);
    expect(answers[0].sourceKind).toBe('nearest');
    expect(answers[0].answer).toContain('확인해 주세요');
    const open = await answerInterviewQuestion(candidates, '부모님 모시고 가도 괜찮을까요?', true);
    for (const a of open) expect(a.answer.length).toBeGreaterThan(10);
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

  it('AI 답변은 모르는 지원자, 깨진 형식, 자료에 없는 숫자를 걸러 낸다', () => {
    const [a, b] = candidates;
    const text = JSON.stringify([
      { id: a.id, answer: '조용히 이야기하기 좋아 보여요.', basis: 'guess' },
      { id: b.id, answer: '1인 98765원이면 충분해요.', basis: 'fact' },
      { id: 'nobody', answer: '안녕하세요.', basis: 'fact' },
    ]);
    const parsed = parseAiAnswers(text, candidates, '분위기 어때요?');
    expect([...parsed.keys()]).toEqual([a.id]);
    expect(parsed.get(a.id)?.basis).toBe('guess');
    expect(parseAiAnswers('죄송합니다', candidates, '질문').size).toBe(0);
  });

  it('서버에서도 방문자마다 시간당 사용량을 막고, 한 시간 뒤 풀어 준다', () => {
    expect([1, 2, 3].map(() => takeTurn('test-visitor', 2, 1000))).toEqual([true, true, false]);
    expect(takeTurn('test-visitor', 2, 1000 + 60 * 60 * 1000)).toBe(true);
  });

  describe('AI 키가 있을 때', () => {
    afterEach(() => {
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
    });

    it('직접 질문만 AI에게 한 번 묻고, 같은 질문은 다시 부르지 않으며, 빠진 지원자는 자료로 답한다', async () => {
      vi.stubEnv('GEMINI_API_KEY', 'test-key');
      const reply = JSON.stringify([{ id: candidates[0].id, answer: '차분한 편이라 어른과 가기 무난해 보여요.', basis: 'guess' }]);
      const fetchMock = vi.fn(async () => Response.json({ candidates: [{ content: { parts: [{ text: reply }] } }] }));
      vi.stubGlobal('fetch', fetchMock);

      await answerInterviewQuestion(candidates, '대표 메뉴가 뭔가요?', false);
      expect(fetchMock).not.toHaveBeenCalled();

      const ask = () => answerInterviewQuestion(candidates, '어른과 가도 되나요?', true, 'ai-test');
      const [first, second] = await ask();
      expect(first.sourceKind).toBe('guess');
      expect(second.answer.length).toBeGreaterThan(10);
      await ask();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(fetchMock.mock.calls[0])).not.toContain('?key=');
    });

    it('AI가 실패해도 모든 지원자가 답한다', async () => {
      vi.stubEnv('GEMINI_API_KEY', 'test-key');
      vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
      const answers = await answerInterviewQuestion(candidates, '비 오는 날 가기 좋아요?', true, 'ai-test');
      expect(answers).toHaveLength(2);
      for (const a of answers) expect(a.answer.length).toBeGreaterThan(10);
    });
  });
});
