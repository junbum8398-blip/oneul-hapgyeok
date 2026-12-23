# AI 추천의 빈칸: 서울 식당 자리 56곳 (2026-12-20 주 측정)

AI가 추천한 서울 식당 560곳(그 가게를 말한 AI 답 1051개)에서, 가기 전에 묻는 조건을 AI가 한 번이라도 말했는지 셌습니다.

- 계산: `npm run findings:gaps` (`scripts/seoul-gaps.run.ts`). 이 저장소 서버가 GenRank.com API v2에서 받은 지원자 명단을 자리마다 받아, 면접장과 같은 규칙(`src/lib/interview.ts`)으로 셉니다.
- 센 범위는 각 AI 답에서 그 가게를 말한 부분입니다. 글자 규칙이라 특이한 표현은 놓칠 수 있습니다. 맛이나 품질 평가가 아닙니다.

## 조건별: AI가 그 가게에 대해 말했나

| 조건 | 말한 곳 | 비율 |
|---|---|---|
| 대표 메뉴 | 462곳 / 560곳 | 83% |
| 가격 | 249곳 / 560곳 | 44% |
| 위치 | 191곳 / 560곳 | 34% |
| 분위기 | 164곳 / 560곳 | 29% |
| 영업시간 | 118곳 / 560곳 | 21% |
| 예약·웨이팅 | 77곳 / 560곳 | 14% |
| 혼밥 | 57곳 / 560곳 | 10% |
| 주차 | 30곳 / 560곳 | 5% |
| 단점 | 16곳 / 560곳 | 3% |

자리마다 종합 1위로 꼽힌 56곳 가운데 17곳은 예약·웨이팅, 가격, 주차, 영업시간을 하나도 말하지 않았고, 단점을 말한 곳은 2곳입니다.

## 자리별 종합 1위가 말한 조건 (○ 말함, · 말하지 않음)

