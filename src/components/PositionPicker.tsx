'use client';

import { useState } from 'react';
import { ChevronRight, ExternalLink, HelpCircle, Search, X } from 'lucide-react';
import { MoreButton } from '@/components/MoreButton';
import { categoryIconImage } from '@/lib/category-icon';
import type { MatchResult } from '@/lib/matcher';
import { areaPath, positionPath, regionOf } from '@/lib/paths';
import { isPlainClick } from '@/lib/plain-click';
import { searchPositions } from '@/lib/position-search';
import { leaderDrop, runElimination, silentTopics } from '@/lib/interview';
import { genRankBrandUrl, genRankRegionUrl, genRankUrl } from '@/lib/source-text';
import { silenceLine, type GapFindings, type WeeklyFindings } from '@/lib/weekly-findings';
import seoulGaps from '@/data/seoul-gaps.json';
import { WeeklyFindingsCard } from '@/components/WeeklyFindingsCard';
import { dDay, nextWeekCountdown } from '@/lib/next-week';
import type { CandidateListPayload, DomainKind, PositionOption } from '@/types/hr';

interface PositionPickerProps {
  positions: PositionOption[];
  featured?: CandidateListPayload | null;
  findings?: WeeklyFindings | null;
  /** 지어낸 예시 자료일 때는 GenRank.com으로 잇지 않습니다. */
  live?: boolean;
  onSelectPosition: (pos: PositionOption) => void;
  onOpenFeatured?: () => void;
}

const KINDS = [
  { value: 'restaurant', label: '오늘 먹을 식당', iconSrc: '/icons/tab-restaurant.webp' },
  { value: 'product', label: '오늘 살 물건', iconSrc: '/icons/tab-product.webp' },
] as const;

/** 실제 데이터는 지역이 수십 곳이라 처음에는 일부만 보여 줍니다. */
const GROUP_LIMIT = 12;
/** 자리도 처음에는 세 곳만. 나머지는 접어 두되 주소는 HTML에 남깁니다. */
const POSITION_LIMIT = 3;
const RESULT_LIMIT = 6;

/** 지역은 따로 열리는 주소가 있고, 나머지는 그 안의 첫 종류로 잇습니다. */
function groupPath(first: PositionOption | undefined): string {
  if (!first) return '/';
  const region = first.kind === 'restaurant' ? regionOf(first.slug) : null;
  return region ? areaPath(region) : positionPath(first.slug);
}

interface PositionRowProps {
  position: PositionOption;
  label: string;
  /** 접힌 자리도 주소는 HTML에 남깁니다. */
  hidden?: boolean;
  onSelect: (pos: PositionOption) => void;
}

function PositionRow({ position, label, hidden = false, onSelect }: PositionRowProps) {
  const iconSrc = categoryIconImage(position);
  return (
    <a
      href={positionPath(position.slug)}
      onClick={(e) => {
        if (!isPlainClick(e)) return;
        e.preventDefault();
        onSelect(position);
      }}
      className={`min-h-[54px] items-center gap-3 px-4 py-2 hover:bg-[#FFF5F3] ${hidden ? 'hidden' : 'flex'}`}
    >
      <img src={iconSrc} alt="" width={28} height={28} className="h-7 w-7 shrink-0 object-contain" aria-hidden="true" />
      <span className="min-w-0 flex-1 text-base font-extrabold text-[#1B1C20]">{label}</span>
      <ChevronRight className="h-5 w-5 shrink-0 text-[#8E9199]" aria-hidden="true" />
    </a>
  );
}

