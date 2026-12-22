import { describe, expect, it } from 'vitest';
import seoul from '@/data/seoul-findings.json';
import { citywideLine, type CitywideFindings } from '@/lib/weekly-findings';

const c = seoul as CitywideFindings;

describe('서울 식당 자리 전수 집계', () => {
  it('파일의 숫자가 서로 맞는다', () => {
    expect(c.leaderDropped + c.leaderSurvived).toBe(c.total);
    expect(c.winnerIsLeader).toBeLessThanOrEqual(c.singleWinner);
    for (const h of c.highlights) expect(h.winnerRank).toBeGreaterThan(1);
  });

  it('같은 주면 그 주 집계, 새 주가 되면 지난 주 집계로 적는다', () => {
    expect(citywideLine(c, c.weekStart).weekLabel).toBe(`${c.weekStart} 주 집계`);
    const later = citywideLine(c, '2099-01-01');
    expect(later.stale).toBe(true);
    expect(later.weekLabel).toBe(`지난 ${c.weekStart} 주 집계`);
  });

  it('비율을 반올림해 문장에 넣는다', () => {
    const line = citywideLine({ ...c, total: 56, leaderDropped: 41 }, null);
    expect(line.pct).toBe(73);
    expect(line.headline).toContain('41곳(73%)');
  });
});
