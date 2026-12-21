/**
 * position-search.ts
 * 적는 대로 자리를 찾아 줍니다. (브라우저에서 바로 계산하고, 네트워크를 쓰지 않습니다)
 * "성수 중식", "이어폰"처럼 분류 이름과 달라도 사람들이 흔히 쓰는 말로 찾습니다.
 */

import { CUISINES, FOOD, PRODUCT_WORDS } from '@/lib/live-matcher';
import { CATEGORY_SLUG_PREFIX } from '@/lib/live-positions';
import { regionOf } from '@/lib/paths';
import { TOPIC_WORDS } from '@/lib/topics';
import type { PositionOption } from '@/types/hr';

export interface SearchResult {
  positions: PositionOption[];
  /** 지역을 안 적어 식당 일부만 담았으면 true */
  needsPlace: boolean;
}

/** 지역을 안 적었을 때 같은 음식 종류가 지역 수만큼 쏟아지지 않게 합니다. */
const WITHOUT_PLACE_LIMIT = 3;
const PLACE_TAIL = /^(특별시|광역시|동|구|시|군|역)?(에서|에|쪽|근처|주변)?$/;
/** 다 적기 전의 홑자음·홑모음 (예: "이어ㅍ") */
const UNFINISHED = /[ㄱ-ㅣ]+$/;

// 글자를 자모로 풀면 "이어포"까지만 적어도 "이어폰"의 앞부분으로 맞습니다.
const plain = (text: string) => text.toLowerCase().normalize('NFD');

/** 정규식 표에서 낱말만 꺼냅니다: /이어폰|에어팟/ → 이어폰, 에어팟 */
const ALIASES = new Map(
  [...CUISINES, ...PRODUCT_WORDS, ...TOPIC_WORDS].map(([key, words]) => [
    key,
    words.source.replace(/\(\?[!=][^)]*\)|\\s\*?/g, '').split('|').map((w) => w.replace(/[^가-힣a-z]/g, '')).filter((w) => w.length >= 2 || w === '빵' || w === '꽃'),
  ])
);

const placesOf = (p: PositionOption) => (p.places ? [p.groupLabel, ...p.places] : []);

function scorePlace(token: string, position: PositionOption): number {
  let best = 0;
  for (const name of placesOf(position)) {
    if (name.split(' ').some((part) => plain(part).startsWith(plain(token)))) best = Math.max(best, name === token ? 4 : 3);
    else if (token.startsWith(name.toLowerCase()) && PLACE_TAIL.test(token.slice(name.length))) best = Math.max(best, 3);
  }
  return best;
}

function scoreName(token: string, position: PositionOption): number {
  const names = [
    ...position.situationLabel.split(/[\s,()/]+/),
    ...position.keywords.filter((k) => !/^[a-z]+-/.test(k)),
    ...(ALIASES.get(position.categoryKey ?? '') ?? []),
  ].filter((n) => n && !placesOf(position).includes(n));
  const t = plain(token);
  let best = 0;
  for (const name of names) {
    const n = plain(name);
    if (n === t) return 4;
    if (n.startsWith(t)) best = Math.max(best, 3);
    else if (token.length >= 2 && n.includes(t)) best = Math.max(best, 2);
    else if (name.length >= 3 && t.includes(n)) best = Math.max(best, 1);
  }
  if (best > 0 || position.kind === 'restaurant') return best;
  // 묶음 이름(영화·드라마)으로만 맞으면 이름이 직접 맞는 자리보다 뒤에 둡니다.
  return position.groupLabel.split(/[\s,()/·]+/).some((n) => n && plain(n).startsWith(t)) ? 0.5 : 0;
}

/** "성수 미용실": 적은 지역에서 측정한 종류만 그 지역 자리로 바꿔 함께 찾습니다. */
function withRegionalPositions(tokens: string[], positions: PositionOption[]): PositionOption[] {
  const isPlace = (token: string) => positions.some((p) => scorePlace(token, p) > 0);
  if (tokens.every(isPlace)) return positions; // 지역만 적으면 식당을 보여 줍니다.
  const areas = new Map<string, PositionOption>();
  for (const p of positions) {
    const region = p.kind === 'restaurant' ? regionOf(p.slug) : null;
    if (region && !areas.has(region) && tokens.some((t) => scorePlace(t, p) > 0)) areas.set(region, p);
  }
  if (areas.size === 0) return positions;
  return [
    ...positions,
    ...positions.flatMap((p) =>
      (p.regions ?? []).filter((r) => areas.has(r)).map((region): PositionOption => {
        const area = areas.get(region)!;
        const key = p.slug.slice(CATEGORY_SLUG_PREFIX.length);
        return { ...p, slug: `${key}--${region}`, title: `${area.groupLabel} ${p.title}`, groupLabel: area.groupLabel, places: area.places ?? [] };
      })
    ),
  ];
}

function find(tokens: string[], all: PositionOption[], nearby: string): SearchResult {
  const positions = withRegionalPositions(tokens, all);
  // "저녁", "둘이"처럼 어느 자리 이름에도 없는 식사 말은 모든 식당에 맞는 것으로 봅니다.
  const anyFood = new Set(tokens.filter((t) => FOOD.test(t) && !positions.some((p) => scoreName(t, p) > 0)));
  let hits = positions
    .map((position) => {
      let score = 0;
      let place = false;
      for (const token of tokens) {
        const placeScore = scorePlace(token, position);
        const best = Math.max(placeScore, scoreName(token, position), position.kind === 'restaurant' && anyFood.has(token) ? 1 : 0);
        if (best === 0) return null;
        if (placeScore > 0) place = true;
        score += best;
      }
      return { position, score, place };
    })
    .filter((h) => h !== null);

  let needsPlace = false;
  if (!hits.some((h) => h.place)) {
    const eateries = hits.filter((h) => h.position.kind === 'restaurant');
    needsPlace = eateries.length > WITHOUT_PLACE_LIMIT;
    const restaurants = eateries
      .sort((a, b) => b.score - a.score || Number(b.position.groupLabel === nearby) - Number(a.position.groupLabel === nearby))
      .slice(0, WITHOUT_PLACE_LIMIT);
    hits = [...restaurants, ...hits.filter((h) => h.position.kind !== 'restaurant')];
  }
  return { positions: hits.sort((a, b) => b.score - a.score).map((h) => h.position), needsPlace };
}

/** @param nearby 지금 고른 지역. 지역을 안 적으면 이곳을 먼저 보여 줍니다. */
export function searchPositions(query: string, positions: PositionOption[], nearby = ''): SearchResult {
  const tokens = query.toLowerCase().split(/[\s,./!?]+/).map((w) => w.replace(UNFINISHED, '')).filter(Boolean);
  if (tokens.length === 0) return { positions: [], needsPlace: false };
  const found = find(tokens, positions, nearby);
  if (found.positions.length > 0) return found;

  // "성수중식"처럼 붙여 적었으면 지역 이름에서 한 번 끊어 봅니다.
  const names = [...new Set(positions.flatMap(placesOf))].sort((a, b) => b.length - a.length);
  const split = tokens.flatMap((token) => {
    const name = names.find((n) => token.startsWith(n) && token.length > n.length);
    return name ? [name, token.slice(name.length).replace(/^[동구시역](?=.)/, '')] : [token];
  });
  return split.length > tokens.length ? find(split, positions, nearby) : found;
}
