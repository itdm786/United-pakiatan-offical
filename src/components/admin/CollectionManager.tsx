"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  Image as ImageIcon,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { CollectionConfig, FieldDef } from "@/lib/admin-schemas";
import { hasPermission } from "@/lib/rbac";
import { MediaPickerModal } from "./MediaLibraryModal";

type Row = Record<string, unknown> & { id: number };

export function CollectionManager({
  config,
  userRole,
}: {
  config: CollectionConfig;
  userRole: string;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [jsonDrafts, setJsonDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [pickerField, setPickerField] = useState<string | null>(null);

  const canCreate = config.allowCreate && hasPermission(userRole, config.resource, "create");
  const canEdit = config.allowEdit && hasPermission(userRole, config.resource, "update");
  const canDelete = config.allowDelete && hasPermission(userRole, config.resource, "delete");
  const canPublish = hasPermission(userRole, config.resource, "publish");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const load = useCallback(async (overrideStatus?: string) => {
    setLoading(true);
    setError("");
    try {
      const st = overrideStatus ?? statusFilter;
      const qs = st !== "all" ? `?status=${st}` : "";
      const res = await fetch(`/api/admin/collection/${config.resource}${qs}`);
      const json = await res.json();
      if (!res.ok) setError(json.error || "Failed to load records");
      else setRows(json.data || []);
    } catch {
      setError("Network error while loading data.");
    } finally {
      setLoading(false);
    }
  }, [config.resource, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    const qs = statusFilter !== "all" ? `?status=${statusFilter}` : "";
    fetch(`/api/admin/collection/${config.resource}${qs}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (cancelled) return;
        if (!ok) setError(json.error || "Failed to load records");
        else setRows(json.data || []);
      })
      .catch(() => {
        if (!cancelled) setError("Network error while loading data.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [config.resource, statusFilter]);

  const openCreate = () => {
    const init: Record<string, unknown> = {};
    const jDrafts: Record<string, string> = {};
    for (const f of config.fields) {
      if (f.name === "status" && !canPublish) {
        init[f.name] = "draft";
      } else if (f.defaultValue !== undefined) {
        init[f.name] = f.defaultValue;
      } else if (f.type === "boolean") {
        init[f.name] = false;
      } else if (f.type === "number") {
        init[f.name] = 0;
      } else if (f.type === "string_list" || f.type === "policy_list" || f.type === "kpi_list") {
        init[f.name] = [];
      } else if (f.type === "json") {
        init[f.name] = {};
        jDrafts[f.name] = "{}";
      } else {
        init[f.name] = "";
      }
    }
    setForm(init);
    setJsonDrafts(jDrafts);
    setError("");
    setEditing("new");
  };

  const openEdit = (row: Row) => {
    const init: Record<string, unknown> = { ...row, ...(config.toForm ? config.toForm(row) : {}) };
    const jDrafts: Record<string, string> = {};
    for (const f of config.fields) {
      if (f.type === "json") {
        jDrafts[f.name] = JSON.stringify(row[f.name] ?? {}, null, 2);
      }
      if (f.type === "string_list" || f.type === "policy_list" || f.type === "kpi_list") {
        init[f.name] = Array.isArray(row[f.name]) ? row[f.name] : [];
      }
    }
    setForm(init);
    setJsonDrafts(jDrafts);
    setError("");
    setEditing(row);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const payload: Record<string, unknown> = {};
    for (const f of config.fields) {
      if (editing !== "new" && f.readOnlyOnEdit) continue;
      if (f.type === "json") {
        try {
          payload[f.name] = JSON.parse(jsonDrafts[f.name] || "{}");
        } catch {
          setError(`Invalid JSON in "${f.label}". Please check syntax.`);
          return;
        }
      } else if (f.type === "number") {
        payload[f.name] = Number(form[f.name] ?? 0);
      } else {
        payload[f.name] = form[f.name];
      }
    }

    setSaving(true);
    try {
      const isNew = editing === "new";
      const url = isNew
        ? `/api/admin/collection/${config.resource}`
        : `/api/admin/collection/${config.resource}/${(editing as Row).id}`;
      const res = await fetch(url, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Save failed");
      } else {
        setEditing(null);
        await load();
        showToast(isNew ? "Created and saved to database." : "Changes saved and reflected live.");
      }
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (row: Row) => {
    if (!canPublish) return;
    const next = row.status === "published" ? "draft" : "published";
    const res = await fetch(`/api/admin/collection/${config.resource}/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, status: next } : r)));
      showToast(next === "published" ? "Published live." : "Moved to draft.");
    }
  };

  const handleDelete = async (row: Row) => {
    if (!canDelete) return;
    if (!confirm("Delete this record permanently?")) return;
    const res = await fetch(`/api/admin/collection/${config.resource}/${row.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      showToast("Record deleted.");
    } else {
      const json = await res.json();
      setError(json.error || "Delete failed");
    }
  };

  const filtered = rows.filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return Object.values(r).some((v) =>
      typeof v === "string" ? v.toLowerCase().includes(q) : typeof v === "number" ? String(v).includes(q) : false
    );
  });

  const renderCell = (row: Row, key: string, type = "text") => {
    const val = row[key];
    if (type === "image") {
      const src = String(val || "");
      return src ? (
        <img src={src} alt="" className="w-11 h-11 object-cover border border-[var(--c-hairline)] bg-[var(--c-paper-alt)]" />
      ) : (
        <div className="w-11 h-11 bg-[var(--c-paper-alt)] border border-[var(--c-hairline)] flex items-center justify-center text-[var(--c-muted)]">
          <ImageIcon className="w-4 h-4" />
        </div>
      );
    }
    if (type === "status") {
      const pub = val === "published";
      return (
        <button
          type="button"
          disabled={!canPublish}
          onClick={() => togglePublish(row)}
          title={canPublish ? "Click to toggle publish status" : "Publishing requires Editor or Super Admin role"}
          className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border transition-colors ${
            pub
              ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
              : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
          } disabled:cursor-default`}
        >
          {pub ? "Published" : "Draft"}
        </button>
      );
    }
    if (type === "boolean") {
      return (
        <span
          className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
            val ? "bg-[var(--c-ink)]/10 text-[var(--c-text)]" : "bg-[var(--c-paper-alt)] text-[var(--c-muted)]"
          }`}
        >
          {val ? "Yes" : "No"}
        </span>
      );
    }
    if (type === "badge") {
      return (
        <span className="inline-block px-2.5 py-0.5 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-[10px] font-bold uppercase tracking-wider text-[var(--c-accent2-deep)] whitespace-nowrap">
          {String(val ?? "")}
        </span>
      );
    }
    if (type === "date") {
      return (
        <span className="text-xs text-[var(--c-muted)] whitespace-nowrap">
          {val ? new Date(String(val)).toLocaleDateString() : "—"}
        </span>
      );
    }
    if (type === "truncate") {
      return (
        <span className="block max-w-xs truncate text-[var(--c-muted)]" title={String(val ?? "")}>
          {String(val ?? "")}
        </span>
      );
    }
    return <span className="font-medium text-[var(--c-text)]">{String(val ?? "")}</span>;
  };

  const renderField = (f: FieldDef) => {
    const readOnly = editing !== "new" && Boolean(f.readOnlyOnEdit);
    const val = form[f.name];

    if (f.type === "boolean") {
      return (
        <label className="inline-flex items-center gap-3 cursor-pointer py-1">
          <input
            type="checkbox"
            disabled={readOnly}
            checked={Boolean(val)}
            onChange={(e) => setForm({ ...form, [f.name]: e.target.checked })}
            className="w-4 h-4 accent-[var(--c-ink)]"
          />
          <span className="text-sm text-[var(--c-text)]">{f.label}</span>
        </label>
      );
    }

    if (f.type === "select") {
      return (
        <select
          disabled={readOnly}
          required={f.required}
          value={String(val ?? "")}
          onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
          className="w-full h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm focus:outline-none focus:border-[var(--c-text)] disabled:opacity-60"
        >
          {(f.options || []).map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              disabled={f.name === "status" && opt.value === "published" && !canPublish}
            >
              {opt.label}
            </option>
          ))}
        </select>
      );
    }

    if (f.type === "textarea" || f.type === "longtext") {
      return (
        <textarea
          rows={f.type === "longtext" ? 7 : 3}
          disabled={readOnly}
          required={f.required}
          placeholder={f.placeholder}
          value={String(val ?? "")}
          onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
          className="w-full p-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm focus:outline-none focus:border-[var(--c-text)] disabled:opacity-60 resize-y"
        />
      );
    }

    if (f.type === "json") {
      return (
        <textarea
          rows={10}
          value={jsonDrafts[f.name] ?? "{}"}
          onChange={(e) => setJsonDrafts({ ...jsonDrafts, [f.name]: e.target.value })}
          className="w-full p-3 bg-[var(--c-ink-deep)] text-[var(--c-accent2-light)] font-mono text-xs border border-[var(--c-text)] focus:outline-none resize-y"
        />
      );
    }

    if (f.type === "image") {
      const url = String(val ?? "");
      return (
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="/images/... or /api/uploads/..."
              value={url}
              onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
              className="flex-1 h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm focus:outline-none focus:border-[var(--c-text)]"
            />
            <button
              type="button"
              onClick={() => setPickerField(f.name)}
              className="px-4 h-10 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-wider hover:bg-[var(--c-brand)] shrink-0 hover:text-[var(--c-on-brand)]"
            >
              Browse / Upload
            </button>
          </div>
          {url && !url.endsWith(".pdf") && (
            <img src={url} alt="" className="h-24 w-auto object-cover border border-[var(--c-hairline)]" />
          )}
        </div>
      );
    }

    if (f.type === "color") {
      return (
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={String(val || "#0B0B0B")}
            onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
            className="w-10 h-10 border border-[var(--c-hairline)] cursor-pointer"
          />
          <input
            type="text"
            value={String(val || "#0B0B0B")}
            onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
            className="h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm w-36"
          />
        </div>
      );
    }

    if (f.type === "string_list") {
      const list = Array.isArray(val) ? (val as string[]) : [];
      return (
        <div className="space-y-2">
          {list.map((item, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                type="text"
                value={item}
                onChange={(e) => {
                  const next = [...list];
                  next[idx] = e.target.value;
                  setForm({ ...form, [f.name]: next });
                }}
                className="flex-1 h-9 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm"
              />
              <button
                type="button"
                onClick={() => setForm({ ...form, [f.name]: list.filter((_, i) => i !== idx) })}
                className="px-2.5 border border-[var(--c-hairline)] text-[var(--c-muted)] hover:text-red-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setForm({ ...form, [f.name]: [...list, ""] })}
            className="text-xs font-bold uppercase tracking-wider text-[var(--c-text)] hover:text-[var(--c-accent2-deep)] inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Item
          </button>
        </div>
      );
    }

    if (f.type === "policy_list") {
      const list = Array.isArray(val) ? (val as Array<{ title: string; detail: string }>) : [];
      return (
        <div className="space-y-3">
          {list.map((item, idx) => (
            <div key={idx} className="p-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Policy title"
                  value={item.title}
                  onChange={(e) => {
                    const next = [...list];
                    next[idx] = { ...item, title: e.target.value };
                    setForm({ ...form, [f.name]: next });
                  }}
                  className="flex-1 h-9 px-3 bg-[var(--c-surface)] border border-[var(--c-hairline)] text-sm font-semibold"
                />
                <button
                  type="button"
                  onClick={() => setForm({ ...form, [f.name]: list.filter((_, i) => i !== idx) })}
                  className="px-2 text-[var(--c-muted)] hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={2}
                placeholder="Policy detail"
                value={item.detail}
                onChange={(e) => {
                  const next = [...list];
                  next[idx] = { ...item, detail: e.target.value };
                  setForm({ ...form, [f.name]: next });
                }}
                className="w-full p-2.5 bg-[var(--c-surface)] border border-[var(--c-hairline)] text-sm"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => setForm({ ...form, [f.name]: [...list, { title: "", detail: "" }] })}
            className="text-xs font-bold uppercase tracking-wider text-[var(--c-text)] hover:text-[var(--c-accent2-deep)] inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Policy
          </button>
        </div>
      );
    }

    if (f.type === "kpi_list") {
      const list = Array.isArray(val) ? (val as Array<{ label: string; current: string; target: string }>) : [];
      return (
        <div className="space-y-2">
          {list.map((item, idx) => (
            <div key={idx} className="grid grid-cols-[1fr_90px_90px_32px] gap-2">
              <input
                type="text"
                placeholder="KPI label"
                value={item.label}
                onChange={(e) => {
                  const next = [...list];
                  next[idx] = { ...item, label: e.target.value };
                  setForm({ ...form, [f.name]: next });
                }}
                className="h-9 px-2.5 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-xs"
              />
              <input
                type="text"
                placeholder="Current"
                value={item.current}
                onChange={(e) => {
                  const next = [...list];
                  next[idx] = { ...item, current: e.target.value };
                  setForm({ ...form, [f.name]: next });
                }}
                className="h-9 px-2.5 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-xs"
              />
              <input
                type="text"
                placeholder="Target"
                value={item.target}
                onChange={(e) => {
                  const next = [...list];
                  next[idx] = { ...item, target: e.target.value };
                  setForm({ ...form, [f.name]: next });
                }}
                className="h-9 px-2.5 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-xs"
              />
              <button
                type="button"
                onClick={() => setForm({ ...form, [f.name]: list.filter((_, i) => i !== idx) })}
                className="text-[var(--c-muted)] hover:text-red-700 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setForm({ ...form, [f.name]: [...list, { label: "", current: "0", target: "100" }] })}
            className="text-xs font-bold uppercase tracking-wider text-[var(--c-text)] hover:text-[var(--c-accent2-deep)] inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add KPI
          </button>
        </div>
      );
    }

    return (
      <input
        type={f.type === "number" ? "number" : "text"}
        disabled={readOnly}
        required={f.required}
        placeholder={f.placeholder}
        value={String(val ?? "")}
        onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
        className="w-full h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm focus:outline-none focus:border-[var(--c-text)] disabled:opacity-60"
      />
    );
  };

  return (
    <div>
      {toast && (
        <div className="fixed bottom-5 right-5 z-[130] px-5 py-3 bg-[var(--c-ink)] text-white border border-[var(--c-brand)] shadow-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[var(--c-brand)]" />
          {toast}
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--c-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${config.title.toLowerCase()}...`}
              className="h-10 pl-9 pr-3 bg-[var(--c-surface)] border border-[var(--c-hairline)] text-sm w-64 focus:outline-none focus:border-[var(--c-text)]"
            />
          </div>
          {config.hasStatus && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 px-3 bg-[var(--c-surface)] border border-[var(--c-hairline)] text-xs font-semibold text-[var(--c-text)]"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published Only</option>
              <option value="draft">Drafts Only</option>
            </select>
          )}
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-[0.18em] hover:bg-[var(--c-brand)] transition-colors shrink-0 hover:text-[var(--c-on-brand)]"
          >
            <Plus className="w-4 h-4 text-[var(--c-brand)]" />
            Add New
          </button>
        )}
      </div>

      {error && !editing && (
        <div className="mb-4 p-3.5 bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
          {error}
        </div>
      )}

      {/* Data Table */}
      <div className="bg-[var(--c-surface)] border border-[var(--c-hairline)] overflow-hidden shadow-[0_4px_20px_rgba(11,11,11,0.03)]">
        {loading ? (
          <div className="py-16 text-center text-sm text-[var(--c-muted)] flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading records...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-sm text-[var(--c-muted)]">
            No records match your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--c-paper)] text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--c-muted)] border-b border-[var(--c-hairline)]">
                <tr>
                  {config.columns.map((col) => (
                    <th key={col.key} className="px-4 py-3 whitespace-nowrap">
                      {col.label}
                    </th>
                  ))}
                  {(canEdit || canDelete) && (
                    <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--c-paper-alt)]">
                {filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-[var(--c-paper)]/60 transition-colors">
                    {config.columns.map((col) => (
                      <td key={col.key} className="px-4 py-3 align-middle">
                        {renderCell(row, col.key, col.type)}
                      </td>
                    ))}
                    {(canEdit || canDelete) && (
                      <td className="px-4 py-3 text-right align-middle whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEdit(row)}
                              className="p-2 text-[var(--c-text)] hover:bg-[var(--c-ink)] hover:text-white transition-colors"
                              title="Edit"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(row)}
                              className="p-2 text-[var(--c-muted)] hover:bg-red-700 hover:text-white transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit / Create Slide-Over Drawer */}
      {editing && (
        <div
          className="fixed inset-0 z-[100] bg-[var(--c-ink-deep)]/65 backdrop-blur-xs flex justify-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditing(null);
          }}
        >
          <div className="w-full max-w-2xl bg-[var(--c-surface)] h-full flex flex-col shadow-2xl border-l border-[var(--c-hairline)]">
            <div className="px-6 py-5 border-b border-[var(--c-hairline)] bg-[var(--c-ink)] text-white flex items-center justify-between shrink-0">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--c-accent2-light)]">
                  {config.title}
                </div>
                <h3 className="font-display text-2xl font-semibold mt-0.5">
                  {editing === "new" ? "Create New Record" : `Edit Record #${editing.id}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-2 text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
                    {error}
                  </div>
                )}

                {config.fields.map((f) => (
                  <div key={f.name}>
                    {f.type !== "boolean" && (
                      <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-muted)] mb-1.5">
                        {f.label} {f.required && <span className="text-[var(--c-brand)]">*</span>}
                      </label>
                    )}
                    {renderField(f)}
                    {f.helper && (
                      <p className="text-[11px] text-[var(--c-muted)]/80 mt-1">{f.helper}</p>
                    )}
                  </div>
                ))}
              </div>

              <div className="px-6 py-4 border-t border-[var(--c-hairline)] bg-[var(--c-paper)] flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-5 py-2.5 border border-[var(--c-hairline)] bg-[var(--c-surface)] text-xs font-bold uppercase tracking-[0.16em] text-[var(--c-muted)] hover:text-[var(--c-text)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-[0.18em] hover:bg-[var(--c-brand)] disabled:opacity-60 inline-flex items-center gap-2 hover:text-[var(--c-on-brand)]"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {saving ? "Saving..." : "Save to Database"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={pickerField !== null}
        onClose={() => setPickerField(null)}
        onSelect={(url) => {
          if (pickerField) setForm((prev) => ({ ...prev, [pickerField]: url }));
        }}
      />
    </div>
  );
}
