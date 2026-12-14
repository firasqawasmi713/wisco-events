import { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { StatusChecker } from "@/components/StatusChecker";

export default function StatusPage() {
  return (
    <>
      <Navbar active="status" />
      <main className="flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <Suspense
          fallback={
            <div className="mx-auto max-w-2xl rounded-2xl border border-[#E4DFD4] bg-white p-10 text-center text-sm text-[#525866]">
              Loading reservation tracker...
            </div>
          }
        >
          <StatusChecker />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
