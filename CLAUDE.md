# CLAUDE.md

이 파일은 이 저장소에서 작업하는 Claude Code(claude.ai/code)에게 주는 안내서입니다.

## 현재 상태

로그인, 뉴스 수집(번역·요약·분류), 대시보드(카테고리 필터·페이지네이션), 카테고리 추가, Notion 저장까지 구현되어 있습니다. `PRD.md`가 요구사항, 데이터 모델, API 구성, 수용 기준의 기준 문서입니다. 구현 전에 반드시 읽으세요.

**아직 구현되지 않은 것**
- 카테고리 수정·삭제 (`/api/categories`는 `POST`만 있음)
- 카테고리 관리 화면, Notion 연결 상태 화면과 연결 해제

저장된 기사와 카테고리가 모두 없으면 대시보드가 예제 데이터(`src/db/sample-data.ts`)를 보여 줍니다.

## UI 가이드

화면·컴포넌트를 만들거나 수정할 때는 먼저 `ui.md`를 읽고 따르세요. 앱 이름(AI 뉴스 수집기), Tailwind 스타일 토큰, 메인 대시보드 레이아웃(카테고리 칩 + 카테고리 추가 버튼, 뉴스 카드)이 정리되어 있습니다.

## 명령어

```bash
npm run dev     # 개발 서버
npm run build   # 프로덕션 빌드
npm run lint    # eslint
npm run db:generate  # 스키마 변경분으로 마이그레이션 SQL 생성 (drizzle/)
npm run db:migrate   # 마이그레이션을 Neon에 적용
```

테스트 러너는 설정되어 있지 않습니다. DB 스크립트는 `.env.local`의 `DATABASE_URL`을 사용합니다.

카테고리를 삭제할 때는 기사를 '기타'(`isFallback`)로 먼저 옮겨야 합니다(FK가 삭제를 거부함). `neon-http`는 대화형 트랜잭션이 없으므로 `db.batch([...])`를 사용하세요.

## 새 기능 개발 워크플로

새 기능은 `/news-workflow [브랜치-이름]` 명령(`.claude/commands/news-workflow.md`)으로 개발합니다.

1. `main` 브랜치인지 확인 (아니면 경고 후 이동할지 질문)
2. 영어 소문자-하이픈 이름의 새 브랜치 생성 (이름이 없으면 기능을 묻고 제안)
3. 개발 시작 안내와 기술 스택·컨벤션 요약
4. '완료' 또는 'done' 입력 시 변경 파일과 커밋 메시지를 제안하고, 사용자 확인 후 커밋 및 `main` 병합 (`--no-ff`)
5. 작업 내용 요약

push와 브랜치 삭제는 사용자가 요청할 때만 합니다. 절차를 바꿀 때는 명령 파일과 이 섹션을 함께 고치세요.

## Next.js 버전 주의

이 Next.js 버전(16.x)은 기존에 알던 것과 호환되지 않는 변경이 있습니다. `AGENTS.md`에 따라 Next.js 코드를 쓰기 전에 `node_modules/next/dist/docs/`의 관련 가이드를 먼저 읽고, 폐기 예정(deprecation) 안내를 따르세요.

## 제품 개요

해외 AI 뉴스를 RSS로 수집 → Claude가 한국어로 제목 번역·요약·카테고리 분류 → 카드로 표시 → 선택적으로 Notion 저장. 여러 사용자가 각자 계정으로 사용합니다.

**범위 밖 (구현하지 말 것)**: 자동/주기 수집(스케줄러·크론), 공유·댓글 등 소셜 기능, 모바일 네이티브 앱, 사용자가 뉴스 소스를 추가/삭제하는 기능.

**뉴스 소스 (고정 2개)**
- TechCrunch AI: `https://techcrunch.com/category/artificial-intelligence/feed/`
- The Verge AI: `https://www.theverge.com/rss/ai-artificial-intelligence/index.xml`

## 아키텍처

- **스택**: Next.js App Router + TS, Clerk(인증), Neon Postgres + Drizzle ORM, Anthropic SDK, Notion 호스팅 MCP(`@modelcontextprotocol/sdk`) + 사용자별 OAuth, `rss-parser`, `zod`.
- **멀티 테넌시**: 모든 테이블은 Clerk `userId` 기준이며, 모든 쿼리는 `userId`로 범위를 제한해야 합니다. `src/proxy.ts`는 `/api` 라우트만 보호하고, 페이지는 열어 둔 채 미로그인 시 로그인 모달(`AuthModal`)을 띄웁니다. 새 페이지를 만들면 페이지 안에서 `auth()`를 확인해야 합니다.
- **코드 위치**: `src/lib/rss.ts`(수집), `src/lib/ai/enrich.ts`(Claude), `src/lib/categories.ts`(기본 카테고리), `src/lib/notion/`(OAuth·암호화·저장).
- **Claude 모델**: `claude-haiku-5-5` (`enrich.ts`의 `MODEL`). 10건씩 배치, 동시 호출 3개, 구조화 출력 + zod 검증.

### 데이터 모델 (`src/db/schema.ts`)
- **categories**: id, userId, name, description, isFallback, createdAt / unique(userId, name), 사용자당 `isFallback`은 하나
- **articles**: id, userId, source, url, guid, titleOriginal, titleKo, summaryKo, categoryId, publishedAt, fetchedAt, notionPageUrl(nullable, 저장 여부 판단) / unique(userId, url)
- **notion_connections**: userId, accessToken, refreshToken(둘 다 암호화), tokenExpiresAt, workspaceId, workspaceName, targetId, targetType, createdAt, updatedAt. 워크스페이스·저장 대상 컬럼은 아직 사용하지 않습니다.

