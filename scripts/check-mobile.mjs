#!/usr/bin/env node
/**
 * 화면 폭별 자동 검사 (Node 22 이상, 설치된 Chrome 또는 Edge만 씀. 추가 패키지 없음)
 *
 *   npm run build && npm start          # 다른 창에서
 *   node scripts/check-mobile.mjs       # 기본 주소 http://localhost:3000
 *   node scripts/check-mobile.mjs --url https://oneul-hapgyeok.vercel.app --out docs/mobile-check.md
 *
 * 폭 320/360/390/430/1024/1280px마다 아래를 실제 브라우저로 검사하고 결과를 마크다운 표로 씁니다.
 *  1. 가로 넘침: document.documentElement.scrollWidth <= 화면 폭
 *  2. 글자 잘림·화면 밖: 글자가 있는 요소가 화면 오른쪽 밖으로 나가거나, overflow로 잘려 숨은 글자가 있는지
 *  3. 누름 영역: 버튼·입력칸·단독 링크의 높이 44px 이상 (Apple HIG 44pt).
 *     문장 안 글자 링크는 WCAG 2.5.8의 '문장 속 링크' 예외로 따로 셉니다.
 *  4. 흐름: 첫 화면 → 지원자 명단 → 면접 질문 → 이력서 → 합격 확정 → 합격 통지서 그림(1080×1350)
 * 하나라도 FAIL이면 종료 코드 1.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : def;
};
const BASE = arg('url', 'http://localhost:3000').replace(/\/$/, '');
const OUT = arg('out', 'docs/mobile-check.md');
const WIDTHS = [320, 360, 390, 430, 1024, 1280];
const MIN_TAP = 44;
const PAGES = [
  ['첫 화면', '/'],
  ['전체 종류', '/categories'],
  ['지원자 명단·탈락 면접', '/jobs/places-dining--seoul-seongdong'],
  ['지원자 이력서', '/jobs/places-dining--seoul-seongdong/' + encodeURIComponent('소문난성수감자탕') + '-seoul-seongdong'],
];

const exe =
  process.env.CHROME_PATH ||
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].find((p) => fs.existsSync(p));
if (!exe) {
  console.error('Chrome이나 Edge를 찾지 못했어요. CHROME_PATH에 실행 파일 경로를 넣어 주세요.');
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'check-mobile-'));
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(exe, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank']);
const cleanup = () => {
  chrome.kill();
  setTimeout(() => fs.rmSync(profile, { recursive: true, force: true }), 500);
};

let target;
for (let i = 0; i < 60 && !target; i++) {
  await sleep(200);
  try {
    target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
  } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let seq = 0;
const pending = {};
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id) pending[m.id]?.(m);
};
const cdp = (method, params = {}) =>
  new Promise((r) => {
    pending[++seq] = r;
    ws.send(JSON.stringify({ id: seq, method, params }));
  });
// 페이지 안에서 실행. B(정규식)=버튼·링크 찾기, U(함수)=참이 될 때까지 기다리기
const run = async (body) => {
  const r = await cdp('Runtime.evaluate', {
    expression: `(async()=>{const B=re=>[...document.querySelectorAll('button,a')].find(e=>re.test(e.innerText)&&e.offsetParent!==null);const U=async(f,ms=10000)=>{const t=Date.now();while(Date.now()-t<ms){const v=f();if(v)return v;await new Promise(r=>setTimeout(r,100))}throw Error('기다림 초과: '+f)};${body}})()`,
    awaitPromise: true,
    returnByValue: true,
  });
  if (r.result.exceptionDetails) throw Error(r.result.exceptionDetails.exception?.description?.split('\n')[0] ?? 'script error');
  return r.result.result.value;
};
const setWidth = (w) =>
  cdp('Emulation.setDeviceMetricsOverride', { width: w, height: w < 768 ? 844 : 800, deviceScaleFactor: 1, mobile: w < 768 });
const open = async (url) => {
  await cdp('Page.navigate', { url });
  await sleep(300);
  await run(`await U(()=>document.readyState==='complete'&&document.querySelector('main'),20000);await document.fonts.ready;document.querySelectorAll('.animate-fade-up').forEach(e=>{e.style.animation='none';e.style.opacity=1})`);
  await sleep(400);
};

// 화면 한 장을 재는 코드 (페이지 안에서 실행)
const MEASURE = `
const vw = innerWidth;
const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
  return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('[aria-hidden="true"],.sr-only'); };
const inScroller = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll') return true; } return false; };
const label = (el) => (el.getAttribute('aria-label') || el.innerText || el.value || el.tagName).trim().replace(/\\s+/g, ' ').slice(0, 40);
// 1. 가로 넘침
const scrollWidth = document.documentElement.scrollWidth;
// 2. 글자 잘림·화면 밖
const clipped = [];
for (const el of document.querySelectorAll('body *')) {
  if (!visible(el) || inScroller(el)) continue;
  const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  if (!hasText) continue;
  const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
  if (r.right > vw + 1) clipped.push('화면 밖: ' + label(el));
  else if ((s.overflowX === 'hidden' || s.overflowX === 'clip') && el.scrollWidth > el.clientWidth + 1 && s.textOverflow !== 'ellipsis') clipped.push('잘림: ' + label(el));
}
// 3. 누름 영역
const small = []; let tapCount = 0, inlineLinks = 0;
for (const el of document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, summary')) {
  if (!visible(el)) continue;
  const s = getComputedStyle(el);
  if (el.tagName === 'A' && s.display === 'inline') { inlineLinks++; continue; }
  tapCount++;
  const r = el.getBoundingClientRect();
  if (Math.round(r.height) < ${MIN_TAP}) small.push(label(el) + ' (' + Math.round(r.width) + '×' + Math.round(r.height) + ')');
}
return { scrollWidth, vw, clipped: [...new Set(clipped)], small: [...new Set(small)], tapCount, inlineLinks };
`;

const results = []; // {width, page, scrollWidth, clipped, small, tapCount, inlineLinks}
const flows = []; // {width, ok, steps, error}
try {
  for (const w of WIDTHS) {
    await setWidth(w);
    for (const [name, p] of PAGES) {
      await open(BASE + p);
      const m = await run(MEASURE);
      results.push({ width: w, page: name, ...m });
      console.log(`${w}px ${name}: 넘침 ${m.scrollWidth}/${m.vw}, 잘림 ${m.clipped.length}, 44px 미만 ${m.small.length}/${m.tapCount}`);
    }
    // 4. 흐름
    const steps = [];
    try {
      await cdp('Network.clearBrowserCookies');
      await open(BASE + '/');
      await run(`localStorage.clear()`);
      await open(BASE + '/');
      await run(`(await U(()=>B(/이 자리 면접 보러 가기|바로 면접/))).click();await U(()=>B(/바로 면접 시작하기|선택한 \\d명 면접/))`);
      steps.push('명단');
      await run(`B(/바로 면접 시작하기|선택한 \\d명 면접/).click();(await U(()=>B(/대표 메뉴|왜 추천받았나요/))).click();await U(()=>/Q\\./.test(document.querySelector('main').innerText))`);
      steps.push('면접 답');
      await run(`(await U(()=>B(/^이력서$|이력서 보고 합격/))).click();await U(()=>B(/합격 정하기/))`);
      steps.push('이력서');
      await run(`B(/합격 정하기/).click();(await U(()=>B(/채용 확정/))).click();await U(()=>B(/통지서 그림/))`);
      steps.push('합격 확정');
      const size = await run(`window.__card=null;HTMLAnchorElement.prototype.click=function(){if(this.download)window.__card=this.href};navigator.canShare=()=>false;URL.revokeObjectURL=()=>{};
        B(/통지서 그림/).click();const href=await U(()=>window.__card);const img=new Image();img.src=href;await img.decode();return [img.naturalWidth,img.naturalHeight]`);
      if (size[0] !== 1080 || size[1] !== 1350) throw Error('통지서 크기 ' + size.join('×'));
      steps.push('통지서 1080×1350');
      const m = await run(MEASURE);
      results.push({ width: w, page: '합격 완료', ...m });
      flows.push({ width: w, ok: true, steps });
    } catch (e) {
      flows.push({ width: w, ok: false, steps, error: e.message });
    }
    console.log(`${w}px 흐름: ${flows.at(-1).ok ? 'PASS' : 'FAIL ' + flows.at(-1).error}`);
  }
} finally {
  cleanup();
}

// 결과 표
const pass = (b) => (b ? 'PASS' : '**FAIL**');
const byW = (w) => results.filter((r) => r.width === w);
const row = (title, f) => `| ${title} | ${WIDTHS.map((w) => f(w)).join(' | ')} |`;
const pagesChecked = [...new Set(results.map((r) => r.page))];
const lines = [
  '# 화면 폭별 자동 검사 결과',
  '',
  `\`node scripts/check-mobile.mjs --url ${BASE}\` 가 실제 브라우저(헤드리스 Chrome)로 잰 값입니다. 손으로 적은 숫자가 아닙니다.`,
  '',
  `- 검사한 때: ${new Date().toISOString().replace('T', ' ').slice(0, 16)} UTC`,
  `- 검사한 화면: ${pagesChecked.join(', ')} (각 폭마다)`,
  `- 누름 영역 기준: 높이 ${MIN_TAP}px 이상 (Apple HIG 44pt). 문장 속 글자 링크는 WCAG 2.5.8 예외로 따로 셈`,
  '',
  `| 검사 | ${WIDTHS.map((w) => w + 'px').join(' | ')} |`,
  `|---|${WIDTHS.map(() => '---').join('|')}|`,
  row('가로 넘침 없음 (scrollWidth = 화면 폭)', (w) => {
    const rs = byW(w);
    const max = Math.max(...rs.map((r) => r.scrollWidth));
    return `${pass(rs.every((r) => r.scrollWidth <= r.vw))} ${max}`;
  }),
  row('글자 잘림·화면 밖 없음', (w) => {
    const n = byW(w).reduce((s, r) => s + r.clipped.length, 0);
    return `${pass(n === 0)} ${n}곳`;
  }),
  row(`누름 영역 ${MIN_TAP}px 이상`, (w) => {
    const rs = byW(w);
    const bad = rs.reduce((s, r) => s + r.small.length, 0);
    const all = rs.reduce((s, r) => s + r.tapCount, 0);
    return `${pass(bad === 0)} ${all - bad}/${all}`;
  }),
  row('첫 화면 → 명단 → 면접 → 이력서 → 합격', (w) => pass(flows.find((f) => f.width === w)?.steps.includes('합격 확정'))),
  row('합격 통지서 그림 1080×1350', (w) => pass(flows.find((f) => f.width === w)?.ok)),
  row('(참고) 문장 속 글자 링크 수', (w) => String(byW(w).reduce((s, r) => s + r.inlineLinks, 0))),
  '',
];
const problems = [];
for (const r of results) {
  for (const c of r.clipped) problems.push(`- ${r.width}px ${r.page}: ${c}`);
  for (const s of r.small) problems.push(`- ${r.width}px ${r.page}: ${MIN_TAP}px 미만 ${s}`);
}
for (const f of flows) if (!f.ok) problems.push(`- ${f.width}px 흐름: ${f.steps.join(' → ') || '시작'}에서 멈춤 (${f.error})`);
lines.push(problems.length ? '## 걸린 곳\n\n' + problems.join('\n') : '걸린 곳 없음.', '');
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, lines.join('\n'));
console.log(`\n${OUT} 에 썼어요. 걸린 곳 ${problems.length}개.`);
process.exit(problems.length ? 1 : 0);
