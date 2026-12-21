import { auth } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { redirectUri } from "@/lib/notion/auth";
import { OAUTH_COOKIE, startOAuth } from "@/lib/notion/oauth";

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const articleId = z.uuid().safeParse(request.nextUrl.searchParams.get("articleId"));

  try {
    const { authorizationUrl, cookie } = await startOAuth(
      userId,
      articleId.success ? articleId.data : null,
    );
    const response = NextResponse.redirect(authorizationUrl);
    response.cookies.set(OAUTH_COOKIE, cookie, {
      httpOnly: true,
      secure: redirectUri().startsWith("https:"),
      sameSite: "lax",
      path: "/api/notion/oauth",
      maxAge: 600,
    });
    return response;
  } catch (error) {
    console.error("[notion/oauth/start]", error);
    return NextResponse.redirect(new URL("/dashboard?notion=connect_failed", redirectUri()));
  }
}
