import { describe, expect, it } from 'vitest';
import { buildDemoQuestionHistory, buildDemoQuestionResults } from '@/lib/demo-data';
import { silentTopics } from '@/lib/interview';
import { buildCandidateProfiles } from '@/lib/ranking';
import type { CandidateProfile } from '@/types/hr';

const [base] = buildCandidateProfiles(
  buildDemoQuestionResults('dinner-for-two--seongsu')!,
  buildDemoQuestionHistory('dinner-for-two--seongsu')!
);
const say = (excerpt: string): CandidateProfile => ({ ...base, recommendedBy: [{ modelId: 'm', modelName: 'm', position: 1, excerpt }] });

describe('AI가 말하지 않은 것', () => {
  it('원문에 근거가 없는 조건만 물어볼 말과 함께 돌려준다', () => {
    const labels = silentTopics(say('대표 메뉴는 파스타입니다. 예약 필수이며 웨이팅이 깁니다. 1인 2만 원대 가격입니다.'), 'restaurant').map((t) => t.label);
    expect(labels).not.toContain('예약·웨이팅');
    expect(labels).not.toContain('가격');
    expect(labels).toEqual(expect.arrayContaining(['주차', '영업시간', '단점']));
  });

  it('주차를 말했으면 주차는 묻지 않는다', () => {
    const t = silentTopics(say('전용 주차장이 있어 주차가 편합니다.'), 'restaurant');
    expect(t.map((x) => x.label)).not.toContain('주차');
    expect(t.find((x) => x.label === '영업시간')?.ask).toContain('브레이크 타임');
  });

  it('물건은 물건에 맞는 조건으로 본다', () => {
    expect(silentTopics(say('가볍고 성능이 좋습니다.'), 'product').map((t) => t.label)).toEqual(['단점', '가격', '관리']);
  });
});
