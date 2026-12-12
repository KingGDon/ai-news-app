"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type FeedError = { source: string; name: string; message: string };
type Notice =
  | { kind: "success"; text: string; errors: FeedError[] }
  | { kind: "error"; text: string };

export function FetchButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function handleClick() {
    setLoading(true);
    setNotice(null);
    try {
      const res = await fetch("/api/news/fetch", { method: "POST" });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setNotice({
          kind: "error",
          text: data?.error ?? "뉴스를 가져오지 못했어요. 잠시 후 다시 시도해 주세요.",
        });
        return;
      }

      const added: number = data.added;
      const failed: number = data.failed ?? 0;
      const base =
        added > 0 ? `신규 ${added}건을 가져왔어요.` : "새로운 뉴스가 없어요.";
      setNotice({
        kind: "success",
        text:
          failed > 0
            ? `${added > 0 ? base : "새 기사를 처리하지 못했어요."} ${failed}건은 번역·요약에 실패했어요. 다시 눌러 재시도해 주세요.`
            : base,
        errors: data.errors ?? [],
      });
      router.refresh();
    } catch {
      setNotice({
        kind: "error",
        text: "네트워크 오류가 발생했어요. 잠시 후 다시 시도해 주세요.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 sm:items-end">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto dark:bg-indigo-500 dark:hover:bg-indigo-400"
      >
        {loading && (
          <svg
            className="size-4 animate-spin"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
              className="opacity-25"
            />
            <path
              d="M4 12a8 8 0 018-8"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        )}
        {loading ? "번역·요약 중…" : "뉴스 가져오기"}
      </button>

      {notice?.kind === "success" && (
        <div className="flex flex-col gap-2 sm:items-end">
          <p
            role="status"
            className="text-sm text-slate-600 dark:text-neutral-400"
          >
            {notice.text}
          </p>
          {notice.errors.map((e) => (
            <p
              key={e.source}
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
            >
              {e.name}: {e.message}
            </p>
          ))}
        </div>
      )}
      {notice?.kind === "error" && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
        >
          {notice.text}
        </p>
      )}
    </div>
  );
}
