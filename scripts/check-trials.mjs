import assert from "node:assert/strict";
import { chromium } from "playwright";
const url = process.env.TUTORIAL_TEST_URL ?? "http://127.0.0.1:4173/Archmage/";
const seconds = Number(process.env.SOAK_SECONDS ?? 0);
assert.ok(
  Number.isFinite(seconds) && seconds >= 0,
  "SOAK_SECONDS must be a nonnegative number",
);
// Limit comparison runs to controls shared with the previous release. The
// regular CI path still exercises the full Codex, pack and diagnostics flows.
const compare = process.env.PERF_COMPARE === "1";
if (compare) assert.ok(seconds > 0, "Set SOAK_SECONDS to measure a comparison");
const nativeGPU = process.env.PERF_GPU === "native";
const browser = await chromium.launch({
  headless: !nativeGPU,
  executablePath: process.env.TUTORIAL_BROWSER_PATH,
  args: nativeGPU
    ? []
    : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 960, height: 580 } });
page.setDefaultTimeout(90000);
const errors = [];
page.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.message);
});
const button = (name) => page.getByRole("button", { name, exact: true });
const progress = () =>
  page.evaluate(() => {
    const data = JSON.parse(
      localStorage.getItem("archmage-rift3d-slot-v3:0") ?? "{}",
    );
    return [
      data.glyphs ?? 0,
      data.seenEnemies ?? [],
      data.seenBosses ?? [],
      data.seenSpells ?? [],
      data.bestWave ?? 0,
      data.bestScore ?? 0,
    ];
  });
