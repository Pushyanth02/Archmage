import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const url = process.env.PAGES_TEST_URL ?? "http://127.0.0.1:4173/Archmage/";
const browser = await chromium.launch({
  executablePath: process.env.TUTORIAL_BROWSER_PATH,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const ctx = await browser.newContext({
  viewport: { width: 1180, height: 720 },
});
try {
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(90000);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const hub = async () => {
    await button("Play").waitFor();
    await page
      .locator('[aria-label^="Opening the rift"]')
      .waitFor({ state: "hidden" });
  };
  const data = async () => {
    await button("Settings").click();
    await button("Data").click();
  };
  await page.goto(url);
  await hub();
  await button("Daily seed").click();
  assert.match(
    await button("Edit seed").innerText(),
    /v2-day-\d{4}-\d{2}-\d{2}/i,
  );
  await data();
  if (process.env.NEXT_PUBLIC_DIAGNOSTICS !== "off") {
    await button("Preview diagnostics").click();
    await button("Dismiss preview").click();
    await button("Preview diagnostics").click();
    const preview = await page.getByLabel("Diagnostic report").textContent();
    assert.deepEqual(Object.keys(JSON.parse(preview)).sort(), ["samples", "version"]);
    const report = page.waitForEvent("download");
    await button("Download report").click();
    assert.equal(await readFile(await (await report).path(), "utf8"), preview);
    await button("Dismiss preview").click();
    console.log("PASS local diagnostics, cancellation and exact preview download");
  }
  const downloaded = page.waitForEvent("download");
  await button("Export slot 1").click();
  const file = await (await downloaded).path();
  const input = page.locator("input[type=file]");
  await input.setInputFiles(file);
  await button("Replace slot 2").waitFor();
  await button("Cancel").click();
  await input.setInputFiles(file);
  await button("Replace slot 2").click();
  await page.getByText(/Saved to slot 2/).waitFor();
  console.log(
    "PASS daily seed, export, preview, cancel and inactive slot import",
  );
  await button("Save for offline play").click();
  await button("Remove offline copy").waitFor({ timeout: 150000 });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await ctx.setOffline(true);
  await page.reload();
  await hub();
  await data();
  await button("Remove offline copy").waitFor();
  await button("Close settings").click();
  const loadedModels = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .filter((r) => r.name.endsWith(".glb"))
      .map((r) => r.name),
  );
  assert.ok(loadedModels.some((url) => url.endsWith("/mage.glb")));
  await button("Play").click();
  await page.locator("[data-hud-wave]").waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS disconnected reload and solo run on Pages");
  await ctx.setOffline(false);
  await page.reload();
  await hub();
  await data();
  await button("Remove offline copy").click();
  await button("Save for offline play").waitFor();
  assert.equal(
    await page.evaluate(async () =>
      (await caches.keys()).some((k) => k.startsWith("archmage-")),
    ),
    false,
  );
  console.log("PASS offline removal");
} finally {
  await browser.close();
}
