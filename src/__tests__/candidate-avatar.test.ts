import { describe, expect, it } from 'vitest';
import { candidateAvatarSrc } from '@/lib/candidate-avatar';

const make = (names: string[]) => names.map((name, i) => ({ id: `id-${name}`, name, rank: i + 1 }));

describe('지원자 얼굴', () => {
  it('한 명단 10명은 모두 다른 얼굴이다', () => {
    const roster = make(['가', '나', '다', '라', '마', '바', '사', '아', '자', '차']);
    expect(new Set(roster.map((c) => candidateAvatarSrc(c, roster))).size).toBe(10);
  });

  it('순위가 바뀌어도 혼자 비교하면 같은 곳은 같은 얼굴이다', () => {
    const a = { id: 'x', name: '고우성수', rank: 1 };
    expect(candidateAvatarSrc(a)).toBe(candidateAvatarSrc({ ...a, rank: 7 }));
  });

  it('명단, 면접실, 이력서가 같은 명단을 쓰면 같은 얼굴이다', () => {
    const roster = make(['고우성수', '능동미나리', '소문난성수감자탕']);
    const picked = roster.slice(1, 3);
    for (const c of picked) expect(candidateAvatarSrc(c, roster)).toBe(candidateAvatarSrc({ ...c }, roster));
  });
});
