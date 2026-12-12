# UI 가이드 — AI 뉴스 수집기

앱 이름은 **AI 뉴스 수집기**입니다. 메인 화면은 뉴스를 카드로 보여 주는 대시보드입니다. 이 문서는 화면을 만들 때 따를 레이아웃, 스타일, 컴포넌트 규칙을 정리합니다.

- 스타일링: Tailwind CSS 4 (`src/app/globals.css`의 `@import "tailwindcss"`). 별도 CSS 파일은 만들지 않고 유틸리티 클래스를 씁니다.
- 방향: 깔끔하고 읽기 편하게. 장식은 줄이고 여백과 글자 위계로 구분합니다.
- 언어: 모든 UI 문구는 한국어입니다.

## 1. 디자인 원칙

1. **콘텐츠가 먼저**: 카드의 한국어 제목과 요약이 가장 눈에 띄어야 합니다. 색은 상태와 강조에만 씁니다.
2. **여백으로 구분**: 진한 테두리와 그림자 대신 옅은 테두리(`border`)와 넉넉한 `padding`을 씁니다.
3. **한 가지 강조색**: 주요 버튼과 선택된 상태에만 인디고를 씁니다.
4. **라이트/다크 지원**: `globals.css`의 `prefers-color-scheme` 방식을 따르고, 모든 색은 `dark:` 짝을 가집니다.
5. **접근성**: 클릭 영역은 최소 36px 높이이고, 포커스 링을 항상 보이게 하며, 본문 대비는 WCAG AA 이상입니다.

## 2. 디자인 토큰

### 색상

| 용도 | 라이트 | 다크 |
|---|---|---|
| 페이지 배경 | `bg-slate-50` | `dark:bg-neutral-950` |
| 카드/표면 | `bg-white` | `dark:bg-neutral-900` |
| 테두리 | `border-slate-200` | `dark:border-neutral-800` |
| 본문 글자 | `text-slate-900` | `dark:text-neutral-100` |
| 보조 글자 | `text-slate-600` | `dark:text-neutral-400` |
| 흐린 글자(메타) | `text-slate-500` | `dark:text-neutral-500` |
| 강조(주요 버튼, 선택된 칩) | `bg-indigo-600 text-white` | `dark:bg-indigo-500` |
| 강조 hover | `hover:bg-indigo-700` | `dark:hover:bg-indigo-400` |
| 성공(저장됨) | `text-emerald-700 bg-emerald-50` | `dark:text-emerald-300 dark:bg-emerald-950` |
| 오류 | `text-red-700 bg-red-50 border-red-200` | `dark:text-red-300 dark:bg-red-950 dark:border-red-900` |

### 타이포그래피

폰트는 레이아웃에서 불러온 Geist(`--font-sans`)입니다. 한글은 시스템 한글 폰트로 대체됩니다.

| 요소 | 클래스 |
|---|---|
| 앱 이름(헤더) | `text-lg font-semibold tracking-tight` |
| 페이지 제목 | `text-2xl font-semibold tracking-tight` |
| 카드 제목 | `text-base font-semibold leading-snug` |
| 카드 요약 | `text-sm leading-relaxed text-slate-600 dark:text-neutral-400` |
| 메타(출처·날짜) | `text-xs text-slate-500 dark:text-neutral-500` |
| 칩/버튼 | `text-sm font-medium` |

본문 줄 길이는 카드 폭으로 자연스럽게 제한됩니다. 요약은 `line-clamp-3`으로 최대 3줄만 보여 줍니다.

### 간격, 모서리, 그림자

- 간격은 4의 배수(`gap-2`, `gap-4`, `p-5`, `py-8`)만 씁니다.
- 카드는 `rounded-xl`, 버튼과 입력은 `rounded-lg`, 칩은 `rounded-full`입니다.
- 그림자는 카드 hover에서만 `shadow-sm`을 씁니다.

## 3. 페이지 레이아웃

```
┌────────────────────────────────────────────────────────┐
│ 헤더: AI 뉴스 수집기            [Notion] [사용자 메뉴]   │  sticky
├────────────────────────────────────────────────────────┤
│ 페이지 제목 "오늘의 AI 뉴스"          [ 뉴스 가져오기 ]    │
│ 보조 문구 (마지막 수집 시각 등)                          │
│                                                        │
│ (전체) (모델/제품) (연구) (투자·비즈니스) … (+ 카테고리)  │  카테고리 줄
│                                                        │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐                 │
│ │ 뉴스 카드 │ │ 뉴스 카드 │ │ 뉴스 카드 │                 │
│ └──────────┘ └──────────┘ └──────────┘                 │
└────────────────────────────────────────────────────────┘
```

- 바깥 컨테이너: `mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8`
- 페이지 배경: `min-h-full bg-slate-50 dark:bg-neutral-950`
- 본문 영역 상하 여백: `py-8`
- 섹션 사이 간격: 제목 영역 → 카테고리 줄 `mt-6`, 카테고리 줄 → 카드 목록 `mt-6`

