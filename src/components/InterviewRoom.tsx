'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Loader2,
  Send,
} from 'lucide-react';
import { MoreButton } from '@/components/MoreButton';
import { SourceNote } from '@/components/SourceNote';
import { candidateAvatarSrc } from '@/lib/candidate-avatar';
import {
  MAX_CUSTOM_QUESTION_LENGTH,
  MAX_CUSTOM_QUESTIONS_PER_SESSION,
  recommendQuestions,
} from '@/lib/interview';
import type { InterviewAnswer, CandidateListPayload, CandidateProfile, InterviewTurn } from '@/types/hr';

interface InterviewRoomProps {
  payload: CandidateListPayload;
  candidates: CandidateProfile[];
  /** 명단의 면접 결과표에서 고른 질문. 들어오자마자 묻습니다. */
  firstQuestion?: string;
  onFirstAsked?: () => void;
  onBack: () => void;
  onOpenResume: (candidate: CandidateProfile) => void;
}

const ALWAYS_QUESTIONS = ['왜 추천받았나요?', '순위가 흔들렸나요?'];

const QUESTION_LIMIT = 4;

/** 답이 어디에서 왔는지 */
function basisText({ sourceKind, evidenceModels }: InterviewAnswer): string {
  if (sourceKind === 'rank_data') return '순위 데이터로 계산';
  if (sourceKind === 'guess') return '자료로 미루어 본 답이에요';
  if (sourceKind === 'nearest') return '딱 맞는 답은 자료에 없어, 가장 가까운 내용이에요';
  return `${evidenceModels.slice(0, 2).join(', ')}의 답변`;
}

export function InterviewRoom({
  payload,
  candidates,
  firstQuestion,
  onFirstAsked,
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

  const asked = useRef(false);
  useEffect(() => {
    if (!firstQuestion || asked.current) return;
    asked.current = true;
    askQuestion(firstQuestion, false);
    onFirstAsked?.();
    // 들어올 때 한 번만 묻습니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstQuestion]);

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

      {/* 다크 3인 착석 합동 면접 스테이지 */}
      <div className="mb-5 rounded-3xl bg-[#123429] px-4 py-4 text-[#EEF3F0] shadow-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <img
              src="/icons/hero-mic.webp"
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 shrink-0 object-contain"
              aria-hidden="true"
            />
            <h1 className="font-editorial text-xl font-black leading-snug tracking-tight text-[#EEF3F0]">
              무엇부터 물어볼까요?
            </h1>
          </div>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-[#D8D2C5]">
            {candidates.length}명 착석
          </span>
        </div>
        <p className="mt-1 text-xs text-[#B7CFC4]">
          질문 하나에 지원자 {candidates.length}명이 동시에 답해요. 자료로 미루어 본 답은 따로 표시해요.
        </p>

        {/* 가로 1~3인 명찰 좌석 고정 */}
        <div
          className={`mt-3.5 grid gap-2 ${
            candidates.length === 1
              ? 'grid-cols-1'
              : candidates.length === 2
                ? 'grid-cols-2'
                : 'grid-cols-3'
          }`}
        >
          {candidates.map((cand) => (
            <button
              key={cand.id}
              type="button"
              onClick={() => onOpenResume(cand)}
              className={`flex min-h-[116px] flex-col items-center justify-center rounded-2xl border px-2 py-2.5 text-center transition-colors ${
                cand.rank === 1
                  ? 'border-[#FF6B57]/70 bg-[#D9432F]/20 hover:bg-[#D9432F]/30'
                  : 'border-white/15 bg-white/[0.07] hover:bg-white/15'
              }`}
            >
              <div className="relative">
                <img
                  src={candidateAvatarSrc(cand, payload.candidates)}
                  alt=""
                  width={48}
                  height={48}
                  className="h-12 w-12 object-contain"
                  aria-hidden="true"
                />
                <span
                  className={`absolute -right-2 -top-1 rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${
                    cand.rank === 1 ? 'bg-[#D2402C] text-white' : 'bg-[#123429] text-[#E5DFD3] border border-white/25'
                  }`}
                >
                  {cand.rank}위
                </span>
              </div>
              <span className="mt-1.5 w-full truncate text-xs font-extrabold text-[#EEF3F0]">
                {cand.name}
              </span>
              <span className="mt-0.5 text-[10px] font-semibold text-[#9DBBAE]">
                이력서 보기
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 추천 질문 버튼 */}
      <div className="mb-5">
        <div className="flex flex-wrap gap-2">
          {shownQuestions.map(({ question: q }) => (
            <button
              key={q}
              type="button"
              disabled={isLoading}
              onClick={() => askQuestion(q, false)}
              className="min-h-[42px] rounded-full border border-[#C4D5CC] bg-white px-3.5 py-1.5 text-sm font-bold text-[#1B1C20] hover:border-[#D9432F] hover:bg-[#FFF5F3] hover:text-[#B83220] disabled:opacity-50"
            >
              {q}
            </button>
          ))}
          {recommended.length > QUESTION_LIMIT && (
            <MoreButton
              open={showAllQuestions}
              onToggle={() => setShowAllQuestions((v) => !v)}
              more={`질문 ${recommended.length - QUESTION_LIMIT}개 더`}
              className="min-h-[42px] px-2"
            />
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
              className="min-h-[48px] min-w-0 flex-1 rounded-xl border border-[#C0D2C8] bg-white px-3.5 text-sm text-[#1B1C20] placeholder:text-[#8E9199] disabled:opacity-50"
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
              className="rounded-2xl border border-[#D2DFD8] bg-white p-4 shadow-sm animate-fade-up"
            >
              <h2 className="text-base font-extrabold text-[#1B1C20]">
                <span className="mr-1.5 font-editorial font-black text-[#A52B1B]" aria-hidden="true">Q.</span>
                {turn.question}
              </h2>
              <div className="divide-y divide-[#DFEAE4]">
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

                      <p className="mt-0.5 text-[12px] text-[#5C5F66]">{basisText(ans)}</p>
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
