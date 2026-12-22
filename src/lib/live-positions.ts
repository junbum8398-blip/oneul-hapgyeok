/**
 * live-positions.ts
 * GenRank의 실제 분류(카테고리·지역)를 "뽑을 자리"로 바꿉니다. (네트워크 호출 없는 순수 함수)
 *
 * GenRank 카테고리는 뿌리 이름으로 분야를 구분합니다. 예) products-beauty, places-cafes, services-care
 * - 물건: 뿌리가 products 인 카테고리
 * - 식당: 지역에서 측정한 항목 중 음식점·카페 카테고리에 속하는 것만
 * - 그 밖에: topics.ts 에 묶어 둔 종류 (영화, 놀러 갈 곳, 동네 가게 …)
 */

import { topicOf, TOPICS } from '@/lib/topics';
import type {
  GenRankCategory,
  GenRankCategoryQuestion,
  GenRankRegion,
  PositionOption,
} from '@/types/hr';

/** 물건은 질문 주소가 아니라 카테고리로 먼저 고르므로, 진짜 질문 주소와 구분되는 표시를 붙입니다. */
export const CATEGORY_SLUG_PREFIX = 'category:';

const RESTAURANT_QUESTIONS = ['대표 메뉴가 뭔가요?', '가격대는 어떤가요?', '예약이나 웨이팅은 어떤가요?'];
const CAFE_QUESTIONS = ['대표 메뉴가 뭔가요?', '분위기는 어떤가요?', '가격대는 어떤가요?'];
const PRODUCT_QUESTIONS = ['단점이 뭔가요?', '가격대는 어떤가요?', '어떤 사람에게 맞나요?'];

const EATERY_KEY =
  /(^|-)(restaurants?|cafes?|coffee|bakery|bakeries|dining|eatery|eateries|bbq|brunch|dessert|desserts|izakaya|noodles?|pubs?|bars?)(-|$)/;
const EATERY_NAME = /음식점|식당|맛집|레스토랑|카페|베이커리|한식|중식|일식|양식|고깃집|횟집|국밥|브런치|디저트|술집|이자카야|뷔페/;
/** 이름에 '카페'가 있어도 먹으러 가는 곳이 아닌 분류 */
const NOT_EATERY = /(^|-)study(-|$)|스터디|독서실|보드게임|만화|키즈|PC방/i;
const NON_PLACE_ROOT = /^(products?|software|content|orgs|events)(-|$)/;

type CategoryIndex = Map<string, GenRankCategory>;

export function indexCategories(categories: GenRankCategory[]): CategoryIndex {
  return new Map(categories.map((c) => [c.key, c]));
}

function categoryChain(key: string, index: CategoryIndex): GenRankCategory[] {
  const chain: GenRankCategory[] = [];
  const seen = new Set<string>();
  let current = index.get(key);
  while (current && !seen.has(current.key)) {
    seen.add(current.key);
    chain.push(current);
    current = current.parent_key ? index.get(current.parent_key) : undefined;
  }
  return chain;
}

export function isEateryLeaf(key: string, index: CategoryIndex): boolean {
  const chain = categoryChain(key, index);
  if ([key, ...chain.map((c) => c.key)].some((k) => NON_PLACE_ROOT.test(k))) return false;
  if (NOT_EATERY.test(key) || NOT_EATERY.test(index.get(key)?.name_ko ?? '')) return false;
  if (EATERY_KEY.test(key)) return true;
  return chain.some((c) => EATERY_KEY.test(c.key) || EATERY_NAME.test(c.name_ko ?? ''));
}

export function isProductCategory(key: string, index: CategoryIndex): boolean {
  return [key, ...categoryChain(key, index).map((c) => c.key)].some((k) => /^products?(-|$)/.test(k));
}

/** 지역이 없는 자리로 고를 수 있는 종류 (물건과 그 밖의 종류) */
export function isPickableCategory(key: string, index: CategoryIndex): boolean {
  return isProductCategory(key, index) || topicOf(key) !== null;
}

function regionLabels(regions: GenRankRegion[]): Map<string, string> {
  const byId = new Map(regions.map((r) => [r.id, r]));
  const count = new Map<string, number>();
  for (const r of regions) count.set(r.name_ko, (count.get(r.name_ko) ?? 0) + 1);
  return new Map(
    regions.map((r) => {
      const parent = r.parent_id ? byId.get(r.parent_id) : undefined;
      const duplicated = (count.get(r.name_ko) ?? 0) > 1; // 예: 여러 도시에 있는 '중구'
      return [r.id, duplicated && parent ? `${parent.name_ko} ${r.name_ko}` : r.name_ko];
    })
  );
}

