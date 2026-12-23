import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const adminEmail = process.env.TEST_ADMIN_EMAIL;
const adminPassword = process.env.TEST_ADMIN_PASSWORD;
assert(adminEmail && adminPassword, "Temporary admin credentials are required.");

const DEFAULT = { base: "#0B0B0B", surface: "#FAFAFA", accent: "#C53030", accent2: "#9B1C1C", defaultMode: "light" };
const EMERALD = { base: "#0B0B0B", surface: "#FAFAFA", accent: "#047857", accent2: "#B45309", defaultMode: "light" };
const rgb = (hex) =>
  `rgb(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)})`;

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));

const setTheme = (theme) =>
  context.request.patch(`${base}/api/admin/settings`, { data: { key: "theme", value: theme } });
const cssVar = (name) =>
  page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);

try {
  await fs.mkdir("artifacts", { recursive: true });
  const login = await context.request.post(`${base}/api/admin/auth/login`, {
    data: { email: adminEmail, password: adminPassword },
  });
  assert.equal(login.status(), 200, "Admin login must succeed.");

  // 1. Default theme renders the current identity.
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  assert.equal(await cssVar("--c-brand"), "#C53030");
  const joinButton = page.locator("main button").first();
  await expect(joinButton).toHaveCSS("background-color", rgb(DEFAULT.accent));
  await expect(joinButton).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(page.locator("body")).toHaveCSS("background-color", rgb(DEFAULT.surface));
  await expect(page.locator(".eyebrow-rule").first()).toHaveCSS("color", rgb(DEFAULT.accent2));
  console.log("PASS: default black/white/red theme renders as designed.");

  // 2. A saved preset re-themes the whole public site.
  assert.equal((await setTheme(EMERALD)).status(), 200);
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  assert.equal(await cssVar("--c-brand"), "#047857");
  await expect(page.locator("main button").first()).toHaveCSS("background-color", rgb(EMERALD.accent));
  await expect(page.locator(".eyebrow-rule").first()).toHaveCSS("color", rgb(EMERALD.accent2));
  const heroAccent = await cssVar("--c-brand-ink");
  assert.notEqual(heroAccent, "#C53030", "Heading accent must follow the new colour.");
  await page.screenshot({ path: "artifacts/theme-emerald.png" });
  await page.goto(`${base}/about`, { waitUntil: "networkidle" });
  await expect(page.locator(".page-hero")).toHaveCSS("background-color", rgb(EMERALD.base));
  const accent2Light = await cssVar("--c-accent2-light");
  assert.match(accent2Light, /^#[0-9A-F]{6}$/);
  await expect(page.locator(".eyebrow-rule-light").first()).toHaveCSS("color", rgb(accent2Light));
  console.log("PASS: saved colours apply to buttons, labels, headings and dark sections.");

  // 3. A light primary colour switches button text to black automatically.
  assert.equal((await setTheme({ ...DEFAULT, accent: "#FACC15" })).status(), 200);
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await expect(page.locator("main button").first()).toHaveCSS("color", "rgb(0, 0, 0)");
  console.log("PASS: readable button text is chosen automatically for light accents.");

  // 4. A custom base colour recolours dark sections.
  const MIDNIGHT = { ...DEFAULT, base: "#0F172A" };
  assert.equal((await setTheme(MIDNIGHT)).status(), 200);
  await page.goto(`${base}/about`, { waitUntil: "networkidle" });
  await expect(page.locator(".page-hero")).toHaveCSS("background-color", rgb(MIDNIGHT.base));
  console.log("PASS: the black role recolours dark sections.");

  // 5. Invalid colours are rejected with a clear message.
  const lightBase = await setTheme({ ...DEFAULT, base: "#FFFFFF" });
  assert.equal(lightBase.status(), 400);
  assert.match((await lightBase.json()).error, /must stay dark/i);
  const badHex = await setTheme({ ...DEFAULT, accent: "red" });
  assert.equal(badHex.status(), 400);
  console.log("PASS: unreadable or malformed colours are rejected.");

  // 6. The admin panel applies themes one by one and persists them.
  await page.goto(`${base}/admin`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Theme Colors" }).click();
  await expect(page.getByText("Ready-made themes")).toBeVisible();
  await page.getByRole("button", { name: /Emerald & Gold/ }).click();
  await expect(page.getByText(/Saved/)).toBeVisible({ timeout: 15000 });
  const saved = await (await context.request.get(`${base}/api/admin/settings`)).json();
  assert.deepEqual(saved.data.theme, EMERALD);
  await page.getByRole("button", { name: "Reset to default" }).click();
  await expect(page.getByText(/Saved/)).toBeVisible({ timeout: 15000 });
  const restored = await (await context.request.get(`${base}/api/admin/settings`)).json();
  assert.deepEqual(restored.data.theme, DEFAULT);
  await page.screenshot({ path: "artifacts/admin-theme.png", fullPage: true });
  console.log("PASS: admin theme panel saves, applies and resets colours.");

  // 7. Default theme is back on the public site.
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  assert.equal(await cssVar("--c-brand"), "#C53030");
  const health = await (await context.request.get(`${base}/api/health`)).json();
  assert.equal(health.ok, true);
  await context.request.post(`${base}/api/admin/auth/logout`);
  assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
  console.log("ALL THEME CONTROL CHECKS PASSED.");
} finally {
  // Always leave the site on the default identity, even if a check failed.
  try {
    await setTheme(DEFAULT);
    await context.request.post(`${base}/api/admin/auth/logout`);
  } catch {
    // the wrapper restores the theme as a final safeguard
  }
  await browser.close();
}
