export function BankListSkeleton({ filters }: { filters: number }) {
  return (
    <div role="status" aria-label="Đang tải danh sách" className="animate-pulse space-y-6">
      <div className="h-8 w-60 rounded-lg bg-neutral-200" />
      <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white">
        <div className="flex flex-wrap gap-3 p-4">
          {Array.from({ length: filters }, (_, index) => (
            <div key={index} className="h-10 min-w-32 flex-1 rounded-lg bg-neutral-100" />
          ))}
        </div>
        <div className="h-10 bg-neutral-50" />
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex items-center gap-4 p-4">
            <div className="h-4 w-1/3 rounded bg-neutral-200" />
            <div className="h-6 w-24 rounded bg-neutral-100" />
            <div className="h-4 flex-1 rounded bg-neutral-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
