"use client";

import Form from "next/form";
import Link from "next/link";
import { useFormStatus } from "react-dom";

function SearchButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-9 shrink-0 items-center rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
    >
      {pending ? "검색 중…" : "검색"}
    </button>
  );
}

// 검색어는 URL의 q에 담는다. Enter와 '검색' 버튼 모두 폼 제출로 처리되고,
// page를 보내지 않으므로 검색할 때마다 1페이지부터 보여 준다.
export function SearchBar({
  query,
  categoryId,
  resetHref,
}: {
  query: string;
  categoryId: string | null;
  resetHref: string;
}) {
  return (
    <Form action="/dashboard" role="search" className="flex shrink-0 gap-2">
      {categoryId && (
        <input type="hidden" name="category" value={categoryId} />
      )}
      <input
        // 주소의 검색어가 바뀌면(초기화, 뒤로 가기) 입력 칸도 새로 그린다.
        key={query}
        type="search"
        name="q"
        defaultValue={query}
        maxLength={100}
        placeholder="제목이나 요약에서 검색"
        aria-label="뉴스 검색어"
        className="h-9 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-4 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 lg:w-56 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
      />
      <SearchButton />
      {query && (
        <Link
          href={resetHref}
          className="inline-flex h-9 shrink-0 items-center rounded-lg px-3 text-sm text-slate-600 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:text-neutral-400 dark:hover:text-neutral-100"
        >
          초기화
        </Link>
      )}
    </Form>
  );
}
