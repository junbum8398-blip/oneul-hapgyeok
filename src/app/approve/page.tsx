'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Check, CheckCircle2, Copy, Stamp, XCircle } from 'lucide-react';
import { SourceNote } from '@/components/SourceNote';
import {
  decodeApprovalRequest,
  encodeApprovalPayload,
  REJECTION_REASONS,
} from '@/lib/approval';
import type { ApprovalDecisionPayload, RejectionReason } from '@/types/hr';

function ApproveContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('d');
  const decoded = decodeApprovalRequest(token);

  const [rejectMode, setRejectMode] = useState(false);
  const [selectedReason, setSelectedReason] = useState<RejectionReason>(REJECTION_REASONS[0]);
  const [decisionUrl, setDecisionUrl] = useState<string | null>(null);
  const [decisionType, setDecisionType] = useState<'approved' | 'rejected' | null>(null);
  const [copied, setCopied] = useState(false);

  if (!decoded.ok) {
    return (
      <main className="paper-sheet mx-auto min-h-screen max-w-[520px] px-4 py-10 shadow-xl">
        <div className="rounded-2xl border-2 border-[#D9432F] bg-white p-6 text-center">
          <XCircle className="mx-auto h-10 w-10 text-[#D9432F] mb-3" aria-hidden="true" />
          <h1 className="font-editorial text-xl font-black text-[#1B1C20]">
            결재 서류를 열 수 없어요
          </h1>
          <p className="mt-2 text-sm text-[#5C5F66]">{decoded.error}</p>
          <Link
            href="/"
            className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#1B1C20] px-5 text-sm font-bold text-white"
          >
            오늘의 합격 홈으로
          </Link>
        </div>
      </main>
    );
  }

  const req = decoded.data;

  function finalizeDecision(approved: boolean) {
    const payload: ApprovalDecisionPayload = {
      v: 1,
      type: 'decision',
      positionSlug: req.positionSlug,
      candidateId: req.candidateId,
      candidateName: req.candidateName,
      approved,
      reason: approved ? undefined : selectedReason,
    };
    const outToken = encodeApprovalPayload(payload);
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    setDecisionUrl(`${origin}/?decision=${outToken}`);
    setDecisionType(approved ? 'approved' : 'rejected');
    setCopied(false);
  }

  async function copyResultLink() {
    if (!decisionUrl) return;
    try {
      await navigator.clipboard.writeText(decisionUrl);
      setCopied(true);
    } catch {
      // ignore
    }
  }

  return (
    <main className="paper-sheet mx-auto min-h-screen max-w-[520px] px-4 py-6 shadow-xl">
      <header className="mb-5 flex items-center justify-between border-b border-[#E4DBC9] pb-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#D9432F] bg-[#D9432F]/10 text-[#D9432F]">
            <Stamp className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-editorial text-lg font-black text-[#1B1C20]">
            오늘의 합격 결재함
          </span>
        </div>
        {req.mode === 'demo' && (
          <span className="rounded-full border border-[#B88424] bg-[#FFF4DC] px-2.5 py-0.5 text-xs font-bold text-[#8A5F12]">
            예시 데이터
          </span>
        )}
      </header>

      <article className="rounded-2xl border-2 border-[#1B1C20] bg-white p-5 shadow-sm">
        <span className="text-xs font-extrabold text-[#D9432F]">채용 결재 요청서</span>
        <h1 className="font-editorial mt-1 text-2xl font-black text-[#1B1C20]">
          {req.candidateName}
        </h1>
        <p className="mt-1 text-xs font-semibold text-[#5C5F66]">
          자리: {req.groupLabel} · {req.situationLabel} ({req.rank}위 · AI {req.aiCount}/{req.totalAiCount}곳 추천)
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {req.recommendedModels.map((m) => (
            <span
              key={m}
              className="rounded-lg border border-[#D8CEBC] bg-[#FAF7F1] px-2.5 py-1 text-xs font-bold text-[#1B1C20]"
            >
              {m}
            </span>
          ))}
        </div>

        <div className="mt-4 rounded-xl border border-[#EFE8DA] bg-[#FFFDF9] p-3.5 text-sm leading-relaxed text-[#1B1C20]">
          {req.summaryReason}
        </div>

        <p className="mt-4 text-[11px] text-[#5C5F66]">
          <SourceNote mode={req.mode} weekStart={req.weekStart} questionSlug={req.positionSlug} />
        </p>
      </article>

      {!decisionUrl ? (
        <div className="mt-5 flex flex-col gap-3">
          {!rejectMode ? (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => finalizeDecision(true)}
                className="flex min-h-[54px] items-center justify-center gap-1.5 rounded-2xl bg-[#1F6E54] px-4 text-base font-extrabold text-white shadow-sm hover:bg-[#185742]"
              >
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                승인하기
              </button>
              <button
                type="button"
                onClick={() => setRejectMode(true)}
                className="flex min-h-[54px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#D9432F] bg-[#FFF5F3] px-4 text-base font-extrabold text-[#B83220] hover:bg-[#FFE9E4]"
              >
                <XCircle className="h-5 w-5" aria-hidden="true" />
                반려하기
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-[#D9432F] bg-white p-4 animate-fade-up">
              <div className="text-sm font-extrabold text-[#1B1C20] mb-2.5">
                반려 이유를 골라 주세요
              </div>
              <div className="flex flex-col gap-2">
                {REJECTION_REASONS.map((reason) => (
                  <label
                    key={reason}
                    className={`flex min-h-[46px] cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2 text-sm font-bold ${
                      selectedReason === reason
                        ? 'border-[#D9432F] bg-[#FFF5F3] text-[#B83220]'
                        : 'border-[#E4DBC9] bg-[#FAF7F1] text-[#1B1C20]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="reject-reason"
                      checked={selectedReason === reason}
                      onChange={() => setSelectedReason(reason)}
                      className="h-4 w-4 accent-[#D9432F]"
                    />
                    {reason}
                  </label>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => finalizeDecision(false)}
                  className="min-h-[48px] rounded-xl bg-[#D9432F] px-3 text-sm font-extrabold text-white hover:bg-[#BE3523]"
                >
                  반려 회신 만들기
                </button>
                <button
                  type="button"
                  onClick={() => setRejectMode(false)}
                  className="min-h-[48px] rounded-xl border border-[#D4C8B4] bg-white px-3 text-sm font-bold text-[#1B1C20]"
                >
                  취소
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-5 rounded-2xl border-2 border-[#1B1C20] bg-white p-4 animate-fade-up">
          <div className="text-base font-extrabold text-[#1B1C20]">
            {decisionType === 'approved'
              ? '승인 도장을 찍었어요!'
              : `반려 회신을 만들었어요 (${selectedReason})`}
          </div>
          <p className="mt-1 text-xs text-[#5C5F66]">
            아래 결과 링크를 요청한 사람에게 보내면 바로 반영됩니다.
          </p>
          <input
            type="text"
            readOnly
            aria-label="결재 결과 회신 링크"
            value={decisionUrl}
            className="mt-3 min-h-[42px] w-full rounded-xl border border-[#D4C8B4] bg-[#FAF7F1] px-3 text-xs text-[#1B1C20]"
          />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={copyResultLink}
              className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#1B1C20] px-3 text-xs font-bold text-white"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? '복사 완료!' : '결과 링크 복사'}
            </button>
            <a
              href={decisionUrl}
              className="flex min-h-[46px] items-center justify-center rounded-xl bg-[#D9432F] px-3 text-xs font-extrabold text-white hover:bg-[#BE3523]"
            >
              결과 바로 적용하기 →
            </a>
          </div>
        </div>
      )}
    </main>
  );
}

export default function ApprovePage() {
  return (
    <Suspense
      fallback={
        <main className="paper-sheet mx-auto min-h-screen max-w-[520px] p-8 text-center text-sm text-[#5C5F66]">
          결재 서류를 불러오는 중입니다...
        </main>
      }
    >
      <ApproveContent />
    </Suspense>
  );
}
