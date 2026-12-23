"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Lock } from "lucide-react";
import { PartyEmblem } from "@/components/PartyEmblem";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Invalid credentials.");
      } else {
        router.push("/admin");
        router.refresh();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--c-ink-deep)] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(circle at 25% 20%, color-mix(in srgb, var(--c-brand) 35%, transparent), transparent 50%), radial-gradient(circle at 80% 85%, color-mix(in srgb, var(--c-brand) 85%, transparent), transparent 55%)",
        }}
      />

      <div className="relative w-full max-w-md bg-[var(--c-surface)] border border-[var(--c-brand)]/45 shadow-2xl overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-[var(--c-ink)] via-[var(--c-brand)] to-[var(--c-brand)]" />
        <div className="p-8 sm:p-10">
          <div className="flex flex-col items-center text-center mb-8">
            <PartyEmblem title="United Pakistan emblem" className="w-20 h-20" />
            <h1 className="font-display text-3xl font-semibold text-[var(--c-text)] mt-4">
              United Pakistan
            </h1>
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[var(--c-accent2-deep)] mt-1">
              CMS Administration
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3 bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--c-muted)] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@unitedpakistan.pk"
                className="w-full h-11 px-4 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm text-[var(--c-text)] focus:outline-none focus:border-[var(--c-text)]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--c-muted)] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full h-11 px-4 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm text-[var(--c-text)] focus:outline-none focus:border-[var(--c-text)]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-[0.22em] hover:bg-[var(--c-brand)] transition-colors flex items-center justify-center gap-2 disabled:opacity-60 hover:text-[var(--c-on-brand)]"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Signing In…
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-[var(--c-brand)]" />
                  Sign In
                </>
              )}
            </button>
          </form>

          <div className="mt-7 pt-5 border-t border-[var(--c-paper-alt)] text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--c-muted)] hover:text-[var(--c-text)] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Return to Public Website
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
