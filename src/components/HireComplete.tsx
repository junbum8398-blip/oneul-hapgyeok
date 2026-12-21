'use client';

import { useState } from 'react';
import { Check, ExternalLink, Home, Share2 } from 'lucide-react';
import { BrandSourceLink, SourceNote } from '@/components/SourceNote';
import { buildExternalActionLinks } from '@/lib/links';
import { genRankUrl } from '@/lib/source-text';
import type { HireRecord } from '@/types/hr';

interface HireCompleteProps {
  record: HireRecord;
  onGoHome: () => void;
}

export function HireComplete({ record, onGoHome }: HireCompleteProps) {
  const [shared, setShared] = useState(false);
  const links = buildExternalActionLinks(
    record.kind,
    record.candidateName,
    record.groupLabel
  );

  async function handleShare() {
    const text = `[오늘의 합격]\n자리: ${record.groupLabel} ${record.situationLabel}\n최종 선정: ${record.candidateName} (${record.rankAtHire}위)\n이유: ${record.reason}\n${
      record.mode === 'demo'
        ? '체험용으로 지어낸 예시입니다.'
        : `출처: GenRank.com (${record.weekStart} 주차 AI 답변으로 직접 계산한 순위) ${genRankUrl({ questionSlug: record.positionSlug, categoryKey: record.categoryKey })}`
    }`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: '오늘의 합격', text });
        setShared(true);
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setShared(true);
    } catch {
      // ignore
    }
  }

  return (
    <section className="pb-12 animate-fade-up">
      {/* 임명장 카드 */}
      <article className="relative overflow-hidden rounded-3xl border-2 border-[#1B1C20] bg-white p-6 shadow-lg">
        {/* 빨간 채용 확정 도장 */}
        <div
          aria-hidden="true"
          className="animate-stamp absolute right-4 top-5 flex h-20 w-20 flex-col items-center justify-center rounded-full border-4 border-[#D9432F] bg-[#D9432F]/10 text-[#D9432F]"
        >
          <span className="text-[11px] font-black tracking-tighter">오늘의합격</span>
          <span className="text-sm font-black">채용확정</span>
        </div>

        <span className="inline-block rounded-md bg-[#1F6E54] px-2.5 py-1 text-xs font-bold text-white">
          최종 임명장
        </span>

        <h1 className="font-editorial mt-3 pr-20 text-3xl font-black leading-tight text-[#1B1C20]">
          {record.candidateName}
        </h1>
        <p className="mt-1 text-sm font-bold text-[#5C5F66]">
          {record.groupLabel} · {record.situationLabel} (선정 당시 {record.rankAtHire}위)
        </p>
        <BrandSourceLink mode={record.mode} slug={record.candidateSlug} name={record.candidateName} weekStart={record.weekStart} />

        <div className="mt-5 rounded-2xl border border-[#E4DBC9] bg-[#FAF7F1] p-4">
          <div className="text-xs font-extrabold text-[#1F6E54] mb-1">선정 이유</div>
          <p className="text-sm leading-relaxed text-[#1B1C20]">{record.reason}</p>
        </div>

        {/* 바로 갈 수 있는 외부 링크 */}
        <div className="mt-5">
          <div className="text-xs font-extrabold text-[#5C5F66] mb-2.5">
            바로 이동하기 (새 탭에서 열림)
          </div>
          <div className="flex flex-col gap-2.5">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[54px] items-center justify-between rounded-2xl border-2 border-[#E4DBC9] bg-white px-4 py-3 transition-all hover:border-[#D9432F] hover:bg-[#FFF5F3]"
              >
                <div>
                  <div className="text-sm font-extrabold text-[#1B1C20]">{link.label}</div>
                  <div className="text-xs text-[#5C5F66]">{link.description}</div>
                </div>
                <ExternalLink className="h-5 w-5 shrink-0 text-[#D9432F]" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        <p className="mt-5 border-t border-[#EFE8DA] pt-3 text-[11px] text-[#5C5F66]">
          <SourceNote mode={record.mode} weekStart={record.weekStart} questionSlug={record.positionSlug} categoryKey={record.categoryKey} />
        </p>
      </article>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleShare}
          className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-2xl bg-[#1B1C20] px-4 text-sm font-extrabold text-white hover:bg-[#32343C]"
        >
          {shared ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
          {shared ? '결과 복사됨!' : '결과 공유하기'}
        </button>

        <button
          type="button"
          onClick={onGoHome}
          className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#D4C8B4] bg-white px-4 text-sm font-extrabold text-[#1B1C20] hover:bg-[#FAF7F1]"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          처음으로
        </button>
      </div>
    </section>
  );
}
