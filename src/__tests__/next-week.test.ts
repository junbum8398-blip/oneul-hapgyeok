import { describe, expect, it } from 'vitest';
import { dDay, nextWeekCountdown } from '@/lib/next-week';

describe('다음 측정 주까지', () => {
  it('2026-12-20 주이면 다음 주는 12-27(일)이고, 12-22(화) 정오 KST에는 D-5', () => {
    const now = Date.UTC(2026, 11, 22, 3, 0); // 12-22 12:00 KST
    expect(nextWeekCountdown('2026-12-20', now)).toEqual({ next: '2026-12-27', days: 5 });
  });
  it('토요일 밤 11시(KST)에는 D-1, 일요일 0시가 지나면 0', () => {
    expect(nextWeekCountdown('2026-12-20', Date.UTC(2026, 11, 26, 14, 0))!.days).toBe(1);
    expect(nextWeekCountdown('2026-12-20', Date.UTC(2026, 11, 26, 15, 30))!.days).toBe(0);
    expect(dDay(0)).toBe('오늘');
  });
  it('날짜 모양이 아니면 null', () => {
    expect(nextWeekCountdown('')).toBeNull();
  });
});
