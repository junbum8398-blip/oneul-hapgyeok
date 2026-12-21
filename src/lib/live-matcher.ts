import type { MatchResult } from '@/lib/matcher';
import type { DomainKind, PositionOption } from '@/types/hr';

/** 실제 데이터의 자리(지역 × 음식 종류, 물건 종류)에 자유 입력을 연결합니다. */

export const FOOD = /밥|저녁|점심|아침|식당|맛집|먹|회식|데이트|모임|둘이|혼자|여럿|커플|단체|상견례|고기|회|술|와인|맥주|안주|빵|커피(?!머신)/;

export const CUISINES: Array<[key: string, words: RegExp]> = [
  ['places-cafes', /카페|커피(?!머신)|디저트|베이커리|빵|케이크/],
  ['places-dining-korean', /한식|한정식|백반|찌개|국밥|갈비|보쌈|쌈밥/],
  ['places-dining-japanese', /일식|초밥|스시|라멘|돈카츠|돈까스|우동|이자카야|사시미/],
  ['places-dining-chinese', /중식|중국집|짜장|짬뽕|탕수육|마라|딤섬/],
  ['places-dining-western', /양식|파스타|피자|스테이크|이탈리안|리조또|브런치/],
];

/** 분류 이름에는 없지만 사람들이 흔히 쓰는 말 */
export const PRODUCT_WORDS: Array<[key: string, words: RegExp]> = [
  ['products-electronics-audio', /이어폰|에어팟|버즈|헤드셋|노캔|노이즈\s*캔슬링/],
  ['products-electronics-computers', /랩탑|맥북|데스크탑|(^|\s)pc/],
  ['products-electronics-phones', /휴대폰$|핸드폰|아이폰|갤럭시\s*s|아이패드/],
  ['products-electronics-tvs', /티비|텔레비전|모니터/],
  ['products-electronics-wearables', /워치/],
  ['products-home-appliances-major', /냉장고|세탁기|건조기|식기세척기/],
  ['products-home-appliances-small', /에어프라이어|밥솥|전자레인지|믹서기|토스터/],
  ['products-home-air', /에어컨|선풍기|가습기|제습기|히터|서큘레이터/],
  ['products-home-mattresses', /침대/],
  ['products-home-bedding', /이불|베개|수건/],
  ['products-home-cookware', /프라이팬|후라이팬|냄비/],
  ['products-home-tableware', /텀블러|그릇|머그/],
  ['products-home-furniture', /소파|책상|의자|책장/],
  ['products-fashion-shoes', /운동화|구두/],
  ['products-fashion-bags', /가방/],
  ['products-beauty-suncare', /선크림|썬크림/],
  ['products-beauty-haircare', /샴푸|트리트먼트/],
  ['products-beauty-oral', /칫솔|치약/],
  ['products-beauty-devices', /드라이기|고데기/],
  ['products-beauty-grooming', /면도기/],
];

/** 여러 분류에 두루 쓰여 이것만으로는 무엇인지 알 수 없는 말 */
const GENERIC = new Set(
  ('및 용품 제품 기기 장비 기구 관리 케어 가전 의류 브랜드 선물용 택배 주문 먹거리 대형 소형 가정용 반려동물 베이비 남성 여성용품 ' +
    '건강 야외 일본 정리용품 패션 스포츠 간식 베이직 팀 하드웨어 소품 홈 교육용 유아 유아동 음료 먹거리').split(' ')
);

const titleTerms = (title: string) => title.split(/[\s,()/]+/).filter((t) => t && !GENERIC.has(t));

