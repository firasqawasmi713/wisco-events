import { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AdminLoginForm } from "@/components/AdminLoginForm";

export default function AdminLoginPage() {
  return (
    <>
      <Navbar active="admin" />
      <main className="flex flex-1 items-center justify-center px-4 py-14 sm:px-6">
        <Suspense
          fallback={
            <div className="rounded-2xl border border-[#E4DFD4] bg-white p-8 text-sm text-[#525866]">
              Loading sign-in portal...
            </div>
          }
        >
          <AdminLoginForm />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
