'use client';

import { UnavailableNotice } from '@/components/UnavailableNotice';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="paper-sheet mx-auto min-h-screen max-w-[520px] px-4 py-8 shadow-xl">
      <UnavailableNotice message="화면을 여는 중에 문제가 생겼어요. 다시 시도해 주세요." onRetry={reset} />
    </main>
  );
}
