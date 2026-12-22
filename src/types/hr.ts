/**
 * GenRank API v2 (v2.11.2 공식 OpenAPI 스펙 기준) 및 오늘의 합격 도메인 타입 정의
 */

// === GenRank API v2 공식 스키마 ===

export interface GenRankMeta {
  api_version: string;
  language: 'ko' | 'en';
  scope: 'national' | 'regional';
  region_id: string | null;
  methodology_version: string | null;
  week_start: string | null;
  measured_at: string | null;
  generated_at: string;
}

export interface GenRankCategory {
  key: string;
  name_ko: string | null;
  name_en: string;
  level: number;
  geo_mode: 'city' | 'metro' | 'country' | null;
  parent_key: string | null;
  questions: number;
  regional_questions: number;
  brands: number;
  leaders: Array<{
    id: string;
    slug: string | null;
    name: string;
    score: number | null;
  }>;
  match: { kind: 'exact' | 'name' | 'question'; score: number } | null;
}

export interface GenRankCategoryQuestion {
  id: string;
  slug: string;
  text: string;
  intent: string | null;
  region_id: string | null;
  status: 'active' | 'retired';
  weeks_measured: number;
  gate: { published: boolean } | null;
}

export interface GenRankRegion {
  id: string;
  slug: string;
  level: 'sido' | 'sigungu' | 'district';
  parent_id: string | null;
  name_ko: string;
  name_en: string;
  aliases: string[];
  leaves: Array<{
    key: string;
    published: boolean;
    weeks_measured: number;
  }>;
}

export interface GenRankModelInfo {
  model_id: string;
  name: string;
  provider: string;
  weight: number | null;
  web_search: boolean;
  collection: 'api' | 'serp';
}

export interface GenRankResponseEntity {
  id: string;
  slug: string | null;
  name: string;
  rank: number;
  role: 'answer';
}

export interface GenRankCitation {
  url: string;
  domain: string | null;
  title: string | null;
  type: string | null;
}

export interface GenRankModelResponse {
  model_id: string;
  measured_at: string;
  week_start: string;
  route: 'direct' | 'openrouter' | 'batch';
  search_location: null;
  response_text: string;
  entities: GenRankResponseEntity[];
  citations: GenRankCitation[];
  status: 'ok' | 'empty' | 'failed';
}

export interface GenRankQuestionResultsResponse {
  question: {
    id: string;
    slug: string;
    text: string;
    status: 'active' | 'retired';
    replaced_by: string | null;
    region_id: string | null;
    intent: string | null;
    topic: string | null;
    categories: string[];
  };
  week_start: string | null;
  methodology_version: string | null;
  models: GenRankModelInfo[];
  responses: GenRankModelResponse[];
  cells_4w: {
    from_week: string | null;
    to_week: string | null;
    cells: Array<{
      model_id: string;
      trials: number;
      mentions: number;
      mean_rank: number | null;
      cited: number | null;
      entity_id: string;
    }>;
  };
  entities: Array<{ id: string; slug: string | null; name: string }>;
  meta: GenRankMeta;
}

export interface GenRankHistoryPoint {
  week_start: string;
  entity_id: string;
  model_id: string | null;
  mentioned: boolean;
  rank: number | null;
}

export interface GenRankQuestionHistoryResponse {
  meta: GenRankMeta;
  question: {
    slug: string;
    status: 'active' | 'retired';
  };
  entities: Array<{ id: string; slug: string | null; name: string }>;
  points: GenRankHistoryPoint[];
}

export interface GenRankRunsResponse {
  meta: GenRankMeta;
  runs: Array<{
    id: string;
    week_start: string;
    scope: 'national' | 'regional';
    language: 'ko' | 'en' | null;
    trigger_type: string;
    status: 'running' | 'completed' | 'failed';
    questions_total: number | null;
    questions_completed: number | null;
    started_at: string;
    completed_at: string | null;
  }>;
}

// === 오늘의 합격 도메인 모델 ===

export type DomainKind = 'restaurant' | 'product' | 'other';

