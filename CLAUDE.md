# CLAUDE.md — 가계log (gagyelog)

> 이 파일은 Claude Code가 이 저장소에서 작업할 때 따르는 규칙이다. 설계·디자인 결정은 아래에 값까지 직접 적어 두었으니 링크를 열 수 없어도 이 파일만으로 작업할 수 있다.
> 응답과 커밋 메시지, 코드 주석은 **한국어**로 쓴다. (식별자·파일명은 영어)

## 1. 프로젝트 한 줄 요약

**가계log** = "내가 통제하는 정확한 장부"에 "덜 입력하고 더 보이는" 자동화를 얹은 가계부 웹앱(PWA).
레퍼런스는 편한가계부(Realbyte). 그 코어(달력+합계 바, 자산·카드 관리)는 지키고, 예산 페이스·외화 자동 환산·문자 붙여넣기 파싱으로 차별화한다.
개발자 포트폴리오용이므로 **설계의 근거, 접근성, 테스트, 코드 품질**이 결과물에 드러나야 한다.

### 원본 문서 (참고용, 열 수 없으면 이 파일 기준)
- 레퍼런스 분석: https://claude.ai/artifact/EgVax7ToQfRKeYhbZv7661
- 기능 상세 설계서: https://claude.ai/artifact/XbAYg2CXbySFkFYFrfRk5e
- 디자인 방향: https://claude.ai/artifact/9mVqUh8BhPx9dew5rMHpyC
- 디자인 시스템(토큰·컴포넌트): https://claude.ai/artifact/4EkkhthZX7vq5sjNHUpixV
- 화면 시안(홈·직접입력·달력·평균차트): https://claude.ai/artifact/R8DZq1jTx9NvYRKEzSXYYQ

## 2. 확정 사항 (바꾸지 말 것, 바꿔야 하면 먼저 물어볼 것)

- 플랫폼: 반응형 웹 + PWA. **모바일(아이폰) 위주.** PC 전용 화면은 지금은 만들지 않는다(2026-12-15 사용자 결정, 18단계 보류). 코드는 모바일 우선 반응형으로 짜서 PC에서 깨지지만 않게 둔다.
- 로컬 우선: 로그인·서버 없이 완결(IndexedDB). 동기화(Supabase)는 v1.1. 단, 데이터 모델에 동기화 메타 필드는 처음부터 넣는다.
- 예외(2026-12-15 사용자 결정): **친구 챌린지만 Supabase**를 쓴다. 익명 로그인(닉네임+초대 코드), 서버에는 쓴 비율(‰)과 분류 비율, 닉네임·프로필 사진(더보기 → 프로필 사진을 96px JPEG로 줄여 자동으로 올리고, 바꾸거나 지우면 따라감)만 올리고 금액·가게·내역은 올리지 않는다. 스키마를 바꾸면 `supabase/migrations/`에 번호 순 파일을 더하고 `schema.sql`도 맞춘다. 스키마·권한은 `supabase/schema.sql`, 키는 `VITE_SUPABASE_URL`·`VITE_SUPABASE_ANON_KEY`(없으면 기능이 숨는다). 라이브러리는 처음 쓸 때 동적 import.
- 계좌(은행) 자동 연동은 MVP 제외. v1.1에 엑셀/CSV 파일 가져오기로 대체.
- 금액은 **정수(원)** 저장. 잔액·예산 진행률·챌린지 진행률은 저장하지 않고 계산한다.
- 저장된 원화 금액은 환율이 바뀌어도 **자동으로 바꾸지 않는다**(장부 신뢰).

## 3. 기술 스택

| 영역 | 사용 | 메모 |
| --- | --- | --- |
| 빌드 | Vite + React + TypeScript (strict) | 패키지 매니저 **pnpm** |
| 스타일 | TailwindCSS v4 + shadcn/ui | 토큰은 CSS 변수 → `@theme`로 연결. `tailwind.config.js` 없이 CSS-first |
| 라우팅 | React Router 7 | 하단 탭 5개 = 최상위 라우트. 8은 Node 22.22+가 필요해 안정 버전인 7을 쓴다 |
| 로컬 DB | Dexie (+ dexie-react-hooks `useLiveQuery`) | **데이터의 단일 출처** |
| UI 상태 | Zustand | 시트 열림, 선택 월, 설정 캐시 등 UI 상태만 |
| 서버 상태 | TanStack Query | 환율 API 등 외부 요청 전용. 로컬 DB 데이터에는 쓰지 않는다 |
| 차트 | Recharts (shadcn Chart) | |
| PWA | vite-plugin-pwa | 오프라인, 홈 화면 설치 |
| 날짜 | date-fns | 월 시작일·주 시작 요일 계산 |
| 테스트 | Vitest + Testing Library, Playwright(핵심 흐름) | |
| 폰트 | `pretendard`, `@fontsource-variable/jost` (npm) | |

