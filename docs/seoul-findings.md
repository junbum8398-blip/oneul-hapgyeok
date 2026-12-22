# 서울 식당 자리 56곳 탈락 면접 결과 (2026-12-20 주)

`scripts/seoul-findings.mjs`가 이 저장소 서버의 명단 화면을 자리마다 열어 모은 결과입니다. 손으로 적은 숫자가 없습니다.
규칙: 자리마다 추천 질문을 같은 규칙(runElimination)으로 골라, AI 답변 원문에 근거가 없는 곳을 떨어뜨림. 출처: GenRank.com API v2 /questions/{slug}/results.

- 종합 1위가 중간에 떨어진 자리: **41곳 (73%)**, 끝까지 남은 자리: 15곳
- 한 곳만 남은 48곳 중 그곳이 종합 1위인 자리: 11곳
- 종합 10위가 남은 자리: 3곳
- 순위는 GenRank.com이 여러 AI의 답을 모아 매긴 **AI 추천 종합 순위**입니다. 맛이나 품질 순위가 아닙니다.
- 같은 주 안에서는 표의 자리 링크를 열면 실시간 API로 같은 결과가 나옵니다. 새 주가 되면 자료가 바뀌므로 스크립트를 다시 돌립니다.

| 자리 | 남은 수 | 종합 1위 | 남은 곳 순위 | GenRank |
|---|---|---|---|---|
| [강남구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-gangnam) | 10곳 → 1곳 (질문 2개) | 끝까지 남음 | 1위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-gangnam) |
| [강남구 중식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-chinese--seoul-gangnam) | 10곳 → 1곳 (질문 1개) | 떨어짐 | 10위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-chinese--seoul-gangnam) |
| [강남구 일식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-japanese--seoul-gangnam) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 7위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-japanese--seoul-gangnam) |
| [강남구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-gangnam) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 2위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-gangnam) |
| [강남구 양식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-western--seoul-gangnam) | 10곳 → 1곳 (질문 1개) | 떨어짐 | 4위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-western--seoul-gangnam) |
| [광진구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-gwangjin) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 2위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-gwangjin) |
| [광진구 중식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-chinese--seoul-gwangjin) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 3위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-chinese--seoul-gwangjin) |
| [광진구 일식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-japanese--seoul-gwangjin) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 8위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-japanese--seoul-gwangjin) |
| [광진구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-gwangjin) | 10곳 → 1곳 (질문 2개) | 끝까지 남음 | 1위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-gwangjin) |
| [광진구 양식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-western--seoul-gwangjin) | 10곳 → 1곳 (질문 2개) | 끝까지 남음 | 1위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-western--seoul-gwangjin) |
| [중구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-jung) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 9위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-jung) |
| [중구 중식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-chinese--seoul-jung) | 10곳 → 2곳 (질문 2개) | 끝까지 남음 | 여러 곳 | [원문](https://www.genrank.com/ko-kr/q/places-dining-chinese--seoul-jung) |
| [중구 일식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-japanese--seoul-jung) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 3위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-japanese--seoul-jung) |
| [중구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-jung) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 4위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-jung) |
| [중구 양식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-western--seoul-jung) | 10곳 → 2곳 (질문 2개) | 떨어짐 | 여러 곳 | [원문](https://www.genrank.com/ko-kr/q/places-dining-western--seoul-jung) |
| [성동구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-seongdong) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 3위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-seongdong) |
| [성동구 중식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-chinese--seoul-seongdong) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 3위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-chinese--seoul-seongdong) |
| [성동구 일식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-japanese--seoul-seongdong) | 10곳 → 2곳 (질문 2개) | 끝까지 남음 | 여러 곳 | [원문](https://www.genrank.com/ko-kr/q/places-dining-japanese--seoul-seongdong) |
| [성동구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-seongdong) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 8위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-seongdong) |
| [성동구 양식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-western--seoul-seongdong) | 10곳 → 3곳 (질문 2개) | 끝까지 남음 | 여러 곳 | [원문](https://www.genrank.com/ko-kr/q/places-dining-western--seoul-seongdong) |
| [용산구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-yongsan) | 10곳 → 2곳 (질문 2개) | 떨어짐 | 여러 곳 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-yongsan) |
| [용산구 중식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-chinese--seoul-yongsan) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 2위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-chinese--seoul-yongsan) |
| [용산구 일식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-japanese--seoul-yongsan) | 10곳 → 2곳 (질문 2개) | 끝까지 남음 | 여러 곳 | [원문](https://www.genrank.com/ko-kr/q/places-dining-japanese--seoul-yongsan) |
| [용산구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-yongsan) | 10곳 → 1곳 (질문 2개) | 끝까지 남음 | 1위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-yongsan) |
| [용산구 양식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-western--seoul-yongsan) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 2위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-western--seoul-yongsan) |
| [종로구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-jongno) | 10곳 → 1곳 (질문 3개) | 떨어짐 | 3위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-jongno) |
| [종로구 일식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-japanese--seoul-jongno) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 7위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-japanese--seoul-jongno) |
| [종로구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-jongno) | 10곳 → 1곳 (질문 3개) | 떨어짐 | 2위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-jongno) |
| [종로구 양식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-western--seoul-jongno) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 10위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-western--seoul-jongno) |
| [서대문구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-seodaemun) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 4위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-seodaemun) |
| [서대문구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-seodaemun) | 10곳 → 1곳 (질문 2개) | 끝까지 남음 | 1위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-seodaemun) |
| [서대문구 양식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-western--seoul-seodaemun) | 10곳 → 2곳 (질문 2개) | 떨어짐 | 여러 곳 | [원문](https://www.genrank.com/ko-kr/q/places-dining-western--seoul-seodaemun) |
| [영등포구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-yeongdeungpo) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 2위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-yeongdeungpo) |
| [영등포구 중식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-chinese--seoul-yeongdeungpo) | 10곳 → 1곳 (질문 2개) | 끝까지 남음 | 1위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-chinese--seoul-yeongdeungpo) |
| [영등포구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-yeongdeungpo) | 10곳 → 1곳 (질문 2개) | 끝까지 남음 | 1위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-yeongdeungpo) |
| [동작구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-dongjak) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 3위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-dongjak) |
| [동작구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-dongjak) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 2위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-dongjak) |
| [마포구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-mapo) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 2위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-mapo) |
| [마포구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-mapo) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 3위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-mapo) |
| [노원구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-nowon) | 10곳 → 3곳 (질문 1개) | 떨어짐 | 여러 곳 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-nowon) |
| [노원구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-nowon) | 10곳 → 1곳 (질문 2개) | 끝까지 남음 | 1위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-nowon) |
| [송파구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-songpa) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 4위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-songpa) |
| [송파구 한식당](https://oneul-hapgyeok.vercel.app/jobs/places-dining-korean--seoul-songpa) | 10곳 → 1곳 (질문 2개) | 끝까지 남음 | 1위 | [원문](https://www.genrank.com/ko-kr/q/places-dining-korean--seoul-songpa) |
| [도봉구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-dobong) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 2위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-dobong) |
| [동대문구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-dongdaemun) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 5위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-dongdaemun) |
| [은평구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-eunpyeong) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 4위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-eunpyeong) |
| [강북구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-gangbuk) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 5위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-gangbuk) |
| [강동구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-gangdong) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 2위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-gangdong) |
| [강서구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-gangseo) | 10곳 → 1곳 (질문 3개) | 끝까지 남음 | 1위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-gangseo) |
| [금천구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-geumcheon) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 8위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-geumcheon) |
| [구로구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-guro) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 10위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-guro) |
| [관악구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-gwanak) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 2위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-gwanak) |
| [중랑구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-jungnang) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 4위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-jungnang) |
| [서초구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-seocho) | 10곳 → 1곳 (질문 2개) | 끝까지 남음 | 1위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-seocho) |
| [성북구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-seongbuk) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 6위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-seongbuk) |
| [양천구 맛집](https://oneul-hapgyeok.vercel.app/jobs/places-dining--seoul-yangcheon) | 10곳 → 1곳 (질문 2개) | 떨어짐 | 4위 | [원문](https://www.genrank.com/ko-kr/q/places-dining--seoul-yangcheon) |
