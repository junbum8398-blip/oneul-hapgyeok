'use client';

import { useState } from 'react';
import { ArrowLeft, Check, ExternalLink, EyeOff, MessageSquare } from 'lucide-react';
import { Fold } from '@/components/Fold';
import { MoreButton } from '@/components/MoreButton';
import { SourceNote } from '@/components/SourceNote';
import { candidateAvatarSrc } from '@/lib/candidate-avatar';
import { EliminationInterview } from '@/components/EliminationInterview';
import { candidatePath } from '@/lib/paths';
import { isPlainClick } from '@/lib/plain-click';
import { genRankBrandUrl, PROVISIONAL_NOTICE } from '@/lib/source-text';
import { topicOf } from '@/lib/topics';
import type { CandidateListPayload, CandidateProfile } from '@/types/hr';

interface CandidateListProps {
  payload: CandidateListPayload;
  rejectedIds: string[];
  rejectionNotice: string | null;
  conditions?: { questions: string[]; excluded: string[]; week?: string; winner?: string };
  onQuestionsChange?: (questions: string[]) => void;
  onBack: () => void;
  /** question이 있으면 면접실에서 그 질문을 바로 묻습니다. */
  onStartInterview: (selected: CandidateProfile[], question?: string, blind?: boolean) => void;
  onOpenResume: (candidate: CandidateProfile) => void;
}

/** 처음에는 다섯 명만 보여 줍니다. */
const SHOWN_FIRST = 5;

function changeText({ isNewEntry, rankChange }: CandidateProfile): string {
  if (isNewEntry) return ' · 새로 등장';
  if (!rankChange) return '';
  return ` · 지난주 ${rankChange > 0 ? '+' : ''}${rankChange}`;
}

