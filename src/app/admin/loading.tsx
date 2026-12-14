export default function AdminLoading() {
  return (
    <div className="min-h-screen bg-[#F7F5F0]">
      <div className="h-28 bg-[#0F3D33]" />
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl border border-[#E4DFD4] bg-white animate-pulse"
            />
          ))}
        </div>
        <div className="h-80 rounded-2xl border border-[#E4DFD4] bg-white animate-pulse" />
      </div>
    </div>
  );
}
