/**
 * ranking.ts
 * GenRank API v2 응답(results + history)에서 지원자 순위, 지난주 대비 변화,
 * 변동성, 그리고 데이터 기반 특징 4가지를 계산합니다.
 *
 * 순위 계산법:
 * 1) 추천한 AI 수가 많은 순 (내림차순)
 * 2) 추천한 AI 수가 같으면 각 AI 응답 내 평균 순서가 앞선 순 (오름차순)
 * 3) 그마저 같으면 이름 가나다순
 *
 * 지난 주차도 그 주의 답변 전체(results?week=)에 같은 규칙을 적용합니다.
 * history 는 상위 10곳만 담고 있어 순위를 다시 매기면 실제와 달라지므로, 지난 주 답변이 없을 때(예시 데이터)만 씁니다.
 */

import { canon, extractExcerpts, pickReasonSentence } from '@/lib/excerpt';
import type {
  CandidateProfile,
  CandidateTrait,
  GenRankHistoryPoint,
  GenRankQuestionHistoryResponse,
  GenRankQuestionResultsResponse,
  WeeklyRankEntry,
} from '@/types/hr';

export const RANKING_FORMULA_TEXT =
  'GenRank.com이 모은 AI 답변으로 ‘오늘의 합격’에서 직접 계산합니다. 추천한 AI 수가 많은 순으로 정렬하고, 같으면 각 AI 답변에서 더 앞에 언급된(평균 순서가 앞선) 순입니다. GenRank.com의 공식 점수나 순위와는 다를 수 있습니다.';

/** 화면에 보여 줄 때 한국어 이름이 있는 서비스만 바꿉니다. */
const MODEL_LABEL: Record<string, string> = {
  'Naver AI Briefing': '네이버 AI 브리핑',
  'Naver AI Tab': '네이버 AI탭',
  'Google AI Overviews': '구글 AI 개요',
};

/** 순위 규칙은 한 곳에만 둡니다: 추천한 AI 수 → 평균 순서 → 이름. 이번 주와 지난 주에 똑같이 씁니다. */
function compareByRule(
  a: { aiCount: number; avgPosition: number; name: string },
  b: { aiCount: number; avgPosition: number; name: string }
): number {
  return b.aiCount - a.aiCount || a.avgPosition - b.avgPosition || a.name.localeCompare(b.name, 'ko');
}

function average(values: number[]): number {
  return Number((values.reduce((sum, v) => sum + v, 0) / values.length).toFixed(2));
}

function assignPersonaTag(p: CandidateProfile, traits: CandidateTrait[]): string {
  const { rank, isNewEntry } = p;
  if (p.aiCount === p.totalAiCount && p.aiCount >= 2 && rank === 1) return '만장일치 에이스';
  if (traits.includes('가장 많은 AI가 추천') && rank === 1) return '최다 추천 에이스';
  if (traits.includes('순위가 가장 안 흔들림')) return '꾸준한 베테랑';
  if (isNewEntry) return '이번 주 신입 다크호스';
  if (traits.includes('한 AI만 추천')) return '개성파 히든카드';
  if (rank <= 3) return '상위권 유력 후보';
  return '성실한 실력파';
}

/**
 * 지난 주차들의 순위를 이번 주와 같은 규칙으로 다시 계산합니다.
 * (AI별 언급 순서의 평균을 그대로 "순위"로 쓰면 이번 주 순위와 비교할 수 없습니다.)
 * AI별 기록이 없는 옛 주차는 GenRank가 준 종합 순위(model_id가 null)를 씁니다.
 */
