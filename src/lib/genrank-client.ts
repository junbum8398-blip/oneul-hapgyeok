/**
 * genrank-client.ts (서버 전용)
 * GenRank API v2 (https://www.genrank.com/api/v2) 서버 사이드 클라이언트.
 * - Authorization: Bearer <GENRANK_API_KEY> 헤더와 language=ko 필수 적용
 * - 끝난 주차의 답변은 바뀌지 않으므로 오래 저장해 두고 다시 부르지 않습니다.
 *   1단계: 서버 메모리, 2단계: Next.js 데이터 저장소(서버가 다시 켜져도 남음)
 * - 429 RATE_LIMITED / QUOTA_EXCEEDED, 503 UNAVAILABLE, 타임아웃(8초) 안전 처리
 * - 키는 절대 로그/응답에 노출하지 않습니다.
 */

import { weekBefore } from '@/lib/ranking';
import type {
  GenRankCategory,
  GenRankCategoryQuestion,
  GenRankMeta,
  GenRankQuestionResultsResponse,
  GenRankRegion,
  GenRankRunsResponse,
} from '@/types/hr';

const GENRANK_BASE_URL = 'https://www.genrank.com/api/v2';
const REQUEST_TIMEOUT_MS = 8000;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
/** 끝난 주차의 답변은 확정값이라 길게 저장합니다. */
const FINAL_TTL = 30 * DAY;
const PAST_WEEKS = 2;

export class GenRankApiError extends Error {
  status: number;
  code: string;
  retryAfterSeconds: number | null;

  constructor(message: string, status: number, code: string, retryAfterSeconds: number | null = null) {
    super(message);
    this.name = 'GenRankApiError';
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

interface CacheEntry<T> {
  data: T;
  stale: boolean;
  staleAt: string | null;
  cachedAt: number;
  ttlMs: number;
}

const serverCache = new Map<string, CacheEntry<unknown>>();

type RunScope = 'national' | 'regional';
interface LatestWeek {
  weekStart: string | null;
  checkedAt: number;
}
const latestWeek = new Map<RunScope, LatestWeek>();
const latestWeekRequest = new Map<RunScope, Promise<string | null>>();

export function hasGenRankApiKey(): boolean {
  return Boolean(process.env.GENRANK_API_KEY && process.env.GENRANK_API_KEY.trim().length > 0);
}

/** GenRank의 한 주는 한국 시간 일요일 0시에 시작합니다. */
function currentKstSunday(now = Date.now()): string {
  const kst = new Date(now + 9 * HOUR);
  kst.setUTCDate(kst.getUTCDate() - kst.getUTCDay());
  return kst.toISOString().slice(0, 10);
}

/**
 * 최신 완료 주차를 조회합니다. 지역 조사와 전국 조사는 끝나는 때가 달라 따로 확인합니다.
 * 이번 주 결과가 이미 나왔으면 다음 일요일까지 바뀔 일이 없어 다시 묻지 않습니다.
 */
export async function getLatestWeekStart(scope: RunScope = 'national'): Promise<string | null> {
  if (!hasGenRankApiKey()) return null;
  const known = latestWeek.get(scope);
  if (known) {
    const isFinal = known.weekStart !== null && known.weekStart >= currentKstSunday();
    const wait = known.weekStart === null ? 60 * 1000 : HOUR;
    if (isFinal || Date.now() - known.checkedAt < wait) return known.weekStart;
  }
  // 동시에 여러 번 불러도 실제 호출은 한 번만 합니다 (호출 한도 절약)
  let request = latestWeekRequest.get(scope);
  if (!request) {
    request = requestLatestWeekStart(scope).finally(() => latestWeekRequest.delete(scope));
    latestWeekRequest.set(scope, request);
  }
  return request;
}

async function requestLatestWeekStart(scope: RunScope): Promise<string | null> {
  let weekStart = latestWeek.get(scope)?.weekStart ?? null;
  try {
    const res = await fetchGenRank<GenRankRunsResponse>('/runs', { scope, weeks: '4' }, HOUR);
    const completed = res.data.runs.filter((r) => r.status === 'completed').map((r) => r.week_start).sort();
    weekStart = completed[completed.length - 1] ?? weekStart;
  } catch {
    // 확인하지 못하면 알고 있던 주차를 그대로 씁니다.
  }
  latestWeek.set(scope, { weekStart, checkedAt: Date.now() });
  return weekStart;
}

/** 한도를 넘겼을 때 언제 다시 되는지 사람 말로 알려 줍니다. */
export function describeLimit(code: string, retryAfter: number | null): string {
  if (code === 'QUOTA_EXCEEDED' || (retryAfter ?? 0) > 2 * 60 * 60) {
    return (retryAfter ?? 0) > 25 * 60 * 60
      ? '이번 달에 불러올 수 있는 데이터를 모두 썼어요. 다음 달 1일부터 새 자리를 다시 열 수 있어요.'
      : '오늘 불러올 수 있는 데이터를 모두 썼어요. 내일 0시부터 새 자리를 다시 열 수 있어요.';
  }
  if (!retryAfter) return '잠시 요청이 몰렸어요. 조금 뒤에 다시 시도해 주세요.';
  return retryAfter <= 90
    ? `잠시 요청이 몰렸어요. 약 ${retryAfter}초 뒤에 다시 시도해 주세요.`
    : `잠시 요청이 몰렸어요. 약 ${Math.ceil(retryAfter / 60)}분 뒤에 다시 시도해 주세요.`;
}

/**
 * GenRank API v2 GET 요청 (저장 + 429/503/타임아웃 처리)
 */
export async function fetchGenRank<T>(
  endpoint: string,
  params: Record<string, string | undefined> = {},
  ttlMs = HOUR,
  weekKey?: string | null
): Promise<{ data: T; stale: boolean; staleAt: string | null; fromCache: boolean }> {
  const apiKey = process.env.GENRANK_API_KEY?.trim();
  if (!apiKey) {
    throw new GenRankApiError('GENRANK_API_KEY가 설정되지 않았습니다.', 401, 'MISSING_KEY');
  }

  const url = new URL(`${GENRANK_BASE_URL}${endpoint}`);
  url.searchParams.set('language', 'ko');
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      url.searchParams.set(k, v);
    }
  }

