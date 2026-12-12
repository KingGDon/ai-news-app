import Link from "next/link";

const base =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-3 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600";
const idle =
  "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800";
const active =
  "border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500";
const disabled =
  "cursor-not-allowed border-slate-200 bg-white text-slate-400 opacity-60 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-600";

// 첫·마지막 페이지는 항상 보여 주고, 현재 페이지 앞뒤 2개씩을 보여 준다.
// 번호가 이어지지 않는 구간에만 …를 넣는다.
const SIBLINGS = 2;

function pageList(current: number, total: number): (number | "gap")[] {
  const pages = new Set([1, total]);
  for (let p = current - SIBLINGS; p <= current + SIBLINGS; p++) pages.add(p);
  const sorted = [...pages]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

function NavButton({
  label,
  href,
}: {
  label: string;
  href: string | null; // null이면 비활성화
}) {
  return href ? (
    <Link href={href} className={`${base} ${idle}`}>
      {label}
    </Link>
  ) : (
    <span aria-disabled="true" className={`${base} ${disabled}`}>
      {label}
    </span>
  );
}

export function Pagination({
  page,
  totalPages,
  hrefFor,
}: {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
}) {
  if (totalPages <= 1) return null;

  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  return (
    <nav
      aria-label="페이지"
      className="mt-8 flex flex-wrap items-center justify-center gap-2"
    >
      <NavButton label="처음" href={hasPrev ? hrefFor(1) : null} />
      <NavButton label="이전" href={hasPrev ? hrefFor(page - 1) : null} />

      {pageList(page, totalPages).map((p, i) =>
        p === "gap" ? (
          <span
            key={`gap-${i}`}
            aria-hidden="true"
            className="px-1 text-sm text-slate-500 dark:text-neutral-500"
          >
            …
          </span>
        ) : (
          <Link
            key={p}
            href={hrefFor(p)}
            aria-current={p === page ? "page" : undefined}
            className={`${base} ${p === page ? active : idle}`}
          >
            {p}
          </Link>
        ),
      )}

      <NavButton label="다음" href={hasNext ? hrefFor(page + 1) : null} />
      <NavButton label="끝" href={hasNext ? hrefFor(totalPages) : null} />
    </nav>
  );
}
