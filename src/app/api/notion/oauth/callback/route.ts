import { auth } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { redirectUri } from "@/lib/notion/auth";
import { finishOAuth, OAUTH_COOKIE } from "@/lib/notion/oauth";
import { saveArticleToNotion } from "@/lib/notion/save";

export const maxDuration = 60;

function back(result: "saved" | "connected" | "connect_failed" | "save_failed") {
  const response = NextResponse.redirect(
    new URL(`/dashboard?notion=${result}`, redirectUri()),
  );
  response.cookies.set(OAUTH_COOKIE, "", { path: "/api/notion/oauth", maxAge: 0 });
  return response;
}

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const cookie = request.cookies.get(OAUTH_COOKIE)?.value;
  if (!code || !state || !cookie) return back("connect_failed");

  let articleId: string | null;
  try {
    ({ articleId } = await finishOAuth(userId, cookie, state, code));
  } catch (error) {
    console.error("[notion/oauth/callback]", error);
    return back("connect_failed");
  }
  if (!articleId) return back("connected");

  // 연결하기 전에 누른 기사를 이어서 저장한다.
  try {
    await saveArticleToNotion(userId, articleId);
    return back("saved");
  } catch (error) {
    console.error("[notion/oauth/callback] 저장 실패", error);
    return back("save_failed");
  }
}
