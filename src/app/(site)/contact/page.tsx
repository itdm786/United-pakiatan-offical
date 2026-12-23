import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { getPageBySlug, getSiteSettingsMap } from "@/lib/cms-data";
import { PageHero } from "@/components/PageHero";
import { ContactClient } from "@/components/ContactClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug("contact");
  return {
    title: page?.seoTitle || "Contact United Pakistan",
    description: page?.seoDescription || "",
  };
}

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const [page, settings, sp] = await Promise.all([
    getPageBySlug("contact"),
    getSiteSettingsMap(),
    searchParams,
  ]);
  const c = (page?.content || {}) as Record<string, string>;
  const contact = (settings.contact || {}) as Record<string, string>;

  const email = contact.email || "info@unitedpakistan.pk";
  const phone = contact.phone || "+92-51-1234-5678";
  const address = contact.address || "Blue Area, Islamabad, Pakistan";
  const hours = contact.officeHours || "Mon – Fri · 9 AM to 6 PM PKT";

  return (
    <>
      <PageHero
        eyebrow={page?.heroTag || "Get In Touch"}
        title={page?.heroTitle || "Contact"}
        accent={page?.heroAccent || "Us"}
        subtitle={page?.heroSubtitle}
        image={page?.heroImage || undefined}
      />

      <section className="py-16 sm:py-24 bg-[var(--c-paper)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7">
              <ContactClient
                initialSubject={sp.subject || ""}
                labels={{
                  formTitle: c.formTitle || "Send Us a Message",
                  formSubtitle:
                    c.formSubtitle ||
                    "Fill the form below and our team will get back to you shortly.",
                  thanks: c.thanks || "Message Sent!",
                  thanksDesc:
                    c.thanksDesc ||
                    "Thank you for reaching out. We'll respond within 48 hours.",
                }}
              />
            </div>

            <div className="lg:col-span-5">
              <div className="bg-[var(--c-ink)] text-white p-8 sm:p-10 border border-[var(--c-brand)]/40">
                <div className="eyebrow-rule-light mb-3">
                  {c.reachUs || "Reach Us Directly"}
                </div>
                <h2 className="font-display text-3xl font-semibold text-white mb-7">
                  United Pakistan Secretariat
                </h2>

                <div className="space-y-6">
                  <div className="flex items-start gap-4 pb-5 border-b border-white/10">
                    <div className="w-10 h-10 bg-white/10 border border-[var(--c-brand)]/40 flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4 text-[var(--c-brand)]" />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--c-accent2-light)]">
                        {c.addr || "Head Office"}
                      </div>
                      <p className="mt-1 text-sm text-white/90">{address}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 pb-5 border-b border-white/10">
                    <div className="w-10 h-10 bg-white/10 border border-[var(--c-brand)]/40 flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4 text-[var(--c-brand)]" />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--c-accent2-light)]">
                        {c.mail || "Email"}
                      </div>
                      <a
                        href={`mailto:${email}`}
                        className="mt-1 inline-block text-sm text-white/90 hover:text-[var(--c-accent2-light)] transition-colors"
                      >
                        {email}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 pb-5 border-b border-white/10">
                    <div className="w-10 h-10 bg-white/10 border border-[var(--c-brand)]/40 flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4 text-[var(--c-brand)]" />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--c-accent2-light)]">
                        {c.tel || "Phone"}
                      </div>
                      <a
                        href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                        className="mt-1 inline-block text-sm text-white/90 hover:text-[var(--c-accent2-light)] transition-colors"
                      >
                        {phone}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-white/10 border border-[var(--c-brand)]/40 flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4 text-[var(--c-brand)]" />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--c-accent2-light)]">
                        {c.hours || "Office Hours"}
                      </div>
                      <p className="mt-1 text-sm text-white/90">{hours}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
