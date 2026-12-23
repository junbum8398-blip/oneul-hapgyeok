/**
 * interview.ts
 * 지원자(식당·물건·영화·앱 등) 면접 답변 생성 엔진.
 *
 * 핵심 원칙:
 * 1) 순위·변동·추천 AI 수 질문은 절대 생성하지 않고 데이터에서 직접 계산해 답한다.
 * 2) 추천 질문은 GenRank AI 답변 원문(excerpt)에 있는 문장으로 답한다.
 * 3) 모든 지원자가 답한다. 원문에 바로 답이 없으면 그렇다고 밝히고 가장 가까운 내용을 알려 준다.
 *    직접 질문은 키가 있으면 AI가 원문으로 미루어 답하고(ai-answer.ts), 미루어 본 답임을 표시한다.
 * 4) 직접 질문은 80자 제한, 프롬프트 인젝션 패턴을 무력화하여 오직 자료로만 취급한다.
 */

import { askAi } from '@/lib/ai-answer';
import { pickReasonSentence, splitSentences, stripLabel } from '@/lib/excerpt';
import type { CandidateProfile, DomainKind, InterviewAnswer } from '@/types/hr';

export const MAX_CUSTOM_QUESTION_LENGTH = 80;
export const MAX_CUSTOM_QUESTIONS_PER_SESSION = 5;

/** 짐작하면 곤란해서, 자료에 없으면 확인할 곳을 알려 주는 것들 */
const CHECK_FIRST: Array<{ question: RegExp; name: string }> = [
  { question: /주차|발렛/, name: '주차는' },
  { question: /영업|몇\s*시(?!간)|문\s*여|휴무/, name: '영업시간은' },
  { question: /예약|웨이팅|대기|줄\s*서/, name: '예약과 대기는' },
  { question: /가격|비싼|비싸|얼마|예산|요금/, name: '가격은' },
  { question: /어디|위치|주소|찾아가|가까/, name: '위치는' },
];

const RANK_QUESTION_PATTERNS = [
  /순위.*(흔들|변화|변동|오르|내리|몇|유지)/,
  /(흔들렸|지난주|몇\s*위|랭킹|등수|새로\s*등장)/,
];

const WHY_RECOMMENDED_PATTERNS = [
  /왜\s*추천/,
  /장점/,
  /추천\s*이유/,
  /강점/,
];

interface Topic {
  question: RegExp;
  /** 있으면 가장 먼저 쓰는 문장 (예: 금액이 적힌 문장) */
  best?: RegExp;
  /** 질문에 바로 답하는 문장 */
  strong: RegExp;
  /** 바로 답하는 문장이 없을 때만 쓰는, 관련 있는 문장 */
  weak?: RegExp;
}

