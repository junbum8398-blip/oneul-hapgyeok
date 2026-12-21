'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Info,
  MessageSquare,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { BrandSourceLink, SourceNote } from '@/components/SourceNote';
import { candidatePath } from '@/lib/paths';
import { isPlainClick } from '@/lib/plain-click';
import { PROVISIONAL_NOTICE } from '@/lib/source-text';
import type { CandidateListPayload, CandidateProfile, CandidateTrait } from '@/types/hr';

interface CandidateListProps {
  payload: CandidateListPayload;
  rejectedIds: string[];
  rejectionNotice: string | null;
  onBack: () => void;
  onStartInterview: (selected: CandidateProfile[]) => void;
  onOpenResume: (candidate: CandidateProfile) => void;
}

const TRAIT_STYLE: Record<CandidateTrait, string> = {
  '가장 많은 AI가 추천': 'bg-[#FFF0EE] text-[#B83220] border-[#D9432F]/30',
  '순위가 가장 안 흔들림': 'bg-[#E8F6F0] text-[#1F6E54] border-[#1F6E54]/30',
  '이번 주에 새로 등장': 'bg-[#FFF4DC] text-[#8A5F12] border-[#B88424]/40',
  '한 AI만 추천': 'bg-[#EEF1F6] text-[#3F4859] border-[#BFC7D6]',
};

