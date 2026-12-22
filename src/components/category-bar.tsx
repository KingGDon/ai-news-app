"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type CategoryChip = { id: string; name: string; count: number };

const chipBase =
  "inline-flex h-9 items-center rounded-full border px-4 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600";
const chipIdle =
  "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800";
const chipActive =
  "border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500";

function Chip({
  href,
  active,
  label,
  count,
}: {
  href: string;
  active: boolean;
  label: string;
  count: number;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={`${chipBase} ${active ? chipActive : chipIdle}`}
    >
      {label}
      <span className="ml-2 text-xs opacity-70">{count}</span>
    </Link>
  );
}

function AddCategory() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function close() {
    setOpen(false);
    setName("");
    setDescription("");
    setError(null);
  }

  async function submit() {
    if (saving) return;
    if (!name.trim()) {
      setError("이름을 입력해 주세요.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "카테고리를 추가하지 못했어요.");
        return;
      }
      close();
      router.refresh();
    } catch {
      setError("네트워크 오류가 발생했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center gap-1 rounded-full border border-dashed border-slate-300 px-4 text-sm font-medium text-slate-600 transition hover:border-indigo-500 hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-neutral-700 dark:text-neutral-400 dark:hover:border-indigo-400 dark:hover:text-indigo-300"
      >
        <span aria-hidden="true">+</span> 카테고리 추가
      </button>
    );
  }

  const input =
    "h-9 rounded-full border border-slate-300 bg-white px-4 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
      className="flex flex-col gap-1"
    >
      <div className="flex flex-wrap items-center gap-2">
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={30}
          placeholder="카테고리 이름"
          aria-label="카테고리 이름"
          aria-invalid={error ? true : undefined}
          disabled={saving}
          className={`${input} w-40`}
        />
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={200}
          placeholder="설명 (AI 분류에 쓰여요, 선택)"
          aria-label="카테고리 설명"
          disabled={saving}
          className={`${input} w-64`}
        />
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-9 items-center rounded-full bg-indigo-600 px-4 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          {saving ? "추가 중…" : "추가"}
        </button>
        <button
          type="button"
          onClick={close}
          disabled={saving}
          className="inline-flex h-9 items-center rounded-full px-3 text-sm text-slate-600 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-neutral-100"
        >
          취소
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}

export function CategoryBar({
  categories,
  totalCount,
  selectedId,
  query,
}: {
  categories: CategoryChip[];
  totalCount: number;
  selectedId: string | null;
  query: string;
}) {
  // 카테고리를 바꿔도 검색어는 유지한다.
  const hrefFor = (categoryId: string | null) => {
    const params = new URLSearchParams();
    if (categoryId) params.set("category", categoryId);
    if (query) params.set("q", query);
    const qs = params.toString();
    return qs ? `/dashboard?${qs}` : "/dashboard";
  };

  return (
    <nav
      aria-label="카테고리"
      className="flex flex-wrap items-center gap-2"
    >
      <Chip
        href={hrefFor(null)}
        active={selectedId === null}
        label="전체"
        count={totalCount}
      />
      {categories.map((c) => (
        <Chip
          key={c.id}
          href={hrefFor(c.id)}
          active={selectedId === c.id}
          label={c.name}
          count={c.count}
        />
      ))}
      <AddCategory />
    </nav>
  );
}