// 위에서부터 먼저 맞는 주제를 씁니다. 좁은 주제(속도·예약)를 넓은 주제(메뉴)보다 앞에 둡니다.
const TOPICS: Topic[] = [
  { question: /영업|몇\s*시(?!간)|문\s*여|휴무/, best: /(영업|운영)\s*시간|\d{1,2}:\d{2}/, strong: /영업|휴무|오픈\s*시간|\d+\s*시까지|24시간|브레이크/ },
  { question: /어디|위치|주소|찾아가|가까/, best: /도보|출구|(대로|로|길)\s?\d+/, strong: /위치|인근|근처|역에서|골목|앞에|입구/ },
  { question: /주차|발렛/, strong: /주차|발렛/ },
  { question: /단점|아쉬|불편|안\s*좋/, strong: /단점|아쉬|불편|주의할|번거|다만|기능 제한|떨어[지져]/, weak: /약하|느리|느린|좁|묵직|피로|비싸|비싼|부족|시끄|웨이팅이 (길|잦)/ },
  { question: /가격|비싼|비싸|얼마|가성비|예산|저렴/, best: /[\d만천]\s*원/, strong: /가격|가성비|저렴|비싸|비싼/ },
  { question: /기능|특징|성능|뭐가\s*좋/, strong: /기능|성능|지원|갖췄|갖춘|탑재|특징/ },
  { question: /배터리|충전|하루\s*버티/, strong: /배터리|충전/ },
  { question: /무겁|무게|가벼|가볍|손목|휴대/, strong: /무게|\d\s*(kg|g)(?![a-z])|초경량/i, weak: /가벼|가볍|묵직|휴대/ },
  { question: /흡입/, strong: /흡입력/, weak: /먼지|필터/ },
  { question: /관리|먼지|필터|세척/, strong: /관리|먼지|필터|세척/ },
  { question: /지하철|소음|노이즈|노캔|출퇴근/, strong: /지하철|소음|노이즈캔슬링|노캔/, weak: /출퇴근|통화/ },
  { question: /예약|웨이팅|대기|줄\s*서/, strong: /예약|웨이팅|대기/, weak: /회전율/ },
  { question: /빨리|빠르|오래\s*걸|몇\s*분|시간.*걸/, strong: /(음식|조리|주문|식사).*(빠르|빨리|\d\s*분)|\d\s*분.*(나오|나와|걸리|걸립)|회전율/ },
  { question: /혼자|혼밥|1인/, strong: /혼자|혼밥|1인/, weak: /바 좌석|카운터|칸막이/ },
  { question: /여럿|회식|단체|모임|(?<!원)룸|몇\s*명/, strong: /여럿|회식|단체|(?<!원)룸|\d\s*명/ },
  { question: /둘이|둘\s|데이트|2인|커플/, strong: /둘이|2인|데이트|커플/, weak: /조용|분위기|대화/ },
  { question: /분위기|조용|시끄/, strong: /분위기|조용|조명|시끄|인테리어|감성|아늑|(?<!리)뷰|전망|한옥/, weak: /대화|공간|테라스|노포/ },
  { question: /어떤\s*(사람|자리)|누구|맞나요|어울/, best: /추천 대상|적합한 (사람|사용자)|잘 맞는 경우|[가-힣] 분(들)?[에께이은]/, strong: /에게|사람|사용자|가정|원한다면|중시한다면|데이트|모임|회식|혼밥|가족|부모님|상견례|(할|싶을|볼) 때/, weak: /적합|좋습니다|좋아요|무난|잘 맞/ },
  { question: /누구랑|언제\s*(가|보)/, strong: /가족|친구|연인|커플|아이|부모님|혼자|단체|봄|여름|가을|겨울|주말|야경|밤에|시즌/, weak: /좋습니다|좋아요|추천/ },
  { question: /내용인가|줄거리|볼\s*만한/, strong: /이야기|줄거리|다룬|다루|그린|그려|배경|주인공|소재|장르|명소|볼거리|풍경|전시|체험/, weak: /유명|매력|작품/ },
  { question: /인기/, strong: /인기|흥행|수상|평점|호평|명작|걸작|사랑받|히트|대표작|1위/, weak: /유명|화제|최고/ },
  { question: /잘하나/, strong: /전문|특화|강점|노하우|경험|숙련|꼼꼼|친절/, weak: /유명|대표|인기/ },
  { question: /무료/, best: /무료/, strong: /유료|구독|요금/ },
  { question: /혜택/, strong: /혜택|할인|적립|금리|캐시백|우대|무제한/ },
  { question: /메뉴|뭐\s*(먹|팔)|맛있/, best: /대표\s*메뉴|시그니처/, strong: /메뉴|전문점|유명/, weak: /요리|커피|라떼|빵|베이커리|디저트|케이크|브런치|국밥|찌개|갈비|한우|정식|덮밥|파스타|쌈|구이|찜|국수/ },
];

// 답이 아쉬운 점이면 자랑하는 말투로 감싸지 않습니다.
const DRAWBACK = /단점|아쉬|불편|주의할|느리|비싸|비싼|가격이 높|약하|시끄|부족|번거|제한|다만|기대치/;

// 어느 문장에나 나와서, 이 단어만 겹치면 질문에 답했다고 볼 수 없는 말
const GENERIC_WORDS = new Set([
  '저녁', '점심', '아침', '식당', '가게', '여기', '거기', '제품', '물건', '사용', '추천', '좋은', '먹기', '가기', '쓰기',
  '있나', '되나', '하나', '좋나', '어떤', '어때', '혹시', '정말', '조금', '많이', '무슨', '뭔가', '있어', '없나',
  '가능', '가능한가', '알려줘', '사장님', '얼마인가', '괜찮나', '자주', '제일', '가장',
]);

