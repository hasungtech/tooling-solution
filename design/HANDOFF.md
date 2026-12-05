# Handoff: 오링솔루션 홈페이지 (O-Ring Solution Home)

## Overview
산업용 O-링 B2B 이커머스 「오링솔루션」의 원페이지 홈페이지. 핵심은 히어로의 **AI 견적 엔지니어** — 하나의 통합 입력창(텍스트+파일)으로 문의를 받아 규격 즉답/재질 상담/후속 질문/에스컬레이션까지 처리하는 플로우이며, 그 아래 글로벌 섹션(인터랙티브 3D 지구본)과 회사 정보 푸터로 구성된다. 4개 언어(KR/JA/ZH/EN) 전환 지원.

## About the Design Files
이 번들의 파일은 **HTML로 만든 디자인 레퍼런스**다 — 의도된 룩과 동작을 보여주는 프로토타입이지, 그대로 배포할 프로덕션 코드가 아니다. 할 일은 이 HTML 디자인을 **타깃 코드베이스의 기존 환경(React/Next.js, Vue 등)에서 그 환경의 패턴과 라이브러리로 재구현**하는 것. 아직 환경이 없다면 이 프로젝트에 맞는 프레임워크(권장: Next.js + Tailwind 또는 CSS 변수)를 선택해 구현한다.

- `Oring Solution Home.dc.html` — 메인 디자인. `<x-dc>` 안이 마크업(인라인 스타일), `<script data-dc-script>` 안의 `class Component`가 로직(모킹 AI·3D·지구본·다국어 사전 `T`)이다. React 클래스 컴포넌트와 유사한 구조라 그대로 읽어 옮기면 된다.
- `netlify-index.html` — 위 파일을 단일 파일로 번들한 실행본. 브라우저에서 열면 최종 동작을 바로 확인할 수 있다 (지도 데이터 내장, 오프라인 동작).
- `support.js` — 프로토타입 전용 런타임. **구현 대상 아님** (템플릿 홀 `{{ }}`을 React로 렌더하는 장치일 뿐).

## Fidelity
**High-fidelity.** 색·타이포·간격·문구·인터랙션 모두 확정값이다. 픽셀 단위로 재현하되, 코드베이스의 컴포넌트 시스템으로 구성할 것. 단 하나 미정: **히어로 슬로건** — 현재 의도적으로 비워져 있고(오링+입력창만), 클라이언트가 후보 20개 중 선택 예정. `t.h1a/h1b` 자리에 들어갈 예정이니 헤드라인 슬롯만 준비해 둘 것.

## Screens / Views (단일 페이지, 스크롤 순)

