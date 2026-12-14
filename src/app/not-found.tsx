import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="max-w-md rounded-2xl border border-[#E4DFD4] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#F6EFE0] text-[#B58A3E]">
            <Compass className="h-6 w-6" />
          </div>
          <h1 className="font-display mt-4 text-2xl font-semibold text-[#141619]">
            Gathering Not Found
          </h1>
          <p className="mt-2 text-sm text-[#525866]">
            This event may have been removed or is no longer open for ticket
            reservations.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0F3D33] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#175749]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Upcoming Events</span>
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
