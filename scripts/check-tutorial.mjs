// Run against a served production build, including a Pages subpath if supplied.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({
  executablePath: process.env.TUTORIAL_BROWSER_PATH,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const url = process.env.TUTORIAL_TEST_URL ?? "http://localhost:3000/";
const sizes = [
  [1440, 900],
  [1280, 720],
  [1024, 768],
  [768, 1024],
  [844, 390],
  [640, 360],
  [568, 320],
  [390, 844],
  [320, 568],
];

async function exercise(touch) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: touch ? "reduce" : "no-preference",
  });
  if (touch) {
    // Emulate a mobile browser that exposes the API but refuses the lock.
    await page.addInitScript(() => {
      window.landscapeAttempts = [];
      screen.orientation.lock = async (direction) => {
        window.landscapeAttempts.push({ direction, fullscreen: !!document.fullscreenElement });
        throw new DOMException("Lock unavailable", "NotSupportedError");
      };
    });
  }
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text().slice(0, 200));
  });
  page.setDefaultTimeout(45000);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const waitFor = (label) =>
    page.locator(".field-lesson").getByText(label, { exact: true }).waitFor();
  const resize = async (width, height) => {
    // Mobile combat enters fullscreen on a user gesture. Chromium refuses
    // Browser.setWindowBounds until the document has left fullscreen.
    await page.evaluate(async () => {
      if (document.fullscreenElement) await document.exitFullscreen();
    });
    await page.setViewportSize({ width, height });
    await page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done())),
        ),
    );
  };
  await page.goto(url);
  await button("Play").waitFor();
  await page
    .locator('[aria-label^="Opening the rift"]')
    .waitFor({ state: "hidden" });
  await page.evaluate(() => document.fonts.ready);
  for (const [w, h] of sizes) {
    await resize(w, h);
    const issues = await page.locator(".citadel").evaluate((menu) => {
      const bad = [];
      if (menu.scrollWidth > innerWidth + 1) bad.push("horizontal scroll");
      for (const b of menu.querySelectorAll("button")) {
        const r = b.getBoundingClientRect();
        if (r.left < -1 || r.right > innerWidth + 1) bad.push(b.textContent);
      }
      if (innerWidth > innerHeight) {
        for (const b of menu.querySelectorAll(".entry button, .library button")) {
          if (b.getBoundingClientRect().bottom > innerHeight) bad.push("action below fold");
        }
      }
      return bad;
    });
    assert.deepEqual(issues, [], `title at ${w}×${h}: ${issues}`);
  }
  const rotate = button("Switch to landscape");
  assert.equal(await rotate.isVisible(), touch);
  if (touch) {
    const attempts = await page.evaluate(() => window.landscapeAttempts);
    assert.equal(attempts[0]?.direction, "landscape", "prefer landscape on launch");
  }
  // Exercise the compact menu at the smallest width before starting combat.
  const decodeArt = async (selector) => {
    const count = await page.locator(selector).evaluateAll(async (images) => {
      await Promise.all(images.map((image) => image.decode()));
      return images.length;
    });
    assert.ok(count > 0, `No artwork found for ${selector}`);
  };
  await decodeArt(".profile-icon img, .library img");
  assert.ok(await page.getByRole("progressbar", { name: "Level progress" }).isVisible());
  await button("Codex").click();
  const codex = page.getByRole("dialog", { name: "The Codex" });
  await codex.waitFor();
  const title = codex.getByRole("heading", { name: "The Codex" });
  assert.ok(await title.evaluate((el) => el.scrollWidth <= el.clientWidth), "Codex heading clipped");
  await decodeArt(".codex-list img");
  await button("Edit loadout").click();
  await page.locator(".trial-grid").first().waitFor();
  await button("Done").click();
  await page.locator(".trial-panel").waitFor({ state: "hidden" });
  await codex.waitFor();
  await codex.getByLabel("Codex section", { exact: true }).selectOption("spells");
  await codex.getByText("Aether", { exact: true }).first().waitFor();
  await decodeArt(".codex-list .school-emblem img");
  await button("Back to the gate").click();
  await codex.waitFor({ state: "hidden" });
  // The first tap can already be transitioning the browser to fullscreen.
  // Pick the play viewport before that gesture and keep it for the lesson.
  await resize(...(touch ? [844, 390] : [1280, 720]));
  await button("Tutorial").click();
  await button("Start tutorial").waitFor();
  await button("Start tutorial").click();
  await waitFor("Find your footing");
  if (touch) {
    await page.waitForFunction(() => window.landscapeAttempts.some(
      (attempt) => attempt.direction === "landscape" && attempt.fullscreen,
    ));
    assert.equal(await rotate.isVisible(), false);
  }
  // Lesson text appears before the title and its portal finish fading.
  // Input sent to the exiting dialog is intentionally ignored by GameShell.
  await page.locator(".citadel").waitFor({ state: "hidden" });
  await page.locator('[role="dialog"]').waitFor({ state: "hidden" });
  if (touch) {
    const zone = await page.locator(".tc-root > div:first-child").boundingBox();
    const session = await page.context().newCDPSession(page);
    // Playwright's tap() has no drag/hold. Send touch sequences to the actual stick.
    const send = (type, x, y) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y }],
      });
    const x = zone.x + zone.width / 3,
      y = zone.y + zone.height / 2;
    await send("touchStart", x, y);
    await send("touchMove", x + 62, y);
    await waitFor("Cast a spell");
    await send("touchEnd");
    const hold = async (label) => {
      const box = await button("Hold to cast").boundingBox();
      await send("touchStart", box.x + box.width / 2, box.y + box.height / 2);
      await waitFor(label);
      await send("touchEnd");
    };
    await hold("Change elements");
    await button("Cycle spell").tap();
    await hold("Blink to safety");
    await button("Blink").tap();
  } else {
    await page.keyboard.down("d");
    await waitFor("Cast a spell");
    await page.keyboard.up("d");
    await page.waitForFunction(() =>
      document.elementFromPoint(780, 300)?.matches("[data-game-surface]"),
    );
    await page.mouse.move(780, 300);
    await page.mouse.down();
    await waitFor("Change elements");
    await page.mouse.up();
    await page.keyboard.press("2");
    await page.mouse.down();
    await waitFor("Blink to safety");
    await page.mouse.up();
    await page.keyboard.press("Space");
  }
  await button("Start wave one").click();
  await page.locator(".field-lesson").waitFor({ state: "hidden" });
  await page.locator("[data-hud-wave]").waitFor();
  for (const [w, h] of sizes.slice(0, 6)) {
    if (touch && w < h) continue;
    await resize(w, h);
    const clear = await page.evaluate(() => {
      const box = (key) =>
        document
          .querySelector("[data-hud-" + key + "]")
          .getBoundingClientRect();
      const wave = box("wave");
      return (
        box("vitals").right <= wave.left && box("score").left >= wave.right
      );
    });
    assert.ok(clear, `HUD overlap at ${w}×${h}`);
  }
  if (touch) {
    await resize(390, 844);
    const fallback = button("Continue in portrait");
    await fallback.waitFor();
    await resize(844, 390);
    await fallback.waitFor({ state: "hidden" });
    await page.locator(".tc-root").waitFor();
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    "PASS",
    touch ? "touch" : "keyboard",
    "tutorial, menu widths and HUD clearance",
  );
}

try {
  await exercise(false);
  await exercise(true);
} finally {
  await browser.close();
}
