import { describe, expect, it } from 'vitest';
import { buildDemoQuestionHistory, buildDemoQuestionResults, DEMO_POSITIONS } from '@/lib/demo-data';
import { buildCandidateProfiles } from '@/lib/ranking';
import type { GenRankQuestionResultsResponse } from '@/types/hr';

describe('ranking.ts - 순위 계산 및 데이터 기반 특징 붙이기', () => {
  it('추천한 AI 수가 많은 순, 같으면 평균 순서가 앞선 순으로 정렬한다', () => {
    const mockResults: GenRankQuestionResultsResponse = {
      question: {
        id: 'q1',
        slug: 'test-q',
        text: '테스트 질문',
        status: 'active',
        replaced_by: null,
        region_id: null,
        intent: 'best',
        topic: null,
        categories: ['test'],
      },
      week_start: '2026-12-20',
      methodology_version: 'v2',
      models: [
        { model_id: 'm1', name: 'AI-1', provider: 'P1', weight: 1, web_search: true, collection: 'api' },
        { model_id: 'm2', name: 'AI-2', provider: 'P2', weight: 1, web_search: true, collection: 'api' },
        { model_id: 'm3', name: 'AI-3', provider: 'P3', weight: 1, web_search: true, collection: 'api' },
      ],
      responses: [
        {
          model_id: 'm1',
          measured_at: '2026-12-20T00:00:00Z',
          week_start: '2026-12-20',
          route: 'direct',
          search_location: null,
          response_text: '1. 가게A: 좋다\n2. 가게B: 좋다\n3. 가게C: 좋다',
          entities: [
            { id: 'a', slug: 'a', name: '가게A', rank: 1, role: 'answer' },
            { id: 'b', slug: 'b', name: '가게B', rank: 2, role: 'answer' },
            { id: 'c', slug: 'c', name: '가게C', rank: 3, role: 'answer' },
          ],
          citations: [],
          status: 'ok',
        },
        {
          model_id: 'm2',
          measured_at: '2026-12-20T00:00:00Z',
          week_start: '2026-12-20',
          route: 'direct',
          search_location: null,
          response_text: '1. 가게B: 좋다\n2. 가게C: 좋다',
          entities: [
            { id: 'b', slug: 'b', name: '가게B', rank: 1, role: 'answer' },
            { id: 'c', slug: 'c', name: '가게C', rank: 2, role: 'answer' },
          ],
          citations: [],
          status: 'ok',
        },
        {
          model_id: 'm3',
          measured_at: '2026-12-20T00:00:00Z',
          week_start: '2026-12-20',
          route: 'direct',
          search_location: null,
          response_text: '1. 가게C: 좋다',
          entities: [{ id: 'c', slug: 'c', name: '가게C', rank: 1, role: 'answer' }],
          citations: [],
          status: 'ok',
        },
      ],
      cells_4w: { from_week: null, to_week: null, cells: [] },
      entities: [],
      meta: {
        api_version: 'v2',
        language: 'ko',
        scope: 'national',
        region_id: null,
        methodology_version: 'v2',
        week_start: '2026-12-20',
        measured_at: '2026-12-20T00:00:00Z',
        generated_at: '2026-12-20T00:00:00Z',
      },
    };

    const profiles = buildCandidateProfiles(mockResults, null);
    // 가게C: 3개 AI 추천 (평균 2.0) -> 1위
    // 가게B: 2개 AI 추천 (평균 1.5) -> 2위
    // 가게A: 1개 AI 추천 (평균 1.0) -> 3위
    expect(profiles.map((p) => p.name)).toEqual(['가게C', '가게B', '가게A']);
    expect(profiles[0].traits).toContain('가장 많은 AI가 추천');
    expect(profiles[2].traits).toContain('한 AI만 추천');
  });

  it('예시 데이터에서 4가지 특징을 정확히 붙이고, 자리마다 지원자 10명을 순위대로 반환한다', () => {
    const res = buildDemoQuestionResults('dinner-for-two--seongsu')!;
    const hist = buildDemoQuestionHistory('dinner-for-two--seongsu')!;
    const profiles = buildCandidateProfiles(res, hist);

    expect(profiles.map((p) => p.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(profiles[0].name).toBe('파스타 하우스 B');
    expect(profiles[0].traits).toContain('가장 많은 AI가 추천');
    expect(profiles[0].traits).toContain('순위가 가장 안 흔들림');

    const newEntry = profiles.find((p) => p.name === '소바 공방 E');
    expect(newEntry?.isNewEntry).toBe(true);
    expect(newEntry?.traits).toContain('이번 주에 새로 등장');

    const singleAi = profiles.find((p) => p.name === '쌀국수 키친 G');
    expect(singleAi?.aiCount).toBe(1);
    expect(singleAi?.traits).toContain('한 AI만 추천');
  });

  it('이력서 출처에는 그 지원자를 다룬 것만 나온다', () => {
    for (const { slug } of DEMO_POSITIONS) {
      const profiles = buildCandidateProfiles(buildDemoQuestionResults(slug)!, buildDemoQuestionHistory(slug)!);
      expect(profiles).toHaveLength(10);
      for (const p of profiles) {
        expect(p.citationScope, p.name).toBe('candidate');
        expect(p.citations.every((c) => c.title?.includes(p.name)), p.name).toBe(true);
      }
    }
  });
});