export function CandidateList({
  payload,
  rejectedIds,
  rejectionNotice,
  conditions,
  onQuestionsChange,
  onBack,
  onStartInterview,
  onOpenResume,
}: CandidateListProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showAll, setShowAll] = useState(false);

  const caution = topicOf(payload.position.categoryKey)?.caution;
  const activeCandidates = payload.candidates.filter((c) => !rejectedIds.includes(c.id));
  // 명단 전체를 원문으로 미리 면접 본 결과. 화면을 처음 그릴 때 서버에서도 같은 결과가 나옵니다.

  function toggleCandidate(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev; // 최대 3명
      return [...prev, id];
    });
  }

  function handleInterviewClick(blind = false) {
    const picked = selectedIds.length > 0 ? activeCandidates.filter((c) => selectedIds.includes(c.id)) : activeCandidates.slice(0, 3);
    onStartInterview(picked, undefined, blind);
  }

  return (
    <>
    <section className="pb-28 animate-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="mb-3 inline-flex min-h-[44px] items-center gap-1 text-sm font-bold text-[#5C5F66] hover:text-[#1B1C20]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        다른 자리 고르기
      </button>

      <div className="mb-4">
        <h1 className="font-editorial text-[27px] font-black leading-snug tracking-tight text-[#1B1C20]">
          {payload.position.groupLabel} · {payload.position.situationLabel}
        </h1>
        <p className="mt-1 text-sm text-[#5C5F66]">
          지원자 {activeCandidates.length}명 중 면접 볼 1~3명을 눌러 고르세요.
        </p>
        {caution && <p className="mt-2 text-[13px] font-bold leading-relaxed text-[#A52B1B]">{caution}</p>}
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

      {/* 지원자가 없는 경우 */}
      {activeCandidates.length === 0 ? (
        <div role="status" className="rounded-2xl border border-[#C8CEBC] bg-white p-6 text-center">
          {payload.candidates.length === 0 ? (
            <>
              <p className="text-base font-bold text-[#1B1C20]">이번 주 이 자리에는 지원자가 없어요.</p>
              <p className="mt-1 text-sm text-[#5C5F66]">
                {payload.weekStart} 주 AI 답변에서 추천된 곳을 찾지 못했어요. 비슷한 다른 자리를 골라 보세요.
              </p>
            </>
          ) : (
            <>
              <p className="text-base font-bold text-[#1B1C20]">남은 지원자가 없어요.</p>
              <p className="mt-1 text-sm text-[#5C5F66]">다른 자리를 선택해 다시 채용을 진행해 보세요.</p>
            </>
          )}
          <button
            type="button"
            onClick={onBack}
            className="mt-4 min-h-[48px] rounded-xl bg-[#1B1C20] px-5 text-sm font-bold text-white"
          >
            자리 다시 고르기
          </button>
        </div>
      ) : (
        <>
          <EliminationInterview
            payload={payload}
            candidates={activeCandidates}
            initialQuestions={conditions?.questions}
            excludedIds={conditions?.excluded}
            linkWeek={conditions?.week}
            linkWinner={conditions?.winner}
            onQuestionsChange={onQuestionsChange}
            onInterview={onStartInterview}
            onOpenResume={onOpenResume}
          />
          <ul className="divide-y divide-[#D5DACB] overflow-hidden rounded-2xl border border-[#C8CEBC] bg-white">
            {activeCandidates.map((cand, i) => {
              const isSelected = selectedIds.includes(cand.id);
              return (
                <li
                  key={cand.id}
                  className={`items-center gap-2 pl-4 pr-2 ${isSelected ? 'bg-[#FFF5F3]' : ''} ${i < SHOWN_FIRST || showAll ? 'flex' : 'hidden'}`}
                >
                  <button
                    type="button"
                    disabled={!isSelected && selectedIds.length >= 3}
                    onClick={() => toggleCandidate(cand.id)}
                    aria-pressed={isSelected}
                    className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left disabled:opacity-50"
                  >
                    <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#BCC4AE] bg-[#E2E6DA]">
                      {isSelected ? (
                        <span className="flex h-full w-full items-center justify-center bg-[#C93524] text-white">
                          <Check className="h-5 w-5" aria-hidden="true" />
                        </span>
                      ) : (
                        <>
                          <img
                            src={candidateAvatarSrc(cand, payload.candidates)}
                            alt=""
                            width={40}
                            height={40}
                            className="h-10 w-10 object-contain"
                            aria-hidden="true"
                          />
                          <span className="absolute bottom-0 right-0 rounded-tl-md bg-[#162920] px-1 text-[10px] font-black leading-tight text-white">
                            {cand.rank}
                          </span>
                        </>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-extrabold leading-snug text-[#1B1C20]">{cand.name}</span>
                      <span className="block text-xs text-[#5C5F66]">
                        AI {cand.totalAiCount}곳 중 {cand.aiCount}곳{changeText(cand)}
                      </span>
                    </span>
                  </button>
                  {payload.mode === 'live' && cand.slug && (
                    <a
                      href={genRankBrandUrl(cand.slug)}
                      target="_blank"
                      rel="noopener"
                      aria-label={`${cand.name}의 GenRank.com 페이지 (새 탭)`}
                      title="GenRank.com에서 보기"
                      className="flex h-11 shrink-0 items-center gap-0.5 px-1 text-[11px] font-semibold text-[#5C5F66] underline underline-offset-2 hover:text-[#1B1C20]"
                    >
                      <span className="max-[429px]:sr-only">GenRank</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  <a
                    href={candidatePath(payload.position.slug, cand)}
                    aria-label={`${cand.name} 이력서`}
                    onClick={(e) => {
                      if (!isPlainClick(e)) return;
                      e.preventDefault();
                      onOpenResume(cand);
                    }}
                    className="flex min-h-[44px] shrink-0 items-center rounded-xl px-2.5 text-sm font-bold text-[#1F6E54]"
                  >
                    이력서
                  </a>
                </li>
              );
            })}
          </ul>
          {activeCandidates.length > SHOWN_FIRST && (
            <MoreButton open={showAll} onToggle={() => setShowAll((v) => !v)} more={`${activeCandidates.length - SHOWN_FIRST}명 더 보기`} />
          )}
          <div className="mt-3">
            <Fold label={payload.mode === 'demo' ? '지어낸 예시 순서예요' : '맛·품질 순위가 아니에요. 순서 계산법 보기'}>
              <div className="flex flex-col gap-2 text-xs leading-relaxed text-[#4C4F57]">
                <p>
                  {payload.notice}
                  {payload.mode === 'live' && payload.position.published === false && ` ${PROVISIONAL_NOTICE}`}
                </p>
                <p>{payload.rankingFormula}</p>
                <p>
                  <SourceNote mode={payload.mode} weekStart={payload.weekStart} questionSlug={payload.position.slug} categoryKey={payload.position.categoryKey} short />
                </p>
              </div>
            </Fold>
          </div>
        </>
      )}
    </section>

      {/* 하단 고정 면접 시작 바. 움직이는 요소 안에 두면 화면에 고정되지 않아 밖에 둡니다. */}
      {activeCandidates.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#C8CEBC] bg-[#E2E6DA] px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-[480px] gap-2">
            <button
              type="button"
              onClick={() => handleInterviewClick(true)}
              aria-label="이름과 순위를 가리고 블라인드로 면접 보기"
              className="flex min-h-[52px] shrink-0 flex-col items-center justify-center rounded-2xl border border-[#162920] bg-white px-2.5 text-[#162920] hover:bg-[#EEF1E8]"
            >
              <EyeOff className="h-4 w-4" aria-hidden="true" />
              <span className="text-[12px] font-extrabold leading-tight">블라인드</span>
            </button>
            <button
              type="button"
              onClick={() => handleInterviewClick()}
              className="flex min-h-[52px] min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#C93524] px-3 text-[15px] font-extrabold min-[360px]:text-base text-white shadow-md hover:bg-[#BE3523]"
            >
              <MessageSquare className="h-5 w-5 shrink-0 max-[359px]:hidden" aria-hidden="true" />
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
