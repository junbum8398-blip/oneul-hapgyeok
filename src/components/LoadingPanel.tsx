'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

const SLOW_AFTER_MS = 4000;

/** 불러오는 중 표시. 오래 걸리면 왜 늦는지 알려 줍니다. */
export function LoadingPanel({ message }: { message: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div role="status" className="flex flex-col items-center justify-center rounded-2xl border border-[#E4DBC9] bg-white px-6 py-14 text-center">
      <Loader2 className="mb-3 h-8 w-8 animate-spin text-[#D9432F]" aria-hidden="true" />
      <p className="text-sm font-extrabold text-[#1B1C20]">{message}</p>
      {slow && (
        <p className="mt-2 text-xs leading-relaxed text-[#5C5F66]">
          GenRank.com의 답이 평소보다 늦어요. 처음 여는 자리는 3주 치 답변을 읽느라 몇 초 더 걸립니다.
        </p>
      )}
    </div>
  );
}
