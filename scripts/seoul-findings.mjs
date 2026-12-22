#!/usr/bin/env node
/**
 * 서울 식당 자리 전부에 같은 탈락 면접을 돌려 "종합 1위가 끝까지 남는가"를 셉니다.
 *
 * 이 저장소의 서버(npm run build && npm start)가 GenRank.com API v2에서 받아 그린 명단 화면(/jobs/{자리})을
 * 자리마다 열고, 화면에 접혀 있는 "추천 질문으로 본 결과"(runElimination, src/lib/interview.ts)를 읽어 모읍니다.
 * 첫 화면 '이번 주 발견' 카드와 같은 규칙입니다. 숫자를 손으로 적지 않습니다.
 *
 * 저장하는 것은 집계와 자리별 요약(1위가 떨어졌는지, 남은 곳의 종합 순위)뿐입니다. AI 답변 원문과 10곳 전체 순위는 저장하지 않습니다.
 * 가게 이름은 첫 화면에 보여 줄 역전 사례 몇 곳만 남깁니다.
 *
 * 쓰는 법: node scripts/seoul-findings.mjs [--url http://localhost:3000] [--delay 20000]
 *   --delay  자리 사이 쉬는 시간(ms). GenRank API 한도가 분당 10번이라 처음에는 20초를 권합니다.
 *            서버에 이번 주 자료가 이미 저장돼 있으면 1000으로 줄여도 됩니다.
 * 결과: src/data/seoul-findings.json (첫 화면이 읽음), docs/seoul-findings.md (자리별 표)
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const BASE = arg('--url', 'http://localhost:3000').replace(/\/$/, '');
const DELAY = Number(arg('--delay', '20000'));
const MATCH = /^places-dining[^/]*--seoul-[a-z-]+$/;
const HIGHLIGHTS = 3;
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clean = (h) =>
  h.replace(/<!-- -->/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

/** 명단 화면 HTML 하나에서 탈락 면접 결과를 읽습니다. 읽지 못하면 null */
export function readSpot(slug, html) {
  const h = clean(html);
  const week = h.match(/(\d{4}-\d{2}-\d{2}) 주 측정/)?.[1] ?? null;
  const label = (h.match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1] ?? slug).replace(/\s*\([^)]*\)\s*/g, ' ').replace(/ · /g, ' ').trim();
  const block = h.split('미리 보기: 추천 질문')[1]?.split('</details>')[0];
  if (!block) return null;
  const questions = [...block.matchAll(/Q\d+\. [^<]+? <span[^>]*>(\d+)곳 → (\d+)곳/g)];
  const keptLines = [...block.matchAll(/<p>남음: ([^<]+)<\/p>/g)].map((m) => m[1].split(', '));
  // 명단은 종합 순위 순서라 첫 이력서 링크가 종합 1위입니다.
  const leader = h.match(/aria-label="([^"]+?) 이력서"/)?.[1];
  if (!week || !leader || questions.length === 0 || keptLines.length === 0) return null;
  const last = keptLines.at(-1);
  const winner = block.match(/남은 곳: ([^<]+?) \(종합 (\d+)위\)/);
  return {
    slug,
    label,
    week,
    total: Number(questions[0][1]),
    questions: questions.length,
    left: last.length,
    leaderDropped: !last.includes(leader),
    winnerRank: winner ? Number(winner[2]) : null,
    names: { leader, winner: winner ? winner[1] : null },
  };
}

/** 자리별 결과를 집계합니다. 역전 사례만 이름을 남깁니다. */
export function summarize(spots) {
  const week = spots[0]?.week ?? null;
  const single = spots.filter((s) => s.winnerRank !== null);
  const highlights = [...single]
    .filter((s) => s.leaderDropped)
    .sort((a, b) => b.winnerRank - a.winnerRank)
    .slice(0, HIGHLIGHTS)
    .map((s) => ({ slug: s.slug, label: s.label, leader: s.names.leader, winner: s.names.winner, winnerRank: s.winnerRank }));
  return {
    weekStart: week,
    scope: '서울 식당 자리',
    rule: '자리마다 추천 질문을 같은 규칙(runElimination)으로 골라, AI 답변 원문에 근거가 없는 곳을 떨어뜨림',
    source: 'GenRank.com API v2 /questions/{slug}/results',
    total: spots.length,
    leaderDropped: spots.filter((s) => s.leaderDropped).length,
    leaderSurvived: spots.filter((s) => !s.leaderDropped).length,
    singleWinner: single.length,
    winnerIsLeader: single.filter((s) => s.winnerRank === 1).length,
    winnerRank10: single.filter((s) => s.winnerRank >= 10).length,
    highlights,
    spots: spots.map(({ slug, label, total, questions, left, leaderDropped, winnerRank }) => ({
      slug,
      label,
      total,
      questions,
      left,
      leaderDropped,
      winnerRank,
    })),
  };
}

