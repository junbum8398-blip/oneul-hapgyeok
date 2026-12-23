<img src="public/icon-192.png" width="72" alt="오늘의 합격 아이콘">

# 오늘의 합격

<img src="public/og-screens.png" width="600" alt="실제 휴대폰 화면 두 장: 탈락 면접에서 성동구 맛집 10곳이 조건 2개로 1곳(소문난성수감자탕, 종합 3위)만 남고 그 좌석에 스포트라이트가 켜졌으며, 종합 1위 고우성수는 근거 부족으로 탈락. 오른쪽은 짧아진 첫 화면. 출처: GenRank.com 2026-12-20 주">

실제 휴대폰 화면 원본: https://raw.githubusercontent.com/junbum8398-blip/oneul-hapgyeok/main/public/og-screens.png

**AI가 1위로 추천한 맛집, 질문 두 개면 떨어집니다.** 서울 식당 자리 56곳 중 41곳에서 그랬습니다([표](docs/seoul-findings.md)). AI 추천 560곳 중 단점을 말한 곳은 16곳(3%)뿐이라, "웨이팅은? 분위기는?"처럼 같이 갈 사람들의 조건을 물으면 근거 없는 곳이 떨어집니다(2026-12-20 주, [표](docs/seoul-gaps.md)). 오늘의 합격은 그 추천들을 **지원자**로 불러, 같이 갈 사람들의 조건을 면접에서 캐물어 AI 답변 원문에 근거가 없는 곳을 떨어뜨리고 딱 한 곳을 뽑는 모바일 우선 웹 서비스입니다. 식당, 물건, 영화, 놀러 갈 곳 모두 됩니다.

**다시 오는 이유:** 뽑은 곳과 조건은 이 기기에 남습니다. 일요일마다 새 AI 답이 나온 뒤 다시 열면 첫 화면 위에 그곳 순위가 어떻게 바뀌었는지 보여 주고(`ReturningBanner.tsx`), 같은 조건으로 다시 면접합니다. 합격 화면에서 "다음 주 순위 확인" 알림(새 순위가 나온 다음 월요일 낮 12시)을 기기 캘린더에 넣을 수도 있습니다(`HireComplete.tsx`).

