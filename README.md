# 오링솔루션 홈페이지 (O-Ring Solution Home)

산업용 O-링 제조사 「오링솔루션」(Grit Corporation 운영)의 원페이지 홈페이지. 핵심은 히어로의 **AI 견적 엔지니어** —
하나의 통합 입력창(텍스트+파일)으로 문의를 받아 규격 확정 / 재질 상담 / 홈 설계·중량·규격 환산 계산 /
고장 진단 / 후속 질문 / 에스컬레이션까지 처리하는 플로우이며, 그 아래 글로벌 섹션(인터랙티브 3D 지구본)과
회사 정보 푸터로 구성된다.

**주력 시장은 한국을 제외한 세계 모든 국가 (대표 결정 — 2026-11-04 재확인).** 사이트·AI 답변·결제·인도 조건의 기준은 해외 고객이며, 한국 고객 문의도 같은 품질로 응대한다.

**수출 전용 사이트 (2026-10-28 결정).** 영어가 대표 주소(`/`)이고 17개 언어가 `/<code>` 하위 주소를 갖는다:
zh(简体) · zh-tw(繁體) · ja · de · es · fr · pt(BR) · ru · ar(RTL) · hi · id · vi · th · tr · it · pl, 그리고 운영 확인용
ko(`/ko`, 제거 시점은 별도 지시). 각 언어는 번역투가 아니라 그 시장의 구매 담당자가 쓰는 표현으로 썼다
(`lib/locales/<code>.ts` 머리말 참고). 약관·개인정보 고지는 영어 1개가 계약 언어이며 한국어 초안은 `docs/법적문서_초안_한국어.md`.

**가격·납기·재고는 사이트 어디에도 없다.** AI가 규격·재질·수량을 확정하면 고객이 카드의 「견적 요청」을 눌러
연락처를 남기고, 담당자가 고객 언어로 가격·납기를 직접 회신한다 (2026-10-27 결정, `lib/facts.ts` 참고).

거래 조건 (2026-10-28 결정, `lib/facts.ts` · 이용약관 제3조·제7조 · AI 프롬프트에 반영):
결제는 국내 세금계산서 + 계좌이체 / 수출 인보이스 + 해외 송금(T/T), 인도 조건은 EXW 기본(운송은 요청 시 담당자 견적),
반품은 불량·오배송 7일 내 무상 교환 · 단순 변심은 미개봉 표준 규격만 · 주문 제작품 불가.
`oringsolution.com`은 `www.oringsolution.ai`로 영구 이동한다 (`next.config.mjs`).

디자인 핸드오프 `design/HANDOFF.md`의 사양을 Next.js(App Router) + React 19 + TypeScript로 재구현한 것이다.

## 실행

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start

