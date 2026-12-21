'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Loader2,
  Send,
} from 'lucide-react';
import { SourceNote } from '@/components/SourceNote';
import {
  MAX_CUSTOM_QUESTION_LENGTH,
  MAX_CUSTOM_QUESTIONS_PER_SESSION,
  recommendQuestions,
} from '@/lib/interview';
import type { CandidateListPayload, CandidateProfile, InterviewTurn } from '@/types/hr';

interface InterviewRoomProps {
  payload: CandidateListPayload;
  candidates: CandidateProfile[];
  onBack: () => void;
  onOpenResume: (candidate: CandidateProfile) => void;
}

const ALWAYS_QUESTIONS = ['왜 추천받았나요?', '순위가 흔들렸나요?'];

const QUESTION_LIMIT = 4;

export function InterviewRoom({
  payload,
  candidates,
  onBack,
  onOpenResume,
}: InterviewRoomProps) {
  const [turns, setTurns] = useState<InterviewTurn[]>([]);
  const [showAllQuestions, setShowAllQuestions] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [customUsed, setCustomUsed] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 지금 앉은 지원자가 답할 수 있는 질문만 추천합니다.
  const recommended = [
    ...recommendQuestions(candidates, payload.position.kind, payload.position.recommendedQuestions),
    ...ALWAYS_QUESTIONS.map((question) => ({ question, answerable: candidates.length })),
  ];

  async function askQuestion(question: string, isCustom: boolean) {
    if (isLoading) return;
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: payload.position.slug,
          candidateIds: candidates.map((c) => c.id),
          question,
          isCustom,
          customCount: customUsed,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? '답변을 불러오지 못했습니다.');
        return;
      }

      setTurns((prev) => [
        {
          id: `${Date.now()}-${prev.length}`,
          question,
          isCustom,
          answers: data.answers,
        },
        ...prev,
      ]);

      if (isCustom) {
        setCustomUsed((n) => n + 1);
        setCustomInput('');
      }
    } catch {
      setErrorMsg('네트워크 오류가 발생했어요. 잠시 후 다시 질문해 주세요.');
    } finally {
      setIsLoading(false);
    }
  }

  function handleCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = customInput.trim();
    if (!trimmed) return;
    askQuestion(trimmed, true);
  }

  // 답할 수 있는 지원자가 많은 질문부터 네 개만 먼저 보여 줍니다.
  const sortedQuestions = [...recommended].sort((a, b) => b.answerable - a.answerable);
  const shownQuestions = showAllQuestions ? sortedQuestions : sortedQuestions.slice(0, QUESTION_LIMIT);

  return (
    <section className="pb-10 animate-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="mb-3 inline-flex min-h-[40px] items-center gap-1 text-sm font-bold text-[#5C5F66] hover:text-[#1B1C20]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        지원자 명단으로
      </button>

      <div className="mb-4">
        <h1 className="font-editorial text-[27px] font-black leading-snug tracking-tight text-[#1B1C20]">
          무엇부터 물어볼까요?
        </h1>
        <p className="mt-1 text-xs text-[#5C5F66]">
          지원자 {candidates.length}명이 한꺼번에 답해요. 자료에 없는 말은 지어내지 않아요.
        </p>
      </div>

      {/* 착석한 지원자. 답변이 나오면 답변마다 이름과 이력서가 있어 접습니다. */}
      {turns.length === 0 && (
        <ul className="mb-4 divide-y divide-[#EFE8DA] rounded-2xl border border-[#E4DBC9] bg-white pl-4 pr-2">
          {candidates.map((cand) => (
            <li key={cand.id} className="flex min-h-[48px] items-center justify-between gap-2">
              <span className="text-sm font-extrabold text-[#1B1C20]">{cand.name}</span>
              <button type="button" onClick={() => onOpenResume(cand)} className="min-h-[44px] shrink-0 px-2.5 text-sm font-bold text-[#1F6E54]">
                이력서
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* 추천 질문 버튼 */}
      <div className="mb-5">
        <div className="flex flex-wrap gap-2">
          {shownQuestions.map(({ question: q, answerable }) => (
            <button
              key={q}
              type="button"
              disabled={isLoading}
              onClick={() => askQuestion(q, false)}
              className="min-h-[42px] rounded-full border border-[#D8CEBC] bg-white px-3.5 py-1.5 text-sm font-bold text-[#1B1C20] hover:border-[#D9432F] hover:bg-[#FFF5F3] hover:text-[#B83220] disabled:opacity-50"
            >
              {q}
              {answerable < candidates.length && (
                <span className="ml-1.5 text-[12px] font-semibold text-[#5C5F66]">
                  {answerable}명만 답변
                </span>
              )}
            </button>
          ))}
          {!showAllQuestions && recommended.length > QUESTION_LIMIT && (
            <button type="button" onClick={() => setShowAllQuestions(true)} className="min-h-[42px] px-2 text-sm font-bold text-[#5C5F66]">
              질문 {recommended.length - QUESTION_LIMIT}개 더
            </button>
          )}
        </div>

        {/* 직접 질문 입력 */}
        <form onSubmit={handleCustomSubmit} className="mt-4">
          <label htmlFor="custom-interview-q" className="sr-only">
            직접 질문하기
          </label>
          <div className="flex gap-2">
            <input
              id="custom-interview-q"
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              maxLength={MAX_CUSTOM_QUESTION_LENGTH}
              disabled={isLoading || customUsed >= MAX_CUSTOM_QUESTIONS_PER_SESSION}
              placeholder={customUsed >= MAX_CUSTOM_QUESTIONS_PER_SESSION ? '직접 질문을 다 썼어요' : `직접 묻기 (${MAX_CUSTOM_QUESTIONS_PER_SESSION - customUsed}번 남음)`}
              className="min-h-[48px] min-w-0 flex-1 rounded-xl border border-[#D4C8B4] bg-white px-3.5 text-sm text-[#1B1C20] placeholder:text-[#8E9199] disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={
                isLoading ||
                !customInput.trim() ||
                customUsed >= MAX_CUSTOM_QUESTIONS_PER_SESSION
              }
              className="flex min-h-[48px] items-center justify-center gap-1 rounded-xl bg-[#1B1C20] px-4 text-sm font-bold text-white disabled:opacity-40 hover:bg-[#32343C]"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
              질문
            </button>
          </div>
        </form>

        {errorMsg && (
          <p role="alert" className="mt-2.5 text-xs font-bold text-[#C43422]">
            {errorMsg}
          </p>
        )}
      </div>

      {/* 동시 답변 비교 타임라인 */}
      {turns.length > 0 && (
        <div className="flex flex-col gap-4">
          {turns.map((turn) => (
            <div
              key={turn.id}
              className="rounded-2xl border border-[#E4DBC9] bg-white p-4 shadow-sm animate-fade-up"
            >
              <h2 className="text-base font-extrabold text-[#1B1C20]">{turn.question}</h2>
              <div className="divide-y divide-[#EFE8DA]">
                {turn.answers.map((ans) => {
                  const candObj = candidates.find((c) => c.id === ans.candidateId);
                  return (
                    <div
                      key={ans.candidateId}
                      className="py-3 last:pb-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-[#1B1C20]">{ans.candidateName}</span>
                        {candObj && (
                          <button type="button" onClick={() => onOpenResume(candObj)} className="-my-2 min-h-[44px] shrink-0 px-1 text-sm font-bold text-[#1F6E54]">
                            이력서
                          </button>
                        )}
                      </div>
                      <p className="text-sm leading-relaxed text-[#1B1C20]">{ans.answer}</p>

                      {ans.sourceKind !== 'not_in_source' && (
                        <p className="mt-0.5 text-[12px] text-[#5C5F66]">
                          {ans.sourceKind === 'rank_data' ? '순위 데이터로 계산' : `${ans.evidenceModels.slice(0, 2).join(', ')}의 답변`}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="mt-5 text-[12px] text-[#5C5F66]">
        <SourceNote mode={payload.mode} weekStart={payload.weekStart} questionSlug={payload.position.slug} categoryKey={payload.position.categoryKey} short />
      </p>
    </section>
  );
}
