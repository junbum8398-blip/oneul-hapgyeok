/**
 * question-source.ts (서버 전용)
 * 자리 하나에 필요한 답변·주간 기록·자리 정보를 한 번에 가져옵니다.
 * 명단과 면접이 항상 같은 자료를 보도록 두 API가 이 함수를 함께 씁니다.
 */

import { buildDemoQuestionHistory, buildDemoQuestionResults, DEMO_POSITIONS } from '@/lib/demo-data';
import {
  GenRankApiError,
  getLiveCategories,
  getLiveCategoryQuestions,
  getPastQuestionResults,
  getLiveQuestionResults,
  getLiveRegions,
  hasGenRankApiKey,
} from '@/lib/genrank-client';
import {
  buildCategoryPosition,
  buildRegionalPosition,
  CATEGORY_SLUG_PREFIX,
  indexCategories,
  isEateryLeaf,
  isPickableCategory,
  pickCategoryQuestion,
  withQuestion,
} from '@/lib/live-positions';
import { buildCandidateProfiles } from '@/lib/ranking';
import { topicOf } from '@/lib/topics';
import type {
  CandidateProfile,
  GenRankQuestionHistoryResponse,
  GenRankQuestionResultsResponse,
  PositionOption,
} from '@/types/hr';

export interface QuestionSource {
  mode: 'live' | 'demo';
  position: PositionOption;
  results: GenRankQuestionResultsResponse;
  history: GenRankQuestionHistoryResponse | null;
  /** 지난 주차들의 답변 전체 (실제 데이터일 때) */
  pastResults: GenRankQuestionResultsResponse[];
  stale: boolean;
  staleAt: string | null;
}

const notFound = () =>
  new GenRankApiError('이 자리의 지원자 자료를 찾을 수 없습니다. 다른 자리를 골라 주세요.', 404, 'NOT_FOUND');

export async function loadQuestionSource(slug: string): Promise<QuestionSource> {
  // 예시 자리는 키가 있어도 예시로만 답합니다 (체험용 기록, 장애 때 보여 주는 예시 자리).
  const demoPosition = DEMO_POSITIONS.find((p) => p.slug === slug);
  const demoResults = buildDemoQuestionResults(slug);
  if (demoPosition && demoResults) {
    return {
      mode: 'demo',
      position: demoPosition,
      results: demoResults,
      history: buildDemoQuestionHistory(slug),
      pastResults: [],
      stale: false,
      staleAt: null,
    };
  }
  if (!hasGenRankApiKey() || !/^[\w:-]{2,120}$/.test(slug)) throw notFound();

  const categories = (await getLiveCategories()).data.categories;
  const index = indexCategories(categories);

  let questionSlug = slug;
  let regionId: string | null = null;
  let categoryKey = '';
  let position: PositionOption | null = null;

  if (slug.startsWith(CATEGORY_SLUG_PREFIX)) {
    categoryKey = slug.slice(CATEGORY_SLUG_PREFIX.length);
    if (!isPickableCategory(categoryKey, index) || !index.has(categoryKey)) throw notFound();
    const question = pickCategoryQuestion((await getLiveCategoryQuestions(categoryKey)).data.questions);
    if (!question) throw notFound();
    questionSlug = question.slug;
  } else if (slug.includes('--')) {
    const regions = (await getLiveRegions()).data.regions;
    const cut = slug.lastIndexOf('--');
    const region = regions.find((r) => r.slug === slug.slice(cut + 2));
    // 실제로 측정한 자리만 조회해, 아무 주소나 넣어 호출 한도를 쓰지 못하게 합니다.
    const leafKey = slug.slice(0, cut);
    if (!region?.leaves.some((l) => l.key === leafKey) || !(isEateryLeaf(leafKey, index) || topicOf(leafKey))) throw notFound();
    regionId = region.id;
    position = buildRegionalPosition(leafKey, region, regions, index);
  }

  let resultsRes = await getLiveQuestionResults(questionSlug, regionId);
  // 쉬는 질문이면 GenRank가 알려 준 새 질문으로 한 번만 옮겨 갑니다.
  const { status, replaced_by: replacement } = resultsRes.data.question;
  if (status === 'retired' && replacement) {
    const next = await getLiveQuestionResults(replacement, regionId).catch(() => null);
    if (next) {
      resultsRes = next;
      questionSlug = next.data.question.slug;
    }
  }
  const results = resultsRes.data;
  const pastResults = await getPastQuestionResults(questionSlug, regionId, results.week_start);

  // 지역 자리는 지역 이름으로, 나머지는 실제 질문으로 자리 이름을 붙입니다.
  position = position
    ? { ...position, questionText: results.question.text }
    : withQuestion(buildCategoryPosition(questionSlug, results.question.categories[0] ?? categoryKey, index), results.question.text);

  return {
    mode: 'live',
    position,
    results,
    history: null,
    pastResults,
    stale: resultsRes.stale,
    staleAt: resultsRes.staleAt,
  };
}

/** 명단과 면접이 똑같은 지원자를 보도록 한 곳에서 만듭니다. */
export function buildCandidates(source: QuestionSource): CandidateProfile[] {
  return buildCandidateProfiles(source.results, source.history, 10, source.pastResults);
}
