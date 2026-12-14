import Link from "next/link";
import { ShieldCheck, Ticket } from "lucide-react";

interface NavbarProps {
  active?: "events" | "status" | "admin";
}

export function Navbar({ active = "events" }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#E4DFD4] bg-[#F7F5F0]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="group flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F3D33] text-[#F7F5F0] shadow-sm transition-transform group-hover:scale-[1.03]">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M3.5 6.5L7.5 18L12 9L16.5 18L20.5 6.5"
                stroke="#E2C282"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-semibold tracking-tight text-[#141619]">
                WISCO
              </span>
              <span className="rounded-full border border-[#D8C7A4] bg-[#F6EFE0] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B6523]">
                Gatherings
              </span>
            </div>
            <p className="text-[11px] text-[#525866]">
              Executive Business Forums · Jordan
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/"
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              active === "events"
                ? "bg-[#0F3D33] text-white"
                : "text-[#374151] hover:bg-[#EFECE4]"
            }`}
          >
            Events
          </Link>
          <Link
            href="/status"
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              active === "status"
                ? "bg-[#0F3D33] text-white"
                : "text-[#374151] hover:bg-[#EFECE4]"
            }`}
          >
            <Ticket className="h-4 w-4" />
            <span className="hidden sm:inline">Check Status</span>
            <span className="sm:hidden">Status</span>
          </Link>
          <Link
            href="/admin"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
              active === "admin"
                ? "border-[#0F3D33] bg-[#0F3D33] text-white"
                : "border-[#DDD6C7] bg-white text-[#141619] hover:border-[#0F3D33]/40 hover:bg-[#FAF8F3]"
            }`}
          >
            <ShieldCheck className="h-4 w-4 text-[#B58A3E]" />
            <span>Admin</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