### API
- `POST /api/news/fetch`
- `DELETE /api/articles/[id]` (카드의 X 버튼. DB에서 완전 삭제, Notion 페이지는 유지)
- `POST /api/categories` (`PATCH`/`DELETE`는 미구현)
- `GET /api/notion/oauth/start`, `GET /api/notion/oauth/callback`
- `POST /api/notion/save { articleId }`

목록 조회는 API 없이 `src/app/dashboard/page.tsx`(서버 컴포넌트)가 DB를 직접 읽습니다.

### 화면
홈(`/`: 미로그인 시 로그인 모달, 로그인 후는 헤더만 있는 빈 화면 — TODO 상태) / 대시보드(`/dashboard`: '뉴스 가져오기' 버튼, 카테고리 칩 + 추가 버튼, 카드 목록, 페이지당 9건). 카테고리 관리(수정·삭제)와 Notion 연결(상태 표시·해제) 화면은 미구현입니다.

### 수집 파이프라인 (`POST /api/news/fetch`)
1. 인증 확인 → 두 RSS fetch/parse, 최근 24시간 기사만 대상 (한 피드가 실패해도 다른 피드는 정상 처리하고, 피드별 오류를 사용자에게 안내)
2. 사용자별로 이미 저장된 URL(원문 URL 기준)을 제외해 신규 기사만 추출 → 중복 저장과 중복 AI 호출 방지
3. 신규 기사 + 사용자 카테고리(이름 + 설명)를 Claude에 전달 → 한국어 제목, 요약, 카테고리를 JSON으로 반환
4. zod로 응답 스키마 검증 후 DB 저장 → 결과(신규 N건 / 분류 실패 N건 / 피드별 실패)를 반환하고 카드 목록 갱신. 분류에 실패한 기사는 저장하지 않으며 다음 수집 때 다시 처리합니다.

원문 링크·출처·발행일은 원본 그대로 유지합니다. 기사 전문을 복제하지 않고 요약 + 원문 링크만 제공합니다(저작권).

### 카테고리 규칙
- 최초 가입 시 기본값 생성: `모델/제품`, `연구`, `투자·비즈니스`, `규제·정책`, `기타`.
- Claude는 반드시 사용자 목록에서 선택해야 하며, 목록 밖의 값은 허용하지 않고 `기타`로 처리합니다.
- `기타`는 삭제할 수 없고, 다른 카테고리를 삭제하면 해당 기사는 `기타`로 재지정됩니다.

### Notion 저장 (`POST /api/notion/save`)
- 사용자별 `notion_connections`가 없으면 Notion OAuth 연결로 안내합니다. 클라이언트는 동적 등록(DCR)이라 client id/secret이 필요 없습니다.
- 저장 대상은 환경변수 `NOTION_DATABASE_ID`의 데이터베이스 하나입니다(앱 전체 공용). 속성: `제목`, `원문 제목`, `원문 링크`, `출처`(select), `카테고리`(select), `발행일`. 요약은 페이지 본문에 넣습니다.
- Notion 호스팅 MCP 도구로 페이지를 생성합니다(한국어 제목/요약, 카테고리, 출처, 원문 링크, 발행일 포함).
- 성공 시 `notionPageUrl`을 기록하고, 카드에 '저장됨 + Notion 페이지 링크'를 표시하며 중복 저장을 막습니다.

### 비기능 요구사항
- **성능**: 기사가 많으면 Claude 호출이 길어지므로 배치 처리, 동시 호출 수 제한, 로딩 표시를 하고 서버리스 실행 시간 제한을 고려합니다.
- **프롬프트 인젝션**: RSS 내용은 신뢰할 수 없는 입력입니다. 모델 출력이 올바른 형식일 것이라 가정하지 말고 JSON 스키마 검증과 카테고리 허용 목록에 의존하세요.
- **보안**: Notion 토큰은 AES-256-GCM으로 암호화 저장, API 키와 토큰은 서버 환경변수로만 관리합니다(`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `DATABASE_URL`, `ANTHROPIC_API_KEY`, `NOTION_OAUTH_REDIRECT_URI`, `NOTION_TOKEN_ENCRYPTION_KEY`, `NOTION_DATABASE_ID`). Clerk 게시 가능 키만 클라이언트에 노출됩니다.

## 수용 기준 (PRD §12 요약)
미로그인 접근 시 로그인 이동 / 두 소스 기사가 한국어 카드로 표시 / 재클릭 시 중복 없음 / 모든 기사에 카테고리 자동 지정 / 카테고리 필터와 CRUD 동작 / Notion 저장 시 실제 페이지 생성 및 '저장됨' 표시 / 계정 간 뉴스·카테고리 완전 분리.

## 미결 사항 (임의로 가정하지 말고 사용자에게 확인)
- Notion 저장 대상을 사용자별로 설정할지 여부 (지금은 모든 사용자가 같은 데이터베이스를 사용)
- 카테고리 수정/삭제 후 기존 뉴스 재분류 정책(자동/수동 버튼, 선택 사항)
- 뉴스 보관 기간 및 최대 개수 제한