export function sanitizeCustomQuestion(raw: string): { ok: true; text: string } | { ok: false; error: string } {
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').trim();
  if (!cleaned) {
    return { ok: false, error: '질문을 입력해 주세요.' };
  }
  if (cleaned.length > MAX_CUSTOM_QUESTION_LENGTH) {
    return {
      ok: false,
      error: `직접 질문은 최대 ${MAX_CUSTOM_QUESTION_LENGTH}자까지 입력할 수 있어요.`,
    };
  }
  return { ok: true, text: cleaned };
}

export function isRankQuestion(question: string): boolean {
  return RANK_QUESTION_PATTERNS.some((rx) => rx.test(question));
}

function buildRankDataAnswer(candidate: CandidateProfile): InterviewAnswer {
  const models = candidate.recommendedBy.map((r) => r.modelName);
  const validRanks = candidate.weeklyHistory
    .filter((h) => h.rank !== null)
    .map((h) => `${h.weekStart.slice(5)} ${h.rank}위`);

  let movementText = '';
  if (candidate.isNewEntry) {
    movementText = `저는 이번 주에 처음 등장해 ${candidate.rank}위로 들어왔어요.`;
  } else if (candidate.rankChange === null) {
    movementText = `이번 주 ${candidate.rank}위이고, 비교할 지난주 순위 기록은 없어요.`;
  } else if (candidate.rankChange > 0) {
    movementText = `지난주 ${candidate.previousRank}위에서 이번 주 ${candidate.rank}위로 ${candidate.rankChange}계단 올랐어요.`;
  } else if (candidate.rankChange < 0) {
    movementText = `지난주 ${candidate.previousRank}위에서 이번 주 ${candidate.rank}위로 ${Math.abs(candidate.rankChange)}계단 내려왔어요.`;
  } else {
    movementText = `지난주에도 ${candidate.previousRank}위, 이번 주도 ${candidate.rank}위로 자리를 지켰어요.`;
  }

  const stabilityNote =
    candidate.volatility !== null
      ? candidate.volatility === 0
        ? ' 최근 몇 주 동안 순위가 한 번도 흔들리지 않았습니다.'
        : ` 최근 기록(${validRanks.slice(-4).join(' → ')}) 기준 주간 평균 변동폭은 ${candidate.volatility}계단이에요.`
      : '';

  return {
    candidateId: candidate.id,
    candidateName: candidate.name,
    personaTag: candidate.personaTag,
    answer: `${movementText} ${candidate.totalAiCount}개 AI 중 ${candidate.aiCount}곳(${models.join(', ')})이 추천해 줬어요.${stabilityNote}`,
    grounded: true,
    sourceKind: 'rank_data',
    evidenceModels: models,
  };
}

/**
 * AI 답변 원문에서 질문과 실제로 맞닿는 문장을 찾습니다.
 * 찾지 못하면 null을 반환하여 절대 지어내지 않도록 합니다.
 */
