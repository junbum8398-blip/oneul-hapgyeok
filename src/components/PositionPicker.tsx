'use client';

import { useState } from 'react';
import { HelpCircle, Search, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { CATEGORY_SLUG_PREFIX } from '@/lib/live-positions';
import type { MatchResult } from '@/lib/matcher';
import { areaPath, positionPath, regionOf } from '@/lib/paths';
import { isPlainClick } from '@/lib/plain-click';
import type { DomainKind, PositionOption } from '@/types/hr';

interface PositionPickerProps {
  positions: PositionOption[];
  onSelectPosition: (pos: PositionOption) => void;
}

/** 실제 데이터는 지역이 수십 곳이라 처음에는 일부만 보여 줍니다. */
const GROUP_LIMIT = 12;

/** 지역은 따로 열리는 주소가 있고, 물건 분야는 그 안의 첫 종류로 잇습니다. */
function groupPath(first: PositionOption | undefined): string {
  if (!first) return '/';
  const region = first.kind === 'restaurant' ? regionOf(first.slug) : null;
  return region ? areaPath(region) : positionPath(first.slug);
}

export function PositionPicker({ positions, onSelectPosition }: PositionPickerProps) {
  const [kind, setKind] = useState<DomainKind>('restaurant');
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [showAllGroups, setShowAllGroups] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [matchState, setMatchState] = useState<MatchResult | null>(null);
  const [isMatching, setIsMatching] = useState(false);

  const filteredByKind = positions.filter((p) => p.kind === kind);
  const groups = [...new Set(filteredByKind.map((p) => p.groupLabel))];
  const activeGroup = selectedGroup && groups.includes(selectedGroup) ? selectedGroup : groups[0] ?? '';
  const shownGroups = showAllGroups ? groups : groups.slice(0, GROUP_LIMIT);
  const visiblePositions = activeGroup
    ? filteredByKind.filter((p) => p.groupLabel === activeGroup)
    : filteredByKind;

  async function handleCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customInput.trim()) return;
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
      <div className="mb-5">
        <span className="inline-block rounded-md bg-[#1B1C20] px-2.5 py-1 text-xs font-bold text-[#FAF7F1] mb-2">
          1단계 · 채용 공고 열기
        </span>
        <h1 className="font-editorial text-2xl font-black leading-snug text-[#1B1C20]">
          AI가 추천한 식당·물건을
          <br />
          면접 보고 한 곳만 뽑으세요
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#5C5F66]">
          저녁 약속은 다가오는데 단톡방에 &ldquo;아무거나&rdquo;만 올라올 때, 후보를 지원자로 불러 같은 질문을 던지고 딱 한 곳에 채용 도장을 찍습니다.
        </p>
      </div>

      {/* 식당 / 물건 큰 탭 */}
      <div className="grid grid-cols-2 gap-3 mb-5" role="tablist" aria-label="채용 분야 선택">
        <button
          type="button"
          role="tab"
          aria-selected={kind === 'restaurant'}
          onClick={() => {
            setKind('restaurant');
            setSelectedGroup('');
            setMatchState(null);
          }}
          className={`flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-3 py-3 transition-all ${
            kind === 'restaurant'
              ? 'border-[#D9432F] bg-[#FFF5F3] text-[#B83220] shadow-sm'
              : 'border-[#E4DBC9] bg-white text-[#5C5F66] hover:border-[#C8BCAA]'
          }`}
        >
          <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
          <span className="text-base font-extrabold">오늘 먹을 식당</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={kind === 'product'}
          onClick={() => {
            setKind('product');
            setSelectedGroup('');
            setMatchState(null);
          }}
          className={`flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-3 py-3 transition-all ${
            kind === 'product'
              ? 'border-[#D9432F] bg-[#FFF5F3] text-[#B83220] shadow-sm'
              : 'border-[#E4DBC9] bg-white text-[#5C5F66] hover:border-[#C8BCAA]'
          }`}
        >
          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
          <span className="text-base font-extrabold">오늘 살 물건</span>
        </button>
      </div>

      {/* 지역(식당) 또는 종류(물건) 칩 */}
      <div className="mb-4">
        <div className="text-xs font-bold text-[#5C5F66] mb-2">
          {kind === 'restaurant' ? '어느 지역에서 찾나요? (데이터가 있는 지역)' : '어떤 종류인가요? (데이터가 있는 품목)'}
        </div>
        <div className="flex flex-wrap gap-2">
          {shownGroups.map((grp) => (
            <a
              key={grp}
              href={groupPath(filteredByKind.find((p) => p.groupLabel === grp))}
              aria-current={activeGroup === grp ? 'true' : undefined}
              onClick={(e) => {
                if (!isPlainClick(e)) return;
                e.preventDefault();
                setSelectedGroup(grp);
              }}
              className={`inline-flex min-h-[44px] items-center rounded-full px-4 py-1.5 text-sm font-bold transition-colors ${
                activeGroup === grp
                  ? 'bg-[#1B1C20] text-[#FAF7F1]'
                  : 'border border-[#D8CEBC] bg-white text-[#3F424A] hover:bg-[#F3EDE2]'
              }`}
            >
              {grp}
            </a>
          ))}
          {!showAllGroups && groups.length > GROUP_LIMIT && (
            <button
              type="button"
              onClick={() => setShowAllGroups(true)}
              className="min-h-[42px] rounded-full border border-dashed border-[#B9AD98] px-4 py-1.5 text-sm font-bold text-[#5C5F66] hover:bg-[#F3EDE2]"
            >
              {groups.length - GROUP_LIMIT}곳 더 보기
            </button>
          )}
        </div>
      </div>

      {/* 자리(상황/쓰임새) 카드 선택 */}
      <div className="mb-6">
        <div className="text-xs font-bold text-[#5C5F66] mb-2">
          {kind === 'restaurant' ? '어떤 자리인가요?' : '어떤 쓰임새인가요?'}
        </div>
        <div className="flex flex-col gap-2.5">
          {visiblePositions.map((pos) => (
            <a
              key={pos.slug}
              href={positionPath(pos.slug)}
              onClick={(e) => {
                if (!isPlainClick(e)) return;
                e.preventDefault();
                onSelectPosition(pos);
              }}
              className="group flex min-h-[68px] w-full items-center justify-between rounded-2xl border-2 border-[#E4DBC9] bg-white px-4 py-3.5 text-left transition-all hover:border-[#D9432F] hover:shadow-sm"
            >
              <div>
                <div className="text-base font-extrabold text-[#1B1C20] group-hover:text-[#D9432F]">
                  {pos.situationLabel}
                </div>
                <div className="mt-0.5 text-xs text-[#5C5F66]">{pos.questionText}</div>
              </div>
              <span className="shrink-0 rounded-full bg-[#FAF7F1] border border-[#E4DBC9] px-3 py-1.5 text-xs font-extrabold text-[#1B1C20] group-hover:bg-[#D9432F] group-hover:text-white group-hover:border-[#D9432F]">
                {pos.slug.startsWith(CATEGORY_SLUG_PREFIX) ? '고르기' : '명단 보기'}
              </span>
            </a>
          ))}
        </div>
      </div>

      {/* 직접 말로 찾기 */}
      <div className="rounded-2xl border border-[#DFD5C3] bg-[#F5F0E6] p-4">
        <label htmlFor="custom-position-input" className="block text-sm font-extrabold text-[#1B1C20] mb-1">
          직접 적어볼래요
        </label>
        <p className="text-xs text-[#5C5F66] mb-3">
          예: &ldquo;성수동 둘이 저녁&rdquo;, &ldquo;지하철 노캔 이어폰&rdquo;, &ldquo;아무거나&rdquo;
        </p>
        <form onSubmit={handleCustomSubmit} className="flex gap-2">
          <input
            id="custom-position-input"
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            maxLength={80}
            placeholder="원하는 자리를 편하게 입력해 보세요"
            className="min-h-[48px] flex-1 rounded-xl border border-[#D4C8B4] bg-white px-3.5 text-sm text-[#1B1C20] placeholder:text-[#8E9199]"
          />
          <button
            type="submit"
            disabled={isMatching || !customInput.trim()}
            className="flex min-h-[48px] items-center justify-center gap-1 rounded-xl bg-[#1B1C20] px-4 text-sm font-bold text-white disabled:opacity-40 hover:bg-[#32343C]"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            연결
          </button>
        </form>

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
                  className="min-h-[44px] rounded-xl border border-[#E4DBC9] bg-[#FAF7F1] px-3 py-2 text-left text-sm font-bold text-[#1B1C20] hover:border-[#D9432F] hover:bg-[#FFF5F3]"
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
                  className="flex min-h-[44px] items-center justify-between rounded-xl border border-[#E4DBC9] bg-white px-3 py-2 text-left text-sm font-bold text-[#1B1C20] hover:border-[#D9432F]"
                >
                  <span>{sug.title}</span>
                  <span className="text-xs font-bold text-[#D9432F]">이 자리로 보기 →</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