### 1. 헤더 (sticky)
- 반투명 배경 `color-mix(bg 94%)` + blur(8px), 하단 1px `--color-divider`, z-index 120
- 좌: 캘리그라피 로고 「O-Ring Solution」 — **Ms Madi** 400, 29px, `-webkit-text-stroke:.65px currentColor`(굵기 보강), 첫 글자 O만 `--color-accent`
- 중: 앵커 링크 — AI 문의(#ask) · 재질(#materials) · 글로벌(#global)
- 우: 언어 세그먼트(한국어/日本語/中文/EN) — 라디오 세그먼트 컨트롤, 선택 시 전체 문구가 사전 `T[lang]`으로 교체되고 `<html lang>` 갱신

### 2. 히어로 `#ask` (min-height 92vh, 중앙 정렬 컬럼)
- 배경: 종이색 위 96px 간격 오렌지 4% 그리드 라인 (수직+수평 repeating-linear-gradient)
- **3D 오링**: three.js 토러스(TorusGeometry 2.0/0.68), 다크 러버 `#26282e` MeshPhysicalMaterial(roughness .52, clearcoat .28) + 오렌지 림 라이트(#EA5C2A, 강도 .45). **기울기 0 — 정면으로 서 있는 상태에서 Y축 코인 스핀(속도 0.17rad/s)**, 상하 부유 없음, 불투명도 0.8, 상단이 헤더와 겹치지 않게 스케일 ≤0.92·중심 y+0.15. WebGL 로드 전 폴백: 오렌지 틴트 도넛 링(border 원). 우하단 일시정지/재생 토글 버튼(모션 접근성), `prefers-reduced-motion` 시 정지 프레임.
- **AI 문의창** (화면 중앙보다 약간 아래, `margin-top:clamp(48px,11vh,130px)`, 폭 `min(980px,100%)`):
  - 프레임: 종이 배경, 상단 2px 잉크 룰 + 하단 1px 잉크 룰(NASA 시트 문법), shadow-md, 패딩 14/16/12
  - textarea: 4행, min-height 150px(세로 리사이즈 가능, max 340px), 18px, 플레이스홀더 = 「도면·사진·엑셀·질문 — 무엇이든 문의해주세요. AI 견적 엔지니어가 즉시 답합니다.」(언어별)
  - 하단 행: [파일 첨부 · 여기에 놓기] 세컨더리 버튼(페이퍼클립 아이콘) ··· 우측 [문의하기 →] 프라이머리(오렌지 채움, 13px/32px 패딩, 16.5px)
  - 드래그&드롭: 파일을 끌면 오렌지 틴트 오버레이 「여기에 파일을 놓으세요」
  - 첨부 칩: 확장자 모노 라벨 + 파일명(말줄임) + 용량 + × 제거
  - 아래 보안 라인: 자물쇠 아이콘 + 「암호화 전송 · AI 학습 미사용 · 30일 후 자동 삭제」 — 반투명 종이 칩(bg 82% + blur 3px) 중앙
- **AI 응답 카드** (전송 후 입력창 아래 max-width 860px):
  - 진행 스텝 3개: 수신→분석→답변 (26px 사각 스텝박스, 완료 시 오렌지 채움 ✓, 총 ~1.8s)
  - 타이핑 커서 애니메이션으로 응답 라인 출력, 완료 후 `db_match=… confidence=…` 모노 메타라인(10px, 40% 잉크)
  - 응답 유형: ① 규격 즉답(형번+규격 태그+치수, 재질 4종 가격 칩 — 선택 재질 오렌지 테두리, 재고 배지+수량+공급가, [견적서 보기] 버튼, 치수 재확인 경고 틴트 박스) ② 엑셀 다중(표+합계) ③ 사진 후속질문(측정 요청+제안 칩) ④ 재질 상담(«키워드» 오렌지 볼드+제안 칩) ⑤ 에스컬레이션(사유·AI 분석 초안 점선 박스·연락처 폼 4필드+회신수단 셀렉트, 필수 미입력 시 오렌지 테두리 포커스) ⑥ 접수 완료(티켓번호 OR-YYYYMMDD-NNNN 모노 24px)
  - 트리아지 규칙·모킹 DB(563 규격 중 22종 샘플)·단가 공식은 로직 클래스 `DB`/`analyzeText`/`analyzeFile` 참고. 실서비스에서는 Claude API + 실 DB로 교체.
- **견적서 모달**: 백드롭 클릭/ESC 닫힘, 좌우 2px 잉크 룰 테이블, 공급가/VAT 10%/배송비 3,000원/합계, 유효기간 30일 각주, [PDF 다운로드]는 데모 알럿

### 3. 글로벌 섹션 `#strength` (padding 72px 0 84px, max-width 1200px)
- 타이틀 「한국에서 시작해, 전 세계로.」 `clamp(28px,3.4vw,40px)` **중앙 정렬** + 리드 문장 17.5px 중앙 정렬(최대 62ch)
- **3D 지구본** (중앙, max-width 800px, 높이 `clamp(380px,46vw,560px)`): d3-geo orthographic 투영을 canvas 2D로 직접 드로잉. 바다=accent-100 50%, 경위선 accent-200, 육지=neutral 60%, **KR/JP/CN=accent-500 92%**, **VN/TH/SG/ID/MY=accent-300 88%**. 부산 발 7개 도시 대시 노선(애니메이션), 도시 크로스헤어 마커+모노 라벨(주요 3개 굵게+원형 링, 라벨은 종이색 3px 헤일로). 드래그 = 끄는 방향 그대로 회전(좌우+상하, 상하 −75°~25° 클램프), 자동 회전 4°/s(드래그 후 1.8s 재개), 일시정지 버튼 공유.
- **지구본 위 오버레이** (상단 중앙, pointer-events:none): 모노 킥커 「GLOBAL DELIVERY」(10.5px, 자간 .28em, 오렌지 700, 종이 칩) + 아래 Barlow Condensed 600 `clamp(24px,3.4vw,42px)` 2행 — 1행 잉크 「전 세계 어디서든,」 / 2행 오렌지 600 「필요한 오링 1개까지 고객사에게.」, 종이 72% 칩+blur(2px), keep-all
- 지도 데이터: `world-atlas@2.0.2/countries-110m.json` (topojson) — 실구현 시 정적 자산으로 번들 권장

### 4. 푸터 `#contact`
- 상단 1px divider. 좌: 회사명(볼드 15px)+주소+TEL(tel: 링크, 굵게)+평일 9–18시+이메일(mailto) / 우: 지원 규격 모노 라인(KS B 2805 · JIS B 2401 · AS568 · ISO 3601 · BS · DIN · SMS · NF), 보안 문구, 저작권+AI 시뮬레이션 고지
- 연락처는 데모 표기 — 실값으로 교체 필요

## Interactions & Behavior
- Enter=전송(Shift+Enter 줄바꿈, IME 조합 중 무시) / 파일 검증: PDF·DXF·JPG·PNG·WEBP·XLSX·CSV, DWG는 변환 안내, 용량 한도 초과·5개 초과 시 안내 카드
- 전송 → 스텝 애니메이션(450/900/450ms) → 응답 카드로 부드러운 스크롤(헤더 84px 오프셋)
- 제안 칩 클릭 → 입력창에 문구 삽입 후 자동 전송
- 응답 내 «강조»는 오렌지 700 볼드로 파싱
- 모든 모션은 `prefers-reduced-motion` 대응 + 화면 내 일시정지 버튼 제공
- 언어 전환은 리로드 없이 즉시 전체 교체

## State Management
- `lang`(ko/ja/zh/en), `files[]`, `dragOn`, `stepPhase`, `resp{kind,…}`, `typeProg/typeDone`, `pendingPhoto`(사진 후 측정값 대기), `lastItems[]`(견적 대상), `quoteOpen/quoteMeta`, `paused`(모션), `mapFail`
- 실서비스 데이터: 규격 DB(563종: 표준/형번/ID/W/재질별 단가/재고), 문의 접수(티켓), 견적서 생성 — Claude API 스트리밍 + 서버 저장 필요

## Design Tokens
- **Brand Orange**: `#EA5C2A` (500) — 램프: 100 `#FDEFE8` · 200 `#FAD8C6` · 300 `#F5B795` · 400 `#F0895B` · 600 `#C64A1F`(pressed) · 700 `#9C3A18`(본문 크기 오렌지 텍스트 최소 단계) · 800 `#6E2A12` · 900 `#451B0C`
- **Ink** `#1D1F20` / **Paper** `#F2F2F3` / 러버 3D `#26282E` / 지도 한색 보조 `#5980A6`(Industry 스틸블루 — 온도 그라데이션 저온 측에만)
- 오렌지 사용 규칙: 화면 면적 ≤5%, 솔리드 채움은 주 버튼 하나
- **Type**: Barlow Condensed(헤딩) / Barlow(본문) / CJK 폴백 Noto Sans KR·JP·SC / 숫자·형번·코드 = ui-monospace. 본문 17px 기준, 최소 12px
- **로고**: Ms Madi 400 + text-stroke .65px, O만 오렌지. 대안 서체 후보와 규정은 `Brand Book.dc.html`(프로젝트 내) 참고
- 프레임 문법: 둥근 모서리 없음. 주요 블록은 상단 2px 잉크 룰 + 하단 1px(또는 1px 헤어라인 divider). 카드류는 블루프린트(1px 테두리+코너 registration mark)
- 아이콘: Lucide, stroke 1.5
- 그림자: shadow-sm/md (컨테이너·모달)

## Assets
- 폰트: Google Fonts — Barlow, Barlow Condensed, Noto Sans KR/JP/SC, Ms Madi
- 지도: world-atlas countries-110m.json (CDN → 정적 번들 권장)
- 3D: three.js r128 (토러스는 코드 생성, 외부 모델 없음)
- 이미지 에셋 없음 (실사 사진 금지 — 3D 렌더·도면·타이포만)

## Files
- `Oring Solution Home.dc.html` — 마크업+로직+4개 언어 사전 원본 (구현 시 이 파일이 기준)
- `netlify-index.html` — 단일 파일 실행본 (브라우저로 열어 동작 확인)
- `support.js` — 프로토타입 런타임 (참고용, 이식 금지)

## 디자인 ↔ 코드 동기화 워크플로 (권장)
1. Claude Code로 이 패키지를 구현하고 **GitHub 저장소**에 푸시
2. 디자인 도구(Claude 디자인) 프로젝트에 그 저장소를 연결 — 이후 디자이너 측이 실제 코드 파일을 직접 읽고 화면을 코드 기준으로 재현/수정함
3. 디자인 변경 루프: 디자인 도구에서 시안 확정 → "저장소 기준 수정 지시서" 생성(변경된 파일·컴포넌트·토큰 값 명시) → Claude Code가 적용 → 로컬 dev 서버로 즉시 확인
4. 코드 변경 루프: Claude Code가 UI를 바꿔 푸시 → 디자인 도구에서 "싱크" 요청 → 시안이 코드 최신 상태로 갱신
5. 토큰(색·타이포·간격)은 한 파일(CSS 변수 또는 tokens)로 관리해 양쪽에서 같은 이름을 쓰면 지시서가 짧아진다
