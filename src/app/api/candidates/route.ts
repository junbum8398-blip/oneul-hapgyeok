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

  try {
    const payload = await loadCandidatePayload(slug);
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