function toMarkdown(s) {
  const pct = Math.round((s.leaderDropped / s.total) * 100);
  const rows = s.spots
    .map(
      (p) =>
        `| [${p.label}](https://oneul-hapgyeok.vercel.app/jobs/${p.slug}) | ${p.total}곳 → ${p.left}곳 (질문 ${p.questions}개) | ${
          p.leaderDropped ? '떨어짐' : '끝까지 남음'
        } | ${p.winnerRank ? `${p.winnerRank}위` : '여러 곳'} | [원문](https://www.genrank.com/ko-kr/q/${p.slug}) |`
    )
    .join('\n');
  return `# 서울 식당 자리 ${s.total}곳 탈락 면접 결과 (${s.weekStart} 주)

\`scripts/seoul-findings.mjs\`가 이 저장소 서버의 명단 화면을 자리마다 열어 모은 결과입니다. 손으로 적은 숫자가 없습니다.
규칙: ${s.rule}. 출처: ${s.source}.

- 종합 1위가 중간에 떨어진 자리: **${s.leaderDropped}곳 (${pct}%)**, 끝까지 남은 자리: ${s.leaderSurvived}곳
- 한 곳만 남은 ${s.singleWinner}곳 중 그곳이 종합 1위인 자리: ${s.winnerIsLeader}곳
- 종합 10위가 남은 자리: ${s.winnerRank10}곳
- 순위는 GenRank.com이 여러 AI의 답을 모아 매긴 **AI 추천 종합 순위**입니다. 맛이나 품질 순위가 아닙니다.
- 같은 주 안에서는 표의 자리 링크를 열면 실시간 API로 같은 결과가 나옵니다. 새 주가 되면 자료가 바뀌므로 스크립트를 다시 돌립니다.

| 자리 | 남은 수 | 종합 1위 | 남은 곳 순위 | GenRank |
|---|---|---|---|---|
${rows}
`;
}

async function main() {
  const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
  const slugs = [...new Set([...sitemap.matchAll(/\/jobs\/([^<\/]+)<\/loc>/g)].map((m) => decodeURIComponent(m[1])))].filter((s) =>
    MATCH.test(s)
  );
  console.log(`자리 ${slugs.length}곳`);
  const got = new Map();
  for (let pass = 1; pass <= 3 && got.size < slugs.length; pass++) {
    for (const slug of slugs) {
      if (got.has(slug)) continue;
      try {
        const res = await fetch(`${BASE}/jobs/${slug}`);
        const spot = res.ok ? readSpot(slug, await res.text()) : null;
        if (spot) got.set(slug, spot);
        console.log(`${slug}: ${spot ? `1위 ${spot.leaderDropped ? '떨어짐' : '남음'}, 남은 곳 ${spot.winnerRank ?? '-'}위` : `다시 시도 (${res.status})`}`);
      } catch (e) {
        console.log(`${slug}: 다시 시도 (${e.message})`);
      }
      await wait(DELAY);
    }
  }
  const spots = slugs.filter((s) => got.has(s)).map((s) => got.get(s));
  if (spots.length < slugs.length) {
    console.error(`${slugs.length - spots.length}곳을 읽지 못했어요. 숫자가 빠지지 않게 저장하지 않습니다.`);
    process.exit(1);
  }
  const weeks = new Set(spots.map((s) => s.week));
  if (weeks.size !== 1) {
    console.error(`측정 주가 섞였어요 (${[...weeks].join(', ')}). 다시 돌려 주세요.`);
    process.exit(1);
  }
  const summary = summarize(spots);
  fs.mkdirSync(path.join(ROOT, 'src/data'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'src/data/seoul-findings.json'), JSON.stringify(summary, null, 1) + '\n');
  fs.writeFileSync(path.join(ROOT, 'docs/seoul-findings.md'), toMarkdown(summary));
  console.log(`${summary.weekStart} 주: ${summary.total}곳 중 ${summary.leaderDropped}곳에서 종합 1위가 떨어짐`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  main();
}