> 라이브러리 최신 메이저 버전의 설치·설정 방법은 기억에 의존하지 말고 공식 문서를 확인한 뒤 적용한다(특히 Tailwind v4 + shadcn/ui, vite-plugin-pwa).

## 4. 커맨드

```bash
pnpm install
pnpm dev            # 개발 서버
pnpm build          # tsc 타입체크 + vite build
pnpm preview        # 빌드 결과 확인(PWA 확인은 여기서)
pnpm lint           # ESLint
pnpm format         # Prettier
pnpm test           # Vitest (watch 아님: vitest run)
pnpm test:e2e       # Playwright
pnpm dlx shadcn@latest add <component>   # shadcn 컴포넌트 추가

# 배포(Vercel, https://gagyelog.vercel.app): GitHub main에 push하면 자동으로 운영 배포된다(2026-12-15 연결).
# 그래서 push도 배포다 — 사용자가 요청할 때만. 아래는 Vercel 서버 빌드가 안 될 때의 예비 방법
pnpm dlx vercel build --prod --yes && pnpm dlx vercel deploy --prebuilt --prod --yes
```
- 운영 환경 변수: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`(publishable 키, 공개돼도 되는 값). 로컬은 `.env.local`(git 제외), 예시는 `.env.example`.
- 테스트(Vitest)와 E2E 빌드는 서버 키를 비워 실제 Supabase에 닿지 않는다(`vite.config.ts`, `playwright.config.ts`).
- Supabase 스키마 변경은 사용자가 SQL Editor에서 실행한다(DB 직접 접속은 하지 않는다). 새 프로젝트는 `supabase/schema.sql`, 기존 프로젝트는 `supabase/migrations/`의 번호 순 파일.

작업을 끝내기 전에 `pnpm lint && pnpm test && pnpm build`가 통과해야 한다. 실패하면 실패한 것만 고쳐서 다시 돌린다.

## 5. 디렉터리 구조

```
src/
  app/                 # 앱 셸: router.tsx, providers.tsx, AppLayout(탭바·FAB)
  pages/               # 라우트 단위 화면 (home, ledger, stats, assets, more, challenges, onboarding)
  features/            # 도메인별 기능 묶음
    transaction/       #   components/ hooks/ lib/ (입력 시트, 내역 목록, 키패드)
    budget/
    calendar/
    stats/
    assets/
    fx/                #   환율 조회·캐시·환산
    recurring/         #   반복 거래 → 예정 거래 계산
    sms-parser/        #   문자 파싱(순수 함수 + 템플릿 JSON)
    settings/          #   테마·포인트 색·글자 크기
    lock/              #   앱 잠금(비밀번호·Face ID)
    challenge/         #   친구 챌린지(Supabase는 lib/challengeApi.ts 한 곳에서만)
  components/
    ui/                # shadcn/ui 생성 코드 (직접 커스텀 허용)
    common/            # SummaryCard, TransactionRow, TabBar, Fab, Avatar, AmountText, BottomSheet …
  db/                  # Dexie 스키마(db.ts), 마이그레이션, 시드 데이터
  domain/              # 타입(model.ts), 순수 계산 함수(money.ts, balance.ts, budget.ts, period.ts)
  stores/              # Zustand 스토어
  styles/              # tokens.css, fonts.css, globals.css
  lib/                 # 범용 유틸(cn, format 등)