npm run eval             # 트리아지 골든 세트 회귀 측정
npm run import:catalog   # 사내 규격 CSV → 카탈로그 반영 (아래 참고)
```

Node 20+ 권장. `ANTHROPIC_API_KEY` 없이도 규칙 기반 폴백으로 전체 데모가 동작한다.

## 배포 (Vercel 권장)

1. Vercel에 저장소 연결 (기본 브랜치 `main`).
2. 환경 변수 설정 — `.env.example` 참고, 단계별 안내는 `docs/운영_설정_안내.md`:
   - `ANTHROPIC_API_KEY` (필수 — 없으면 AI 대신 서버의 규칙 기반 트리아지로 답한다)
   - `TICKET_WEBHOOK_URL` (오픈 전 필수 — 구글 Apps Script 웹 앱 주소. 접수를 시트에 기록하고 담당자에게 메일.
     원본 `docs/apps-script/Code.gs`. 미설정이면 배포 환경에서 접수를 받지 않는다 — 거짓 접수 금지.
     2026-10-28 카카오워크 알림 폐지)
   - `TICKET_WEBHOOK_SECRET` (오픈 전 필수 — Apps Script `CONFIG.SECRET`과 같은 32자 이상 무작위 값. 없으면 접수 채널 미설정)
   - 선택: `UPSTASH_REDIS_REST_URL`·`_TOKEN`(전역 요청 한도), `APP_SECRET`, `GOOGLE_SITE_VERIFICATION`·`BING_SITE_VERIFICATION`
3. 그대로 배포. `/api/ask`는 `maxDuration = 60`으로 설정돼 있다 (Vercel Hobby 기본 10초로는
   도구 루프+파일 판독이 잘릴 수 있음 — 프로젝트 설정에서 Function Max Duration 확인).

**저장**: 접수와 문의 로그(개인정보 마스킹)는 `TICKET_WEBHOOK_URL`의 구글 시트에 영구 기록된다.
`data/logs/`·`data/tickets/` 파일 저장은 로컬·단일 서버 개발용이다 (서버리스에서는 쓰지 않는다).

## 구조

```
app/
  layout.tsx          루트 레이아웃 · 글꼴 미리 받기 · 메타데이터 · 방문 통계
  fonts.css           @font-face (자동 생성 — scripts/fetch-fonts.mjs, 파일은 public/fonts/ · 방문자·빌드 모두 Google 접속 없음)
  api/                ask(문의) · ticket(견적 요청 접수) · challenge(작업증명 발급) · health(구성 확인)
  page.tsx            섹션 조립 (LangProvider → MotionProvider → Header/Ask/Global/Footer)
  globals.css         디자인 토큰 + Industry DS 컴포넌트 클래스  ← 색·타이포·간격의 단일 소스
  icon.svg            파비콘
components/
  LangContext.tsx     lang 상태 · 사전 주입 · <html lang> 갱신
  MotionContext.tsx   모션 일시정지 상태 · prefers-reduced-motion 감지 (히어로/지구본 공유)
  Header.tsx          sticky 헤더 · 캘리그라피 로고 · 언어 선택(select, 18개 → 고유 주소로 이동)
  AskSection.tsx      히어로(헤드라인 + 입력창 + 약속 1줄) + 대화 스레드 + 응답 카드 (플로우 상태 소유)
  TrustLine.tsx       첫 화면 약속 1줄 (1개부터 주문 · 8종 재질 자체 생산) — 숫자는 lib/facts.ts
  ORing3D.tsx         three.js 토러스 (정면 Y축 코인 스핀 0.17 rad/s)
  StepBar.tsx         수신 → 분석 → 답변 진행 스텝
  ResponseCard.tsx    응답 6종 렌더 (규격 확정 + 견적 요청 / 엑셀 다중 / 사진 후속질문 / 상담·계산·진단 / 에스컬레이션 / 접수완료)
                      연락처 폼: 이름·이메일 필수, 동의 2종(수집·이용 / 국외 이전), 숨은 함정 칸, 실패 시 재시도 안내
  Globe.tsx           d3-geo orthographic 지구본 — 부산 발 노선을 18개 언어권 산업 허브 23곳으로
  GlobalSection.tsx   글로벌 섹션 레이아웃 + 지구본 오버레이 문구
  Footer.tsx          회사 정보(사실표) · 지원 규격 · 고지 · 18개 언어 링크(검색엔진용) — 연락처 미확정이면 자리만
  MotionToggle.tsx    모션 일시정지/재생 버튼
lib/
  facts.ts            회사 사실표 (운영사·최소 주문·재질 수·연락처·거래 조건) — 숫자·약속의 단일 출처
  calc.ts             기술 계산 (오링 중량 · 홈 설계 권장값) — AI 도구와 로컬 폴백이 공유
  i18n.ts             언어 목록(LANGS, 18개)·사전 레지스트리 T + «강조» 파서(segs/plain)
  locales/types.ts    사전 스키마(Dict) — 키가 빠지면 tsc가 잡는다
  locales/<code>.ts   언어별 본문 18개 (en이 기준, 각 파일 머리말에 그 시장의 어법 원칙)
  specs.ts            규격 표시(specName · specStd · productName) · 응답 타입 — 클라이언트 공용, 규격표를 import하지 않는다
  triage.ts           규칙 기반 문의 분류 (서버 전용 — AI 미연결·장애 시 /api/ask가 사용, 평가 스크립트도 사용)
  numbers.ts          18개 언어 숫자 표기 정규화 (1.000 Stk. · 25x2,5 · 아랍 숫자 · 전각)
  security.ts         작업증명 챌린지 발급·검증 · 대화 이력 서명 (서버)
  powClient.ts        작업증명 백그라운드 풀이 (브라우저)
  powSolve.ts         작업증명 계산 — 순수 JS SHA-256 (보통 수십 ms · crypto.subtle 반복 호출은 수 초가 걸려 교체)
  ratelimit.ts        IP 분당·일일 한도 (Upstash 있으면 전역)
  policy.ts           답변 정책 2차 검사(금액·납기 숫자) · 로그 개인정보 마스킹
  notify.ts           접수 전달(구글 시트 + 메일) · 문의 로그 전송
