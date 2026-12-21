import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { articles, categories, type Article } from "@/db/schema";
import { NOTION_MCP_URL, storedAuthProvider } from "./auth";

/** 사용자에게 그대로 보여 줘도 되는 오류 */
export class NotionSaveError extends Error {}

const SOURCE_LABEL: Record<Article["source"], string> = {
  techcrunch: "TechCrunch",
  theverge: "The Verge",
};

// 같은 사용자의 저장은 하나씩 처리한다(중복 페이지, refresh token 동시 갱신 방지).
// 서버 인스턴스 하나 안에서만 유효하다.
const queues = new Map<string, Promise<unknown>>();

export function saveArticleToNotion(userId: string, articleId: string) {
  const run = (queues.get(userId) ?? Promise.resolve())
    .catch(() => {})
    .then(() => save(userId, articleId));
  queues.set(userId, run);
  return run;
}

async function save(userId: string, articleId: string): Promise<string> {
  const mine = and(eq(articles.userId, userId), eq(articles.id, articleId));
  const [row] = await db
    .select({ article: articles, category: categories.name })
    .from(articles)
    .innerJoin(
      categories,
      and(eq(categories.userId, articles.userId), eq(categories.id, articles.categoryId)),
    )
    .where(mine)
    .limit(1);
  if (!row) throw new NotionSaveError("기사를 찾을 수 없어요.");
  if (row.article.notionPageUrl) return row.article.notionPageUrl;

  const databaseUrl = process.env.NOTION_DATABASE_ID;
  if (!databaseUrl) throw new Error("NOTION_DATABASE_ID 환경변수가 설정되지 않았습니다.");

  const client = new Client({ name: "ai-news-collector", version: "0.1.0" });
  const transport = new StreamableHTTPClientTransport(new URL(NOTION_MCP_URL), {
    authProvider: await storedAuthProvider(userId),
  });

  try {
    await client.connect(transport);
    const pageUrl = await createPage(client, databaseUrl, row.article, row.category);
    await db.update(articles).set({ notionPageUrl: pageUrl }).where(mine);
    return pageUrl;
  } finally {
    await client.close();
  }
}

async function callTool(client: Client, name: string, args: Record<string, unknown>) {
  const result = await client.callTool({ name, arguments: args });
  const text = (result.content as { type: string; text?: string }[])
    .map((c) => c.text ?? "")
    .join("");
  if (result.isError) throw new Error(`${name} 실패: ${text.slice(0, 500)}`);
  return text;
}

const optionSchema = z.looseObject({ name: z.string(), color: z.string().optional() });
const stateSchema = z.object({
  schema: z.record(
    z.string(),
    z.looseObject({ type: z.string(), options: z.array(optionSchema).optional() }),
  ),
});

async function readDataSource(client: Client, databaseUrl: string) {
  const fetchText = async (id: string) => {
    const raw = await callTool(client, "notion-fetch", { id });
    return (JSON.parse(raw) as { text: string }).text;
  };

  let database: string;
  try {
    database = await fetchText(databaseUrl);
  } catch (error) {
    console.error("[notion] 데이터베이스 조회 실패", error);
    throw new NotionSaveError(
      "Notion 데이터베이스를 열 수 없어요. 연결한 워크스페이스와 권한을 확인해 주세요.",
    );
  }
  const id = database.match(/collection:\/\/[0-9a-f-]+/)?.[0];
  if (!id) throw new Error("데이터 소스를 찾지 못했습니다.");

  const source = await fetchText(id);
  const json = source.match(/<data-source-state>\s*([\s\S]*?)\s*<\/data-source-state>/)?.[1];
  if (!json) throw new Error("데이터 소스 스키마를 읽지 못했습니다.");
  return { id, ...stateSchema.parse(JSON.parse(json)) };
}

// select 옵션 이름에는 쉼표를 쓸 수 없다.
const optionName = (value: string) => value.replaceAll(",", "·");
const quote = (value: string) => `'${value.replaceAll("'", "''")}'`;

// Notion은 없는 select 값을 거부하므로 먼저 옵션을 추가한다.
// SET SELECT는 목록에서 빠진 옵션을 지우므로 기존 옵션을 모두 다시 넣는다.
async function ensureOptions(
  client: Client,
  source: Awaited<ReturnType<typeof readDataSource>>,
  values: Record<string, string>,
) {
  const statements = Object.entries(values).flatMap(([property, value]) => {
    const options = source.schema[property]?.options ?? [];
    if (options.some((o) => o.name === value)) return [];
    const list = [...options, { name: value, color: "default" }]
      .map((o) => `${quote(o.name)}:${o.color ?? "default"}`)
      .join(", ");
    return [`ALTER COLUMN "${property}" SET SELECT(${list})`];
  });
  if (statements.length > 0) {
    await callTool(client, "notion-update-data-source", {
      data_source_id: source.id,
      statements: statements.join("; "),
    });
  }
}

// RSS·AI 출력은 신뢰할 수 없으므로 Markdown/Notion 문법으로 해석되지 않게 이스케이프한다.
const escapeMarkdown = (text: string) =>
  text.replace(/\s+/g, " ").replace(/[\\*~`$[\]<>{}|^#+\-.!_()]/g, "\\$&");

const createdSchema = z.object({
  pages: z.array(z.object({ url: z.url({ protocol: /^https$/ }) })).min(1),
});

async function createPage(
  client: Client,
  databaseUrl: string,
  article: Article,
  categoryName: string,
) {
  const source = await readDataSource(client, databaseUrl);
  const select = {
    출처: SOURCE_LABEL[article.source],
    카테고리: optionName(categoryName),
  };
  await ensureOptions(client, source, select);

  const raw = await callTool(client, "notion-create-pages", {
    parent: { type: "data_source_id", data_source_id: source.id.replace("collection://", "") },
    pages: [
      {
        properties: {
          제목: article.titleKo,
          "원문 제목": article.titleOriginal,
          "원문 링크": article.url,
          ...select,
          ...(article.publishedAt && {
            "date:발행일:start": article.publishedAt.toISOString(),
            "date:발행일:is_datetime": 1,
          }),
        },
        content: escapeMarkdown(article.summaryKo),
      },
    ],
  });
  return createdSchema.parse(JSON.parse(raw)).pages[0].url;
}
