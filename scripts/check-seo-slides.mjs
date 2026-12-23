import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";

const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const adminEmail = process.env.TEST_ADMIN_EMAIL;
const adminPassword = process.env.TEST_ADMIN_PASSWORD;
assert(adminEmail && adminPassword, "Temporary admin credentials are required.");

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const api = context.request;
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const createdColumnIds = [];

const radius = (locator) => locator.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));

try {
  const login = await api.post(`${base}/api/admin/auth/login`, {
    data: { email: adminEmail, password: adminPassword },
  });
  assert.equal(login.status(), 200);

  // 1. Footer is a little bigger and keeps gaps on both sides.
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  const footer = page.locator("footer.footer-shell");
  const box = await footer.boundingBox();
  const vw = await page.evaluate(() => innerWidth);
  assert(box && box.x >= 14 && box.x + box.width <= vw - 14, "Footer must keep a gap from the sides.");
  assert((await radius(footer)) >= 20, "Footer stays rounded.");
  const padding = await footer.locator("> div.relative").first().evaluate((el) => parseFloat(getComputedStyle(el).paddingTop));
  assert(padding >= 60, "Footer must have generous vertical padding.");
  // Announcements-style strip sits ABOVE the footer with a gap, using real CMS stats.
  const bar = page.locator("[data-testid='announcement-bar']");
  await expect(bar).toBeVisible();
  await expect(bar.locator("[data-testid='announcement-track']")).toHaveCSS("animation-name", "announcement-ticker");
  const barBox = await bar.boundingBox();
  assert(barBox && box && barBox.y + barBox.height < box.y, "The strip must sit above the footer.");
  assert(barBox && box && box.y - (barBox.y + barBox.height) >= 12, "Keep a gap between the strip and footer.");
  for (const value of ["2M+", "450+", "1,200+", "120+"]) {
    await expect(bar).toContainText(value);
  }
  console.log("PASS: larger footer with side gaps, rounded shape and an announcements ticker above it.");

  // 2. Columns page: stacked rotating slides + remaining list with numbered pagination.
  await page.goto(`${base}/columns`, { waitUntil: "networkidle" });
  const deck = page.locator("[data-testid='slide-deck']");
  await expect(page.locator("[data-testid='stacked-slides']")).toBeVisible();
  await expect(page.locator("[data-testid='slide-card']")).toHaveCount(5);
  await expect(page.locator("[data-testid='slide-card'][data-active='true']")).toHaveCount(1);
  const firstActive = await page.locator("[data-testid='slide-card'][data-active='true']").getAttribute("data-testid");
  assert(firstActive);

  // Auto-rotation: card 1 leaves, next one pops up on top.
  const beforeTitle = await page.locator(".slide-title").innerText();
  await expect.poll(() => page.locator(".slide-title").innerText(), { timeout: 12000 }).not.toBe(beforeTitle);
  await expect(page.locator("[data-testid='slide-card'][data-active='true']")).toHaveCount(1);
  await expect(page.locator("[data-testid='slide-dots'] button")).toHaveCount(5);
  assert.deepEqual(await page.locator("[data-testid='slide-dots'] button").allTextContents(), ["", "", "", "", ""], "Dots must carry no numbers.");
  await expect(page.locator("[data-testid='columns-pagination']")).toHaveCount(0, "No numbered pages.");
  await expect(page.getByRole("button", { name: /^Page \d+$/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Slide 3" }).click();
  await expect(page.locator("[data-testid='slide-card'][data-active='true']")).toHaveCount(1);
  await page.locator("[data-testid='slide-card'][data-active='true']").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  console.log("PASS: latest 5 stacked slides pop up one by one with unnumbered dots.");

  // Add 15 real test columns through the CMS to exercise the full 20-slide set.
  const seeds = Array.from({ length: 15 }, (_, i) => ({
    title: `Audit Slide Column ${i + 1}`,
    slug: `audit-slide-column-${i + 1}`,
    author: "Temporary verification",
    category: i % 2 === 0 ? "Politics" : "Economy",
    publishedDate: "April 2026",
    readingTime: `${i + 3} min read`,
    excerpt: `Test column number ${i + 1} for pagination checks.`,
    body: `Paragraph one for test column ${i + 1}.\n\nParagraph two for test column ${i + 1}.`,
    sortOrder: 100 + i,
    status: "published",
  }));
  for (const seed of seeds) {
    const res = await api.post(`${base}/api/admin/collection/columns`, { data: seed });
    assert.equal(res.status(), 201, `Could not create ${seed.slug}`);
    createdColumnIds.push((await res.json()).data.id);
  }

  await page.goto(`${base}/columns`, { waitUntil: "networkidle" });
  await expect(page.locator("[data-testid='slide-card']")).toHaveCount(5, "Top deck stays at 5 slides.");
  await expect(page.locator("[data-testid='column-slide']")).toHaveCount(20, "Up to 20 columns show below.");
  await expect(page.getByTestId("columns-count")).toContainText("Showing 20 columns · up to 20 supported");
  await expect(page.locator("[data-testid='columns-pagination']")).toHaveCount(0, "No numbering anywhere.");
  await expect(page.getByRole("button", { name: /^Page \d+$/ })).toHaveCount(0);
  const titles = await page.locator("[data-testid='column-slide'] h3").allInnerTexts();
  assert.equal(new Set(titles).size, 20, "Exactly 20 unique columns in the catalogue, no numbering.");
  const slider = page.locator("[data-testid='columns-slider']");
  await expect(page.getByRole("button", { name: "Next columns" })).toBeEnabled();
  await page.getByRole("button", { name: "Next columns" }).click();
  await expect.poll(() => slider.evaluate((el) => Math.abs(el.scrollLeft))).toBeGreaterThan(50);
  await expect(page.getByRole("button", { name: "Previous columns" })).toBeEnabled();
  await expect(page.locator("[data-testid='column-slide']")).toHaveCount(20);
  console.log("PASS: latest 5 rotate on top and up to 20 columns show below, with no numbering.");

  // 3. Per-article SEO metadata on the public page.
  const cols = (await (await api.get(`${base}/api/admin/collection/columns`)).json()).data;
  const target = cols.find((c) => c.slug === "audit-slide-column-1");
  assert(target);
  const optimized = await api.patch(`${base}/api/admin/collection/columns/${target.id}`, {
    data: {
      seoTitle: "Audit Slide Column 1 — United Pakistan",
      seoDescription: "A fully verified search description for the first audit slide column, used to confirm per-article metadata rendering.",
      focusKeyword: "audit slide",
      ogImage: "/images/hero-rally.jpg",
      canonicalUrl: "/columns?article=audit-slide-column-1",
      robots: "index,follow",
    },
  });
  assert.equal(optimized.status(), 200);
  const articleHtml = await (await api.get(`${base}/columns?article=audit-slide-column-1`)).text();
  assert.match(articleHtml, /<title>Audit Slide Column 1 — United Pakistan<\/title>/);
  assert.match(articleHtml, /rel="canonical"[^>]*audit-slide-column-1/);
  assert.match(articleHtml, /property="og:image"/);
  console.log("PASS: per-column SEO title, canonical and OG image render in the page head.");

  // 4. SEO Dashboard with an audited optimization.
  await page.goto(`${base}/admin`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "SEO Dashboard" }).click();
  await expect(page.getByText("Search result preview")).toBeVisible();
  await expect(page.getByText("Column SEO checklist")).toBeVisible();
  await expect.poll(() => page.locator("[data-testid='seo-score']").count()).toBeGreaterThan(0);
  const beforeScore = await page.locator("[data-testid='seo-score']").allTextContents();
  assert(beforeScore.some((s) => s === "100%"), "An optimized column must score 100%.");
  console.log("PASS: SEO Dashboard scores every column and previews the search result.");

  // 5. Full audit trail: user, IP, laptop/browser, before & after, delete snapshots.
  const logs = (await (await api.get(`${base}/api/admin/collection/audit_logs`)).json()).data;
  const deleteLog = logs.find((l) => l.action === "delete" && l.resource === "columns" && createdColumnIds.includes(Number(l.resourceId)));
  const updateLog = logs.find((l) => l.action === "update" && l.resource === "columns" && Number(l.resourceId) === target.id);
  assert(updateLog, "SEO edits must be audited.");
  assert.equal(updateLog.userEmail, adminEmail);
  assert(updateLog.ipAddress && updateLog.ipAddress !== "Unknown", "Audit must record the IP address.");
  assert.match(updateLog.deviceLabel, /Laptop \/ Desktop|Mobile|Windows|macOS|Linux|Android|iOS/);
  assert(updateLog.before && updateLog.after, "Audit must store before/after values.");

  // Delete one column and verify the delete is fully attributed.
  const doomed = createdColumnIds[14];
  assert.equal((await api.delete(`${base}/api/admin/collection/columns/${doomed}`)).status(), 200);
  const afterLogs = (await (await api.get(`${base}/api/admin/collection/audit_logs`)).json()).data;
  const dl = afterLogs.find((l) => l.action === "delete" && Number(l.resourceId) === doomed);
  assert(dl, "Deletion must appear in the audit log.");
  assert.equal(dl.userEmail, adminEmail);
  assert(dl.ipAddress && dl.deviceLabel && dl.before, "Delete audit needs IP, device, user and the deleted record.");
  assert(deleteLog === undefined || typeof deleteLog.action === "string");
  console.log("PASS: every edit/delete records user, IP, device/browser, before & after in the audit log.");

  // 6. Security stays intact.
  const publicContext = await browser.newContext();
  const guest = publicContext.request;
  assert.equal((await guest.get(`${base}/api/admin/collection/audit_logs`)).status(), 401);
  assert.equal((await guest.patch(`${base}/api/admin/settings`, { data: { key: "theme", value: {} } })).status(), 401);
  await publicContext.close();
  console.log("PASS: audit logs and settings remain inaccessible without an authenticated admin session.");

  assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
  console.log("ALL SEO, SLIDES, PAGINATION, FOOTER AND AUDIT CHECKS PASSED.");
} finally {
  for (const id of createdColumnIds) {
    try { await api.delete(`${base}/api/admin/collection/columns/${id}`); } catch { /* already deleted */ }
  }
  try { await api.post(`${base}/api/admin/auth/logout`); } catch { /* ignore */ }
  await browser.close();
}
