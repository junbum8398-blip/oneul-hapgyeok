/**
 * demo-data.ts
 * GENRANK_API_KEY가 없을 때 전체 흐름을 체험할 수 있는 예시 데이터셋.
 * 실제 브랜드·가게명 대신 가짜 이름("국밥집 A", "무선 이어폰 알파" 등)을 사용하며,
 * GenRank API v2의 공식 응답 스키마(QuestionResultsResponse, QuestionHistoryResponse)와 동일한 구조로 제공합니다.
 */

import { DEMO_EXTRAS } from '@/lib/demo-extra';
import type {
  GenRankModelInfo,
  GenRankQuestionHistoryResponse,
  GenRankQuestionResultsResponse,
  PositionOption,
} from '@/types/hr';

export const DEMO_WEEK_START = '2026-12-20';
const DEMO_WEEKS = ['2026-11-29', '2026-12-06', '2026-12-13', '2026-12-20'];

export const DEMO_MODELS: GenRankModelInfo[] = [
  { model_id: 'model-a', name: 'ChatGPT', provider: 'OpenAI', weight: 1, web_search: true, collection: 'api' },
  { model_id: 'model-b', name: 'Gemini', provider: 'Google', weight: 1, web_search: true, collection: 'api' },
  { model_id: 'model-c', name: 'Claude', provider: 'Anthropic', weight: 1, web_search: true, collection: 'api' },
  { model_id: 'model-d', name: '네이버 AI 브리핑', provider: 'Naver', weight: 1, web_search: true, collection: 'api' },
  { model_id: 'model-e', name: '네이버 AI탭', provider: 'Naver', weight: 1, web_search: true, collection: 'api' },
  { model_id: 'model-f', name: '구글 AI 개요', provider: 'Google', weight: 1, web_search: true, collection: 'api' },
];

export const DEMO_POSITIONS: PositionOption[] = [
  {
    slug: 'dinner-for-two--seongsu',
    kind: 'restaurant',
    title: '성수동 둘이 먹을 저녁',
    groupLabel: '성수동',
    groupId: 'seongsu',
    situationLabel: '둘이 먹을 저녁',
    questionText: '성수동에서 둘이 저녁 먹기 좋은 식당 추천해줘',
    keywords: ['성수', '성수동', '둘이', '데이트', '저녁', '식당', '맛집', '파스타', '양식', '스테이크'],
    recommendedQuestions: [
      '대표 메뉴가 뭔가요?',
      '둘이 가기 좋나요?',
      '예약이나 웨이팅은 어떤가요?',
    ],
  },
  {
    slug: 'solo-meal--gangnam',
    kind: 'restaurant',
    title: '강남역 혼자 먹을 밥',
    groupLabel: '강남역',
    groupId: 'gangnam',
    situationLabel: '혼자 먹을 밥',
    questionText: '강남역에서 혼자 빠르게 저녁 먹기 좋은 식당 추천해줘',
    keywords: ['강남', '강남역', '혼밥', '혼자', '국밥', '빠르게', '저녁', '점심', '식당'],
    recommendedQuestions: [
      '대표 메뉴가 뭔가요?',
      '혼자 앉기 편한가요?',
      '음식이 빨리 나오나요?',
    ],
  },
  {
    slug: 'team-dinner--yeouido',
    kind: 'restaurant',
    title: '여의도 여럿이 회식',
    groupLabel: '여의도',
    groupId: 'yeouido',
    situationLabel: '회식·여럿이 모임',
    questionText: '여의도에서 여럿이 회식하기 좋은 식당 추천해줘',
    keywords: ['여의도', '회식', '여럿이', '단체', '모임', '고기', '룸', '식당'],
    recommendedQuestions: [
      '대표 메뉴가 뭔가요?',
      '여럿이 앉을 수 있나요?',
      '단체 예약이 되나요?',
    ],
  },
  {
    slug: 'wireless-earbuds-commute',
    kind: 'product',
    title: '출퇴근용 무선 이어폰',
    groupLabel: '이어폰',
    groupId: 'earbuds',
    situationLabel: '출퇴근·노이즈캔슬링',
    questionText: '지하철 출퇴근할 때 쓰기 좋은 무선 이어폰 추천해줘',
    keywords: ['이어폰', '무선', '지하철', '출퇴근', '노이즈캔슬링', '노캔', '블루투스'],
    recommendedQuestions: [
      '단점이 뭔가요?',
      '지하철에서 괜찮나요?',
      '배터리는 오래 가나요?',
    ],
  },
  {
    slug: 'cordless-vacuum-home',
    kind: 'product',
    title: '가벼운 무선 청소기',
    groupLabel: '청소기',
    groupId: 'vacuum',
    situationLabel: '가벼움·원룸/가정용',
    questionText: '손목에 무리 덜 가는 가벼운 무선 청소기 추천해줘',
    keywords: ['청소기', '무선청소기', '가벼운', '원룸', '손목', '흡입력'],
    recommendedQuestions: [
      '단점이 뭔가요?',
      '무겁나요?',
      '흡입력과 관리가 편한가요?',
    ],
  },
  {
    slug: 'laptop-portable-work',
    kind: 'product',
    title: '휴대용 작업 노트북',
    groupLabel: '노트북',
    groupId: 'laptop',
    situationLabel: '카페·문서/개발 휴대용',
    questionText: '들고 다니며 문서 작업과 코딩하기 좋은 가벼운 노트북 추천해줘',
    keywords: ['노트북', '랩탑', '가벼운', '휴대용', '코딩', '문서', '배터리', '카페'],
    recommendedQuestions: [
      '단점이 뭔가요?',
      '무겁나요?',
      '배터리로 하루 버티나요?',
    ],
  },
];