function findGroundedEvidence(
  candidate: CandidateProfile,
  question: string
): { sentence: string; models: string[] } | null {
  const excerpts = candidate.recommendedBy.filter((r) => r.excerpt.trim().length > 0);
  if (excerpts.length === 0) return null;

  // "왜 추천받았나요?"는 전체 추천 이유의 핵심 문장 사용
  if (WHY_RECOMMENDED_PATTERNS.some((rx) => rx.test(question))) {
    const first = excerpts[0];
    return { sentence: pickReasonSentence(first.excerpt), models: [first.modelName] };
  }

  const sentences = excerpts.flatMap((ex) =>
    splitSentences(ex.excerpt).map((sentence) => ({ sentence, model: ex.modelName }))
  );

  // 1) 아는 주제면 그 주제에 답하는 문장만 씁니다. 없으면 비슷한 말로 때우지 않고 모른다고 합니다.
  const topic = TOPICS.find((t) => t.question.test(question));
  if (topic) {
    const hit =
      (topic.best ? sentences.find((s) => topic.best!.test(s.sentence)) : undefined) ??
      sentences.find((s) => topic.strong.test(s.sentence)) ??
      (topic.weak ? sentences.find((s) => topic.weak!.test(s.sentence)) : undefined);
    return hit ? { sentence: hit.sentence, models: [hit.model] } : null;
  }

  // 2) 자유 질문: 핵심 단어의 절반 이상이 들어 있는 문장만 근거로 인정합니다.
  const words = [
    ...new Set(
      question
        .toLowerCase()
        .replace(/[^가-힣a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .map((w) => w.replace(/(인가요|한가요|은가요|나요|가요|까요|에서도|에서|에도|이랑|하고|까지|부터|으로|에게|은|는|이|가|을|를|도|에|의|로|랑)$/, ''))
        .filter((w) => w.length >= 2 && !GENERIC_WORDS.has(w))
    ),
  ];
  if (words.length === 0) return null;

  let best: { sentence: string; model: string; score: number } | null = null;
  for (const s of sentences) {
    const lower = s.sentence.toLowerCase();
    const score = words.filter((w) => lower.includes(w)).length;
    if (score / words.length >= 0.5 && score > (best?.score ?? 0)) best = { ...s, score };
  }
  return best ? { sentence: best.sentence, models: [best.model] } : null;
}

const hasFinalConsonant = (word: string) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 > 0;
};

/** 표나 목록의 "가격대: 1만 원." 을 말로 바꿉니다. 내용은 그대로 둡니다. */
export function labelToSpeech(sentence: string): string {
  const m = stripLabel(sentence).match(/^([가-힣][가-힣\s]{0,11}?)(?:\([^)]*\))?\s*:\s*(.+?)\.?$/);
  if (!m) {
    const plain = stripLabel(sentence).replace(/^\([^)]{1,20}\)\s*[–-]\s*/, '').replace(/ 때\.?$/, ' 때 어울려요.');
    // "솥밥 전문점." 처럼 명사로 끝난 문장만 말끝을 붙입니다.
    return /[가-힣]\.$/.test(plain) && !/(다|요|죠|음|함|때|임|됨|중)\.$/.test(plain) ? plain.replace(/\.$/, '입니다.') : plain;
  }
  const [, label, value] = m;
  if (/(다|요|죠|음|함|때)$/.test(value)) return `${value}.`;
  return `${label}${hasFinalConsonant(label) ? '은' : '는'} ${value}${/[가-힣)]$/.test(value) ? '입니다' : ''}.`;
}

function wrapInPersonaVoice(candidate: CandidateProfile, factSentence: string): string {
  const cleanFact = labelToSpeech(factSentence)
    .replace(new RegExp(`^${candidate.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(은|는|이|가)?\\s+`), '')
    .trim();

  if (DRAWBACK.test(cleanFact)) return `솔직하게 말씀드릴게요. ${cleanFact}`;
  if (candidate.rank === 1) return `면접관님, 자신 있게 말씀드릴게요! ${cleanFact}`;
  if (candidate.isNewEntry) return `이번 주 신입 지원자입니다! ${cleanFact}`;
  return `네, 말씀드리겠습니다. ${cleanFact}`;
}

/** 원문에 바로 답이 없을 때: 가장 가까운 내용을 알려 줍니다. 딱 맞는 답이 아니라는 안내는 화면이 답 아래에 붙입니다. */
function buildNearestAnswer(candidate: CandidateProfile, question: string): Pick<InterviewAnswer, 'answer' | 'evidenceModels'> {
  const check = CHECK_FIRST.find((c) => c.question.test(question));
  const lead = check ? `${check.name} 자료에 없으니 미리 확인해 주세요. ` : '';
  const source = candidate.recommendedBy.find((r) => r.excerpt.trim());
  if (!source) {
    return { answer: `${lead}AI ${candidate.totalAiCount}곳 중 ${candidate.aiCount}곳이 저를 추천했어요.`, evidenceModels: [] };
  }
  return { answer: `${lead}${labelToSpeech(pickReasonSentence(source.excerpt))}`, evidenceModels: [source.modelName] };
}

