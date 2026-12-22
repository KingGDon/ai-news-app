import type { Article } from "@/db/schema";
import { DeleteButton } from "./delete-button";
import { SaveButton } from "./save-button";

const SOURCE_LABEL: Record<Article["source"], string> = {
  techcrunch: "TechCrunch",
  theverge: "The Verge",
};

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeZone: "Asia/Seoul",
});

export function NewsCard({
  article,
  categoryName,
  isSample,
}: {
  article: Article;
  categoryName: string;
  isSample?: boolean;
}) {
  const date = article.publishedAt ?? article.fetchedAt;

  return (
    <article className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 transition hover:shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            {categoryName}
          </span>
          <span className="text-xs text-slate-500 dark:text-neutral-500">
            {SOURCE_LABEL[article.source]}
          </span>
        </div>
        <DeleteButton
          articleId={article.id}
          title={article.titleKo}
          disabled={isSample}
        />
      </div>

      <h2 className="mt-3 line-clamp-2 text-base font-semibold leading-snug">
        {article.titleKo}
      </h2>
      {/* AI 번역 전에는 titleKo가 원문과 같으므로 중복 표시하지 않는다. */}
      {article.titleOriginal !== article.titleKo && (
        <p className="mt-1 line-clamp-1 text-xs text-slate-500 dark:text-neutral-500">
          {article.titleOriginal}
        </p>
      )}
      {article.summaryKo && (
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-neutral-400">
          {article.summaryKo}
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-neutral-800">
        <time
          dateTime={date.toISOString()}
          className="text-xs text-slate-500 dark:text-neutral-500"
        >
          {dateFormat.format(date)}
        </time>
        <div className="flex items-center gap-3">
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-300"
          >
            원문 보기 ↗
          </a>
          <SaveButton
            articleId={article.id}
            savedUrl={article.notionPageUrl}
            disabled={isSample}
          />
        </div>
      </div>
    </article>
  );
}
