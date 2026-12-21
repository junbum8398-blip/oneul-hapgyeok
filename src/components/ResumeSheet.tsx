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
import { BrandSourceLink, SourceNote } from '@/components/SourceNote';
import { encodeApprovalPayload } from '@/lib/approval';
import type { ApprovalRequestPayload, CandidateListPayload, CandidateProfile } from '@/types/hr';

interface ResumeSheetProps {
  payload: CandidateListPayload;
  candidate: CandidateProfile;
  onBack: () => void;
  onConfirmHire: (candidate: CandidateProfile, reason: string) => void;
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
        className="mb-3 inline-flex min-h-[40px] items-center gap-1 text-sm font-bold text-[#5C5F66] hover:text-[#1B1C20]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        이전 화면으로
      </button>

      {/* 서류 스타일 이력서 카드 */}
      <article className="rounded-2xl border-2 border-[#1B1C20] bg-white p-5 shadow-md">
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#1B1C20] pb-4">
          <div>
            <span className="text-xs font-extrabold tracking-widest text-[#D9432F]">
              지원자 이력서 · RESUME
            </span>
            <h1 className="font-editorial mt-1 text-2xl font-black text-[#1B1C20]">
              {candidate.name}
            </h1>
            <p className="mt-0.5 text-xs font-semibold text-[#5C5F66]">
              지원 자리: {payload.position.groupLabel} · {payload.position.situationLabel}
            </p>
            <BrandSourceLink mode={payload.mode} slug={candidate.slug} name={candidate.name} weekStart={payload.weekStart} />
          </div>
          <div className="flex flex-col items-center rounded-xl border-2 border-[#D9432F] bg-[#FFF5F3] px-3 py-2 text-center">
            <span className="text-[11px] font-bold text-[#B83220]">이번 주 순위</span>
            <span className="text-xl font-black text-[#D9432F]">{candidate.rank}위</span>
          </div>
        </div>

        {/* 추천한 AI 이름 (글자로만 표기) */}
        <div className="mt-4">
          <h2 className="text-xs font-extrabold text-[#5C5F66] mb-2">
            추천한 AI 서비스 ({candidate.aiCount}/{candidate.totalAiCount}곳 · 평균 {candidate.avgPosition}번째 언급)
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {candidate.recommendedBy.map((item) => (
              <span
                key={item.modelId}
                className="rounded-lg border border-[#D8CEBC] bg-[#FAF7F1] px-2.5 py-1 text-xs font-bold text-[#1B1C20]"
              >
                {item.modelName} ({item.position}순위)
              </span>
            ))}
          </div>
        </div>

        {/* 최근 몇 주 순위 변화 */}
        <div className="mt-5">
          <h2 className="text-xs font-extrabold text-[#5C5F66] mb-2">최근 주차별 순위 변화</h2>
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

        {/* AI 추천 이유 원문 */}
        <div className="mt-5">
          <h2 className="text-xs font-extrabold text-[#5C5F66] mb-2">AI 추천 이유 (원문 근거)</h2>
          {reasons.length === 0 && (
            <p className="text-xs text-[#5C5F66]">AI 답변에 이름만 있고 이유는 적혀 있지 않아요.</p>
          )}
          <div className="flex flex-col gap-2">
            {reasons.map((item) => (
              <div
                key={item.modelId}
                className="rounded-xl border border-[#EFE8DA] bg-[#FFFDF9] p-3 text-xs leading-relaxed text-[#1B1C20]"
              >
                <span className="font-extrabold text-[#1F6E54]">[{item.modelName}] </span>
                {item.excerpt}
              </div>
            ))}
          </div>
        </div>

        {/* AI가 참고한 출처 링크 */}
        <div className="mt-5">
          <h2 className="text-xs font-extrabold text-[#5C5F66] mb-2">
            {candidate.citationScope === 'candidate'
              ? 'AI가 참고한 출처'
              : 'AI 답변 전체가 참고한 출처 (다른 지원자 내용 포함)'}
          </h2>
          {candidate.citations.length === 0 ? (
            <p className="text-xs text-[#5C5F66]">등록된 참고 출처 링크가 없습니다.</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {candidate.citations.map((cit) => (
                <li key={cit.url}>
                  <a
                    href={cit.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F6E54] underline underline-offset-2 hover:text-[#144B39]"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="break-all">{cit.title ?? cit.domain ?? cit.url}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="mt-5 border-t border-[#EFE8DA] pt-3 text-[11px] text-[#5C5F66]">
          <SourceNote
            mode={payload.mode}
            weekStart={payload.weekStart}
            questionSlug={payload.position.slug}
            categoryKey={payload.position.categoryKey}
            published={payload.position.published}
          />
        </p>
      </article>

      {/* 합격 확정 또는 취소 */}
      <div className="mt-5 flex flex-col gap-3">
        {!confirmingHire ? (
          <button
            type="button"
            onClick={() => setConfirmingHire(true)}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#D9432F] px-5 text-base font-extrabold text-white shadow-md hover:bg-[#BE3523]"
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
              혼자 바로 확정하거나, 아래에서 가족·친구에게 결재 링크를 보낼 수도 있어요.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onConfirmHire(candidate, candidate.summaryReason)}
                className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#D9432F] px-3 text-sm font-extrabold text-white hover:bg-[#BE3523]"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                네, 채용 확정!
              </button>
              <button
                type="button"
                onClick={() => setConfirmingHire(false)}
                className="flex min-h-[48px] items-center justify-center rounded-xl border border-[#D4C8B4] bg-white px-3 text-sm font-bold text-[#1B1C20] hover:bg-[#FAF7F1]"
              >
                취소할래요
              </button>
            </div>
          </div>
        )}

        {/* 선택: 가족/친구 결재 링크 만들기 */}
        <div className="rounded-2xl border border-[#DFD5C3] bg-[#F5F0E6] p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-extrabold text-[#1B1C20]">
                가족·친구 결재 받기 (선택)
              </div>
              <div className="text-xs text-[#5C5F66]">
                로그인 없이 승인 또는 반려할 수 있는 결재 서류 링크를 만들어요.
              </div>
            </div>
            {!approvalUrl && (
              <button
                type="button"
                onClick={buildApprovalLink}
                className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#1B1C20] px-3.5 text-xs font-bold text-white hover:bg-[#32343C]"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                링크 생성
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
                className="min-h-[42px] w-full rounded-xl border border-[#D4C8B4] bg-white px-3 text-xs text-[#1B1C20]"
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
                  className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[#1B1C20] bg-white px-3 text-xs font-bold text-[#1B1C20] hover:bg-[#FAF7F1]"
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
