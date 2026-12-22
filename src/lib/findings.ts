/**
 * findings.ts
 * 이번 주 명단에서 "AI끼리 의견이 얼마나 갈렸는지"를 찾습니다.
 * GenRank.com은 AI 답변을 모아 보여 주지만, AI마다 누구를 1위로 꼽았는지
 * 나란히 놓고 세어 주지는 않습니다. 같은 질문에 AI들이 같은 곳을 꼽았는지가
 * 고르는 사람에게는 "믿어도 되는 추천인지"를 알려 줍니다.
 */
import type { CandidateProfile } from '@/types/hr';

export interface Findings {
  /** 한 줄 요약 */
  headline: string;
  /** 모든 AI가 꼽은 곳 수, 한 AI만 꼽은 곳 수 */
  consensus: number;
  solo: number;
  totalAi: number;
  /** AI별 1위 (AI 이름 순서는 응답 순) */
  firstPicks: Array<{ model: string; name: string }>;
}

/** 받침에 맞춰 을/를을 붙입니다. 한글이 아니면 을(를). */
function eulReul(name: string): string {
  const code = name.charCodeAt(name.trim().length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${name}을(를)`;
  return `${name}${code % 28 > 0 ? '을' : '를'}`;
}

export function buildFindings(candidates: CandidateProfile[]): Findings | null {
  if (candidates.length < 2) return null;
  const totalAi = Math.max(...candidates.map((c) => c.totalAiCount));
  if (totalAi < 2) return null;

  const firstByModel = new Map<string, string>();
  for (const c of candidates) {
    for (const r of c.recommendedBy) {
      if (r.position === 1 && !firstByModel.has(r.modelName)) firstByModel.set(r.modelName, c.name);
    }
  }
  const firstPicks = [...firstByModel].map(([model, name]) => ({ model, name }));
  const consensus = candidates.filter((c) => c.aiCount >= totalAi).length;
  const solo = candidates.filter((c) => c.aiCount === 1).length;

  const counts = new Map<string, number>();
  for (const p of firstPicks) counts.set(p.name, (counts.get(p.name) ?? 0) + 1);
  const [topName, topCount] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];

  let headline: string;
  if (firstPicks.length >= 2 && counts.size === firstPicks.length) {
    headline = `AI ${firstPicks.length}곳에 물었더니 1위가 모두 달라요`;
  } else if (firstPicks.length >= 2 && topCount === firstPicks.length) {
    headline = `AI ${firstPicks.length}곳이 모두 ${eulReul(topName)} 1위로 꼽았어요`;
  } else if (firstPicks.length >= 2) {
    headline = `AI ${firstPicks.length}곳 중 ${topCount}곳만 ${eulReul(topName)} 1위로 꼽았어요`;
  } else {
    headline = `모든 AI가 꼽은 곳은 ${candidates.length}곳 중 ${consensus}곳이에요`;
  }
  return { headline, consensus, solo, totalAi, firstPicks };
}
