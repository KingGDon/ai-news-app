import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { ensureDefaultCategories } from "@/lib/categories";

const bodySchema = z.object({
  name: z.string().trim().min(1, "이름을 입력해 주세요.").max(30, "이름은 30자 이내로 입력해 주세요."),
  description: z.string().trim().max(200, "설명은 200자 이내로 입력해 주세요.").optional(),
});

// Postgres unique_violation(23505). 드라이버에 따라 cause에 담길 수 있다.
function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } } | null;
  return e?.code === "23505" || e?.cause?.code === "23505";
}

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "입력값이 올바르지 않아요." },
      { status: 400 },
    );
  }

  try {
    // 처음 쓰는 사용자도 기본 카테고리가 먼저 만들어지도록 한다.
    await ensureDefaultCategories(userId);

    const [created] = await db
      .insert(categories)
      .values({
        userId,
        name: parsed.data.name,
        description: parsed.data.description ?? "",
      })
      .returning({ id: categories.id, name: categories.name });

    return NextResponse.json({ category: created }, { status: 201 });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json(
        { error: "같은 이름의 카테고리가 이미 있어요." },
        { status: 409 },
      );
    }
    console.error("[categories POST]", error);
    return NextResponse.json(
      { error: "카테고리를 추가하지 못했어요." },
      { status: 500 },
    );
  }
}