function buildWeeklyRanks(
  history: GenRankQuestionHistoryResponse | null
): Map<string, Map<string, number>> {
  const byWeek = new Map<string, GenRankHistoryPoint[]>();
  for (const pt of history?.points ?? []) {
    const list = byWeek.get(pt.week_start) ?? [];
    list.push(pt);
    byWeek.set(pt.week_start, list);
  }
  const names = new Map((history?.entities ?? []).map((e) => [e.id, e.name]));

  const ranks = new Map<string, Map<string, number>>();
  for (const [week, points] of byWeek) {
    const mentioned = points.filter((p) => p.mentioned && typeof p.rank === 'number');
    const perModel = mentioned.filter((p) => p.model_id !== null);
    if (perModel.length === 0) {
      ranks.set(week, new Map(mentioned.map((p) => [p.entity_id, p.rank as number])));
      continue;
    }
    const byEntity = new Map<string, Map<string, number>>();
    for (const p of perModel) {
      const models = byEntity.get(p.entity_id) ?? new Map<string, number>();
      const modelId = p.model_id as string;
      models.set(modelId, Math.min(models.get(modelId) ?? Infinity, p.rank as number));
      byEntity.set(p.entity_id, models);
    }
    const sorted = [...byEntity]
      .map(([id, models]) => ({
        id,
        name: names.get(id) ?? id,
        aiCount: models.size,
        avgPosition: average([...models.values()]),
      }))
      .sort(compareByRule);
    ranks.set(week, new Map(sorted.map((e, idx) => [e.id, idx + 1])));
  }
  return ranks;
}

/** AI별 답변을 지원자별로 모아 같은 규칙으로 줄 세웁니다. 이번 주와 지난 주가 함께 씁니다. */
function rankAnswers(results: GenRankQuestionResultsResponse) {
  const byEntity = new Map<string, { id: string; slug: string | null; name: string; positions: Map<string, number> }>();
  for (const resp of results.responses) {
    if (resp.status !== 'ok') continue;
    for (const ent of resp.entities) {
      const item = byEntity.get(ent.id) ?? { id: ent.id, slug: ent.slug, name: ent.name, positions: new Map() };
      // 같은 AI가 같은 곳을 두 번 말하면 앞선 순서만 씁니다.
      item.positions.set(resp.model_id, Math.min(item.positions.get(resp.model_id) ?? Infinity, ent.rank));
      byEntity.set(ent.id, item);
    }
  }
  return [...byEntity.values()]
    .map((e) => ({ ...e, aiCount: e.positions.size, avgPosition: average([...e.positions.values()]) }))
    .sort(compareByRule);
}

