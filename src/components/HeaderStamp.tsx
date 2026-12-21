'use client';

import { Stamp } from 'lucide-react';
import { SourceNote } from '@/components/SourceNote';

interface HeaderStampProps {
  mode: 'live' | 'demo';
  weekStart: string;
  stale?: boolean;
  onResetHome: () => void;
}

export function HeaderStamp({ mode, weekStart, stale, onResetHome }: HeaderStampProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E4DBC9] bg-[#FAF7F1]/95 backdrop-blur-sm px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onResetHome}
          className="flex items-center gap-2 text-left rounded-lg py-1 pr-2 hover:opacity-80 transition-opacity"
          aria-label="오늘의 합격 처음으로 돌아가기"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border-2 border-[#D9432F] bg-[#D9432F]/10 text-[#D9432F]">
            <Stamp className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <div className="font-editorial text-lg font-black leading-tight tracking-tight text-[#1B1C20]">
              오늘의 합격
            </div>
            <div className="text-[11px] font-medium text-[#5C5F66]">
              식당·물건 면접 채용실
            </div>
          </div>
        </button>

        <div className="flex flex-col items-end gap-1">
          {mode === 'demo' ? (
            <span className="inline-flex items-center rounded-full border border-[#B88424] bg-[#FFF4DC] px-2.5 py-0.5 text-xs font-bold text-[#8A5F12]">
              예시 데이터
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full border border-[#1F6E54]/40 bg-[#E8F6F0] px-2.5 py-0.5 text-xs font-bold text-[#1F6E54]">
              실시간 연동{stale ? ' (캐시)' : ''}
            </span>
          )}
          <span className="text-[11px] font-medium text-[#5C5F66]">
            <SourceNote mode={mode} weekStart={weekStart} short />
          </span>
        </div>
      </div>
    </header>
  );
}