const screenshot = async (name) => {
  if (process.env.SHOT_DIR)
    await page.screenshot({ path: process.env.SHOT_DIR + "/" + name + ".jpg" });
};
try {
  // Isolated browser profile with one discovery to check the Codex shortcut.
  if (!compare) await page.addInitScript(() => {
    localStorage.setItem("archmage-rift3d-slot-v3:0", JSON.stringify({
      version: 3, seenEnemies: ["goblin"], seenBosses: [],
    }));
  });
  await page.goto(url);
  await button("Trials").waitFor();
  await page
    .locator('[aria-label^="Opening the rift"]')
    .waitFor({ state: "hidden" });
  const bootMs = await page.evaluate(() => Math.round(performance.now()));
  const before = await progress();
  const mode = page.getByLabel("Trial mode", { exact: true });
  if (compare) {
    await button("Trials").click();
  } else {
    await button("Codex").click();
    const section = page.getByLabel("Codex section", { exact: true });
    await section.selectOption("bestiary");
    await page.locator(".practice-link").first().click();
    assert.equal(await mode.inputValue(), "training");
    assert.equal(await page.getByLabel("Practice target", { exact: true }).inputValue(), "goblin");
    await button("Done").click();
    assert.equal(await section.inputValue(), "bestiary");
    await button("Back to the gate").click();
    await button("Trials").click();
    await button("Controls").click();
    await page.getByLabel("Trial hall language").selectOption("es");
    await button("Expedición").click();
    await page.getByLabel("Modo de prueba").selectOption("training");
    await page.getByText(/Practica contra un enemigo/).waitFor();
    assert.equal(await page.getByLabel("Objetivo de práctica").locator("option").count(), 35);
    await button("Controles").click();
    await page.getByLabel("Idioma de la sala de pruebas").selectOption("en");
    await button("Expedition").click();
    await mode.selectOption("rush");
    assert.ok(await button("Start run").isDisabled());
    await mode.selectOption("custom");
    const pack = page.locator('input[type="file"]:visible');
    for (const valid of [false, true]) {
      await pack.setInputFiles({
        name: "rules.json",
        mimeType: "application/json",
        buffer: Buffer.from(
          JSON.stringify({
            version: 1,
            health: 1,
            speed: 1,
            damage: valid ? 1 : 999,
          }),
        ),
      });
      await page.getByText(valid ? /Pack verified/ : /Invalid pack/).waitFor();
      assert.equal(await button("Start run").isEnabled(), valid);
    }
  }
  await mode.selectOption("training");
  const target = page.getByLabel("Practice target", { exact: true });
  assert.equal(await target.locator("option").count(), 35);
  await target.selectOption("juggernaut");
  await page.getByLabel(/Fateweaver/).check();
  await button("Weekly").click();
  const week = page.getByText(/v2-week-/);
  await week.waitFor();
  const seed = (await week.innerText()).split(" ")[0];
  await screenshot("hall");
  await button("Loadout").first().click();
  const grid = page.locator(".trial-grid");
  const first = grid.first().locator("button").first();
  const initial = await first.innerText();
  await grid.last().locator("button").last().click();
  assert.notEqual(initial, await first.innerText());
  const started = performance.now();
  await button("Start run").click();
  await page.locator("[data-hud-wave]").waitFor();
  const hudMs = Math.round(performance.now() - started);
  console.log("Training started");
  await page.keyboard.down("a");
  await page.mouse.move(720, 255);
  await page.keyboard.press("Space");
  await page.waitForTimeout(1300);
  await page.keyboard.up("a");
  await page.waitForFunction(
    () => Number(document.querySelector("[data-hud-foes]")?.textContent) > 0,
  );
  await page.evaluate(async () => {
    for (let i = 0; i < 36; i++) await new Promise(requestAnimationFrame);
  });
  await page
    .getByText(/Practice · Void Juggernaut/)
    .waitFor({ state: "attached" });
  await screenshot("battle");
  if (seconds > 0) {
    const stats = await page.evaluate(async (duration) => {
      const gl = [...document.querySelectorAll("canvas")]
        .map((c) => c.getContext("webgl2"))
        .find(Boolean);
      const lose = gl.getExtension("WEBGL_lose_context");
      const debug = gl.getExtension("WEBGL_debug_renderer_info");
      const renderer = gl.getParameter(
        debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER,
      );
      if (!lose) throw Error("No context loss extension");
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(Error("Context restore timed out")),
          30000,
        );
        gl.canvas.addEventListener(
          "webglcontextrestored",
          () => {
            clearTimeout(timeout);
            resolve();
          },
          { once: true },
        );
        gl.canvas.addEventListener(
          "webglcontextlost",
          () => setTimeout(() => lose.restoreContext(), 500),
          { once: true },
        );
        lose.loseContext();
      });
      const times = [];
      const buckets = [];
      const dimensions = [];
      let previousWidth = -1, previousHeight = -1;
      const canvas = gl.canvas;
      const frame = () => new Promise((r) => requestAnimationFrame(r));
      let last = await frame(),
        start = last;
      while (last - start < duration * 1000) {
        const now = await frame();
        const elapsed = last - start;
        const bucket = Math.floor(elapsed / 10000);
        (buckets[bucket] ??= []).push(now - last);
        if (canvas.width !== previousWidth || canvas.height !== previousHeight) {
          previousWidth = canvas.width;
          previousHeight = canvas.height;
          dimensions.push({ ms: Math.round(elapsed), width: previousWidth, height: previousHeight });
        }
        times.push(now - last);
        last = now;
        if (gl.isContextLost() || !document.querySelector("[data-hud-wave]"))
          throw Error("Scene lost");
      }
      const warm = times.slice(10).sort((a, b) => a - b);
      times.sort((a, b) => a - b);
      return {
        warmP95: warm[Math.floor(warm.length * 0.95)] ?? null,
        dimensions,
        segments: buckets.map((group, index) => {
          group.sort((a, b) => a - b);
          return {
            fromSec: index * 10,
            frames: group.length,
            p95ms: Math.round(group[Math.floor(group.length * 0.95)]),
          };
        }),
        renderer,
        frames: times.length,
        seconds: (last - start) / 1000,
        worstMs: times[times.length - 1],
        p50ms: times[Math.floor(times.length * 0.5)],
        p95ms: times[Math.floor(times.length * 0.95)],
      };
    }, seconds);
    console.log(
      JSON.stringify({
        revision: process.env.PERF_REVISION ?? "unrecorded",
        seed, bootMs, hudMs, viewport: page.viewportSize(), browser: browser.version(),
        device: process.env.PERF_CLASS ?? (nativeGPU ? "native" : "software"),
        ...stats,
      }),
    );
  }
  if (compare) {
    assert.deepEqual(errors, []);
    console.log("PASS comparison run");
  } else {
    await page.keyboard.press("p");
    await button("Loadout & timeline").click();
    await page.getByText("Combat timeline").waitFor();
    await page
      .getByRole("dialog")
      .getByText(/Practice · Void Juggernaut/)
      .first()
      .waitFor();
    await button("Loadout").click();
    await button("Swap with 2").click();
    await button("Done").click();
    await button("Abandon Run").click();
    await button("Play").waitFor();
    assert.deepEqual(await progress(), before);
    if (process.env.NEXT_PUBLIC_DIAGNOSTICS !== "off") {
      await button("Settings").click();
      await button("Data").click();
      await button("Preview diagnostics").click();
      const preview = await page.getByLabel("Diagnostic report").textContent();
      const report = JSON.parse(preview);
      assert.equal(report.mode, "training");
      assert.ok(report.samples > 0 && report.samples <= 240);
      assert.ok(report.medianMs <= report.p95Ms && report.p95Ms <= report.worstMs);
      assert.equal(preview.includes(seed), false);
      await button("Dismiss preview").click();
      await button("Close settings").click();
      console.log("PASS post-run diagnostics and seed exclusion");
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS 35 practice targets, pack validation, loadout, weekly, movement, pause and save isolation",
    );
  }
} catch (error) {
  await screenshot("trial-error");
  console.log((await page.locator("body").innerText()).slice(0, 600));
  throw error;
} finally {
  await browser.close();
}
