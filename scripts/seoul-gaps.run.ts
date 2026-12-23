/**
 * AI 추천의 빈칸: 서울 식당 자리 전부에서, AI가 추천한 가게마다 사람들이 가기 전에 묻는 조건(예약·웨이팅, 주차, 단점 …)을
 * 한 번이라도 말했는지 셉니다.
 *
 * 이 저장소의 서버가 GenRank.com API v2(/questions/{slug}/results)에서 받아 만든 지원자 명단(/api/candidates)을 자리마다 받고,
 * 면접장과 같은 규칙(recommendQuestions → findGroundedEvidence, src/lib/interview.ts)으로 "AI 답변 원문에 이 질문의 답이 있는가"를 봅니다.
 * 숫자를 손으로 적지 않습니다. 센 범위는 각 AI 답에서 그 가게를 말한 부분입니다. 글자 규칙이라 특이한 표현은 놓칠 수 있습니다.
 *
 * 저장하는 것은 집계와 자리별 1위가 어떤 조건을 말했는지뿐입니다. AI 답변 원문은 저장하지 않습니다.
 *
 * 쓰는 법: npm run findings:gaps            (서버 http://localhost:3000, 자리 사이 20초)
 *          FINDINGS_URL=http://localhost:3100 FINDINGS_DELAY=1500 npm run findings:gaps
 * 결과: src/data/seoul-gaps.json (첫 화면이 읽음), docs/seoul-gaps.md (조건별·자리별 표)
 */
import { test } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { recommendQuestions } from '@/lib/interview';
import type { CandidateProfile, DomainKind } from '@/types/hr';

const BASE = (process.env.FINDINGS_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const DELAY = Number(process.env.FINDINGS_DELAY ?? '20000');
const MATCH = /^places-dining[^/]*--seoul-[a-z-]+$/;
const ROOT = path.resolve(__dirname, '..');
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 화면에 보여 줄 순서. question은 면접장에서 실제로 쓰는 질문 문장입니다. */
export const GAP_TOPICS = [
  { key: 'menu', label: '대표 메뉴', question: '대표 메뉴가 뭔가요?' },
  { key: 'price', label: '가격', question: '가격대는 어떤가요?' },
  { key: 'location', label: '위치', question: '위치가 어디인가요?' },
  { key: 'mood', label: '분위기', question: '분위기는 어떤가요?' },
  { key: 'hours', label: '영업시간', question: '영업시간은 어떻게 되나요?' },
  { key: 'wait', label: '예약·웨이팅', question: '예약이나 웨이팅은 어떤가요?' },
  { key: 'solo', label: '혼밥', question: '혼밥 가능한가요?' },
  { key: 'parking', label: '주차', question: '주차할 수 있나요?' },
  { key: 'drawback', label: '단점', question: '단점이 뭔가요?' },
] as const;
const PRACTICAL = ['wait', 'price', 'parking', 'hours'] as const;

interface Payload { mode: string; weekStart: string; position: { slug: string; title: string; kind: DomainKind }; candidates: CandidateProfile[] }

const answers = (c: CandidateProfile, kind: DomainKind, question: string) =>
  recommendQuestions([c], kind, [question], 99).some((r) => r.question === question);

async function getJson<T>(url: string): Promise<T> {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(url);
    if (res.ok) return (await res.json()) as T;
    await wait(Math.max(DELAY, 15000));
  }
  throw new Error(`못 받음: ${url}`);
}