interface DemoCandidateSeed {
  id: string;
  slug: string;
  name: string;
  modelPositions: Record<string, number>;
  historyRanks: Array<number | null>; // 지난 주차의 순서 힌트: [11-29, 12-06, 12-13] (이번 주는 답변에서 계산)
  snippets: Record<string, string>;
  citations: Array<{ url: string; domain: string; title: string }>;
}

const DEMO_SEEDS: Record<string, DemoCandidateSeed[]> = {
  'dinner-for-two--seongsu': [
    {
      id: 'ent-ss-1',
      slug: 'pasta-house-b',
      name: '파스타 하우스 B',
      modelPositions: { 'model-a': 1, 'model-b': 1, 'model-c': 2, 'model-d': 1, 'model-e': 2, 'model-f': 1 },
      historyRanks: [1, 1, 1, 1],
      snippets: {
        'model-a': '파스타 하우스 B는 대표 메뉴인 트러플 크림 생면 파스타와 부라타 샐러드가 유명합니다. 조명이 은은하고 2인 테이블 간격이 넉넉해 둘이 조용히 저녁 먹기 좋습니다.',
        'model-b': '파스타 하우스 B는 생면 파스타가 대표 메뉴이며, 캐치테이블 사전 예약을 권장합니다. 저녁 피크 시간에는 현장 웨이팅이 30분 이상 생길 수 있습니다.',
        'model-c': '파스타 하우스 B는 둘이 대화하기 좋은 차분한 분위기와 와인 페어링 메뉴가 강점입니다.',
      },
      citations: [
        { url: 'https://example.com/seongsu-pasta-b-review', domain: 'example.com', title: '성수동 생면 파스타 하우스 B 방문 후기 (예시 출처)' },
        { url: 'https://example.com/seongsu-dinner-guide', domain: 'example.com', title: '성수동 2인 저녁 식당 모음 (예시 출처)' },
      ],
    },
    {
      id: 'ent-ss-2',
      slug: 'woodfire-bistro-c',
      name: '화덕 비스트로 C',
      modelPositions: { 'model-a': 2, 'model-b': 3, 'model-c': 1, 'model-d': 2, 'model-e': 1 },
      historyRanks: [3, 3, 3, 2],
      snippets: {
        'model-a': '화덕 비스트로 C는 장작 화덕에 구운 마르게리타 피자와 양갈비 스테이크가 대표 메뉴입니다. 오픈 키친 바 좌석이 있어 둘이 나란히 앉아 식사하기 좋습니다.',
        'model-c': '화덕 비스트로 C는 예약 없이 방문하면 대기가 길어 저녁 시간대에는 예약 후 방문하는 편이 안전합니다.',
      },
      citations: [
        { url: 'https://example.com/woodfire-c', domain: 'example.com', title: '화덕 비스트로 C 메뉴 및 예약 안내 (예시 출처)' },
      ],
    },
    {
      id: 'ent-ss-3',
      slug: 'hanwoo-table-d',
      name: '숙성 그릴 D',
      modelPositions: { 'model-a': 3, 'model-b': 2, 'model-d': 3, 'model-f': 2 },
      historyRanks: [2, 4, 2, 3],
      snippets: {
        'model-a': '숙성 그릴 D는 직원이 직접 구워 주는 숙성 등심과 솥밥이 대표 메뉴입니다. 냄새 배임이 적은 환기 시설 덕분에 둘이 깔끔하게 저녁 식사하기 좋습니다.',
        'model-b': '숙성 그릴 D는 주말 저녁에는 사전 예약이 빨리 마감되는 편입니다.',
      },
      citations: [
        { url: 'https://example.com/grill-d', domain: 'example.com', title: '숙성 그릴 D 저녁 코스 정리 (예시 출처)' },
      ],
    },
    {
      id: 'ent-ss-4',
      slug: 'soba-atelier-e',
      name: '소바 공방 E',
      modelPositions: { 'model-b': 4, 'model-c': 3, 'model-e': 3 },
      historyRanks: [null, null, null, 4], // 이번 주에 새로 등장!
      snippets: {
        'model-b': '소바 공방 E는 자가제면 온소바와 바삭한 새우 텐동이 대표 메뉴입니다. 최근 2인 세트 메뉴를 출시해 부담 없이 저녁을 즐기기 좋습니다.',
        'model-c': '소바 공방 E는 회전율이 빨라 현장 웨이팅이 비교적 짧은 편입니다.',
      },
      citations: [
        { url: 'https://example.com/soba-e', domain: 'example.com', title: '소바 공방 E 신메뉴 소개 (예시 출처)' },
      ],
    },
    {
      id: 'ent-ss-5',
      slug: 'tapas-bar-f',
      name: '타파스 바 F',
      modelPositions: { 'model-d': 4, 'model-f': 3 },
      historyRanks: [4, 2, 4, 5],
      snippets: {
        'model-d': '타파스 바 F는 감바스와 하몽 플레이트 등 소접시 요리가 대표 메뉴라 둘이 여러 가지를 나눠 먹기 좋습니다.',
      },
      citations: [
        { url: 'https://example.com/tapas-f', domain: 'example.com', title: '성수 타파스 바 F 리뷰 (예시 출처)' },
      ],
    },
    {
      id: 'ent-ss-6',
      slug: 'noodle-kitchen-g',
      name: '쌀국수 키친 G',
      modelPositions: { 'model-e': 4 }, // 한 AI만 추천!
      historyRanks: [5, 5, 5, 6],
      snippets: {
        'model-e': '쌀국수 키친 G는 진한 양지 쌀국수와 분짜가 대표 메뉴이며, 웨이팅이 적어 조용히 저녁 한 끼 해결하기 좋습니다.',
      },
      citations: [
        { url: 'https://example.com/noodle-g', domain: 'example.com', title: '쌀국수 키친 G 방문기 (예시 출처)' },
      ],
    },
  ],

  'solo-meal--gangnam': [
    {
      id: 'ent-gn-1',
      slug: 'gukbap-a',
      name: '국밥집 A',
      modelPositions: { 'model-a': 1, 'model-b': 1, 'model-c': 1, 'model-d': 1, 'model-e': 2, 'model-f': 1 },
      historyRanks: [1, 1, 1, 1],
      snippets: {
        'model-a': '국밥집 A는 맑은 돼지국밥과 수육 정식이 대표 메뉴입니다. 1인 바 좌석과 키오스크 주문이 잘 되어 있어 혼자 앉기 매우 편합니다.',
        'model-b': '국밥집 A는 주문 후 5분 내외로 음식이 빠르게 나와 퇴근 후 혼밥하기 좋습니다.',
      },
      citations: [
        { url: 'https://example.com/gangnam-gukbap-a', domain: 'example.com', title: '강남역 혼밥 국밥집 A 후기 (예시 출처)' },
      ],
    },
    {
      id: 'ent-gn-2',
      slug: 'donkatsu-b',
      name: '돈카츠 바 B',
      modelPositions: { 'model-a': 2, 'model-b': 2, 'model-c': 2, 'model-d': 2 },
      historyRanks: [2, 2, 3, 2],
      snippets: {
        'model-a': '돈카츠 바 B는 등심 카츠와 안심 카츠가 대표 메뉴이며, 전 좌석이 1인 카운터 형태라 혼자 식사해도 눈치가 보이지 않습니다.',
        'model-c': '주문 즉시 튀겨내어 약 8~10분 정도 걸리지만 회전율이 빠른 편입니다.',
      },
      citations: [
        { url: 'https://example.com/donkatsu-b', domain: 'example.com', title: '강남역 돈카츠 바 B 메뉴 (예시 출처)' },
      ],
    },
    {
      id: 'ent-gn-3',
      slug: 'curry-spot-c',
      name: '카레 정거장 C',
      modelPositions: { 'model-b': 3, 'model-d': 3, 'model-f': 2 },
      historyRanks: [null, null, null, 3], // 신규 등장
      snippets: {
        'model-b': '카레 정거장 C는 숙성 비프 카레와 가라아게 토핑이 대표 메뉴입니다. 1인 테이블이 많아 혼자 밥 먹기 편하고 음식이 5분 안에 빠르게 나옵니다.',
      },
      citations: [
        { url: 'https://example.com/curry-c', domain: 'example.com', title: '카레 정거장 C 오픈 리뷰 (예시 출처)' },
      ],
    },
    {
      id: 'ent-gn-4',
      slug: 'bibim-house-d',
      name: '솥밥 연구소 D',
      modelPositions: { 'model-c': 3, 'model-e': 1 },
      historyRanks: [3, 4, 2, 4],
      snippets: {
        'model-c': '솥밥 연구소 D는 전복 솥밥과 스테이크 솥밥이 대표 메뉴로, 1인 트레이로 정갈하게 제공됩니다. 솥밥 특성상 조리 시간은 12분 정도 걸립니다.',
      },
      citations: [
        { url: 'https://example.com/sotbap-d', domain: 'example.com', title: '솥밥 연구소 D 혼밥 후기 (예시 출처)' },
      ],
    },
    {
      id: 'ent-gn-5',
      slug: 'ramen-corner-e',
      name: '라멘 코너 E',
      modelPositions: { 'model-f': 4 }, // 한 AI만 추천
      historyRanks: [4, 3, 4, 5],
      snippets: {
        'model-f': '라멘 코너 E는 진한 돈코츠 라멘이 대표 메뉴이며 칸막이 1인석이 있어 혼자 빠르게 먹기 좋습니다.',
      },
      citations: [
        { url: 'https://example.com/ramen-e', domain: 'example.com', title: '강남 라멘 코너 E (예시 출처)' },
      ],
    },
  ],

  'team-dinner--yeouido': [
    {
      id: 'ent-yd-1',
      slug: 'galbi-hall-a',
      name: '한우 회관 A',
      modelPositions: { 'model-a': 1, 'model-b': 1, 'model-c': 1, 'model-d': 2, 'model-e': 1 },
      historyRanks: [1, 1, 1, 1],
      snippets: {
        'model-a': '한우 회관 A는 투뿔 등심과 갈비살이 대표 메뉴입니다. 8인~20인 프라이빗 룸이 여러 개 있어 여럿이 회식하기 좋고 단체 사전 예약이 가능합니다.',
        'model-b': '콜키지 프리 이벤트와 룸 예약 시스템이 잘 갖춰져 있어 여의도 직장인 회식으로 자주 언급됩니다.',
      },
      citations: [
        { url: 'https://example.com/yeouido-galbi-a', domain: 'example.com', title: '여의도 한우 회관 A 단체룸 안내 (예시 출처)' },
      ],
    },
    {
      id: 'ent-yd-2',
      slug: 'seafood-room-b',
      name: '바다 정원 B',
      modelPositions: { 'model-a': 2, 'model-b': 2, 'model-d': 1, 'model-f': 1 },
      historyRanks: [2, 2, 2, 2],
      snippets: {
        'model-a': '바다 정원 B는 제철 모둠회 코스와 랍스터 버터구이가 대표 메뉴입니다. 최대 16명까지 앉을 수 있는 룸이 있어 단체 예약으로 회식하기 편합니다.',
      },
      citations: [
        { url: 'https://example.com/seafood-b', domain: 'example.com', title: '바다 정원 B 회식 코스 (예시 출처)' },
      ],
    },
    {
      id: 'ent-yd-3',
      slug: 'chinese-dining-c',
      name: '중식당 연 C',
      modelPositions: { 'model-c': 2, 'model-e': 2, 'model-f': 2 },
      historyRanks: [null, null, null, 3],
      snippets: {
        'model-c': '중식당 연 C는 북경오리와 어향동고가 대표 메뉴이며, 원형 테이블 룸이 많아 10명 내외 회식과 단체 예약에 적합합니다.',
      },
      citations: [
        { url: 'https://example.com/chinese-c', domain: 'example.com', title: '여의도 중식당 연 C 룸 예약 (예시 출처)' },
      ],
    },
    {
      id: 'ent-yd-4',
      slug: 'pork-house-d',
      name: '숙성 삼겹 D',
      modelPositions: { 'model-d': 3 },
      historyRanks: [3, 4, 3, 4],
      snippets: {
        'model-d': '숙성 삼겹 D는 두툼한 삼겹살과 김치찌개가 대표 메뉴이며 홀 테이블을 붙여 8~12명이 함께 앉을 수 있습니다.',
      },
      citations: [
        { url: 'https://example.com/pork-d', domain: 'example.com', title: '숙성 삼겹 D 후기 (예시 출처)' },
      ],
    },
  ],

  'wireless-earbuds-commute': [
    {
      id: 'ent-eb-1',
      slug: 'earbuds-alpha',
      name: '무선 이어폰 알파',
      modelPositions: { 'model-a': 1, 'model-b': 1, 'model-c': 1, 'model-d': 1, 'model-e': 1, 'model-f': 2 },
      historyRanks: [1, 1, 1, 1],
      snippets: {
        'model-a': '무선 이어폰 알파는 강력한 저주파 노이즈캔슬링 덕분에 지하철 소음을 잘 막아 줍니다. 단점은 가격이 높은 편이고 케이스가 다소 크다는 점입니다.',
        'model-b': '무선 이어폰 알파는 노이즈캔슬링 켠 상태로 본체 8시간, 케이스 포함 최대 24시간 배터리를 지원해 출퇴근용으로 넉넉합니다.',
      },
      citations: [
        { url: 'https://example.com/earbuds-alpha-test', domain: 'example.com', title: '무선 이어폰 알파 지하철 노캔 측정 (예시 출처)' },
        { url: 'https://example.com/earbuds-compare', domain: 'example.com', title: '출퇴근용 무선 이어폰 비교 (예시 출처)' },
      ],
    },
    {
      id: 'ent-eb-2',
      slug: 'earbuds-beta',
      name: '사운드 버즈 베타',
      modelPositions: { 'model-a': 2, 'model-b': 2, 'model-c': 2, 'model-d': 2, 'model-f': 1 },
      historyRanks: [2, 2, 2, 2],
      snippets: {
        'model-a': '사운드 버즈 베타는 착용감이 가볍고 통화 품질이 선명해 지하철이나 버스에서도 무난합니다. 단점은 극저음 차단력이 알파 모델보다 약간 약하다는 평이 있습니다.',
        'model-c': '배터리는 본체 7시간, 케이스 합산 28시간으로 출퇴근 일주일 사용에 무리가 없습니다.',
      },
      citations: [
        { url: 'https://example.com/earbuds-beta', domain: 'example.com', title: '사운드 버즈 베타 실사용 리뷰 (예시 출처)' },
      ],
    },
    {
      id: 'ent-eb-3',
      slug: 'earbuds-gamma',
      name: '라이트 버즈 감마',
      modelPositions: { 'model-b': 3, 'model-d': 3, 'model-e': 2 },
      historyRanks: [null, null, null, 3], // 이번 주 신규 등장
      snippets: {
        'model-b': '라이트 버즈 감마는 10만원대 가성비 모델로 지하철 기본 노이즈캔슬링과 30시간 긴 배터리가 강점입니다. 단점은 멀티포인트 전환 속도가 다소 느리다는 점입니다.',
      },
      citations: [
        { url: 'https://example.com/earbuds-gamma', domain: 'example.com', title: '라이트 버즈 감마 가성비 분석 (예시 출처)' },
      ],
    },
    {
      id: 'ent-eb-4',
      slug: 'earbuds-delta',
      name: '스튜디오 팟 델타',
      modelPositions: { 'model-c': 3, 'model-f': 3 },
      historyRanks: [3, 4, 3, 4],
      snippets: {
        'model-c': '스튜디오 팟 델타는 원음 재생력이 뛰어나 음악 감상에 좋습니다. 단점은 본체 크기가 커서 귀가 작은 분에게는 장시간 착용 시 피로할 수 있습니다.',
      },
      citations: [
        { url: 'https://example.com/earbuds-delta', domain: 'example.com', title: '스튜디오 팟 델타 음질 리뷰 (예시 출처)' },
      ],
    },
    {
      id: 'ent-eb-5',
      slug: 'earbuds-epsilon',
      name: '미니 버즈 입실론',
      modelPositions: { 'model-e': 4 }, // 한 AI만 추천
      historyRanks: [4, 3, 4, 5],
      snippets: {
        'model-e': '미니 버즈 입실론은 초소형 디자인이 장점이며, 단점은 노이즈캔슬링 강도가 약해 시끄러운 지하철 구간에서는 소음이 들릴 수 있습니다.',
      },
      citations: [
        { url: 'https://example.com/earbuds-epsilon', domain: 'example.com', title: '미니 버즈 입실론 후기 (예시 출처)' },
      ],
    },
  ],

  'cordless-vacuum-home': [
    {
      id: 'ent-vc-1',
      slug: 'vac-feather-a',
      name: '페더 클린 A',
      modelPositions: { 'model-a': 1, 'model-b': 1, 'model-c': 1, 'model-d': 2, 'model-e': 1 },
      historyRanks: [1, 1, 1, 1],
      snippets: {
        'model-a': '페더 클린 A는 본체 무게가 1.4kg으로 매우 가벼워 손목 부담이 적습니다. 원터치 먼지 비움과 물세척 필터로 관리가 편합니다. 단점은 최대 모드 사용 시 배터리가 15분으로 짧다는 점입니다.',
      },
      citations: [
        { url: 'https://example.com/vac-feather-a', domain: 'example.com', title: '페더 클린 A 무게·흡입력 테스트 (예시 출처)' },
      ],
    },
    {
      id: 'ent-vc-2',
      slug: 'vac-power-b',
      name: '스톰 슬림 B',
      modelPositions: { 'model-a': 2, 'model-b': 2, 'model-d': 1, 'model-f': 1 },
      historyRanks: [2, 3, 2, 2],
      snippets: {
        'model-a': '스톰 슬림 B는 흡입력이 강하고 자동 먼지 비움 스테이션이 포함되어 관리가 편합니다. 단점은 무게가 2.3kg으로 초경량 모델보다는 약간 묵직하다는 점입니다.',
      },
      citations: [
        { url: 'https://example.com/vac-power-b', domain: 'example.com', title: '스톰 슬림 B 장단점 정리 (예시 출처)' },
      ],
    },
    {
      id: 'ent-vc-3',
      slug: 'vac-mini-c',
      name: '에어 스틱 C',
      modelPositions: { 'model-c': 2, 'model-e': 2, 'model-f': 2 },
      historyRanks: [null, null, null, 3],
      snippets: {
        'model-c': '에어 스틱 C는 1.2kg 초경량이라 원룸에서 매일 가볍게 밀기 좋습니다. 단점은 먼지통 용량이 작아 자주 비워야 합니다.',
      },
      citations: [
        { url: 'https://example.com/vac-mini-c', domain: 'example.com', title: '원룸용 에어 스틱 C 리뷰 (예시 출처)' },
      ],
    },
    {
      id: 'ent-vc-4',
      slug: 'vac-quiet-d',
      name: '사일런트 클린 D',
      modelPositions: { 'model-b': 4 },
      historyRanks: [3, 2, 3, 4],
      snippets: {
        'model-b': '사일런트 클린 D는 저소음 설계로 밤에도 청소하기 편하며, 단점은 카펫 깊은 먼지 흡입력이 다소 약합니다.',
      },
      citations: [
        { url: 'https://example.com/vac-quiet-d', domain: 'example.com', title: '저소음 사일런트 클린 D 후기 (예시 출처)' },
      ],
    },
  ],

  'laptop-portable-work': [
    {
      id: 'ent-lt-1',
      slug: 'airbook-zeta',
      name: '에어북 제타 14',
      modelPositions: { 'model-a': 1, 'model-b': 1, 'model-c': 1, 'model-d': 1, 'model-e': 2, 'model-f': 1 },
      historyRanks: [1, 1, 1, 1],
      snippets: {
        'model-a': '에어북 제타 14는 무게 1.18kg으로 매우 가볍고, 문서·웹 작업 기준 최대 14시간 배터리가 지속되어 충전기 없이 하루 작업이 가능합니다. 단점은 기본 모델 저장공간이 256GB로 좁다는 점입니다.',
      },
      citations: [
        { url: 'https://example.com/airbook-zeta', domain: 'example.com', title: '에어북 제타 14 휴대성·배터리 벤치마크 (예시 출처)' },
      ],
    },
    {
      id: 'ent-lt-2',
      slug: 'feather-pro-eta',
      name: '페더프로 에타 15',
      modelPositions: { 'model-a': 2, 'model-b': 2, 'model-c': 2, 'model-d': 2 },
      historyRanks: [2, 2, 2, 2],
      snippets: {
        'model-a': '페더프로 에타 15는 15인치 대화면임에도 1.29kg으로 가볍고 포트 구성이 넉넉합니다. 단점은 고부하 작업 시 팬 소음이 다소 들립니다.',
      },
      citations: [
        { url: 'https://example.com/feather-eta', domain: 'example.com', title: '페더프로 에타 15 실사용기 (예시 출처)' },
      ],
    },
    {
      id: 'ent-lt-3',
      slug: 'devnote-theta',
      name: '데브노트 세타 14',
      modelPositions: { 'model-e': 1, 'model-f': 2, 'model-b': 3 },
      historyRanks: [null, null, null, 3],
      snippets: {
        'model-e': '데브노트 세타 14는 32GB 메모리 기본 탑재로 코딩과 멀티태스킹에 강합니다. 무게는 1.45kg으로 적당하며 단점은 배터리 지속 시간이 약 8~9시간으로 경쟁작보다 짧습니다.',
      },
      citations: [
        { url: 'https://example.com/devnote-theta', domain: 'example.com', title: '개발자용 데브노트 세타 14 리뷰 (예시 출처)' },
      ],
    },
    {
      id: 'ent-lt-4',
      slug: 'compact-iota',
      name: '슬림노트 이오타 13',
      modelPositions: { 'model-c': 4 },
      historyRanks: [3, 3, 3, 4],
      snippets: {
        'model-c': '슬림노트 이오타 13은 980g 초경량으로 휴대성이 뛰어나지만, 단점은 13인치 화면이 좁고 USB-A 포트가 없어 허브가 필요합니다.',
      },
      citations: [
        { url: 'https://example.com/compact-iota', domain: 'example.com', title: '초경량 슬림노트 이오타 13 (예시 출처)' },
      ],
    },
  ],
};

