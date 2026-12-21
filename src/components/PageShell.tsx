import Link from 'next/link';
import { HeaderStamp } from '@/components/HeaderStamp';
import { SourceNote } from '@/components/SourceNote';
import type { PositionGroup } from '@/lib/page-data';
import { positionPath } from '@/lib/paths';

export { UnavailableNotice } from '@/components/UnavailableNotice';

/** 지역·물건 종류 화면과 안내 화면의 틀 */
export function PageShell({ mode, weekStart, children }: { mode?: 'live' | 'demo'; weekStart?: string; children: React.ReactNode }) {
  return (
    <div className="paper-sheet mx-auto flex min-h-screen max-w-[520px] flex-col shadow-xl">
      <HeaderStamp mode={mode} weekStart={weekStart} />
      <main className="flex-1 px-5 pt-6 pb-10">{children}</main>
    </div>
  );
}

interface PositionLinksProps {
  group: PositionGroup;
  question: string;
  guide: string;
  categoryKey?: string;
}

/** 고른 지역이나 물건 종류 안의 자리 목록 */
export function PositionLinks({ group, question, guide, categoryKey }: PositionLinksProps) {
  return (
    <section>
      <Link href="/" className="mb-3 inline-flex min-h-[44px] items-center text-sm font-bold text-[#5C5F66] hover:text-[#1B1C20]">
        ← 처음부터 고르기
      </Link>
      <h1 className="font-editorial text-[27px] font-black leading-snug tracking-tight text-[#1B1C20]">
        {group.title},
        <br />
        {question}
      </h1>
      <p className="mt-1.5 text-sm text-[#5C5F66]">
        {group.positions.length > 0 ? guide : '이번 주에는 면접 볼 지원자가 없는 종류예요. 다른 종류를 골라 주세요.'}
      </p>
      <ul className="mt-5 flex flex-col gap-2.5">
        {group.positions.map((pos) => (
          <li key={pos.slug}>
            {/* 미리 불러오면 자리마다 GenRank를 부르게 되므로 끕니다. */}
            <Link
              href={positionPath(pos.slug)}
              prefetch={false}
              className="flex min-h-[60px] items-center justify-between gap-3 rounded-2xl border border-[#E4DBC9] bg-white px-4 py-3 hover:border-[#D9432F]"
            >
              <span>
                <span className="block text-base font-extrabold text-[#1B1C20]">{pos.situationLabel}</span>
                <span className="mt-0.5 block text-xs text-[#5C5F66]">{pos.questionText}</span>
              </span>
              <span className="shrink-0 text-xs font-extrabold text-[#B83220]">명단 보기</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-[12px] leading-relaxed text-[#5C5F66]">
        <SourceNote mode={group.mode} weekStart={group.weekStart} categoryKey={categoryKey ?? group.positions[0]?.categoryKey} />
      </p>
    </section>
  );
}