### 헤더

```tsx
<header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-neutral-800 dark:bg-neutral-900/80">
  <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
    <span className="text-lg font-semibold tracking-tight">AI 뉴스 수집기</span>
    {/* 오른쪽: Notion 연결 링크, Clerk UserButton */}
  </div>
</header>
```

### 제목 영역과 '뉴스 가져오기' 버튼

- 왼쪽은 제목(`h1`)과 보조 문구, 오른쪽은 주요 버튼입니다.
- 모바일(`sm` 미만)에서는 세로로 쌓고 버튼을 전체 폭으로 둡니다: `flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between`

```tsx
<button className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400">
  뉴스 가져오기
</button>
```

수집 중에는 `disabled`로 바꾸고 문구를 '가져오는 중…'으로 바꾸며 작은 스피너(`animate-spin`)를 앞에 붙입니다. 기사가 많으면 시간이 걸리므로 진행 중임이 분명히 보여야 합니다.

## 4. 카테고리 줄 (뉴스 카드 목록 위)

카드 목록 바로 위에 카테고리를 칩으로 가로로 나열하고, **맨 끝에 '카테고리 추가' 버튼**을 둡니다.

- 순서: `전체` → 사용자 카테고리(생성 순, `기타`는 마지막) → `+ 카테고리 추가`
- 한 줄에 다 들어가지 않으면 줄바꿈합니다(`flex-wrap`). 가로 스크롤은 쓰지 않습니다.
- 선택된 칩은 하나뿐이며, `전체`가 기본입니다.
- 칩 클릭은 `GET /api/news?categoryId=`로 목록을 필터링합니다. `전체`는 `categoryId`가 없는 요청입니다.

```tsx
<div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="카테고리">
  {/* 칩들 */}
  {/* 마지막: 카테고리 추가 버튼 */}
</div>
```

### 카테고리 칩

공통: `inline-flex h-9 items-center rounded-full px-4 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600`

| 상태 | 클래스 |
|---|---|
| 기본 | `border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800` |
| 선택됨 | `border border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500` |

선택 상태는 `aria-pressed="true"`로도 표시합니다. 칩 안에 기사 수를 작게 붙일 수 있습니다(`ml-2 text-xs opacity-70`).

### 카테고리 추가 버튼

카테고리 칩과 같은 높이와 모양이되, **점선 테두리**로 '동작 버튼'임을 구분합니다. 줄의 맨 끝에 놓습니다.

```tsx
<button
  type="button"
  className="inline-flex h-9 items-center gap-1 rounded-full border border-dashed border-slate-300 px-4 text-sm font-medium text-slate-600 transition hover:border-indigo-500 hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-neutral-700 dark:text-neutral-400 dark:hover:border-indigo-400 dark:hover:text-indigo-300"
>
  <span aria-hidden="true">+</span> 카테고리 추가
</button>
```

동작:
1. 버튼을 누르면 그 자리에서 이름 입력 칸(`h-9 rounded-full`)이 칩 모양으로 열립니다. 설명 입력이 필요하면 작은 팝오버나 모달로 확장합니다. 설명은 Claude 분류에 쓰이므로 입력 칸을 제공합니다.
2. `Enter`로 저장(`POST /api/categories`), `Esc`로 취소합니다.
3. 같은 이름이면 입력 칸 아래에 오류 문구를 보여 줍니다(`text-xs text-red-600`).
4. 저장하면 새 칩이 `기타` 앞에 추가되고 버튼은 다시 맨 끝에 놓입니다.

수정·삭제는 카테고리 관리 화면에서 합니다. `기타`는 삭제 버튼을 보이지 않게 하거나 비활성화합니다.

## 5. 뉴스 카드

### 목록 그리드

```tsx
<ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
```

모바일 1열, 태블릿 2열, 데스크톱 3열입니다. 카드 높이는 같은 줄에서 맞춥니다(`h-full`).

### 카드 구조

```tsx
<li>
  <article className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 transition hover:shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
    {/* 1. 상단: 카테고리 배지 + 출처 */}
    {/* 2. 한국어 제목 */}
    {/* 3. 한국어 요약 */}
    {/* 4. 하단: 발행일 · 원문 링크 · Notion 저장 */}
  </article>
</li>
```

| 영역 | 내용 | 클래스 |
|---|---|---|
| 상단 | 카테고리 배지(왼쪽), 출처(오른쪽) | `flex items-center justify-between gap-2` |
| 카테고리 배지 | 작은 알약 | `rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300` |
| 출처 | `TechCrunch` / `The Verge` | `text-xs text-slate-500 dark:text-neutral-500` |
| 제목 | `titleKo` | `mt-3 text-base font-semibold leading-snug` (최대 2줄: `line-clamp-2`) |
| 원제목 | `titleOriginal` | `mt-1 text-xs text-slate-500 line-clamp-1` (선택) |
| 요약 | `summaryKo` | `mt-3 text-sm leading-relaxed text-slate-600 line-clamp-3 dark:text-neutral-400` |
| 하단 | 발행일, 원문 링크, 저장 | `mt-auto flex items-center justify-between gap-2 pt-4` |

