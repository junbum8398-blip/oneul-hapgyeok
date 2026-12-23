import { describe, expect, it } from 'vitest';
import gaps from '@/data/seoul-gaps.json';
import { gapLine, silenceLine, type GapFindings } from '@/lib/weekly-findings';

const g = gaps as GapFindings;

describe('AI 추천의 빈칸 집계', () => {
  it('파일의 숫자가 서로 맞는다', () => {
    for (const t of g.topics) {
      expect(t.hit).toBeLessThanOrEqual(g.candidates);
      expect(t.pct).toBe(Math.round((t.hit / g.candidates) * 100));
    }
    expect(g.leaders.noPractical).toBeLessThanOrEqual(g.leaders.total);
  });

  it('가장 많이 말한 조건과 단점을 견주는 문장을 만든다', () => {
    const line = gapLine(g, g.weekStart);
    expect(line.weekLabel).toBe(`${g.weekStart} 주 집계`);
    expect(line.headline).toContain(`${g.candidates}곳 중 단점을 말한 곳은`);
    expect(line.detail).toContain('예약·웨이팅');
  });

  it('새 주가 되면 지난 주 집계로 적는다', () => {
    expect(gapLine(g, '2099-01-01').weekLabel).toBe(`지난 ${g.weekStart} 주 집계`);
  });

  it('첫 화면 한 줄은 파일의 메뉴·단점 비율로 만든다', () => {
    const menu = g.topics.find((t) => t.key === 'menu')!;
    const drawback = g.topics.find((t) => t.key === 'drawback')!;
    expect(silenceLine(g)).toBe(`AI가 추천한 서울 식당 ${g.candidates}곳, 메뉴 자랑은 ${menu.pct}%인데 단점은 ${drawback.pct}%만 말했어요.`);
    expect(silenceLine({ ...g, topics: [] })).toBeNull();
  });
});