tests/                단위 테스트 (node:test — npm test)
public/data/
  countries-110m.json world-atlas 지도 데이터 (CDN 대신 정적 번들 — 오프라인 동작)
design/
  HANDOFF.md                    디자인 핸드오프 원본
  Oring Solution Home.dc.html   디자인 레퍼런스 (마크업 + 로직 + 사전 원본)
docs/                           운영 문서 (대표·담당자용)
  운영_설정_안내.md              접수(구글 시트 + 메일) 연결 · 방문 통계 · 서치콘솔 · 봇 방어 — 순서대로 따라 하기
  apps-script/Code.gs           접수 시트·메일 스크립트 원본 (운영 설정 ①에서 붙여넣기)
  해외_오픈안내_메일.md          해외 거래처 오픈 안내 메일 초안 (영문 3종)
  수출서류_템플릿.xlsx           상업 송장 · 포장명세서 · HS·원산지 안내 · 제재·수출통제 점검 · 작성 예시
  런칭_체크리스트.xlsx · AI_정책서.xlsx · 5관점_점검보고서.pdf   진행 현황 · AI 답변 정책 · 점검 결과
```

## 디자인 토큰

색·타이포·간격은 전부 `app/globals.css`의 CSS 변수 한 곳에 있다. 디자인 도구 ↔ 코드 동기화 시
이 파일의 변수명을 그대로 쓰면 수정 지시서가 짧아진다.

- **Brand Orange** `--color-accent` `#EA5C2A` (100~900 램프) · 오렌지 면적 ≤5%, 솔리드 채움은 주 버튼 하나
- **Ink** `#1D1F20` / **Paper** `#F2F2F3` / 러버 3D `#26282E` / 지도 한색 보조 `--color-steel` `#5980A6`
- **Type** Barlow Condensed(헤딩) · Barlow(본문) · 키릴·그리스·데바나가리 Noto Sans · 아랍·태국 Noto — 전부 public/fonts/에서 자체 서빙 (SIL OFL 1.1)
  (방문자 브라우저가 Google에 접속하지 않음). 한·중·일은 기기 내장 글꼴(`--cjk`). 숫자·형번·코드는 `--font-mono`
- **로고** Ms Madi 400 + `-webkit-text-stroke .65px`, 첫 글자 O만 오렌지
- **프레임 문법** 둥근 모서리 없음. 주요 블록은 상단 2px 잉크 룰 + 하단 1px
- 아이콘 Lucide(인라인 SVG, stroke 1.5) · 그림자 `--shadow-sm/md`

## 인터랙션