export function CandidateList({
  payload,
  rejectedIds,
  rejectionNotice,
  onBack,
  onStartInterview,
  onOpenResume,
}: CandidateListProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showFormula, setShowFormula] = useState(false);

  const activeCandidates = payload.candidates.filter((c) => !rejectedIds.includes(c.id));

  function toggleCandidate(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev; // 최대 3명
      return [...prev, id];
    });
  }

  function handleInterviewClick() {
    if (selectedIds.length > 0) {
      const picked = activeCandidates.filter((c) => selectedIds.includes(c.id));
      onStartInterview(picked);
    } else {
      onStartInterview(activeCandidates.slice(0, 3));
    }
  }

  return (
    <>
    <section className="pb-28 animate-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="mb-3 inline-flex min-h-[40px] items-center gap-1 text-sm font-bold text-[#5C5F66] hover:text-[#1B1C20]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        다른 자리 고르기
      </button>

      <div className="mb-4">
        <span className="inline-block rounded-md bg-[#1B1C20] px-2.5 py-1 text-xs font-bold text-[#FAF7F1] mb-2">
          2단계 · 지원자 명단 ({activeCandidates.length}명)
        </span>
        <h1 className="font-editorial text-[27px] font-black leading-snug tracking-tight text-[#1B1C20]">
          {payload.position.groupLabel} · {payload.position.situationLabel}
        </h1>
        <p className="mt-1 text-sm text-[#5C5F66]">
          면접 볼 지원자를 <strong>1~3명</strong> 고르거나, 고르지 않고 바로 1~3위와 면접을 시작하세요.
        </p>
      </div>

      {/* 반려 후 돌아온 경우 안내 */}
      {rejectionNotice && (
        <div
          role="status"
          className="mb-4 rounded-2xl border-2 border-[#D9432F]/40 bg-[#FFF5F3] p-3.5 text-sm font-bold text-[#A52B1B]"
        >
          {rejectionNotice}
        </div>
      )}

      {/* 순위 계산법 & 비품질 고지 */}
      <div className="mb-4 rounded-xl border border-[#E4DBC9] bg-[#F5F0E6] p-3 text-xs text-[#4C4F57]">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold">
            <SourceNote mode={payload.mode} weekStart={payload.weekStart} questionSlug={payload.position.slug} categoryKey={payload.position.categoryKey} short />
          </span>
          <button
            type="button"
            onClick={() => setShowFormula((v) => !v)}
            className="inline-flex items-center gap-1 font-bold text-[#1B1C20] underline underline-offset-2"
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="whitespace-nowrap">우리 계산법</span>
            {showFormula ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
        <p className="mt-1 text-[12px] text-[#5C5F66]">{payload.notice}
          {payload.mode === 'live' && payload.position.published === false && ` ${PROVISIONAL_NOTICE}`}
        </p>
        {showFormula && (
          <p className="mt-2 rounded-lg bg-white p-2.5 text-xs leading-relaxed text-[#1B1C20] border border-[#E4DBC9]">
            {payload.rankingFormula}
          </p>
        )}
      </div>

      {/* 지원자가 없는 경우 */}
      {activeCandidates.length === 0 ? (
        <div className="rounded-2xl border border-[#E4DBC9] bg-white p-6 text-center">
          <p className="text-base font-bold text-[#1B1C20]">남은 지원자가 없어요.</p>
          <p className="mt-1 text-sm text-[#5C5F66]">다른 자리를 선택해 다시 채용을 진행해 보세요.</p>
          <button
            type="button"
            onClick={onBack}
            className="mt-4 min-h-[48px] rounded-xl bg-[#1B1C20] px-5 text-sm font-bold text-white"
          >
            자리 다시 고르기
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {activeCandidates.map((cand) => {
            const isSelected = selectedIds.includes(cand.id);
            const disabledSelect = !isSelected && selectedIds.length >= 3;

            return (
              <article
                key={cand.id}
                className={`rounded-2xl border-2 bg-white p-4 ${
                  isSelected
                    ? 'border-[#D9432F] bg-[#FFFAF9] shadow-sm'
                    : 'border-[#E4DBC9]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  {/* 좌측 선택 영역 */}
                  <button
                    type="button"
                    disabled={disabledSelect}
                    onClick={() => toggleCandidate(cand.id)}
                    aria-pressed={isSelected}
                    className="flex flex-1 items-start gap-3 text-left disabled:opacity-50"
                  >
                    {/* 기하학 명찰 아바타 (로고 없음) */}
                    <span
                      className={`mt-0.5 flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl border-2 font-black ${
                        isSelected
                          ? 'border-[#D9432F] bg-[#D9432F] text-white'
                          : cand.rank === 1
                            ? 'border-[#D9432F] bg-[#FFF0EE] text-[#D9432F]'
                            : 'border-[#D4C8B4] bg-[#FAF7F1] text-[#1B1C20]'
                      }`}
                    >
                      {isSelected ? (
                        <Check className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <span className="text-base leading-none">{cand.rank}위</span>
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="text-base font-extrabold text-[#1B1C20]">{cand.name}</h2>
                        <span className="rounded bg-[#F3EDE2] px-1.5 py-0.5 text-[12px] font-bold text-[#5C5F66]">
                          {cand.personaTag}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#5C5F66]">
                        <span>
                          AI <strong className="text-[#1B1C20]">{cand.aiCount}/{cand.totalAiCount}곳</strong> 추천
                        </span>
                        <span>·</span>
                        {cand.isNewEntry ? (
                          <span className="inline-flex items-center gap-0.5 font-bold text-[#8A5F12]">
                            신규 등장
                          </span>
                        ) : cand.rankChange !== null && cand.rankChange > 0 ? (
                          <span className="inline-flex items-center gap-0.5 font-bold text-[#1F6E54]">
                            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                            지난주 대비 +{cand.rankChange}
                          </span>
                        ) : cand.rankChange !== null && cand.rankChange < 0 ? (
                          <span className="inline-flex items-center gap-0.5 font-bold text-[#B83220]">
                            <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                            지난주 대비 {cand.rankChange}
                          </span>
                        ) : cand.rankChange === null ? (
                          <span>지난주 기록 없음</span>
                        ) : (
                          <span>지난주와 동일</span>
                        )}
                      </div>

                      {/* 데이터 기반 특징 배지 */}
                      {cand.traits.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {cand.traits.map((trait) => (
                            <span
                              key={trait}
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[12px] font-bold ${TRAIT_STYLE[trait]}`}
                            >
                              {trait}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </button>

                  {/* 이력서 바로 보기 */}
                  <a
                    href={candidatePath(payload.position.slug, cand)}
                    onClick={(e) => {
                      if (!isPlainClick(e)) return;
                      e.preventDefault();
                      onOpenResume(cand);
                    }}
                    className="flex min-h-[42px] shrink-0 items-center gap-1 rounded-xl border border-[#D8CEBC] bg-[#FAF7F1] px-2.5 py-1.5 text-xs font-bold text-[#1B1C20] hover:border-[#1B1C20]"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    이력서
                  </a>
                </div>

                {/* 지원자의 말: AI 답변에서 이 지원자를 설명한 문장 */}
                {cand.recommendedBy.some((r) => r.excerpt) && (
                  <p className="mt-3 border-t border-dashed border-[#E4DBC9] pt-2.5 text-[13px] leading-relaxed text-[#1B1C20]">
                    &ldquo;{cand.summaryReason}&rdquo;
                  </p>
                )}
                <BrandSourceLink mode={payload.mode} slug={cand.slug} name={cand.name} weekStart={payload.weekStart} />
              </article>
            );
          })}
        </div>
      )}
    </section>

      {/* 하단 고정 면접 시작 바. 움직이는 요소 안에 두면 화면에 고정되지 않아 밖에 둡니다. */}
      {activeCandidates.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E4DBC9] bg-[#FAF7F1] px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="mx-auto max-w-[480px]">
            <button
              type="button"
              onClick={handleInterviewClick}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#D9432F] px-5 text-base font-extrabold text-white shadow-md hover:bg-[#BE3523]"
            >
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
              {selectedIds.length > 0
                ? `선택한 ${selectedIds.length}명 면접 시작하기`
                : `1~${Math.min(3, activeCandidates.length)}위 바로 면접 시작하기`}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