  const cacheKey = `${weekKey ?? 'latest'}::${url.toString()}`;
  const existing = serverCache.get(cacheKey) as CacheEntry<T> | undefined;

  // 같은 주차의 유효한 캐시가 있으면 네트워크 호출 없이 즉시 반환
  if (existing && Date.now() - existing.cachedAt < existing.ttlMs) {
    return {
      data: existing.data,
      stale: existing.stale,
      staleAt: existing.staleAt,
      fromCache: true,
    };
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    Accept: 'application/json',
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      headers,
      signal: controller.signal,
      // 성공한 응답만 저장됩니다. 서버가 새로 켜져도 같은 요청을 다시 보내지 않습니다.
      next: { revalidate: Math.round(ttlMs / 1000) },
    });

    if (!res.ok) {
      let errBody: { error?: string; code?: string; retry_after_seconds?: number } = {};
      try {
        errBody = await res.json();
      } catch {
        // ignore JSON parse failure on error body
      }
      const retryHeader = res.headers.get('Retry-After');
      const retryAfter =
        typeof errBody.retry_after_seconds === 'number'
          ? errBody.retry_after_seconds
          : retryHeader
            ? Number(retryHeader) || null
            : null;

      // 한도 초과(429)나 일시 장애(503) 시 이전 캐시가 있으면 안전하게 반환
      if ((res.status === 429 || res.status === 503) && existing) {
        return {
          data: existing.data,
          stale: true,
          staleAt: existing.staleAt ?? new Date(existing.cachedAt).toISOString(),
          fromCache: true,
        };
      }

      const code = errBody.code ?? (res.status === 429 ? 'RATE_LIMITED' : 'API_ERROR');
      const friendlyMessage =
        res.status === 429
          ? describeLimit(code, retryAfter)
          : res.status === 503
            ? 'GenRank 데이터 서버가 잠시 바빠요. 잠시 후 다시 시도해 주세요.'
            : errBody.error ?? `데이터를 불러오지 못했습니다. (코드 ${res.status})`;

      throw new GenRankApiError(friendlyMessage, res.status, code, retryAfter);
    }

    const data = (await res.json()) as T;
    const staleAt = res.headers.get('X-GenRank-Stale');

    serverCache.set(cacheKey, {
      data,
      stale: Boolean(staleAt),
      staleAt,
      cachedAt: Date.now(),
      ttlMs,
    });

    return {
      data,
      stale: Boolean(staleAt),
      staleAt,
      fromCache: false,
    };
  } catch (err) {
    if (err instanceof GenRankApiError) throw err;

    // 타임아웃/네트워크 오류 시 기존 캐시가 있으면 폴백
    if (existing) {
      return {
        data: existing.data,
        stale: true,
        staleAt: existing.staleAt ?? new Date(existing.cachedAt).toISOString(),
        fromCache: true,
      };
    }

    const isAbort = err instanceof Error && err.name === 'AbortError';
    throw new GenRankApiError(
      isAbort
        ? '데이터 응답이 평소보다 느립니다. 잠시 후 다시 시도해 주세요.'
        : 'GenRank 서버에 연결하지 못했습니다. 네트워크 상태를 확인해 주세요.',
      isAbort ? 504 : 502,
      isAbort ? 'TIMEOUT' : 'NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function getLiveCategories(q?: string) {
  const weekKey = await getLatestWeekStart();
  return fetchGenRank<{ categories: GenRankCategory[]; total: number }>(
    '/categories',
    { q, limit: '1000' },
    DAY,
    weekKey
  );
}

export async function getLiveCategoryQuestions(key: string) {
  const weekKey = await getLatestWeekStart();
  return fetchGenRank<{ questions: GenRankCategoryQuestion[]; total: number }>(
    `/categories/${encodeURIComponent(key)}/questions`,
    { limit: '200' },
    DAY,
    weekKey
  );
}

export async function getLiveRegions() {
  const weekKey = await getLatestWeekStart('regional');
  return fetchGenRank<{ regions: GenRankRegion[]; meta?: GenRankMeta }>(
    '/regions',
    {},
    DAY,
    weekKey
  );
}

export async function getLiveQuestionResults(slug: string, regionId?: string | null) {
  const week = await getLatestWeekStart(regionId ? 'regional' : 'national');
  return fetchGenRank<GenRankQuestionResultsResponse>(
    `/questions/${encodeURIComponent(slug)}/results`,
    { region_id: regionId ?? undefined, week: week ?? undefined },
    week ? FINAL_TTL : HOUR,
    week
  );
}

/** 그 주에 측정하지 않아 없는 것으로 확인된 주차. 없는 것을 매번 다시 묻지 않습니다. */
const missingWeeks = new Set<string>();

/**
 * 지난 주차들의 답변 전체를 가져옵니다. 순위 변화를 이번 주와 똑같은 규칙으로 계산하기 위해서입니다.
 * 없거나 실패한 주차는 빼고 돌려줍니다. (순위 변화를 지어내지 않습니다)
 */
export async function getPastQuestionResults(
  slug: string,
  regionId: string | null,
  currentWeek: string | null
): Promise<GenRankQuestionResultsResponse[]> {
  if (!currentWeek) return [];
  const weeks: string[] = [];
  for (let week = weekBefore(currentWeek); week && weeks.length < PAST_WEEKS; week = weekBefore(week)) weeks.push(week);

  const loaded = await Promise.all(
    weeks.map(async (week) => {
      const id = `${slug}@${week}`;
      if (missingWeeks.has(id)) return null;
      try {
        const res = await fetchGenRank<GenRankQuestionResultsResponse>(
          `/questions/${encodeURIComponent(slug)}/results`,
          { region_id: regionId ?? undefined, week },
          FINAL_TTL,
          week
        );
        const usable = res.data.week_start === week && res.data.responses.some((r) => r.entities.length > 0);
        if (!usable) missingWeeks.add(id);
        return usable ? res.data : null;
      } catch (err) {
        if (err instanceof GenRankApiError && err.status === 404) missingWeeks.add(id);
        return null;
      }
    })
  );
  return loaded.filter((r): r is GenRankQuestionResultsResponse => r !== null);
}

export function clearGenRankCacheForTest() {
  serverCache.clear();
  latestWeek.clear();
  latestWeekRequest.clear();
  missingWeeks.clear();
}
