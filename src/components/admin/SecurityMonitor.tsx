"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, AlertTriangle, Ban, RefreshCw, ShieldCheck } from "lucide-react";

type SecurityEvent = {
  id: number;
  eventType: string;
  ipAddress: string;
  email: string | null;
  details: Record<string, unknown>;
  createdAt: string;
};
type IpBlock = {
  id: number;
  ipAddress: string;
  reason: string;
  blockedUntil: string;
  createdAt: string;
};

export function SecurityMonitor() {
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [blockedIps, setBlockedIps] = useState<IpBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/security/events", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load security activity.");
      setEvents(Array.isArray(data.events) ? data.events : []);
      setBlockedIps(Array.isArray(data.blockedIps) ? data.blockedIps : []);
      setError("");
      setLastUpdated(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Security monitoring is unavailable.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 10000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const failed = events.filter((event) => event.eventType === "admin_login_failed").length;
  const blocks = blockedIps.length;

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--c-muted)]"><Activity className="w-4 h-4"/> Events (latest 100)</div>
          <div className="font-display text-4xl mt-2">{events.length}</div>
        </div>
        <div className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--c-muted)]"><AlertTriangle className="w-4 h-4"/> Failed admin logins</div>
          <div className="font-display text-4xl mt-2">{failed}</div>
        </div>
        <div className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--c-muted)]"><Ban className="w-4 h-4"/> Active IP blocks</div>
          <div className="font-display text-4xl mt-2">{blocks}</div>
        </div>
      </div>

      <div className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-2xl font-semibold">Live Security Activity</h2>
            <p className="text-xs text-[var(--c-muted)] mt-1">Automatically refreshes every 10 seconds. This panel displays events recorded by the application.</p>
          </div>
          <button type="button" onClick={() => void refresh()} className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--c-hairline)] text-xs font-bold uppercase tracking-wider"><RefreshCw className="w-4 h-4"/> Refresh</button>
        </div>
        {lastUpdated && <p className="text-[11px] text-[var(--c-muted)] mb-3">Last checked: {lastUpdated.toLocaleTimeString()}</p>}
        {error && <div role="alert" className="p-3 mb-3 bg-red-50 border border-red-200 text-red-800 text-xs">{error}</div>}
        {loading ? <p className="text-sm text-[var(--c-muted)]">Loading security events...</p> : events.length === 0 ? <div className="py-8 text-center text-sm text-[var(--c-muted)]"><ShieldCheck className="w-7 h-7 mx-auto mb-2"/>No security events have been recorded yet.</div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead><tr className="border-b border-[var(--c-hairline)] text-[var(--c-muted)] uppercase tracking-wider"><th className="py-3 pr-4">Event</th><th className="py-3 pr-4">IP Address</th><th className="py-3 pr-4">Account</th><th className="py-3">Time</th></tr></thead>
              <tbody>{events.map((event) => <tr key={event.id} className="border-b border-[var(--c-hairline)]/60"><td className="py-3 pr-4 font-semibold">{event.eventType.replaceAll("_", " ")}</td><td className="py-3 pr-4 font-mono">{event.ipAddress}</td><td className="py-3 pr-4">{event.email || "—"}</td><td className="py-3 whitespace-nowrap">{new Date(event.createdAt).toLocaleString()}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-5 sm:p-6">
        <h2 className="font-display text-2xl font-semibold mb-4">Automatically Blocked IPs</h2>
        {blockedIps.length === 0 ? <p className="text-sm text-[var(--c-muted)]">No active IP blocks.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-[var(--c-hairline)] text-[var(--c-muted)] uppercase tracking-wider"><th className="py-3 pr-4">IP Address</th><th className="py-3 pr-4">Reason</th><th className="py-3">Blocked until</th></tr></thead><tbody>{blockedIps.map((block) => <tr key={block.id} className="border-b border-[var(--c-hairline)]/60"><td className="py-3 pr-4 font-mono">{block.ipAddress}</td><td className="py-3 pr-4">{block.reason}</td><td className="py-3 whitespace-nowrap">{new Date(block.blockedUntil).toLocaleString()}</td></tr>)}</tbody></table></div>}
      </div>
    </div>
  );
}