function findProduct(query: string, products: PositionOption[]): PositionOption | null {
  const words = query.split(/[\s,./!?]+/).filter(Boolean);
  const joined = words.join('');
  const last = words[words.length - 1] ?? '';
  let best: PositionOption | null = null;
  let bestScore = 0;
  for (const p of products) {
    let score = 0;
    for (const raw of titleTerms(p.title)) {
      const t = raw.toLowerCase();
      // 짧은 말일수록 엉뚱한 단어 속에서 걸리기 쉬워 더 엄격하게 봅니다.
      const hit = t.length >= 3 ? joined.includes(t) : t.length === 2 ? words.some((w) => w.includes(t)) : words.includes(t);
      // "캠핑 의자", "스마트폰 연동 청소기"처럼 찾는 물건은 맨 뒤에 옵니다.
      if (hit) score += t.length + (last.includes(t) || t.includes(last) ? 4 : 0);
    }
    const alias = PRODUCT_WORDS.find(([key]) => key === p.categoryKey)?.[1];
    if (alias?.test(query)) score += alias.test(last) ? 8 : 4;
    if (score > bestScore) [best, bestScore] = [p, score];
  }
  return best;
}

const toOptions = (list: PositionOption[]) => list.slice(0, 3).map((p) => ({ label: p.title, slug: p.slug }));

/** 연결하지 못하면 null. 그 뒤(없는 지역 안내, 되묻기)는 matcher.ts 가 이어서 처리합니다. */
export function matchLiveQuery(
  query: string,
  positions: PositionOption[],
  preferredKind?: DomainKind | null
): MatchResult | null {
  const restaurants = positions.filter((p) => p.kind === 'restaurant');
  const words = query.split(/[\s,./!?]+/).filter(Boolean);

  // "부산 해운대"는 뒤에 적은 더 좁은 지역을 따릅니다.
  let regions: string[] = [];
  let regionName = '';
  let end = 0;
  for (const p of restaurants) {
    for (const name of p.places ?? []) {
      const n = name.toLowerCase();
      if (n.includes(' ') ? !query.includes(n) : !words.some((w) => w.startsWith(n))) continue;
      const e = query.lastIndexOf(n) + n.length;
      if (e < end || (e === end && n.length < regionName.length)) continue;
      // 이름이 똑같은 지역(평택 고덕, 강동 고덕)은 모두 기억해 두었다가 물어봅니다.
      if (e === end && n === regionName) regions = [...new Set([...regions, p.groupId])];
      else [regions, regionName, end] = [[p.groupId], n, e];
    }
  }
  const region = regions[0] ?? null;

  const cuisine = CUISINES.find(([, rx]) => rx.test(query))?.[0];
  const isFood = cuisine !== undefined || FOOD.test(query);
  const product = findProduct(query, positions.filter((p) => p.kind === 'product'));

  if (product && !(isFood && (region || preferredKind === 'restaurant'))) {
    return { type: 'matched', position: product, reason: `'${product.title}' 자리로 연결했어요.` };
  }

  if (region) {
    if (regions.length > 1) {
      const wanted = restaurants.filter((p) => regions.includes(p.groupId) && p.categoryKey === (cuisine ?? 'places-dining'));
      if (wanted.length > 1) return { type: 'clarify', question: '어느 쪽 지역인가요?', options: toOptions(wanted) };
    }
    const here = restaurants.filter((p) => p.groupId === region);
    const target = here.find((p) => p.categoryKey === (cuisine ?? 'places-dining'));
    const onlyPlace = words.every((w) => w.startsWith(regionName) || (here[0].places ?? []).some((n) => w.startsWith(n)));
    if (target && (isFood || onlyPlace)) {
      return { type: 'matched', position: target, reason: `'${target.title}' 자리로 연결했어요.` };
    }
    return {
      type: 'clarify',
      question: `${here[0].groupLabel}에는 딱 맞는 자리가 아직 없어요. 대신 이 중에서 볼까요?`,
      options: toOptions(here),
    };
  }

  if (cuisine && words.length === 1) {
    const list = restaurants.filter((p) => p.categoryKey === cuisine);
    if (list.length > 0) return { type: 'clarify', question: '어느 지역에서 찾으세요?', options: toOptions(list) };
  }
  return null;
}