- **Enter = 전송** (Shift+Enter 줄바꿈, IME 조합 중 무시)
- **파일**: PDF·DXF·JPG·PNG·WEBP·XLSX·CSV 허용 / DWG는 변환 안내 / 용량 한도 초과·5개 초과 시 안내 카드
- 드래그&드롭 시 오렌지 틴트 오버레이, 첨부 칩(확장자·파일명·용량·제거)
- 전송 → 스텝 애니메이션(450 / 900 / 450 ms) → 타이핑 커서로 응답 출력 → 응답 카드로 부드러운 스크롤(헤더 84px 오프셋)
- 제안 칩 클릭 → 입력창에 문구 삽입 후 자동 전송 · 응답 내 `«강조»`는 오렌지 700 볼드로 파싱
- 지구본: 드래그 회전(상하 −75°~25° 클램프), 자동 회전 4°/s(드래그 후 1.8초 재개)
- 모든 모션은 `prefers-reduced-motion` 대응 + 화면 내 일시정지 버튼 제공
- 언어 전환은 고유 주소로 이동 (`/de`, `/ar` …). `<html lang·dir>`은 첫 페인트 전 인라인 스크립트가 주소에서 정하고
  LangProvider가 같은 값을 유지한다 — 아랍어는 `dir="rtl"`, 문자 체계별 보조 글꼴은 `app/globals.css`의 `--cjk` 변수
- 로컬 폴백 트리아지는 18개 언어의 수량 단위(pcs·Stk.·шт.·件…)·매체·증상·홈·중량 단어를 읽고,
  숫자 표기(천 단위 `1.000`/`2,500`, 소수점 쉼표 `25x2,5`, 아랍 숫자)를 먼저 정규화한다 (`lib/specs.ts` `normalizeNumbers`)

## AI 파이프라인

1차 경로는 **Claude API 기반 `/api/ask`**(`app/api/ask/route.ts`)다. `ANTHROPIC_API_KEY`가
없거나 호출이 실패하면 **같은 서버가 규칙 기반 트리아지**(`lib/triage.ts`)로 답하므로 키 없이도 데모는 항상 동작한다
(2026-10-28: 폴백을 브라우저에서 서버로 이관 — 규격표가 브라우저 번들에 실리지 않는다).

```
문의(텍스트·이미지·PDF·CSV)
  → POST /api/ask
      Claude(claude-opus-5, adaptive thinking, effort=low)
        ⇄ search_catalog 도구  ← lib/catalog (규격 DB + 재질 매트릭스 + 표준 간 교차 참조)
        ⇄ calc_weight 도구     ← lib/calc (토러스 부피 × 재질 비중)
        ⇄ design_groove 도구   ← lib/calc (압축률·충전율 규칙 — 모든 표준 공통)
        → render_answer 도구   (최종 카드 확정)
      서버 검증: 형번이 카탈로그에 실존하는지 대조, 재질은 8종 enum으로 제한,
                 verified:false → 재확인 문구, 답변 문장에 금액·납기 숫자가 있으면 정책 문구로 교체.
                 가격·납기는 서버도 계산하지 않는다. 대화 요약(turn)에 서버 서명 → 다음 질문에 이어 붙인다.
  → Resp JSON → 응답 카드 UI 렌더 (spec 카드 → 「견적 요청」 폼 → 티켓)
```

AI가 답하는 영역 (2026-10-27 정책):

| 영역 | 처리 |
| --- | --- |
| 규격 확정 (형번·치수) | 카탈로그 접지 → spec 카드. 수량 제한 없음. 가격·납기는 **답하지 않고** 견적 요청으로 |
| 재질 선정 (매체·온도) | 매체 적합성 매트릭스 12종. 8종 재질 전부 자체 생산 (FFKM 포함) |
| 홈(그루브) 설계 | `design_groove` — 깊이·폭·압축률·충전율. JIS·AS568·ISO·DIN·BS 어느 단면이든 같은 규칙 |
| 중량 · 규격 환산 | `calc_weight` / `search_catalog.cross_ref` — 암산 금지, 도구 결과만 인용 |
| 고장 진단 | 12유형 지식으로 증상 → 유형 → 원인 후보 → 대책. 마지막에 담당자 검토 권유 |
| 비표준·대형·특수 제작 | 내경·단면·재질·수량·용도 인터뷰 후 esc |
| 배합·공정·합불 판정·원가·내부 정보 | 비공개 — esc 또는 정중한 거절 |

설계 원칙:

- **접지(grounding)** — 형번·치수·계산값은 모델 출력이 아니라 도구 결과에서만 나온다.
  모델이 카탈로그에 없는 형번을 답하면 서버가 에스컬레이션으로 강등한다.
