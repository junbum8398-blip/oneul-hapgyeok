# 화면 폭별 자동 검사 결과

`npm run build && npm start`로 띄운 이 저장소 화면을 `node scripts/check-mobile.mjs`가 실제 브라우저(헤드리스 Chrome)로 잰 값입니다. 손으로 적은 숫자가 아닙니다.

- 검사한 때: 2026-12-23 03:20 UTC
- 검사한 화면: 첫 화면, 전체 종류, 지원자 명단·탈락 면접, 지원자 이력서, 합격 완료 (각 폭마다)
- 누름 영역 기준: 높이 44px 이상 (Apple HIG 44pt). 문장 속 글자 링크는 WCAG 2.5.8 예외로 따로 셈

| 검사 | 320px | 360px | 390px | 430px | 1024px | 1280px |
|---|---|---|---|---|---|---|
| 가로 넘침 없음 (scrollWidth = 화면 폭) | PASS 320 | PASS 360 | PASS 390 | PASS 430 | PASS 1024 | PASS 1280 |
| 글자 잘림·화면 밖 없음 | PASS 0곳 | PASS 0곳 | PASS 0곳 | PASS 0곳 | PASS 0곳 | PASS 0곳 |
| 누름 영역 44px 이상 | PASS 676/676 | PASS 678/678 | PASS 678/678 | PASS 678/678 | PASS 678/678 | PASS 678/678 |
| 첫 화면 → 명단 → 면접 → 이력서 → 합격 | PASS | PASS | PASS | PASS | PASS | PASS |
| 합격 통지서 그림 1080×1350 | PASS | PASS | PASS | PASS | PASS | PASS |
| (참고) 문장 속 글자 링크 수 | 18 | 18 | 18 | 18 | 18 | 18 |

걸린 곳 없음.
