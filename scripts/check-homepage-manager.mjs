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
page.on("pageerror", (e) => errors.push(e.message));

let customId = null;
const KEY = "press-releases";

try {
  assert.equal((await api.post(`${base}/api/admin/auth/login`, { data: { email: adminEmail, password: adminPassword } })).status(), 200);

  // Clean slate in case a previous interrupted run left the test section behind.
  const existing = (await (await api.get(`${base}/api/admin/collection/homepage_sections`)).json()).data;
  for (const row of existing.filter((r) => r.sectionKey === KEY)) {
    await api.delete(`${base}/api/admin/collection/homepage_sections/${row.id}`);
  }

  await page.goto(`${base}/admin`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Homepage Manager" }).click();
  await expect(page.getByText("Homepage Manager ·")).toBeVisible();
  await expect(page.getByTestId("add-section")).toBeVisible();
  const rows = page.locator("[data-testid^='section-row-']");
  await expect.poll(() => rows.count()).toBeGreaterThanOrEqual(14);
  await expect(page.getByTestId("section-row-hero")).toBeVisible();
  await expect(page.getByTestId("section-row-cta")).toBeVisible();
  console.log("PASS: Homepage Manager shows every homepage band in one place.");

  // Show / hide an original section.
  const toggle = page.getByTestId("toggle-gallery");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  let home = await (await api.get(`${base}/`)).text();
  assert(!home.includes('data-testid="custom-section-gallery"'));
  assert(!/Events[\s\S]{0,80}Gallery/.test(home) || home.includes("Full Gallery") === false,
    "The hidden gallery band must not render its CTA on the homepage.");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  home = await (await api.get(`${base}/`)).text();
  assert(home.includes("Full Gallery"), "Showing the band must restore it on the homepage.");
  console.log("PASS: Show/Hide toggle immediately controls the public homepage.");

  // Reorder controls.
  const beforeOrder = await rows.evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")));
  await page.getByRole("button", { name: "Move columns up" }).click();
  await expect.poll(async () => (await page.locator("[data-testid^='section-row-']").evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")))).join(","))
    .not.toBe(beforeOrder.join(","));
  console.log("PASS: reorder controls change the section order.");

  // Add a custom section from the admin UI.
  await page.getByTestId("add-section").click();
  const editor = page.getByTestId("section-editor");
  await expect(editor).toBeVisible();
  const inputs = editor.locator("input");
  await inputs.nth(0).fill(KEY);
  await inputs.nth(1).fill("From the Secretariat");
  await inputs.nth(2).fill("Press");
  await inputs.nth(3).fill("Releases");
  await inputs.nth(4).fill("Read Updates");
  await inputs.nth(5).fill("/news");
  await editor.locator("textarea").fill("Statements and updates from the United Pakistan secretariat.");
  await editor.locator("select").selectOption("published");
  await editor.getByRole("button", { name: "Save section" }).click();
  await expect(editor).toBeHidden();
  await expect.poll(() => page.getByTestId(`section-row-${KEY}`).count()).toBe(1);

  const all = (await (await api.get(`${base}/api/admin/collection/homepage_sections`)).json()).data;
  const custom = all.find((r) => r.sectionKey === KEY);
  assert(custom && custom.status === "published");
  customId = custom.id;

  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  const band = page.getByTestId(`custom-section-${KEY}`);
  await expect(band).toBeVisible();
  await expect(band).toContainText("Press");
  await expect(band).toContainText("Releases");
  await expect(band).toContainText("From the Secretariat");
  await expect(band.getByRole("link", { name: /Read Updates/ })).toHaveAttribute("href", "/news");
  console.log("PASS: a custom section added in admin appears as an editorial band on the homepage.");

  // Edit it from the manager and confirm the public page updates.
  await page.goto(`${base}/admin`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Homepage Manager" }).click();
  await page.getByRole("button", { name: `Edit ${KEY}` }).click();
  const editForm = page.getByTestId("section-editor");
  await editForm.locator("input").nth(1).fill("Updated Secretariat Heading");
  await editForm.getByRole("button", { name: "Save section" }).click();
  await expect(editForm).toBeHidden();
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await expect(page.getByTestId(`custom-section-${KEY}`)).toContainText("Updated Secretariat Heading");

  // Hide then delete the custom section; core sections cannot be deleted.
  await page.goto(`${base}/admin`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Homepage Manager" }).click();
  await page.getByTestId(`toggle-${KEY}`).click();
  await expect.poll(async () => (await (await api.get(`${base}/`)).text()).includes(`custom-section-${KEY}`)).toBe(false);
  assert.equal((await api.delete(`${base}/api/admin/collection/homepage_sections/${all.find((r) => r.sectionKey === "hero").id}`)).status(), 405,
    "Core homepage sections stay protected.");
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: `Delete ${KEY}` }).click();
  await expect.poll(() => page.getByTestId(`section-row-${KEY}`).count()).toBe(0);
  customId = null;
  console.log("PASS: edit, hide, delete custom section; original sections remain protected.");

  assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
  console.log("ALL HOMEPAGE MANAGER CHECKS PASSED.");
} finally {
  if (customId) {
    try { await api.delete(`${base}/api/admin/collection/homepage_sections/${customId}`); } catch { /* ignore */ }
  }
  const rows = (await (await api.get(`${base}/api/admin/collection/homepage_sections`)).json().catch(() => ({ data: [] }))).data || [];
  const canonical = { hero: 1, about: 2, ideologies: 3, history: 4, roadmap: 5, manifesto: 6, news: 7, gallery: 8, books: 9, columns: 10, united_times: 11, leadership: 12, cta: 13, videos: 14 };
  for (const row of rows) {
    if (row.sectionKey === "gallery" && row.status !== "published") {
      await api.patch(`${base}/api/admin/collection/homepage_sections/${row.id}`, { data: { status: "published" } });
    }
    if (canonical[row.sectionKey] !== undefined && row.sortOrder !== canonical[row.sectionKey]) {
      await api.patch(`${base}/api/admin/collection/homepage_sections/${row.id}`, { data: { sortOrder: canonical[row.sectionKey] } });
    }
  }
  try { await api.post(`${base}/api/admin/auth/logout`); } catch { /* ignore */ }
  await browser.close();
}