- **가격·납기 비답변** — 시스템 프롬프트 절대 규칙. 고객이 가격을 물어도 규격 확정 + 견적 요청 안내로 답한다.
- **거절 처리** — 안전 분류기 거절(`stop_reason: refusal`)은 에스컬레이션 카드로 처리하고,
  서버측 폴백(`fallbacks: "default"`, 베타)을 켜서 가능한 경우 자동 재시도한다.
- **프롬프트 캐싱** — 시스템 프롬프트(지식 베이스 포함)는 바이트 고정 + `cache_control`.
  요청별 가변 값(언어·파일)은 사용자 메시지에만 넣는다.
- **플라이휠** — 모든 문의를 `data/logs/inquiries.jsonl`에 기록(gitignore). 담당자 확정
  정답을 `scripts/eval.ts` 골든 세트에 누적 → `npm run eval`로 회귀 측정.

AI 비용 방어(작업증명 · IP 한도 · 하루 총량 상한 · Upstash)는 `docs/AI_비용_방어.md`, SEO·GEO 주간 에이전트는 `.claude/skills/seo-geo/SKILL.md` · `docs/seo/` · `.github/workflows/eval.yml`의 seo 작업(매주 월 자동), 견적 접수 실서비스 점검은 같은 워크플로의 smoke 옵션.

환경 변수는 `.env.example` 참고 (`ANTHROPIC_API_KEY`, 선택: `ANTHROPIC_MODEL`,
`ANTHROPIC_EFFORT`).

### 규격 카탈로그 (`lib/catalog/`)

- `data.ts` — **세계 표준 O-링 전 사이즈 1,087종** (2026-10-28): AS568 001~475 + 9xx(369) · JIS B 2401 = KS B 2805
  P·G·V(194) · ISO 3601-1 = DIN 3771 = GB/T 3452.1 미터(367) · S 계열(66) · 미터 상용 치수(91). 표의 정의값을 그대로 옮겼다
  (패턴 보간 아님 — AS568은 inch 정의값의 mm 환산). `/api/health`의 catalog 값과 같다. 모든 레코드에 `source`·`verified` 필드
  (verified:false = S 계열처럼 업계 통용 계열 → "주문 전 재확인" 안내).
  참고치는 카드에 「표준표 참고치(사내 검증 전)」 근거가 고객 언어로 붙는다 (AI 경로·로컬 폴백 공통).
- **사내 확정본 임포트**(선택): 사내 규격 CSV를 `data/catalog/specs.csv`로 저장 후
  `npm run import:catalog` → `lib/catalog/imported.json` 생성, 같은 key는 임포트가 우선
  병합된다. 스키마·예시는 `data/catalog/specs.sample.csv`, 정책은 `data/catalog/README.md`.
- `materials.ts` — 재질 8종 특성 + 매체별 적합성 매트릭스 12종 + 고장 유형 12종(증상 패턴 포함).
- `search.ts` — 형번 해석(`findPartKey`: P11.2 · V150 · S18 · AS568A-214 · BS214 · 2-214 · MS28775-214 · NAS1612-4 · 25x2,65,
  온도·압력·표준명 숫자 오인 방지)·치수 근접 검색(내경 비례 허용 오차)·표준 간 교차 참조(가까운 순).
- 단가·재고·납기 데이터는 저장소에 없다 — 담당자가 견적 요청(티켓)을 받아 회신한다.
- 데이터 수집·검증 정책: `data/catalog/README.md` (계층별 허용 소스, verified 승격 절차).

### 규칙 기반 트리아지 (`lib/triage.ts`, 서버)

`analyzeText` — 카탈로그와 같은 형번 해석(`findPartKey`)으로 동작하는 규칙 기반 분류. 파일 판독은 AI 경로에서만 한다
(AI 미연결 시 파일 문의는 정직한 안내).

