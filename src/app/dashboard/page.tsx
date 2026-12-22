import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { sampleArticles, sampleCategories } from "@/db/sample-data";
import { articles, categories, type Article } from "@/db/schema";
import { CategoryBar } from "@/components/category-bar";
import { FetchButton } from "@/components/fetch-button";
import { Header } from "@/components/header";
import { NewsCard } from "@/components/news-card";
import { Pagination } from "@/components/pagination";
import { SearchBar } from "@/components/search-bar";
import { AuthModal } from "../auth-modal";

export const metadata: Metadata = { title: "대시보드 · AI 뉴스 수집기" };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PAGE_SIZE = 9;

// Notion 연결(OAuth)을 다녀온 뒤 보여 줄 안내
const NOTION_NOTICE: Record<string, string> = {
  saved: "Notion에 연결하고 뉴스를 저장했어요.",
  connected: "Notion에 연결했어요.",
  connect_failed: "Notion에 연결하지 못했어요. 다시 시도해 주세요.",
  save_failed:
    "Notion에 연결했지만 저장하지 못했어요. ‘뉴스 저장’을 다시 눌러 주세요.",
};

export default async function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  const { userId } = await auth();
  if (!userId) return <AuthModal />;

  const { category, page: pageParam, q, notion } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const notionNotice =
    typeof notion === "string" && Object.hasOwn(NOTION_NOTICE, notion)
      ? NOTION_NOTICE[notion]
      : null;
  const requested = typeof category === "string" ? category : null;
  const requestedPage =
    typeof pageParam === "string" && /^\d+$/.test(pageParam)
      ? Number(pageParam)
      : 1;

  // 검색 대상: 한국어 제목, 원문 제목, 요약 (대소문자 구분 없음).
  // %, _, \는 와일드카드가 아니라 글자 그대로 찾는다.
  const pattern = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
  const matchesQuery = query
    ? or(
        ilike(articles.titleKo, pattern),
        ilike(articles.titleOriginal, pattern),
        ilike(articles.summaryKo, pattern),
      )
    : undefined;
  const needle = query.toLowerCase();
  const matchedSamples = sampleArticles.filter((a) =>
    [a.titleKo, a.titleOriginal, a.summaryKo].some((text) =>
      text.toLowerCase().includes(needle),
    ),
  );

  // 모든 쿼리는 userId로 범위를 제한한다.
  const [userCategories, counts, [{ n: collectedCount }]] = await Promise.all([
    db
      .select()
      .from(categories)
      .where(eq(categories.userId, userId))
      // '기타'는 항상 마지막
      .orderBy(asc(categories.isFallback), asc(categories.createdAt)),
    db
      .select({ categoryId: articles.categoryId, n: count() })
      .from(articles)
      .where(and(eq(articles.userId, userId), matchesQuery))
      .groupBy(articles.categoryId),
    // 배지에 보여 줄 수집된 뉴스 총 개수 (검색어·카테고리와 무관)
    db.select({ n: count() }).from(articles).where(eq(articles.userId, userId)),
  ]);

  // 저장된 기사가 하나도 없으면 DB 대신 예제 데이터(src/db/sample-data.ts)를 보여 준다.
  // 카테고리를 추가하면 기본 카테고리가 생성되어 예제 모드가 끝난다.
  // 기사는 반드시 카테고리를 가지므로 카테고리 유무로 판단한다(counts는 검색 결과 수).
  const isSample = userCategories.length === 0;

  const chips = isSample
    ? sampleCategories.map((c) => ({
        id: c.id!,
        name: c.name,
        count: matchedSamples.filter((a) => a.categoryId === c.id).length,
      }))
    : userCategories.map((c) => ({
        id: c.id,
        name: c.name,
        count: counts.find((n) => n.categoryId === c.id)?.n ?? 0,
      }));
  const totalCount = chips.reduce((sum, c) => sum + c.count, 0);

  // 내 카테고리에 없는 값(잘못된 id, 타인의 id)은 '전체'로 취급한다.
  const selected =
    requested && UUID_RE.test(requested)
      ? (chips.find((c) => c.id === requested) ?? null)
      : null;

  // 선택한 카테고리(또는 전체)의 기사 수로 전체 페이지 수를 구한다.
  // 범위를 벗어난 페이지 번호는 가장 가까운 유효한 페이지로 맞춘다.
  const listTotal = selected ? selected.count : totalCount;
  const totalPages = Math.max(1, Math.ceil(listTotal / PAGE_SIZE));
  const page = Math.min(Math.max(1, requestedPage), totalPages);

  let list: Article[];
  if (isSample) {
    list = matchedSamples
      .filter((a) => !selected || a.categoryId === selected.id)
      .map((a) => ({
        id: a.id!,
        userId,
        source: a.source,
        url: a.url,
        guid: a.guid ?? null,
        titleOriginal: a.titleOriginal,
        titleKo: a.titleKo,
        summaryKo: a.summaryKo,
        categoryId: a.categoryId,
        publishedAt: a.publishedAt ?? null,
        fetchedAt: a.fetchedAt!,
        notionPageUrl: a.notionPageUrl ?? null,
      }))
      .sort(
        (a, b) =>
          (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0),
      )
      .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  } else {
    list = await db
      .select()
      .from(articles)
      .where(
        and(
          eq(articles.userId, userId),
          selected ? eq(articles.categoryId, selected.id) : undefined,
          matchesQuery,
        ),
      )
      // 최신순. 발행일이 없는 기사는 뒤로, 같으면 수집 시각 순.
      .orderBy(
        sql`${articles.publishedAt} desc nulls last`,
        desc(articles.fetchedAt),
        // 발행일·수집 시각이 같은 기사도 페이지 사이에서 순서가 흔들리지 않게 한다.
        desc(articles.id),
      )
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE);
  }

  const categoryName = new Map(chips.map((c) => [c.id, c.name]));

  const hrefFor = (p: number) => {
    const params = new URLSearchParams();
    if (selected) params.set("category", selected.id);
    if (query) params.set("q", query);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/dashboard?${qs}` : "/dashboard";
  };

  return (
    <div className="flex-1 bg-slate-50 dark:bg-neutral-950">
      <Header />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                오늘의 AI 뉴스
              </h1>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                총 {collectedCount}개의 뉴스
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
              최신 기사부터 보여 드려요.
            </p>
          </div>
          <FetchButton />
        </div>

        {notionNotice && (
          <p
            role="status"
            className="mt-4 text-sm text-slate-600 dark:text-neutral-400"
          >
            {notionNotice}
          </p>
        )}

        {isSample && (
          <p
            role="status"
            className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300"
          >
            저장된 뉴스가 없어 예제 데이터를 보여 드리고 있어요. 실제 뉴스를
            가져오면 이 안내는 사라집니다.
          </p>
        )}

        {/* 넓은 화면에서는 카테고리 줄 오른쪽 끝에 검색창을 둔다. */}
        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 lg:flex-1">
            <CategoryBar
              categories={chips}
              totalCount={totalCount}
              selectedId={selected?.id ?? null}
              query={query}
            />
          </div>
          <SearchBar
            query={query}
            categoryId={selected?.id ?? null}
            resetHref={
              selected ? `/dashboard?category=${selected.id}` : "/dashboard"
            }
          />
        </div>
        {query && (
          <p
            role="status"
            className="mt-4 text-sm text-slate-600 lg:text-right dark:text-neutral-400"
          >
            ‘{query}’ 검색 결과 {listTotal}건
          </p>
        )}

        {list.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-12 text-center dark:border-neutral-700">
            <p className="font-medium">
              {query
                ? "검색 결과가 없어요"
                : selected
                  ? "이 카테고리에는 아직 뉴스가 없어요"
                  : "아직 가져온 뉴스가 없어요"}
            </p>
            {query && (
              <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
                다른 검색어를 입력해 보세요.
              </p>
            )}
            {!query && !selected && (
              <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
                ‘뉴스 가져오기’를 눌러 최신 AI 뉴스를 불러오세요.
              </p>
            )}
          </div>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((article) => (
              <li key={article.id}>
                <NewsCard
                  article={article}
                  categoryName={categoryName.get(article.categoryId) ?? "기타"}
                  isSample={isSample}
                />
              </li>
            ))}
          </ul>
        )}

        <Pagination page={page} totalPages={totalPages} hrefFor={hrefFor} />
      </main>
    </div>
  );
}
