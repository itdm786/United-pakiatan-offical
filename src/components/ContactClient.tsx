"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";

export function ContactClient({
  initialSubject = "",
  labels,
}: {
  initialSubject?: string;
  labels: { formTitle: string; formSubtitle: string; thanks: string; thanksDesc: string };
}) {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    subject: initialSubject,
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/submissions/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send message. Please check all fields.");
      } else {
        setSubmitted(true);
        setForm({ name: "", phone: "", email: "", subject: "", message: "" });
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-8 sm:p-10 shadow-[0_8px_30px_rgba(11,11,11,0.04)]">
      <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--c-text)]">
        {labels.formTitle}
      </h2>
      <p className="mt-2 text-sm text-[var(--c-muted)]">{labels.formSubtitle}</p>

      {submitted ? (
        <div className="py-14 text-center">
          <CheckCircle2 className="w-12 h-12 text-[var(--c-brand)] mx-auto mb-3" />
          <h3 className="font-display text-3xl font-semibold text-[var(--c-text)]">
            {labels.thanks}
          </h3>
          <p className="text-sm text-[var(--c-muted)] mt-2">{labels.thanksDesc}</p>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="mt-6 px-6 py-3 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-[0.2em] hover:bg-[var(--c-brand)] transition-colors hover:text-[var(--c-on-brand)]"
          >
            Send Another Message
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          {error && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--c-muted)] mb-1.5">
                Full Name <span className="text-[var(--c-brand)]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your full name"
                className="w-full h-11 px-4 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm text-[var(--c-text)] focus:outline-none focus:border-[var(--c-text)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--c-muted)] mb-1.5">
                Phone Number
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="03XX-XXXXXXX"
                className="w-full h-11 px-4 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm text-[var(--c-text)] focus:outline-none focus:border-[var(--c-text)]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--c-muted)] mb-1.5">
                Email Address <span className="text-[var(--c-brand)]">*</span>
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@email.com"
                className="w-full h-11 px-4 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm text-[var(--c-text)] focus:outline-none focus:border-[var(--c-text)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--c-muted)] mb-1.5">
                Subject <span className="text-[var(--c-brand)]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="What's this about?"
                className="w-full h-11 px-4 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm text-[var(--c-text)] focus:outline-none focus:border-[var(--c-text)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--c-muted)] mb-1.5">
              Message <span className="text-[var(--c-brand)]">*</span>
            </label>
            <textarea
              required
              rows={5}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Tell us what's on your mind…"
              className="w-full p-4 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm text-[var(--c-text)] focus:outline-none focus:border-[var(--c-text)] resize-y"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-[0.22em] hover:bg-[var(--c-brand)] transition-colors disabled:opacity-60 hover:text-[var(--c-on-brand)]"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Sending…
              </>
            ) : (
              <>
                <Send className="w-4 h-4 text-[var(--c-brand)]" />
                Send Message
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