export function buildRegionalPosition(
  leafKey: string,
  region: GenRankRegion,
  regions: GenRankRegion[],
  index: CategoryIndex
): PositionOption {
  const place = regionLabels(regions).get(region.id) ?? region.name_ko;
  const name = index.get(leafKey)?.name_ko ?? '맛집';
  const category = name === '식당' ? '맛집 (종류 상관없이)' : name;
  const topic = isEateryLeaf(leafKey, index) ? null : topicOf(leafKey);
  const isCafe = /(^|-)(cafes?|coffee|bakery|bakeries|desserts?)(-|$)/.test(leafKey) || /카페|베이커리|디저트/.test(category);
  return {
    slug: `${leafKey}--${region.slug}`,
    kind: topic ? 'other' : 'restaurant',
    title: `${place} ${name === '식당' ? '맛집' : name}`,
    groupLabel: place,
    groupId: region.id,
    situationLabel: category,
    questionText: `${place}에서 AI가 추천한 ${name}`,
    keywords: [region.name_ko, ...region.aliases, name],
    categoryKey: leafKey,
    places: [...new Set([region.name_ko, ...region.aliases])].filter((n) => n.length >= 2),
    published: region.leaves.find((l) => l.key === leafKey)?.published ?? true,
    recommendedQuestions: topic ? topic.questions : isCafe ? CAFE_QUESTIONS : RESTAURANT_QUESTIONS,
  };
}

/** 지역 없이 고르는 자리 (물건, 영화, 앱 …) */
export function buildCategoryPosition(slug: string, categoryKey: string, index: CategoryIndex): PositionOption {
  const chain = categoryChain(categoryKey, index);
  const category = chain[0];
  const label = category?.name_ko ?? category?.name_en ?? '추천 물건';
  // 가장 위 분류(예: 뷰티 및 퍼스널케어)를 종류로, 고른 카테고리를 쓰임새로 보여 줍니다.
  const topic = isProductCategory(categoryKey, index) ? null : topicOf(categoryKey);
  const field = [...chain].reverse().find((c) => /^products?-/.test(c.key)) ?? category;
  return {
    slug,
    kind: topic ? 'other' : 'product',
    title: label,
    groupLabel: topic?.label ?? field?.name_ko ?? field?.name_en ?? label,
    groupId: categoryKey,
    situationLabel: label,
    questionText: `AI가 추천한 ${label}`,
    keywords: [label, ...(category ? [category.name_en, category.key] : [])],
    recommendedQuestions: topic?.questions ?? PRODUCT_QUESTIONS,
    ...(category ? { categoryKey: category.key } : {}),
    ...(!topic && field ? { groupKey: field.key } : {}),
  };
}

/** 자주 사는 분야부터 보여 줍니다. 목록에 없는 분야는 뒤에 둡니다. */
const FIELDS = ['electronics', 'home', 'beauty', 'fashion', 'food', 'health', 'sports', 'baby', 'pets', 'office'];
const fieldOrder = (key: string) => {
  const at = FIELDS.indexOf(key.split('-')[1]);
  return at < 0 ? FIELDS.length : at;
};

const leafOrder = (key: string) => (key === 'places-dining' ? 0 : /cafe/.test(key) ? 2 : 1);

