import Parser from "rss-parser";
import type { Article } from "@/db/schema";

export type Source = Article["source"];

export const FEEDS: { source: Source; name: string; url: string }[] = [
  {
    source: "techcrunch",
    name: "TechCrunch AI",
    url: "https://techcrunch.com/category/artificial-intelligence/feed/",
  },
  {
    source: "theverge",
    name: "The Verge AI",
    url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
  },
];

export type FeedItem = {
  source: Source;
  url: string;
  guid: string | null;
  titleOriginal: string;
  // 요약 재료로만 Claude에 전달하고 DB에는 저장하지 않는다(저작권).
  snippet: string;
  publishedAt: Date;
};

export type FeedError = { source: Source; name: string; message: string };

const WINDOW_MS = 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 10_000;
const SNIPPET_MAX = 1000;

// TechCrunch는 기본 User-Agent 요청을 403으로 거절하므로 헤더를 지정한다.
const parser = new Parser({
  timeout: TIMEOUT_MS,
  headers: {
    "User-Agent": "Mozilla/5.0 (compatible; AI-News-Collector/0.1)",
    Accept: "application/rss+xml, application/xml, text/xml",
  },
});

async function fetchFeed(
  feed: (typeof FEEDS)[number],
  since: Date,
): Promise<FeedItem[]> {
  const parsed = await parser.parseURL(feed.url);
  const items: FeedItem[] = [];

  for (const item of parsed.items) {
    const url = item.link?.trim();
    const title = item.title?.trim();
    const date = item.isoDate ? new Date(item.isoDate) : null;
    // 링크·제목·발행일이 없거나 24시간보다 오래된 기사는 건너뛴다.
    if (!url || !title || !date || Number.isNaN(date.getTime())) continue;
    if (date < since) continue;

    items.push({
      source: feed.source,
      url,
      guid: item.guid?.trim() || null,
      titleOriginal: title,
      snippet: (item.contentSnippet ?? "").trim().slice(0, SNIPPET_MAX),
      publishedAt: date,
    });
  }
  return items;
}

// 두 피드를 병렬로 수집한다. 한 피드가 실패해도 다른 피드는 정상 처리한다.
export async function fetchRecentItems(now = new Date()) {
  const since = new Date(now.getTime() - WINDOW_MS);
  const results = await Promise.allSettled(
    FEEDS.map((feed) => fetchFeed(feed, since)),
  );

  const items: FeedItem[] = [];
  const errors: FeedError[] = [];
  results.forEach((result, i) => {
    const feed = FEEDS[i];
    if (result.status === "fulfilled") {
      items.push(...result.value);
    } else {
      console.error(`[rss] ${feed.name} 실패`, result.reason);
      errors.push({
        source: feed.source,
        name: feed.name,
        message: "피드를 불러오지 못했어요.",
      });
    }
  });

  return { items, errors };
}