하단 영역은 `mt-auto`로 항상 카드 바닥에 붙여 카드마다 정렬이 맞게 합니다. 그 위에 `border-t border-slate-100 dark:border-neutral-800`로 옅은 구분선을 둘 수 있습니다.

### 카드 하단 동작

- **발행일**: `text-xs`, 한국어 날짜(예: `2026. 12. 12.`). 원본 발행일을 그대로 씁니다.
- **원문 보기**: 새 탭 링크입니다(`target="_blank" rel="noopener noreferrer"`). 텍스트 링크 스타일(`text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-300`)이며 화살표(`↗`)를 붙입니다.
- **Notion 저장**: 보조(outline) 버튼입니다.
  - 미저장: `h-8 rounded-lg border border-slate-200 px-3 text-sm font-medium hover:bg-slate-100 dark:border-neutral-700 dark:hover:bg-neutral-800`, 문구 `Notion에 저장`
  - 저장 중: `disabled` + `저장 중…`
  - 저장됨: 버튼 대신 배지(`rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300`) `저장됨`과 Notion 페이지 링크(`notionPageUrl`)를 보여 줍니다. 중복 저장을 막기 위해 저장 버튼은 다시 나타나지 않습니다.
  - Notion 미연결: 클릭하면 연결 화면으로 안내합니다.

저작권을 위해 기사 전문은 보여 주지 않고, 요약과 원문 링크만 제공합니다.

## 6. 상태 화면

| 상태 | 표현 |
|---|---|
| 로딩(목록) | 카드 모양 스켈레톤 6개(`animate-pulse`, 회색 막대). 레이아웃이 튀지 않게 실제 카드와 같은 크기로 만듭니다. |
| 비어 있음 | 가운데 정렬 안내: "아직 가져온 뉴스가 없어요" + 보조 문구 "‘뉴스 가져오기’를 눌러 최신 AI 뉴스를 불러오세요." (`rounded-xl border border-dashed p-12 text-center`) |
| 카테고리 결과 없음 | "이 카테고리에는 아직 뉴스가 없어요" (같은 박스) |
| 수집 결과 | 버튼 아래나 목록 위에 한 줄 알림: "신규 N건을 가져왔어요." / 신규가 없으면 "새로운 뉴스가 없어요." |
| 피드 일부 실패 | 오류 스타일 알림(`rounded-lg border px-4 py-3 text-sm`)에 실패한 피드 이름을 표시합니다. 성공한 피드의 결과는 그대로 보여 줍니다. |
| 오류 | 같은 알림 스타일, 한국어로 원인과 다시 시도 방법 안내 |

알림은 `role="status"`(결과) 또는 `role="alert"`(오류)를 붙여 스크린리더가 읽게 합니다.

## 7. 반응형

| 구간 | 동작 |
|---|---|
| 기본(모바일) | 카드 1열, 제목 영역 세로 배치, 버튼 전체 폭, 카테고리 칩 줄바꿈 |
| `sm`(640px~) | 카드 2열, 제목과 버튼 한 줄 |
| `lg`(1024px~) | 카드 3열 |

## 8. 컴포넌트 파일 구조(제안)

```
src/app/page.tsx                 메인 대시보드(서버 컴포넌트)
src/components/header.tsx        헤더
src/components/fetch-button.tsx  '뉴스 가져오기'(클라이언트)
src/components/category-bar.tsx  카테고리 칩 + 추가 버튼(클라이언트)
src/components/news-card.tsx     뉴스 카드
src/components/news-list.tsx     카드 그리드와 상태 화면
```

상호작용이 필요한 것(`fetch-button`, `category-bar`, 카드의 저장 버튼)만 `"use client"`로 만들고 나머지는 서버 컴포넌트로 둡니다.

## 9. 구현 시 유의사항

- `globals.css`의 `body { font-family: Arial, ... }`가 Geist 폰트(`--font-sans`)를 덮어쓰고 있습니다. 이 가이드의 타이포그래피를 적용하려면 `font-family: var(--font-sans), system-ui, sans-serif`로 바꾸세요.
- 페이지 배경(`slate-50`)과 카드 배경(`white`)을 `:root` 변수 대신 Tailwind 클래스로 지정합니다. 변수와 클래스를 섞을 때는 `--background`와 충돌하지 않는지 확인하세요.
- Next.js 16 규칙: 코드를 쓰기 전에 `node_modules/next/dist/docs/`의 관련 가이드를 먼저 읽습니다(`CLAUDE.md` 참고).
- 범위 밖 기능(공유, 댓글, 소스 추가/삭제 UI, 자동 수집 설정)은 화면에 넣지 않습니다.
