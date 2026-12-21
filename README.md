# AI 뉴스 수집기

해외 AI 뉴스를 RSS로 모아 Claude가 한국어로 제목 번역·요약·카테고리 분류를 하고, 카드로 보여 주는 웹 앱입니다. 관심 있는 기사는 Notion 데이터베이스에 저장할 수 있습니다.

## 주요 기능

- **로그인**: Clerk 계정별로 뉴스와 카테고리가 분리됩니다.
- **뉴스 가져오기**: 버튼을 누르면 최근 24시간 기사를 가져옵니다. 이미 가져온 기사는 건너뛰고, 한 피드가 실패해도 다른 피드는 처리합니다.
- **번역·요약·분류**: Claude Haiku(`claude-haiku-5-5`)가 처리합니다.
- **카테고리**: 기본 카테고리(`모델/제품`, `연구`, `투자·비즈니스`, `규제·정책`, `기타`)에 직접 추가할 수 있고, 카테고리별로 필터링합니다.
- **Notion 저장**: 처음 저장할 때 Notion OAuth로 연결한 뒤 데이터베이스에 페이지를 만듭니다.

저장된 뉴스와 카테고리가 없으면 대시보드에 예제 데이터가 표시됩니다.

### 아직 구현되지 않은 것

- 카테고리 수정·삭제
- Notion 연결 상태 화면과 연결 해제

전체 요구사항은 [PRD.md](./PRD.md)를 참고하세요.

## 뉴스 소스

| 출처 | RSS |
|---|---|
| TechCrunch AI | https://techcrunch.com/category/artificial-intelligence/feed/ |
| The Verge AI | https://www.theverge.com/rss/ai-artificial-intelligence/index.xml |

기사 전문은 저장하지 않고 요약과 원문 링크만 제공합니다.

## 기술 스택

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Clerk, Neon Postgres, Drizzle ORM, Anthropic SDK, Notion 호스팅 MCP

## 시작하기

### 1. 준비물

- Node.js 20.9 이상
- [Clerk](https://clerk.com) 애플리케이션
- [Neon](https://neon.tech) Postgres 데이터베이스
- [Anthropic API](https://console.anthropic.com) 키
- Notion 워크스페이스 (저장 기능을 쓸 때)

### 2. 설치

```bash
git clone https://github.com/KingGDon/ai-news-app.git
cd ai-news-app
npm install
```

### 3. 환경변수

프로젝트 루트에 `.env.local` 파일을 만듭니다. 이 파일은 커밋하지 마세요.

```bash
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=

# Neon
DATABASE_URL=

# Claude
ANTHROPIC_API_KEY=

# Notion
NOTION_OAUTH_REDIRECT_URI=http://localhost:3000/api/notion/oauth/callback
NOTION_TOKEN_ENCRYPTION_KEY=
NOTION_DATABASE_ID=
```

- `NOTION_TOKEN_ENCRYPTION_KEY`: Notion 토큰 암호화에 쓰는 비밀값입니다. `openssl rand -base64 32`로 만들 수 있습니다. 값을 바꾸면 Notion을 다시 연결해야 합니다.
- `NOTION_DATABASE_ID`: 저장할 Notion 데이터베이스의 ID 또는 URL입니다.
- Notion OAuth 클라이언트는 자동으로 등록되므로 client id와 secret은 필요 없습니다.

### 4. Notion 데이터베이스

저장 대상 데이터베이스에 다음 속성을 만듭니다.

| 속성 이름 | 유형 |
|---|---|
| 제목 | 제목(Title) |
| 원문 제목 | 텍스트 |
| 원문 링크 | URL |
| 출처 | 선택(Select) |
| 카테고리 | 선택(Select) |
| 발행일 | 날짜 |

`출처`와 `카테고리`의 선택 옵션은 저장할 때 자동으로 추가됩니다.

`NOTION_DATABASE_ID`는 앱 전체에서 하나만 사용합니다. 따라서 모든 사용자에게 그 데이터베이스에 대한 접근 권한이 있어야 저장할 수 있습니다.

### 5. DB 마이그레이션과 실행

```bash
npm run db:migrate
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 엽니다.

## 명령어

| 명령어 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` | 프로덕션 빌드 |
| `npm run start` | 빌드 결과 실행 |
| `npm run lint` | ESLint |
| `npm run db:generate` | 스키마 변경분으로 마이그레이션 SQL 생성 |
| `npm run db:migrate` | 마이그레이션 적용 |

## 폴더 구조

```
src/
  app/          페이지와 API 라우트
  components/   화면 컴포넌트
  db/           Drizzle 스키마, 연결, 예제 데이터
  lib/          RSS 수집, Claude 처리, Notion 연동
drizzle/        마이그레이션 SQL
```
