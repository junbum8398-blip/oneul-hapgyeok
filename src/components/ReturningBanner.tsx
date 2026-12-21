'use client';

import { ArrowRight, RefreshCw, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import type { HireRecord } from '@/types/hr';

interface ReturningBannerProps {
  record: HireRecord;
  currentRank: number | null;
  currentWeekStart: string;
  onKeepUsing: (record: HireRecord) => void;
  onPickAgain: (record: HireRecord) => void;
}

export function ReturningBanner({
  record,
  currentRank,
  currentWeekStart,
  onKeepUsing,
  onPickAgain,
}: ReturningBannerProps) {
  const rankDiff =
    currentRank !== null ? record.rankAtHire - currentRank : null;

  return (
    <section
      aria-label="이전 채용 기록"
      className="mb-5 rounded-2xl border-2 border-[#E4DBC9] bg-white p-4 shadow-sm animate-fade-up"
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F6E54]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          이전 채용 기록
        </span>
        {record.isDemoSample && (
          <span className="rounded-full bg-[#FFF4DC] border border-[#B88424]/50 px-2 py-0.5 text-[11px] font-bold text-[#8A5F12]">
            체험용 예시 기록
          </span>
        )}
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-extrabold text-[#1B1C20]">
          {record.candidateName}
        </h2>
        <span className="text-xs font-semibold text-[#5C5F66]">
          {record.groupLabel} · {record.situationLabel}
        </span>
      </div>

      <p className="mt-1 text-xs leading-relaxed text-[#5C5F66]">{record.reason}</p>

      {/* 그사이 순위 변동 알림 */}
      {rankDiff !== null && rankDiff !== 0 && (
        <div
          className={`mt-2.5 flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${
            rankDiff > 0
              ? 'bg-[#E8F6F0] text-[#1F6E54]'
              : 'bg-[#FFF0EE] text-[#C43422]'
          }`}
        >
          {rankDiff > 0 ? (
            <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <TrendingDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>
            {currentWeekStart} 기준 순위가 {record.rankAtHire}위 → {currentRank}위로{' '}
            {rankDiff > 0 ? `${rankDiff}계단 올랐어요!` : `${Math.abs(rankDiff)}계단 바뀌었어요.`}
          </span>
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onKeepUsing(record)}
          className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#1F6E54] px-3 py-2 text-sm font-bold text-white hover:bg-[#185742] transition-colors"
        >
          계속 쓸래요
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onPickAgain(record)}
          className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#D4C8B4] bg-[#FAF7F1] px-3 py-2 text-sm font-bold text-[#1B1C20] hover:bg-[#EFE9DF] transition-colors"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          다시 뽑을래요
        </button>
      </div>
    </section>
  );
}
