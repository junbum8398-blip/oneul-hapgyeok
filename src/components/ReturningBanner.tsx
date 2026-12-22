'use client';

import { positionPath } from '@/lib/paths';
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
    <section aria-label="이전 채용 기록" className="mb-6 rounded-2xl border border-[#C8CEBC] bg-white px-4 py-3 animate-fade-up">
      <p className="text-xs text-[#5C5F66]">
        {record.isDemoSample ? '지난번에 뽑은 곳 (체험용 예시)' : '지난번에 뽑은 곳'}
        {rankDiff !== null && rankDiff !== 0 && ` · 순위 ${record.rankAtHire}위 → ${currentRank}위 (${currentWeekStart})`}
      </p>
      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 truncate text-base font-extrabold text-[#1B1C20]">{record.candidateName}</h2>
        <div className="flex shrink-0 gap-4 text-sm font-bold">
          <button type="button" onClick={() => onKeepUsing(record)} className="min-h-[44px] text-[#1F6E54]">
            다시 보기
          </button>
          <button type="button" onClick={() => onPickAgain(record)} className="min-h-[44px] text-[#5C5F66]">
            새로 뽑기
          </button>
        </div>
      </div>
      {record.conditions && record.conditions.length > 0 && !record.isDemoSample && (
        <a
          href={`${positionPath(record.positionSlug)}?${new URLSearchParams([
            ...record.conditions.map((q) => ['q', q] as [string, string]),
            ['x', record.candidateId],
            ['w', record.weekStart],
            ['r', record.candidateName],
          ]).toString()}`}
          className="mt-1 flex min-h-[44px] items-center text-[13px] font-extrabold text-[#1F6E54]"
        >
          지난 조건({record.conditions.length}개)으로 이번 주 다시 뽑기 · {record.candidateName} 빼고 →
        </a>
      )}
    </section>
  );
}
