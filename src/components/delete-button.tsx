"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DeleteButton({
  articleId,
  title,
  disabled,
}: {
  articleId: string;
  title: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setIsDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/articles/${articleId}`, {
        method: "DELETE",
      });
      // 404는 이미 삭제된 뉴스이므로 화면만 갱신하면 된다.
      if (res.ok || res.status === 404) {
        // 목록을 다시 읽으면 이 카드가 사라진다. 그때까지 버튼은 비활성 상태로 둔다.
        router.refresh();
        return;
      }
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "뉴스를 삭제하지 못했어요.");
    } catch {
      setError("네트워크 오류가 발생했어요. 잠시 후 다시 시도해 주세요.");
    }
    setIsDeleting(false);
  }

  return (
    <div className="flex items-center gap-2">
      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || isDeleting}
        aria-label={`뉴스 삭제: ${title}`}
        title={disabled ? "예제 뉴스는 삭제할 수 없어요" : "삭제"}
        className="-mr-2 inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 dark:text-neutral-500 dark:hover:bg-neutral-800 dark:hover:text-red-400"
      >
        <span aria-hidden="true">✕</span>
      </button>
    </div>
  );
}
