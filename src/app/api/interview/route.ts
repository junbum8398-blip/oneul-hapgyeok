import { NextResponse } from 'next/server';
import { GenRankApiError } from '@/lib/genrank-client';
import {
  answerInterviewQuestion,
  MAX_CUSTOM_QUESTIONS_PER_SESSION,
  sanitizeCustomQuestion,
} from '@/lib/interview';
import { buildCandidates, loadQuestionSource } from '@/lib/question-source';
import type { CandidateProfile } from '@/types/hr';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      slug?: string;
      candidateIds?: string[];
      question?: string;
      isCustom?: boolean;
      customCount?: number;
    };

    const slug = typeof body.slug === 'string' ? body.slug.trim() : '';
    const candidateIds = Array.isArray(body.candidateIds)
      ? body.candidateIds.filter((id): id is string => typeof id === 'string').slice(0, 3)
      : [];
    const isCustom = Boolean(body.isCustom);
    const customCount = typeof body.customCount === 'number' ? body.customCount : 0;

    if (!slug || candidateIds.length === 0) {
      return NextResponse.json(
        { error: '면접 볼 지원자를 1~3명 선택해 주세요.' },
        { status: 400 }
      );
    }

    if (isCustom && customCount >= MAX_CUSTOM_QUESTIONS_PER_SESSION) {
      return NextResponse.json(
        {
          error: `직접 질문은 면접당 최대 ${MAX_CUSTOM_QUESTIONS_PER_SESSION}회까지 가능해요. 아래 추천 질문은 계속 이용하실 수 있습니다.`,
        },
        { status: 429 }
      );
    }

    const sanitized = sanitizeCustomQuestion(body.question ?? '');
    if (!sanitized.ok) {
      return NextResponse.json({ error: sanitized.error }, { status: 400 });
    }

    const source = await loadQuestionSource(slug);
    const allCandidates = buildCandidates(source);

    const selected = candidateIds
      .map((id) => allCandidates.find((c) => c.id === id))
      .filter((c): c is CandidateProfile => Boolean(c));

    if (selected.length === 0) {
      return NextResponse.json(
        { error: '선택한 지원자를 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    const visitor = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
    const answers = await answerInterviewQuestion(selected, sanitized.text, isCustom, visitor);
    return NextResponse.json({ answers });
  } catch (err) {
    if (err instanceof GenRankApiError) {
      return NextResponse.json(
        { error: err.message, code: err.code, retryAfterSeconds: err.retryAfterSeconds },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: '면접 답변을 준비하는 중 문제가 발생했습니다.' },
      { status: 500 }
    );
  }
}
