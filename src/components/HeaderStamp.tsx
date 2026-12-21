'use client';

import Link from 'next/link';
import { BadgeIcon } from '@/components/BadgeIcon';
import { SourceNote } from '@/components/SourceNote';

interface HeaderStampProps {
  /** 안내 화면처럼 데이터가 없는 곳에서는 비워 둡니다. */
  mode?: 'live' | 'demo';
  weekStart?: string;
  stale?: boolean;
  /** 지금 화면의 데이터가 나온 질문 */
  questionSlug?: string;
  /** 앱 안에서 단계를 되돌릴 때만 씁니다. */
  onResetHome?: () => void;
}

export function HeaderStamp({ mode, weekStart, stale, questionSlug, onResetHome }: HeaderStampProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E4DBC9] bg-[#FAF7F1] px-5 py-2.5">
      <div className="flex items-center justify-between gap-1">
        <Link
          href="/"
          prefetch={false}
          onClick={(e) => {
            if (!onResetHome) return;
            e.preventDefault();
            onResetHome();
          }}
          className="flex items-center gap-2 text-left rounded-lg py-1 hover:opacity-80"
          aria-label="오늘의 합격 처음으로 돌아가기"
        >
          <BadgeIcon className="h-8 w-8" />
          <span className="font-editorial whitespace-nowrap text-lg font-black tracking-tight text-[#1B1C20]">오늘의 합격</span>
        </Link>

        {mode && (
          <div className="flex flex-col items-end gap-1 whitespace-nowrap">
            {(mode === 'demo' || stale) && (
              <span className="rounded-full border border-[#B88424] bg-[#FFF4DC] px-2 text-[12px] font-bold text-[#8A5F12]">
                {mode === 'demo' ? '예시 데이터' : '저장해 둔 자료'}
              </span>
            )}
            <span className="text-[11px] font-medium tracking-tight text-[#5C5F66]">
              <SourceNote mode={mode} weekStart={weekStart ?? ''} questionSlug={questionSlug} short />
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
