import { positionPath } from '@/lib/paths';
import { genRankUrl } from '@/lib/source-text';
import type { WeeklyFindings } from '@/lib/weekly-findings';

/** 이번 주 여러 자리에 같은 탈락 면접을 돌린 결과. 순위표만으로는 알 수 없는 "1위가 근거로 남는가"를 보여 줍니다. */
export function WeeklyFindingsCard({ findings }: { findings: WeeklyFindings }) {
  const { spots, leaderSurvived, leaderDropped, weekStart } = findings;
  const n = spots.length;
  return (
    <section aria-labelledby="weekly-findings" className="mt-8 rounded-2xl border border-[#BCC4AE] bg-white px-4 py-4">
      <p className="text-xs font-bold text-[#5C5F66]">이번 주 {n}개 자리에 같은 탈락 면접을 돌렸더니</p>
      <h2 id="weekly-findings" className="font-editorial mt-1 text-[20px] font-black leading-snug text-[#1B1C20]">
        {leaderSurvived === 0
          ? `종합 1위가 끝까지 남은 곳은 ${n}곳 중 한 곳도 없어요`
          : `종합 1위가 끝까지 남은 곳은 ${n}곳 중 ${leaderSurvived}곳뿐이에요`}
      </h2>
      <p className="mt-1 text-[13px] leading-relaxed text-[#5C5F66]">
        나머지 {leaderDropped}곳에서는 1위의 AI 답변 원문에 질문의 근거가 없어 중간에 떨어졌어요. 순위가 높다고 내 조건에 맞는다는
        근거가 있는 건 아니에요.
      </p>
      {/* 자리별 결과는 접어 둡니다. 닫혀 있어도 HTML에는 들어 있습니다. */}
      <details className="group mt-2">
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between text-[13px] font-extrabold text-[#1F6E54] [&::-webkit-details-marker]:hidden">
          자리별 결과 {n}개 보기
          <span aria-hidden="true" className="text-lg font-medium text-[#5C5F66] group-open:rotate-45">+</span>
        </summary>
      <ul className="flex flex-col divide-y divide-[#E2ECE7]">
        {spots.map((s) => (
          <li key={s.slug} className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <a href={positionPath(s.slug)} className="inline-flex min-h-[44px] items-center text-[14px] font-extrabold text-[#1B1C20] underline-offset-2 hover:underline">
                {s.label}
              </a>
              <span className="shrink-0 text-[13px] font-extrabold text-[#1F6E54]">
                {s.total}곳 → {s.left}곳
              </span>
            </div>
            <p className="mt-0.5 text-[12px] leading-snug text-[#3F424A]">
              {s.leader.droppedAt
                ? `1위 ${s.leader.name}: Q${s.leader.droppedAt}에서 근거 부족`
                : `1위 ${s.leader.name}: 끝까지 남음`}
              {s.winner && s.winner.rank !== 1 && ` · 남은 곳 ${s.winner.name} (종합 ${s.winner.rank}위)`}
              {' · '}
              <a
                href={genRankUrl({ questionSlug: s.slug })}
                target="_blank"
                rel="noopener"
                className="text-[#5C5F66] underline underline-offset-2"
              >
                GenRank 원문
              </a>
            </p>
          </li>
        ))}
      </ul>
      </details>
      <p className="mt-1 text-[11px] leading-relaxed text-[#5C5F66]">
        {weekStart} 주 측정 · 출처: GenRank.com · 자리마다 추천 질문을 같은 규칙으로 골라 물었어요
      </p>
    </section>
  );
}
