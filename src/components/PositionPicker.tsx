'use client';

import { useState } from 'react';
import { ArrowLeft, HelpCircle, Loader2, Search, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { CATEGORY_SLUG_PREFIX } from '@/lib/live-positions';
import type { MatchResult } from '@/lib/matcher';
import type { DomainKind, PositionOption } from '@/types/hr';

interface PositionPickerProps {
  positions: PositionOption[];
  onSelectPosition: (pos: PositionOption) => void;
}

/** 실제 데이터는 지역이 수십 곳이라 처음에는 일부만 보여 줍니다. */
const GROUP_LIMIT = 12;

export function PositionPicker({ positions, onSelectPosition }: PositionPickerProps) {
  const [kind, setKind] = useState<DomainKind>('restaurant');
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [showAllGroups, setShowAllGroups] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [matchState, setMatchState] = useState<MatchResult | null>(null);
  const [isMatching, setIsMatching] = useState(false);
  /** 물건 종류를 고른 뒤, 그 안에서 무엇을 찾는지 한 번 더 고르는 화면 */
  const [detail, setDetail] = useState<{ title: string; options: PositionOption[] | null; error?: string } | null>(null);

  const filteredByKind = positions.filter((p) => p.kind === kind);
  const groups = [...new Set(filteredByKind.map((p) => p.groupLabel))];
  const activeGroup = selectedGroup && groups.includes(selectedGroup) ? selectedGroup : groups[0] ?? '';
  const shownGroups = showAllGroups ? groups : groups.slice(0, GROUP_LIMIT);
  const visiblePositions = activeGroup
    ? filteredByKind.filter((p) => p.groupLabel === activeGroup)
    : filteredByKind;

  async function choose(pos: PositionOption) {
    if (!pos.slug.startsWith(CATEGORY_SLUG_PREFIX)) {
      onSelectPosition(pos);
      return;
    }
    setDetail({ title: pos.title, options: null });
    window.scrollTo(0, 0);
    try {
      const key = pos.slug.slice(CATEGORY_SLUG_PREFIX.length);
      const res = await fetch(`/api/questions?key=${encodeURIComponent(key)}`);
      const data = await res.json();
      const options = (data.positions ?? []) as PositionOption[];
      if (options.length === 1) onSelectPosition(options[0]);
      else if (options.length > 1) setDetail({ title: pos.title, options });
      else setDetail({ title: pos.title, options: [], error: data.error ?? '이 종류는 아직 면접 볼 지원자가 없어요.' });
    } catch {
      setDetail({ title: pos.title, options: [], error: '질문 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.' });
    }
  }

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
      const data = (await res.json()) as MatchResult;
      if (data.type === 'matched') {
        setMatchState(null);
        choose(data.position);
      } else {
        setMatchState(data);
      }
    } finally {
      setIsMatching(false);
    }
  }

  if (detail) {
    return (
      <section className="animate-fade-up">
        <button
          type="button"
          onClick={() => setDetail(null)}
          className="mb-3 inline-flex min-h-[40px] items-center gap-1 text-sm font-bold text-[#5C5F66] hover:text-[#1B1C20]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          다른 종류 고르기
        </button>
        <h1 className="font-editorial text-2xl font-black leading-snug text-[#1B1C20]">
          {detail.title},
          <br />
          어떤 걸 찾으세요?
        </h1>
        {detail.options === null && (
          <p role="status" className="mt-5 flex items-center gap-2 text-sm font-bold text-[#5C5F66]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            고를 수 있는 자리를 찾고 있어요...
          </p>
        )}
        {detail.error && (
          <p role="alert" className="mt-5 text-sm font-bold text-[#B83220]">
            {detail.error}
          </p>
        )}
        <div className="mt-5 flex flex-col gap-2.5">
          {detail.options?.map((pos) => (
            <button
              key={pos.slug}
              type="button"
              onClick={() => onSelectPosition(pos)}
              className="group flex min-h-[60px] w-full items-center justify-between gap-3 rounded-2xl border-2 border-[#E4DBC9] bg-white px-4 py-3 text-left transition-all hover:border-[#D9432F] hover:shadow-sm"
            >
              <span className="text-base font-extrabold text-[#1B1C20] group-hover:text-[#D9432F]">
                {pos.situationLabel}
              </span>
              <span className="shrink-0 rounded-full border border-[#E4DBC9] bg-[#FAF7F1] px-3 py-1.5 text-xs font-extrabold text-[#1B1C20] group-hover:border-[#D9432F] group-hover:bg-[#D9432F] group-hover:text-white">
                명단 보기
              </span>
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="animate-fade-up">
      <div className="mb-5">
        <span className="inline-block rounded-md bg-[#1B1C20] px-2.5 py-1 text-xs font-bold text-[#FAF7F1] mb-2">
          1단계 · 채용 공고 열기
        </span>
        <h1 className="font-editorial text-2xl font-black leading-snug text-[#1B1C20]">
          오늘 어떤 자리를
          <br />
          뽑으시겠어요?
        </h1>
        <p className="mt-1.5 text-sm text-[#5C5F66]">
          AI가 추천한 후보들을 지원자처럼 면접 보고 딱 한 곳을 뽑아 보세요.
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
            <button
              key={grp}
              type="button"
              onClick={() => setSelectedGroup(grp)}
              className={`min-h-[42px] rounded-full px-4 py-1.5 text-sm font-bold transition-colors ${
                activeGroup === grp
                  ? 'bg-[#1B1C20] text-[#FAF7F1]'
                  : 'border border-[#D8CEBC] bg-white text-[#3F424A] hover:bg-[#F3EDE2]'
              }`}
            >
              {grp}
            </button>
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
            <button
              key={pos.slug}
              type="button"
              onClick={() => choose(pos)}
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
            </button>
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
                    if (found) choose(found);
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
                  onClick={() => choose(sug)}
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
