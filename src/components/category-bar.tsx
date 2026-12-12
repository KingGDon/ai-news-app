import Link from "next/link";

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

export function CategoryBar({
  categories,
  totalCount,
  selectedId,
}: {
  categories: CategoryChip[];
  totalCount: number;
  selectedId: string | null;
}) {
  return (
    <nav
      aria-label="카테고리"
      className="flex flex-wrap items-center gap-2"
    >
      <Chip
        href="/dashboard"
        active={selectedId === null}
        label="전체"
        count={totalCount}
      />
      {categories.map((c) => (
        <Chip
          key={c.id}
          href={`/dashboard?category=${c.id}`}
          active={selectedId === c.id}
          label={c.name}
          count={c.count}
        />
      ))}
      {/* 카테고리 추가 API가 아직 없어 비활성 상태로 둔다. */}
      <button
        type="button"
        disabled
        title="준비 중입니다"
        className="inline-flex h-9 items-center gap-1 rounded-full border border-dashed border-slate-300 px-4 text-sm font-medium text-slate-600 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-700 dark:text-neutral-400"
      >
        <span aria-hidden="true">+</span> 카테고리 추가
      </button>
    </nav>
  );
}
