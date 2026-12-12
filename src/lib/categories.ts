import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";

const DEFAULT_CATEGORIES = [
  { name: "모델/제품", isFallback: false },
  { name: "연구", isFallback: false },
  { name: "투자·비즈니스", isFallback: false },
  { name: "규제·정책", isFallback: false },
  { name: "기타", isFallback: true },
];

// 사용자에게 카테고리가 없으면 기본값을 만들고, '기타'(isFallback) id를 반환한다.
// onConflictDoNothing이므로 여러 번 호출해도 안전하다.
export async function ensureDefaultCategories(userId: string) {
  const existing = await findFallbackId(userId);
  if (existing) return existing;

  await db
    .insert(categories)
    .values(DEFAULT_CATEGORIES.map((c) => ({ ...c, userId })))
    .onConflictDoNothing();

  const created = await findFallbackId(userId);
  if (!created) throw new Error("'기타' 카테고리를 만들지 못했습니다.");
  return created;
}

async function findFallbackId(userId: string) {
  const [row] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.userId, userId), eq(categories.isFallback, true)))
    .limit(1);
  return row?.id ?? null;
}
