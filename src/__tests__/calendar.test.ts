import { describe, expect, it } from 'vitest';
import { buildIcs, icsTime, nextMondayNoonKst } from '@/lib/calendar';

describe('캘린더 파일', () => {
  it('약속 시간과 알림을 담고, 쉼표·줄바꿈을 규칙대로 바꾼다', () => {
    const start = new Date('2026-12-24T10:00:00Z');
    const ics = buildIcs({ title: '저녁: 고우성수', start, minutes: 90, location: '성동구 고우성수', description: '이유: 조용함, 데이트\n출처: GenRank.com' }, start);
    expect(ics).toContain('DTSTART:20261224T100000Z');
    expect(ics).toContain('DTEND:20261224T113000Z');
    expect(ics).toContain('DESCRIPTION:이유: 조용함\\, 데이트\\n출처: GenRank.com');
    expect(ics).toContain('TRIGGER:-PT1H');
    expect(ics.split('\r\n')[0]).toBe('BEGIN:VCALENDAR');
  });

  it('다음 주 순위 확인은 다음 월요일 낮 12시(한국 시간)', () => {
    // 2026-12-22 화요일 → 2026-12-28 월요일 12시 KST = 03시 UTC
    expect(icsTime(nextMondayNoonKst(new Date('2026-12-22T05:00:00Z')))).toBe('20261228T030000Z');
    // 월요일 오후에 누르면 그다음 주 월요일
    expect(icsTime(nextMondayNoonKst(new Date('2026-12-28T06:00:00Z')))).toBe('20270104T030000Z');
  });
});
