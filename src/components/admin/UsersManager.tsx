"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Shield, Trash2, X } from "lucide-react";

interface AdminAccount {
  id: number;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  lastLoginAt: string | null;
}

const ROLE_DESC = [
  { role: "super_admin", label: "Super Admin", access: "Full control: all content, publishing, deletions, settings, SEO, media, and admin users." },
  { role: "editor", label: "Editor", access: "Create, edit, publish, and delete all website content, media, and inbox submissions." },
  { role: "author", label: "Author", access: "Create and edit drafts for News, Columns, Books, United Times, Events, and upload media. Cannot publish directly." },
  { role: "viewer", label: "Viewer", access: "Read-only visibility across dashboard KPIs and published/draft records." },
];

export function UsersManager({ currentUserRole, currentUserId }: { currentUserRole: string; currentUserId: number }) {
  const canManage = currentUserRole === "super_admin";
  const [users, setUsers] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "editor" });

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      const json = await res.json();
      if (res.ok) setUsers(json.data || []);
      else setError(json.error || "Unable to load admin users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/users")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (cancelled) return;
        if (ok) setUsers(json.data || []);
        else setError(json.error || "Unable to load admin users");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to create user");
      } else {
        setModalOpen(false);
        setForm({ name: "", email: "", password: "", role: "editor" });
        load();
      }
    } finally {
      setSaving(false);
    }
  };

  const updateUser = async (id: number, patch: Record<string, unknown>) => {
    setError("");
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const json = await res.json();
    if (!res.ok) setError(json.error || "Update failed");
    else load();
  };

  const deleteUser = async (id: number) => {
    if (!confirm("Delete this admin account permanently?")) return;
    const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
    if (res.ok) load();
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
          {error}
        </div>
      )}

      <div className="bg-[var(--c-surface)] border border-[var(--c-hairline)] overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--c-paper-alt)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[var(--c-text)]">
            <Shield className="w-4 h-4 text-[var(--c-brand)]" />
            Admin Accounts ({users.length})
          </div>
          {canManage && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-[0.16em] hover:bg-[var(--c-brand)] hover:text-[var(--c-on-brand)]"
            >
              <Plus className="w-3.5 h-3.5 text-[var(--c-brand)]" />
              Add Admin
            </button>
          )}
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-[var(--c-muted)]">
            <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> Loading...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--c-paper)] text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--c-muted)] border-b border-[var(--c-hairline)]">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Last Login</th>
                  {canManage && <th className="px-5 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--c-paper-alt)]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[var(--c-paper)]/50">
                    <td className="px-5 py-3.5 font-semibold text-[var(--c-text)]">{u.name}</td>
                    <td className="px-5 py-3.5 text-[var(--c-muted)]">{u.email}</td>
                    <td className="px-5 py-3.5">
                      {canManage && u.id !== currentUserId ? (
                        <select
                          value={u.role}
                          onChange={(e) => updateUser(u.id, { role: e.target.value })}
                          className="h-8 px-2 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-xs font-semibold text-[var(--c-text)]"
                        >
                          <option value="super_admin">Super Admin</option>
                          <option value="editor">Editor</option>
                          <option value="author">Author</option>
                          <option value="viewer">Viewer</option>
                        </select>
                      ) : (
                        <span className="px-2.5 py-1 bg-[var(--c-ink)]/10 text-[var(--c-text)] text-[10px] font-bold uppercase tracking-wider">
                          {u.role.replace("_", " ")}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        disabled={!canManage || u.id === currentUserId}
                        onClick={() => updateUser(u.id, { isActive: !u.isActive })}
                        className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                          u.isActive
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-red-50 text-red-800 border border-red-200"
                        } disabled:cursor-default`}
                      >
                        {u.isActive ? "Active" : "Disabled"}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[var(--c-muted)]">
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : "Never"}
                    </td>
                    {canManage && (
                      <td className="px-5 py-3.5 text-right">
                        {u.id !== currentUserId && (
                          <button
                            type="button"
                            onClick={() => deleteUser(u.id)}
                            className="p-1.5 text-[var(--c-muted)] hover:text-red-700"
                            title="Delete user"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* RBAC Matrix Reference */}
      <div className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-6">
        <h3 className="font-display text-2xl font-semibold text-[var(--c-text)] mb-4">
          Role-Based Permissions Matrix
        </h3>
        <div className="grid sm:grid-cols-2 gap-4">
          {ROLE_DESC.map((r) => (
            <div key={r.role} className="p-4 bg-[var(--c-paper)] border border-[var(--c-hairline)]">
              <div className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--c-accent2-deep)]">
                {r.label}
              </div>
              <p className="text-xs text-[var(--c-muted)] mt-1.5 leading-relaxed">{r.access}</p>
            </div>
          ))}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[110] bg-[var(--c-ink-deep)]/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[var(--c-surface)] border border-[var(--c-hairline)] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-2xl font-semibold text-[var(--c-text)]">
                Create Admin Account
              </h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5 text-[var(--c-muted)]" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--c-muted)] mb-1">
                  Full Name
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--c-muted)] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--c-muted)] mb-1">
                  Password (min. 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--c-muted)] mb-1">
                  Role
                </label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm"
                >
                  <option value="editor">Editor</option>
                  <option value="author">Author</option>
                  <option value="viewer">Viewer</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-[0.2em] hover:bg-[var(--c-brand)] disabled:opacity-60 hover:text-[var(--c-on-brand)]"
              >
                {saving ? "Creating..." : "Create Account"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