test('서울 식당 자리 AI 추천 빈칸 집계', async () => {
  const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
  const slugs = [...new Set([...sitemap.matchAll(/\/jobs\/([^<"]+)/g)].map((m) => decodeURIComponent(m[1])))].filter((s) => MATCH.test(s)).sort();
  if (slugs.length < 2) throw new Error('서울 식당 자리를 찾지 못했어요');

  const spots: Payload[] = [];
  for (const [i, slug] of slugs.entries()) {
    const p = await getJson<Payload>(`${BASE}/api/candidates?slug=${encodeURIComponent(slug)}`);
    if (p.mode !== 'live') throw new Error(`${slug}: 실제 자료가 아니에요 (${p.mode})`);
    spots.push(p);
    console.log(`${i + 1}/${slugs.length} ${slug}`);
    if (i < slugs.length - 1) await wait(DELAY);
  }
  const weeks = [...new Set(spots.map((s) => s.weekStart))];
  if (weeks.length !== 1) throw new Error(`측정 주가 섞였어요: ${weeks.join(', ')}`);

  const all = spots.flatMap((s) => s.candidates.map((c) => ({ c, kind: s.position.kind })));
  const counts = Object.fromEntries(GAP_TOPICS.map((t) => [t.key, all.filter((x) => answers(x.c, x.kind, t.question)).length]));
  const rows = spots.map((s) => {
    const leader = s.candidates.reduce((a, b) => (b.rank < a.rank ? b : a));
    const said = GAP_TOPICS.filter((t) => answers(leader, s.position.kind, t.question)).map((t): string => t.key);
    return { slug: s.position.slug, label: s.position.title, leader: leader.name, said };
  });

  const summary = {
    weekStart: weeks[0],
    scope: '서울 식당 자리',
    rule: '면접장과 같은 규칙(src/lib/interview.ts)으로, 각 AI 답에서 그 가게를 말한 부분에 이 질문의 답이 있는지 셈',
    source: 'GenRank.com API v2 /questions/{slug}/results',
    positions: spots.length,
    candidates: all.length,
    mentions: all.reduce((n, x) => n + x.c.recommendedBy.length, 0),
    topics: GAP_TOPICS.map((t) => ({ key: t.key, label: t.label, hit: counts[t.key], pct: Math.round((counts[t.key] / all.length) * 100) })),
    leaders: {
      total: rows.length,
      noPractical: rows.filter((r) => !PRACTICAL.some((k) => r.said.includes(k))).length,
      drawback: rows.filter((r) => r.said.includes('drawback')).length,
    },
  };
  fs.writeFileSync(path.join(ROOT, 'src/data/seoul-gaps.json'), JSON.stringify(summary, null, 2) + '\n');

  const mark = (r: (typeof rows)[number], k: string) => (r.said.includes(k) ? '○' : '·');
  const md = [
    `# AI 추천의 빈칸: 서울 식당 자리 ${summary.positions}곳 (${summary.weekStart} 주 측정)`,
    '',
    `AI가 추천한 서울 식당 ${summary.candidates}곳(그 가게를 말한 AI 답 ${summary.mentions}개)에서, 가기 전에 묻는 조건을 AI가 한 번이라도 말했는지 셌습니다.`,
    '',
    `- 계산: \`npm run findings:gaps\` (\`scripts/seoul-gaps.run.ts\`). 이 저장소 서버가 GenRank.com API v2에서 받은 지원자 명단을 자리마다 받아, 면접장과 같은 규칙(\`src/lib/interview.ts\`)으로 셉니다.`,
    '- 센 범위는 각 AI 답에서 그 가게를 말한 부분입니다. 글자 규칙이라 특이한 표현은 놓칠 수 있습니다. 맛이나 품질 평가가 아닙니다.',
    '',
    '## 조건별: AI가 그 가게에 대해 말했나',
    '',
    '| 조건 | 말한 곳 | 비율 |',
    '|---|---|---|',
    ...summary.topics.map((t) => `| ${t.label} | ${t.hit}곳 / ${summary.candidates}곳 | ${t.pct}% |`),
    '',
    `자리마다 종합 1위로 꼽힌 ${summary.leaders.total}곳 가운데 ${summary.leaders.noPractical}곳은 예약·웨이팅, 가격, 주차, 영업시간을 하나도 말하지 않았고, 단점을 말한 곳은 ${summary.leaders.drawback}곳입니다.`,
    '',
    '## 자리별 종합 1위가 말한 조건 (○ 말함, · 말하지 않음)',
    '',
    `| 자리 | 종합 1위 | ${GAP_TOPICS.map((t) => t.label).join(' | ')} | GenRank.com |`,
    `|---|---|${GAP_TOPICS.map(() => '---').join('|')}|---|`,
    ...rows.map((r) => `| [${r.label}](https://oneul-hapgyeok.vercel.app/jobs/${r.slug}) | ${r.leader} | ${GAP_TOPICS.map((t) => mark(r, t.key)).join(' | ')} | [원문](https://www.genrank.com/ko-kr/q/${r.slug}) |`),
    '',
    '출처: GenRank.com',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(ROOT, 'docs/seoul-gaps.md'), md);
  console.log(JSON.stringify(summary, null, 2));
});
