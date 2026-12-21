/**
 * excerpt.ts
 * AI 답변 원문에서 "이 지원자를 설명한 부분"만 골라냅니다.
 *
 * AI마다 답변 모양이 다릅니다(제목+설명, 겹친 목록, 표, 한 줄 요약). 그래서 글자 위치가 아니라
 * 문서의 층(제목 > 문단 > 목록 > 안쪽 목록)을 따라가며 각 줄의 주인을 정합니다.
 * 주인을 확실히 알 수 없는 줄은 버립니다. 다른 가게 얘기를 자기 얘기처럼 답하는 것보다 모른다고 하는 편이 낫습니다.
 */

export interface NamedEntity {
  id: string;
  name: string;
}

const EXCERPT_MAX = 700;

/** 같은 이름을 한글로도 영어로도 쓰므로 비교할 때만 한쪽으로 맞춥니다. */
const SAME_WORD: Array<[RegExp, string]> = [
  [/samsung|삼성전자/g, '삼성'], [/apple/g, '애플'], [/sony/g, '소니'], [/airpods?/g, '에어팟'], [/galaxy/g, '갤럭시'],
  [/buds/g, '버즈'], [/dreame/g, '드리미'], [/mova/g, '모바'], [/roborock/g, '로보락'], [/xiaomi/g, '샤오미'],
  [/anker/g, '앤커'], [/dyson/g, '다이슨'], [/ecovacs|에코벡스/g, '에코백스'], [/pro(?![a-z])/g, '프로'], [/tapo/g, '타포'],
];
const MAKER = /^(삼성|애플|소니|드리미|모바|로보락|샤오미|앤커|다이슨|에코백스)/;

export function canon(text: string): string {
  let t = text.toLowerCase();
  for (const [from, to] of SAME_WORD) t = t.replace(from, to);
  return t.replace(/[^\p{L}\p{N}]+/gu, '');
}

const withoutParens = (text: string) => text.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ');

/** 이름 그대로인 것과, 지점명·제조사를 뺀 짧은 이름 */
function aliasesOf(name: string): { full: string[]; short: string[] } {
  const full = [canon(name), canon(withoutParens(name))];
  const inner = name.match(/\(([^)]*)\)/)?.[1] ?? '';
  if (/^[가-힣\s]{3,}$/.test(inner) && !/(점|역|인근|근처|전문점|시리즈)$/.test(inner.trim())) full.push(canon(inner));

  const words = withoutParens(name).trim().split(/\s+/);
  const short: string[] = [];
  if (words.length >= 3 || (words.length === 2 && /점$/.test(words[1]))) short.push(canon(words.slice(0, -1).join(' ')));
  const noMaker = full[1].replace(MAKER, '');
  if (noMaker !== full[1] && noMaker.length >= 4) short.push(noMaker);
  return { full: [...new Set(full)].filter((a) => a.length > 0), short: short.filter((a) => a.length >= 2) };
}

