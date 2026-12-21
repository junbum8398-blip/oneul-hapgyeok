import { DEMO_NOTICE, genRankUrl, LIVE_NOTICE, UNPUBLISHED_NOTICE } from '@/lib/source-text';

interface SourceNoteProps {
  mode: 'live' | 'demo';
  weekStart: string;
  categoryKey?: string;
  published?: boolean;
  /** 짧게: 주차와 출처만 */
  short?: boolean;
}

/** 모든 데이터 화면의 출처 표시. 지어낸 예시에는 GenRank.com을 출처로 적지 않습니다. */
export function SourceNote({ mode, weekStart, categoryKey, published, short }: SourceNoteProps) {
  if (mode === 'demo') return <>{short ? '지어낸 예시예요' : `지어낸 예시 · ${DEMO_NOTICE}`}</>;
  return (
    <>
      {weekStart ? `${weekStart} 주차` : '최신 주차'} ·{' '}
      <a
        href={genRankUrl(categoryKey)}
        target="_blank"
        rel="noopener noreferrer"
        className="whitespace-nowrap underline underline-offset-2 hover:text-[#1B1C20]"
      >
        출처: GenRank.com
      </a>
      {!short && ` · ${LIVE_NOTICE}`}
      {!short && published === false && ` ${UNPUBLISHED_NOTICE}`}
    </>
  );
}
