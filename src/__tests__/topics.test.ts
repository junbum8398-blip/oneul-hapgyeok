import { describe, expect, it } from 'vitest';
import { buildExternalActionLinks } from '@/lib/links';
import { shortenQuestion } from '@/lib/live-positions';
import { genRankBrandUrl, genRankCategoryUrl, genRankRegionUrl, genRankUrl } from '@/lib/source-text';
import { topicOf } from '@/lib/topics';

describe('그 밖의 종류', () => {
  it('분류를 사람들이 찾는 묶음으로 바꾼다', () => {
    expect(topicOf('content-film-korean')?.label).toBe('영화·드라마');
    expect(topicOf('places-travel-beaches')?.label).toBe('놀러 갈 곳');
    expect(topicOf('services-beauty-hair')?.label).toBe('동네 가게');
  });

  it('뽑는 자리가 아닌 분류와 식당은 넣지 않는다', () => {
    for (const key of ['people-politicians', 'digital-assets-crypto', 'animals-dogs', 'concepts-languages', 'places-dining-korean', 'places-cafes', undefined]) {
      expect(topicOf(key)).toBeNull();
    }
  });

  it('병원, 법률, 금융에는 안내가 붙는다', () => {
    for (const key of ['services-health-dental', 'services-legal-divorce', 'services-financial-loans']) expect(topicOf(key)?.caution).toBeTruthy();
  });

  it('묻는 말로 끝나는 이름을 다듬는다', () => {
    expect(shortenQuestion('천만 관객 넘은 한국 영화 뭐 있어?')).toBe('천만 관객 넘은 한국 영화');
    expect(shortenQuestion('야경 예쁜 명소 어디야?')).toBe('야경 예쁜 명소');
  });

  it('데이터가 나온 GenRank.com 페이지로 잇는다', () => {
    expect(genRankUrl({ questionSlug: 'places-dining--seoul-seongdong' })).toBe('https://www.genrank.com/ko-kr/q/places-dining--seoul-seongdong');
    expect(genRankRegionUrl('places-dining--seoul-seongdong')).toBe('https://www.genrank.com/ko-kr/c/places-dining/r/seoul-seongdong');
    expect(genRankRegionUrl('film-korean-best-general')).toBeNull();
    expect(genRankCategoryUrl('places-dining')).toBe('https://www.genrank.com/ko-kr/c/places-dining');
    expect(genRankUrl({ questionSlug: 'film-korean-best-general' })).toBe('https://www.genrank.com/ko-kr/q/film-korean-best-general');
    expect(genRankUrl({ questionSlug: 'category:products-home', categoryKey: 'products-home' })).toBe('https://www.genrank.com/ko-kr/c/products-home');
    expect(genRankBrandUrl('고우성수-seoul-seongdong')).toContain('/ko-kr/e/');
  });

  it('종류에 맞는 다음 링크를 준다', () => {
    const film = buildExternalActionLinks('other', '기생충', '영화·드라마', { positionSlug: 'best-korean-film', categoryKey: 'content-film-korean' });
    expect(film[0].href).toContain('youtube.com');
    const hair = buildExternalActionLinks('other', '가게', '성동구', { positionSlug: 'services-beauty-hair--seoul-seongdong', categoryKey: 'services-beauty-hair' });
    expect(hair[0].href).toContain('map.naver.com');
  });
});
