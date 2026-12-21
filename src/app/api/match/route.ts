import { NextResponse } from 'next/server';
import { DEMO_POSITIONS } from '@/lib/demo-data';
import { matchUserQuery } from '@/lib/matcher';
import type { DomainKind, PositionOption } from '@/types/hr';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      query?: string;
      preferredKind?: DomainKind | null;
      alreadyClarified?: boolean;
      positions?: PositionOption[];
    };

    const query = typeof body.query === 'string' ? body.query.slice(0, 100) : '';
    const positions =
      Array.isArray(body.positions) && body.positions.length > 0
        ? body.positions
        : DEMO_POSITIONS;

    const result = matchUserQuery(
      query,
      positions,
      body.preferredKind ?? null,
      Boolean(body.alreadyClarified)
    );

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: '질문 연결 요청을 처리하지 못했습니다.' },
      { status: 400 }
    );
  }
}
