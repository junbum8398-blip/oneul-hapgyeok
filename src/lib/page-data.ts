/**
 * page-data.ts (서버 전용)
 * 첫 HTML에 실제 내용을 담기 위해 화면이 필요한 자료를 서버에서 미리 준비합니다.
 * API 라우트도 같은 함수를 써서 화면과 API가 항상 같은 자료를 보여 줍니다.
 */

import { cache } from 'react';
import { DEMO_POSITIONS, DEMO_WEEK_START } from '@/lib/demo-data';
import {
  GenRankApiError,
  getLatestWeekStart,
  getLiveCategories,
  getLiveCategoryQuestions,
  getLiveRegions,
  hasGenRankApiKey,
} from '@/lib/genrank-client';
import { buildLivePositions, buildQuestionPositions, buildRegionalPosition, indexCategories, isPickableCategory } from '@/lib/live-positions';
import { regionOf } from '@/lib/paths';
import { buildCandidates, loadQuestionSource } from '@/lib/question-source';
import { RANKING_FORMULA_TEXT } from '@/lib/ranking';
import { DEMO_NOTICE, LIVE_NOTICE } from '@/lib/source-text';
import type { CandidateListPayload, PositionOption } from '@/types/hr';

export interface PositionsData {
  mode: 'live' | 'demo';
  weekStart: string;
  positions: PositionOption[];
  /** 실제 자료를 못 불러와 예시 자리를 대신 보여 줄 때, 화면에 알릴 이유 */
  error?: string;
}

/** 첫 화면의 자리 목록. 실패해도 화면이 비지 않게 예시 자리와 이유를 함께 돌려줍니다. */
export const loadPositions = cache(async (): Promise<PositionsData> => {
  const demo: PositionsData = { mode: 'demo', weekStart: DEMO_WEEK_START, positions: DEMO_POSITIONS };
  if (!hasGenRankApiKey()) return demo;
  try {
    const [regionsRes, categoriesRes, latestWeek] = await Promise.all([
      getLiveRegions(),
      getLiveCategories(),
      getLatestWeekStart(),
    ]);
    const positions = buildLivePositions(regionsRes.data.regions, categoriesRes.data.categories);
    if (positions.length === 0) return { ...demo, error: '지금 면접 볼 수 있는 식당·물건 질문을 찾지 못했습니다.' };
    return { mode: 'live', weekStart: latestWeek ?? regionsRes.data.meta?.week_start ?? '', positions };
  } catch (err) {
    return { ...demo, error: messageOf(err, '자리 목록을 불러오지 못했습니다.') };
  }
});

/** 자리 하나의 지원자 명단 */
export const loadCandidatePayload = cache(async (slug: string): Promise<CandidateListPayload> => {
  const source = await loadQuestionSource(slug);
  return {
    mode: source.mode,
    stale: source.stale,
    staleAt: source.staleAt,
    weekStart: source.results.week_start ?? source.results.meta.week_start ?? '',
    position: source.position,
    candidates: buildCandidates(source),
    rankingFormula: RANKING_FORMULA_TEXT,
    notice: source.mode === 'demo' ? DEMO_NOTICE : LIVE_NOTICE,
  };
});

export interface PositionGroup {
  mode: 'live' | 'demo';
  weekStart: string;
  title: string;
  positions: PositionOption[];
  /** 지역별로도 측정한 종류일 때, 지역마다의 자리 */
  byRegion?: PositionOption[];
}

/** 종류 하나에 들어 있는 실제 질문들 (예: 로봇청소기 / 무선청소기 / 침구 청소기) */
export const loadCategory = cache(async (key: string): Promise<PositionGroup> => {
  const missing = new GenRankApiError('이 종류를 찾을 수 없습니다.', 404, 'NOT_FOUND');
  if (!key || !hasGenRankApiKey()) throw missing;
  const index = indexCategories((await getLiveCategories()).data.categories);
  // 목록에 있는 물건 종류만 조회해, 아무 주소나 넣어 호출 한도를 쓰지 못하게 합니다.
  const category = index.get(key);
  if (!category || !isPickableCategory(key, index)) throw missing;
  const [questions, weekStart, regionsRes] = await Promise.all([getLiveCategoryQuestions(key), getLatestWeekStart(), getLiveRegions()]);
  const regions = regionsRes.data.regions;
  return {
    mode: 'live',
    weekStart: weekStart ?? '',
    title: category.name_ko ?? category.name_en,
    positions: buildQuestionPositions(questions.data.questions, key, index),
    byRegion: regions
      .filter((r) => r.leaves.some((l) => l.key === key && l.weeks_measured > 0))
      .map((r) => buildRegionalPosition(key, r, regions, index)),
  };
});

/** 지역 하나에서 뽑을 수 있는 식당 자리들 */
export const loadArea = cache(async (region: string): Promise<PositionGroup> => {
  const { mode, weekStart, positions, error } = await loadPositions();
  if (error) throw new GenRankApiError(error, 503, 'UNAVAILABLE');
  const found = positions.filter((p) => p.kind === 'restaurant' && regionOf(p.slug) === region);
  if (found.length === 0) throw new GenRankApiError('이 지역은 찾을 수 없습니다.', 404, 'NOT_FOUND');
  return { mode, weekStart, title: found[0].groupLabel, positions: found };
});

export const isNotFound = (err: unknown): boolean => err instanceof GenRankApiError && err.status === 404;

export function messageOf(err: unknown, fallback: string): string {
  return err instanceof GenRankApiError ? err.message : fallback;
}