/** 직접 쓴 지원자 뒤에 추가 지원자를 붙여 자리마다 10명을 만듭니다. */
function demoSeeds(slug: string): DemoCandidateSeed[] | null {
  const base = DEMO_SEEDS[slug];
  if (!base) return null;
  const lastPosition: Record<string, number> = {};
  for (const s of base) {
    for (const [model, pos] of Object.entries(s.modelPositions)) {
      lastPosition[model] = Math.max(lastPosition[model] ?? 0, pos);
    }
  }
  const extras = (DEMO_EXTRAS[slug] ?? []).map(([name, models, hints, snippet], i): DemoCandidateSeed => {
    const id = `${slug}-extra-${i + 1}`;
    const modelPositions: Record<string, number> = {};
    for (const letter of models) {
      const model = `model-${letter}`;
      lastPosition[model] = (lastPosition[model] ?? 0) + 1;
      modelPositions[model] = lastPosition[model];
    }
    return {
      id,
      slug: id,
      name,
      modelPositions,
      historyRanks: [...hints, null],
      snippets: { [`model-${models[0]}`]: snippet },
      citations: [{ url: `https://example.com/${id}`, domain: 'example.com', title: `${name} 소개 (예시 출처)` }],
    };
  });
  return [...base, ...extras];
}

