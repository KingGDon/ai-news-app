import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { and, eq, inArray } from "drizzle-orm";
import { articles, categories } from "@/db/schema";
import { enrichArticles } from "@/lib/ai/enrich";
import { ensureDefaultCategories } from "@/lib/categories";
import { fetchRecentItems } from "@/lib/rss";

export const maxDuration = 60;

export async function POST() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  try {
    await ensureDefaultCategories(userId);
    const { items, errors } = await fetchRecentItems();

    // 두 피드가 모두 실패하면 실패로 응답한다.
    if (items.length === 0 && errors.length > 0) {
      return NextResponse.json(
        { error: "뉴스를 가져오지 못했어요.", added: 0, errors },
        { status: 502 },
      );
    }

    // 같은 URL이 두 번 들어올 수 있으므로 먼저 중복을 제거하고,
    // 이미 저장된 URL은 AI 호출 전에 제외한다.
    const unique = [...new Map(items.map((i) => [i.url, i])).values()];
    const existing = unique.length
      ? await db
          .select({ url: articles.url })
          .from(articles)
          .where(
            and(
              eq(articles.userId, userId),
              inArray(
                articles.url,
                unique.map((i) => i.url),
              ),
            ),
          )
      : [];
    const known = new Set(existing.map((r) => r.url));
    const fresh = unique.filter((i) => !known.has(i.url));

    let added = 0;
    let failed = 0;
    if (fresh.length > 0) {
      const userCategories = await db
        .select({
          id: categories.id,
          name: categories.name,
          description: categories.description,
          isFallback: categories.isFallback,
        })
        .from(categories)
        .where(eq(categories.userId, userId));

      const enriched = await enrichArticles(fresh, userCategories);

      // 번역·요약에 실패한 기사는 저장하지 않는다. 다시 누르면 신규 기사로 재처리된다.
      // 원문 전문은 저장하지 않는다.
      const rows = fresh.flatMap((item, i) => {
        const e = enriched[i];
        if (!e) return [];
        return [
          {
            userId,
            source: item.source,
            url: item.url,
            guid: item.guid,
            titleOriginal: item.titleOriginal,
            titleKo: e.titleKo,
            summaryKo: e.summaryKo,
            categoryId: e.categoryId,
            publishedAt: item.publishedAt,
          },
        ];
      });
      failed = fresh.length - rows.length;

      if (rows.length > 0) {
        const inserted = await db
          .insert(articles)
          .values(rows)
          .onConflictDoNothing({ target: [articles.userId, articles.url] })
          .returning({ id: articles.id });
        added = inserted.length;
      }
    }

    return NextResponse.json({ added, failed, errors });
  } catch (error) {
    console.error("[news/fetch]", error);
    return NextResponse.json(
      { error: "뉴스를 가져오는 중 문제가 생겼어요." },
      { status: 500 },
    );
  }
}
