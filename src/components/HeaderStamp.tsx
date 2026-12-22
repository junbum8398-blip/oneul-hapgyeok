'use client';

import Link from 'next/link';
import { Menu } from 'lucide-react';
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
    <header className="sticky top-0 z-30 border-b border-[#D2DFD8] bg-[#EEF3F0] py-2 pl-5 pr-2">
      <div className="flex items-center justify-between gap-1">
        <Link
          href="/"
          prefetch={false}
          onClick={(e) => {
            if (!onResetHome) return;
            e.preventDefault();
            onResetHome();
          }}
          className="flex min-h-[44px] items-center gap-2 rounded-lg text-left hover:opacity-80"
          aria-label="오늘의 합격 처음으로 돌아가기"
        >
          <BadgeIcon className="h-8 w-8" />
          <span className="font-editorial whitespace-nowrap text-lg font-black tracking-tight text-[#1B1C20]">오늘의 합격</span>
        </Link>

        <div className="flex items-center gap-1">
        {mode && (
          <div className="flex flex-col items-end gap-1">
            {(mode === 'demo' || stale) && (
              <span className="rounded-full border border-[#B88424] bg-[#FFF4DC] px-2 text-[12px] font-bold text-[#8A5F12]">
                {mode === 'demo' ? '예시 데이터' : '저장해 둔 자료'}
              </span>
            )}
            <span className="w-[108px] text-right text-[11px] font-medium leading-snug tracking-tight text-[#5C5F66]">
              <SourceNote mode={mode} weekStart={weekStart ?? ''} questionSlug={questionSlug} short />
            </span>
          </div>
        )}
        <Link
          href="/categories"
          prefetch={false}
          aria-label="전체 종류 메뉴"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-[#16241F] hover:bg-[#DDE8E2]"
        >
          <Menu className="h-6 w-6" aria-hidden="true" />
        </Link>
        </div>
      </div>
    </header>
  );
}