tests/e2e/             # Playwright
```

규칙: `domain/`의 함수는 React·Dexie에 의존하지 않는 **순수 함수**로 만들고 Vitest로 테스트한다. `features/*`는 다른 feature의 내부 파일을 직접 import하지 않는다(필요하면 `index.ts`로 공개).

## 6. 디자인 시스템

무드: **C 컬러 블록 + A 클린 모노 목록**. 요약 카드처럼 "나를 드러내는 면"은 포인트 색으로 크게 칠하고, 매일 읽는 내역 목록은 흰 카드 위에 숫자만 또렷하게.

### 원칙
1. 금액이 주인공. 한 화면에 큰 숫자(`amount-hero`)는 하나. 목록 금액은 오른쪽 정렬 + `tabular-nums`.
2. 색은 정보. 지출 빨강·수입 파랑은 **고정**이고 항상 부호(−/+)를 함께 써서 색 없이도 읽힌다. 이체는 회색, 부호 없음.
3. 포인트 색은 사용자 것. `primary`는 요약 카드, FAB, 주 버튼, 활성 상태, 아바타에만.
4. 큰 면, 둥근 모서리. 테두리 대신 면 대비로 구분.
5. 누구나 읽는다. 글자 크기 5단계, 다크모드, 대비 4.5:1 이상, 터치 44px 이상.

### 컬러 토큰 (light / dark)

| 토큰 | light | dark | 용도 |
| --- | --- | --- | --- |
| `bg` | #f3f4f8 | #0d0e12 | 앱 바탕 |
| `surface` | #ffffff | #17191f | 목록 카드, 시트 |
| `surface-muted` | #eef0f4 | #1f222a | 아이콘 타일, 입력 필드, 세그먼트 |
| `line` | #e3e5ec | #2a2d36 | 목록 구분선(장식 테두리 금지) |
| `ink` | #14151a | #eef0f5 | 본문·금액 |
| `ink-muted` | #5c616d | #a3a8b4 | 보조 글자 |
| `primary` | = 선택한 프리셋 (기본 mustard) | | 포인트 면 |
| `primary-ink` | #14151a | #0d0e12 | primary 면 위 글자 (진한 프리셋은 light에서 #fff) |
| `primary-text` | #222222 (라이트 머스터드, 사용자 요청) | #F2C45A | 포인트를 글자로 쓸 때(활성 탭, 링크) |
| `focus` | #DDDDDD | #F2C45A | 포커스 링 3px. 라이트 머스터드는 사용자 선택으로 연회색(흰 바탕 대비 1.4:1로 낮음). `focus-inner`는 필요할 때 안쪽 2px 선, 기본 transparent |
| `expense` | #cf2a30 | #ff7378 | 지출 (− 부호) |
| `income` | #2563eb | #76a4ff | 수입 (+ 부호) |
| `transfer` | #5c616d | #a3a8b4 | 이체 |
| `warning` | #8b5a00 | #f2c45a | 예산 80% 초과 등 |
| `success` | #147d3a | #5fd38a | 예산 안쪽, 목표 달성 |

**포인트 프리셋 7색** (2026-12-15 사용자 요청으로 teal 제외, 머스터드·코랄 외 5색은 채도를 낮춘 뮤트 톤) (자유 컬러 피커 없음 — 대비 보장 불가)

| 프리셋 | light | dark | primary-ink(light) |
| --- | --- | --- | --- |
| mustard (기본) | #F6D27A | #F2C45A | #14151a (검정) |
| cobalt | #46659E | #A3B5DA | #fff |
| indigo | #635A9C | #B5AEDD | #fff |
| sage | #55705D | #A4C0AB | #fff |
| terracotta | #9E5B42 | #DDA58F | #fff |
| coral | #C4374D | #FF8E9C | #fff |
| charcoal | #45494F | #C4C7CC | #fff |

- 머스터드 이외 프리셋은 `primary-text`·`focus`도 그 프리셋 색으로 바꾼다. 다크에서는 `primary-ink`를 #0d0e12로.
- 머스터드 위 글자는 검정. 버튼·FAB에는 그림자를 쓰지 않는다(사용자 요청).
- 카테고리 차트 색 `cat-1~8` (light/dark, 채도를 낮춘 뮤트 톤): #5272B8/#7896D6(식비), #C9774F/#DD8A5E(교통), #4E9A68/#58AE8C(생활), #C49A3C/#D8A63F(문화), #8A6BBF/#A88BDB(쇼핑), #2A979E/#4FB3C0(의료), #C9667A/#DE8195(구독), #A3A8B4/#6B7280(기타). 분류마다 색상표나 `#rrggbb`로 직접 정할 수도 있다(라이트·다크 같은 색). **차트 전용, 글자색 금지.** 색만으로 구분하지 않도록 아이콘·라벨을 함께 표시.

적용 방식:
```css
/* styles/tokens.css — :root(light) / .dark 에 위 값을 --bg, --surface … 로 선언 */
html[data-pt="sage"]      { --primary: var(--pt-sage); --primary-ink:#fff; --primary-text: var(--pt-sage); --focus: var(--pt-sage); }
html.dark[data-pt="sage"] { --primary-ink:#0d0e12; }
```
- shadcn/ui 변수 연결: `--primary`→`primary`, `--primary-foreground`→`primary-ink`, `--ring`→`focus`, `--background`→`bg`, `--card`→`surface`, `--muted`→`surface-muted`, `--border`→`line`, `--foreground`→`ink`, `--muted-foreground`→`ink-muted`, `--destructive`→`expense`.
- 다크모드는 `시스템 / 라이트 / 다크` 3단. `index.html` `<head>` 인라인 스크립트로 첫 페인트 전에 `html.dark`, `data-pt`, `data-size`를 건다(깜빡임 방지). `theme-color` 메타도 포인트 색으로 갱신.

### 타이포그래피
- 폰트 패밀리 **"Gagye Sans"** 하나를 `unicode-range`로 정의: 라틴 범위(U+0000-00FF, U+2000-206F, U+20AC, U+2122, U+2212 등)는 **Jost**, 나머지(한글)는 **Pretendard Variable**. 컴포넌트마다 폰트를 따로 지정하지 않는다.
  - `--font-sans: "Gagye Sans", "Pretendard Variable", system-ui, sans-serif`
  - `--font-num: "Jost", "Gagye Sans", system-ui, sans-serif` (메인 큰 숫자 전용)
- 금액에는 반드시 `font-variant-numeric: tabular-nums` (두 폰트 모두 tnum 지원 확인됨).
- 본문 `word-break: keep-all`.

| 스타일 | size / line-height | weight | 용도 |
| --- | --- | --- | --- |
| `amount-hero` | min(2.5rem, 11.5vw) / 2.875rem, -0.02em, **font-num** | 500 | 이번 달 지출, 통계 예상액, 입력 금액. 뒤의 "원"은 sans 0.55em, 600 |
| `amount` | 1rem / 1.5rem | 400 | 내역 금액 |
| `title-lg` | 1.375rem / 1.875rem, -0.01em | 700 | 화면 제목 |
| `title` | 1.125rem / 1.625rem | 600 | 섹션·카드 제목 |
| `body` | 1rem / 1.5rem | 400 | 본문, 내역 이름 |
| `label` | .875rem / 1.25rem | 500 | 칩, 탭 라벨 |
| `caption` | `max(.8125rem, 12px)` / 1.125rem | 400 | 날짜 구분, 메타 |

### 글자 크기 5단계 (`html[data-size]`)
`html { font-size }`를 %로 바꾼다 → rem으로 쓴 글자·간격이 함께 커지고 브라우저 기본 글자 설정도 존중된다. **글자·간격은 rem, 터치 영역만 px.**

| data-size | font-size | px |
| --- | --- | --- |
| xs | 75% | 12 |
| s | 87.5% | 14 |
| m (기본) | 100% | 16 |
| l | 112.5% | 18 |
| xl (큰글씨 모드) | 125% | 20 — 보조 줄 숨김, 터치 56px(`tap-lg`), 달력 셀은 지출만 |

### 간격·라운드·그림자·크기
- 간격(4px 그리드): space-1 .25rem · 2 .5rem · 3 .75rem · 4 1rem(화면 좌우 여백, 카드 패딩) · 5 1.25rem(요약 카드 패딩) · 6 1.5rem(섹션 사이) · 8 2rem · 10 2.5rem
- 라운드: sm 8px(칩) · md 12px(아이콘 타일·입력·버튼) · lg 16px(목록 카드) · xl 24px(요약 카드·탭바) · full
- 그림자: `shadow-fab` 0 8px 18px -6px rgba(20,21,26,.35) / `shadow-sheet` 0 -8px 24px -12px rgba(20,21,26,.25) (dark rgba(0,0,0,.6))
- 터치: `tap-min` 44px, `tap-lg` 56px

### 공통 컴포넌트 사양
- **SummaryCard**: bg `primary`, 글자 `primary-ink`, radius-xl, padding space-5. 라벨(.875rem, opacity .85) → `amount-hero` 금액 → 진행 막대(높이 .5rem, 트랙 primary-ink 25%, 채움 primary-ink) → 메타 줄(예산 대비 %, 남은 일수). `role="progressbar"` + aria 값.
- **TransactionRow**: surface 카드(radius-lg, 좌우 space-4) 안의 행. 아이콘 타일 2.5rem(surface-muted, radius-md, 선 아이콘 stroke 1.8) · 제목(1행 말줄임) + 보조 줄(분류·시간·결제수단, ink-muted) · 오른쪽 금액(부호+색, tabular-nums). 행 사이 1px `line`. min-height 44px, xl에서 56px + 보조 줄 숨김. 날짜 구분 헤더는 caption.
  - 외화 거래: 보조 줄에 "USD 13.49", 예상 상태면 "예상" 배지.
  - 예정 거래: 점선/연한 처리.
- **TabBar**: 하단 플로팅 흰 바(bg `surface`, 1px `line` 테두리, 그림자 없음, radius-lg 16px, 좌우 margin space-3). 탭 5개 **홈 · 가계부 · 통계 · 자산 · 더보기**. 진행 중인 친구 챌린지가 있으면 더보기 앞에 **챌린지**(트로피 아이콘, `/challenges`)가 더해져 6개(2026-12-15 사용자 요청). 활성 `ink` + 600 + `aria-current="page"`, 비활성 `ink-muted`. 아이콘 1.375rem. (2026-12-15 사용자 선택: 검정 바 → 흰 바)
- **FAB**: 3.5rem 원, `primary` / `primary-ink`, 그림자 없음. 어느 탭에서든 입력 바텀시트를 연다.
- **Button**: min-height 3rem, radius-md, 600. variant: primary(primary 면) · secondary(surface-muted) · ghost(primary-text 글자) · danger(expense 글자 + line 테두리). disabled opacity .4.
- **Avatar**: 기본 2.5rem(sm 1.75 / lg 4.5rem), 원형. 사진이면 테두리 없이(사용자 요청으로 링 제거), 없으면 primary 면에 이니셜, 미설정은 점선. **프로필 이미지 업로드**(정사각 크롭·압축 후 IndexedDB Blob 저장).
- **ProgressRing**: 애플워치 활동 링처럼 목표 대비 쓴 비율. 색은 상태: 80% 미만 `success`(여유!), 80~100% `warning`(양호!), 100% 넘음 `expense`(위험!). 끝난 챌린지는 성공!/아쉬워요. 색만으로 알리지 않도록 상태 글자를 함께 둔다(사용자 요청으로 사람별 대표 색은 쓰지 않음).
  - 홈 챌린지 카드: 링(굵기 8%) 안에 프로필 사진, 아래 이름·%.
  - 챌린지 자세히의 사람 줄: 왼쪽 프로필 사진(링 없음) · 닉네임 + "82% 썼어요" · 오른쪽 상태 링 안에 상태 글자(아이콘 없음). 내 줄은 연필 버튼으로 닉네임 바꾸기.
- 포커스: `focus-ring` 유틸리티 = `outline: 3px solid var(--focus); outline-offset: 2px; box-shadow: 0 0 0 2px var(--focus-inner)`. 직접 그리는 곳은 `has-focus-visible:focus-ring`.

### 화면 시안 요약 (390×844 기준)
- **홈**: 헤더(아바타 · "12월" · 알림 버튼) → SummaryCard(이번 달 지출, 예산 대비 %, 남은 일수) → 하루 권장 지출 카드("하루에 이만큼 쓰면 딱 맞아요 30,320원") → 빠른 입력 칩(즐겨찾기) → 다가오는 결제(예정 거래, 외화는 "예상 환율 적용") → 오늘 내역 목록 → 탭바+FAB.
- **직접 입력(바텀시트)**: 지출/수입/이체 세그먼트 → 날짜 → 금액(통화 칩, 외화면 "≈ 27,840원 · 1 USD = 1,392.00원 · 12/13 기준" + 환율 수정, "예상 원화 · 카드 청구 시 확정") → 분류·결제수단·내용 필드 → 금액 키패드(56px) → [하나 더] [저장]. 키패드는 저장 버튼 위에 붙어 스크롤 없이 누른다(새 내역은 열린 채 시작, 고칠 때는 닫힘). 글자 칸을 누르면 내려가고, 금액을 누르면 다시 올라온다(2026-12-15 사용자 요청).
- **달력**: 목록/달력 토글, 상단 합계 바(수입 + / 지출 − / 합계), 월간 그리드(셀에 지출·수입, "3.2만" 축약), 선택 날짜 내역 목록.
- **평균 차트(통계)**: 주/월/연 세그먼트 → "지금 속도면 12월 예상 지출" amount-hero + 평균 대비 문장 → 월별 지출 막대 + 평균선 → 분류별 평균 비교(같은 기간 지난 3개월 평균 대비 증감).

## 7. 도메인 규칙 (핵심만)

- 거래 종류: `income | expense | transfer | adjust`(잔액 보정, 통계 제외). 카드 대금 납부·적금 납입·대출 원금 상환은 이체, 대출 이자만 지출.
- 초기 잔액은 **계좌 속성**이지 거래가 아니다. 새 계좌 "합계 포함" 기본값 켜짐, 숨김과 합계 제외는 별도 옵션.
- 공통 필드: 모든 엔터티 `id`(UUID v7, 클라이언트 생성), `createdAt`, `updatedAt`, `deletedAt?`(tombstone), `deviceId`.
- 예산 기간은 설정의 월 시작일(예: 25일)을 따른다. 하루 권장 지출 = (남은 예산 − 예정 지출) ÷ 남은 일수.
- 반복 거래는 `RecurringRule`에서 예정 거래를 **계산해 표시**하고, 결제일이 되면 실제 거래로 생성.
- 삭제는 휴지통(30일). 저장 직후 5초 "되돌리기" 토스트.

### 외화 (MVP)
- 금액 옆 통화 칩(기본 ₩, USD·JPY·EUR 노출, 최근 통화 위로). 결제수단에 기본 통화 지정 가능.
- 외화 입력 즉시 **거래일 환율**로 원화 미리보기, 저장 시 원화 확정. 환율 탭해서 수정, 원화 직접 입력 시 환율 역산.
- API: **Frankfurter**(키 없음, 날짜별 조회). 클라이언트 직접 호출 + `FxRate` 테이블에 날짜별 캐시. v1 API(`/v1/{날짜}?base=USD&symbols=KRW`)를 쓴다. 휴일이면 직전 영업일의 값과 날짜를 돌려주고 CORS가 열려 있다(2026-12-14 확인). v2는 하루에도 값이 바뀌고 주말 날짜로 답해 쓰지 않는다.
- 주말·공휴일·미발표: 직전 영업일 환율 + "12/12(금) 기준" 표시. 오프라인: 마지막 캐시로 저장 + "환율 확인 필요"(`fx.needsCheck`).
- **외화 반복 거래**(예: USD 구독): 외화 금액만 고정, 원화는 **매달 결제일 환율로 재계산**. 아직 오지 않은 달은 오늘 환율로 "예상" 표시, 결제일에 확정.
- 카드 결제는 `fx.status = 'estimated'`로 저장 → 실청구액 입력 시 `confirmed`(v1.1).
- 정밀도: 외화 원금은 통화별 최소 단위 정수(USD 센트, JPY 엔), 환율은 **십진 문자열**, 원화 환산은 원 단위 반올림 1회.

### 데이터 모델 (Dexie, 요약)
```ts
AccountGroup { id, name, type: 'cash'|'bank'|'card'|'saving'|'invest'|'loan'|'etc', order }
Account      { id, groupId, name, icon, color, currency, initialBalance, initialDate,
               includeInTotal, isHidden, order, cardNumberTail?, settlementDay?, paymentDay?,
               paymentAccountId?, creditLimit?, defaultCurrency?, foreignFeeRate? }
Category     { id, kind: 'income'|'expense', parentId?, name, icon, color, order, isFixedCost? }
Transaction  { id, kind, date, time?, amount /* 원화 정수 */, accountId, toAccountId?, fee?,
               fx?: { currency, originalAmount, rate /* string */, rateDate,
                      rateSource: 'api'|'manual'|'statement'|'exchange', status: 'estimated'|'confirmed', feeAmount?, needsCheck? },
               categoryId?, merchantId?, content, memo, tagIds[], photoIds[], refundOf?,
               installment?, source: 'manual'|'sms'|'file'|'recurring'|'favorite', sourceRefId?, recurringRuleId? }
RecurringRule{ id, template /* 날짜를 뺀 거래 값 */, freq: 'daily'|'weekly'|'monthly'|'yearly',
               interval, dayOfMonth?: number|'last', weekday?, startDate, endDate?, lastGeneratedDate }
FxRate       { date /* 조회일 */, base, quote, rate, rateDate /* 실제 고시일 */, source, fetchedAt }
Budget       { id, period: 'month'|'year', categoryId? /* null=전체 */, amount, startMonth, carryOver }
Challenge    { id, type, params, startDate, endDate, status, resultSnapshot? }
RawMessage   { id, text, receivedAt, channel, status, parsed?, transactionId? }
Favorite     { id, template /* 반복과 같은 모양 */, order }
Tag          { id, name }
Merchant, CategoryRule, NetWorthSnapshot, Settings, Profile(avatar Blob, name)
Settings     { monthStartDay, weekStart, cardExpenseTiming: 'use'|'payment', currency, lock, aiParsing, lastBackupAt?, backupReminderFrom? }
Snapshot     { id, reason: 'daily'|'restore', transactionCount }  // 자동 저장본. 내용(JSON)은 SnapshotFile { id, text }. 백업 파일에는 넣지 않음
Appearance   { theme: 'system'|'light'|'dark', pointColor, fontScale: 'xs'|'s'|'m'|'l'|'xl' }  // 첫 페인트 전에 필요해 localStorage에 저장. 백업에는 포함
```
인덱스: Transaction `date`, `[accountId+date]`, `[categoryId+date]`, `updatedAt`. 월 단위 date 범위 쿼리가 핵심.

## 8. MVP 범위

- 입력: 수입/지출/이체, 바텀시트 연속 입력, 계산기 키패드, 자동 완성, 즐겨찾기, 반복 거래, 메모·태그, 외화 입력
- 문자: 붙여넣기 + 규칙 파서(템플릿은 JSON 데이터로 분리, 실제 문자 샘플로 테스트)
- 예산: 전체·분류별 월 예산, 페이스 예측 문구, 하루 권장 지출 / 챌린지: 무지출 데이 1종
- 통계: 분류별 도넛, 월별 추이, 드릴다운, 평균 차트 / 달력: 월간 + 합계 바 + 예정 거래
- 자산: 요약(자산·부채·순자산), 그룹, 계좌 상세, 잔액 보정, 카드 결제 예정액
- 백업: JSON(.gagyelog) 내보내기/복원(스키마 버전), CSV/엑셀 내보내기, 자동 로컬 스냅샷, 휴지통
- 설정: 다크모드, 포인트 색 7종, 글자 크기 5단계, 프로필 이미지, 월 시작일·주 시작 요일
- 앱 잠금(2026-12-15 추가): 비밀번호 4자리 + Face ID(패스키, 서버 검증 없음). 앱을 열 때와 5분 넘게 나갔다 오면(2026-12-15 사용자 요청으로 1분 → 5분) 잠그고, 나가는 순간 화면을 가린다. 설정은 localStorage(`gagyelog:lock`), 백업 제외. 데이터 암호화는 아니다.
- 친구 챌린지(2026-12-15 추가): 목표 금액·기간(이번 주/다음 주/이번 달)·이름(기본 "만원의 행복")으로 만들고 초대 코드 6자리로 참여(10명까지). 서버 규칙은 2절. 진행 중이면 홈 카드 + 탭바 챌린지 탭. 진행률은 내 장부가 바뀌면 자동으로 올리고 친구 화면은 실시간으로 바뀐다. 내 남은 돈·하루 권장 금액은 내 화면에만.
- 할부(2026-12-15 추가): 카드 지출에서 할부 개월(2~24) 선택. 가계부·예산·통계에는 **산 날에 전액**(장부는 쓴 날 기준), 카드 결제 예정에는 **한 달 한 회씩**(원 단위로 나누고 남는 돈은 첫 회). 남은 회차는 카드 상세 "남은 할부". 이자는 계산하지 않는다. 계산은 `domain/installment.ts`.
- 카드 날짜 원칙: 내역 날짜는 카드를 쓴 날. 결제일에 통장에서 빠진 돈은 이체(통장 → 카드)로 적어 두 번 잡히지 않는다.
- 제외(나중): 계좌 연동, 동기화·로그인, 알림 푸시, AI 파싱, PC 전용 레이아웃

## 9. 작업 순서

각 단계 끝에 동작 확인 → 커밋. 한 번에 한 단계씩, 다음 단계로 가기 전에 사용자에게 결과를 보고한다.

1. **프로젝트 세팅**: Vite React TS, pnpm, ESLint/Prettier, Vitest, 경로 별칭 `@/`, Tailwind v4, shadcn/ui init, 폰트.
2. **토큰 세팅**: `styles/tokens.css`(light/dark/프리셋 7색/글자 크기 5단계) → Tailwind `@theme` 연결 → shadcn 변수 매핑 → `<head>` 초기화 스크립트. 토큰 확인용 `/dev/tokens` 페이지.
3. **공통 컴포넌트**: AmountText(부호·색·tabular·"원"), SummaryCard, TransactionRow, TabBar, Fab, Button, Avatar, BottomSheet, SegmentedControl. 각각 light/dark × 5단계 글자 크기 확인.
4. **앱 셸·라우팅**: 탭 5개 라우트, AppLayout, safe-area, 설정 스토어.
5. **DB·도메인**: Dexie 스키마, 시드 데이터(분류·계좌 프리셋), `domain/` 계산 함수 + 단위 테스트(잔액, 예산 페이스, 월 시작일 기간, 반복 → 예정 거래, 환율 환산).
6. **홈 화면** (시안대로)
7. **입력 바텀시트**
   - 7-1: 원화 입력, 키패드, 자동 완성, 수정·삭제·되돌리기
   - 7-2: 외화 입력(TanStack Query로 Frankfurter 조회 + Dexie 캐시), 즐겨찾기·빠른 입력 칩, 반복 거래, 태그
   - 7-3: 예산 정하기 시트(홈 요약 카드에서 열기)
8. **가계부(달력·목록)** → 9. **통계** → 10. **자산** → 11. **더보기(설정·백업·프로필)** — 마지막 백업이 오래되면 앱 안에서 알려 준다
12. (맨 마지막으로 미룸) 은행·카드 내역 가져오기 → 13. PWA(manifest, 아이콘, 오프라인, `navigator.storage.persist()`) → 14. Playwright 핵심 흐름
15. UI 다듬기: 기능을 다 넣은 뒤 모아 둔 화면 문제와 실제 아이폰에서 써 보며 나온 불편을 고친다. (계속 진행하면서 틈틈이)
16. **(진행 중)** 은행·카드 내역 가져오기(원래 12단계): 아이폰은 어떤 앱도 다른 앱 알림을 읽을 수 없다. 2026-12-15 사용자 결정으로 **카드사 결제 문자 알림 + 아이폰 단축어 자동화(문자를 클립보드에 쌓음) → `/more/messages`에서 붙여넣기**로 한다. 해석기는 `features/sms-parser`(형식은 `templates.json`). 사용자가 아직 문자 알림을 신청하지 않아 테스트 문자는 형식을 본뜬 예시다. 실제 문자를 받으면 테스트를 실제 문자로 바꾼다. 카카오뱅크처럼 문자가 없는 곳은 거래내역 파일 가져오기로 보완(라이브러리는 그때 묻기).
- 16단계 중에 사용자 요청으로 앱 잠금(8절)과 친구 챌린지(8절)를 먼저 넣었다(둘 다 2026-12-15 배포).
17. 주식: 투자 계좌 안에 종목·수량·산 가격 → 수익·손실. 실시간 시세는 증권사 Open API + 키를 숨기는 서버 함수가 필요해(로컬 우선 원칙을 벗어남) 시작할 때 사용자와 정한다.
18. (보류) PC 레이아웃: 1024px 이상 좌측 사이드바, 달력 2단, 표형 목록 인라인 편집, 단축키(N, /, ←→). 모바일 위주라 지금은 하지 않는다.

## 10. 코딩 규칙

- TypeScript `strict`. `any` 금지(불가피하면 이유 주석). 도메인 타입은 `domain/model.ts` 한 곳.
- 컴포넌트는 함수형 + named export. 파일명: 컴포넌트 `PascalCase.tsx`, 훅 `useXxx.ts`, 그 외 `camelCase.ts`.
- 스타일은 Tailwind 유틸리티 + 토큰 변수만. **하드코딩 색상·px 글자 크기 금지**(터치 영역 44/56px만 예외). 조건부 클래스는 `cn()`, 변형은 `cva`.
- 금액 포맷은 `domain/money.ts`의 함수 하나로만(`Intl.NumberFormat('ko-KR')`). 부동소수 연산 금지, 정수로 계산.
- 날짜는 `YYYY-MM-DD` 문자열로 저장, 로컬 타임존 기준. 계산은 date-fns.
- 데이터 읽기는 `useLiveQuery`, 쓰기는 `features/*/lib`의 리포지토리 함수 경유(컴포넌트에서 `db.table.put` 직접 호출 금지).
- 접근성: 시맨틱 마크업 우선, 아이콘 버튼 `aria-label`, 진행 막대 `role="progressbar"`, 대비 4.5:1, 터치 44px, 바텀시트 포커스 트랩과 ESC 닫기, `prefers-reduced-motion` 존중. 색만으로 정보 전달 금지.
- UI 문구는 쉬운 존댓말 해요체("하루에 이만큼 쓰면 딱 맞아요"). 귀여운 톤·이모지 남발 X.
- 새 라이브러리 추가는 먼저 사용자에게 물어본다.
- 커밋: Conventional Commits, 메시지는 한국어 (`feat: 홈 요약 카드 추가`).

## 11. 아직 정해지지 않은 것 (임의로 정하지 말고 물어볼 것)

- 앱 아이콘 심볼 모양(구조는 "포인트 색 배경 + 고정 심볼" 7색 변형 세트로 확정). 그 전까지는 임시 아이콘.
- 일러스트·빈 화면 그림, 달력·차트·키패드 세부 디자인(시안 기준으로 만들되 결과를 보고).
