'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  HelpCircle,
  Loader2,
  Send,
} from 'lucide-react';
import { BrandSourceLink, SourceNote } from '@/components/SourceNote';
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

export function InterviewRoom({
  payload,
  candidates,
  onBack,
  onOpenResume,
}: InterviewRoomProps) {
  const [turns, setTurns] = useState<InterviewTurn[]>([]);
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
        <span className="inline-block rounded-md bg-[#D9432F] px-2.5 py-1 text-xs font-bold text-white mb-2">
          3단계 · 합동 면접실 ({candidates.length}명 착석)
        </span>
        <h1 className="font-editorial text-2xl font-black text-[#1B1C20]">
          질문을 던져 비교해 보세요
        </h1>
        <p className="mt-1 text-xs text-[#5C5F66]">
          질문 하나를 하면 지원자들이 동시에 답합니다. AI 답변 원문과 순위 데이터에 없는 내용은 지어내지 않아요.
        </p>
      </div>

      {/* 착석한 지원자 명찰 */}
      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {candidates.map((cand) => (
          <div
            key={cand.id}
            className="flex items-center justify-between sm:flex-col sm:items-start gap-2 rounded-xl border border-[#E4DBC9] bg-white p-3"
          >
            <div>
              <div className="flex items-center gap-1.5">
                <span className="rounded bg-[#1B1C20] px-1.5 py-0.5 text-[11px] font-black text-white">
                  {cand.rank}위
                </span>
                <span className="text-sm font-extrabold text-[#1B1C20]">{cand.name}</span>
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[#5C5F66]">{cand.personaTag}</div>
            </div>
            <button
              type="button"
              onClick={() => onOpenResume(cand)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#1F6E54]/40 bg-[#E8F6F0] px-2.5 py-1 text-xs font-extrabold text-[#1F6E54] hover:bg-[#1F6E54] hover:text-white transition-colors"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              이력서·합격
            </button>
          </div>
        ))}
      </div>

      {/* 추천 질문 버튼 */}
      <div className="mb-4 rounded-2xl border border-[#E4DBC9] bg-white p-4">
        <div className="text-xs font-extrabold text-[#5C5F66] mb-2.5">
          면접 추천 질문 (누르면 바로 답변)
        </div>
        <div className="flex flex-wrap gap-2">
          {recommended.map(({ question: q, answerable }) => (
            <button
              key={q}
              type="button"
              disabled={isLoading}
              onClick={() => askQuestion(q, false)}
              className="min-h-[42px] rounded-full border border-[#D8CEBC] bg-[#FAF7F1] px-3.5 py-1.5 text-sm font-bold text-[#1B1C20] hover:border-[#D9432F] hover:bg-[#FFF5F3] hover:text-[#B83220] disabled:opacity-50 transition-colors"
            >
              {q}
              {answerable < candidates.length && (
                <span className="ml-1.5 text-[11px] font-semibold text-[#5C5F66]">
                  {candidates.length}명 중 {answerable}명 답변
                </span>
              )}
            </button>
          ))}
        </div>

        {/* 직접 질문 입력 */}
        <form onSubmit={handleCustomSubmit} className="mt-4 pt-3 border-t border-[#EFE8DA]">
          <div className="flex items-center justify-between text-xs text-[#5C5F66] mb-1.5">
            <label htmlFor="custom-interview-q" className="font-bold text-[#1B1C20]">
              직접 질문하기
            </label>
            <span>
              {customInput.length}/{MAX_CUSTOM_QUESTION_LENGTH}자 · 남은 횟수{' '}
              <strong>{Math.max(0, MAX_CUSTOM_QUESTIONS_PER_SESSION - customUsed)}회</strong>
            </span>
          </div>
          <div className="flex gap-2">
            <input
              id="custom-interview-q"
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              maxLength={MAX_CUSTOM_QUESTION_LENGTH}
              disabled={isLoading || customUsed >= MAX_CUSTOM_QUESTIONS_PER_SESSION}
              placeholder="예: 주차 되나요? / 무겁나요?"
              className="min-h-[48px] flex-1 rounded-xl border border-[#D4C8B4] bg-[#FAF7F1] px-3.5 text-sm text-[#1B1C20] placeholder:text-[#8E9199] disabled:opacity-50"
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
      {turns.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D4C8B4] bg-[#F5F0E6]/60 p-6 text-center">
          <HelpCircle className="mx-auto h-7 w-7 text-[#8E9199] mb-2" aria-hidden="true" />
          <p className="text-sm font-bold text-[#1B1C20]">
            위 추천 질문 중 하나를 눌러 면접을 시작해 보세요!
          </p>
          <p className="mt-1 text-xs text-[#5C5F66]">
            {candidates.map((c) => c.name).join(', ')} 지원자가 대기 중입니다.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {turns.map((turn) => (
            <div
              key={turn.id}
              className="rounded-2xl border-2 border-[#E4DBC9] bg-white p-4 shadow-sm animate-fade-up"
            >
              <div className="mb-3 flex items-center gap-2 border-b border-[#EFE8DA] pb-2.5">
                <span className="rounded-full bg-[#1B1C20] px-2.5 py-0.5 text-xs font-extrabold text-white">
                  면접관 질문
                </span>
                <span className="text-sm font-extrabold text-[#1B1C20]">
                  &ldquo;{turn.question}&rdquo;
                </span>
              </div>

              <div className="flex flex-col gap-3">
                {turn.answers.map((ans) => {
                  const candObj = candidates.find((c) => c.id === ans.candidateId);
                  return (
                    <div
                      key={ans.candidateId}
                      className={`rounded-xl border p-3.5 ${
                        ans.sourceKind === 'not_in_source'
                          ? 'border-[#E4DBC9] bg-[#F7F4EE]'
                          : 'border-[#E4DBC9] bg-[#FFFDF9]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-extrabold text-[#1B1C20]">
                            {ans.candidateName}
                          </span>
                          <span className="text-[11px] font-semibold text-[#5C5F66]">
                            ({ans.personaTag})
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            ans.sourceKind === 'rank_data'
                              ? 'bg-[#E8F6F0] text-[#1F6E54]'
                              : ans.sourceKind === 'ai_quote'
                                ? 'bg-[#FFF4DC] text-[#8A5F12]'
                                : 'bg-[#EAE6DE] text-[#5C5F66]'
                          }`}
                        >
                          {ans.sourceKind === 'rank_data'
                            ? '순위 데이터 계산'
                            : ans.sourceKind === 'ai_quote'
                              ? `근거: ${ans.evidenceModels.slice(0, 2).join(', ')}`
                              : '자료 없음'}
                        </span>
                      </div>

                      <p className="text-sm leading-relaxed text-[#1B1C20]">{ans.answer}</p>

                      {candObj && (
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <span>
                            <BrandSourceLink mode={payload.mode} slug={candObj.slug} name={candObj.name} weekStart={payload.weekStart} />
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenResume(candObj)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-extrabold text-[#1F6E54] hover:bg-[#E8F6F0]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            이 지원자 이력서 보기 →
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="mt-5 text-center text-[11px] text-[#5C5F66]">
        <SourceNote
          mode={payload.mode}
          weekStart={payload.weekStart}
          questionSlug={payload.position.slug}
          categoryKey={payload.position.categoryKey}
          published={payload.position.published}
        />
      </p>
    </section>
  );
}
