import { describe, expect, it } from 'vitest';
import { DEMO_POSITIONS } from '@/lib/demo-data';
import { matchUserQuery } from '@/lib/matcher';

describe('matcher.ts - 질문 연결, 1회 되묻기, 없는 자리 안내', () => {
  it('명확한 식당 입력을 해당 자리로 바로 연결한다', () => {
    const result = matchUserQuery('성수동 둘이 파스타 저녁', DEMO_POSITIONS, 'restaurant');
    expect(result.type).toBe('matched');
    if (result.type === 'matched') {
      expect(result.position.slug).toBe('dinner-for-two--seongsu');
    }
  });

  it('명확한 물건 입력을 해당 자리로 바로 연결한다', () => {
    const result = matchUserQuery('지하철 노이즈캔슬링 이어폰', DEMO_POSITIONS, 'product');
    expect(result.type).toBe('matched');
    if (result.type === 'matched') {
      expect(result.position.slug).toBe('wireless-earbuds-commute');
    }
  });

  it('"아무거나"처럼 애매한 입력에는 한 번만 되묻는다', () => {
    const result = matchUserQuery('아무거나', DEMO_POSITIONS, 'restaurant', false);
    expect(result.type).toBe('clarify');
    if (result.type === 'clarify') {
      expect(result.options.length).toBeGreaterThan(0);
    }
  });

  it('데이터가 없는 자리를 입력하면 솔직히 안내하고 비슷한 자리를 제안한다', () => {
    const result = matchUserQuery('제주도 우주선 캠핑카 대여', DEMO_POSITIONS, null);
    expect(result.type).toBe('not_found');
    if (result.type === 'not_found') {
      expect(result.message).toContain('아직 없어요');
      expect(result.suggestions.length).toBeGreaterThan(0);
    }
  });

  it('데이터가 없는 지역은 다른 동네로 보내지 않는다', () => {
    for (const q of ['부산 해운대 맛집', '홍대 저녁', '제주도 맛집', '화양동에서 혼밥']) {
      expect(matchUserQuery(q, DEMO_POSITIONS, 'restaurant').type, q).toBe('not_found');
    }
    const ok = matchUserQuery('서울 성수에서 저녁', DEMO_POSITIONS, 'restaurant');
    expect(ok.type === 'matched' && ok.position.groupLabel).toBe('성수동');
  });

  it('지역은 있지만 자리가 다르거나, 쓰임새가 다르면 물어본다', () => {
    expect(matchUserQuery('강남 회식', DEMO_POSITIONS, 'restaurant').type).toBe('clarify');
    expect(matchUserQuery('러닝용 이어폰', DEMO_POSITIONS, 'product').type).toBe('clarify');
    expect(matchUserQuery('게임용 노트북', DEMO_POSITIONS, 'restaurant').type).toBe('clarify');
    expect(matchUserQuery('고양이 사료', DEMO_POSITIONS, 'restaurant').type).toBe('not_found');
  });
});