/**
 * 선택된 지원자 1~3명에게 동시에 질문하고 답변을 반환합니다.
 */
export async function answerInterviewQuestion(
  candidates: CandidateProfile[],
  question: string,
  isCustom = false,
  /** 사용량 제한에만 쓰는 방문자 구분 */
  visitor = 'unknown'
): Promise<InterviewAnswer[]> {
  // 1) 순위 관련 질문은 절대 생성하지 않고 데이터에서 직접 계산
  if (isRankQuestion(question)) {
    return candidates.map((c) => buildRankDataAnswer(c));
  }

  // 2) 직접 적은 질문이고 키가 있으면 AI에게 한 번에 묻습니다.
  const aiAnswers = isCustom ? await askAi(candidates, question, visitor) : null;

  return candidates.map((c) => {
    const who = { candidateId: c.id, candidateName: c.name, personaTag: c.personaTag };
    const ai = aiAnswers?.get(c.id);
    if (ai) {
      const fact = ai.basis === 'fact';
      return {
        ...who,
        answer: ai.answer,
        grounded: fact,
        sourceKind: fact ? 'ai_quote' : 'guess',
        evidenceModels: c.recommendedBy.filter((r) => r.excerpt.trim()).map((r) => r.modelName),
      };
    }

    // 3) 원문에서 답이 되는 문장을 찾고, 없으면 가장 가까운 내용을 알려 줍니다.
    const evidence = findGroundedEvidence(c, question);
    return evidence
      ? { ...who, answer: wrapInPersonaVoice(c, evidence.sentence), grounded: true, sourceKind: 'ai_quote', evidenceModels: evidence.models }
      : { ...who, ...buildNearestAnswer(c, question), grounded: false, sourceKind: 'nearest' };
  });
}

const QUESTION_POOL: Record<DomainKind, string[]> = {
  restaurant: [
    '대표 메뉴가 뭔가요?',
    '가격대는 어떤가요?',
    '분위기는 어떤가요?',
    '어떤 자리에 어울리나요?',
    '위치가 어디인가요?',
    '예약이나 웨이팅은 어떤가요?',
    '영업시간이 어떻게 되나요?',
    '주차 되나요?',
  ],
  product: [
    '단점이 뭔가요?',
    '가격대는 어떤가요?',
    '어떤 사람에게 맞나요?',
    '어떤 기능이 있나요?',
    '관리는 편한가요?',
  ],
  other: ['단점이 뭔가요?', '가격대는 어떤가요?', '어떤 사람에게 맞나요?'],
};

/**
 * 지금 앉은 지원자들이 실제로 답할 수 있는 질문만 추천합니다.
 * 많은 지원자가 답할 수 있는 질문을 앞에 두고, 아무도 답할 수 없는 질문은 뺍니다.
 */
export function recommendQuestions(
  candidates: CandidateProfile[],
  kind: DomainKind,
  preferred: string[] = [],
  max = 5
): Array<{ question: string; answerable: number }> {
  return [...new Set([...preferred, ...QUESTION_POOL[kind]])]
    .map((question) => ({
      question,
      answerable: candidates.filter((c) => findGroundedEvidence(c, question) !== null).length,
    }))
    .filter((q) => q.answerable > 0)
    .sort((a, b) => b.answerable - a.answerable)
    .slice(0, max);
}

export interface EvidenceRow {
  question: string;
  /** 명단 전체 지원자 수 */
  total: number;
  /** AI 답변 원문에 이 질문의 답이 있는 지원자 (순위 순) */
  hits: Array<{ id: string; name: string; sentence: string; model: string }>;
}

/**
 * 면접 결과표: 명단 전체를 한꺼번에 면접 본 결과입니다.
 * 질문마다 AI 답변 원문에 실제로 답이 있는 지원자만 고릅니다. 모두가 답하는 질문보다
 * 몇 곳만 답하는 질문(주차, 예약, 혼밥 …)이 고르는 데 도움이 되므로 그런 질문을 앞에 둡니다.
 * GenRank.com의 순위표만으로는 알 수 없는, 원문을 질문별로 다시 읽어야 나오는 사실입니다.
 */
