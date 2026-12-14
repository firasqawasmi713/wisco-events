"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Mail,
  Minus,
  Phone,
  Plus,
  RefreshCw,
  ShieldCheck,
  User,
} from "lucide-react";
import type { EventRecord, ReservationReceipt } from "@/types/database";
import { formatEventDate, formatJod } from "@/lib/format";

interface BookingFlowProps {
  event: EventRecord;
}

type CheckoutStep = "contact" | "pin" | "profile" | "cliq";

export function BookingFlow({ event }: BookingFlowProps) {
  const remaining = Math.max(0, event.capacity - event.confirmed_tickets);
  const maxQuantity = Math.min(20, Math.max(1, remaining));
  const isSoldOut = remaining <= 0;

  const [step, setStep] = useState<CheckoutStep>("contact");
  const [quantity, setQuantity] = useState<number>(1);
  const [mobilePhone, setMobilePhone] = useState<string>("");
  const [email, setEmail] = useState<string>("");

  const [otpId, setOtpId] = useState<string>("");
  const [pinDigits, setPinDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [deliveryMode, setDeliveryMode] = useState<"email" | "preview">("email");
  const [previewPin, setPreviewPin] = useState<string | null>(null);
  const [previewNote, setPreviewNote] = useState<string | null>(null);

  const [fullName, setFullName] = useState<string>("");
  const [jobPosition, setJobPosition] = useState<string>("");
  const [companyName, setCompanyName] = useState<string>("");

  const [receipt, setReceipt] = useState<ReservationReceipt | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const pinInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const totalAmount = Number((event.price_jod * quantity).toFixed(2));
  const pinValue = pinDigits.join("");

  async function copyToClipboard(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setTimeout(() => {
        setCopiedField((curr) => (curr === label ? null : curr));
      }, 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  async function handleRequestPin(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/checkout/request-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: event.id,
          email: email.trim(),
          mobilePhone: mobilePhone.trim(),
          quantity,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send verification PIN.");
        return;
      }

      setOtpId(data.otpId);
      setDeliveryMode(data.deliveryMode === "preview" ? "preview" : "email");
      setPreviewPin(data.previewPin ?? null);
      setPreviewNote(data.previewNote ?? null);
      setPinDigits(["", "", "", "", "", ""]);
      setStep("pin");
      setTimeout(() => pinInputRefs.current[0]?.focus(), 50);
    } catch {
      setError("Network error while sending verification PIN. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handlePinDigitChange(index: number, raw: string) {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      setPinDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    if (clean.length > 1) {
      const pasted = clean.slice(0, 6).split("");
      setPinDigits((prev) => {
        const next = [...prev];
        for (let i = 0; i < 6; i++) {
          next[i] = pasted[i] ?? "";
        }
        return next;
      });
      const focusIdx = Math.min(5, pasted.length - 1);
      pinInputRefs.current[focusIdx]?.focus();
      return;
    }

    setPinDigits((prev) => {
      const next = [...prev];
      next[index] = clean;
      return next;
    });
    if (index < 5) {
      pinInputRefs.current[index + 1]?.focus();
    }
  }

  function handlePinKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !pinDigits[index] && index > 0) {
      pinInputRefs.current[index - 1]?.focus();
    }
  }

  async function handleVerifyPin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (pinValue.length !== 6) {
      setError("Please enter all 6 digits of your verification PIN.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/checkout/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          otpId,
          email: email.trim(),
          pin: pinValue,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid PIN. Please check and try again.");
        return;
      }

      setStep("profile");
    } catch {
      setError("Network error while verifying PIN. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitProfile(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/checkout/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          jobPosition: jobPosition.trim(),
          companyName: companyName.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit your reservation request.");
        return;
      }

      setReceipt(data.reservation);
      setStep("cliq");
    } catch {
      setError("Network error while submitting your reservation. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const stepsMeta: Array<{ key: CheckoutStep; num: string; label: string }> = [
    { key: "contact", num: "1", label: "Contact" },
    { key: "pin", num: "2", label: "Email PIN" },
    { key: "profile", num: "3", label: "Profile" },
    { key: "cliq", num: "4", label: "CliQ Pay" },
  ];
  const currentStepIndex = stepsMeta.findIndex((s) => s.key === step);

  if (isSoldOut && step !== "cliq") {
    return (
      <div className="rounded-2xl border border-[#E4DFD4] bg-white p-6 shadow-sm">
        <div className="rounded-xl border border-[#E5D5B5] bg-[#FAF5E9] p-4 text-center">
          <p className="font-display text-lg font-semibold text-[#141619]">
            This Gathering Is Full
          </p>
          <p className="mt-1 text-sm text-[#525866]">
            All {event.capacity} open-admission passes have been confirmed.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0F3D33] px-4 py-2 text-sm font-semibold text-white hover:bg-[#175749]"
          >
            Explore Other Gatherings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#DFD8CA] bg-white shadow-[0_12px_36px_rgba(15,61,51,0.08)]">
      {/* Header & Step Progress */}
      <div className="border-b border-[#EEEAE0] bg-[#FAF8F3] px-6 py-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B58A3E]">
              No Sign-In Required
            </p>
            <h2 className="font-display mt-0.5 text-xl font-semibold text-[#141619]">
              Reserve Your Ticket
            </h2>
          </div>
          <div className="text-right">
            <div className="text-[11px] font-medium uppercase tracking-[0.1em] text-[#6B7280]">
              Per Pass
            </div>
            <div className="font-mono-nums text-lg font-bold text-[#0F3D33]">
              {formatJod(event.price_jod)}
            </div>
          </div>
        </div>

        <ol className="mt-4 grid grid-cols-4 gap-1.5">
          {stepsMeta.map((item, idx) => {
            const completed = idx < currentStepIndex;
            const active = idx === currentStepIndex;
            return (
              <li
                key={item.key}
                className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                  active
                    ? "bg-[#0F3D33] text-white"
                    : completed
                    ? "bg-[#E6F1EE] text-[#0F3D33]"
                    : "bg-[#EFECE4] text-[#7A818E]"
                }`}
              >
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-black/10 text-[10px]">
                  {completed ? <Check className="h-3 w-3" /> : item.num}
                </span>
                <span className="truncate">{item.label}</span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="p-6">
        {error ? (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        ) : null}

        {/* STEP 1: Contact (Mobile Phone & Email) + Quantity */}
        {step === "contact" ? (
          <form onSubmit={handleRequestPin} className="space-y-4">
            <div className="rounded-xl border border-[#EAE4D7] bg-[#F7F5F0] p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-[#141619]">
                    Number of Passes
                  </div>
                  <div className="text-[11px] text-[#525866]">
                    General admission · No assigned seats
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    aria-label="Decrease ticket quantity"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D6CFC2] bg-white text-[#141619] disabled:opacity-40 hover:border-[#0F3D33]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono-nums w-7 text-center text-base font-bold text-[#141619]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                    disabled={quantity >= maxQuantity}
                    aria-label="Increase ticket quantity"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D6CFC2] bg-white text-[#141619] disabled:opacity-40 hover:border-[#0F3D33]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-[#E4DFD4] pt-3 text-sm">
                <span className="text-[#525866]">Total Due via CliQ</span>
                <span className="font-mono-nums text-base font-bold text-[#0F3D33]">
                  {formatJod(totalAmount)}
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="mobilePhone"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]"
              >
                Mobile Phone *
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A919E]" />
                <input
                  id="mobilePhone"
                  type="tel"
                  required
                  value={mobilePhone}
                  onChange={(e) => setMobilePhone(e.target.value)}
                  placeholder="+962 79 000 0000"
                  className="w-full rounded-xl border border-[#D6CFC2] bg-white py-2.5 pl-10 pr-4 text-sm text-[#141619] placeholder:text-[#9CA3AF] focus:border-[#0F3D33] focus:outline-none focus:ring-2 focus:ring-[#0F3D33]/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]"
              >
                Email Address *
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A919E]" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-xl border border-[#D6CFC2] bg-white py-2.5 pl-10 pr-4 text-sm text-[#141619] placeholder:text-[#9CA3AF] focus:border-[#0F3D33] focus:outline-none focus:ring-2 focus:ring-[#0F3D33]/15"
                />
              </div>
              <p className="mt-1.5 text-xs text-[#6B7280]">
                We will send a 6-digit verification PIN to confirm your email before completing your reservation.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F3D33] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#175749] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending Verification PIN...</span>
                </>
              ) : (
                <>
                  <span>Send Email Verification PIN</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        ) : null}

        {/* STEP 2: 6-Digit Email PIN Confirmation */}
        {step === "pin" ? (
          <form onSubmit={handleVerifyPin} className="space-y-5">
            <div className="rounded-xl border border-[#DFD8CA] bg-[#F7F5F0] p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#0F3D33]">
                    Verification PIN Sent
                  </p>
                  <p className="mt-1 text-sm text-[#374151]">
                    Enter the 6-digit PIN sent to{" "}
                    <strong className="text-[#141619]">{email}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep("contact");
                  }}
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#0F3D33] hover:underline"
                >
                  <ArrowLeft className="h-3 w-3" />
                  Edit
                </button>
              </div>
            </div>

            {deliveryMode === "preview" && previewPin ? (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-amber-900">
                      Email Preview Mode
                    </div>
                    <p className="mt-0.5 text-xs text-amber-800">
                      {previewNote ||
                        "Add RESEND_API_KEY in Vercel to deliver live emails."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPinDigits(previewPin.split(""))}
                    className="shrink-0 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                  >
                    Fill PIN
                  </button>
                </div>
                <div className="font-mono-nums mt-2.5 text-center text-2xl font-bold tracking-[0.35em] text-amber-950">
                  {previewPin}
                </div>
              </div>
            ) : null}

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]">
                6-Digit Verification PIN
              </label>
              <div className="grid grid-cols-6 gap-2">
                {pinDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      pinInputRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={digit}
                    aria-label={`PIN digit ${index + 1}`}
                    onChange={(e) => handlePinDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handlePinKeyDown(index, e)}
                    className="font-mono-nums h-12 w-full rounded-xl border border-[#CFC7B8] bg-white text-center text-xl font-bold text-[#0F3D33] focus:border-[#0F3D33] focus:outline-none focus:ring-2 focus:ring-[#0F3D33]/20"
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || pinValue.length !== 6}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F3D33] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#175749] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying PIN...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  <span>Confirm Email PIN</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-between text-xs text-[#6B7280]">
              <span>PIN expires in 10 minutes</span>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleRequestPin()}
                className="inline-flex items-center gap-1 font-semibold text-[#0F3D33] hover:underline disabled:opacity-50"
              >
                <RefreshCw className="h-3 w-3" />
                Resend PIN
              </button>
            </div>
          </form>
        ) : null}

        {/* STEP 3: Attendee Details (Full Name, Job Position, Company Name) */}
        {step === "profile" ? (
          <form onSubmit={handleSubmitProfile} className="space-y-4">
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              <div className="min-w-0">
                <div className="font-semibold">Email verified successfully</div>
                <div className="truncate text-emerald-800">
                  {email} · {mobilePhone} · {quantity} pass(es)
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="fullName"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]"
              >
                Full Name *
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A919E]" />
                <input
                  id="fullName"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Rami Al-Khatib"
                  className="w-full rounded-xl border border-[#D6CFC2] bg-white py-2.5 pl-10 pr-4 text-sm text-[#141619] placeholder:text-[#9CA3AF] focus:border-[#0F3D33] focus:outline-none focus:ring-2 focus:ring-[#0F3D33]/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="jobPosition"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]"
              >
                Job Position *
              </label>
              <div className="relative">
                <Briefcase className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A919E]" />
                <input
                  id="jobPosition"
                  type="text"
                  required
                  minLength={2}
                  value={jobPosition}
                  onChange={(e) => setJobPosition(e.target.value)}
                  placeholder="e.g., Managing Director, Head of Growth"
                  className="w-full rounded-xl border border-[#D6CFC2] bg-white py-2.5 pl-10 pr-4 text-sm text-[#141619] placeholder:text-[#9CA3AF] focus:border-[#0F3D33] focus:outline-none focus:ring-2 focus:ring-[#0F3D33]/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="companyName"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]"
              >
                Company Name *
              </label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A919E]" />
                <input
                  id="companyName"
                  type="text"
                  required
                  minLength={2}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g., Levant Capital Partners"
                  className="w-full rounded-xl border border-[#D6CFC2] bg-white py-2.5 pl-10 pr-4 text-sm text-[#141619] placeholder:text-[#9CA3AF] focus:border-[#0F3D33] focus:outline-none focus:ring-2 focus:ring-[#0F3D33]/15"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#F7F5F0] px-4 py-3 text-sm">
              <span className="text-[#525866]">Amount to settle via CliQ</span>
              <span className="font-mono-nums font-bold text-[#0F3D33]">
                {formatJod(totalAmount)}
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F3D33] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#175749] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Submitting Request...</span>
                </>
              ) : (
                <>
                  <span>Submit Ticket Request</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        ) : null}

        {/* STEP 4: CliQ Alias "WISCO" & Mandatory Caution */}
        {step === "cliq" && receipt ? (
          <div className="space-y-5">
            {/* High-visibility CAUTION banner */}
            <div
              role="alert"
              className="rounded-2xl border-2 border-amber-500 bg-[#FFF8EB] p-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-[0.06em] text-amber-950">
                    Caution — Ticket Not Reserved Yet
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-amber-900">
                    Your ticket request has been logged as{" "}
                    <strong>Pending Payment</strong>.{" "}
                    <strong>
                      Your ticket will NOT be reserved unless the full amount of{" "}
                      {formatJod(receipt.totalAmountJod)} is paid through CliQ
                      to alias &ldquo;{receipt.cliqAlias}&rdquo;.
                    </strong>
                  </p>
                </div>
              </div>
            </div>

            {/* CliQ Transfer Details Card */}
            <div className="rounded-2xl border border-[#0F3D33]/20 bg-[#0F3D33] p-5 text-white">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E2C282]">
                CliQ Instant Payment Details
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-white/10 px-4 py-3.5">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.12em] text-[#CFE0DA]">
                    CliQ Alias
                  </div>
                  <div className="font-mono-nums mt-0.5 text-3xl font-bold tracking-[0.18em] text-[#F6EFE0]">
                    {receipt.cliqAlias}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard("alias", receipt.cliqAlias)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#E2C282] px-3.5 py-2 text-xs font-bold text-[#141619] transition-colors hover:bg-[#EDD29C]"
                >
                  {copiedField === "alias" ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Alias</span>
                    </>
                  )}
                </button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/10 p-3.5">
                  <div className="text-[11px] uppercase tracking-[0.1em] text-[#CFE0DA]">
                    Amount to Pay
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="font-mono-nums text-lg font-bold text-white">
                      {formatJod(receipt.totalAmountJod)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard("amount", receipt.totalAmountJod.toFixed(2))
                      }
                      aria-label="Copy amount"
                      className="rounded-md bg-white/15 p-1.5 text-white hover:bg-white/25"
                    >
                      {copiedField === "amount" ? (
                        <Check className="h-3.5 w-3.5 text-[#E2C282]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="rounded-xl bg-white/10 p-3.5">
                  <div className="text-[11px] uppercase tracking-[0.1em] text-[#CFE0DA]">
                    Reference Note
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="font-mono-nums text-base font-bold text-[#E2C282]">
                      {receipt.referenceCode}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard("ref", receipt.referenceCode)
                      }
                      aria-label="Copy reference code"
                      className="rounded-md bg-white/15 p-1.5 text-white hover:bg-white/25"
                    >
                      {copiedField === "ref" ? (
                        <Check className="h-3.5 w-3.5 text-[#E2C282]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <p className="mt-3.5 text-xs leading-relaxed text-[#D2E0DB]">
                Please include reference code{" "}
                <strong className="font-mono-nums text-[#E2C282]">
                  {receipt.referenceCode}
                </strong>{" "}
                in your CliQ transfer memo so our team can approve your ticket
                right away.
              </p>
            </div>

            {/* Attendee Summary */}
            <div className="rounded-xl border border-[#EAE4D7] bg-[#F7F5F0] p-4 text-xs text-[#4A4F57] space-y-1.5">
              <div className="flex justify-between">
                <span>Attendee</span>
                <strong className="text-[#141619]">{receipt.fullName}</strong>
              </div>
              <div className="flex justify-between">
                <span>Position & Company</span>
                <strong className="text-[#141619]">
                  {receipt.jobPosition} · {receipt.companyName}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Event</span>
                <strong className="text-[#141619]">
                  {receipt.event.title} ({formatEventDate(receipt.event.eventDate)})
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Passes</span>
                <strong className="text-[#141619]">
                  {receipt.quantity} pass(es) · Open Admission
                </strong>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Link
                href={`/status?ref=${encodeURIComponent(
                  receipt.referenceCode
                )}&email=${encodeURIComponent(receipt.email)}`}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0F3D33] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#175749]"
              >
                Track Approval Status
              </Link>
              <Link
                href="/"
                className="flex items-center justify-center rounded-xl border border-[#D6CFC2] bg-white px-4 py-2.5 text-sm font-semibold text-[#374151] hover:bg-[#FAF8F3]"
              >
                All Events
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
