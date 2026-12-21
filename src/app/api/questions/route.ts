import { NextResponse } from 'next/server';
import { SHARED_CACHE } from '@/lib/http-cache';
import { GenRankApiError, getLiveCategories, getLiveCategoryQuestions, hasGenRankApiKey } from '@/lib/genrank-client';
import { buildQuestionPositions, indexCategories, isProductCategory } from '@/lib/live-positions';

/** 물건 종류 하나에 들어 있는 실제 질문들 (예: 로봇청소기 / 무선청소기 / 침구 청소기) */
export async function GET(request: Request) {
  const key = new URL(request.url).searchParams.get('key')?.trim() ?? '';
  try {
    if (!key || !hasGenRankApiKey()) throw new GenRankApiError('물건 종류를 찾을 수 없습니다.', 404, 'NOT_FOUND');
    const index = indexCategories((await getLiveCategories()).data.categories);
    // 목록에 있는 물건 종류만 조회해, 아무 주소나 넣어 호출 한도를 쓰지 못하게 합니다.
    if (!index.has(key) || !isProductCategory(key, index)) {
      throw new GenRankApiError('물건 종류를 찾을 수 없습니다.', 404, 'NOT_FOUND');
    }
    const { questions } = (await getLiveCategoryQuestions(key)).data;
    return NextResponse.json(
      { positions: buildQuestionPositions(questions, key, index) },
      { headers: { ...SHARED_CACHE } }
    );
  } catch (err) {
    const known = err instanceof GenRankApiError;
    return NextResponse.json(
      { error: known ? err.message : '질문 목록을 불러오지 못했습니다.', code: known ? err.code : 'INTERNAL_ERROR' },
      { status: known ? err.status : 500 }
    );
  }
}