export function weekBefore(weekStart: string): string {
  const date = new Date(`${weekStart}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return '';
  date.setUTCDate(date.getUTCDate() - 7);
  return date.toISOString().slice(0, 10);
}

/**
 * 최근 주차 순위 변동성 계산 (주간 절대 변동폭 평균; 2주 이상 기록 필요)
 */
function computeVolatility(entries: WeeklyRankEntry[]): number | null {
  const validRanks = entries.map((e) => e.rank).filter((r): r is number => typeof r === 'number');
  if (validRanks.length < 2) return null;
  let totalDiff = 0;
  for (let i = 1; i < validRanks.length; i++) {
    totalDiff += Math.abs(validRanks[i] - validRanks[i - 1]);
  }
  return Number((totalDiff / (validRanks.length - 1)).toFixed(2));
}

export function buildCandidateProfiles(
  results: GenRankQuestionResultsResponse,
  history: GenRankQuestionHistoryResponse | null,
  maxCandidates = 10,
  pastResults: GenRankQuestionResultsResponse[] = []
): CandidateProfile[] {
  const modelMap = new Map(results.models.map((m) => [m.model_id, MODEL_LABEL[m.name] ?? m.name]));
  const okResponses = results.responses.filter((r) => r.status === 'ok');
  const totalAiCount = Math.max(results.models.length, okResponses.length, 1);

  const ranked = rankAnswers(results);
  const sorted = ranked.slice(0, maxCandidates);
  const excerpts = new Map(
    okResponses.map((r) => [r.model_id, extractExcerpts(r.response_text ?? '', r.entities, ranked)])
  );

  const weeklyRanks =
    pastResults.length > 0
      ? new Map(
          pastResults
            .filter((r) => r.week_start)
            .map((r) => [r.week_start as string, new Map(rankAnswers(r).map((e, i) => [e.id, i + 1]))])
        )
      : buildWeeklyRanks(history);
  const currentWeek = results.week_start ?? results.meta.week_start ?? '';
  const pastWeeks = [...weeklyRanks.keys()].filter((w) => w < currentWeek).sort().slice(-5);
  const lastWeekRanks = currentWeek ? weeklyRanks.get(weekBefore(currentWeek)) : undefined;

  // 1차 프로필 생성
  const profiles: CandidateProfile[] = sorted.map((item, idx) => {
    const rank = idx + 1;
    // 이번 주는 화면에 보이는 순위 그대로, 지난 주차는 같은 규칙으로 계산한 순위를 씁니다.
    const weeklyHistory: WeeklyRankEntry[] = [
      ...pastWeeks.map((weekStart) => ({
        weekStart,
        rank: weeklyRanks.get(weekStart)?.get(item.id) ?? null,
      })),
      { weekStart: currentWeek, rank },
    ];
    // 바로 지난주 기록이 없으면 '새로 등장'이나 '상승·하락'이라고 말하지 않습니다.
    const previousRank = lastWeekRanks?.get(item.id) ?? null;
    const isNewEntry =
      Boolean(lastWeekRanks?.size) && weeklyHistory.slice(0, -1).every((h) => h.rank === null);
    const rankChange = previousRank !== null ? previousRank - rank : null;
    const volatility = computeVolatility(weeklyHistory);

    const recommendedBy: CandidateProfile['recommendedBy'] = [...item.positions]
      .map(([modelId, position]) => ({
        modelId,
        modelName: modelMap.get(modelId) ?? modelId,
        position,
        excerpt: excerpts.get(modelId)?.get(item.id) ?? '',
      }))
      .sort((a, b) => a.position - b.position);
    const reason =
      recommendedBy.map((r) => pickReasonSentence(r.excerpt)).find((r) => r.length > 0) ??
      `${item.aiCount}개 AI 서비스의 추천 목록에 평균 ${item.avgPosition}번째로 언급되었습니다.`;

    // API는 출처를 답변 단위로만 줍니다. 제목이나 주소에 이름이 있는 것만 이 지원자의 출처로 봅니다.
    const allCitations = [
      ...new Map(
        okResponses
          .filter((r) => item.positions.has(r.model_id))
          .flatMap((r) => r.citations ?? [])
          .filter((c) => /^https?:\/\//.test(c.url))
          .map((c) => [c.url, c] as const)
      ).values(),
    ];
    const ownCitations = allCitations.filter((c) =>
      canon(`${c.title ?? ''} ${c.url}`).includes(canon(item.name))
    );

    return {
      id: item.id,
      slug: item.slug,
      name: item.name,
      rank,
      previousRank,
      rankChange,
      isNewEntry,
      aiCount: item.aiCount,
      totalAiCount,
      avgPosition: item.avgPosition,
      recommendedBy,
      citations: (ownCitations.length > 0 ? ownCitations : allCitations).slice(0, 5),
      citationScope: ownCitations.length > 0 ? ('candidate' as const) : ('answers' as const),
      weeklyHistory,
      volatility,
      traits: [],
      personaTag: '',
      summaryReason: reason.length > 120 ? `${reason.slice(0, 117)}...` : reason,
    };
  });

  // 데이터 기반 특징 4가지 계산
  if (profiles.length > 0) {
    const maxAiCount = Math.max(...profiles.map((p) => p.aiCount));
    const stabilityCandidates = profiles.filter((p) => p.volatility !== null);
    const minVolatility =
      stabilityCandidates.length > 0
        ? Math.min(...stabilityCandidates.map((p) => p.volatility as number))
        : null;

    for (const p of profiles) {
      const traits: CandidateTrait[] = [];
      if (p.aiCount === maxAiCount && maxAiCount >= 2) {
        traits.push('가장 많은 AI가 추천');
      }
      if (minVolatility !== null && p.volatility === minVolatility) {
        traits.push('순위가 가장 안 흔들림');
      }
      if (p.isNewEntry) {
        traits.push('이번 주에 새로 등장');
      }
      if (p.aiCount === 1) {
        traits.push('한 AI만 추천');
      }
      p.traits = traits;
      p.personaTag = assignPersonaTag(p, traits);
    }
  }

  return profiles;
}