| 입력 | 결과 |
| --- | --- |
| 형번(P22·G25·AS568-112·25×2.5) | 규격 확정 카드 — 재질 8종 선택 · 수량 · 「견적 요청」 폼 (가격 없음) |
| 치수(21.7 x 2.4) | 카탈로그 근접 매칭 → 확정, 실패 시 에스컬레이션 |
| 사진 | 후속 질문(측정 요청) → 측정값 입력 시 확정 |
| 사용 환경(증기·유압·고온·식품·반도체) | 재질 상담 + 제안 칩 |
| 홈·그루브 / 중량·무게 / 환산·몇 번 | `lib/calc` 계산 결과를 템플릿으로 안내 |
| 증상(부풀었다·딱딱해졌다·뜯겼다 …) | 고장 유형 12종 패턴 매칭 → 원인·대책 |
| 비표준 / 판독 실패 | 에스컬레이션 → 연락처 폼 → 티켓번호 `OR-YYYYMMDD-NNNN` |

견적 요청·에스컬레이션은 같은 티켓 경로를 쓴다: 카드의 폼 → `/api/ticket` → 구글 시트 기록 + 담당자 메일.
알림에는 접수번호 · 고객 언어(태국어·아랍어·힌디어는 "영어로 회신") · 원 문의 · 한국어 초안(품목: 형번 · 재질 · 표준 · 수량)이 실린다.
메일에 답장하면 고객에게 바로 간다.

파일 판독 (API 경로): 이미지·PDF는 원본 전달(비전 판독), XLSX는 서버에서 exceljs로
행 단위 텍스트로 펼쳐 전달(열 매핑은 모델 담당), CSV·DXF는 텍스트 전달.

접수번호는 `OR-YYYYMMDD-XXXX`(한국 날짜 + 무작위 4자리). 담당자 채널에 실제로 도착했을 때만 번호를 준다 —
전달 실패 시 고객은 "다시 시도" 안내를 받고 폼이 그대로 남는다(브라우저가 번호를 지어내지 않는다).
스팸 방어: IP 분당·일일 한도 · 작업증명 · 숨은 함정 칸 · 2초 미만 제출 거절 · 이름 칸 링크 차단 · 동의 2종 서버 확인.

실서비스 전환 시 교체 지점:

- `lib/facts.ts`의 `phone` / `email` — 비어 있으면 헤더·푸터에 자리만 표시된다. 실값을 넣으면 자동으로 보인다.
- 푸터 주소·사업자 정보 문구(`footAddr`) — 런칭 전 확정값으로 교체

## 구현 노트 (핸드오프 대비 차이)

- **히어로 헤드라인은 2026-10-27 확정** — 사전의 `t.h1a` / `t.h1b`(「단 1개의 오링에도, 정성껏, 제시간에.」)를
  입력창 위에 두 줄로 표시한다. 그 아래 약속 1줄(`TrustLine`)은 `lib/facts.ts` 값으로 생성된다.
- 헤더 앵커는 `AI 문의(#ask)` · `글로벌(#global)` 두 개만 렌더한다. 디자인 파일의 `재질(#materials)` 링크는
  최종 레이아웃에서 재질 섹션이 빠지면서 대상이 없어진 잔존 링크라 제외했다.
- 견적서 모달·재질별 단가 칩·재고 표시는 2026-10-27 결정으로 제거했다. 가격·납기는 담당자가 회신한다.
- 지도는 CDN 대신 `public/data/countries-110m.json`으로 번들해 오프라인에서도 동작한다.
- three.js·d3-geo·topojson-client는 npm 의존성으로 설치(디자인 파일은 CDN 스크립트 태그).

## 디자인 ↔ 코드 동기화

1. 이 저장소를 디자인 도구(Claude 디자인) 프로젝트에 연결하면 디자이너 측이 실제 코드 파일 기준으로 화면을 재현한다.
2. 디자인 변경 루프: 시안 확정 → "저장소 기준 수정 지시서"(변경 파일·컴포넌트·토큰 값) → 코드 적용 → `npm run dev`로 확인.
3. 코드 변경 루프: UI 변경 후 푸시 → 디자인 도구에서 "싱크" 요청.
4. 토큰은 `app/globals.css` 한 파일에서만 관리한다.
