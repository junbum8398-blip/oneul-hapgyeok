import { describe, expect, it } from 'vitest';
import { searchPositions } from '@/lib/position-search';
import type { PositionOption } from '@/types/hr';

const base = { questionText: '', recommendedQuestions: [] };
const FOODS = [['places-dining', '맛집 (종류 상관없이)', '맛집'], ['places-dining-chinese', '중식당', '중식당'], ['places-dining-japanese', '일식당', '일식당'], ['places-cafes', '카페 및 베이커리', '카페 및 베이커리']];
const REGIONS: Array<[string, string[]]> = [['부산광역시', ['부산']], ['성동구', ['성동구', '성수', '왕십리']], ['고양시', ['고양', '일산']], ['대구광역시', ['대구']], ['강남구', ['강남']]];
const PRODUCTS = [
  ['products-electronics-audio', '오디오 및 헤드폰', '전자기기 및 가젯'],
  ['products-home-vacuums', '청소기 및 로봇청소기', '홈 및 리빙'],
  ['products-home-coffee-machines', '커피머신', '홈 및 리빙'],
  ['products-pets-cat-food', '고양이 사료 및 간식', '반려동물 용품'],
];
const POSITIONS: PositionOption[] = [
  ...REGIONS.flatMap(([place, places]) =>
    FOODS.map(([key, label, name]): PositionOption => ({
      ...base, slug: `${key}--${place}`, kind: 'restaurant', title: `${place} ${name}`, groupLabel: place, groupId: place,
      situationLabel: label, keywords: [...places, name], places, categoryKey: key,
    }))),
  ...PRODUCTS.map(([key, label, field]): PositionOption => ({
    ...base, slug: `category:${key}`, kind: 'product', title: label, groupLabel: field, groupId: key, situationLabel: label, keywords: [label, key], categoryKey: key,
  })),
  ...[['services-beauty-hair', '미용실', '동네 가게'], ['content-film-hollywood', '할리우드', '영화·드라마'], ['content-film-korean', '한국 영화', '영화·드라마']].map(([key, label, field]): PositionOption => ({
    ...base, slug: `category:${key}`, kind: 'other', title: label, groupLabel: field, groupId: key, situationLabel: label, keywords: [label, key], categoryKey: key,
    ...(key === 'services-beauty-hair' ? { regions: ['성동구', '강남구'] } : {}),
  })),
];
const titles = (q: string, nearby?: string) => searchPositions(q, POSITIONS, nearby).positions.map((p) => p.title);

describe('적는 대로 찾는 검색', () => {
  it('지역과 음식을 함께 적으면 그 자리만 나온다', () => {
    expect(titles('성수 중식')).toEqual(['성동구 중식당']);
    expect(titles('성수동 초밥')).toEqual(['성동구 일식당']);
    expect(titles('성수중식')).toEqual(['성동구 중식당']);
    expect(titles('성수동 둘이 저녁')[0]).toBe('성동구 맛집');
  });

  it('지역만 적으면 그 지역 자리가 모두 나온다', () => {
    expect(titles('성수')).toHaveLength(4);
    expect(titles('강남역에서')).toHaveLength(4);
  });

  it('분류 이름에 없는 흔한 말과, 다 적지 않은 말로도 찾는다', () => {
    expect(titles('이어폰')).toEqual(['오디오 및 헤드폰']);
    expect(titles('이어포')).toEqual(['오디오 및 헤드폰']);
    expect(titles('이어ㅍ')).toEqual(['오디오 및 헤드폰']);
    expect(titles('청소기')).toEqual(['청소기 및 로봇청소기']);
    expect(titles('커피머신')[0]).toBe('커피머신');
  });

  it('지역을 안 적으면 지금 고른 지역을 먼저, 세 곳까지만 보여 준다', () => {
    expect(titles('중식', '강남구')).toHaveLength(3);
    expect(titles('중식', '강남구')[0]).toBe('강남구 중식당');
    expect(searchPositions('중식', POSITIONS).needsPlace).toBe(true);
    expect(searchPositions('성수 중식', POSITIONS).needsPlace).toBe(false);
  });

  it('지역 이름과 앞이 같은 다른 말을 지역으로 보지 않는다', () => {
    expect(titles('고양이')).toEqual(['고양이 사료 및 간식']);
    expect(titles('고양이 사료')).toEqual(['고양이 사료 및 간식']);
  });

  it('그 밖의 종류도 찾고, 지역을 적으면 그 지역 자리로 바꿔 준다', () => {
    expect(titles('영화')).toEqual(['한국 영화', '할리우드']);
    expect(titles('미용실')).toEqual(['미용실']);
    const found = searchPositions('성수 미용실', POSITIONS).positions;
    expect(found.map((p) => [p.title, p.slug])).toEqual([['성동구 미용실', 'services-beauty-hair--성동구']]);
    expect(titles('부산 미용실')).toEqual([]); // 측정하지 않은 지역
  });

  it('없는 것은 없다고 한다', () => {
    expect(titles('우주선')).toEqual([]);
    expect(titles('  ')).toEqual([]);
  });
});
