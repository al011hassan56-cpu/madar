export default function OrdersLoading() {
  return (
    <div className="min-h-dvh bg-mist/40">
      <div className="h-32 w-full bg-navy/90" />
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex gap-2 overflow-hidden">
          <div className="skeleton h-10 w-20 rounded-full" />
          <div className="skeleton h-10 w-24 rounded-full" />
          <div className="skeleton h-10 w-24 rounded-full" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-navy/10 bg-white">
              <div className="skeleton aspect-[16/10] w-full" />
              <div className="space-y-3 p-4">
                <div className="skeleton h-4 w-24 rounded" />
                <div className="skeleton h-5 w-3/4 rounded" />
                <div className="skeleton h-16 w-full rounded-xl" />
                <div className="grid grid-cols-2 gap-2">
                  <div className="skeleton h-11 rounded-lg" />
                  <div className="skeleton h-11 rounded-lg" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
