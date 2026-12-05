# Tooling Solution 홈페이지 (초경 절삭공구 · AI 견적)

(주)그릿코퍼레이션이 운영하는 초경 드릴·엔드밀·리머 브랜드 「Tooling Solution」의 홈페이지.
오링솔루션(hasungtech/o-ring-solution) 시스템을 그대로 가져와 공구용으로 바꿨다 — 디자인은 디자인 캔버스(Tooling Solution 홈페이지) 그대로.

- 첫 화면 **AI 견적 엔지니어**: 품번·구멍 치수·피삭재·도면·사진·엑셀을 한 입력창으로 받아
  품번 확정 / 공구 선정 / 절삭 조건(시작값) 계산 / 공구 손상 진단 / 담당자 연결로 답한다 (`app/api/ask`, `lib/ai/prompt.ts`).
  API 키가 없거나 호출이 실패하면 규칙 기반 답변(`lib/triage.ts`)으로 답한다.
- **가격·납기·재고는 사이트 어디에도 없다.** 품번·피삭재·수량이 확정되면 「견적 요청」 → 담당자가 메일로 회신.
- 카탈로그 `lib/catalog/data.ts` — 시리즈 × 직경으로 품번 생성(약 1,000종). 드릴 DIN 6537, 엔드밀 DIN 6527 기준 **참고치**(verified=false) —
  생산 파트너 확정 치수표를 받으면 바꾼다.
- 피삭재는 ISO 513 그룹(P·M·K·N·S·H), 강종 가이드·손상 유형 10종은 `lib/catalog/materials.ts`, 절삭속도 표는 `lib/calc.ts`.
- 공개 언어 4개: 영어(`/`) · 중국어(`/zh`) · 일본어(`/ja`) · 한국어(`/ko`). 나머지 14개 언어 사전은 영어로 임시 연결돼 있고 주소가 만들어지지 않는다 (`lib/i18n.ts` LANGS).
- 홈 본문 01~05 구역은 디자인 캔버스 HTML을 옮긴 것(`lib/home/sections.ts`), 이미지는 `public/home/`.
- 회사 사실(브랜드·이메일·영업시간·인도 조건)은 `lib/facts.ts` 한 곳, 대표 주소는 환경 변수 `SITE_URL`.

## 실행

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # 단위 테스트
npm run eval -- --all   # 규칙 기반 답변 평가 (GOLDEN·HOLDOUT)
npm run build && npm start
```

## 배포 (Vercel) 환경 변수

`.env.example` 참고. 최소: `ANTHROPIC_API_KEY`, `SITE_URL`, 접수 메일(`SMTP_USER`·`SMTP_PASS`·`NOTIFY_TO`), 관리자 비밀번호.