export function PositionPicker({ positions, featured, findings, live = false, onSelectPosition, onOpenFeatured }: PositionPickerProps) {
  // 첫 화면에서도 탈락 면접 결과를 한 줄로 보여 줍니다.
  const elim = featured ? runElimination(featured.candidates, featured.position.kind, featured.position.recommendedQuestions) : [];
  const lastKept = elim.at(-1)?.kept ?? [];
  const countdown = featured?.weekStart ? nextWeekCountdown(featured.weekStart) : null;
  // 왜 면접이 필요한지: AI 추천이 말하지 않는 조건의 비율 (scripts/seoul-gaps.run.ts 집계)
  const gaps = seoulGaps as GapFindings;
  const silence = silenceLine(gaps);
  const leader = featured ? leaderDrop(featured.candidates, elim) : null;
  const short = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
  const winnerProfile = lastKept.length === 1 ? featured?.candidates.find((c) => c.id === lastKept[0].id) : undefined;
  const winnerSilent = winnerProfile && featured ? silentTopics(winnerProfile, featured.position.kind) : [];
  const featuredElim =
    elim.length > 0
      ? {
          headline: `질문 ${elim.length}개로 ${featured!.candidates.length}곳 → ${lastKept.length}곳`,
          winner: winnerProfile?.name ?? null,
          winnerRank: winnerProfile?.rank ?? null,
        }
      : null;
  const [kind, setKind] = useState<DomainKind>('restaurant');
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [showAllGroups, setShowAllGroups] = useState(false);
  const [showAllPositions, setShowAllPositions] = useState(false);
  const [showAllResults, setShowAllResults] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [matchState, setMatchState] = useState<MatchResult | null>(null);
  const [isMatching, setIsMatching] = useState(false);

  const filteredByKind = positions.filter((p) => p.kind === kind);
  // 위 미리 보기와 같은 지역(예: 성동구)을 첫 칩으로 두고 처음부터 골라 둡니다.
  const featuredGroup = featured && featured.position.kind === kind ? featured.position.groupLabel : '';
  const allGroups = [...new Set(filteredByKind.map((p) => p.groupLabel))];
  const groups = allGroups.includes(featuredGroup) ? [featuredGroup, ...allGroups.filter((g) => g !== featuredGroup)] : allGroups;
  const activeGroup = selectedGroup && groups.includes(selectedGroup) ? selectedGroup : groups[0] ?? '';
  const shownGroups = showAllGroups ? groups : groups.slice(0, GROUP_LIMIT);
  const visiblePositions = activeGroup
    ? filteredByKind.filter((p) => p.groupLabel === activeGroup)
    : filteredByKind;
  const searching = customInput.trim() !== '';
  const { positions: results, needsPlace } = searchPositions(customInput, positions, kind === 'restaurant' ? activeGroup : '');

  function changeQuery(value: string) {
    setCustomInput(value);
    setMatchState(null);
    setShowAllResults(false);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (results.length === 1) onSelectPosition(results[0]);
    else if (results.length > 1) (document.activeElement as HTMLElement | null)?.blur(); // 휴대폰 자판을 내려 결과를 보여 줍니다.
    else if (searching) void findSimilar();
  }

  /** 바로 찾은 자리가 없을 때: 문장을 풀어 비슷한 자리나 없는 지역을 알려 줍니다. */
  async function findSimilar() {
    setIsMatching(true);
    try {
      const res = await fetch('/api/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: customInput,
          preferredKind: kind,
          alreadyClarified: false,
          // 지금 고른 지역·분류를 앞에 두어, 되묻거나 제안할 때 먼저 나오게 합니다.
          positions: [...visiblePositions, ...positions.filter((p) => !visiblePositions.includes(p))],
        }),
      });
      if (!res.ok) throw new Error('match failed');
      const data = (await res.json()) as MatchResult;
      if (data.type === 'matched') {
        setMatchState(null);
        onSelectPosition(data.position);
      } else {
        setMatchState(data);
      }
    } catch {
      setMatchState({ type: 'not_found', message: '자리를 찾는 중에 연결이 끊겼어요. 잠시 후 다시 눌러 주세요.', suggestions: [] });
    } finally {
      setIsMatching(false);
    }
  }

  return (
    <section className="animate-fade-up">
      {/* 다크 면접 대기실 히어로 보드 (스포트라이트 조명) */}
      <div className="stage-spotlight relative mb-6 overflow-hidden rounded-3xl px-5 py-5 text-[#E2E6DA] shadow-md">
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div>
            <h1 className="font-editorial text-[24px] font-black leading-snug tracking-tight text-[#E2E6DA]">
              AI가 추천한 후보들을
              <br />
              <span className="text-[#FF6B57]">면접 보고</span> 한 곳만 뽑으세요
            </h1>
            {silence && (
              <p className="mt-2 text-[13px] leading-relaxed text-[#C9DCD2]">
                <span className="font-extrabold text-white">{silence}</span> 같이 갈 사람들의 조건을 캐물어 근거 없는 곳을 떨어뜨리세요.{' '}
                <span className="whitespace-nowrap text-[11px] text-[#9DBBAE]">{gaps.weekStart} 주 집계</span>
              </p>
            )}
          </div>
          <img
            src="/icons/hero-clipboard.webp"
            alt=""
            width={72}
            height={72}
            className="h-[72px] w-[72px] shrink-0 object-contain drop-shadow-md"
            aria-hidden="true"
          />
        </div>

        {featured && featured.candidates.length > 0 && onOpenFeatured && (
          <div className="mt-4 rounded-2xl border border-white/15 bg-white/[0.07] px-3.5 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#9DBBAE]">
                  {featured.position.groupLabel} {featured.position.situationLabel}
                </div>
                <div className="mt-0.5 font-editorial text-[17px] font-black leading-snug text-white whitespace-nowrap">
                  {featuredElim ? featuredElim.headline : `지원자 ${featured.candidates.length}곳 대기 중`}
                </div>
              </div>
              <a
                href={positionPath(featured.position.slug)}
                onClick={(e) => {
                  if (!isPlainClick(e)) return;
                  e.preventDefault();
                  onOpenFeatured();
                }}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-[#C93524] px-3.5 text-sm font-extrabold text-white hover:bg-[#BE3523]"
              >
                바로 면접 →
              </a>
            </div>
          </div>
        )}
        {countdown && (
          <p className="relative z-10 mt-3 text-[12px] leading-relaxed text-[#9DBBAE]">
            {/* 다시 올 이유: 뽑은 곳과 조건은 이 기기에 남고(ReturningBanner), 새 주가 나오면 순위 변화와 같은 조건 재면접을 보여 줍니다. */}
            뽑은 곳과 조건은 이 기기에 남아요. 일요일마다 새 AI 답이 나오면 그곳 순위가 어떻게 바뀌었는지 보여 주고, 같은 조건으로 다시 면접해요 ·{' '}
            <span className="font-extrabold text-white">
              다음 순위 {countdown.next.slice(5).replace('-', '/')}(일) {dDay(countdown.days)}
            </span>
          </p>
        )}
      </div>

      <form onSubmit={handleSearchSubmit} role="search" className="relative mb-3">
        <label htmlFor="position-search" className="sr-only">
          지역, 음식, 물건, 영화 등 모든 종류 검색
        </label>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#5C5F66]" aria-hidden="true" />
        <input
          id="position-search"
          type="text"
          enterKeyHint="search"
          autoComplete="off"
          value={customInput}
          onChange={(e) => changeQuery(e.target.value)}
          maxLength={80}
          placeholder="성수 중식, 이어폰, 영화"
          className="min-h-[52px] w-full rounded-2xl border border-[#BCC4AE] bg-white pl-12 pr-12 text-base text-[#1B1C20] placeholder:text-[#767A82]"
        />
        {searching && (
          <button
            type="button"
            aria-label="검색어 지우기"
            onClick={() => {
              changeQuery('');
              document.getElementById('position-search')?.focus();
            }}
            className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-[#5C5F66]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </form>
      {/* 바로 쓰는 버튼과 검색을 먼저 두고, 언제 쓰는지 설명은 그 아래에 둡니다. */}
      <p className="mb-5 px-1 text-[13px] leading-relaxed text-[#5C5F66]">
        단톡방에서 오늘 저녁 장소를 정해야 하는데 "아무거나"만 올라올 때, 같이 갈 사람들의 조건으로 후보를 떨어뜨려 한 곳만 남기세요.
      </p>

      {searching ? (
        <div className="mb-7">
          <p role="status" className="mb-3 text-xs font-bold text-[#5C5F66]">
            {needsPlace
              ? '지역도 같이 적으면 바로 찾아요. 예: 성수 중식'
              : results.length > 0
                ? `${results.length}개 자리를 찾았어요`
                : matchState ? '' : '딱 맞는 자리가 없어요'}
          </p>
          {results.length > 0 && (
            <div className="divide-y divide-[#D5DACB] overflow-hidden rounded-2xl border border-[#C8CEBC] bg-white">
              {(showAllResults ? results : results.slice(0, RESULT_LIMIT)).map((pos) => (
                <PositionRow key={pos.slug} position={pos} label={pos.title} onSelect={onSelectPosition} />
              ))}
              {results.length > RESULT_LIMIT && (
                <MoreButton
                  open={showAllResults}
                  onToggle={() => setShowAllResults((v) => !v)}
                  more={`${results.length - RESULT_LIMIT}개 더 보기`}
                />
              )}
            </div>
          )}
          {results.length === 0 && !matchState && (
            <button
              type="button"
              disabled={isMatching}
              onClick={() => void findSimilar()}
              className="min-h-[48px] w-full rounded-xl bg-[#1B1C20] text-sm font-bold text-white disabled:opacity-40 hover:bg-[#32343C]"
            >
              비슷한 자리 찾기
            </button>
          )}
        {/* 애매할 때 1회 되묻기 */}
        {matchState?.type === 'clarify' && (
          <div className="mt-3 rounded-xl border border-[#D9432F]/40 bg-white p-3.5 animate-fade-up">
            <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#B83220] mb-2">
              <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {matchState.question}
            </div>
            <div className="flex flex-col gap-2">
              {matchState.options.map((opt) => (
                <button
                  key={opt.slug}
                  type="button"
                  onClick={() => {
                    const found = positions.find((p) => p.slug === opt.slug);
                    if (found) onSelectPosition(found);
                  }}
                  className="min-h-[44px] rounded-xl border border-[#C8CEBC] bg-[#E2E6DA] px-3 py-2 text-left text-sm font-bold text-[#1B1C20] hover:border-[#D9432F] hover:bg-[#FFF5F3]"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 없는 자리 솔직 안내 + 유사 자리 제안 */}
        {matchState?.type === 'not_found' && (
          <div className="mt-3 rounded-xl border border-[#B88424]/50 bg-[#FFFDF8] p-3.5 animate-fade-up">
            <p className="text-sm font-bold text-[#1B1C20] leading-relaxed">
              {matchState.message}
            </p>
            <div className="mt-2.5 flex flex-col gap-2">
              {matchState.suggestions.map((sug) => (
                <button
                  key={sug.slug}
                  type="button"
                  onClick={() => onSelectPosition(sug)}
                  className="flex min-h-[44px] items-center justify-between rounded-xl border border-[#C8CEBC] bg-white px-3 py-2 text-left text-sm font-bold text-[#1B1C20] hover:border-[#D9432F]"
                >
                  <span>{sug.title}</span>
                  <span className="text-xs font-bold text-[#B83220]">이 자리로 보기 →</span>
                </button>
              ))}
            </div>
          </div>
        )}
        </div>
      ) : (
        <>
      {/* 식당 / 물건 전환 */}
      <div className="relative mb-6 grid grid-cols-2 rounded-2xl bg-[#DDE8E2] p-1" role="group" aria-label="무엇을 뽑을지 고르기">
        <span
          aria-hidden="true"
          className={`slide-thumb absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl bg-white shadow-sm ${kind === 'product' ? 'translate-x-full' : ''}`}
        />
        {KINDS.map(({ value, label, iconSrc }) => (
          <button
            key={value}
            type="button"
            aria-pressed={kind === value}
            onClick={() => {
              setKind(value);
              setSelectedGroup('');
              setShowAllGroups(false);
              setShowAllPositions(false);
              setMatchState(null);
            }}
            className={`relative flex min-h-[52px] items-center justify-center gap-2 text-base font-extrabold ${
              kind === value ? 'text-[#B83220]' : 'text-[#5C5F66]'
            }`}
          >
            <img src={iconSrc} alt="" width={26} height={26} className="h-[26px] w-[26px] object-contain" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {/* 지역(식당) 또는 종류(물건) 칩 */}
      <div className="mb-6">
        <div className="text-xs font-bold text-[#5C5F66] mb-3">
          {kind === 'restaurant' ? '어느 지역인가요?' : '어떤 종류인가요?'}
        </div>
        <div className={showAllGroups ? 'flex flex-wrap gap-2' : 'no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5'}>
          {shownGroups.map((grp) => {
            const first = filteredByKind.find((p) => p.groupLabel === grp);
            const iconSrc = first && first.kind !== 'restaurant' ? categoryIconImage(first) : null;
            return (
            <a
              key={grp}
              href={groupPath(first)}
              aria-current={activeGroup === grp ? 'true' : undefined}
              onClick={(e) => {
                if (!isPlainClick(e)) return;
                e.preventDefault();
                setSelectedGroup(grp);
                setShowAllPositions(false);
              }}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-bold ${
                activeGroup === grp
                  ? 'bg-[#162920] text-[#F4F8F6]'
                  : 'border border-[#BCC4AE] bg-white text-[#3F424A] hover:bg-[#E2ECE7]'
              }`}
            >
              {iconSrc && <img src={iconSrc} alt="" width={22} height={22} className="h-[22px] w-[22px] shrink-0 object-contain" aria-hidden="true" />}
              {grp}
            </a>
            );
          })}
          {groups.length > GROUP_LIMIT && (
            <MoreButton
              open={showAllGroups}
              onToggle={() => setShowAllGroups((v) => !v)}
              more={`${groups.length - GROUP_LIMIT}곳 더 보기`}
              className="min-h-[44px] shrink-0 rounded-full border border-dashed border-[#B9AD98] px-4"
            />
          )}
        </div>
      </div>

      {/* 자리(상황/쓰임새) 선택: 식당은 3D 아이콘 타일 그리드, 물건은 3D 아이콘 리스트 */}
      <div className="mb-7">
        <div className="text-xs font-bold text-[#5C5F66] mb-3">
          {kind === 'restaurant' ? '어떤 자리인가요?' : '무엇을 뽑을까요?'}
        </div>
        {kind === 'restaurant' ? (
          <div className="grid grid-cols-3 gap-2.5">
            {visiblePositions.map((pos, i) => {
              const iconSrc = categoryIconImage(pos);
              const shortLabel = pos.situationLabel.replace(' (종류 상관없이)', ' 전체');
              return (
                <a
                  key={pos.slug}
                  href={positionPath(pos.slug)}
                  onClick={(e) => {
                    if (!isPlainClick(e)) return;
                    e.preventDefault();
                    onSelectPosition(pos);
                  }}
                  className={`flex min-h-[112px] flex-col items-center justify-center gap-2 rounded-2xl border bg-white px-2 py-3 text-center shadow-xs transition-all hover:border-[#D9432F] hover:bg-[#FFF9F8] ${
                    i === 0 ? 'border-[#D9432F]/60 bg-[#FFFBF9]' : 'border-[#C8CEBC]'
                  }`}
                >
                  <img
                    src={iconSrc}
                    alt=""
                    width={52}
                    height={52}
                    className="h-[52px] w-[52px] object-contain"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-extrabold leading-tight text-[#1B1C20]">
                    {shortLabel}
                  </span>
                </a>
              );
            })}
          </div>
        ) : (
          <div className="divide-y divide-[#D5DACB] overflow-hidden rounded-2xl border border-[#C8CEBC] bg-white">
            {visiblePositions.map((pos, i) => (
              <PositionRow
                key={pos.slug}
                position={pos}
                label={pos.situationLabel}
                hidden={i >= POSITION_LIMIT && !showAllPositions}
                onSelect={onSelectPosition}
              />
            ))}
            {visiblePositions.length > POSITION_LIMIT && (
              <MoreButton
                open={showAllPositions}
                onToggle={() => setShowAllPositions((v) => !v)}
                more={`${visiblePositions.length - POSITION_LIMIT}개 더 보기`}
              />
            )}
          </div>
        )}
        {live && visiblePositions[0] && (
          <a
            href={
              kind === 'restaurant'
                ? genRankRegionUrl(visiblePositions[0].slug) ?? genRankUrl({ questionSlug: visiblePositions[0].slug })
                : genRankUrl({ categoryKey: visiblePositions[0].groupKey ?? visiblePositions[0].categoryKey })
            }
            target="_blank"
            rel="noopener"
            className="mt-2 inline-flex min-h-[44px] items-center gap-1 text-[13px] font-semibold text-[#5C5F66] underline underline-offset-2 hover:text-[#1B1C20]"
          >
            {kind === 'restaurant' ? `${activeGroup} 맛집의 AI 추천 순위` : `${activeGroup}의 AI 추천 순위`}, GenRank.com에서 보기
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
        </>
      )}
      {featured && featured.candidates.length > 0 && onOpenFeatured && (
        <div className="mt-6 rounded-2xl border border-[#C8CEBC] bg-white px-3.5 py-1">
        {/* 미리 보기 내용은 접어 둡니다. 닫혀 있어도 첫 HTML에는 들어 있습니다. 고르기가 먼저 보이도록 지역·자리 아래에 둡니다. */}
        <details className="group">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between text-[13px] font-extrabold text-[#1B1C20] [&::-webkit-details-marker]:hidden">
            {featured.position.groupLabel} {featured.position.situationLabel.replace(/\s*\(.*\)$/, '')}: 어떻게 1곳이 남았는지 미리 보기
            <span aria-hidden="true" className="text-base font-medium group-open:rotate-45">+</span>
          </summary>
          {featuredElim ? (
            <>
              <ol className="flex flex-col gap-0.5 text-[12px] leading-snug text-[#3F424A]">
                {elim.map((r, i) => (
                  <li key={r.question}>
                    Q{i + 1}. {r.question} <span className="font-extrabold text-[#1B1C20]">{r.before}→{r.kept.length}</span>
                  </li>
                ))}
              </ol>
              {featuredElim.winner && (
                <div className="mt-1.5 text-[13px] font-extrabold text-[#1B1C20]">
                  남은 곳: {featuredElim.winner}{' '}
                  <span className="font-bold text-[#5C5F66]">(종합 {featuredElim.winnerRank}위)</span>
                </div>
              )}
              {featuredElim.winner && (
                <ul className="mt-1 flex flex-col gap-0.5 text-[12px] leading-snug text-[#3F424A]">
                  {elim.map((r, i) => {
                    const ev = r.kept.find((k) => k.id === lastKept[0]?.id);
                    return ev ? (
                      <li key={r.question}>
                        Q{i + 1} 근거 “{short(ev.sentence, 44)}” <span className="text-[#5C5F66]">{ev.model}</span>
                      </li>
                    ) : null;
                  })}
                </ul>
              )}
              {winnerProfile && winnerSilent.length > 0 && (
                <p className="mt-1 text-[12px] leading-snug text-[#3F424A]">
                  AI 답 {winnerProfile.recommendedBy.length}개가 말하지 않은 것: {winnerSilent.map((t) => t.label).join(', ')} → 가기 전에 물어볼 것: {winnerSilent.map((t) => t.ask).join(' / ')}
                </p>
              )}
              {leader && (
                <div className="mt-1 text-[12px] font-bold text-[#B02E1F]">
                  종합 1위 {leader.name}: Q{leader.index + 1}에서 AI 원문에 근거가 없어 탈락
                </div>
              )}
            </>
          ) : null}
          <div className="mt-1.5 truncate text-[11px] text-[#5C5F66]">
            지원자 {featured.candidates.slice(0, 2).map((c, i) => (
              <span key={c.id}>
                {i > 0 && ' · '}
                {live && c.slug ? (
                  <a href={genRankBrandUrl(c.slug)} target="_blank" rel="noopener" className="underline underline-offset-2">
                    {c.name}
                  </a>
                ) : (
                  c.name
                )}
              </span>
            ))}
            {featured.candidates.length > 2 && ` 외 ${featured.candidates.length - 2}곳`}
          </div>
          {live && (
            <a
              href={genRankUrl({ questionSlug: featured.position.slug, categoryKey: featured.position.categoryKey })}
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-[44px] items-center text-[11px] text-[#5C5F66] underline underline-offset-2"
            >
              GenRank.com 질문 원문 보기
            </a>
          )}
        </details>
        </div>
      )}
      {findings && <WeeklyFindingsCard findings={findings} />}
    </section>
  );
}