export interface PositionOption {
  slug: string;
  kind: DomainKind;
  title: string;           // 예: "둘이 먹을 저녁" / "출퇴근용 무선 이어폰"
  groupLabel: string;      // 식당: 지역명 (예: "성수동"), 물건: 종류명 (예: "이어폰")
  groupId: string;         // region_id 또는 product type key
  situationLabel: string;  // 예: "둘이 먹을 저녁", "혼자 먹을 밥", "회식", "출퇴근 노이즈캔슬링"
  questionText: string;    // GenRank 질문 원문
  keywords: string[];      // 자유 입력 매칭용 키워드
  recommendedQuestions: string[];
  /** GenRank.com 카테고리 키 (출처 링크용, 예시 자리는 없음) */
  categoryKey?: string;
  /** false면 측정 기간이 짧아 GenRank.com이 임시 순위로 다루는 결과 */
  published?: boolean;
  /** 사람들이 이 지역을 부르는 이름들 (성동구 → 성수, 왕십리) */
  places?: string[];
  /** 물건 분야(예: products-home)의 GenRank 분류 키 */
  groupKey?: string;
  /** 지역별로도 측정한 종류라면 그 지역 주소들 (예: 미용실 → seoul-seongdong) */
  regions?: string[];
}

export type CandidateTrait =
  | '가장 많은 AI가 추천'
  | '순위가 가장 안 흔들림'
  | '이번 주에 새로 등장'
  | '한 AI만 추천';

export interface WeeklyRankEntry {
  weekStart: string;
  rank: number | null;
}

export interface CandidateProfile {
  id: string;
  slug: string | null;
  name: string;
  rank: number;
  previousRank: number | null;
  rankChange: number | null; // 양수: 상승, 음수: 하락, 0: 유지, null: 신규 등장
  isNewEntry: boolean;
  aiCount: number;
  totalAiCount: number;
  avgPosition: number;
  recommendedBy: Array<{
    modelId: string;
    modelName: string;
    position: number;
    excerpt: string;
  }>;
  citations: GenRankCitation[];
  /** candidate: 이 지원자를 다룬 출처, answers: 추천한 AI 답변 전체가 참고한 출처 */
  citationScope: 'candidate' | 'answers';
  weeklyHistory: WeeklyRankEntry[];
  volatility: number | null; // 낮을수록 안정적
  traits: CandidateTrait[];
  personaTag: string;        // 지원자 캐릭터 말투 라벨 (예: "든든한 베테랑", "신입 다크호스")
  summaryReason: string;     // AI 원문 기반 짧은 추천 이유 요약
}

export interface CandidateListPayload {
  mode: 'live' | 'demo';
  stale?: boolean;
  staleAt?: string | null;
  weekStart: string;
  position: PositionOption;
  candidates: CandidateProfile[];
  rankingFormula: string;
  notice: string;
}

export interface InterviewAnswer {
  candidateId: string;
  candidateName: string;
  personaTag: string;
  answer: string;
  grounded: boolean;
  sourceKind: 'rank_data' | 'ai_quote' | 'guess' | 'nearest';
  evidenceModels: string[];
}

export interface InterviewTurn {
  id: string;
  question: string;
  isCustom: boolean;
  answers: InterviewAnswer[];
}

export type RejectionReason =
  | '예산이 조금 부담돼요'
  | '분위기나 조건이 안 맞아요'
  | '다른 지원자도 보고 싶어요'
  | '오늘은 다른 메뉴/종류가 끌려요';

export interface ApprovalRequestPayload {
  v: 1;
  type: 'request';
  positionSlug: string;
  kind: DomainKind;
  groupLabel: string;
  situationLabel: string;
  weekStart: string;
  mode: 'live' | 'demo';
  candidateId: string;
  candidateName: string;
  rank: number;
  aiCount: number;
  totalAiCount: number;
  recommendedModels: string[];
  summaryReason: string;
  traits: CandidateTrait[];
}

export interface ApprovalDecisionPayload {
  v: 1;
  type: 'decision';
  positionSlug: string;
  candidateId: string;
  candidateName: string;
  approved: boolean;
  reason?: RejectionReason;
}

export interface HireRecord {
  id: string;
  isDemoSample?: boolean;
  hiredAt: string;
  weekStart: string;
  positionSlug: string;
  kind: DomainKind;
  groupLabel: string;
  situationLabel: string;
  candidateId: string;
  candidateName: string;
  /** GenRank.com 가게·제품 페이지 주소용 */
  candidateSlug?: string | null;
  rankAtHire: number;
  reason: string;
  mode: 'live' | 'demo';
  categoryKey?: string;
  /** 뽑을 때 쓴 탈락 면접 조건. 다음에 같은 조건으로 다시 뽑을 때 씁니다. */
  conditions?: string[];
}
