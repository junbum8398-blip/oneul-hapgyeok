/**
 * matcher.ts
 * 사용자의 자유 입력을 실제 데이터가 있는 GenRank 질문(PositionOption)과 연결합니다.
 * - 명확히 연결되면 즉시 matched 반환
 * - "아무거나", "저녁", "밥"처럼 애매하면 한 번만 되묻기(clarify)
 * - 연결할 질문이 없으면 솔직히 없다고 안내하고 비슷한 자리 제안(not_found)
 */

import { matchLiveQuery } from '@/lib/live-matcher';
import type { DomainKind, PositionOption } from '@/types/hr';

export type MatchResult =
  | {
      type: 'matched';
      position: PositionOption;
      reason: string;
    }
  | {
      type: 'clarify';
      question: string;
      options: Array<{ label: string; slug: string }>;
    }
  | {
      type: 'not_found';
      message: string;
      suggestions: PositionOption[];
    };

const AMBIGUOUS_PATTERNS = [
  /^아무거나/,
  /^추천/,
  /^뭐\s*(먹지|먹을까|살까|좋아)/,
  /^저녁$/,
  /^점심$/,
  /^밥$/,
  /^식당$/,
  /^맛집$/,
  /^물건$/,
  /^가전$/,
  /^선물$/,
];

// 데이터에 없는 지역을 적었는지 알아보기 위한 이름들 (데이터에 있는 지역은 자리 목록에서 읽습니다)
const KNOWN_PLACES = [
  '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주',
  '수원', '성남', '분당', '판교', '용인', '고양', '일산', '부천', '안양', '평촌', '안산', '의정부', '하남', '김포', '파주', '송도', '청주', '천안',
  '전주', '여수', '순천', '목포', '포항', '경주', '안동', '창원', '진주', '통영', '거제', '춘천', '강릉', '속초', '원주', '서귀포', '해운대',
  '광안리', '서면', '남포', '홍대', '합정', '망원', '연남', '상수', '신촌', '이대', '이태원', '한남', '용산', '성수', '건대', '왕십리', '잠실',
  '송파', '강남', '역삼', '선릉', '삼성동', '압구정', '청담', '신사동', '가로수길', '서초', '교대', '사당', '여의도', '영등포', '문래', '마곡',
  '명동', '을지로', '종로', '광화문', '익선동', '북촌', '서촌', '혜화', '대학로', '노원', '수유', '동대문', '구로', '신림', '목동', '천호',
];

const PLACE_SUFFIX = /^[가-힣]{2,}(동|구|역|시|군|읍|면|리)$/;
const PARTICLE = /(에서|에|쪽|근처|주변)$/;

const SITUATIONS = [/회식|여럿|단체|모임/, /혼자|혼밥|1인/, /둘이|데이트|커플/];

const RESTAURANT_HINTS = ['밥', '저녁', '점심', '식당', '맛집', '먹을', '먹고', '회식', '혼밥', '데이트', '국밥', '파스타', '고기'];
const PRODUCT_HINTS = ['살까', '사려고', '물건', '가전', '이어폰', '청소기', '노트북', '출퇴근', '휴대용', '선물'];

/** 화면에 보이는 지역 이름(성수동, 강남역, 해운대구)에서 사람들이 줄여 부르는 이름까지 만듭니다. */
function placeNames(pos: PositionOption): string[] {
  const full = pos.groupLabel.toLowerCase().split(' ');
  const short = full.map((n) => n.replace(/(특별시|광역시|특별자치시|특별자치도|동|구|역|시|군|도)$/, ''));
  return [...new Set([...full, ...short, ...(pos.places ?? [])])].filter((n) => n.length >= 2);
}

/** 질문에 적힌 지역 가운데 우리 데이터에 없는 이름을 찾습니다. */
function findUnknownPlace(query: string, supported: string[], checkSuffix: boolean): string | null {
  const words = query.split(/[\s,./!?]+/).filter((w) => !/^(고양이|대구탕|이대로)/.test(w));
  const known = KNOWN_PLACES.find(
    (p) => words.some((w) => w.startsWith(p)) && !supported.some((s) => s.includes(p) || p.includes(s))
  );
  if (known) return known;
  if (!checkSuffix) return null;
  return (
    words
      .map((w) => w.replace(PARTICLE, ''))
      .find((w) => PLACE_SUFFIX.test(w) && !supported.some((s) => w.includes(s))) ?? null
  );
}

