import { sql } from "drizzle-orm";
import {
  boolean,
  foreignKey,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// 모든 테이블의 userId는 Clerk userId이며, 모든 쿼리는 이 값으로 범위를 제한해야 한다.

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    // '기타' 카테고리. 이름이 바뀌어도 식별할 수 있도록 별도 플래그로 둔다.
    isFallback: boolean("is_fallback").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("categories_user_id_name_unique").on(table.userId, table.name),
    // articles의 복합 FK가 참조한다.
    unique("categories_user_id_id_unique").on(table.userId, table.id),
    uniqueIndex("categories_user_id_fallback_unique")
      .on(table.userId)
      .where(sql`${table.isFallback}`),
  ],
);

export const articles = pgTable(
  "articles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    source: text("source", { enum: ["techcrunch", "theverge"] }).notNull(),
    url: text("url").notNull(),
    guid: text("guid"),
    titleOriginal: text("title_original").notNull(),
    titleKo: text("title_ko").notNull(),
    summaryKo: text("summary_ko").notNull(),
    categoryId: uuid("category_id").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    fetchedAt: timestamp("fetched_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    // null이면 Notion에 저장하지 않은 기사
    notionPageUrl: text("notion_page_url"),
  },
  (table) => [
    unique("articles_user_id_url_unique").on(table.userId, table.url),
    // 다른 사용자의 카테고리는 참조할 수 없다.
    // 카테고리를 삭제하려면 먼저 기사를 '기타'로 옮겨야 한다.
    foreignKey({
      name: "articles_user_id_category_id_fk",
      columns: [table.userId, table.categoryId],
      foreignColumns: [categories.userId, categories.id],
    }),
    index("articles_user_id_published_at_idx").on(
      table.userId,
      table.publishedAt,
    ),
    index("articles_user_id_category_id_idx").on(
      table.userId,
      table.categoryId,
    ),
  ],
);

export const notionConnections = pgTable("notion_connections", {
  userId: text("user_id").primaryKey(),
  // 토큰 컬럼에는 암호문만 저장한다.
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token"),
  tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
  workspaceId: text("workspace_id"),
  workspaceName: text("workspace_name"),
  targetId: text("target_id"),
  targetType: text("target_type", { enum: ["page", "database"] }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Article = typeof articles.$inferSelect;
export type NewArticle = typeof articles.$inferInsert;
export type NotionConnection = typeof notionConnections.$inferSelect;
export type NewNotionConnection = typeof notionConnections.$inferInsert;
