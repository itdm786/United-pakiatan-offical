"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { CheckCircle2, X, Loader2 } from "lucide-react";

interface SiteContextValue {
  joinOpen: boolean;
  setJoinOpen: (open: boolean) => void;
  openJoinModal: (title?: string) => void;
}

const SiteContext = createContext<SiteContextValue>({
  joinOpen: false,
  setJoinOpen: () => {},
  openJoinModal: () => {},
});

export function useSite() {
  return useContext(SiteContext);
}

export function SiteProvider({ children }: { children: ReactNode }) {
  const [joinOpen, setJoinOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("Join the Movement");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  const openJoinModal = (title = "Join the Movement") => {
    setModalTitle(title);
    setSubmitted(false);
    setError("");
    setJoinOpen(true);
  };

  const handleClose = () => {
    setJoinOpen(false);
    setTimeout(() => {
      setSubmitted(false);
      setError("");
    }, 200);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/submissions/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Please check your details and try again.");
      } else {
        setSubmitted(true);
        setForm({ name: "", email: "", phone: "", message: "" });
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const words = modalTitle.split(" ");
  const lastWord = words.pop();
  const leadWords = words.join(" ");

  return (
    <SiteContext.Provider value={{ joinOpen, setJoinOpen, openJoinModal }}>
      {children}

      {joinOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--c-ink-deep)]/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="join-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <div className="relative w-full max-w-md bg-[var(--c-surface)] border border-[var(--c-hairline)] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="h-1 w-full bg-gradient-to-r from-[var(--c-ink)] via-[var(--c-brand)] to-[var(--c-brand)]" />
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close"
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center text-[var(--c-muted)] hover:text-[var(--c-text)] hover:bg-[var(--c-paper)] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="p-7 sm:p-8">
              <div className="eyebrow-rule mb-2">United Pakistan</div>
              <h2
                id="join-modal-title"
                className="font-display text-3xl sm:text-4xl font-semibold text-[var(--c-text)] leading-tight"
              >
                {leadWords}{" "}
                <span className="text-[var(--c-accent2-deep)] italic">{lastWord}</span>
              </h2>
              <p className="text-sm text-[var(--c-muted)] mt-2 leading-relaxed">
                Every voice matters. Fill the membership form and become part of the change.
              </p>

              {submitted ? (
                <div className="py-10 text-center">
                  <CheckCircle2 className="w-12 h-12 text-[var(--c-brand)] mx-auto mb-3" />
                  <h3 className="font-display text-3xl font-semibold text-[var(--c-text)]">
                    Thank You!
                  </h3>
                  <p className="text-sm text-[var(--c-muted)] mt-1.5">
                    We&apos;ll be in touch with you soon.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-6 px-6 py-2.5 bg-[var(--c-ink)] text-white text-xs font-semibold uppercase tracking-[0.18em] hover:bg-[var(--c-brand)] transition-colors hover:text-[var(--c-on-brand)]"
                  >
                    Return to Site
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  {error && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
                      {error}
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-muted)] mb-1.5">
                      Full Name <span className="text-[var(--c-brand)]">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Your full name"
                      className="w-full h-11 px-3.5 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm text-[var(--c-text)] focus:outline-none focus:border-[var(--c-text)] transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-muted)] mb-1.5">
                      Email Address <span className="text-[var(--c-brand)]">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@email.com"
                      className="w-full h-11 px-3.5 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm text-[var(--c-text)] focus:outline-none focus:border-[var(--c-text)] transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-muted)] mb-1.5">
                      Phone Number <span className="text-[var(--c-brand)]">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="03XX-XXXXXXX"
                      className="w-full h-11 px-3.5 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm text-[var(--c-text)] focus:outline-none focus:border-[var(--c-text)] transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-muted)] mb-1.5">
                      Message <span className="opacity-60 normal-case font-normal">(optional)</span>
                    </label>
                    <textarea
                      rows={3}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Why are you joining United Pakistan?"
                      className="w-full p-3.5 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm text-[var(--c-text)] focus:outline-none focus:border-[var(--c-text)] transition-colors resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-[0.2em] hover:bg-[var(--c-brand)] border border-[var(--c-text)] transition-colors flex items-center justify-center gap-2 disabled:opacity-60 hover:text-[var(--c-on-brand)]"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Submitting…
                      </>
                    ) : (
                      "Submit Application"
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </SiteContext.Provider>
  );
}