export function buildDemoQuestionResults(slug: string): GenRankQuestionResultsResponse | null {
  const pos = DEMO_POSITIONS.find((p) => p.slug === slug);
  const seeds = demoSeeds(slug);
  if (!pos || !seeds) return null;

  const responses = DEMO_MODELS.map((model) => {
    const mentioned = seeds
      .filter((s) => typeof s.modelPositions[model.model_id] === 'number')
      .sort((a, b) => a.modelPositions[model.model_id] - b.modelPositions[model.model_id]);

    const responseText = mentioned
      .map((s) => {
        const specific = s.snippets[model.model_id] ?? Object.values(s.snippets)[0] ?? '';
        return `${s.modelPositions[model.model_id]}. ${s.name}: ${specific}`;
      })
      .join('\n\n');

    const citations = mentioned.flatMap((s) =>
      s.citations.map((c) => ({ ...c, type: null }))
    );

    return {
      model_id: model.model_id,
      measured_at: '2026-12-20T03:00:00Z',
      week_start: DEMO_WEEK_START,
      route: 'direct' as const,
      search_location: null,
      response_text: responseText,
      entities: mentioned.map((s) => ({
        id: s.id,
        slug: s.slug,
        name: s.name,
        rank: s.modelPositions[model.model_id],
        role: 'answer' as const,
      })),
      citations,
      status: mentioned.length > 0 ? ('ok' as const) : ('empty' as const),
    };
  });

  return {
    question: {
      id: `demo-q-${slug}`,
      slug: pos.slug,
      text: pos.questionText,
      status: 'active',
      replaced_by: null,
      region_id: pos.kind === 'restaurant' ? pos.groupId : null,
      intent: 'best',
      topic: pos.groupLabel,
      categories: [pos.kind],
    },
    week_start: DEMO_WEEK_START,
    methodology_version: 'demo-v2',
    models: DEMO_MODELS,
    responses,
    cells_4w: {
      from_week: DEMO_WEEKS[0],
      to_week: DEMO_WEEK_START,
      cells: [],
    },
    entities: seeds.map((s) => ({ id: s.id, slug: s.slug, name: s.name })),
    meta: {
      api_version: 'v2',
      language: 'ko',
      scope: pos.kind === 'restaurant' ? 'regional' : 'national',
      region_id: pos.kind === 'restaurant' ? pos.groupId : null,
      methodology_version: 'demo-v2',
      week_start: DEMO_WEEK_START,
      measured_at: '2026-12-20T03:00:00Z',
      generated_at: '2026-12-20T03:05:00Z',
    },
  };
}

