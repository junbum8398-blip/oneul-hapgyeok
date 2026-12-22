import { NextResponse } from 'next/server';
import { SHARED_CACHE } from '@/lib/http-cache';
import { describeLimit, GenRankApiError } from '@/lib/genrank-client';
import { loadCandidatePayload } from '@/lib/page-data';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get('slug')?.trim() ?? '';
  const simulateError = searchParams.get('simulateError')?.trim() || null;

  if (!slug) {
    return NextResponse.json(
      { error: '조회할 자리(slug)가 필요합니다.', code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }

  // 테스트 및 오류 UI 확인용 시뮬레이션 분기
  if (simulateError === '429') {
    return NextResponse.json(
      {
        error: describeLimit('RATE_LIMITED', 23),
        code: 'RATE_LIMITED',
        retryAfterSeconds: 23,
      },
      { status: 429, headers: { 'Retry-After': '23' } }
    );
  }
  if (simulateError === '503') {
    return NextResponse.json(
      {
        error: 'GenRank 데이터 서버가 잠시 바빠요. 잠시 후 다시 시도해 주세요.',
        code: 'UNAVAILABLE',
        retryAfterSeconds: 10,
      },
      { status: 503 }
    );
  }

  // 느린 응답: 6초 기다린 뒤 보냅니다. 화면에는 4초부터 "조금 늦어지고 있어요"가 나옵니다.
  if (simulateError === 'slow') await new Promise((r) => setTimeout(r, 6000));

  try {
    const loaded = await loadCandidatePayload(slug);
    // 빈 결과: 이번 주 추천이 하나도 없는 자리처럼 보냅니다.
    const payload = simulateError === 'empty' ? { ...loaded, candidates: [] } : loaded;
    return NextResponse.json(payload, {
      headers: payload.stale ? {} : { ...SHARED_CACHE },
    });
  } catch (err) {
    if (err instanceof GenRankApiError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          retryAfterSeconds: err.retryAfterSeconds,
        },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: '지원자 명단을 불러오는 중 오류가 발생했습니다.', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
