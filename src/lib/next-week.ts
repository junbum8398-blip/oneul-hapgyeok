/**
 * 다음 GenRank.com 측정 주까지 남은 날.
 * 한국 지수는 일요일 0시(한국 시간)에 새 주가 시작합니다. weekStart(YYYY-MM-DD, 일요일) + 7일이 다음 주입니다.
 */
const DAY = 86_400_000;
const KST = 9 * 3_600_000;

export function nextWeekCountdown(weekStart: string, now: number = Date.now()): { next: string; days: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(weekStart);
  if (!m) return null;
  // 다음 일요일 0시(KST)를 UTC로
  const nextStartUtc = Date.UTC(+m[1], +m[2] - 1, +m[3] + 7) - KST;
  const todayKst = Math.floor((now + KST) / DAY);
  const nextDayKst = Math.floor((nextStartUtc + KST) / DAY);
  const days = Math.max(0, nextDayKst - todayKst);
  const d = new Date(nextStartUtc + KST);
  const next = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  return { next, days };
}

/** "D-5", 당일이면 "오늘" */
export const dDay = (days: number): string => (days === 0 ? '오늘' : `D-${days}`);