export function buildEvidenceBoard(
  candidates: CandidateProfile[],
  kind: DomainKind,
  preferred: string[] = [],
  max = 3
): EvidenceRow[] {
  const total = candidates.length;
  if (total < 2) return [];
  return [...new Set([...preferred, ...QUESTION_POOL[kind]])]
    .filter((question) => !WHY_RECOMMENDED_PATTERNS.some((rx) => rx.test(question)) && !isRankQuestion(question))
    .map((question) => ({
      question,
      total,
      hits: candidates.flatMap((c) => {
        const ev = findGroundedEvidence(c, question);
        return ev ? [{ id: c.id, name: c.name, sentence: stripLabel(ev.sentence).replace(/^(은|는|이|가|을|를|도)\s+/, ''), model: ev.models[0] ?? '' }] : [];
      }),
    }))
    .filter((row) => row.hits.length > 0 && row.hits.length < total)
    .sort((a, b) => a.hits.length - b.hits.length)
    .slice(0, max);
}

export interface EliminationRound {
  question: string;
  /** 이 질문 전 남아 있던 수 */
  before: number;
  /** AI 원문에 답이 있어 남은 곳과 그 근거 */
  kept: EvidenceRow['hits'];
  /** 답이 없어 떨어진 곳 */
  dropped: Array<{ id: string; name: string }>;
}

/** 지금 남은 곳을 실제로 가를 수 있는 질문 (한 곳 이상 남고 한 곳 이상 떨어지는 질문) */
export function eliminationChoices(
  remaining: CandidateProfile[],
  kind: DomainKind,
  preferred: string[] = [],
  asked: string[] = []
): EvidenceRow[] {
  return buildEvidenceBoard(remaining, kind, preferred, Infinity).filter((row) => !asked.includes(row.question));
}

/** 질문 하나로 남은 곳을 거릅니다. 답이 있는 곳만 남습니다. */
export function eliminate(remaining: CandidateProfile[], row: EvidenceRow): EliminationRound {
  const keptIds = new Set(row.hits.map((h) => h.id));
  return {
    question: row.question,
    before: remaining.length,
    kept: row.hits,
    dropped: remaining.filter((c) => !keptIds.has(c.id)).map((c) => ({ id: c.id, name: c.name })),
  };
}

/**
 * 탈락 면접: 질문마다 AI 답변 원문에 근거가 없는 곳을 떨어뜨려 한 곳이 남을 때까지 묻습니다.
 * 질문은 한 번에 너무 많이 떨어뜨리지 않도록 남은 수의 3분의 1쯤 남기는 것을 고르고,
 * 마지막 질문은 한 곳만 남기는 것을 고릅니다. 가를 질문이 없으면 거기서 멈춥니다.
 */
export function runElimination(
  candidates: CandidateProfile[],
  kind: DomainKind,
  preferred: string[] = [],
  maxRounds = 3
): EliminationRound[] {
  const rounds: EliminationRound[] = [];
  let remaining = candidates;
  while (remaining.length > 1 && rounds.length < maxRounds) {
    const choices = eliminationChoices(remaining, kind, preferred, rounds.map((r) => r.question));
    if (choices.length === 0) break;
    const last = rounds.length === maxRounds - 1;
    const target = last ? 1 : Math.max(1, Math.round(remaining.length / 3));
    const row = choices.reduce((best, r) =>
      Math.abs(r.hits.length - target) < Math.abs(best.hits.length - target) ? r : best
    );
    const round = eliminate(remaining, row);
    rounds.push(round);
    const keptIds = new Set(round.kept.map((h) => h.id));
    remaining = remaining.filter((c) => keptIds.has(c.id));
  }
  return rounds;
}

/**
 * 정해 둔 질문을 차례로 적용합니다 (주소로 받은 조건, 같이 갈 사람이 붙인 조건).
 * 모두 떨어뜨리거나 아무도 떨어뜨리지 않는 질문은 건너뛰고 skipped에 남깁니다.
 */
