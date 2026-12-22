import { DEMO_NOTICE, genRankBrandUrl, genRankCategoryUrl, genRankRegionUrl, genRankUrl, LIVE_NOTICE, PROVISIONAL_NOTICE } from '@/lib/source-text';

interface SourceNoteProps {
  mode: 'live' | 'demo';
  weekStart: string;
  /** 이 데이터가 나온 질문. 있으면 그 질문의 GenRank.com 페이지로 잇습니다. */
  questionSlug?: string;
  categoryKey?: string;
  published?: boolean;
  /** 짧게: 주차와 출처만 */
  short?: boolean;
}

/** 모든 데이터 화면의 출처 표시. 지어낸 예시에는 GenRank.com을 출처로 적지 않습니다. */
export function SourceNote({ mode, weekStart, questionSlug, categoryKey, published, short }: SourceNoteProps) {
  if (mode === 'demo') return <>{short ? '지어낸 예시예요' : `지어낸 예시 · ${DEMO_NOTICE}`}</>;
  return (
    <>
      {weekStart ? `${weekStart} 주 측정` : '최신 주 측정'} ·{' '}
      <a
        href={genRankUrl({ questionSlug, categoryKey })}
        target="_blank"
        rel="noopener"
        className="whitespace-nowrap underline underline-offset-2 hover:text-[#1B1C20]"
      >
        출처: GenRank.com
      </a>
      {!short && questionSlug && (() => {
        const wider = genRankRegionUrl(questionSlug) ?? (categoryKey ? genRankCategoryUrl(categoryKey) : null);
        return wider ? (
          <>
            {' · '}
            <a href={wider} target="_blank" rel="noopener" className="whitespace-nowrap underline underline-offset-2 hover:text-[#1B1C20]">
              {genRankRegionUrl(questionSlug) ? '지역 순위' : '분류 순위'}
            </a>
          </>
        ) : null;
      })()}
      {!short && ` · ${LIVE_NOTICE}`}
      {!short && published === false && ` ${PROVISIONAL_NOTICE}`}
    </>
  );
}

interface BrandSourceLinkProps {
  mode: 'live' | 'demo';
  slug?: string | null;
  name: string;
  weekStart: string;
}

/** 지원자 한 명의 GenRank.com 페이지. 예시 지원자이거나 페이지가 없으면 보여 주지 않습니다. */
export function BrandSourceLink({ mode, slug, name, weekStart }: BrandSourceLinkProps) {
  if (mode === 'demo' || !slug) return null;
  return (
    <a
      href={genRankBrandUrl(slug)}
      target="_blank"
      rel="noopener"
      aria-label={`${name}의 GenRank.com 페이지 (새 탭)`}
      className="inline-flex min-h-[44px] items-center text-[12px] font-semibold text-[#5C5F66] underline underline-offset-2 hover:text-[#1B1C20]"
    >
      GenRank.com 기록 · {weekStart} 주
    </a>
  );
}
