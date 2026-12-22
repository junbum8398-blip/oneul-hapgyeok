import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Fold } from '@/components/Fold';
import { PageShell, UnavailableNotice } from '@/components/PageShell';
import { SourceNote } from '@/components/SourceNote';
import { genRankCategoryUrl } from '@/lib/source-text';
import { categoryIconImage } from '@/lib/category-icon';
import { loadPositions } from '@/lib/page-data';
import { pageMeta } from '@/lib/page-meta';
import { topicOf } from '@/lib/topics';
import type { DomainKind } from '@/types/hr';
import { areaPath, positionPath, regionOf } from '@/lib/paths';

export const metadata: Metadata = pageMeta(
  '전체 종류 | 오늘의 합격',
  '식당, 물건, 영화, 놀러 갈 곳, 동네 가게, 앱까지. 종류마다 AI들이 추천한 후보를 최대 10곳까지 골라 면접 볼 수 있어요. 출처: GenRank.com',
  '/categories',
  ['/og.png']
);

interface Item {
  href: string;
  label: string;
}

interface Group {
  kind: DomainKind;
  items: Item[];
  caution?: string;
  iconSrc: string;
  /** 이 묶음의 GenRank.com 분류 페이지 */
  sourceKey?: string;
}

const SECTIONS: Array<{ kind: DomainKind; title: string }> = [
  { kind: 'restaurant', title: '먹을 곳' },
  { kind: 'other', title: '볼 것, 갈 곳, 맡길 곳' },
  { kind: 'product', title: '살 물건' },
];

export default async function CategoriesPage() {
  await connection();
  const { mode, weekStart, positions, error } = await loadPositions();

  const groups = new Map<string, Group>();
  const seen = new Set<string>();
  for (const p of positions) {
    const region = p.kind === 'restaurant' ? regionOf(p.slug) : null;
    const item = region ? { href: areaPath(region), label: p.groupLabel } : { href: positionPath(p.slug), label: p.situationLabel };
    if (seen.has(item.href)) continue;
    seen.add(item.href);
    const name = p.kind === 'restaurant' ? '지역별 식당과 카페' : p.groupLabel;
    const group =
      groups.get(name) ?? {
        kind: p.kind,
        items: [],
        caution: topicOf(p.categoryKey)?.caution,
        iconSrc: p.kind === 'restaurant' ? '/icons/tab-restaurant.webp' : categoryIconImage(p),
        sourceKey: p.kind === 'restaurant' ? 'places-dining' : (p.groupKey ?? p.categoryKey),
      };
    group.items.push(item);
    groups.set(name, group);
  }

  return (
    <PageShell mode={mode} weekStart={weekStart}>
      <Link href="/" className="mb-3 inline-flex min-h-[44px] items-center text-sm font-bold text-[#5C5F66] hover:text-[#1B1C20]">
        ← 검색으로 찾기
      </Link>
      <h1 className="font-editorial mb-5 text-[27px] font-black leading-snug tracking-tight text-[#1B1C20]">전체 종류</h1>
      {error && <UnavailableNotice message={error} />}
      {SECTIONS.map((section) => (
        <section key={section.kind} className="mb-7">
          <h2 className="mb-2 text-xs font-bold text-[#5C5F66]">{section.title}</h2>
          {[...groups].filter(([, g]) => g.kind === section.kind).map(([name, { items, caution, iconSrc, sourceKey }]) => (
            <Fold key={name} label={name} iconSrc={iconSrc}>
              {caution && <p className="mb-3 text-[13px] leading-relaxed text-[#5C5F66]">{caution}</p>}
              <div className="flex flex-wrap gap-2">
                {items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={false}
                    className="inline-flex min-h-[44px] items-center rounded-full border border-[#BCC4AE] bg-white px-4 text-sm font-bold text-[#3F424A] hover:bg-[#E2ECE7]"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
              {mode === 'live' && sourceKey && (
                <a
                  href={genRankCategoryUrl(sourceKey)}
                  target="_blank"
                  rel="noopener"
                  className="mt-2 inline-flex min-h-[44px] items-center text-[13px] font-semibold text-[#5C5F66] underline underline-offset-2 hover:text-[#1B1C20]"
                >
                  {name} 순위, GenRank.com에서 보기
                </a>
              )}
            </Fold>
          ))}
        </section>
      ))}
      <p className="mt-5 text-[12px] leading-relaxed text-[#5C5F66]">
        <SourceNote mode={mode} weekStart={weekStart} />
      </p>
    </PageShell>
  );
}
