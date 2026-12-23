import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const adminEmail = process.env.TEST_ADMIN_EMAIL;
const adminPassword = process.env.TEST_ADMIN_PASSWORD;
assert(adminEmail && adminPassword, "Temporary admin credentials are required.");

const DEFAULT = { base: "#0B0B0B", surface: "#FAFAFA", accent: "#C53030", accent2: "#9B1C1C", defaultMode: "light" };
const channels = [];
const errors = [];
const createdVideoIds = [];

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const adminContext = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const api = adminContext.request;

const parseRgb = (value) => value.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
const radius = (locator) => locator.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));

async function visitor(viewport = { width: 1440, height: 1000 }) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(`${page.url()} — ${error.message}`));
  channels.push(context);
  return { context, page };
}

const setTheme = (theme) => api.patch(`${base}/api/admin/settings`, { data: { key: "theme", value: theme } });
let seededId = null;
const createVideo = async (data) => {
  const res = await api.post(`${base}/api/admin/collection/videos`, { data });
  const body = await res.json();
  if (res.status() === 201) createdVideoIds.push(body.data.id);
  return { status: res.status(), body };
};

try {
  await fs.mkdir("artifacts", { recursive: true });
  const login = await api.post(`${base}/api/admin/auth/login`, { data: { email: adminEmail, password: adminPassword } });
  assert.equal(login.status(), 200, "Admin login must succeed.");
  assert.equal((await setTheme(DEFAULT)).status(), 200);

  // 1. "United Pakistan" stays in English when the site is in Urdu.
  {
    const { page } = await visitor();
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    await page.locator("header button[lang='ur']:visible").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ur");
    await expect(page.locator("main h1").first()).toContainText(/[\u0600-\u06FF]/);
    await expect(page.locator("header .brand-wordmark")).toHaveText("United Pakistan");
    await expect(page.locator("footer .brand-wordmark")).toHaveText("United Pakistan");
    assert.match(await page.locator("header .brand-wordmark").evaluate((el) => getComputedStyle(el).fontFamily), /anton/i);
    for (const route of ["/", "/about", "/hierarchy", "/history", "/contact", "/manifesto/education"]) {
      await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
      await expect(page.locator("html")).toHaveAttribute("lang", "ur");
      await expect(page.locator("main h1, main h2").first()).toContainText(/[\u0600-\u06FF]/);
      if (route === "/") {
        // The rotating hero slogans must also be typed in Urdu, with the Urdu tail.
        const heroLine = page.locator("main h1");
        await expect(page.getByTestId("hero-word")).toContainText(/[\u0600-\u06FF]/);
        await expect(heroLine).toContainText(/طاقت دو/);
        await expect.poll(async () => (await page.getByTestId("hero-word").innerText()).length, { timeout: 15000 })
          .toBeGreaterThan(1);
        assert(await page.evaluate(() => document.documentElement.dir === "rtl"), "Urdu mode must switch the page to RTL.");
      }
      const text = await page.locator(".up-site").innerText();
      assert(!/متحدہ\s*پاکستان/.test(text), `Urdu brand spelling found on ${route}`);
      assert(text.includes("United Pakistan"), `English brand missing on ${route}`);
    }
    console.log("PASS: 'United Pakistan' stays in English (Anton wordmark) across Urdu pages.");
  }

  // 1b. Header menu: five groups, exact labels, order, links and descriptions.
  {
    const { page } = await visitor();
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    const nav = page.locator("nav[aria-label='Primary navigation']");
    const groupButtons = nav.locator("> div > button");
    const labels = (await groupButtons.allTextContents()).map((x) => x.trim());
    assert.deepEqual(labels, ["Home", "About", "Vision", "Publications", "Media"], "Five groups in the requested order.");

    const open = async (name) => {
      await groupButtons.filter({ hasText: new RegExp(`^${name}$`) }).hover();
      const menu = nav.locator("[role='menu']");
      await expect(menu).toBeVisible();
      return menu;
    };
    const homeMenu = await open("Home");
    await expect(homeMenu.getByRole("menuitem")).toHaveCount(1);
    await expect(homeMenu).toContainText("Home");
    await expect(homeMenu).toContainText("summary of all");

    const aboutMenu = await open("About");
    assert.deepEqual((await aboutMenu.getByRole("menuitem").allTextContents()).map((x) => x.trim().split("\n")[0]),
      ["About", "History", "Central President", "Hierarchy"]);
    await expect(aboutMenu.getByRole("menuitem", { name: /Central President/ })).toHaveAttribute("href", "/central-president");
    await expect(aboutMenu.getByRole("menuitem", { name: /^Hierarchy$/ })).toHaveAttribute("href", "/hierarchy");

    const visionMenu = await open("Vision");
    await expect(visionMenu).toContainText("brief intro of our 5 ideologies");
    await expect(visionMenu).toContainText("salient features");
    await expect(visionMenu).toContainText("our strategy past present future");

    const publicationsMenu = await open("Publications");
    assert.deepEqual((await publicationsMenu.getByRole("menuitem").allTextContents()).map((x) => x.trim().split("\n")[0]),
      ["Books", "Columns", "United Times"]);

    const mediaMenu = await open("Media");
    await expect(mediaMenu).toContainText("party news");
    await expect(mediaMenu.getByRole("menuitem", { name: /Contact Us/ })).toHaveAttribute("href", "/contact");
    await expect(mediaMenu.getByRole("menuitem", { name: /News/ })).toHaveAttribute("href", "/news");

    // "Central President" has its own page, separate from the Hierarchy page.
    await open("About");
    await nav.getByRole("menuitem", { name: /Central President/ }).click();
    await expect(page).toHaveURL(/\/central-president$/);
    await expect(page.locator("main")).toContainText("Sardar Abdul Rouf");
    await expect(page.locator("main")).toContainText("Central President, United Pakistan");
    await expect(page.locator("main a[href='/hierarchy']").first()).toBeVisible();
    assert((await radius(page.locator(".page-hero"))) < 8, "Central President hero is full-bleed.");
    await expect(page.locator(".page-hero img")).toHaveAttribute("src", /\/images\//);
    await page.goto(`${base}/hierarchy`, { waitUntil: "networkidle" });
    await expect(page.locator("main")).toContainText("Organisational");
    await expect(page.locator("main")).toContainText("Central General Council");
    await expect(page.getByText("Dr. Sana Tariq")).toHaveCount(0, "Hierarchy page shows only the tiers, not the bureau members.");
    await expect(page.getByText(/Working Bureau Members/)).toHaveCount(0, "Hierarchy page shows only the hierarchy.");
    await expect(page.locator("main [data-testid='verified-badge']")).toHaveCount(0, "Hierarchy page has no people profiles.");
    await page.goto(`${base}/central-president`, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /Working Bureau/ })).toBeVisible();

    // Footer navigation remains the original, separate structure.
    await expect(page.locator("footer")).toContainText("Hierarchy");
    await expect(page.locator("footer")).toContainText("Social");

    // CMS connection: a description edit is reflected on the public site.
    const rows = (await (await api.get(`${base}/api/admin/collection/menu_items`)).json()).data;
    const ideologies = rows.find((r) => r.location === "header" && r.label === "Ideologies");
    assert(ideologies && ideologies.description === "brief intro of our 5 ideologies");
    try {
      assert.equal((await api.patch(`${base}/api/admin/collection/menu_items/${ideologies.id}`, {
        data: { description: "five pillars at a glance" },
      })).status(), 200);
      await page.goto(`${base}/`, { waitUntil: "networkidle" });
      await groupButtons.filter({ hasText: /^Vision$/ }).hover();
      await expect(nav.locator("[role='menu']")).toContainText("five pillars at a glance");
    } finally {
      await api.patch(`${base}/api/admin/collection/menu_items/${ideologies.id}`, {
        data: { description: "brief intro of our 5 ideologies" },
      });
    }
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    await groupButtons.filter({ hasText: /^Vision$/ }).hover();
    await expect(nav.locator("[role='menu']")).toContainText("brief intro of our 5 ideologies");
    console.log("PASS: five header groups, exact links, descriptions, footer unchanged, CMS edits reflect live.");
  }

  // 1b2. Site preloader (splash) + the party emblem logo.
  {
    const { page } = await visitor();
    await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
    const splash = page.getByTestId("site-preloader");
    await expect(splash).toBeVisible();
    await expect(splash.locator("svg[aria-label*='United Pakistan emblem']")).toHaveCount(1, "The splash shows only the party logo.");
    const discRadius = await splash
      .locator(".site-preloader__disc")
      .first()
      .evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
    assert(
      discRadius.includes("%") || parseFloat(discRadius) >= 24,
      "The logo sits on a round disc."
    );
    await page.screenshot({ path: "artifacts/preloader.png" });

    // It must never block interaction and must finish on its own.
    await expect(splash).toBeHidden({ timeout: 6000 });
    await expect(splash).toHaveCSS("pointer-events", "none");

    // Party emblem (the real logo) is used across the site.
    await expect(page.locator("header svg[role='img'][aria-label*='United Pakistan emblem']")).toHaveCount(1);
    await expect(page.locator("footer svg[role='img'][aria-label*='United Pakistan emblem']")).toHaveCount(1);
    const logo = page.locator("header svg[role='img']").first();
    await expect(logo.locator("textPath")).toContainText("UNITED PAKISTAN");
    assert((await logo.boundingBox())?.width >= 36, "Header logo must be clearly sized.");

    await page.goto(`${base}/hierarchy`, { waitUntil: "networkidle" });
    await expect(page.getByTestId("site-preloader")).toBeHidden({ timeout: 2500 },
      "The splash is skipped on repeat loads in the session.");
    await expect(page.locator("html")).toHaveClass(/up-splash-seen/);
    console.log("PASS: preloader splash shows only the party logo and fades on its own; the real logo is used site-wide.");
  }

  // 1c. Blue verified ticks appear only next to people's names.
  {
    const { page } = await visitor();
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    await expect(page.locator("header [data-testid='verified-badge']")).toHaveCount(0, "No badge on the brand crest.");
    await expect(page.locator("footer [data-testid='verified-badge']")).toHaveCount(0, "No badge on the footer crest.");
    await expect(page.locator("#podcast [data-testid='verified-badge']")).toHaveCount(0, "No badge on video posters or titles.");

    const bureauSection = page.locator("section").filter({ has: page.locator("a[href='/hierarchy']") }).last();
    await expect(bureauSection.locator("[data-testid='verified-badge']")).toHaveCount(4, "One badge per Working Bureau name.");
    const badge = bureauSection.locator("[data-testid='verified-badge']").first();
    await expect(badge).toHaveAttribute("aria-label", /Verified ·/);
    await expect(badge.locator("svg path").first()).toHaveAttribute("fill", "url(#up-verified-blue)");
    await expect(badge.locator("svg linearGradient")).toHaveCount(1);
    await expect(bureauSection.locator("h3 [data-testid='verified-badge']").first()).toBeVisible();
    const box = await badge.boundingBox();
    assert(box && box.width >= 20, "Professional verified badge must be clearly visible.");
    await badge.scrollIntoViewIfNeeded();
    await page.waitForTimeout(650); // let the FadeIn entrance animation settle
    await badge.hover();
    await expect.poll(() => badge.evaluate((el) => getComputedStyle(el, "::after").opacity)).toBe("1");
    await expect(badge).toHaveAttribute("data-tip", /Verified ·/);

    await page.goto(`${base}/central-president`, { waitUntil: "networkidle" });
    await expect(page.locator("main")).toContainText("Sardar Abdul Rouf");
    await expect(page.locator("main img[alt*='Sardar Abdul Rouf']")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Working Bureau/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Addresses/ })).toHaveCount(0,
      "The Addresses & Messages section is removed from the president page.");
    assert.equal(await page.locator("main iframe").count(), 0, "No video player on the president page.");
    await expect(page.locator("main [data-testid='verified-badge']")).toHaveCount(9,
      "Only the president's name and the 8 Working Bureau names carry ticks.");
    await expect(page.locator("main h3 [data-testid='verified-badge']").first()).toBeVisible();
    await page.goto(`${base}/hierarchy`, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /Hierarchy/ }).first()).toBeVisible();
    await expect(page.locator("main [data-testid='verified-badge']")).toHaveCount(0,
      "The hierarchy page keeps no personal profiles.");
    console.log("PASS: verified ticks only beside names, not on crests, photos or videos.");
  }

  // 1d. Typed accent words (once per load), menu bubbling, and the homepage book slider.
  {
    const { page } = await visitor();
    await page.addInitScript(() => {
      window.__tkSounds = 0;
      const Original = window.AudioContext || window.webkitAudioContext;
      if (Original) {
        class Tracked extends Original {
          createOscillator() {
            const osc = super.createOscillator();
            const start = osc.start.bind(osc);
            osc.start = (...args) => { window.__tkSounds += 1; return start(...args); };
            return osc;
          }
        }
        window.AudioContext = Tracked;
      }
    });

    await page.goto(`${base}/about`, { waitUntil: "networkidle" });
    await page.mouse.click(20, 300); // unlock audio, as a real visitor would
    const typed = page.locator("[data-typed-word='United Pakistan']");
    await expect(typed).toHaveCount(1, "The hero accent word types itself.");
    await expect(typed).toHaveText(/United Pakistan$/, { timeout: 8000 });
    assert((await page.evaluate(() => window.__tkSounds)) > 0, "Typing plays the tk-tk sound.");
    assert.equal(await page.locator("[data-typed-word]").count(), 1, "Exactly one typed word per hero.");

    // It runs once per load only — no restart/loop after it finishes.
    await page.waitForTimeout(900);
    await expect(typed).toHaveText(/United Pakistan$/);

    // Menu bubbling animation on the active item.
    await page.goto(`${base}/history`, { waitUntil: "networkidle" });
    await expect(page.locator("nav .menu-bubble").first()).toHaveCount(1);
    await expect(page.locator("nav .menu-underline").first()).toHaveCSS("animation-name", "menu-underline-in");
    await expect(page.locator("nav .menu-bubble").first()).toHaveCSS("animation-name", "menu-bubble");
    await page.goto(`${base}/about`, { waitUntil: "networkidle" });
    await expect(page.locator("nav .menu-bubble").first()).toHaveCount(1);

    // Homepage books: four covers in a row, auto-slide, centre cover pops up.
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    const bookSlider = page.locator("[data-testid='book-slider']");
    await expect(bookSlider).toBeVisible();
    const bookCards = bookSlider.locator("[data-book-slide]");
    const bookCount = await bookCards.count();
    assert(bookCount >= 4, "At least four books share the row.");
    const track = bookSlider.locator("[data-testid='book-slider-track']");
    assert(await track.evaluate((el) => el.scrollWidth > el.clientWidth + 40), "Books must scroll sideways as a slider.");
    const boxes = await bookCards.evaluateAll((els) =>
      els.slice(0, 4).map((el) => ({ y: el.getBoundingClientRect().top, h: el.getBoundingClientRect().height }))
    );
    assert(
      boxes.every((b) => Math.abs(b.y - boxes[0].y) < 80),
      "Four books share a single row (not stacked)."
    );
    assert(
      boxes.every((b) => Math.abs(b.h - boxes[0].h) < 80),
      "The covers share the same row height."
    );
    const centerCount = await bookSlider.locator("[data-book-slide][data-center='true']").count();
    assert.equal(centerCount, 1, "Exactly one centre cover is featured.");
    const centerBox = await bookSlider.locator("[data-book-slide][data-center='true']").boundingBox();
    const plainBox = await bookSlider.locator("[data-book-slide][data-center='false']").first().boundingBox();
    assert(
      centerBox && plainBox && centerBox.height > plainBox.height + 8,
      "The centre cover pops up above the others."
    );

    const sliderCoverBox = await bookSlider.locator("[data-book-cover]").first().boundingBox();
    assert(
      Math.abs(sliderCoverBox.width / sliderCoverBox.height - 3 / 4) < 0.04,
      "Homepage book covers are vertical 3:4 jackets."
    );
    const copyLinks = bookSlider.locator("[data-get-copy]");
    const copyCount = await copyLinks.count();
    assert(copyCount >= 4, "Every book in the row has a Get a Copy link.");
    const firstHref = await copyLinks.first().getAttribute("href");
    assert(/^\/api\/publications\/books\/\d+$/.test(firstHref || ""), "Get a Copy points at the book PDF endpoint.");
    const pdfRes = await api.get(`${base}${firstHref}`);
    assert.equal(pdfRes.status(), 200);
    assert.match(pdfRes.headers()["content-type"] || "", /application\/pdf/);
    assert.match(pdfRes.headers()["content-disposition"] || "", /attachment/);

    // Auto-slide: the strip advances on its own (paused on hover).
    await track.evaluate((el) => el.scrollTo({ left: 0 }));
    const beforeLeft = await track.evaluate((el) => Math.abs(el.scrollLeft));
    await expect
      .poll(() => track.evaluate((el) => Math.abs(el.scrollLeft)), { timeout: 12000 })
      .toBeGreaterThan(beforeLeft + 40);

    // United Times: one issue per slide, with title, writer, topics and detail.
    const utSlider = page.locator("[data-testid='united-times-slider']");
    await expect(utSlider).toBeVisible();
    const issueSlides = utSlider.locator("[data-issue-slide]");
    await expect(issueSlides).toHaveCount(6);
    await expect(utSlider.locator("[data-testid='united-times-track']")).toHaveCSS(
      "overflow-x",
      "auto"
    );
    const firstIssue = issueSlides.first();
    const coverBox = await firstIssue.locator("[data-issue-cover]").boundingBox();
    assert(coverBox, "Each slide carries a cover frame.");
    const coverRatio = coverBox.width / coverBox.height;
    assert(Math.abs(coverRatio - 3 / 4) < 0.04, `UT cover matches the vertical book size (3:4), got ${coverRatio.toFixed(2)}:1.`);
    assert(coverBox.width >= 240 && coverBox.width <= 330, "The UT cover is the same size as a book cover.");
    await expect(firstIssue).toContainText("The People's Decade");
    await expect(firstIssue).toContainText("United Pakistan");
    await expect(firstIssue).toContainText("9 topics");
    await expect(firstIssue).toContainText("84 pages");
    assert(
      (await firstIssue.innerText()).length > 180,
      "Each slide carries the full issue detail."
    );
    await utSlider.getByRole("button", { name: "Next issue" }).click();
    await expect(utSlider.getByTestId("issue-dot").nth(1)).toHaveAttribute("aria-current", "true");
    await expect(issueSlides.nth(1)).toContainText("After The Bailout");

    // Menu magic shimmer.
    await page.goto(`${base}/books`, { waitUntil: "networkidle" });
    const pageCover = page.locator("[data-book-cover]").first();
    await expect(pageCover).toBeVisible();
    const pageCoverBox = await pageCover.boundingBox();
    assert(
      Math.abs(pageCoverBox.width / pageCoverBox.height - 3 / 4) < 0.03,
      "The /books page shows vertical 3:4 book covers, not landscape."
    );
    const pageCopy = page.locator("[data-get-copy]").first();
    await expect(pageCopy).toBeVisible();
    assert(/\/api\/publications\/books\/\d+/.test((await pageCopy.getAttribute("href")) || ""));
    const magicItem = page.locator("nav .nav-magic").first();
    await expect(magicItem).toHaveCount(1);
    await magicItem.hover();
    await expect(magicItem.locator("..")).toHaveCount(1);
    assert.equal(
      await page.locator("nav .nav-magic-sparkles i").count(),
      4,
      "Sparkle dust drifts across the menu."
    );
    await page.waitForTimeout(300);
    console.log("PASS: 4-up auto book slider with centre pop-up, 1-per-row United Times detail slider, and menu magic.");    console.log("PASS: typed hero accent words with sound, menu bubbling, and the sliding books section.");
  }

  // 2. Light / dark mode: toggle, persistence, admin default, admin isolation.
  {
    const { page, context } = await visitor();
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    const shell = page.locator(".up-site");
    await expect(shell).toHaveAttribute("data-mode", "light");
    await expect(shell).toHaveCSS("background-color", "rgb(250, 250, 250)");
    await page.locator("header button[aria-label='Switch to dark mode']:visible").click();
    await expect(shell).toHaveAttribute("data-mode", "dark");
    const [r, g, b] = parseRgb(await shell.evaluate((el) => getComputedStyle(el).backgroundColor));
    assert(r < 30 && g < 30 && b < 30, "Dark mode page background must be near black.");
    const heading = page.locator("main h2").first();
    const [hr, hg, hb] = parseRgb(await heading.evaluate((el) => getComputedStyle(el).color));
    assert(hr > 200 && hg > 200 && hb > 200, "Headings must turn white in dark mode.");
    const bodyDark = parseRgb(await page.evaluate(() => getComputedStyle(document.body).backgroundColor));
    assert(bodyDark.every((v) => v < 30), "Page canvas must also be dark.");
    await page.screenshot({ path: "artifacts/home-dark.png" });
    await page.reload({ waitUntil: "networkidle" });
    await expect(shell).toHaveAttribute("data-mode", "dark");
    await page.goto(`${base}/about`, { waitUntil: "networkidle" });
    await expect(shell).toHaveAttribute("data-mode", "dark");
    await page.screenshot({ path: "artifacts/about-dark.png" });
    await page.locator("header button[aria-label='Switch to light mode']:visible").click();
    await expect(shell).toHaveAttribute("data-mode", "light");
    await page.reload({ waitUntil: "networkidle" });
    await expect(shell).toHaveAttribute("data-mode", "light");
    console.log("PASS: sun/moon toggle switches the whole site white <-> black and remembers the choice.");

    // The admin panel never turns dark because of a visitor's choice.
    await context.addCookies([{ name: "up_mode", value: "dark", url: base }]);
    await page.goto(`${base}/admin/login`, { waitUntil: "networkidle" });
    assert.deepEqual(parseRgb(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)), [250, 250, 250]);
    console.log("PASS: admin pages are isolated from the visitor's dark mode.");

    // Admin-chosen default mode applies to first-time visitors only.
    assert.equal((await setTheme({ ...DEFAULT, defaultMode: "dark" })).status(), 200);
    const first = await visitor();
    await first.page.goto(`${base}/`, { waitUntil: "networkidle" });
    await expect(first.page.locator(".up-site")).toHaveAttribute("data-mode", "dark");
    await first.page.locator("header button[aria-label='Switch to light mode']:visible").click();
    await first.page.reload({ waitUntil: "networkidle" });
    await expect(first.page.locator(".up-site")).toHaveAttribute("data-mode", "light");
    assert.equal((await setTheme({ ...DEFAULT, defaultMode: "sepia" })).status(), 400, "Unknown modes are rejected.");
    const kept = (await (await api.get(`${base}/api/admin/settings`)).json()).data.theme;
    assert.equal(kept.defaultMode, "dark", "A rejected change must not alter the saved mode.");
    assert.equal((await setTheme(DEFAULT)).status(), 200);
    const reset = (await (await api.get(`${base}/api/admin/settings`)).json()).data.theme;
    assert.equal(reset.defaultMode, "light");
    console.log("PASS: admin default mode is honoured; the visitor's own choice wins; bad values are rejected.");
  }

  // 3. Rounded corners everywhere.
  {
    const { page } = await visitor();
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    assert((await radius(page.locator(".pillar-home-card").first())) >= 12, "Pillar cards must be rounded.");
    assert((await radius(page.locator("main button").first())) >= 8, "Buttons must be rounded.");
    assert((await radius(page.locator("main [class*='aspect-']").first())) >= 10, "Image frames must be rounded.");
    await page.goto(`${base}/contact`, { waitUntil: "networkidle" });
    assert((await radius(page.locator("main input").first())) >= 8, "Inputs must be rounded.");
    assert((await radius(page.locator("main form").locator("..").first())) >= 12, "Form card must be rounded.");
    await page.locator("[data-testid='btn-join-nav']").click();
    assert((await radius(page.locator("[role='dialog'] > div").first())) >= 12, "Dialogs must be rounded.");
    await page.keyboard.press("Escape");
    await page.goto(`${base}/ideologies/socialism`, { waitUntil: "networkidle" });
    assert((await radius(page.locator(".pillar-tab").first())) >= 8, "Pillar tabs must be rounded.");
    assert((await radius(page.locator(".pillar-principle").first())) >= 12, "Principles must be rounded.");
    console.log("PASS: cards, buttons, inputs, image frames, dialogs and pillar boxes all have rounded corners.");
  }

  // 4. Footer: real sunset photograph only (no flag overlay), rounded sides (tint style still available).
  {
    const { page } = await visitor();
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    const art = page.locator("[data-testid='footer-art']");
    await art.scrollIntoViewIfNeeded();
    await expect(art.locator("img.footer-photo")).toHaveAttribute("src", /footer-sunset/);
    await expect(art.locator("img")).toHaveCount(1, "The footer must show only the background photograph.");
    await expect(art.locator("img.footer-flag")).toHaveCount(0, "The flag overlay must be removed.");
    await expect.poll(() => art.locator("img.footer-photo").evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(art.locator("img.footer-photo")).toHaveCSS("mix-blend-mode", "normal");
    await expect(art).not.toHaveClass(/footer-art--tint/);
    assert((await radius(page.locator("footer.footer-shell"))) >= 20, "Footer sides must be rounded.");
    const footerBox = await page.locator("footer.footer-shell").boundingBox();
    const mainBox = await page.locator("main").boundingBox();
    const vw = await page.evaluate(() => innerWidth);
    assert(footerBox && footerBox.x >= 8 && footerBox.x + footerBox.width <= vw - 8, "Footer needs a side gap on desktop.");
    assert(mainBox && footerBox && footerBox.y - (mainBox.y + mainBox.height) >= 24, "Footer needs a gap above it.");
    await page.locator("footer").screenshot({ path: "artifacts/footer-photo.png" });

    const footerSettings = (await (await api.get(`${base}/api/admin/settings`)).json()).data.footer;
    try {
      const tinted = await api.patch(`${base}/api/admin/settings`, {
        data: { key: "footer", value: { ...footerSettings, backgroundMode: "tint", backgroundImage: "/images/footer-fist.svg" } },
      });
      assert.equal(tinted.status(), 200);
      await page.reload({ waitUntil: "networkidle" });
      const tintArt = page.locator("[data-testid='footer-art']");
      await expect(tintArt).toHaveClass(/footer-art--tint/);
      await expect(tintArt.locator("img.footer-photo")).toHaveCSS("mix-blend-mode", "multiply");
      await expect(tintArt.locator("img.footer-flag")).toHaveCount(0);
      await expect(tintArt).toHaveCSS("background-color", "rgb(197, 48, 48)");
    } finally {
      await api.patch(`${base}/api/admin/settings`, { data: { key: "footer", value: footerSettings } });
    }
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("[data-testid='footer-art'] img.footer-photo")).toHaveAttribute("src", /footer-sunset/);
    // Mobile: still rounded, with side gaps and centered content.
    await page.setViewportSize({ width: 360, height: 900 });
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    const mobileFooter = page.locator("footer.footer-shell");
    await mobileFooter.scrollIntoViewIfNeeded();
    assert((await radius(mobileFooter)) >= 20, "Footer must stay rounded on mobile.");
    const mBox = await mobileFooter.boundingBox();
    const mMain = await page.locator("main").boundingBox();
    assert(mBox && mBox.x >= 8 && mBox.x + mBox.width <= 360 - 8, "Footer needs side gaps on mobile.");
    assert(mMain && mBox && mBox.y - (mMain.y + mMain.height) >= 20, "Footer needs a gap above it on mobile.");
    await expect(mobileFooter.locator("div.col-span-2").first()).toHaveCSS("text-align", "center");
    await expect(mobileFooter.locator("h4").first().locator("..")).toHaveCSS("text-align", "center");
    const grid = mobileFooter.locator(".grid").first();
    assert((await grid.evaluate((el) => parseFloat(getComputedStyle(el).rowGap))) >= 30, "Mobile footer columns need a comfortable gap.");
    await mobileFooter.screenshot({ path: "artifacts/footer-mobile.png" });
    await page.setViewportSize({ width: 1440, height: 1000 });

    console.log("PASS: footer shows only the sunset photo, rounded sides + gaps on desktop/mobile, centered mobile columns, tint style still works.");
  }

  // 4b. Animated hero words, matching pictures, typing sound and rounded sides.
  {
    const { page } = await visitor();
    await page.addInitScript(() => {
      window.__tkSounds = 0;
      const Original = window.AudioContext || window.webkitAudioContext;
      if (Original) {
        class Tracked extends Original {
          createOscillator() {
            const osc = super.createOscillator();
            const start = osc.start.bind(osc);
            osc.start = (...args) => { window.__tkSounds += 1; return start(...args); };
            return osc;
          }
        }
        window.AudioContext = Tracked;
      }
    });
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    const hero = page.locator("[data-testid='hero-section']");
    assert((await radius(hero)) < 8, "Homepage hero must be full-bleed, not rounded.");
    const heroBox = await hero.boundingBox();
    const width = await page.evaluate(() => innerWidth);
    assert(heroBox && heroBox.x <= 1 && heroBox.width >= width - 2, "Hero must fill the full viewport width.");
    await expect(hero.locator("img[data-active='true']")).toHaveCount(1);
    await expect(hero.locator("img[data-word='People.']")).toHaveAttribute("src", /hero-rally/);
    const word = page.locator("[data-testid='hero-word']");
    await expect(word).toHaveText("People.");
    const backgrounds = page.locator("[data-testid='hero-backgrounds'] img");
    await expect(backgrounds).toHaveCount(5);
    for (const [w, img] of [["People.", "hero-rally"], ["Workers.", "hero-workers"], ["Nation.", "hero-nation"], ["Youth.", "hero-youth"], ["Farmers.", "hero-farmers"]]) {
      await expect(page.locator(`img[data-word='${w}']`)).toHaveAttribute("src", new RegExp(img));
    }
    // A user gesture unlocks the locally-generated "tk tk tk" clicks.
    await page.mouse.click(20, 300);
    await expect.poll(() => page.evaluate(() => window.__tkSounds)).toBeGreaterThan(0);
    await expect.poll(() => word.getAttribute("data-word"), { timeout: 15000 }).toBe("Workers.");
    await expect(word).toHaveText("Workers.");
    await expect(page.locator("img[data-word='Workers.']")).toHaveAttribute("data-active", "true");
    await expect(page.locator("img[data-word='People.']")).toHaveAttribute("data-active", "false");
    await expect(page.locator("[data-testid='hero-sound-toggle']")).toHaveAttribute("aria-pressed", "true");
    await page.locator("[data-testid='hero-sound-toggle']").click();
    await expect(page.locator("[data-testid='hero-sound-toggle']")).toHaveAttribute("aria-pressed", "false");
    await page.screenshot({ path: "artifacts/hero-workers.png" });
    console.log("PASS: typed words rotate with matching photos, tk-tk sound, sound toggle and rounded hero.");

    // "Our Story / Party History" hero: rounded sides and animation.
    await page.goto(`${base}/history`, { waitUntil: "networkidle" });
    await expect(page.locator(".page-hero")).toContainText("Party History");
    const innerHeroBox = await page.locator(".page-hero").boundingBox();
    const innerHeroWidth = await page.evaluate(() => innerWidth);
    assert(innerHeroBox && innerHeroBox.x <= 1 && innerHeroBox.width >= innerHeroWidth - 2, "Inner-page hero must be full-bleed across every page.");
    assert((await radius(page.locator(".page-hero"))) < 8, "Hero sides must not be rounded.");
    await expect(page.locator(".page-hero .hero-animate-in")).toHaveCSS("animation-name", "hero-fade-up");
    await expect(page.locator(".page-hero .hero-glow")).toHaveCSS("animation-name", "hero-drift");
    await expect(page.locator(".page-hero .hero-line")).toHaveCSS("animation-name", "hero-line");
    await page.screenshot({ path: "artifacts/history-hero.png" });
    // Every inner page hero carries its own background picture (CMS-managed).
    for (const route of ["/about", "/history", "/hierarchy", "/central-president", "/roadmap", "/books", "/columns", "/news", "/gallery", "/social", "/contact", "/ideologies/socialism", "/manifesto/education"]) {
      await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
      const heroPhoto = page.locator(".page-hero img");
      await expect(heroPhoto).toHaveCount(1);
      await expect(heroPhoto).toHaveAttribute("src", /\/images\//);
      await expect(heroPhoto).toHaveAttribute("aria-hidden", "true");
    }
    console.log("PASS: Our Story / Party History hero is full-bleed and animated; every page hero has its own picture.");
  }

  // 5. Real channel videos: main player, slider promotion, overlay playlist.
  {
    const { page } = await visitor();
    const all = (await (await api.get(`${base}/api/admin/collection/videos`)).json()).data;
    const seeded = all.filter((v) => v.youtubeId === "NuI5DPXhKRA");
    assert.equal(seeded.length, 1, "The supplied podcast video must be present.");
    assert.equal(seeded[0].status, "published");
    assert.equal(seeded[0].sortOrder, 1);
    assert.match(seeded[0].title, /Complete Podcast/);
    assert(all.length >= 30, "The verified channel videos must be seeded.");
    assert(all.every((v) => v.status === "published"));
    assert(all.every((v) => v.isFeaturedHome));

    // Empty state when all videos are drafts (restored afterwards).
    for (const video of all) await api.patch(`${base}/api/admin/collection/videos/${video.id}`, { data: { status: "draft" } });
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    await expect(page.locator("#podcast")).toContainText("Our podcast videos will appear here.");
    await expect(page.locator("#podcast a[href='https://www.youtube.com/@unitedpakistanofficial']").first()).toBeVisible();
    for (const video of all) await api.patch(`${base}/api/admin/collection/videos/${video.id}`, { data: { status: "published" } });

    // The supplied video plays right in the big player; all other real videos are in the slider.
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    const main = page.locator("#podcast [data-testid='video-main']");
    const slider = page.locator("#podcast [data-testid='video-slider']");
    const cards = slider.locator("button.video-card");
    await expect(main).toContainText("Complete Podcast");
    await expect(cards).toHaveCount(all.length - 1);
    await expect(cards.first()).toContainText("The Philosophical, Ideological");
    await expect(cards.first().locator("img[src*='i.ytimg.com/vi/TazVz4AyKsw']")).toHaveCount(1);
    await main.locator("button[aria-label^='Play video']").click();
    await expect(main.locator("iframe")).toHaveAttribute("src", /youtube-nocookie\.com\/embed\/NuI5DPXhKRA\?.*autoplay=1/);

    // Slider arrows scroll the real videos.
    await expect(slider.getByRole("button", { name: "Previous videos" })).toBeDisabled();
    await expect(slider.getByRole("button", { name: "Next videos" })).toBeEnabled();
    await slider.getByRole("button", { name: "Next videos" }).click();
    await expect.poll(() => slider.locator(".video-track").evaluate((el) => Math.abs(el.scrollLeft))).toBeGreaterThan(50);
    await expect(slider.getByRole("button", { name: "Previous videos" })).toBeEnabled();
    await slider.locator(".video-track").evaluate((el) => el.scrollTo({ left: 0 }));
    await expect(slider.getByRole("button", { name: "Previous videos" })).toBeDisabled();

    // Clicking a slider video moves it into the MAIN player above and plays there — no pop-up.
    await cards.first().click();
    await expect(main.locator("[data-testid='video-main-title']")).toHaveText(/The Philosophical, Ideological/);
    await expect(main.locator("iframe")).toHaveAttribute("src", /youtube-nocookie\.com\/embed\/TazVz4AyKsw\?.*autoplay=1/);
    assert.equal(await page.getByRole("dialog").count(), 0, "Slider clicks must play in the main player, not a pop-up.");
    await expect(cards).toHaveCount(all.length - 1, "The previous main video moves into the slider.");
    await expect(slider).toContainText("Complete Podcast");
    await expect.poll(() => main.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return r.top >= -20 && r.top < innerHeight * 0.5;
    })).toBe(true, "The main player scrolls into view after a slider click.");
    assert((await radius(cards.first())) >= 12, "Slider cards must be rounded.");
    await page.screenshot({ path: "artifacts/video-promoted.png" });

    // A second click keeps swapping into the same main player, one by one.
    const nextTitle = await cards.nth(3).locator("span.font-display").first().textContent();
    await slider.locator("button.video-card").nth(3).click();
    await expect(main.locator("[data-testid='video-main-title']")).toHaveText(nextTitle);
    await expect(main.locator("iframe")).toHaveCount(1);

    // Validation and link normalisation (video, playlist, auto-mix rejected).
    const invalid = await createVideo({ title: "Bad link", youtubeId: "not a youtube link", status: "published" });
    assert.equal(invalid.status, 400);
    assert.match(invalid.body.error, /valid YouTube/i);
    const mix = await createVideo({ title: "Mix", youtubeId: "https://www.youtube.com/playlist?list=RDabcdefghijklmnop", status: "published" });
    assert.equal(mix.status, 400, "Auto-generated mixes cannot be embedded.");
    const one = await createVideo({
      title: "Leadership Podcast: The Road Ahead",
      youtubeId: "https://youtu.be/dQw4w9WgXcQ?t=5",
      leaderName: "Dr. Sana Tariq",
      leaderRole: "Bureau Chair",
      duration: "42:10",
      description: "A conversation about the next phase of the movement.",
      sortOrder: 100,
      status: "published",
    });
    assert.equal(one.status, 201);
    assert.equal(one.body.data.youtubeId, "dQw4w9WgXcQ");
    const LIST = "PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf";
    const series = await createVideo({ title: "Full Series Playlist", youtubeId: `https://www.youtube.com/playlist?list=${LIST}`, sortOrder: 101, status: "published" });
    assert.equal(series.body.data.kind, "playlist");
    assert.equal(series.body.data.playlistId, LIST);
    const draft = await createVideo({ title: "Hidden draft video", youtubeId: "e-ORhEE9VVg", sortOrder: 102, status: "draft" });
    assert.equal(draft.status, 201);

    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    await expect(cards).toHaveCount(all.length + 2 - 1);
    assert.equal(await page.getByText("Hidden draft video").count(), 0, "Drafts must stay hidden.");
    const leaderCard = slider.locator("button.video-card", { hasText: "Leadership Podcast: The Road Ahead" }).first();
    await expect(leaderCard).toContainText("Dr. Sana Tariq");
    await expect(leaderCard.locator("img[src*='/images/archive/']")).toHaveCount(1);
    await expect(leaderCard.locator("[data-testid='verified-badge']")).toHaveCount(1, "Badge belongs next to the leader name.");
    await expect(leaderCard.locator("span.font-bold [data-testid='verified-badge']")).toHaveCount(1);

    // A YouTube playlist entry also plays in the main player when clicked.
    await slider.locator("button.video-card", { hasText: "Full Series Playlist" }).first().scrollIntoViewIfNeeded();
    await slider.locator("button.video-card", { hasText: "Full Series Playlist" }).first().click();
    await expect(main.locator("[data-testid='video-main-title']")).toHaveText("Full Series Playlist");
    await expect(main.locator("iframe")).toHaveAttribute("src", new RegExp(`embed/videoseries\\?list=${LIST}`));
    assert.equal(await page.getByRole("dialog").count(), 0);

    // "Play all" still offers the continuous playlist / pop-up option.
    await page.locator("[data-testid='play-all']").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("iframe")).toHaveAttribute(
      "src",
      /embed\/NuI5DPXhKRA\?.*autoplay=1&playlist=TazVz4AyKsw,bC0c8xSV7r8,Vb1LLuLPTFc/
    );
    await expect(dialog.locator("[data-testid='playlist-item']")).toHaveCount(all.length + 1);
    await dialog.locator("[data-testid='playlist-item']").nth(2).click();
    await expect(dialog.locator("iframe")).toHaveAttribute("src", /embed\/bC0c8xSV7r8\?/);
    await page.screenshot({ path: "artifacts/video-playlist.png" });
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // Social page shows the same main player + slider.
    await page.goto(`${base}/social`, { waitUntil: "networkidle" });
    await expect(page.locator("main [data-testid='video-main']")).toContainText("Complete Podcast");
    await expect(page.locator("main [data-testid='video-slider'] button.video-card")).toHaveCount(all.length + 2 - 1);

    // Phones: sideways slider, no page overflow, full-width first card.
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    const track = page.locator("#podcast .video-track");
    await track.scrollIntoViewIfNeeded();
    assert(await track.evaluate((el) => el.scrollWidth > el.clientWidth + 100), "Slider must scroll sideways on phones.");
    const firstBox = await track.locator("button.video-card").first().boundingBox();
    assert(firstBox && firstBox.x >= 0 && firstBox.x + firstBox.width <= 360, "First slider card fits the phone screen.");
    await page.screenshot({ path: "artifacts/video-mobile.png" });

    // Admin: playlist links are normalised, pre-filled when editing, and manageable.
    const promoted = await api.patch(`${base}/api/admin/collection/videos/${series.body.data.id}`, {
      data: { youtubeId: `https://www.youtube.com/watch?v=jNQXAC9IVRw&list=${LIST}` },
    });
    assert.equal(promoted.status(), 200);
    const row = (await promoted.json()).data;
    assert.equal(row.kind, "playlist");
    assert.equal(row.youtubeId, "jNQXAC9IVRw");
    assert.equal(row.playlistId, LIST);
    const adminPage = await adminContext.newPage();
    adminPage.on("pageerror", (error) => errors.push(`${adminPage.url()} — ${error.message}`));
    await adminPage.goto(`${base}/admin`, { waitUntil: "networkidle" });
    await adminPage.getByRole("button", { name: "Podcast Videos" }).click();
    const rowEl = adminPage.locator("tr", { hasText: "Full Series Playlist" });
    await expect(rowEl).toContainText("playlist");
    await rowEl.getByTitle("Edit").click();
    await expect(adminPage.getByText("YouTube Video or Playlist Link")).toBeVisible();
    await expect(adminPage.locator("input[placeholder^='https://www.youtube.com']")).toHaveValue(new RegExp(`list=${LIST}`));
    await adminPage.close();
    console.log("PASS: 30 real channel videos, slider click → main player, playlists, Play all, Social page, phones and admin manager.");
  }

  // 6. Small screens, dark mode: no overflow and the toggle stays reachable.
  {
    const { page, context } = await visitor({ width: 360, height: 800 });
    await context.addCookies([{ name: "up_mode", value: "dark", url: base }]);
    for (const route of ["/", "/social", "/ideologies/secularism", "/contact"]) {
      await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `No overflow on ${route} at 360px`);
    }
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    await expect(page.locator("header button[aria-label^='Switch to']:visible").first()).toBeVisible();
    await page.screenshot({ path: "artifacts/home-dark-mobile.png" });
    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      const burger = await page.locator("[data-testid='mobile-menu-toggle']").boundingBox();
      assert(burger && burger.x >= 0 && burger.x + burger.width <= width, `Menu button must be fully visible at ${width}px.`);
      const toggle = await page.locator("header button[aria-label^='Switch to']:visible").first().boundingBox();
      assert(toggle && toggle.x >= 0 && toggle.x + toggle.width <= width, `Mode toggle must be fully visible at ${width}px.`);
      const brand = await page.locator("header .brand-wordmark").boundingBox();
      assert(brand && brand.x + brand.width <= toggle.x, `Brand must not collide with controls at ${width}px.`);
    }
    await page.setViewportSize({ width: 360, height: 800 });
    await page.locator("[data-testid='mobile-menu-toggle']").click();
    await expect(page.getByRole("button", { name: "Switch to light mode" }).last()).toBeVisible();
    await page.screenshot({ path: "artifacts/home-dark-mobile-menu.png" });
    console.log("PASS: mobile dark mode — no overflow, toggle reachable.");
  }

  assert.deepEqual(errors, [], `Browser errors:\n${errors.join("\n")}`);
  console.log("ALL FEATURE CHECKS PASSED.");
} finally {
  try {
    for (const id of createdVideoIds) await api.delete(`${base}/api/admin/collection/videos/${id}`);
    if (seededId) await api.patch(`${base}/api/admin/collection/videos/${seededId}`, { data: { status: "published" } });
    await setTheme(DEFAULT);
    await api.post(`${base}/api/admin/auth/logout`);
  } catch {
    // the wrapper restores state as a final safeguard
  }
  await browser.close();
}
