import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#E4DFD4] bg-[#EFECE4]/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-[#525866] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <span className="font-display font-semibold text-[#141619]">
            WISCO Gatherings
          </span>
          <span className="mx-2 text-[#C4BCB0]">·</span>
          <span>Open-admission executive business events · CliQ Alias: </span>
          <strong className="font-mono-nums text-[#0F3D33]">WISCO</strong>
        </div>
        <div className="flex items-center gap-5">
          <Link href="/" className="hover:text-[#0F3D33] transition-colors">
            Upcoming Events
          </Link>
          <Link href="/status" className="hover:text-[#0F3D33] transition-colors">
            Track Reservation
          </Link>
          <Link href="/admin" className="hover:text-[#0F3D33] transition-colors">
            Super Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
