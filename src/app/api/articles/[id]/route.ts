import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { articles } from "@/db/schema";

export async function DELETE(
  _request: Request,
  ctx: RouteContext<"/api/articles/[id]">,
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const id = z.uuid().safeParse((await ctx.params).id);
  if (!id.success) {
    return NextResponse.json({ error: "잘못된 요청이에요." }, { status: 400 });
  }

  try {
    // userId 조건으로 다른 사용자의 뉴스는 삭제할 수 없게 한다.
    const deleted = await db
      .delete(articles)
      .where(and(eq(articles.id, id.data), eq(articles.userId, userId)))
      .returning({ id: articles.id });
    if (deleted.length === 0) {
      return NextResponse.json(
        { error: "뉴스를 찾을 수 없어요." },
        { status: 404 },
      );
    }
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("[articles/delete]", error);
    return NextResponse.json(
      { error: "뉴스를 삭제하지 못했어요." },
      { status: 500 },
    );
  }
}
