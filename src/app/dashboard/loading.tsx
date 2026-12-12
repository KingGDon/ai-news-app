export default function Loading() {
  return (
    <div className="flex-1 bg-slate-50 dark:bg-neutral-950">
      <div className="h-14 border-b border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-900" />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-slate-200 dark:bg-neutral-800" />
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <li
              key={i}
              className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"
            />
          ))}
        </ul>
      </main>
    </div>
  );
}