export function buildDemoQuestionHistory(slug: string): GenRankQuestionHistoryResponse | null {
  const pos = DEMO_POSITIONS.find((p) => p.slug === slug);
  const seeds = demoSeeds(slug);
  if (!pos || !seeds) return null;

  const points: GenRankQuestionHistoryResponse['points'] = [];
  // 지난 주차마다 그 주에 있던 지원자를 줄 세워 빈 순위나 겹치는 순위가 없게 합니다.
  // 이번 주 순위는 답변(results)에서 계산하므로 여기에는 넣지 않습니다.
  DEMO_WEEKS.slice(0, -1).forEach((week, idx) => {
    seeds
      .filter((s) => s.historyRanks[idx] !== null)
      .sort((a, b) => (a.historyRanks[idx] as number) - (b.historyRanks[idx] as number))
      .forEach((s, order) => {
        points.push({ week_start: week, entity_id: s.id, model_id: null, mentioned: true, rank: order + 1 });
      });
  });

  return {
    meta: {
      api_version: 'v2',
      language: 'ko',
      scope: pos.kind === 'restaurant' ? 'regional' : 'national',
      region_id: pos.kind === 'restaurant' ? pos.groupId : null,
      methodology_version: 'demo-v2',
      week_start: DEMO_WEEK_START,
      measured_at: '2026-12-20T03:00:00Z',
      generated_at: '2026-12-20T03:05:00Z',
    },
    question: {
      slug: pos.slug,
      status: 'active',
    },
    entities: seeds.map((s) => ({ id: s.id, slug: s.slug, name: s.name })),
    points,
  };
}
