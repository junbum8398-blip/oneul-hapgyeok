import Link from 'next/link';
import { PageShell } from '@/components/PageShell';

export default function NotFound() {
  return (
    <PageShell>
      <h1 className="font-editorial text-[27px] font-black leading-snug tracking-tight text-[#1B1C20]">이 자리는 지금 모집하지 않아요</h1>
      <p className="mt-2 text-sm leading-relaxed text-[#5C5F66]">
        주소가 바뀌었거나, 이번 주에는 AI 답변에 나오지 않은 지원자예요. 순위는 매주 새로 측정돼서 지난주 지원자가 빠지기도 합니다.
      </p>
      <Link href="/" className="mt-5 inline-flex min-h-[48px] items-center rounded-xl bg-[#1B1C20] px-5 text-sm font-bold text-white">
        다른 자리 고르기
      </Link>
    </PageShell>
  );
}
