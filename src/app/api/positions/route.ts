import { NextResponse } from 'next/server';
import { SHARED_CACHE } from '@/lib/http-cache';
import { DEMO_POSITIONS, DEMO_WEEK_START } from '@/lib/demo-data';
import {
  GenRankApiError,
  getLatestWeekStart,
  getLiveCategories,
  getLiveRegions,
  hasGenRankApiKey,
} from '@/lib/genrank-client';
import { buildLivePositions } from '@/lib/live-positions';
import type { PositionOption } from '@/types/hr';

async function loadLivePositions(): Promise<{ positions: PositionOption[]; weekStart: string }> {
  const [regionsRes, categoriesRes, latestWeek] = await Promise.all([
    getLiveRegions(),
    getLiveCategories(),
    getLatestWeekStart(),
  ]);

  const positions = buildLivePositions(regionsRes.data.regions, categoriesRes.data.categories);
  if (positions.length === 0) {
    throw new GenRankApiError('지금 면접 볼 수 있는 식당·물건 질문을 찾지 못했습니다.', 502, 'NO_POSITIONS');
  }
  return { positions, weekStart: latestWeek ?? regionsRes.data.meta?.week_start ?? '' };
}

export async function GET() {
  if (!hasGenRankApiKey()) {
    return NextResponse.json({
      mode: 'demo',
      weekStart: DEMO_WEEK_START,
      positions: DEMO_POSITIONS,
    });
  }

  try {
    const { positions, weekStart } = await loadLivePositions();
    return NextResponse.json({
      mode: 'live',
      weekStart,
      positions,
    }, { headers: { ...SHARED_CACHE } });
  } catch (err) {
    if (err instanceof GenRankApiError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          retryAfterSeconds: err.retryAfterSeconds,
          fallbackPositions: DEMO_POSITIONS,
          mode: 'demo',
          weekStart: DEMO_WEEK_START,
        },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: '자리 목록을 불러오지 못했습니다.', code: 'UNKNOWN_ERROR' },
      { status: 500 }
    );
  }
}