function cleanText(text: string): string {
  return text
    .replace(/\(\s*\[[^\]]*\]\([^)]*\)\s*\)/g, '') // ([site.com](https://...)) 각주
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[\s*\d+(?:\s*,\s*\d+)*\s*\]/g, '') // [1], [1, 2]
    .replace(/\[강조 표시 (?:시작|끝)\]/g, '')
    .replace(/\s?_[\w-]{10,}/g, '')
    .replace(/&amp;/g, '&')
    .replace(/\\~/g, '~')
    .replace(/[*`]+/g, '')
    .replace(/\s+([.,!?])/g, '$1')
    .replace(/\.{2,}/g, '.')
    .replace(/\s+/g, ' ')
    .trim();
}

export function splitSentences(text: string): string[] {
  return text.split(/(?<=[.!?。])\s+/).map((s) => s.trim()).filter(Boolean);
}

const PARTICLE = /^(은|는|이|가|도|의|에서|에|입니다|예요|이에요)/;

/** 이름 뒤에 남은 글자가 "같은 이름"으로 봐도 되는 것인지 */
function tailIsFine(alias: string, tail: string): boolean {
  if (!tail) return true;
  if (/\d$/.test(alias) && /^\d/.test(tail)) return false; // XM5 와 XM50
  if (alias.length >= 4) return true;
  return PARTICLE.test(tail) || /점$/.test(tail) || (alias.length === 3 && tail.length <= 3);
}

interface Matcher {
  /** 글이 어떤 지원자의 이름으로 시작하는지 */
  startsWith: (text: string) => string | null;
  /** 글 속에 이 지원자가 아닌 다른 지원자가 나오는지 */
  mentionsOther: (text: string, ownId: string) => boolean;
  /** "소니 WF-1000XM6입니다."처럼 이름뿐인 문장인지 */
  isOnlyName: (text: string, ownId: string) => boolean;
}

function buildMatcher(inAnswer: NamedEntity[], everyone: NamedEntity[]): Matcher {
  const here = inAnswer.map((e) => ({ id: e.id, ...aliasesOf(e.name) }));
  const fullOwner = new Map(here.flatMap((e) => e.full.map((a) => [a, e.id] as const)));
  const shortCount = new Map<string, number>();
  for (const e of here) for (const a of new Set(e.short)) shortCount.set(a, (shortCount.get(a) ?? 0) + 1);

  const own: Array<[string, string]> = [...fullOwner];
  for (const e of here) {
    for (const a of e.short) if (!fullOwner.has(a) && shortCount.get(a) === 1) own.push([a, e.id]);
  }
  own.sort((a, b) => b[0].length - a[0].length);

  const ids = new Set(inAnswer.map((e) => e.id));
  const all = everyone.map((e) => ({ id: e.id, full: aliasesOf(e.name).full }));
  const strangers = all.filter((e) => !ids.has(e.id)).flatMap((e) => e.full);

  return {
    startsWith(text) {
      for (const variant of [canon(withoutParens(text)), canon(text)]) {
        const hit = own.find(([a]) => variant.startsWith(a) && tailIsFine(a, variant.slice(a.length)));
        if (hit && !strangers.some((s) => s.length > hit[0].length && variant.startsWith(s))) return hit[1];
      }
      return null;
    },
    isOnlyName(text, ownId) {
      const t = canon(text);
      return own.some(([a, id]) => id === ownId && t.startsWith(a) && t.length - a.length <= 4);
    },
    mentionsOther(text, ownId) {
      const t = canon(text);
      const mine = own.filter(([, id]) => id === ownId).map(([a]) => a);
      return all.some(
        (e) => e.id !== ownId && e.full.some((a) => a.length >= 3 && t.includes(a) && !mine.some((m) => m.includes(a)))
      );
    },
  };
}

interface Lead {
  owner: string | null;
  /** 여러 이름을 한꺼번에 묶은 줄 (누구 얘기인지 가를 수 없음) */
  shared: boolean;
  rest: string;
}

/** "가성비: 드리미 L10s — 설명"처럼 앞머리 두 칸까지 이름을 찾습니다. */
function readLead(line: string, m: Matcher): Lead {
  let rest = line;
  for (let i = 0; i < 2; i++) {
    const bold = rest.match(/^\*\*(.+?)\*\*\s*(.*)$/);
    const plain = rest.match(/^(.{1,60}?)(?:\s*[:：]\s+|\s*[:：]$|\s+[—–-]\s+)(.*)$/);
    const boldHasColon = bold?.[1].match(/^(.{1,30}?)(?:[:：]|\s[—–-]\s|\s*➡️?|\s*→)\s*(.+)$/u);
    let head: string;
    let next: string;
    if (bold && boldHasColon && !m.startsWith(bold[1])) {
      head = boldHasColon[1];
      next = `**${boldHasColon[2]}** ${bold[2]}`;
    } else if (bold) {
      head = bold[1];
      next = bold[2];
    } else if (plain) {
      head = plain[1];
      next = plain[2];
    } else {
      head = rest;
      next = '';
    }
    head = cleanText(head);
    const owner = m.startsWith(head);
    if (owner) {
      const whole = !bold && !plain;
      const bare = splitSentences(withoutParens(head))[0] ?? '';
      const joined = /^[,、/·]/.test(next.trim()) || /^(와|과|이나|나|랑)\s/.test(next);
      const aside = whole && /(근처|인근|옆|주변)\S*\s+다른|말고|대신|보다/.test(bare); // "○○ 근처의 다른 집은"
      const shared = joined || aside || (!whole && /\s\/\s|,\s/.test(bare)) || m.mentionsOther(bare, owner);
      return {
        owner: shared ? null : owner,
        shared,
        rest: whole && !isTitle(head) ? head : next.replace(/^[\s:：—–-]+/, ''),
      };
    }
    if (!next) break;
    rest = next.replace(/^[\s:：—–-]+/, '');
  }
  return { owner: null, shared: false, rest: line };
}

function isTitle(text: string): boolean {
  return text.length <= 45 && !/(다|요|죠|음|함)[.!]?$|[.!?]$/.test(text);
}

const HEADING = 0;
const TITLE_LINE = 9;
const PARAGRAPH = 10;
const LIST = 11;

const isTableRow = (line: string) => /^\s*\|.*\|/.test(line) || (line.match(/\s\|\s/g)?.length ?? 0) >= 2;
const cellsOf = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

/** 답변 하나를 지원자별 설명으로 나눕니다. */
export function extractExcerpts(
  responseText: string,
  inAnswer: NamedEntity[],
  everyone: NamedEntity[] = inAnswer
): Map<string, string> {
  const m = buildMatcher(inAnswer, everyone);
  const facts = new Map<string, string[]>();
  const add = (owner: string, raw: string) => {
    for (const part of splitSentences(cleanText(raw))) {
      // 괄호 안에서 문장이 끊기면 열린 괄호부터 지웁니다.
      const open = part.lastIndexOf('(');
      const sentence = open > 0 && open > part.lastIndexOf(')') ? part.slice(0, open).trim() : part.replace(/^[^(]*\)\.?$/, '');
      const latin = sentence.match(/[a-z]/gi)?.length ?? 0;
      if (latin > 40 && latin > (sentence.match(/[가-힣]/g)?.length ?? 0)) continue; // 영어 원문 인용
      // 다른 지원자나 전작 얘기로 넘어가면, 그 줄의 나머지도 누구 얘기인지 알 수 없어 버립니다.
      if (m.mentionsOther(sentence, owner) || /전작|이전 모델|\?$/.test(sentence)) break;
      if (!/[가-힣]/.test(sentence) || sentence.length < 2 || m.isOnlyName(sentence, owner)) continue;
      const list = facts.get(owner) ?? [];
      const text = /[.!?。]$/.test(sentence) ? sentence : `${sentence.replace(/[:,]$/, '')}.`;
      if (!list.includes(text)) list.push(text);
      facts.set(owner, list);
    }
  };

  const stack: Array<{ depth: number; owner: string | null }> = [];
  let header: string[] | null = null;

  for (const raw of responseText.split(/\n/)) {
    if (!raw.trim()) continue;

    if (isTableRow(raw)) {
      const cells = cellsOf(raw);
      if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;
      if (!header) {
        header = cells;
        continue;
      }
      const columns = header.map((h) => m.startsWith(cleanText(h)));
      if (columns.filter(Boolean).length >= 2) {
        // 제품이 가로로 놓인 비교표
        cells.forEach((c, i) => {
          const owner = i > 0 ? columns[i] : null;
          if (owner && c) add(owner, `${cleanText(cells[0])}: ${c}`);
        });
        continue;
      }
      const at = cells.slice(0, 2).findIndex((c) => readLead(c, m).owner);
      const owner = at >= 0 ? readLead(cells[at], m).owner : null;
      if (owner) {
        cells.forEach((c, i) => {
          const value = cleanText(c);
          if (i <= at || !value || value === '-') return;
          add(owner, `${cleanText(header![i] ?? '')}: ${value}`);
        });
      }
      continue;
    }
    header = null;
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(raw)) {
      stack.length = 0;
      continue;
    }

    const shape = raw.match(/^(\s*)(?:(#{1,6})\s+|([-*•·])\s+|(\d+[.)])\s+|(>)\s*)?(.*)$/)!;
    const indent = shape[1].replace(/\t/g, '    ').length;
    let body = shape[6].trim();
    if (shape[2]) body = body.replace(/^\d+[.)]\s*/, '');
    body = body.replace(/^[^\p{L}\p{N}*[("'‘“]+/u, '');
    if (!body || /^\[[^\n]*\]\(https?:[^)]*\)$/.test(body)) continue; // 상품·지도 링크만 있는 줄

    const lead = readLead(body, m);
    let depth: number;
    if (shape[2]) depth = HEADING + shape[2].length;
    else if (shape[3]) depth = LIST + indent;
    else if (shape[4]) depth = LIST + indent - 0.5;
    else if (indent >= 2 && stack.length > 0) depth = LIST + indent;
    else depth = isTitle(cleanText(body)) ? TITLE_LINE : PARAGRAPH;

    while (stack.length > 0 && stack[stack.length - 1].depth >= depth) stack.pop();
    const parent = stack[stack.length - 1]?.owner ?? null;
    // 이름이 묶인 줄이나 새 제목 아래의 내용은 위 주인 것으로 치지 않습니다.
    const owner = lead.owner ?? (lead.shared || depth < TITLE_LINE ? null : parent);
    stack.push({ depth, owner });
    if (!owner) continue;
    if (lead.owner && !lead.rest) continue;
    add(owner, lead.owner ? lead.rest : body);
  }

  const result = new Map<string, string>();
  for (const [id, list] of facts) {
    let text = '';
    for (const s of list) {
      if (text && text.length + s.length > EXCERPT_MAX) break;
      text = text ? `${text} ${s}` : s;
    }
    result.set(id, text);
  }
  return result;
}

/** 주소·영업시간보다 "왜 좋은지"가 담긴 문장을 대표로 고릅니다. */
export function pickReasonSentence(excerpt: string): string {
  const sentences = splitSentences(excerpt);
  const useful = sentences.filter(
    (s) => s.length >= 12 && !/^(위치|주소|영업|운영|평점|가격|주차)|\d{2,3}-\d{3,4}-\d{4}|(대로|로|길)\s?\d+/.test(s)
  );
  return stripLabel(useful[0] ?? sentences[0] ?? '');
}

/** "특징: ~", "추천 이유: ~"처럼 말로 옮길 때 필요 없는 이름표를 뗍니다. */
export function stripLabel(sentence: string): string {
  return sentence.replace(/^(주요\s*)?(특징|추천\s*이유|추천\s*포인트|추천|장점)\s*[:：]\s*/, '');
}
