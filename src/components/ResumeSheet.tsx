'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Share2,
  Stamp,
} from 'lucide-react';
import { Fold } from '@/components/Fold';
import { BrandSourceLink, SourceNote } from '@/components/SourceNote';
import { encodeApprovalPayload } from '@/lib/approval';
import { candidateAvatarSrc } from '@/lib/candidate-avatar';
import type { ApprovalRequestPayload, CandidateListPayload, CandidateProfile } from '@/types/hr';

interface ResumeSheetProps {
  payload: CandidateListPayload;
  candidate: CandidateProfile;
  onBack: () => void;
  onConfirmHire: (candidate: CandidateProfile, reason: string) => void;
}

function Reason({ item }: { item: CandidateProfile['recommendedBy'][number] }) {
  return (
    <p className="text-sm leading-relaxed text-[#1B1C20]">
      {item.excerpt} <span className="whitespace-nowrap text-xs font-bold text-[#5C5F66]">{item.modelName}</span>
    </p>
  );
}

export function ResumeSheet({
  payload,
  candidate,
  onBack,
  onConfirmHire,
}: ResumeSheetProps) {
  const [confirmingHire, setConfirmingHire] = useState(false);
  const [approvalUrl, setApprovalUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const reasons = candidate.recommendedBy.filter((r) => r.excerpt).slice(0, 3);

  function buildApprovalLink() {
    const req: ApprovalRequestPayload = {
      v: 1,
      type: 'request',
      positionSlug: payload.position.slug,
      kind: payload.position.kind,
      groupLabel: payload.position.groupLabel,
      situationLabel: payload.position.situationLabel,
      weekStart: payload.weekStart,
      mode: payload.mode,
      candidateId: candidate.id,
      candidateName: candidate.name,
      rank: candidate.rank,
      aiCount: candidate.aiCount,
      totalAiCount: candidate.totalAiCount,
      recommendedModels: candidate.recommendedBy.map((r) => r.modelName),
      summaryReason: candidate.summaryReason,
      traits: candidate.traits,
    };
    const token = encodeApprovalPayload(req);
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    setApprovalUrl(`${origin}/approve?d=${token}`);
    setCopied(false);
  }

  async function copyApprovalLink() {
    if (!approvalUrl) return;
    try {
      await navigator.clipboard.writeText(approvalUrl);
      setCopied(true);
    } catch {
      // ignore
    }
  }

  return (
    <section className="pb-12 animate-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="mb-3 inline-flex min-h-[44px] items-center gap-1 text-sm font-bold text-[#5C5F66] hover:text-[#1B1C20]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        이전 화면으로
      </button>

      {/* 서류 스타일 이력서 카드 */}
      <article className="rounded-2xl border-2 border-[#1B1C20] bg-white px-5 pt-5 pb-1">
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#1B1C20] pb-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-[76px] w-[66px] shrink-0 items-end justify-center overflow-hidden rounded-xl border-2 border-[#BCC4AE] bg-[#E2E6DA] pt-1">
              <img
                src={candidateAvatarSrc(candidate, payload.candidates)}
                alt=""
                width={64}
                height={64}
                className="h-16 w-16 object-contain"
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-extrabold tracking-widest text-[#D9432F]">
                지원자 이력서
              </span>
              <h1 className="font-editorial mt-0.5 text-2xl font-black text-[#1B1C20]">
                {candidate.name}
              </h1>
              <p className="mt-0.5 text-xs font-semibold text-[#5C5F66]">
                {payload.position.groupLabel} · {payload.position.situationLabel}
              </p>
              <BrandSourceLink mode={payload.mode} slug={candidate.slug} name={candidate.name} weekStart={payload.weekStart} />
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-center rounded-xl border-2 border-[#D9432F] bg-[#FFF5F3] px-3 py-2 text-center">
            <span className="text-[12px] font-bold text-[#B83220]">이번 주 순위</span>
            <span className="text-xl font-black text-[#D9432F]">{candidate.rank}위</span>
          </div>
        </div>

        {/* 추천한 AI 이름 (글자로만 표기) */}
        <div className="mt-4">
          {candidate.traits.length > 0 && <p className="mb-3 text-sm font-extrabold text-[#B83220]">{candidate.traits.join(' · ')}</p>}
          <h2 className="text-xs font-extrabold text-[#5C5F66] mb-2">
            AI {candidate.totalAiCount}곳 중 {candidate.aiCount}곳이 추천
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {candidate.recommendedBy.map((item) => (
              <span
                key={item.modelId}
                className="rounded-lg border border-[#BCC4AE] bg-[#E2E6DA] px-2.5 py-1 text-xs font-bold text-[#1B1C20]"
              >
                {item.modelName} ({item.position}순위)
              </span>
            ))}
          </div>
        </div>

        {/* 최근 몇 주 순위 변화 */}
        <div className="mt-5">
          <h2 className="text-xs font-extrabold text-[#5C5F66] mb-2">순위 변화</h2>
          <ol className="flex flex-wrap items-baseline gap-y-1 text-sm font-extrabold text-[#1B1C20]">
            {candidate.weeklyHistory.slice(-4).map((h, i) => (
              <li key={h.weekStart}>
                {i > 0 && <span className="mx-2 font-bold text-[#5C5F66]" aria-hidden="true">→</span>}
                <span className="mr-1 text-xs font-semibold text-[#5C5F66]">{h.weekStart.slice(5).replace('-', '/')}</span>
                {h.rank !== null ? `${h.rank}위` : '명단에 없음'}
              </li>
            ))}
          </ol>
        </div>

        {/* AI 추천 이유 원문: 하나만 먼저 보여 주고 나머지는 접습니다. */}
        <div className="mt-5 mb-4">
          <h2 className="text-xs font-extrabold text-[#5C5F66] mb-2">추천 이유</h2>
          {reasons.length === 0 ? (
            <p className="text-sm text-[#5C5F66]">AI 답변에 이름만 있고 이유는 적혀 있지 않아요.</p>
          ) : (
            <Reason item={reasons[0]} />
          )}
        </div>
        {reasons.length > 1 && (
          <Fold label={`다른 AI의 추천 이유 ${reasons.length - 1}개`}>
            <div className="flex flex-col gap-3">
              {reasons.slice(1).map((item) => (
                <Reason key={item.modelId} item={item} />
              ))}
            </div>
          </Fold>
        )}
        {candidate.citations.length > 0 && (
          <Fold label={`${candidate.citationScope === 'candidate' ? 'AI가 참고한 글' : 'AI 답변 전체가 참고한 글'} ${candidate.citations.length}개`}>
            <ul className="flex flex-col gap-2">
              {candidate.citations.map((cit) => (
                <li key={cit.url}>
                  <a
                    href={cit.url}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#1F6E54] underline underline-offset-2 hover:text-[#144B39]"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="break-all">{cit.title ?? cit.domain ?? cit.url}</span>
                  </a>
                </li>
              ))}
            </ul>
          </Fold>
        )}
        <Fold label={payload.mode === 'demo' ? '지어낸 예시예요' : '맛·품질 순위가 아니에요. 출처 보기'}>
          <p className="text-xs leading-relaxed text-[#5C5F66]">
            <SourceNote
              mode={payload.mode}
              weekStart={payload.weekStart}
              questionSlug={payload.position.slug}
              categoryKey={payload.position.categoryKey}
              published={payload.position.published}
            />
          </p>
        </Fold>
      </article>

      {/* 합격 확정 또는 취소 */}
      <div className="mt-5 flex flex-col gap-3">
        {!confirmingHire ? (
          <button
            type="button"
            onClick={() => setConfirmingHire(true)}
            className="btn-stamp flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#C93524] px-5 text-base font-extrabold text-white hover:bg-[#B02B1C]"
          >
            <Stamp className="h-5 w-5" aria-hidden="true" />
            이 지원자로 합격 정하기
          </button>
        ) : (
          <div className="rounded-2xl border-2 border-[#D9432F] bg-[#FFF5F3] p-4 animate-fade-up">
            <p className="text-sm font-extrabold text-[#1B1C20]">
              &ldquo;{candidate.name}&rdquo; 지원자를 최종 채용할까요?
            </p>
            <p className="mt-1 text-xs text-[#5C5F66]">
              정하면 지도와 예약, 가격 비교로 바로 갈 수 있어요.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onConfirmHire(candidate, candidate.summaryReason)}
                className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#C93524] px-3 text-sm font-extrabold text-white hover:bg-[#BE3523]"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                네, 채용 확정!
              </button>
              <button
                type="button"
                onClick={() => setConfirmingHire(false)}
                className="flex min-h-[48px] items-center justify-center rounded-xl border border-[#BCC4AE] bg-white px-3 text-sm font-bold text-[#1B1C20] hover:bg-[#E2E6DA]"
              >
                취소할래요
              </button>
            </div>
          </div>
        )}

        {/* 선택: 가족/친구 결재 링크 만들기 */}
        <div className="px-1">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-extrabold text-[#1B1C20]">
                같이 갈 사람에게 물어볼까요?
              </div>
            </div>
            {!approvalUrl && (
              <button
                type="button"
                onClick={buildApprovalLink}
                className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#1B1C20] px-3.5 text-xs font-bold text-white hover:bg-[#32343C]"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                결재 링크 만들기
              </button>
            )}
          </div>

          {approvalUrl && (
            <div className="mt-3 flex flex-col gap-2 animate-fade-up">
              <input
                type="text"
                readOnly
                aria-label="생성된 결재 요청 링크"
                value={approvalUrl}
                className="min-h-[42px] w-full rounded-xl border border-[#BCC4AE] bg-white px-3 text-xs text-[#1B1C20]"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={copyApprovalLink}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#1F6E54] px-3 text-xs font-bold text-white hover:bg-[#185742]"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? '복사 완료!' : '결재 링크 복사'}
                </button>
                <a
                  href={approvalUrl}
                  className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[#1B1C20] bg-white px-3 text-xs font-bold text-[#1B1C20] hover:bg-[#E2E6DA]"
                >
                  결재 화면 미리보기 →
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
