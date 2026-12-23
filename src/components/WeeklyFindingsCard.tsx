import { positionPath } from '@/lib/paths';
import { genRankCategoryUrl, genRankUrl } from '@/lib/source-text';
import seoulFindings from '@/data/seoul-findings.json';
import seoulGaps from '@/data/seoul-gaps.json';
import { citywideLine, gapLine, type CitywideFindings, type GapFindings, type WeeklyFindings } from '@/lib/weekly-findings';

const CITYWIDE = seoulFindings as CitywideFindings;
const DOC_URL = 'https://github.com/junbum8398-blip/oneul-hapgyeok/blob/main/docs/seoul-findings.md';
const GAPS = seoulGaps as GapFindings;
/** 서울 전수 집계는 식당 자리 질문들을 모은 것이라, 숫자 옆에는 GenRank.com 식당 분류 페이지를 답니다. 자리별 질문 원문은 각 줄과 표에 있습니다. */
const DINING_URL = genRankCategoryUrl('places-dining');
const LINK = 'inline-flex min-h-[44px] items-center font-bold text-[#1F6E54] underline underline-offset-2';
const GAP_DOC_URL = 'https://github.com/junbum8398-blip/oneul-hapgyeok/blob/main/docs/seoul-gaps.md';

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
      <CitywideBlock currentWeek={weekStart} />
      <GapBlock currentWeek={weekStart} />
      <p className="mt-1 text-[11px] leading-relaxed text-[#5C5F66]">
        {weekStart} 주 측정 · 출처: GenRank.com · 자리마다 추천 질문을 같은 규칙으로 골라 물었어요
      </p>
    </section>
  );
}

/** 서울 식당 자리 전부에 같은 규칙을 돌린 결과. 숫자는 scripts/seoul-findings.mjs가 만든 파일에서 읽습니다. */
function CitywideBlock({ currentWeek }: { currentWeek: string }) {
  const c = CITYWIDE;
  if (!c || c.total < 2) return null;
  const line = citywideLine(c, currentWeek);
  return (
    <div className="mt-3 rounded-xl bg-[#EEF1E8] px-3 py-3">
      <p className="text-[12px] font-bold text-[#5C5F66]">{line.weekLabel} · {c.scope} 전수</p>
      <p className="mt-0.5 text-[15px] font-extrabold leading-snug text-[#1B1C20]">
        {line.headline}, 끝까지 남은 곳은 {c.leaderSurvived}곳뿐이에요
      </p>
      {c.winnerRank10 > 0 && (
        <p className="mt-1 text-[13px] leading-snug text-[#3F424A]">종합 10위가 혼자 남은 자리도 {c.winnerRank10}곳 있어요.</p>
      )}
      <ul className="mt-1 flex flex-col">
        {c.highlights.map((h) => (
          <li key={h.slug} className="flex flex-wrap items-center gap-x-2">
            <a href={positionPath(h.slug)} className="inline-flex min-h-[44px] items-center text-[13px] leading-snug text-[#1B1C20] underline-offset-2 hover:underline">
              {h.label}: 1위 {h.leader} 탈락 → {h.winnerRank}위 {h.winner}
            </a>
            <a href={genRankUrl({ questionSlug: h.slug })} target="_blank" rel="noopener" className={`${LINK} text-[12px]`}>
              GenRank.com 원문
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-1 text-[12px] leading-relaxed text-[#5C5F66]">
        순위는 여러 AI의 답을 모은 AI 추천 종합 순위예요. 맛이나 품질 순위가 아니에요.{' '}
        <a href={DINING_URL} target="_blank" rel="noopener" className={LINK}>
          식당 AI 추천 순위, GenRank.com
        </a>
        {' · '}
        <a href={DOC_URL} target="_blank" rel="noopener" className="font-bold text-[#1F6E54] underline underline-offset-2">
          자리별 표와 계산 방법
        </a>
      </p>
    </div>
  );
}

/** AI 추천의 빈칸: AI가 가게를 추천하면서 가기 전에 묻는 조건을 얼마나 말하지 않는지 (scripts/seoul-gaps.run.ts) */
function GapBlock({ currentWeek }: { currentWeek: string }) {
  const g = GAPS;
  if (!g || g.candidates < 2) return null;
  const line = gapLine(g, currentWeek);
  return (
    <div className="mt-2 rounded-xl bg-[#EEF1E8] px-3 py-3">
      <p className="text-[12px] font-bold text-[#5C5F66]">{line.weekLabel} · AI 답 {g.mentions.toLocaleString('ko-KR')}개 전수</p>
      <p className="mt-0.5 text-[15px] font-extrabold leading-snug text-[#1B1C20]">{line.headline}</p>
      <p className="mt-1 text-[13px] leading-snug text-[#3F424A]">{line.detail}. 자리별 1위 {g.leaders.total}곳 중 {g.leaders.noPractical}곳은 예약·가격·주차·영업시간을 하나도 말하지 않았어요.</p>
      <p className="mt-1 text-[12px] leading-relaxed text-[#5C5F66]">
        그래서 면접에서 조건을 물으면 근거 없는 곳이 떨어져요. 면접장과 같은 규칙으로 셌어요.{' '}
        <a href={DINING_URL} target="_blank" rel="noopener" className={LINK}>
          AI 답 원문, GenRank.com
        </a>
        {' · '}
        <a href={GAP_DOC_URL} target="_blank" rel="noopener" className="inline-flex min-h-[44px] items-center font-bold text-[#1F6E54] underline underline-offset-2">
          조건별·자리별 표
        </a>
      </p>
    </div>
  );
}
