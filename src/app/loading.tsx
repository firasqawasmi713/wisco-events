export default function HomeLoading() {
  return (
    <div className="min-h-screen bg-[#F7F5F0]">
      <div className="h-16 border-b border-[#E4DFD4] bg-[#F7F5F0]" />
      <div className="h-80 bg-[#0F3D33]/95 animate-pulse" />
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-96 rounded-2xl border border-[#E4DFD4] bg-white animate-pulse"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
