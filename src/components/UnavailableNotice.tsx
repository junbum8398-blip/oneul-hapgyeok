'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface UnavailableNoticeProps {
  message: string;
  onRetry?: () => void;
  onHome?: () => void;
}

/** 자료를 못 불러왔을 때: 이유, 다시 시도, 처음으로. 모든 화면이 함께 씁니다. */
export function UnavailableNotice({ message, onRetry, onHome }: UnavailableNoticeProps) {
  const router = useRouter();
  const [retrying, startRetry] = useTransition();
  return (
    <div role="alert" className="mb-5 rounded-2xl border-2 border-[#D9432F] bg-[#FFF5F3] p-4 animate-fade-up">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#D9432F]" aria-hidden="true" />
        <div className="flex-1">
          <div className="text-sm font-extrabold text-[#A52B1B]">잠시 문제가 생겼어요</div>
          <p className="mt-1 text-xs leading-relaxed text-[#1B1C20]">{message}</p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={retrying}
              onClick={onRetry ?? (() => startRetry(() => router.refresh()))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#D2402C] px-3.5 text-xs font-bold text-white hover:bg-[#BE3523] disabled:opacity-60"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {retrying ? '다시 여는 중' : '다시 시도'}
            </button>
            <button
              type="button"
              onClick={onHome ?? (() => router.push('/'))}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-[#D4C8B4] bg-white px-3.5 text-xs font-bold text-[#1B1C20]"
            >
              처음으로
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