function normalize(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function matchUserQuery(
  rawQuery: string,
  positions: PositionOption[],
  preferredKind?: DomainKind | null,
  alreadyClarified = false
): MatchResult {
  const query = normalize(rawQuery);
  if (!query || positions.length === 0) {
    return {
      type: 'not_found',
      message: '찾으시는 자리를 입력해 주시면 현재 데이터가 있는 채용 공고를 연결해 드릴게요.',
      suggestions: positions.slice(0, 3),
    };
  }

  const isLive = positions.some((p) => p.categoryKey);
  if (isLive) {
    const live = matchLiveQuery(query, positions, preferredKind);
    if (live) return live;
  }

  const restaurants = positions.filter((p) => p.kind === 'restaurant');
  const products = positions.filter((p) => p.kind === 'product');

  // 1) 애매한 입력은 1회만 되묻기
  const isAmbiguous = AMBIGUOUS_PATTERNS.some((rx) => rx.test(query));
  if (isAmbiguous && !alreadyClarified) {
    const looksProduct =
      preferredKind === 'product' ||
      (PRODUCT_HINTS.some((h) => query.includes(h)) && !RESTAURANT_HINTS.some((h) => query.includes(h)));

    if (looksProduct && products.length > 0) {
      return {
        type: 'clarify',
        question: '어떤 종류의 물건을 찾으시나요?',
        options: products.slice(0, 3).map((p) => ({
          label: `${p.groupLabel} (${p.situationLabel})`,
          slug: p.slug,
        })),
      };
    }

    if (restaurants.length > 0) {
      return {
        type: 'clarify',
        question: isLive ? '어떤 자리로 볼까요?' : '둘이 가요, 혼자 가요, 아니면 여럿이 가요?',
        options: restaurants.slice(0, 3).map((p) => ({
          label: `${p.situationLabel} · ${p.groupLabel}`,
          slug: p.slug,
        })),
      };
    }
  }

  // 2) 식당은 지역이 먼저입니다. 적은 지역에 데이터가 없으면 다른 동네로 보내지 않고 없다고 말합니다.
  const mentionsProduct =
    (preferredKind === 'product' && !RESTAURANT_HINTS.some((h) => query.includes(h))) ||
    PRODUCT_HINTS.some((h) => query.includes(h)) ||
    products.some((p) => p.keywords.some((k) => k.length >= 3 && query.includes(k.toLowerCase())));
  const mentionsRestaurant = RESTAURANT_HINTS.some((h) => query.includes(h));
  let searchable = positions;

  if (!mentionsProduct) {
    const inPlace = restaurants
      .map((pos) => ({ pos, at: Math.max(...placeNames(pos).map((n) => query.lastIndexOf(n)), -1) }))
      .filter((r) => r.at >= 0);
    const unknown = findUnknownPlace(
      query,
      restaurants.flatMap(placeNames),
      mentionsRestaurant || preferredKind === 'restaurant'
    );
    // "부산 해운대"처럼 넓은 지역만 있고 뒤의 좁은 지역이 없을 때도 없다고 알립니다.
    if (unknown && !inPlace.some((r) => r.at > query.indexOf(unknown))) {
      return {
        type: 'not_found',
        message: `'${unknown}' 지역의 식당 데이터는 아직 없어요. 지금 면접 볼 수 있는 지역은 아래와 같아요.`,
        suggestions: (inPlace.length > 0 ? inPlace.map((r) => r.pos) : restaurants).slice(0, 3),
      };
    }

    if (inPlace.length > 0) {
      const last = Math.max(...inPlace.map((r) => r.at));
      searchable = inPlace.filter((r) => r.at === last).map((r) => r.pos);

      const situation = SITUATIONS.find((rx) => rx.test(query));
      const fits = (p: PositionOption) => situation!.test([p.situationLabel, ...p.keywords].join(' '));
      if (situation && !searchable.some(fits)) {
        const elsewhere = restaurants.filter(fits);
        if (elsewhere.length > 0) {
          const place = searchable[0].groupLabel;
          return {
            type: 'clarify',
            question: `${place}에는 딱 맞는 자리가 아직 없어요. 어느 쪽으로 볼까요?`,
            options: [...searchable.slice(0, 2), ...elsewhere.slice(0, 2)].map((p) => ({
              label: p.title,
              slug: p.slug,
            })),
          };
        }
      }
      if (searchable.length === 1) {
        return { type: 'matched', position: searchable[0], reason: `'${searchable[0].title}' 자리로 연결했어요.` };
      }
    }
  }

  // 3) 키워드 점수 기반 매칭
  const tokens = query.split(/[\s,./!?]+/).filter((t) => t.length >= 1);
  const scored = searchable.map((pos) => {
    let score = 0;
    const haystack = [
      pos.title,
      pos.groupLabel,
      pos.situationLabel,
      pos.questionText,
      ...pos.keywords,
    ]
      .join(' ')
      .toLowerCase();

    for (const kw of pos.keywords) {
      const k = kw.toLowerCase();
      if (query.includes(k)) {
        score += k.length >= 3 ? 4 : 2.5;
      }
    }

    if (query.includes(pos.groupLabel.toLowerCase())) score += 5;
    if (query.includes(pos.situationLabel.toLowerCase())) score += 4;

    for (const tok of tokens) {
      if (tok.length >= 2 && haystack.includes(tok)) {
        score += 1.5;
      }
    }

    if (preferredKind && pos.kind === preferredKind) {
      score += 0.5;
    }

    return { pos, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const best = scored[0];
  const second = scored[1];

  // 확실히 매칭된 경우
  if (best && best.score >= 3.5) {
    // "게임용 노트북", "로봇 청소기"처럼 쓰임새가 데이터와 다르면 몰래 바꾸지 않고 물어봅니다.
    const purpose = query.match(/([가-힣]{2,})용(?=\s|$)|로봇\s*청소기|로봇/);
    const purposeWord = purpose?.[1] ?? purpose?.[0];
    const bestText = [best.pos.title, best.pos.situationLabel, best.pos.questionText, ...best.pos.keywords].join(' ');
    if (best.pos.kind === 'product' && purposeWord && !bestText.includes(purposeWord)) {
      return {
        type: 'clarify',
        question: `'${purpose![0]}'에 딱 맞는 데이터는 아직 없어요. 대신 이 자리로 볼까요?`,
        options: scored
          .filter((s) => s.pos.groupLabel === best.pos.groupLabel)
          .slice(0, 3)
          .map((s) => ({ label: s.pos.title, slug: s.pos.slug })),
      };
    }

    // 식당 키워드만 있고 지역/상황이 모두 모호해서 1위와 2위가 동점이면 1회 되묻기
    if (!alreadyClarified && second && best.score - second.score < 1 && best.score < 6) {
      return {
        type: 'clarify',
        question:
          best.pos.kind === 'restaurant'
            ? '어느 지역·자리로 면접을 볼까요?'
            : '어느 쓰임새에 더 가까우신가요?',
        options: scored.slice(0, 3).map((s) => ({
          label: s.pos.title,
          slug: s.pos.slug,
        })),
      };
    }

    return {
      type: 'matched',
      position: best.pos,
      reason: `'${best.pos.title}' 자리와 가장 잘 맞아요.`,
    };
  }

  // 4) 매칭되는 질문이 없을 때 솔직히 안내하고 비슷한 자리 제안
  const wantsProduct =
    preferredKind === 'product' || PRODUCT_HINTS.some((h) => query.includes(h));
  const wantsRestaurant =
    preferredKind === 'restaurant' || RESTAURANT_HINTS.some((h) => query.includes(h));

  const suggestions = wantsProduct && !wantsRestaurant
    ? products.slice(0, 3)
    : wantsRestaurant && !wantsProduct
      ? restaurants.slice(0, 3)
      : [...restaurants.slice(0, 2), ...products.slice(0, 1)];

  return {
    type: 'not_found',
    message: `"${rawQuery.trim()}"에 딱 맞는 GenRank 질문 데이터가 아직 없어요. 대신 지금 바로 면접 볼 수 있는 비슷한 자리를 골라 보세요.`,
    suggestions: suggestions.length > 0 ? suggestions : positions.slice(0, 3),
  };
}