export function applyQuestions(
  roster: CandidateProfile[],
  kind: DomainKind,
  questions: string[]
): { rounds: EliminationRound[]; remaining: CandidateProfile[]; skipped: string[] } {
  const rounds: EliminationRound[] = [];
  const skipped: string[] = [];
  let remaining = roster;
  for (const q of questions) {
    if (remaining.length <= 1) {
      skipped.push(q);
      continue;
    }
    const row = buildEvidenceBoard(remaining, kind, [q], Infinity).find((r) => r.question === q);
    if (!row || rounds.some((r) => r.question === q)) {
      skipped.push(q);
      continue;
    }
    const round = eliminate(remaining, row);
    rounds.push(round);
    const keptIds = new Set(round.kept.map((h) => h.id));
    remaining = remaining.filter((c) => keptIds.has(c.id));
  }
  return { rounds, remaining, skipped };
}

/** 이 질문 하나를 빼고 나머지 질문만 적용하면 누가 남는지 (어떤 질문이 선택을 바꿨는지 보여 줍니다) */
export function withoutQuestion(
  roster: CandidateProfile[],
  kind: DomainKind,
  questions: string[],
  drop: string
): CandidateProfile[] {
  return applyQuestions(roster, kind, questions.filter((q) => q !== drop)).remaining;
}

/** 종합 순위 1위가 어느 질문에서 근거 부족으로 떨어졌는지. 끝까지 남았으면 null */
export function leaderDrop(
  roster: CandidateProfile[],
  rounds: EliminationRound[]
): { name: string; question: string; index: number } | null {
  if (roster.length === 0) return null;
  const leader = roster.reduce((a, b) => (b.rank < a.rank ? b : a));
  const index = rounds.findIndex((r) => r.dropped.some((d) => d.id === leader.id));
  return index < 0 ? null : { name: leader.name, question: rounds[index].question, index };
}

export interface EvidenceGapStat {
  label: string;
  hits: number;
  total: number;
  silentPct: number;
}

export interface EvidenceGapDiscovery {
  stats: EvidenceGapStat[];
  leaderName: string;
  leaderAiCount: number;
  totalAiCount: number;
  /** GenRank 순위표만으로는 알 수 없는, AI 답변 원문 전체를 교차 분석해 찾은 근거 빈칸 요약 문장 */
  summary: string;
}

function shortTopicLabel(question: string): string {
  if (/가격|비싼/.test(question)) return '가격';
  if (/예약|웨이팅|대기/.test(question)) return '웨이팅·예약';
  if (/분위기|조용|시끄/.test(question)) return '분위기';
  if (/주차/.test(question)) return '주차';
  if (/혼밥|혼자/.test(question)) return '혼밥';
  if (/단점|아쉬/.test(question)) return '단점';
  if (/무게|무겁|배터리/.test(question)) return '무게·배터리';
  if (/무료|요금/.test(question)) return '요금·무료';
  return question.replace(/[?？].*$/, '').replace(/(은|는|이|가)\s*어떤가요.*$/, '').trim();
}

/**
 * AI 추천의 근거 빈칸(침묵률) 분석:
 * AI들이 추천한 전체 후보 가운데 실제 결정 조건(가격·웨이팅·분위기 등)에 대한 원문 근거가
 * 얼마나 비어 있는지, 그리고 종합 1위가 몇 개 AI의 합의를 받았는지 데이터에서 직접 계산합니다.
 */
export function summarizeEvidenceGaps(
  candidates: CandidateProfile[],
  kind: DomainKind,
  preferred: string[] = []
): EvidenceGapDiscovery | null {
  const total = candidates.length;
  if (total < 3) return null;
  const rows = buildEvidenceBoard(candidates, kind, preferred, 3);
  if (rows.length === 0) return null;

  const stats: EvidenceGapStat[] = rows.map((r) => ({
    label: shortTopicLabel(r.question),
    hits: r.hits.length,
    total,
    silentPct: Math.round(((total - r.hits.length) / total) * 100),
  }));

  const leader = candidates.reduce((a, b) => (b.rank < a.rank ? b : a));
  const totalAiCount = Math.max(leader.totalAiCount, 1);
  const gapParts = stats
    .slice(0, 3)
    .map((s) => `${s.label} ${s.hits}곳`)
    .join(' · ');

  return {
    stats,
    leaderName: leader.name,
    leaderAiCount: leader.aiCount,
    totalAiCount,
    // AI 서비스끼리 견주지 않고, 우리가 원문에서 찾은 근거만 셉니다.
    summary: `추천된 ${total}곳 중 AI 답변 원문에서 근거를 찾은 곳: ${gapParts}. 나머지는 이 조건을 물어도 답할 근거가 없어요.`,
  };
}

