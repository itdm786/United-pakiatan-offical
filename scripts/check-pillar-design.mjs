import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const cases = [
  { slug: "socialism", title: "Socialism", rgb: "rgb(197, 48, 48)" },
  { slug: "nationalism", title: "Nationalism", rgb: "rgb(180, 83, 9)" },
  { slug: "secularism", title: "Secularism", rgb: "rgb(29, 78, 216)" },
  { slug: "national-democracy", title: "National Democracy", rgb: "rgb(6, 95, 70)" },
  { slug: "national-unity", title: "National Unity", rgb: "rgb(124, 58, 237)" },
];

try {
  await fs.mkdir("artifacts", { recursive: true });
  await page.goto(`${base}/ideologies/national-democracy`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  const hero = page.locator(".page-hero h1");
  await expect(hero).toHaveText("Five Pillars");
  await expect(hero).toHaveCSS("font-weight", "900");
  await expect(hero).toHaveCSS("font-style", "normal");
  await expect(hero).toHaveCSS("text-transform", "uppercase");
  assert.match(await hero.evaluate((el) => getComputedStyle(el).fontFamily), /anton/i);
  await expect(hero.locator(".heading-accent")).toHaveCSS("color", "rgb(197, 48, 48)");
  await expect(hero.locator(".heading-accent")).toHaveCSS("font-style", "normal");
  console.log("PASS: Anton bold uppercase heading and solid red accent.");

  for (const item of cases) {
    await page.locator(`.pillar-tab[href='/ideologies/${item.slug}']`).click();
    await expect(page).toHaveURL(new RegExp(`/ideologies/${item.slug}$`));
    await expect(page.locator("#pillar-heading")).toHaveText(item.title);
    await expect(page.locator("#pillar-heading")).toHaveCSS("color", item.rgb);
    await expect(page.locator(".pillar-tab[aria-current='page']")).toHaveCSS("background-color", item.rgb);
    await expect(page.locator(".pillar-principle").first()).toHaveCSS("border-inline-start-color", item.rgb);
    assert((await page.locator(".pillar-page article p").allTextContents()).join(" ").length > 400);
    console.log(`PASS: ${item.title} tab, heading, and principles use ${item.rgb}.`);
  }

  await page.goto(`${base}/ideologies/national-democracy`, { waitUntil: "networkidle" });
  await page.screenshot({ path: "artifacts/pillars-desktop.png", fullPage: true });
  await page.setViewportSize({ width: 952, height: 850 });
  await page.screenshot({ path: "artifacts/pillars-reference-width.png", fullPage: true });
  const columns = await page.locator(".pillar-page article").evaluate((article) => {
    const aside = article.parentElement.querySelector("aside");
    return { articleTop: article.getBoundingClientRect().top, asideTop: aside.getBoundingClientRect().top };
  });
  assert(Math.abs(columns.articleTop - columns.asideTop) < 10, "Reference-width layout must show principles beside the essay.");

  for (const width of [1440, 1024, 952, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert.equal(overflow, false, `No page overflow at ${width}px.`);
  }
  console.log("PASS: reference-width columns and six responsive widths.");

  await page.setViewportSize({ width: 390, height: 900 });
  await page.locator("header button[lang='ur']:visible").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ur");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("#pillar-heading")).toContainText("قومی");
  assert.match(await page.locator("#pillar-heading").evaluate((el) => getComputedStyle(el).fontFamily), /Noto Nastaliq Urdu/);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "artifacts/pillars-urdu-mobile.png", fullPage: true });
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("html")).toHaveAttribute("lang", "ur");
  await page.locator("header [data-no-translate] button:visible").filter({ hasText: "EN" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.locator("#pillar-heading")).toHaveText("National Democracy");
  await expect(page.locator("#pillar-heading")).toHaveCSS("font-style", "normal");
  await page.screenshot({ path: "artifacts/pillars-mobile.png", fullPage: true });
  console.log("PASS: Urdu Nastaliq, RTL, persistence, and switching back to English.");

  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await expect(page.locator("h1")).toHaveCSS("text-transform", "uppercase");
  await expect(page.locator("h1")).toHaveCSS("font-weight", "900");
  await expect(page.locator("main button").first()).toHaveCSS("background-color", "rgb(197, 48, 48)");
  assert.equal(await page.locator(".pillar-home-card").count(), 5);
  for (const item of cases) {
    const marker = page.locator(`.pillar-home-card[href='/ideologies/${item.slug}'] .pillar-mark`).first();
    await expect(marker).toHaveCSS("color", item.rgb);
  }
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.screenshot({ path: "artifacts/home-english.png" });
  console.log("PASS: homepage bold typography, red Join Now button, and five pillar accents.");

  const unauth = await context.request.get(`${base}/api/admin/collection/ideologies`);
  assert.equal(unauth.status(), 401);
  console.log("PASS: unauthenticated CMS requests stay protected.");

  if (process.env.TEST_ADMIN_EMAIL && process.env.TEST_ADMIN_PASSWORD) {
    const login = await context.request.post(`${base}/api/admin/auth/login`, {
      data: { email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD },
    });
    assert.equal(login.status(), 200);
    const records = await context.request.get(`${base}/api/admin/collection/ideologies`);
    assert.equal(records.status(), 200);
    const democracy = (await records.json()).data.find((row) => row.slug === "national-democracy");
    assert(democracy);
    assert.equal(democracy.pillars.length, 5, "National Democracy must keep its five core principles.");
    const endpoint = `${base}/api/admin/collection/ideologies/${democracy.id}`;
    try {
      const saved = await context.request.patch(endpoint, { data: { color: "#115E59" } });
      assert.equal(saved.status(), 200);
      const persisted = await context.request.get(endpoint);
      const after = (await persisted.json()).data;
      assert.equal(after.color, "#115E59");
      assert.equal(after.sortOrder, democracy.sortOrder, "A colour edit must not reset the pillar order.");
      assert.equal(after.pillars.length, democracy.pillars.length, "A colour edit must not clear core principles.");
      await page.goto(`${base}/ideologies/national-democracy`, { waitUntil: "networkidle" });
      await expect(page.locator("#pillar-heading")).toHaveCSS("color", "rgb(17, 94, 89)");
      await expect(page.locator(".pillar-tab[aria-current='page']")).toHaveCSS("background-color", "rgb(17, 94, 89)");
      const rejected = await context.request.patch(endpoint, { data: { color: "not-a-color" } });
      assert.equal(rejected.status(), 400);
    } finally {
      const restored = await context.request.patch(endpoint, { data: { color: democracy.color } });
      assert.equal(restored.status(), 200, "Restore the requested reference colour.");
      await context.request.post(`${base}/api/admin/auth/logout`);
    }
    console.log("PASS: CMS colour persists, renders publicly, validates input, and restores cleanly.");
  }

  assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
  console.log("ALL TYPOGRAPHY, PILLAR COLOUR, LANGUAGE, AND RESPONSIVE CHECKS PASSED.");
} finally {
  await browser.close();
}
