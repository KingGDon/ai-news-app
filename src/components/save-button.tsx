"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const base =
  "inline-flex h-9 items-center rounded-lg border px-3 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600";

export function SaveButton({
  articleId,
  savedUrl,
  disabled,
}: {
  articleId: string;
  savedUrl: string | null;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [url, setUrl] = useState(savedUrl);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pageUrl = savedUrl ?? url;

  async function handleClick() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/notion/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleId }),
      });
      const data = await res.json().catch(() => null);
      if (data?.connectUrl) {
        // Notion 승인 화면으로 이동한다. 돌아오면 이 기사가 저장된다.
        window.location.assign(data.connectUrl);
        return;
      }
      if (!res.ok) {
        setError(data?.error ?? "Notion에 저장하지 못했어요.");
      } else {
        setUrl(data.notionPageUrl);
        router.refresh();
      }
    } catch {
      setError("네트워크 오류가 발생했어요. 잠시 후 다시 시도해 주세요.");
    }
    setSaving(false);
  }

  // 저장된 뒤에는 Notion 페이지를 여는 버튼이 되어 중복 저장을 막는다.
  if (pageUrl) {
    return (
      <a
        href={pageUrl}
        target="_blank"
        rel="noopener noreferrer"
        title="Notion에서 열기"
        className={`${base} border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300`}
      >
        저장됨
      </a>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || saving}
        title={disabled ? "예제 뉴스는 저장할 수 없어요" : undefined}
        className={`${base} border-slate-200 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-700 dark:hover:bg-neutral-800`}
      >
        {saving ? "저장 중…" : "뉴스 저장"}
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