/**
 * 블라인드 채용 모드용 답변 마스킹:
 * 가게/제품 이름과 순위 숫자를 가려 유명세 편견 없이 AI 원문 근거만으로 비교하게 합니다.
 */
export function maskBlindAnswer(text: string, candidateName: string, alias: string): string {
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const name = candidateName.trim();
  let out = name ? text.replace(new RegExp(esc(name), 'gi'), alias) : text;
  // 이름을 이루는 한글 3자 이상 조각도 가립니다. '능동미나리'가 답에 '미나리곰탕'으로,
  // '소문난성수감자탕'이 '감자탕'으로 나오면 이름을 짐작할 수 있기 때문입니다. 긴 조각부터 바꿉니다.
  const pieces = new Set<string>();
  for (const tok of name.split(/\s+/)) {
    const chars = [...tok];
    if (chars.length < 3) continue;
    if (/^[가-힣]+$/.test(tok)) {
      for (let len = chars.length; len >= 3; len--)
        for (let i = 0; i + len <= chars.length; i++) pieces.add(chars.slice(i, i + len).join(''));
    } else pieces.add(tok);
  }
  for (const p of [...pieces].sort((a, b) => b.length - a.length)) {
    out = out.replace(new RegExp(esc(p), 'gi'), '○○○');
  }
  return out.replace(/\d+위/g, '비공개 순위');
}

/** 가기 전에 확인할 조건. question은 면접장 질문이고, ask는 그 근거가 AI 답에 없을 때 사람이 직접 물어볼 말입니다. */
const ASK_BEFORE_GOING: Record<DomainKind, Array<{ label: string; question: string; ask: string }>> = {
  restaurant: [
    { label: '예약·웨이팅', question: '예약이나 웨이팅은 어떤가요?', ask: '예약되나요? 웨이팅은 얼마나 되나요?' },
    { label: '영업시간', question: '영업시간이 어떻게 되나요?', ask: '오늘 몇 시까지 하나요? 브레이크 타임이나 쉬는 날이 있나요?' },
    { label: '주차', question: '주차 되나요?', ask: '주차 되나요?' },
    { label: '가격', question: '가격대는 어떤가요?', ask: '한 사람에 얼마 정도 나오나요?' },
    { label: '단점', question: '단점이 뭔가요?', ask: '가 본 사람 후기에서 아쉬운 점을 찾아보세요' },
  ],
  product: [
    { label: '단점', question: '단점이 뭔가요?', ask: '산 사람 후기에서 단점을 찾아보세요' },
    { label: '가격', question: '가격대는 어떤가요?', ask: '지금 최저가를 확인해 보세요' },
    { label: '관리', question: '관리는 편한가요?', ask: '관리·세척 방법을 확인해 보세요' },
  ],
  other: [
    { label: '단점', question: '단점이 뭔가요?', ask: '써 본 사람 후기에서 아쉬운 점을 찾아보세요' },
    { label: '가격', question: '가격대는 어떤가요?', ask: '지금 가격을 확인해 보세요' },
  ],
};

export interface SilentTopic {
  label: string;
  ask: string;
}

/**
 * AI가 말하지 않은 것: 남은 곳을 추천한 AI 답변 원문 어디에도 근거가 없는 조건과, 그래서 가기 전에 직접 물어볼 말.
 * 면접에서 거른 것과 같은 규칙(findGroundedEvidence)이라, 여기 나오는 조건은 그 조건으로 면접했다면 떨어졌을 조건입니다.
 */
export function silentTopics(candidate: CandidateProfile, kind: DomainKind): SilentTopic[] {
  return ASK_BEFORE_GOING[kind]
    .filter((t) => findGroundedEvidence(candidate, t.question) === null)
    .map(({ label, ask }) => ({ label, ask }));
}