export function buildLivePositions(regions: GenRankRegion[], categories: GenRankCategory[]): PositionOption[] {
  const index = indexCategories(categories);

  const restaurants = regions
    .map((region) => ({
      region,
      leaves: region.leaves.filter((l) => l.weeks_measured > 0 && isEateryLeaf(l.key, index)),
    }))
    .filter((r) => r.leaves.length > 0)
    .sort((a, b) => b.leaves.length - a.leaves.length)
    .flatMap(({ region, leaves }) =>
      // 종류를 안 가린 맛집을 맨 앞에, 카페는 맨 뒤에
      [...leaves].sort((a, b) => leafOrder(a.key) - leafOrder(b.key)).map((l) => buildRegionalPosition(l.key, region, regions, index)));

  const parents = new Set(categories.map((c) => c.parent_key).filter(Boolean));
  const products = categories
    .filter((c) => c.questions > 0 && !parents.has(c.key) && isProductCategory(c.key, index))
    .sort((a, b) => fieldOrder(a.key) - fieldOrder(b.key))
    .map((c) => buildCategoryPosition(`${CATEGORY_SLUG_PREFIX}${c.key}`, c.key, index));

  const measuredIn = new Map<string, string[]>();
  for (const region of regions) {
    for (const l of region.leaves) if (l.weeks_measured > 0) measuredIn.set(l.key, [...(measuredIn.get(l.key) ?? []), region.slug]);
  }
  const topicOrder = (key: string) => TOPICS.indexOf(topicOf(key)!);
  const others = categories
    .filter((c) => c.questions > 0 && !parents.has(c.key) && topicOf(c.key) && !isEateryLeaf(c.key, index))
    .sort((a, b) => topicOrder(a.key) - topicOrder(b.key))
    .map((c): PositionOption => {
      const measured = measuredIn.get(c.key);
      // 목록에서 쓰지 않는 추천 질문은 빼서 첫 화면을 가볍게 합니다.
      return { ...buildCategoryPosition(`${CATEGORY_SLUG_PREFIX}${c.key}`, c.key, index), recommendedQuestions: [], ...(measured ? { regions: measured } : {}) };
    });

  return [...restaurants, ...products, ...others];
}

const usableQuestions = (questions: GenRankCategoryQuestion[]) =>
  questions.filter((q) => q.status === 'active' && !q.region_id && q.weeks_measured > 0);

const questionScore = (q: GenRankCategoryQuestion) =>
  (q.intent === 'best' ? 1000 : 0) + (q.gate?.published ? 500 : 0) + Math.min(q.weeks_measured, 400);

const byScore = (a: GenRankCategoryQuestion, b: GenRankCategoryQuestion) =>
  questionScore(b) - questionScore(a) || a.slug.localeCompare(b.slug);

/** 카테고리의 여러 질문 중 면접에 쓸 하나를 고릅니다: 추천형 질문 → 오래 측정한 질문 순. */
export function pickCategoryQuestion(questions: GenRankCategoryQuestion[]): GenRankCategoryQuestion | null {
  return usableQuestions(questions).sort(byScore)[0] ?? null;
}

/** "흡입력 좋은 무선청소기 추천해 줘" → "흡입력 좋은 무선청소기" */
export function shortenQuestion(text: string): string {
  const short = text
    .trim()
    .replace(/[?？.!]+$/, '')
    .replace(/\s*(좀\s*)?(추천\s*(해|좀)?\s*(줘|주세요|줄래)?|알려\s*(줘|주세요)|뭐야|뭐예요|뭐가\s*(있어|좋아|좋을까|쓸\s*만해)|뭐\s*있어|뭐\s*있을까|어디야|어디가\s*좋아|어디인가요|무엇인가요)$/, '')
    .replace(/(은|는)$/, '')
    .replace(/\s*(괜찮은|좋은)\s*거$/, '')
    .trim();
  return short.length >= 2 ? short : text;
}

/**
 * 한 카테고리 안에는 로봇·무선·침구 청소기처럼 전혀 다른 물건이 섞여 있습니다.
 * 아무거나 하나 고르지 않고, 무엇을 찾는지 사용자가 고르게 자리로 바꿔 줍니다.
 */
export function buildQuestionPositions(
  questions: GenRankCategoryQuestion[],
  categoryKey: string,
  index: CategoryIndex
): PositionOption[] {
  const usable = usableQuestions(questions).sort(byScore);
  // "어느 브랜드가 좋아?"의 답은 물건이 아니라 회사라서, 다른 질문이 있으면 뺍니다.
  const items = usable.filter((q) => !/브랜드|회사|업체|제조사/.test(q.text));
  return (items.length > 0 ? items : usable).map((q) => withQuestion(buildCategoryPosition(q.slug, categoryKey, index), q.text, q.gate?.published));
}

/** 물건 자리에 실제 질문을 입힙니다. */
export function withQuestion(position: PositionOption, questionText: string, published?: boolean): PositionOption {
  const label = shortenQuestion(questionText);
  return {
    ...position,
    title: label,
    groupLabel: position.title,
    situationLabel: label,
    questionText,
    ...(published === undefined ? {} : { published }),
  };
}