| 자리 | 종합 1위 | 대표 메뉴 | 가격 | 위치 | 분위기 | 영업시간 | 예약·웨이팅 | 혼밥 | 주차 | 단점 | GenRank.com |
|---|---|---|---|---|---|---|---|---|---|---|---|
| [도봉구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-dobong) | 소문난순대국 | · | · | ○ | ○ | · | ○ | ○ | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-dobong) |
| [동대문구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-dongdaemun) | 혜성칼국수 | ○ | · | · | ○ | · | ○ | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-dongdaemun) |
| [동작구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-dongjak) | 우대옥 사당본점 | ○ | · | ○ | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-dongjak) |
| [은평구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-eunpyeong) | 옥탑방 | ○ | ○ | · | · | · | ○ | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-eunpyeong) |
| [강북구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-gangbuk) | 수유손칼국수 | ○ | · | ○ | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-gangbuk) |
| [강동구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-gangdong) | 풍년상회 | ○ | · | · | · | · | ○ | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-gangdong) |
| [강남구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-gangnam) | 정희 강남역점 | ○ | ○ | · | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-gangnam) |
| [강서구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-gangseo) | 산청숯불가든 마곡 | ○ | ○ | ○ | ○ | ○ | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-gangseo) |
| [금천구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-geumcheon) | 최우영고기야 | ○ | ○ | · | · | · | · | ○ | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-geumcheon) |
| [구로구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-guro) | 라마노피자 | ○ | · | · | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-guro) |
| [관악구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-gwanak) | 사부링 | ○ | · | · | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-gwanak) |
| [광진구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-gwangjin) | 성수완당 | ○ | · | ○ | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-gwangjin) |
| [종로구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-jongno) | 오죽이네 | ○ | · | ○ | · | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-jongno) |
| [중구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-jung) | 산수갑산 | ○ | · | · | · | ○ | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-jung) |
| [중랑구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-jungnang) | 용마해장국 | ○ | ○ | ○ | · | ○ | ○ | · | · | ○ | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-jungnang) |
| [마포구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-mapo) | 진미식당 | ○ | · | · | · | · | ○ | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-mapo) |
| [노원구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-nowon) | 목삼화로 노원 본점 | · | · | ○ | · | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-nowon) |
| [서초구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-seocho) | 담 | ○ | ○ | · | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-seocho) |
| [서대문구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-seodaemun) | 담산 신촌본점 | ○ | · | ○ | · | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-seodaemun) |
| [성북구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-seongbuk) | 성북동누룽지백숙 | ○ | · | · | · | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-seongbuk) |
| [성동구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-seongdong) | 고우성수 | ○ | · | · | · | · | ○ | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-seongdong) |
| [송파구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-songpa) | 멘야하나비 (본점) | ○ | · | · | · | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-songpa) |
| [양천구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-yangcheon) | 락희안 목동직영점 | · | ○ | · | · | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-yangcheon) |
| [영등포구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-yeongdeungpo) | 대한옥 | ○ | · | · | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-yeongdeungpo) |
| [용산구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-yongsan) | 몽탄 | ○ | ○ | · | · | · | ○ | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-yongsan) |
| [강남구 중식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-chinese--seoul-gangnam) | 초선과여포 | ○ | · | ○ | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-chinese--seoul-gangnam) |
| [광진구 중식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-chinese--seoul-gwangjin) | 송화산시도삭면 | ○ | ○ | ○ | · | ○ | ○ | ○ | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-chinese--seoul-gwangjin) |
| [중구 중식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-chinese--seoul-jung) | 안동장 | ○ | ○ | ○ | ○ | ○ | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-chinese--seoul-jung) |
| [성동구 중식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-chinese--seoul-seongdong) | 희희 더블해피니스 | ○ | ○ | ○ | ○ | ○ | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-chinese--seoul-seongdong) |
| [영등포구 중식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-chinese--seoul-yeongdeungpo) | 대관원 | ○ | ○ | ○ | ○ | ○ | ○ | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-chinese--seoul-yeongdeungpo) |
| [용산구 중식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-chinese--seoul-yongsan) | 꺼거 | ○ | ○ | · | ○ | · | ○ | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-chinese--seoul-yongsan) |
| [강남구 일식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-japanese--seoul-gangnam) | 오레노라멘 강남점 | ○ | ○ | ○ | · | ○ | · | ○ | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-japanese--seoul-gangnam) |
| [광진구 일식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-japanese--seoul-gwangjin) | 호야초밥참치 본점 | ○ | ○ | · | · | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-japanese--seoul-gwangjin) |
| [종로구 일식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-japanese--seoul-jongno) | 일품 광화문점 | ○ | ○ | ○ | · | · | ○ | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-japanese--seoul-jongno) |
| [중구 일식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-japanese--seoul-jung) | 진작 | ○ | · | ○ | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-japanese--seoul-jung) |
| [성동구 일식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-japanese--seoul-seongdong) | 스시도쿠 더성수 | ○ | ○ | ○ | · | ○ | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-japanese--seoul-seongdong) |
| [용산구 일식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-japanese--seoul-yongsan) | 스시이젠 | ○ | ○ | ○ | · | ○ | ○ | ○ | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-japanese--seoul-yongsan) |
| [동작구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-dongjak) | 정담은 | ○ | ○ | ○ | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-dongjak) |
| [강남구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-gangnam) | 모아 강남 | ○ | · | · | · | ○ | ○ | · | · | ○ | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-gangnam) |
| [광진구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-gwangjin) | 송림식당 | ○ | ○ | ○ | ○ | · | · | · | ○ | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-gwangjin) |
| [종로구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-jongno) | 종로도담 | ○ | · | · | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-jongno) |
| [중구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-jung) | 청와옥 을지로3가직영점 | ○ | ○ | ○ | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-jung) |
| [마포구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-mapo) | 마포옥 | ○ | · | · | · | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-mapo) |
| [노원구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-nowon) | 예향정 노원점 | ○ | ○ | ○ | ○ | ○ | · | ○ | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-nowon) |
| [서대문구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-seodaemun) | 담산 신촌본점 | ○ | ○ | ○ | · | ○ | ○ | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-seodaemun) |
| [성동구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-seongdong) | 고우성수 | ○ | ○ | · | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-seongdong) |
| [송파구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-songpa) | 툇마루밥상 | ○ | ○ | · | ○ | · | · | ○ | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-songpa) |
| [영등포구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-yeongdeungpo) | 예가원 | ○ | ○ | ○ | · | ○ | · | · | ○ | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-yeongdeungpo) |
| [용산구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-yongsan) | 능동미나리 | ○ | ○ | ○ | · | ○ | ○ | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-yongsan) |
| [강남구 양식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-western--seoul-gangnam) | 더미뇽서울 | ○ | ○ | ○ | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-western--seoul-gangnam) |
| [광진구 양식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-western--seoul-gwangjin) | 탄토탄토 | ○ | ○ | ○ | ○ | ○ | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-western--seoul-gwangjin) |
| [종로구 양식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-western--seoul-jongno) | 콩카세 안국 | · | · | · | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-western--seoul-jongno) |
| [중구 양식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-western--seoul-jung) | 을지다락 | ○ | · | ○ | ○ | · | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-western--seoul-jung) |
| [서대문구 양식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-western--seoul-seodaemun) | 이석덕생면파스타 신촌점 | ○ | ○ | · | ○ | ○ | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-western--seoul-seodaemun) |
| [성동구 양식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-western--seoul-seongdong) | 세디치 | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-western--seoul-seongdong) |
| [용산구 양식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-western--seoul-yongsan) | 심퍼티쿠시 용산점 | ○ | ○ | ○ | ○ | ○ | · | · | · | · | [원문](https://www.genrank.com/ko-kr/q/places-dining-western--seoul-yongsan) |

출처: GenRank.com