- 써 보기: https://oneul-hapgyeok.vercel.app
- AI 추천의 빈칸: AI가 추천한 서울 식당 560곳 중 단점을 말한 곳은 16곳(3%)뿐. 대표 메뉴는 83%가 말하지만 예약·웨이팅 14%, 주차 5% ([조건별·자리별 표](docs/seoul-gaps.md), 2026-12-20 주)
- 이번 주 발견: 서울 식당 자리 56곳 전부에 같은 탈락 면접을 돌리면 AI 추천 종합 1위가 떨어진 곳이 41곳(73%), 종합 10위가 혼자 남은 곳도 3곳 ([자리별 표](docs/seoul-findings.md), 2026-12-20 주)
- 데이터 출처: [GenRank.com](https://www.genrank.com/ko-kr) API v2
- 부르는 GenRank API 주소 (모두 `src/lib/genrank-client.ts`, 서버에서만 호출):
  `https://www.genrank.com/api/v2/runs`, `/api/v2/regions`, `/api/v2/categories`, `/api/v2/categories/{key}/questions`, `/api/v2/questions/{slug}/results`, `/api/v2/questions/{slug}/results?week=`
- 실행: `npm install` → `.env.local`에 `GENRANK_API_KEY` → `npm run dev` ([자세히](#실행-방법))
- 바로 가기: [화면](#화면) · [구조](#구조) · [GenRank API 쓰임새](#사용한-genrank-api-v2와-쓰임새) · [실행 방법](#실행-방법)

## 화면 근거 (글로 확인하는 디자인)

실제 화면 사진: 휴대폰 390×844 [`docs/screens/2-candidates.png`](https://raw.githubusercontent.com/junbum8398-blip/oneul-hapgyeok/main/docs/screens/2-candidates.png) · PC 1280×800 [`docs/screens/11-desktop-1280.png`](https://raw.githubusercontent.com/junbum8398-blip/oneul-hapgyeok/main/docs/screens/11-desktop-1280.png) · 두 화면 나란히 [`docs/layout.png`](https://raw.githubusercontent.com/junbum8398-blip/oneul-hapgyeok/main/docs/layout.png) · 합격 통지서 그림 1080×1350 [`docs/screens/12-hire-card.png`](https://raw.githubusercontent.com/junbum8398-blip/oneul-hapgyeok/main/docs/screens/12-hire-card.png)

| 항목 | 값과 위치 |
|---|---|
| 색 | 소프트 올리브 서류철: 책상 `#D5DACB` · 서류 `#E2E6DA` · 카드 `#FAFBF7` · 글자 `#1B1C20` · 무대 짙은 초록 `#162920` · 도장 빨강 `#C93524` · 이력서 초록 `#1F6E54` · 조명 금색 `#F2C97D` (`src/app/globals.css:9-19`) |
| 글꼴 | 제목 Noto Serif KR 27px/900, 본문 Noto Sans KR 16px/24px, 보조 13px (`src/app/layout.tsx`, `src/components/CandidateList.tsx:84`). 한국어 단어 안 끊김 `word-break: keep-all` |
| 휴대폰(기본) | 한 칸, 서류 한 장 최대 520px (`src/components/PageShell.tsx:13`), 좌우 여백 20px, 아래 고정 버튼 52px + 아이폰 홈 막대 여백 (`CandidateList.tsx` `safe-area-inset-bottom`) |
| 430px 미만 | 명단 줄의 "GenRank" 글자를 숨기고 아이콘만 남겨 한 줄 유지 (`CandidateList.tsx` `max-[429px]:sr-only`) |
| PC | 모든 화면이 같은 서류 한 장(520px)으로 가운데 놓이고, 단계가 바뀌어도 폭이 그대로입니다 (`src/components/HiringApp.tsx:260`, `PageShell.tsx:13`). 아래 고정 버튼은 480px로 서류 폭에 맞춥니다 |
| 자동 검사 | [`docs/mobile-check.md`](docs/mobile-check.md): `scripts/check-mobile.mjs`(`npm run check:mobile`)가 헤드리스 Chrome으로 320/360/390/430/1024/1280px마다 5개 화면을 열어 잰 결과. 가로 넘침 없음(scrollWidth = 화면 폭), 글자 잘림·화면 밖 0곳, 버튼·입력칸·단독 링크 높이 44px 이상, 첫 화면 → 명단 → 면접 → 이력서 → 합격 → 합격 통지서 그림(1080×1350)까지 실제로 눌러 통과. 처음 돌렸을 때 44px 미만이던 링크·버튼 10종류(뒤로 가기 40px, GenRank 링크 32~36px 등)를 고치고 다시 돌려 모두 통과 |
| 누름 영역 | 버튼·입력칸·단독 링크 모두 높이 44px 이상 (자동 검사로 확인), 지원자 한 줄 69px. 문장 속 글자 링크(출처 등)는 WCAG 2.5.8 예외 |
| 움직임 | 화면 바뀔 때 0.45초 올라옴, 누르면 0.97배, '동작 줄이기' 켜면 모두 끔 (`globals.css` `prefers-reduced-motion`) |
| 흔한 AI 모양 안 씀 | 보라·파랑 그라데이션, 이모지 아이콘, 왼쪽 색 띠 카드, 유리 효과 없음. 빨강은 합격 도장과 다음 단계 버튼에만 |


## 탈락 면접: 질문 2개로 10곳 → 1곳

<table>
<tr>
<td width="25%" align="center"><img src="docs/screens/7-elimination.png" width="200" alt="탈락 면접: 질문 2개로 10곳에서 1곳이 남고, 떨어진 곳에는 근거 부족 표시"><br><b>탈락 면접</b><br>AI 원문에 근거가 없으면 근거 부족으로 탈락</td>
<td width="25%" align="center"><img src="docs/screens/8-answers.png" width="200" alt="면접 답: 세 곳이 같은 질문에 AI 원문으로 답함"><br><b>면접 답</b><br>세 곳이 같은 질문에 동시에 답함</td>
<td width="25%" align="center"><img src="docs/screens/9-calendar.png" width="200" alt="채용 뒤 지도, 예약, 캘린더에 넣기"><br><b>채용 뒤</b><br>지도·예약, 기기 캘린더에 약속과 다음 주 확인 알림</td>
<td width="25%" align="center"><img src="docs/screens/10-empty.png" width="200" alt="빈 결과 화면"><br><b>빈 결과</b><br>이번 주 추천이 없으면 그렇다고 알림</td>
</tr>
</table>

지원자 명단을 열면 10곳 모두 서 있고, 아직 아무도 떨어지지 않았습니다. 사용자가 같이 갈 사람들이 신경 쓰는 조건(질문)을 고르면 **AI 답변 원문에 그 질문의 근거가 없는 곳이 그 자리에서 "근거 부족" 도장을 받고 떨어집니다.** 조건 버튼마다 "→ 3곳 남음"이 붙어 있어 고르기 전에 결과를 가늠할 수 있고, 한 곳이 남으면 그 좌석에만 스포트라이트가 켜지고 왜 남았는지 AI 원문 문장이 증거로 붙습니다. 고르기 어려우면 "추천 질문 2개로 바로 보기", 되돌리려면 "마지막 조건 빼기"·"처음부터 다시"를 누릅니다 (`EliminationInterview.tsx`). **한 곳이 남으면 "AI가 말하지 않은 것"도 붙습니다.** 남은 곳을 추천한 AI 답 어디에도 근거가 없는 조건(예: 소문난성수감자탕은 AI 답 2개 모두 주차·가격·단점을 말하지 않음)을 면접과 같은 규칙으로 찾아, "가기 전에 물어볼 것"("주차 되나요?", "한 사람에 얼마 정도 나오나요?")으로 바꿔 보여 주고, 지도에서 전화번호를 보거나 단톡방에 그대로 보낼 수 있습니다 (`silentTopics`, src/lib/interview.ts, 테스트 `src/__tests__/silent-topics.test.ts`). 필터처럼 남은 곳만 보여 주는 데서 끝나지 않고, AI 추천이 비워 둔 칸을 사람이 채우게 합니다. 첫 화면 지역·자리 고르기 아래의 "탈락 면접 미리 보기"에도 질문별 남은 수(10→3, 3→1), 남은 곳과 종합 순위, 질문마다 남은 곳의 AI 원문 근거("혼밥 좌석도 있지만 웨이팅은 있을 수 있어요." GPT-6 Luna), 종합 1위가 몇 번째 질문에서 근거가 없어 떨어졌는지가 바로 나옵니다.

- **조건별 근거 세기:** 조건 버튼마다 지금 남은 곳 중 AI 답변 원문에서 근거를 찾은 곳 수를 "→ n곳 남음"으로 붙입니다 (`eliminationChoices`, `src/lib/interview.ts`). 예: 성동구 맛집 10곳에서 "예약이나 웨이팅은?" → 3곳, "어떤 자리에 어울리나요?" → 5곳. 나머지는 그 조건을 물어도 답할 근거가 없습니다.
- **어떤 질문이 선택을 바꿨나:** 질문마다 "이 질문을 빼면 → 3곳 남음"을 다시 계산해 보여 주고, 종합 순위 1위가 몇 번째 질문에서 근거 부족으로 떨어졌는지 알려 줍니다. 근거가 없는 곳은 "부적합"이 아니라 "근거 부족"으로 적습니다.
- **블라인드 채용 면접 (합격 봉투 개봉):** 지원자 명단 아래 고정 버튼 옆의 `블라인드`를 누르거나 합동 면접실에서 `블라인드 채용`을 켜면 가게 이름과 순위 숫자, 캐릭터 실루엣을 모두 가리고 `지원자 A · B · C`로만 등장합니다(`maskBlindAnswer`, `InterviewRoom.tsx`). 유명세나 1위 편견 없이 오직 AI 원문 답변만 비교해 고른 뒤 `봉투 개봉`을 누르면 실제 가게 이름과 원래 순위가 공개되고, 1위 대신 몇 위를 뽑았는지 반전 결과를 공유할 수 있습니다.
- **같이 갈 사람과 조건 모으기:** 고른 조건은 주소에 남습니다 (`/jobs/places-dining--seoul-seongdong?q=예약이나 웨이팅은 어떤가요?&q=분위기는 어떤가요?`). "같이 갈 사람에게 조건 보내기"로 링크를 보내면, 받은 사람이 자기 조건을 하나 붙여 다시 보냅니다. 로그인도 저장소도 없이, 같은 주소는 새로고침해도 같은 결과를 서버에서 다시 계산해 보여 줍니다. 이번 주 자료로 가를 수 없는 조건은 건너뛰었다고 알립니다. "마지막 조건 빼기"로 되돌릴 수 있습니다. 링크에는 만든 주(`w`)와 그때 남은 곳(`r`)도 남아, 일요일에 새 순위가 나온 뒤 옛 링크를 열면 "이 링크는 12-13 주 자료로 만든 조건이에요. 그때 남은 곳: 고우성수 → 지금: 소문난성수감자탕"처럼 달라진 점을 알려 줍니다.

2026-12-20 주 실제 GenRank.com 데이터에 추천 질문 2개를 차례로 고른 결과 (조건을 담은 주소 `?q=`로 열면 서버가 같은 결과를 첫 HTML에 그려 줍니다):

| 자리 | 질문 | 남은 수 | 최종 합격 후보와 근거 |
|---|---|---|---|
| [성동구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-seongdong) | 예약이나 웨이팅은? → 분위기는? | 10 → 3 → **1** | 소문난성수감자탕: "혼밥 좌석도 있지만 웨이팅은 있을 수 있어요." (GPT-6 Luna) |
| [강남구 치과](https://oneul-hapgyeok.vercel.app/jobs/services-health-dental--seoul-gangnam) | 예약은? → 잘하는 점은? | 10 → 2 → **1** | 라이브치과병원: "네이버 예약 외에 대기 공간이 마련돼 있습니다." (네이버 AI탭) |
| [부산 중식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-chinese--busan) | 가격대는? → 분위기는? | 10 → 3 → **1** | 팔레드신: "가격대 감각: 10만원대 이상." (구글 AI 개요) |
| [AI 챗봇](https://oneul-hapgyeok.vercel.app/jobs/ai-assistants-best-general) | 누구에게 맞나? → 무료인가? | 10 → 3 → **1** | 뤼튼: "여러 AI 모델을 무료로 골라 쓸 수 있어요." (네이버 AI탭) |

**이 서비스에서만 알 수 있는 사실입니다.** GenRank.com 순위표는 "성수 맛집 1~10위"를 알려 주지만, "웨이팅과 분위기를 AI가 둘 다 말해 준 곳은 10곳 중 3위 한 곳뿐"이라는 사실은 10곳의 AI 답변 원문을 질문마다 다시 읽어야 나옵니다. 순위 1위가 아니라 내 조건에 근거가 있는 곳이 남습니다. 근거를 지어내지 않고, 원문에 없으면 떨어뜨립니다 (`runElimination`, `src/lib/interview.ts`, 테스트 `src/__tests__/elimination.test.ts`).

**AI 추천의 빈칸: 서울 식당 560곳 중 단점을 말한 곳 16곳(3%).** 같은 56개 자리에서 AI가 추천한 가게 560곳(그 가게를 말한 AI 답 1,051개)을 면접장과 같은 규칙으로 다시 읽어, 가기 전에 묻는 조건을 AI가 한 번이라도 말했는지 셌습니다. 대표 메뉴는 83%, 가격 44%, 위치 34%, 분위기 29%가 말했지만 영업시간 21%, 예약·웨이팅 14%, 혼밥 10%, 주차 5%, 단점 3%입니다. 자리별 종합 1위 56곳 중 17곳은 예약·웨이팅, 가격, 주차, 영업시간을 하나도 말하지 않았고, 단점을 말한 1위는 2곳입니다. AI 추천은 메뉴 자랑은 하지만 가기 전에 걸리는 조건은 거의 말하지 않는다는 뜻이고, 그래서 면접에서 조건을 물으면 근거 없는 곳이 떨어집니다. 계산: `npm run findings:gaps` ([`scripts/seoul-gaps.run.ts`](scripts/seoul-gaps.run.ts))가 이 저장소 서버의 지원자 명단(`/api/candidates`, GenRank.com API v2 `/questions/{slug}/results`로 만듦)을 자리마다 받아 `recommendQuestions`(src/lib/interview.ts)로 셉니다. 집계만 [`src/data/seoul-gaps.json`](src/data/seoul-gaps.json)에 저장하고(AI 원문은 저장하지 않음), 조건별 표와 자리별 1위가 말한 조건은 [`docs/seoul-gaps.md`](docs/seoul-gaps.md)에 있습니다. 첫 화면 '이번 주 발견' 카드에 같은 숫자가 나오고, 측정 주가 다르면 '지난 ○○ 주 집계'로 표시합니다(`gapLine`, 테스트 `src/__tests__/seoul-gaps.test.ts`). 센 범위는 각 AI 답에서 그 가게를 말한 부분이고, 글자 규칙이라 특이한 표현은 놓칠 수 있습니다.

**서울 식당 자리 56곳 전수: 종합 1위가 떨어진 곳 41곳(73%), 끝까지 남은 곳 15곳.** 2026-12-20 주 서울 25개 구의 맛집·중식·일식·한식·양식 자리 56곳 전부에 같은 규칙으로 탈락 면접을 돌렸습니다. 한 곳만 남은 48곳 중 그곳이 종합 1위인 자리는 11곳뿐이고, 종합 10위가 혼자 남은 자리도 3곳입니다(강남구 중식당: 1위 초선과여포 → 10위 티엔미미 강남점, 종로구 양식당: 콩카세 안국 → 르블란서, 구로구 맛집: 라마노피자 → 도림항). 순위는 GenRank.com이 여러 AI의 답을 모아 매긴 AI 추천 종합 순위이고 맛·품질 순위가 아닙니다. 숫자는 손으로 적지 않았습니다: [`scripts/seoul-findings.mjs`](scripts/seoul-findings.mjs)가 이 저장소 서버의 명단 화면을 자리마다 열어 모으고, 집계와 자리별 요약만 [`src/data/seoul-findings.json`](src/data/seoul-findings.json)에 저장합니다(AI 원문과 10곳 전체 순위는 저장하지 않음). 자리별 표와 GenRank 원문 링크: [`docs/seoul-findings.md`](docs/seoul-findings.md). 첫 화면 '이번 주 발견' 카드에 같은 숫자가 나오고, 화면의 측정 주와 다르면 '지난 ○○ 주 집계'로 표시합니다(`citywideLine`, 테스트 `src/__tests__/citywide-findings.test.ts`). 같은 주 안에서는 표의 자리 링크를 열면 실시간 API로 같은 결과가 나옵니다.

**이번 주 발견: 종합 1위가 끝까지 남은 곳은 5개 자리 중 2곳뿐.** 위 4개 자리와 "천만 관객 넘은 한국 영화"에 같은 규칙(자리마다 추천 질문 2개)으로 탈락 면접을 돌리면, 강남구 치과(라이브치과병원)와 한국 영화(명량)에서만 1위가 끝까지 남습니다. 성동구 맛집(고우성수), 부산 중식당(신발원), AI 챗봇(Claude)에서는 1위가 두 번째 질문에서 AI 원문에 근거가 없어 떨어지고, 남은 곳은 종합 3위·3위·5위입니다. 첫 화면 아래 '이번 주 5개 자리에 같은 탈락 면접을 돌렸더니' 카드에 매주 다시 계산되며, 자리마다 GenRank.com 질문 원문 링크와 측정 주를 붙입니다 (`summarizeWeek`, `src/lib/weekly-findings.ts`, 테스트 `src/__tests__/weekly-findings.test.ts`).

## 심사 조건별로 확인할 곳

| 조건 | 어디서 |
|---|---|
| 다른 추천 앱과 다른 결과 | AI끼리 투표하거나 AI가 대신 한 곳을 골라 주지 않습니다. 순위 1위를 권하지 않고, 같이 갈 사람들이 붙인 조건에 모두 근거가 있는 곳을 남김. 조건이 바뀌면 남는 곳이 바뀌고, 왜 바뀌었는지 보여 줌 |
| 흔한 형식이 아님 | 목록·차트·AI 간 비교가 아니라, 질문할 때마다 후보가 떨어지는 탈락 면접 → 면접 → 이력서 → 결재 → 채용 흐름 |
| 다른 데이터·기기 기능과 엮기 | 채용 뒤 지도·예약·가격 비교 링크, 기기 캘린더(.ics)에 약속과 다음 주 확인 알림 (`src/lib/calendar.ts`), 기기 공유하기로 조건 링크와 단톡방 공지(장소·시간·조건·이유) 보내기, 결재 링크로 승인·반려 |
| 다시 올 이유 | 뽑은 곳과 그때 조건을 기기에 저장하고, 다시 오면 순위 변화와 "지난 조건으로 이번 주 다시 뽑기 · 지난번 곳 빼고"를 보여 줌 (`ReturningBanner`, 주소의 `?x=`), 월요일 순위 확인 알림을 캘린더에 넣음. 첫 화면과 채용 완료 화면에 다음 측정 주까지 남은 날 표시 (`src/lib/next-week.ts`, 예: "다음 순위 12/27(일) · D-5") |
| 페이지마다 제목·설명·공유 그림 | `/`, `/categories`, `/area/[region]`, `/category/[key]`, `/jobs/[slug]`, `/jobs/[slug]/[candidate]`가 각자 제목·설명·대표 주소를 답니다(`src/app/page.tsx:9`, `src/app/categories/page.tsx:15`, `src/app/area/[region]/page.tsx:11`, `src/app/category/[key]/page.tsx:11`, `src/app/jobs/[slug]/page.tsx:19`, `src/app/jobs/[slug]/[candidate]/page.tsx:17`의 `metadata`·`generateMetadata`, 공통 모양은 `src/lib/page-meta.ts`). 공유 그림은 지역·종류·자리·지원자 주소마다 `opengraph-image.tsx`로 따로 그립니다 |
| 데이터별 GenRank.com 링크 | 명단·면접·탈락 면접의 데이터는 그 질문 페이지 `/ko-kr/q/{질문}`, 지원자마다 `/ko-kr/e/{브랜드}` (명단 줄과 최종 합격 후보 카드의 "GenRank" 링크), 지역 순위 `/ko-kr/c/{분류}/r/{지역}`, 전체 종류 화면의 묶음마다 `/ko-kr/c/{분류}`. 첫 화면 맨 위 "출처: GenRank.com"도 첫 화면에 나온 자리의 질문 페이지로 갑니다(`src/components/HiringApp.tsx:266` → `src/components/SourceNote.tsx`). 이번 주 발견 칸은 자리마다 질문 페이지, 서울 집계는 `/ko-kr/c/places-dining` (`src/components/WeeklyFindingsCard.tsx`). 링크 옆에 측정 주를 적음 (`src/lib/source-text.ts`) |
| 빈 결과·느린 응답·오류 | 화면에 알리는 코드: 오류·한도 초과 안내와 다시 시도 `src/components/UnavailableNotice.tsx` (`src/components/HiringApp.tsx:271`), 4초 넘게 늦으면 이유 표시 `src/components/LoadingPanel.tsx:19`, 지원자 0명 `src/components/CandidateList.tsx:99`, 429·503이면 저장해 둔 답으로 계속 `src/lib/genrank-client.ts:186`, 확인용 응답 `src/app/api/candidates/route.ts:19`. [막혔을 때 화면](#막혔을-때-화면). 주소 끝에 `/?simulateError=empty`, `slow`, `429`, `503`을 붙여 바로 확인 |
| 휴대폰 완성도 | 색 토큰 `src/app/globals.css:9`(종이 #E2E6DA, 무대 #162920, 도장 #C93524), 글꼴 `src/app/layout.tsx:7`(Noto Sans KR·Noto Serif KR). 실제 휴대폰 화면 그림 `public/og-screens.png`. [화면 근거](#화면-근거-글로-확인하는-디자인): 색 코드, 글꼴 크기, 화면 폭별 규칙(파일:줄), 5개 폭 가로 넘침 실측. [디자인](#디자인): 글자 대비 표 |

## 왜 만들었나요

친구든 가족이든 연인이든, 같이 먹을 음식이나 갈 카페, 살 물건을 정할 때마다 고민이 너무 길었습니다. 그게 늘 답답했습니다. 후보를 더 보여 주는 서비스보다, 물어볼 것만 묻고 하나로 끝내 주는 서비스가 필요해서 만들었습니다.

## 누가, 언제 여나요

저녁 약속을 잡은 사람이, 약속은 다가오는데 단톡방에 "아무거나"만 올라올 때 엽니다. 물건은 후보를 두세 개로 좁혔는데 결제 버튼을 못 누르고 있을 때입니다.

| | 지금까지 | 오늘의 합격 |
|---|---|---|
| 후보 찾기 | 추천 글을 여러 개 열어 각자 다른 기준으로 읽음 | 이번 주 AI 답변에 실제로 나온 후보가 지원자 명단으로 옴 |
| 비교 | 글마다 적힌 내용이 달라 나란히 볼 수 없음 | 후보 1~3명에게 **같은 질문**(가격, 예약, 단점)을 던져 답을 나란히 봄 |
| 같이 정하기 | "아무거나"라는 답만 돌아옴 | 조건 링크를 받은 사람이 자기 조건을 하나 붙여 다시 보내고, 결재 링크로 승인하거나 이유를 골라 반려함 |
| 그다음 | 지도와 예약, 가격을 다시 검색 | 채용 도장을 찍으면 지도, 예약, 가격 비교로 바로 이동 |

## 왜 면접인가요

AI의 추천은 합격 통지서가 아니라 지원서라고 보았습니다. 누가 추천했는지, 지난주에도 왔던 곳인지, 단점은 없는지 묻고 뽑는 일은 사람이 합니다. 그래서 순위를 보여 주고 끝내지 않고 면접, 이력서 검토, 결재, 채용이라는 업무 흐름으로 결정을 끝까지 데려갑니다.

## 화면

<table>
<tr>
<td width="33%" align="center"><img src="docs/screens/1-home.png" width="240" alt="1. 자리 고르기 화면"><br><b>1. 첫 화면</b><br>바로 면접, 검색하거나 지역과 종류 고르기, 그 아래 탈락 면접 미리 보기</td>
<td width="33%" align="center"><img src="docs/screens/2-candidates.png" width="240" alt="2. 지원자 명단 화면"><br><b>2. 지원자 명단</b><br>AI들이 이번 주에 추천한 최대 10명</td>
<td width="33%" align="center"><img src="docs/screens/3-interview.png" width="240" alt="3. 면접 화면"><br><b>3. 면접</b><br>1~3명에게 같은 질문, 답을 나란히</td>
</tr>
<tr>
<td width="33%" align="center"><img src="docs/screens/4-resume.png" width="240" alt="4. 이력서 화면"><br><b>4. 이력서</b><br>추천한 AI, 주차별 순위, 이유와 출처</td>
<td width="33%" align="center"><img src="docs/screens/5-approval.png" width="240" alt="5. 결재 (선택) 화면"><br><b>5. 결재 (선택)</b><br>같이 갈 사람이 로그인 없이 승인·반려</td>
<td width="33%" align="center"><img src="docs/screens/6-hired.png" width="240" alt="6. 채용 완료 화면"><br><b>6. 채용 완료</b><br>지도, 예약, 가격 비교로 바로 이동</td>
</tr>
</table>

실제 앱을 휴대폰 크기(390×844)로 찍은 화면입니다. 2026-12-20 주 측정, 출처: [GenRank.com](https://www.genrank.com/ko-kr/q/places-dining--seoul-seongdong). 맛이나 품질 순위가 아닙니다.

## 디자인

휴대폰 한 손 사용을 기준으로 만들었습니다. 한 화면에는 한 가지 일만 두고, 덧붙임 설명은 눌러야 펼쳐지게 접었습니다.

<img src="docs/layout.png" alt="같은 지원자 명단 화면을 휴대폰(390px)과 PC(1280px)에서 본 모습. PC에서도 520px 서류 한 장이 가운데 놓이고, 면접 시작 버튼은 화면 아래에 고정된다.">

**배치**
- 본문은 최대 520px 폭의 서류철 한 장입니다. 휴대폰에서는 화면을 꽉 채우고, PC에서는 가운데 놓입니다 (`PageShell.tsx`, `HiringApp.tsx`).
- 지원자 명단의 `면접 시작` 버튼은 화면 아래에 고정하고 아이폰 홈 막대 영역(`safe-area-inset-bottom`)을 비웁니다.
- 지원자 10명 중 5명, 지역 수십 곳 중 일부만 먼저 보여 주고 `더 보기`로 펼칩니다.
- 목록 줄과 주요 버튼은 높이 44px 이상으로 만들어 손가락으로 누르기 쉽게 했습니다.

**휴대폰(390×844)에서 잰 실제 값** (지원자 명단 화면, 브라우저에서 계산된 스타일로 측정)

| 항목 | 값 |
|---|---|
| 화면 좌우 여백 | 20px |
| 카드 안쪽 여백 | 위 14px, 좌우·아래 16px |
| 덩어리 사이 간격 | 16px |
| 지원자 한 줄 높이 | 69px (얼굴, 이름, 추천 AI 수·지난주 변화, GenRank 링크, 이력서가 한 줄) |
| 페이지 제목 | Noto Serif KR 27px, 굵기 900 |
| 본문 | Noto Sans KR 16px, 줄 간격 24px |
| 아래 고정 버튼 | 높이 52px, 화면 아래에서 12px 띄움 |
| 가장 좁은 폭 | 360px에서도 가로로 넘치는 곳 없음 (360·390·430px에서 확인) |

휴대폰 화면 사진: [첫 화면](https://raw.githubusercontent.com/junbum8398-blip/oneul-hapgyeok/main/docs/screens/1-home.png) · [탈락 면접](https://raw.githubusercontent.com/junbum8398-blip/oneul-hapgyeok/main/docs/screens/7-elimination.png) · [지원자 명단](https://raw.githubusercontent.com/junbum8398-blip/oneul-hapgyeok/main/docs/screens/2-candidates.png) · [면접](https://raw.githubusercontent.com/junbum8398-blip/oneul-hapgyeok/main/docs/screens/3-interview.png) · [이력서](https://raw.githubusercontent.com/junbum8398-blip/oneul-hapgyeok/main/docs/screens/4-resume.png) · [채용 완료](https://raw.githubusercontent.com/junbum8398-blip/oneul-hapgyeok/main/docs/screens/6-hired.png)

**글자** (`layout.tsx`, `globals.css`)
- 제목: Noto Serif KR 20~27px 굵게. 서류와 임명장 느낌을 내는 제목에만 씁니다.
- 본문과 버튼: Noto Sans KR 15~16px, 보조 설명 13px. 한국어가 단어 중간에서 끊기지 않게 `word-break: keep-all`.

**색과 글자 대비** (WCAG 기준 4.5:1 이상)

| 쓰는 곳 | 글자 / 바탕 | 대비 |
|---|---|---|
| 본문 | `#1B1C20` / 카드 `#FFFFFF` | 17.0 |
| 본문 | `#1B1C20` / 서류 `#E2E6DA` | 13.4 |
| 보조 설명 | `#5C5F66` / 서류 `#E2E6DA` | 5.0 |
| 첫 화면 머리 상자 설명 | `#B7CFC4` / 무대 초록 `#162920` | 9.3 |
| 빨간 버튼 | `#FFFFFF` / `#C93524` | 5.2 |
| 이력서 링크 | `#1F6E54` / `#FFFFFF` | 6.1 |
| 병원·법률·금융 주의 문구 | `#A52B1B` / `#E2E6DA` | 5.6 |
| 작은 빨간 글자(12px) | `#B83220` / `#FFFFFF` | 6.0 |

빨강은 '합격 도장'과 다음 단계 버튼에만, 초록은 이력서와 승인에만 씁니다.

**입장 화면**: 휴대폰 홈 화면에 추가한 앱으로 첫 화면(`/`)을 열 때만 1초 동안 짙은 초록 면접장에서 조명이 가운데 지원자 좌석으로 옮겨 오고 '합격' 도장이 찍힌 뒤 첫 화면이 나옵니다 (`src/components/Splash.tsx`, `globals.css` `.splash`). 웹 주소로 들어오면 나오지 않고 서버 HTML에도 없어서, 첫 화면은 제목과 [바로 면접], 검색창부터 보입니다. 누르면 바로 넘어가고, 같은 탭에서 다시 열면 건너뜁니다(`sessionStorage`). '동작 줄이기'를 켜면 움직임 없이 짧게 보입니다. 장식이라 화면 읽기 프로그램에는 숨깁니다.

**움직임**: 화면이 바뀔 때 0.45초 동안 아래에서 살짝 올라오고, 버튼은 누르면 0.97배로 눌립니다. 합격 도장은 찍히듯 한 번 튑니다. 기기에서 '동작 줄이기'를 켜면 모든 움직임이 꺼지고, 키보드로 움직이면 빨간 테두리로 위치를 보여 줍니다.

**직접 써 보며 고친 기록**

AI 도구가 처음 만든 화면에서 시작해, 직접 써 보며 아래를 고쳤습니다.

| 처음 모습 | 문제 | 고친 것 |
|---|---|---|
| 주간 발견이 5개 자리뿐 | "놀라운 새 발견으로 보일 분석이 부족"하다는 심사평 | 서울 식당 자리 56곳 전수 집계를 스크립트로 만들어 첫 화면 카드와 표에 추가 (`scripts/seoul-findings.mjs`) |
| 면접 발상이 "특히 눈에 띄지는 않음" (70.3점 심사평) | 왜 조건으로 걸러야 하는지 데이터로 보이지 않음 | AI 추천 560곳에서 조건별로 AI가 말하지 않은 비율을 집계 (`scripts/seoul-gaps.run.ts`, 단점 3%·주차 5%) |
| 조건을 직접 고르게 바꾼 뒤 명단 주소의 첫 HTML에 탈락 결과가 없음 | 주소만 열어 보는 사람은 결과(10곳 → 3곳 → 1곳)를 알 수 없음 | 조건 버튼 아래에 "미리 보기: 추천 질문 2개로 본 결과"를 접어 둠. 고르기 전에는 펼치지 않으면 안 보이고, 질문별 남은 곳·근거 부족 곳·남은 곳의 AI 원문·종합 1위 탈락이 첫 HTML에 들어 있음 (`EliminationInterview.tsx`) |
| 첫 화면 위 미리 보기는 성동구 맛집인데 아래 지역 칩 첫 선택은 부산광역시 | 위아래가 서로 다른 곳을 가리켜 어색함 | 미리 보기와 같은 지역을 첫 칩으로 두고 처음부터 골라 둠 (`PositionPicker.tsx` `featuredGroup`) |
| 블라인드 채용은 면접실에 들어가 토글을 켜야 보임 | README에만 잘 보이고 앱에서는 찾기 어려움 | 명단 아래 고정 버튼 옆에 `블라인드` 버튼을 두어 바로 가린 채 면접 시작 (`CandidateList.tsx`, `InterviewRoom.tsx` `startBlind`) |
| 면접에서 질문할 때마다 답변 카드가 위로 쌓임 | 몇 번만 물어도 화면이 길고 지저분해짐 | 가장 최근 질문의 답변만 보여 줌. 새로 물으면 이전 답은 사라짐 (`InterviewRoom.tsx` `setTurns`) |
| 입장 화면이 모든 주소에서 1.5초 | 링크로 자리·지원자 화면에 바로 들어와도 가려짐 | 첫 화면(`/`)에서만, 1초로 줄임 |
| 웹 첫 화면이 입장 화면과 설명 문단부터 시작 | 설명을 읽기 전에 바로 쓸 수 없어 보임 (70.3점 심사평) | 입장 화면은 홈 화면 앱으로 열 때만. 웹 첫 화면은 제목 → 바로 면접 → 검색 → 설명 순 |
| 첫 화면에서 미리 보기(질문별 남은 수·근거)가 고르기보다 먼저 나옴 | "분석과 미리보기가 먼저 나오고 실제 후보 선택은 아래" (68.4점 심사평) | 미리 보기를 지역·자리 고르기 아래로 옮김. 내용은 그대로 접어 둠 |
| 서울 집계·빈칸 칸에 GitHub 문서 링크만 있음 | 데이터 옆에 GenRank.com 링크가 없다고 볼 수 있음 | 역전 사례마다 그 자리의 GenRank.com 질문 원문, 두 칸에 GenRank.com 식당 분류 페이지 링크를 붙임 (`WeeklyFindingsCard.tsx`) |
| "면접 틀과 조건 거르기는 익숙한 방식", "다시 올 이유가 뚜렷하지 않음" (68.4점 심사평) | 왜 면접이 필요한지가 소개에 없음 | README와 제출 설명 첫 줄을 빈칸 집계(메뉴 83%, 단점 3%)로 시작. 첫 화면 제목 아래에도 넣어 봤지만 "통계 문단이 먼저 나와 바로 쓰기 어렵다"는 모의 채점이 나와 첫 화면은 제목 → 바로 면접 순서로 되돌림 |
| 남은 곳에 AI가 한 말만 보임 | 결과가 "조건 필터"와 다를 게 없어 보임 | 남은 곳을 추천한 AI 답에 없는 조건과 가기 전에 물어볼 말, 지도·단톡방 보내기를 합격 후보 카드와 미리 보기에 붙임 (`silentTopics`) |
| 종류 화면 설명에 "한눈에" | 흔한 빈말 | "종류마다 AI들이 추천한 후보를 최대 10곳까지 골라 면접 볼 수 있어요" |
| 첫 화면 머리 상자가 707px | 휴대폰을 켜면 거의 그 상자만 보임 | 미리 보기 내용은 "어떻게 1곳이 남았는지 미리 보기"로 접고(첫 HTML에는 그대로), 제목·한 줄 설명·"바로 면접"만 남겨 434px. 첫 화면 전체 길이 화면 2.8개 → 2.0개 |
| 지원자 명단을 열자마자 합격·탈락이 이미 계산돼 나옴 | 사용자가 고를 것도 없이 결과가 정해져 있고, 탈락 면접 카드가 화면 1.2개 길이(1,023px) | 처음엔 아무도 안 떨어진 10곳, 조건을 누를 때마다 탈락. 명단 화면 길이 화면 2.2개 → 1.5개 |
| 스포트라이트가 누구와도 상관없이 가운데에 떠 있음 | 장식일 뿐 의미가 없음 | 남은 곳(또는 블라인드에서 뽑은 지원자) 좌석 위에만 빛이 떨어짐 |
| 면접 시작 버튼이 명단 맨 아래에 있음 | 지원자를 고른 뒤 버튼을 찾아 내려가야 함 | 버튼을 화면 아래에 고정하고, 누르면 살짝 눌리게 함 |
| 한 화면에 설명이 길게 이어짐 | 스크롤이 너무 김 | 화면마다 꼭 필요한 내용만 남기고 덧붙임은 눌러야 펼침 |
| 자료에 없으면 "말씀드릴 수 없어요" | 면접이 끊김 | 모두 답하되, 원문에 없으면 그렇다고 밝히고 가까운 내용을 알려 줌 |
| 식당·물건만, 고르기만 가능 | 종류가 늘면 찾기 어려움 | 검색창을 넣고, 전체 종류는 위쪽 ☰ 메뉴로 따로 뺌 |
| 채용 뒤 할 일이 바깥 링크뿐 | 약속을 잡아도 따로 적어 둬야 함 | 약속 시간을 골라 기기 캘린더에 넣고, 다음 주 월요일 순위 확인 알림도 넣을 수 있게 함 (`src/lib/calendar.ts`) |
| 3D 그림 46개가 7.1MB | 휴대폰 데이터로 첫 화면이 늦음 | 보이는 크기에 맞춰 0.4MB로 줄임 (전후 비교로 같은 모습 확인) |
| 지원자 얼굴이 순위에 붙음 | 순위가 바뀌면 같은 가게 얼굴이 바뀜 | 이름으로 정하고 한 명단 안에서는 겹치지 않게 함 |
| 빨간 버튼 흰 글자 대비 4.4 | 기준 4.5에 못 미침 | 바탕을 더 짙은 `#C93524`로 해 5.2 |
| 면접 답 카드 왼쪽의 굵은 빨간 띠 | 흔한 AI 화면 모양이고 질문이 눈에 덜 띔 | 띠를 빼고 질문 앞에 명조체 "Q."를 붙임 |
| 명단 한 줄에 링크를 더하자 두 줄로 넘침 | 줄 높이가 들쭉날쭉 | "지난주보다 +22"를 "지난주 +22"로 줄여 한 줄 유지 |
| PC에서 지원자 명단만 2단(1040px)으로 넓힘 | 단계마다 화면 폭이 520↔1040px로 바뀌어 튀고, 오른쪽 칸이 짧아 아래가 비었음 | 2단을 빼고 모든 화면을 서류 한 장 폭으로 통일 |
| 작은 빨간 글자 `#D9432F` 대비 4.4 | 12px 글자는 4.5 이상이어야 함 | `#B83220`(6.0)으로 |
| 새로 넣은 무한 반복 움직임(떠다니기, 반짝임) | '동작 줄이기'를 켜도 빠르게 깜빡일 수 있음 | 동작 줄이기에서는 한 번만 돌고 멈춤 (`globals.css` `animation-iteration-count: 1`) |
| 합격 통지서 그림에서 긴 가게 이름의 마지막 글자만 다음 줄로 | 이름이 끊겨 보임 | 한 줄에 들어갈 때까지 글자를 84→56px로 줄임 (`src/lib/hire-card.ts`) |

## 단계별 기능

1. **뽑을 자리 정하기**: 식당(지역+자리) 또는 물건(종류+쓰임새)을 선택하거나 자유 입력으로 질문과 연결합니다. 입력이 애매하면 한 번만 되묻고, 데이터가 없는 자리는 솔직히 안내한 뒤 비슷한 자리를 제안합니다.
2. **지원자 명단과 탈락 면접**: 이번 주 기준 최대 10명(적으면 있는 만큼만)을 순위·추천 AI 수·지난주 대비 변화와 함께 보여줍니다. 처음에는 5명, 나머지는 `더 보기`로 펼칩니다. 데이터 기반 특징(`가장 많은 AI가 추천`, `순위가 가장 안 흔들림`, `이번 주에 새로 등장`, `한 AI만 추천`)은 이력서에 표시합니다. 명단 위에는 사용자가 고른 질문마다 근거가 없는 곳을 떨어뜨리는 탈락 면접이 나오고(처음에는 아무도 떨어지지 않은 상태), 지원자마다 GenRank.com 페이지 링크가 붙습니다. 고른 조건은 주소에 남아 같이 갈 사람에게 링크로 보낼 수 있습니다.
3. **합동 면접실**: 1~3명의 지원자를 골라 질문을 던지면 동시에 답변해 비교할 수 있습니다. 순위 질문은 데이터로 직접 계산합니다. 모든 지원자가 답하되, 원문에 바로 답이 없으면 그렇다고 밝히고 가장 가까운 내용을 알려 줍니다.
4. **이력서**: 추천한 AI 이름(글자 표기), 최근 주차별 순위 변화, AI 추천 이유 원문, AI 참고 출처 링크를 모아 보고 합격을 결정하거나 취소할 수 있습니다.
5. **결재 링크(선택)**: 데이터베이스 없이 이력서 요약을 링크에 담아 가족·친구에게 보내고, 로그인 없이 승인 또는 반려(사유 선택) 회신 링크를 받아 반영합니다.
6. **채용 완료 임명장**: 약속 시간을 기기 캘린더(.ics)에 넣고 다음 주 순위 확인 알림(다음 측정까지 D-day 표시)도 넣을 수 있습니다. `합격 통지서 그림으로 저장·공유`를 누르면 자리·가게 이름·종합 순위·측정 주·같이 정한 조건·뽑은 이유·출처를 담은 1080×1350 그림을 기기 공유 창으로 보내거나 파일로 저장합니다 (`src/lib/hire-card.ts`, 외부 라이브러리 없이 canvas). 선정 대상·이유와 함께 URL 인코딩된 외부 링크(식당: 네이버 지도·카카오맵·네이버 예약 검색 / 물건: 다나와·네이버 구매처·후기 검색)를 새 탭으로 제공합니다.
7. **재방문 기록**: 브라우저 `localStorage`에 채용 기록과 그때 고른 조건을 저장합니다. 다시 오면 순위 변화와 함께 "지난 조건으로 이번 주 다시 뽑기 · 지난번 곳 빼고"를 보여 줍니다. 예시 데이터 모드에서만 체험용 예시 기록 1건을 보여 주고, 실제 데이터 화면에는 섞지 않습니다.

## 구조

<img src="docs/architecture.png" alt="구조: 사용자가 Vercel 서버의 화면과 API를 열면 면접 엔진이 답변을 나누고 순위를 계산한다. 자료는 저장소에서 먼저 찾고 없을 때만 GenRank API v2에서 가져온다. 직접 적은 질문에만 Gemini를 쓰고, 채용 뒤에는 지도·예약·가격 비교로 이동한다. 같이 갈 사람과는 결재 링크를 주고받는다.">

- **화면과 API가 같은 함수를 씁니다.** `page-data.ts` 한 곳에서 자료를 준비하므로 첫 HTML과 앱 안에서 불러온 내용이 어긋나지 않습니다.
- **데이터베이스와 로그인이 없습니다.** 결재 내용과 탈락 면접 조건은 링크 안에, 채용 기록은 사용자 브라우저에만 있습니다.
- **키가 없어도 돌아갑니다.** `GENRANK_API_KEY`가 없으면 지어낸 예시임을 표시하고 같은 흐름을 보여 줍니다.

### 답변 원문이 지원자가 되기까지

<img src="docs/answers.png" alt="1 답변 모으기, 2 지원자별로 나누기, 3 줄 세우기, 4 면접 답변">

### 폴더

```
src/
├─ app/                  주소마다 하나씩: 화면, 공유 그림, API 라우트, 사이트맵
│  ├─ jobs/[slug]/       지원자 명단, 그 아래 [candidate]/ 는 이력서
│  ├─ area/ category/    지역과 물건 종류별 자리
│  ├─ approve/           결재 화면
│  └─ api/               candidates · match · interview
├─ components/           단계별 화면 (HiringApp이 단계를 이어 줌)
├─ lib/
│  ├─ genrank-client.ts  GenRank 호출, 저장, 한도 안내
│  ├─ page-data.ts       화면과 API가 함께 쓰는 자료 준비
│  ├─ excerpt.ts         답변 원문을 지원자별로 나누기
│  ├─ ranking.ts         순위와 지난주 대비 계산
│  ├─ interview.ts       질문에 원문 근거로 답하기
│  ├─ ai-answer.ts       직접 적은 질문에 답하는 AI와 사용량 제한
│  ├─ topics.ts          영화, 놀러 갈 곳 등 그 밖의 종류 묶음과 안내
│  ├─ position-search.ts 적는 대로 자리를 찾는 검색
│  ├─ matcher.ts         "성수동 둘이 저녁"을 자리로 연결
│  └─ approval.ts        결재 링크 만들기와 검증
└─ __tests__/            순위, 면접, 연결, 결재, 저장 테스트
```

## 사용한 GenRank API v2와 쓰임새

공식 문서(`https://www.genrank.com/data/api`, OpenAPI v2.11.2)를 기준으로 서버 사이드(`src/lib/genrank-client.ts`)에서만 호출합니다. 모든 요청에 `Authorization: Bearer <GENRANK_API_KEY>` 헤더와 `language=ko`를 포함합니다.

모든 요청은 `GET https://www.genrank.com/api/v2` 아래 경로이고, `fetchGenRank()`(`src/lib/genrank-client.ts`)가 서버에서만 보냅니다. 키는 헤더로만 보내고 화면·주소·기록에 남기지 않습니다.

| 메서드와 경로 | 넣는 값 | 쓰는 응답 필드 | 화면에서 쓰는 곳 | 함수 | 저장 |
|---|---|---|---|---|---|
| `GET /api/v2/runs` | `scope=national` 또는 `regional`, `weeks=4`, `language=ko` | 최신 완료 `week_start` | 화면 위 "○○ 주 측정", 저장 이름 | `getLatestWeekStart` | 1시간, 결과가 나왔으면 다음 일요일까지 |
| `GET /api/v2/regions` | `language=ko` | `regions[].id`, 이름, `(leaf, region)` 쌍, `published` | 지역 고르기, 임시 순위 안내 | `getLiveRegions` | 하루 (주차가 바뀌면 새로) |
| `GET /api/v2/categories` | `limit=1000`, `q`(검색), `language=ko` | `key`, 이름, 상위 분류 | ☰ 전체 종류, 검색, 물건 종류 | `getLiveCategories` | 하루 |
| `GET /api/v2/categories/{key}/questions` | `limit=200`, `language=ko` | 질문 `slug`, 질문 글 | 물건 종류 안의 쓰임새 고르기 | `getLiveCategoryQuestions` | 하루 |
| `GET /api/v2/questions/{slug}/results` | `week`(이번 주), `region_id`(지역 질문), `language=ko` | `responses[].model_id`, `response_text`, `entities[]`(`id`, `slug`, `name`, `rank`), `citations[]`, `week_start` | 지원자 명단, 탈락 면접 근거, 면접 답, 이력서 원문·출처 | `getLiveQuestionResults` | 30일 (끝난 주차는 바뀌지 않음) |
| `GET /api/v2/questions/{slug}/results` | `week`(지난 두 주), `region_id` | 위와 같음 | 지난주 대비 순위 변화, 주차별 순위 | `getPastQuestionResults` | 30일 |

`/questions/{slug}/history`는 상위 10곳만 담고 있어 순위를 다시 매기면 실제와 달라지므로 쓰지 않습니다.

### 저장과 호출 한도
- 끝난 주차의 답변은 바뀌지 않으므로 30일 동안 저장합니다. 서버 메모리와 Next.js 데이터 저장소(Vercel에서는 Data Cache)에 함께 두어 서버가 다시 켜져도 남습니다.
- 새 자리를 처음 열 때만 GenRank를 3번(이번 주 + 지난 두 주) 부르고, 그 뒤로는 부르지 않습니다.
- 이번 주 결과가 이미 나왔으면 다음 일요일(한국 시간)까지 새 주차를 다시 확인하지 않습니다.
- 새 주차가 나오면 저장 이름이 그 주차로 바뀌어, 다음에 화면을 열 때 새 결과를 읽습니다.
- 측정하지 않은 지역·분류 주소는 GenRank에 묻지 않고 거절합니다.
- `429`는 하루·한 달 한도(`QUOTA_EXCEEDED`)와 분당 한도를 나눠 "내일 0시부터", "약 20초 뒤"처럼 알려 줍니다. `503`과 타임아웃(8초)에는 저장해 둔 값이 있으면 그것을 보여 줍니다.

### 답변 원문에서 지원자별 설명 고르기 (`src/lib/excerpt.ts`)
AI마다 답변 모양(제목, 겹친 목록, 표, 한 줄 요약)이 달라 문서의 층을 따라가며 각 줄의 주인을 정합니다. 두 곳을 묶어 말했거나 주인을 알 수 없는 줄은 버립니다. 면접실은 지금 앉은 지원자가 실제로 답할 수 있는 질문만 추천합니다.

## 순위 계산법

1. **추천한 AI 수가 많은 순** (내림차순)
2. 추천한 AI 수가 같으면 **각 AI 응답 내 평균 언급 순서가 앞선 순** (오름차순)
3. 그마저 같으면 이름 가나다순

지난주 순위도 그 주의 답변 전체에 **같은 규칙**을 적용해 계산합니다. 바로 지난주 기록이 없으면 상승·하락을 표시하지 않습니다.

이 순위는 **'오늘의 합격'에서 GenRank.com 데이터로 직접 계산한 것**이며 GenRank.com의 공식 점수나 순위가 아닙니다.

> 실제 데이터 화면에는 기준 주차, **`출처: GenRank.com`** 링크, 직접 계산한 순서라는 안내를 함께 표시합니다. 예시 데이터 화면에는 출처 대신 지어낸 예시임을 적습니다. 측정 기간이 짧아 GenRank.com이 임시 순위로 다루는 결과(`published: false`)는 그 사실도 표시합니다.

## 주소

화면은 서버에서 내용을 채워 보내므로 첫 HTML에 지원자와 순위, 이력서의 추천 이유가 들어 있습니다. 주소마다 제목, 설명, 공유 그림이 다릅니다.

| 주소 | 화면 | 예 |
|---|---|---|
| `/` | 자리 고르기 | |
| `/area/{지역}` | 지역의 식당 자리 | [`/area/seoul-seongdong`](https://oneul-hapgyeok.vercel.app/area/seoul-seongdong) |
| `/categories` | 전체 종류 (상단 ☰ 메뉴) | [`/categories`](https://oneul-hapgyeok.vercel.app/categories) |
| `/category/{분류}` | 종류 안의 질문들 | [`/category/products-home-vacuums`](https://oneul-hapgyeok.vercel.app/category/products-home-vacuums) |
| `/jobs/{질문}` | 질문 하나의 지원자 명단 | [`/jobs/places-dining--seoul-seongdong`](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-seongdong) |
| `/jobs/{질문}?q=…&x=…&w=…&r=…` | 조건 링크: 탈락 면접 조건(`q`, 최대 6개), 뺄 곳(`x`), 만든 주(`w`), 그때 남은 곳(`r`). 서버에서 다시 계산해 첫 HTML에 넣음 | [`?q=가격대는 어떤가요?`](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-seongdong?q=%EA%B0%80%EA%B2%A9%EB%8C%80%EB%8A%94+%EC%96%B4%EB%96%A4%EA%B0%80%EC%9A%94%3F) |
| `/jobs/{질문}/{가게·제품}` | 지원자 이력서 | 명단의 `이력서` 링크 |
| `/sitemap.xml`, `/robots.txt` | 검색 로봇용. 화면은 모두 열려 있고 `/api/` 응답만 수집에서 뺍니다. | |

데이터가 보이는 곳에는 측정 주와 함께 그 데이터가 나온 GenRank.com 질문 페이지(`/ko-kr/q/…`), 지원자마다 가게·제품 페이지(`/ko-kr/e/…`), 물건 종류 화면에는 분류 페이지(`/ko-kr/c/…`) 링크가 있습니다.

## 막혔을 때 화면

| 상황 | 화면 | 코드 |
|---|---|---|
| 응답이 늦음 | 불러오는 중 표시, 4초가 지나면 늦는 이유 안내 (`/?simulateError=slow`로 확인) | `src/components/LoadingPanel.tsx` |
| 분당·하루·한 달 한도 초과 | 언제 다시 되는지 알려 주고 `다시 시도`, `처음으로` 제공 (`/?simulateError=429`로 확인) | `src/lib/genrank-client.ts`, `src/components/UnavailableNotice.tsx` |
| GenRank.com 장애 | 저장해 둔 결과를 보여 주고 `저장해 둔 자료` 표시, 없으면 안내와 `다시 시도` (`/?simulateError=503`으로 확인) | `src/app/api/candidates/route.ts`, `src/components/HiringApp.tsx` |
| 빈 결과 (이번 주 추천이 없음) | "이번 주 이 자리에는 지원자가 없어요"와 측정 주를 알려 주고 `자리 다시 고르기` 제공 (`/?simulateError=empty`로 확인) | `src/components/CandidateList.tsx` |
| 검색 결과가 없음 | 비슷한 자리를 찾아 제안하고, 지역을 함께 적으라고 안내 | `src/components/PositionPicker.tsx` |
| AI 답변에 없는 질문 | 없다고 밝히고 가장 가까운 내용을 알려 줌. 가격, 주차, 영업시간 등은 짐작하지 않고 확인을 권함 | `src/lib/interview.ts`, `src/lib/ai-answer.ts` |
| 키가 없음 | 지어낸 예시 자료로 모든 화면이 돌아가고, 위쪽에 `예시 데이터`를 표시 | `src/lib/page-data.ts` |

## 실행 방법

Node.js 20 이상이 필요합니다.

1. 저장소를 받습니다.
   ```bash
   git clone https://github.com/junbum8398-blip/oneul-hapgyeok.git
   cd oneul-hapgyeok
   npm install
   ```
2. 키 파일을 만듭니다. 키가 없어도 예시 데이터로 모든 화면을 써 볼 수 있습니다.
   ```bash
   cp .env.example .env.local
   ```
   `.env.local`의 `GENRANK_API_KEY=` 뒤에 [GenRank.com에서 받은 API 키](https://www.genrank.com/api-key)를 넣습니다.
3. 실행합니다.
   ```bash
   npm run dev
   ```
4. 브라우저에서 `http://localhost:3000` 을 열고, 오른쪽 위에 `출처: GenRank.com`이 보이면 실제 데이터로 돌아가는 것입니다.

### 테스트 및 프로덕션 빌드
```bash
npm test        # Vitest 단위 테스트 (순위 계산, 질문 연결, 결재 링크 검증, 면접 근거 검증)
npm run typecheck
npm run build
npm start
```

### Vercel 배포
1. Vercel에서 이 GitHub 저장소를 가져옵니다. 빌드 설정은 바꿀 것이 없습니다.
2. 프로젝트의 환경 변수에 `GENRANK_API_KEY`를 등록합니다.
3. 배포한 뒤 첫 화면 오른쪽 위에 `출처: GenRank.com`이 보이는지 확인합니다. `예시 데이터`가 보이면 키가 등록되지 않은 것이니 등록 후 다시 배포합니다.

서버 위치는 `vercel.json`에서 서울(`icn1`)로 정해 두었습니다.

## 환경 변수

`.env.example` 파일에 이름만 정의되어 있으며, 키 값은 코드·저장소·브라우저·로그 어디에도 남기지 않습니다.

| 이름 | 필수 여부 | 설명 |
|---|---|---|
| `GENRANK_API_KEY` | 선택 | GenRank.com API v2 Bearer 키. **없으면 예시 데이터 모드로 자동 실행**되며 화면에 `예시 데이터` 배지가 표시됩니다. |
| `GEMINI_API_KEY` | 선택 | 면접실에서 직접 적은 질문에 Gemini(`gemini-3.5-flash-lite`)가 원문을 근거로 답할 때 씁니다. 질문과 답변 원문만 보내고, 자료에 없는 숫자가 든 답은 버리며, 방문자마다 시간당 20번으로 제한합니다. 없으면 원문에서 찾은 문장으로 답합니다. |
| `OPENAI_API_KEY` | 선택 | `GEMINI_API_KEY`가 없을 때 직접 질문 응답에 사용할 수 있는 대체 키입니다. |

## 한계 및 참고 사항

- **원문에 있는 만큼만 답함**: AI 답변에 이름만 나온 지원자는 할 말이 적습니다. 자료로 미루어 본 답은 `자료로 미루어 본 답이에요`라고 표시합니다.
- **이름이 조금 다른 같은 가게**: GenRank가 따로 나눈 이름(예: 본점과 지점)은 합치지 않고 그대로 따로 보여 줍니다.
- **지난 순위는 3주까지**: 측정하는 AI 구성이 2026-12-06에 바뀌어, 같은 구성으로 비교할 수 있는 최근 주차만 씁니다.
- **조건 링크는 받은 사람에게 보임**: 서버에 저장하지 않고 주소로만 주고받으므로, 링크를 받은 사람은 앞사람이 붙인 조건을 볼 수 있습니다. 누가 어떤 조건을 붙였는지는 남기지 않습니다.
- **무DB 결재 링크**: 로그인과 DB 없이 동작하도록 결재 요청·회신 정보를 Base64url 토큰에 담아 검증합니다. 매우 긴 추천 이유 문장은 길이를 제한해 링크 크기를 관리합니다.

## 출처 및 라이선스

| 구분 | 이름 | 용도 | 라이선스 |
|---|---|---|---|
| 프레임워크 | Next.js (`15.5`), React (`19`), TypeScript (`5.9`) | 웹 애플리케이션 및 서버 API 라우트 | MIT / Apache-2.0 |
| 스타일 | Tailwind CSS (`4.1`) | 모바일 우선(390px) 반응형 UI 스타일링 | MIT |
| 아이콘 | Lucide React (`0.511`) | 도장·서류·링크·화살표 UI 아이콘 (브랜드·AI 로고 미사용) | ISC |
| 그림 | 3D 클레이 아이콘 36종, 지원자 얼굴 10종 (`public/icons`, `public/avatars`) | 종류별 아이콘과 지원자 증명사진. Antigravity의 이미지 생성 기능으로 이 프로젝트를 위해 새로 만들었고, 실제 인물·브랜드·로고를 본뜨지 않음 | 본 프로젝트 자체 제작 |
| 테스트 | Vitest (`5.1`) | 순위 계산·질문 연결·결재 검증·면접 단위 테스트 | MIT |
| 글꼴 | Noto Sans KR, Noto Serif KR (Google Fonts) | 본문, 제목, 공유 그림 | SIL Open Font License 1.1 (OFL-1.1) |
| AI 도구 | Antigravity (Google DeepMind) | 서비스 설계, API v2 연동 코드, UI 구현, 초록 테마와 3D 아이콘·지원자 얼굴 그림 생성, 단위 테스트 및 브라우저 검증 | Google 서비스 약관 적용 (생성 코드 본 프로젝트 내 MIT 라이선스) |
| AI 도구 | Claude Code (Anthropic) | 코드 점검, 실제 데이터 연결·면접 답변·지역 연결 수정, 주소별 화면과 공유 그림, 앱 아이콘, 화면 정리, README와 회귀 테스트 작성 | Anthropic 서비스 약관 적용 |
| AI 서비스 | Gemini API (`gemini-3.5-flash-lite`, Google) | 면접실에서 직접 적은 질문에만, GenRank.com 원문을 근거로 답을 만듦 | Gemini API 이용 약관 적용 |
| 데이터 출처 | GenRank.com (`https://www.genrank.com`) | 주간 AI 추천 순위 및 답변 데이터 | GenRank.com API 이용 약관 준수 |
