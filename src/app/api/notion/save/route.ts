import { UnauthorizedError } from "@modelcontextprotocol/sdk/client/auth.js";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { NotionAuthRequired } from "@/lib/notion/auth";
import { NotionSaveError, saveArticleToNotion } from "@/lib/notion/save";

export const maxDuration = 60;

const bodySchema = z.object({ articleId: z.uuid() });

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "잘못된 요청이에요." }, { status: 400 });
  }
  const { articleId } = parsed.data;

  try {
    const notionPageUrl = await saveArticleToNotion(userId, articleId);
    return NextResponse.json({ notionPageUrl });
  } catch (error) {
    if (error instanceof NotionAuthRequired || error instanceof UnauthorizedError) {
      return NextResponse.json(
        {
          error: "Notion 연결이 필요해요.",
          connectUrl: `/api/notion/oauth/start?articleId=${articleId}`,
        },
        { status: 409 },
      );
    }
    if (error instanceof NotionSaveError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    console.error("[notion/save]", error);
    return NextResponse.json({ error: "Notion에 저장하지 못했어요." }, { status: 500 });
  }
}
