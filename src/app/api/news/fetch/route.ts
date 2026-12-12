import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { ensureDefaultCategories } from "@/lib/categories";
import { fetchRecentItems } from "@/lib/rss";

export const maxDuration = 60;

export async function POST() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  try {
    const fallbackCategoryId = await ensureDefaultCategories(userId);
    const { items, errors } = await fetchRecentItems();

    // 두 피드가 모두 실패하면 실패로 응답한다.
    if (items.length === 0 && errors.length > 0) {
      return NextResponse.json(
        { error: "뉴스를 가져오지 못했어요.", added: 0, errors },
        { status: 502 },
      );
    }

    let added = 0;
    if (items.length > 0) {
      // 같은 URL이 두 번 들어오면 한 번의 insert 안에서 충돌하므로 미리 제거한다.
      const unique = [...new Map(items.map((i) => [i.url, i])).values()];

      // AI 분류 전 임시값: 제목은 원문, 요약은 빈 값, 카테고리는 '기타'.
      // 원문 전문은 저장하지 않는다.
      const inserted = await db
        .insert(articles)
        .values(
          unique.map((item) => ({
            userId,
            source: item.source,
            url: item.url,
            guid: item.guid,
            titleOriginal: item.titleOriginal,
            titleKo: item.titleOriginal,
            summaryKo: "",
            categoryId: fallbackCategoryId,
            publishedAt: item.publishedAt,
          })),
        )
        .onConflictDoNothing({ target: [articles.userId, articles.url] })
        .returning({ id: articles.id });
      added = inserted.length;
    }

    return NextResponse.json({ added, errors });
  } catch (error) {
    console.error("[news/fetch]", error);
    return NextResponse.json(
      { error: "뉴스를 가져오는 중 문제가 생겼어요." },
      { status: 500 },
    );
  }
}
