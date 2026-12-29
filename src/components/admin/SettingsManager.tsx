"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Save, Upload, Trash2 } from "lucide-react";
import { MediaPickerModal } from "./MediaLibraryModal";

type SettingsMap = Record<string, Record<string, string>>;

export function SettingsManager({ canEdit }: { canEdit: boolean }) {
  const [settings, setSettings] = useState<SettingsMap>({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pickerField, setPickerField] = useState<{ group: string; name: string } | null>(null);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((json) => {
        if (json.data) setSettings(json.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const updateField = (group: string, field: string, value: string) => {
    setSettings((prev) => ({
      ...prev,
      [group]: { ...(prev[group] || {}), [field]: value },
    }));
  };

  const saveGroup = async (key: string) => {
    setError("");
    setSavingKey(key);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value: settings[key] || {} }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to save settings");
      } else {
        setSavedKey(key);
        setTimeout(() => setSavedKey(null), 2200);
      }
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSavingKey(null);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-sm text-[var(--c-muted)]">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading settings...
      </div>
    );
  }

  const sections: Array<{
    key: string;
    title: string;
    subtitle: string;
    fields: Array<{ name: string; label: string; textarea?: boolean; options?: Array<{ value: string; label: string }> }>;
  }> = [
    {
      key: "brand",
      title: "Branding — Logo & Favicon",
      subtitle: "Change or remove the logo shown in the website header and browser tab icon. The same uploaded logo can be used as the site preloader.",
      fields: [
        { name: "logoUrl", label: "Website Logo URL" },
        { name: "faviconUrl", label: "Favicon URL" },\n        { name: "preloaderEnabled", label: "Use Website Logo as Preloader", options: [{ value: "true", label: "Enabled — show logo preloader" }, { value: "false", label: "Disabled — no preloader" }] },
      ],
    },
    {
      key: "contact",
      title: "Contact Information",
      subtitle: "Displayed on the Contact page and site-wide Footer.",
      fields: [
        { name: "email", label: "Email Address" },
        { name: "phone", label: "Phone Number" },
        { name: "address", label: "Head Office Full Address" },
        { name: "locationShort", label: "Footer Short Location" },
        { name: "officeHours", label: "Office Hours" },
      ],
    },
    {
      key: "footer",
      title: "Footer Content",
      subtitle: "Brand summary, copyright notice, and bottom tagline.",
      fields: [
        { name: "brand", label: "Brand Name" },
        { name: "description", label: "Footer Description", textarea: true },
        { name: "copyright", label: "Copyright Notice" },
        { name: "tagline", label: "Bottom Tagline" },
        { name: "backgroundImage", label: "Footer Artwork URL (leave empty for the default flag artwork)" },
        {
          name: "backgroundMode",
          label: "Footer Artwork Style",
          options: [
            { value: "photo", label: "Show the picture as it is" },
            { value: "tint", label: "White-on-black art tinted with the brand colour" },
          ],
        },
      ],
    },
    {
      key: "seo_defaults",
      title: "Global SEO Defaults",
      subtitle: "Fallback metadata used on the homepage and search indexing.",
      fields: [
        { name: "siteName", label: "Site Name" },
        { name: "defaultTitle", label: "Default Meta Title" },
        { name: "defaultDescription", label: "Default Meta Description", textarea: true },
        { name: "ogImage", label: "Default Social Share Image URL" },
      ],
    },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
          {error}
        </div>
      )}

      {sections.map((sec) => (
        <div key={sec.key} className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[var(--c-paper-alt)]">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[var(--c-text)]">
                {sec.title}
              </h3>
              <p className="text-xs text-[var(--c-muted)] mt-0.5">{sec.subtitle}</p>
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={() => saveGroup(sec.key)}
                disabled={savingKey === sec.key}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-[0.16em] hover:bg-[var(--c-brand)] disabled:opacity-60 transition-colors shrink-0 hover:text-[var(--c-on-brand)]"
              >
                {savingKey === sec.key ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : savedKey === sec.key ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--c-brand)]" />
                ) : (
                  <Save className="w-3.5 h-3.5 text-[var(--c-brand)]" />
                )}
                {savedKey === sec.key ? "Saved" : "Save Changes"}
              </button>
            )}
          </div>

          <div className="mt-6 grid sm:grid-cols-2 gap-5">
            {sec.fields.map((f) => (
              <div key={f.name} className={f.textarea ? "sm:col-span-2" : ""}>
                <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-muted)] mb-1.5">
                  {f.label}
                </label>
                {(f.name === "backgroundImage" || f.name === "logoUrl" || f.name === "faviconUrl") ? (
                  <div className="flex gap-2">
                    <input
                      disabled={!canEdit}
                      value={settings[sec.key]?.[f.name] || ""}
                      onChange={(e) => updateField(sec.key, f.name, e.target.value)}
                      placeholder={f.name === "logoUrl" ? "/images/logo.png" : f.name === "faviconUrl" ? "/images/favicon.png" : "/images/footer-sunset.jpg"}
                      className="flex-1 min-w-0 h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm focus:outline-none focus:border-[var(--c-text)] disabled:opacity-60"
                    />
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => setPickerField({ group: sec.key, name: f.name })}
                      className="px-3 h-10 bg-[var(--c-ink)] text-[var(--c-on-ink)] text-xs font-bold uppercase tracking-wider hover:bg-[var(--c-brand)] hover:text-[var(--c-on-brand)] transition-colors disabled:opacity-60"
                    >
                      <Upload className="w-3.5 h-3.5 inline mr-1.5" />
                      From PC
                    </button>
                    {(f.name === "logoUrl" || f.name === "faviconUrl") && (
                      <button
                        type="button"
                        disabled={!canEdit || !settings[sec.key]?.[f.name]}
                        onClick={() => updateField(sec.key, f.name, "")}
                        title={`Remove ${f.label}`}
                        className="px-3 h-10 border border-red-200 text-red-700 text-xs font-bold uppercase hover:bg-red-50 disabled:opacity-40"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline mr-1" />
                        Remove
                      </button>
                    )}
                  </div>
                ) : f.options ? (
                  <select
                    disabled={!canEdit}
                    value={settings[sec.key]?.[f.name] || f.options[0].value}
                    onChange={(e) => updateField(sec.key, f.name, e.target.value)}
                    className="w-full h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm focus:outline-none focus:border-[var(--c-text)] disabled:opacity-60"
                  >
                    {f.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : f.textarea ? (
                  <textarea
                    rows={3}
                    disabled={!canEdit}
                    value={settings[sec.key]?.[f.name] || ""}
                    onChange={(e) => updateField(sec.key, f.name, e.target.value)}
                    className="w-full p-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm focus:outline-none focus:border-[var(--c-text)] disabled:opacity-60"
                  />
                ) : (
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={settings[sec.key]?.[f.name] || ""}
                    onChange={(e) => updateField(sec.key, f.name, e.target.value)}
                    className="w-full h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm focus:outline-none focus:border-[var(--c-text)] disabled:opacity-60"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      <MediaPickerModal
        open={pickerField !== null}
        onClose={() => setPickerField(null)}
        onSelect={(url) => {
          if (pickerField) updateField(pickerField.group, pickerField.name, url);
        }}
      />
    </div>
  );
}
