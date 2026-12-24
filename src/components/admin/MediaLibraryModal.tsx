"use client";

import { useEffect, useState } from "react";
import { Check, CheckCircle2, Copy, FileText, Loader2, Trash2, Upload, X } from "lucide-react";

export interface MediaAsset {
  id: number;
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  altText: string;
  folder: string;
  createdAt: string;
}

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function MediaLibraryView({
  onSelect,
  canUpload = true,
  canDelete = true,
}: {
  onSelect?: (url: string) => void;
  canUpload?: boolean;
  canDelete?: boolean;
}) {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/media")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!cancelled && ok) setAssets(json.data || []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setSuccess("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "uploads");
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Upload failed");
      } else {
        setAssets((prev) => [json.data, ...prev]);
        setSuccess(`${file.name} uploaded successfully. Select it to use it as your logo or favicon, then save changes.`);
      }
    } catch {
      setError("Network error while uploading.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Remove this asset from the media library?")) return;
    const res = await fetch(`/api/admin/collection/media_assets/${id}`, { method: "DELETE" });
    if (res.ok) setAssets((prev) => prev.filter((a) => a.id !== id));
  };

  const copyUrl = (asset: MediaAsset) => {
    navigator.clipboard.writeText(asset.url);
    setCopiedId(asset.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const filtered = assets.filter(
    (a) =>
      a.originalName.toLowerCase().includes(search.toLowerCase()) ||
      a.altText.toLowerCase().includes(search.toLowerCase()) ||
      a.folder.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search files by name or folder..."
          className="h-10 px-3.5 bg-[var(--c-surface)] border border-[var(--c-hairline)] text-sm w-full sm:w-72 focus:outline-none focus:border-[var(--c-text)]"
        />
        {canUpload && (
          <label className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-[0.18em] hover:bg-[var(--c-brand)] cursor-pointer transition-colors shrink-0 hover:text-[var(--c-on-brand)]">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 text-[var(--c-brand)]" />}
            {uploading ? "Uploading..." : "Upload File"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/x-icon,image/vnd.microsoft.icon,application/pdf"
              onChange={handleUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-800 text-xs font-semibold flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-sm text-[var(--c-muted)] flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading media library...
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filtered.map((asset) => {
            const isPdf = asset.mimeType === "application/pdf";
            return (
              <div
                key={asset.id}
                className="group bg-[var(--c-surface)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] overflow-hidden flex flex-col"
              >
                <div
                  className={`aspect-square bg-[var(--c-paper-alt)] relative overflow-hidden flex items-center justify-center ${onSelect ? "cursor-pointer" : ""}`}
                  onClick={() => onSelect?.(asset.url)}
                >
                  {isPdf ? (
                    <div className="text-center p-4">
                      <FileText className="w-10 h-10 text-[var(--c-text)] mx-auto" />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--c-accent2-deep)] mt-2 block">
                        PDF
                      </span>
                    </div>
                  ) : (
                    <img
                      src={asset.url}
                      alt={asset.altText || asset.originalName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )}
                  {onSelect && (
                    <div className="absolute inset-0 bg-[var(--c-ink)]/65 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="px-3 py-1.5 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-[10px] font-extrabold uppercase tracking-wider">
                        Select
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-2.5 text-[11px] flex-1 flex flex-col justify-between">
                  <div className="font-semibold text-[var(--c-text)] truncate" title={asset.originalName}>
                    {asset.originalName}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-[var(--c-muted)]">
                    <span>{formatBytes(asset.sizeBytes)}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => copyUrl(asset)}
                        title="Copy URL"
                        className="p-1 hover:text-[var(--c-text)]"
                      >
                        {copiedId === asset.id ? (
                          <Check className="w-3.5 h-3.5 text-[var(--c-brand)]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {canDelete && !onSelect && (
                        <button
                          type="button"
                          onClick={() => handleDelete(asset.id)}
                          title="Delete"
                          className="p-1 hover:text-red-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function MediaPickerModal({
  open,
  onClose,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[120] bg-[var(--c-ink-deep)]/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl bg-[var(--c-paper)] border border-[var(--c-hairline)] shadow-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 bg-[var(--c-surface)] border-b border-[var(--c-hairline)] flex items-center justify-between">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[var(--c-text)]">
              Select or Upload Media
            </h3>
            <p className="text-xs text-[var(--c-muted)]">
              Click any image or PDF to attach it, or upload a new file.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[var(--c-muted)] hover:text-[var(--c-text)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">
          <MediaLibraryView
            onSelect={(url) => {
              onSelect(url);
              onClose();
            }}
            canDelete={false}
          />
        </div>
      </div>
    </div>
  );
}
