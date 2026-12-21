import { matchUserQuery } from '@/lib/matcher';
/** 공식 OpenAPI(v2.11.2) 모양의 가짜 응답으로, 키가 있을 때의 흐름을 확인합니다. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as getCandidates } from '@/app/api/candidates/route';
import { POST as postInterview } from '@/app/api/interview/route';
import { loadArea, loadCategory, loadPositions } from '@/lib/page-data';
import { clearGenRankCacheForTest } from '@/lib/genrank-client';
import { extractExcerpts } from '@/lib/excerpt';
import { describeLimit } from '@/lib/genrank-client';
import { answerInterviewQuestion, recommendQuestions } from '@/lib/interview';
import { buildCandidateProfiles } from '@/lib/ranking';
import type { GenRankQuestionHistoryResponse, GenRankQuestionResultsResponse, PositionOption } from '@/types/hr';

const WEEK = '2026-12-20';
const LAST_WEEK = '2026-12-13';
const meta = { api_version: 'v2', language: 'ko', scope: 'national', region_id: null, methodology_version: '4', week_start: WEEK, measured_at: null, generated_at: '' };

const cat = (key: string, name_ko: string, parent_key: string | null, geo_mode = 'country') => ({ key, name_ko, name_en: key, level: 1, geo_mode, parent_key, questions: 3, regional_questions: 0, brands: 5, leaders: [], match: null });
const categories = [
  cat('products-electronics', '전자제품', null),
  cat('electronics-earbuds', '무선 이어폰', 'products-electronics'),
  cat('services-care', '돌봄 서비스', null),
  cat('care-babysitters', '아이 돌봄', 'services-care'),
  cat('places-food', '음식점', null, 'city'),
  cat('food-korean', '한식당', 'places-food', 'city'),
  cat('places-cafes', '카페 및 베이커리', null, 'city'),
  cat('places-study-cafes', '스터디카페 및 독서실', null, 'city'),
  cat('places-theaters', '극장', null, 'city'),
  cat('health-dermatology', '피부과', 'services-care', 'city'),
];
const leaf = (key: string, weeks_measured = 4) => ({ key, published: true, weeks_measured });
const regions = [
  { id: 'r-busan', slug: 'busan', level: 'sido', parent_id: null, name_ko: '부산', name_en: 'Busan', aliases: [], leaves: [leaf('places-theaters'), leaf('health-dermatology')] },
  { id: 'r-haeundae', slug: 'busan-haeundae', level: 'sigungu', parent_id: 'r-busan', name_ko: '해운대구', name_en: 'Haeundae', aliases: [], leaves: [leaf('food-korean'), leaf('places-cafes'), leaf('places-study-cafes'), leaf('places-theaters')] },
];

type Entity = { id: string; name: string; rank: number };
const answer = (model: string, entities: Entity[], text = '', citations: unknown[] = []) => ({
  model_id: model, measured_at: '', week_start: WEEK, route: 'direct', search_location: null, response_text: text,
  entities: entities.map((e) => ({ ...e, slug: e.id, role: 'answer' })), citations, status: 'ok',
});
const E = (id: string, rank: number): Entity => ({ id, name: id, rank });
const sameAnswers: Record<string, Entity[]> = {
  m1: [E('A', 1), E('B', 2), E('C', 3)],
  m2: [E('A', 2), E('B', 3), E('C', 4)],
  m3: [E('A', 3), E('B', 4), E('D', 1)],
};
const resultsFor = (slug: string, week: string = WEEK) => ({
  meta, week_start: week, methodology_version: '4', entities: [],
  question: { id: slug, slug, text: `${slug} 질문 원문`, status: 'active', replaced_by: null, region_id: null, intent: 'best', topic: null, categories: [] },
  models: ['m1', 'm2', 'm3'].map((m) => ({ model_id: m, name: m, provider: '', weight: 1, web_search: true, collection: 'api' })),
  responses: Object.entries(sameAnswers).map(([m, es]) => answer(m, es, es.map((e) => `${e.rank}. ${e.name}: 설명입니다.`).join('\n'))),
  cells_4w: { from_week: null, to_week: null, cells: [] },
});
const historyOf = (weeks: string[]) => ({
  meta, question: { slug: 'x', status: 'active' }, entities: [],
  points: weeks.flatMap((week_start) =>
    Object.entries(sameAnswers).flatMap(([model_id, es]) =>
      es.map((e) => ({ week_start, entity_id: e.id, model_id, mentioned: true, rank: e.rank }))
    )
  ),
});

describe('키가 있을 때 (공식 명세 모양의 가짜 응답)', () => {
  let calls: string[] = [];

  beforeEach(() => {
    calls = [];
    clearGenRankCacheForTest();
    vi.stubEnv('GENRANK_API_KEY', 'test-value');
    vi.stubGlobal('fetch', async (input: string) => {
      const url = new URL(input);
      const path = url.pathname.replace('/api/v2', '');
      calls.push(path + url.search);
      const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
      if (path === '/runs') return ok({ meta, runs: [{ status: 'completed', week_start: WEEK }] });
      if (path === '/regions') return ok({ meta, regions });
      if (path === '/categories') return ok({ meta, total: categories.length, categories });
      if (path === '/categories/electronics-earbuds/questions') {
        const q = (slug: string, intent: string, status = 'active') => ({ id: slug, slug, text: slug, intent, status, region_id: null, weeks_measured: 5, gate: { published: true } });
        return ok({ meta, total: 3, questions: [q('earbuds-old-best', 'best', 'retired'), q('earbuds-compare', 'compare'), q('earbuds-best', 'best')] });
      }
      if (path === '/questions/earbuds-best/results' && (url.searchParams.get('week') ?? WEEK) >= LAST_WEEK) return ok(resultsFor('earbuds-best', url.searchParams.get('week') ?? WEEK));
      if (path === '/questions/food-korean--busan-haeundae/results' && url.searchParams.get('week') === WEEK && url.searchParams.get('region_id') === 'r-haeundae') return ok(resultsFor('food-korean--busan-haeundae'));
      return new Response(JSON.stringify({ error: 'not found', code: 'NOT_FOUND' }), { status: 404 });
    });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const candidates = async (slug: string) =>
    (await getCandidates(new Request(`http://x/api/candidates?slug=${encodeURIComponent(slug)}`))).json();

  it('식당 자리에는 음식점·카페만, 물건 자리에는 물건만 나온다', async () => {
    const { mode, positions } = await loadPositions();
    expect(mode).toBe('live');
    expect(positions.filter((p) => p.kind === 'restaurant').map((p) => p.title)).toEqual(['해운대구 한식당', '해운대구 카페 및 베이커리']);
    expect(positions.filter((p) => p.kind === 'product').map((p) => p.title)).toEqual(['무선 이어폰']);
    expect(calls.filter((c) => c.startsWith('/runs'))).toHaveLength(2); // 전국 1번, 지역 1번
  });

  it('물건은 카테고리에서 살아 있는 추천형 질문을 찾아 명단을 연다', async () => {
    const data = await candidates('category:electronics-earbuds');
    expect(data.mode).toBe('live');
    expect(data.position.slug).toBe('earbuds-best');
    expect(data.position.groupLabel).toBe('무선 이어폰');
    expect(data.candidates.map((c: { rankChange: number }) => c.rankChange)).toEqual([0, 0, 0, 0]);
    expect(data.candidates.map((c: { name: string }) => c.name)).toEqual(['A', 'B', 'C', 'D']);
  });

  it('식당은 주소만으로 지역을 찾아 열고, 면접도 같은 자료를 쓴다', async () => {
    const slug = 'food-korean--busan-haeundae';
    const data = await candidates(slug);
    expect(data.position.groupLabel).toBe('해운대구');
    expect(data.candidates[0].rankChange).toBeNull(); // 지난주 기록이 없으면 변화를 말하지 않음
    expect(data.candidates[0].isNewEntry).toBe(false);
    const res = await postInterview(new Request('http://x', { method: 'POST', body: JSON.stringify({ slug, candidateIds: ['A'], question: '왜 추천받았나요?' }) }));
    expect((await res.json()).answers[0].grounded).toBe(true);
  });

  it('물건 종류를 고르면 실제 질문들을 자리로 보여 준다', async () => {
    const { title, positions } = await loadCategory('electronics-earbuds');
    expect(title).toBe('무선 이어폰');
    expect(positions.map((p) => p.slug)).toEqual(['earbuds-best', 'earbuds-compare']);
    await expect(loadCategory('places-cafes')).rejects.toMatchObject({ status: 404 });
  });

  it('지역을 고르면 그 지역의 식당 자리만 보여 준다', async () => {
    const { title, positions } = await loadArea('busan-haeundae');
    expect(title).toBe('해운대구');
    expect(positions.map((p) => p.slug)).toEqual(['food-korean--busan-haeundae', 'places-cafes--busan-haeundae']);
    await expect(loadArea('seoul-jongno')).rejects.toMatchObject({ status: 404 });
  });

  it('적은 말을 실제 자리로 연결하고, 없는 지역은 없다고 한다', async () => {
    const { positions } = await loadPositions();
    const slug = (q: string) => {
      const r = matchUserQuery(q, positions, 'restaurant');
      return r.type === 'matched' ? r.position.slug : r.type;
    };
    expect(slug('해운대 카페')).toBe('places-cafes--busan-haeundae');
    expect(slug('지하철 노캔 이어폰')).toBe('category:electronics-earbuds');
    expect(slug('홍대 저녁')).toBe('not_found');
    expect(slug('우주선')).toBe('not_found');
  });

  it('측정하지 않은 자리는 GenRank에 묻지 않고, 같은 자리는 다시 부르지 않는다', async () => {
    await candidates('category:electronics-earbuds');
    const used = calls.length;
    await candidates('category:electronics-earbuds');
    expect(calls).toHaveLength(used);
    expect((await candidates('food-pizza--busan-haeundae')).code).toBe('NOT_FOUND');
    expect(calls.some((c) => c.includes('food-pizza'))).toBe(false);
  });

  it('예시 자리는 키가 있어도 예시라고 표시한다', async () => {
    expect((await candidates('dinner-for-two--seongsu')).mode).toBe('demo');
    expect(calls).toHaveLength(0);
  });

  it('두 주의 답이 똑같으면 순위 변화는 모두 0이다', () => {
    const profiles = buildCandidateProfiles(
      resultsFor('x') as unknown as GenRankQuestionResultsResponse,
      historyOf([LAST_WEEK, WEEK]) as unknown as GenRankQuestionHistoryResponse
    );
    expect(profiles.map((p) => [p.name, p.previousRank, p.rankChange])).toEqual([['A', 1, 0], ['B', 2, 0], ['C', 3, 0], ['D', 4, 0]]);
  });

  it('바로 지난주가 아닌 기록은 지난주라고 하지 않는다', () => {
    const profiles = buildCandidateProfiles(
      resultsFor('x') as unknown as GenRankQuestionResultsResponse,
      historyOf(['2026-12-06', WEEK]) as unknown as GenRankQuestionHistoryResponse
    );
    expect(profiles.every((p) => p.rankChange === null && !p.isNewEntry)).toBe(true);
  });
});

describe('실제 답변에서 찾은 문제', () => {
  const names = (...list: string[]) => list.map((name) => ({ id: name, name }));
  const asAnswer = (entities: Entity[], text: string, week = WEEK) =>
    ({ ...resultsFor('x', week), responses: [answer('m1', entities, text)] }) as unknown as GenRankQuestionResultsResponse;

  it('제목 아래 여러 줄로 적은 설명을 다음 지원자 전까지만 가져온다', () => {
    const text = '추천은 가게A와 가게B입니다.\n\n## 1. **가게A**\n- **대표 메뉴**: 국수\n- 주차 가능\n\n## 2. **가게B**\n- 피자';
    const got = extractExcerpts(text, names('가게A', '가게B'));
    expect(got.get('가게A')).toBe('대표 메뉴: 국수. 주차 가능.');
    expect(got.get('가게B')).toBe('피자.');
  });

  it('목록에 없는 다른 가게 얘기를 끌어오지 않는다', () => {
    const text = '- **모아 강남**: 솥밥집입니다.\n- **이름 없는 집**: 1인 쌈밥을 1만 원에 팝니다.\n\n모아 강남 근처의 다른 집은 웨이팅이 깁니다.';
    expect(extractExcerpts(text, names('모아 강남')).get('모아 강남')).toBe('솥밥집입니다.');
  });

  it('두 곳을 묶어 말한 줄은 누구 얘기인지 몰라 쓰지 않는다', () => {
    const text = '* **밀양국밥 / 극동국밥**\n  * **대표 메뉴:** 순대국밥\n* **해목 (해운대점)**\n  * **대표 메뉴:** 장어덮밥';
    const got = extractExcerpts(text, names('밀양국밥', '극동국밥', '해목 해운대점'));
    expect([...got.keys()]).toEqual(['해목 해운대점']);
  });

  it('표에서 자기 줄만 읽고, 각주와 기호를 지운다', () => {
    const text = '| 맛집 | 대표 메뉴 | 가격대 |\n|---|---|---|\n| 가게A | 국수[1] | 9,000원 |\n| 가게B | 피자 | 2만 원 |\n\n- **가게A** — 조용해요. ([a.com](https://a.com/x))';
    expect(extractExcerpts(text, names('가게A', '가게B')).get('가게A')).toBe('대표 메뉴: 국수. 가격대: 9,000원. 조용해요.');
  });

  it('지난주 순위는 그 주 답변 전체로 매긴다', () => {
    const last = asAnswer([...Array(12)].map((_, i) => E(`P${i}`, i + 1)).concat(E('A', 13)), '', LAST_WEEK);
    const [a] = buildCandidateProfiles(asAnswer([E('A', 1)], ''), null, 10, [last]);
    expect([a.previousRank, a.rankChange, a.isNewEntry]).toEqual([13, 12, false]);
  });

  it('모든 AI가 추천하지 않았으면 만장일치라고 하지 않는다', () => {
    const profiles = buildCandidateProfiles(resultsFor('x') as unknown as GenRankQuestionResultsResponse, null);
    expect(profiles[0].personaTag).toBe('만장일치 에이스');
    const partial = resultsFor('x');
    partial.responses = partial.responses.slice(0, 2);
    expect(buildCandidateProfiles(partial as unknown as GenRankQuestionResultsResponse, null)[0].personaTag).toBe('최다 추천 에이스');
  });

  it('답할 수 있는 질문만 추천하고, 표의 내용은 말로 바꿔 답한다', async () => {
    const [a] = buildCandidateProfiles(asAnswer([E('가게A', 1)], '| 맛집 | 대표 메뉴 |\n|---|---|\n| 가게A | 국수 |'), null);
    const questions = recommendQuestions([a], 'restaurant');
    expect(questions).toEqual([{ question: '대표 메뉴가 뭔가요?', answerable: 1 }]);
    expect((await answerInterviewQuestion([a], questions[0].question))[0].answer).toContain('대표 메뉴는 국수입니다.');
  });

  it('하루·한 달 한도는 초가 아니라 언제 다시 되는지로 알려 준다', () => {
    expect(describeLimit('RATE_LIMITED', 23)).toContain('23초');
    expect(describeLimit('QUOTA_EXCEEDED', 40000)).toContain('내일');
    expect(describeLimit('QUOTA_EXCEEDED', 900000)).toContain('다음 달');
  });
});
