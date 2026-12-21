/**
 * topics.ts
 * 식당과 물건 말고도 뽑을 수 있는 것들. GenRank 분류 키를 사람들이 찾는 말로 다시 묶습니다.
 * 인물, 회사, 동물, 지식, 가상자산은 "하나를 뽑는" 자리가 아니어서 넣지 않습니다.
 */

export interface Topic {
  id: string;
  label: string;
  keys: RegExp;
  questions: string[];
  /** 추천만 보고 정하면 곤란한 분야에 붙이는 안내 */
  caution?: string;
}

const SHOP_QUESTIONS = ['가격대는 어떤가요?', '어떤 점을 잘하나요?', '예약은 어떻게 하나요?', '단점이 뭔가요?'];

export const TOPICS: Topic[] = [
  { id: 'watch', label: '영화·드라마', keys: /^content-(film|tv|youtube)(-|$)/, questions: ['어떤 내용인가요?', '왜 인기 있나요?', '누구랑 보면 좋나요?'] },
  { id: 'outing', label: '놀러 갈 곳', keys: /^places-(cities|entertainment|cultural|sports|shopping|golf-courses|travel|accommodations|campsites)(-|$)|^events-(entertainment|cultural|sports|gaming|life|professional)$|^activities-(social|spiritual)$|^services-travel-/, questions: ['뭐가 볼 만한가요?', '누구랑 가면 좋나요?', '언제 가면 좋나요?', '단점이 뭔가요?'] },
  { id: 'shop', label: '동네 가게', keys: /^services-(beauty|fitness|pets|events|auto)-|^services-(food|restaurant-brands)$|^places-(workspaces|study-cafes)$/, questions: SHOP_QUESTIONS },
  { id: 'read', label: '책·웹툰', keys: /^content-(books|manga|webtoons|webnovels|news|recipes|online)(-|$)/, questions: ['어떤 내용인가요?', '왜 인기 있나요?', '어떤 사람에게 맞나요?'] },
  { id: 'play', label: '게임', keys: /^content-gaming-/, questions: ['어떤 내용인가요?', '왜 인기 있나요?', '어떤 사람에게 맞나요?', '가격대는 어떤가요?'] },
  { id: 'music', label: '음악·팟캐스트', keys: /^content-(music|podcasts)(-|$)/, questions: ['왜 인기 있나요?', '어떤 사람에게 맞나요?'] },
  { id: 'app', label: '앱·AI', keys: /^software-/, questions: ['무료로 쓸 수 있나요?', '어떤 기능이 있나요?', '단점이 뭔가요?', '어떤 사람에게 맞나요?'] },
  { id: 'learn', label: '배움', keys: /^services-education-|^activities-learning$/, questions: ['어떤 점을 잘하나요?', '어떤 사람에게 맞나요?', '가격대는 어떤가요?', '단점이 뭔가요?'] },
  { id: 'home', label: '집·이사', keys: /^services-(home|logistics|realestate)-|^services-rental$|^places-realestate$/, questions: SHOP_QUESTIONS },
  { id: 'money', label: '금융·통신', keys: /^services-(financial|telecom)-|^services-subscription$/, questions: ['어떤 혜택이 있나요?', '단점이 뭔가요?', '어떤 사람에게 맞나요?'], caution: '금리와 조건은 자주 바뀌어요. 가입하기 전에 공식 안내를 꼭 확인하세요.' },
  { id: 'care', label: '병원·돌봄', keys: /^services-(health|care)-|^places-healthcare$/, questions: ['어떤 점을 잘하나요?', '예약은 어떻게 하나요?', '위치가 어디인가요?'], caution: 'AI가 언급한 곳일 뿐, 치료를 잘하는 순서가 아니에요. 진료는 의료진과 상담해 정하세요.' },
  { id: 'expert', label: '법률·전문가', keys: /^services-(legal|professional)(-|$)|^services-(hosting|freelance)$/, questions: ['어떤 점을 잘하나요?', '가격대는 어떤가요?', '어떤 사람에게 맞나요?'], caution: 'AI가 언급한 곳일 뿐, 실력 순서가 아니에요. 맡기기 전에 직접 상담해 보세요.' },
];

export function topicOf(categoryKey: string | undefined): Topic | null {
  return TOPICS.find((t) => t.keys.test(categoryKey ?? '')) ?? null;
}

/** 분류 이름에는 없지만 사람들이 흔히 쓰는 말 */
export const TOPIC_WORDS: Array<[key: string, words: RegExp]> = [
  ['services-beauty-hair', /헤어|커트|파마|머리/],
  ['services-fitness-gyms', /헬스|피트니스/],
  ['services-pets-vets', /강아지병원|고양이병원/],
  ['services-logistics-moving', /이사|포장이사/],
  ['services-home-cleaning', /청소|입주청소/],
  ['services-home-remodeling', /인테리어|리모델링/],
  ['services-restaurant-brands', /햄버거|치킨|프랜차이즈/],
  ['services-food', /배달|밀키트/],
  ['services-telecom-internet', /인터넷/],
  ['services-events-florists', /꽃|꽃다발/],
  ['places-accommodations', /숙소|펜션|리조트|모텔/],
  ['places-campsites', /캠핑|글램핑/],
  ['places-entertainment', /놀이공원|테마파크/],
  ['places-cultural', /전시|미술관/],
  ['software-entertainment-videostreaming', /넷플릭스|티빙|웨이브/],
  ['software-ai-assistants', /챗봇|챗지피티|인공지능/],
  ['software-social-dating', /소개팅/],
  ['content-tv-kdramas', /한국드라마/],
  ['content-tv-anime', /애니/],
];
