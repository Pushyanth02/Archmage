// Runs against a served build. Each mage gets a separate browser storage context.
import assert from "node:assert/strict";
import { chromium, firefox } from "playwright";

const url = process.env.PARTY_TEST_URL ?? "http://localhost:3000/";
const useFirefox = process.env.PARTY_BROWSER === "firefox";
const browser = await (useFirefox ? firefox : chromium).launch({
  headless: process.env.PARTY_HEADED !== "1",
  executablePath: process.env.PARTY_BROWSER_PATH,
  ...(useFirefox
    ? { firefoxUserPrefs: { "webgl.force-enabled": true } }
    : {
        args: [
          "--use-angle=swiftshader",
          "--enable-unsafe-swiftshader",
          "--autoplay-policy=no-user-gesture-required",
        ],
      }),
});

async function exercise(capacity) {
  const contexts = [];
  const errors = [];
  async function open(code) {
    const context = await browser.newContext({
      viewport: { width: 920, height: 570 },
      hasTouch: !!code && capacity === 2,
    });
    contexts.push(context);
    const page = await context.newPage();
    page.setDefaultTimeout(45000);
    page.on("pageerror", (error) => errors.push(error.message));
    const invite = new URL(url);
    if (code) invite.searchParams.set("room", code);
    await page.goto(invite.href);
    await page
      .locator('[aria-label^="Opening the rift"]')
      .waitFor({ state: "hidden" });
    if (!code)
      await page
        .getByRole("button", { name: "Online Party", exact: true })
        .click();
    await page.getByRole("dialog", { name: "Online party" }).waitFor();
    return page;
  }
  try {
    const host = await open();
    await host.getByLabel("Room size").selectOption(String(capacity));
    await host.getByRole("button", { name: "Host room" }).click();
    const code = await host.locator("[data-party-code]").innerText();
    const start = host.getByRole("button", { name: "Start party run" });
    assert.equal(await start.isDisabled(), true);
    const guests = [];
    for (let seat = 2; seat <= capacity; seat++) {
      const guest = await open(code);
      await guest.getByLabel("Mage name").fill(seat === 2 ? "W".repeat(16) : "Mage " + seat);
      await guest.getByRole("button", { name: "Join room" }).click();
      const ready = guest.getByRole("button", { name: "Ready up" });
      await ready.waitFor();
      await host.getByText("Waiting", { exact: true }).waitFor();
      assert.equal(await start.isDisabled(), true);
      await ready.click();
      await host.getByText("Waiting", { exact: true }).waitFor({ state: "hidden" });
      if (capacity === 2) {
        await guest.getByRole("button", { name: "Cancel ready" }).click();
        await host.getByText("Waiting", { exact: true }).waitFor();
        assert.equal(await start.isDisabled(), true);
        await ready.click();
      }
      guests.push(guest);
    }
    let visitor;
    if (capacity === 2) {
      visitor = await open(code);
      await visitor.getByRole("button", { name: "Join room" }).click();
      await visitor.getByText("This room is full.", { exact: true }).waitFor();
    }
    await start.click();
    await host.locator("[data-party-host]").waitFor();
    if (visitor) {
      await visitor.getByRole("button", { name: "Join room" }).click();
      await visitor
        .getByText("The run has already started.", { exact: true })
        .waitFor();
    }
    for (const guest of guests) {
      await guest.waitForFunction(() => {
        const video = document.querySelector("video");
        return video?.videoWidth > 0 && video.readyState >= 2;
      });
      await guest.getByRole("button", { name: "Cast", exact: true }).and(guest.locator(":enabled")).waitFor();
      if (capacity === 2) {
        for (const [width, height] of [[320, 568], [390, 844], [640, 360], [920, 570]]) {
          await guest.setViewportSize({ width, height });
          const clipped = await guest.locator('[aria-label="Party battlefield"] button').evaluateAll(
            buttons => buttons.filter(b => {
              const r = b.getBoundingClientRect();
              return r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1);
            }).map(b => b.textContent)
          );
          assert.deepEqual(clipped, [], `Guest controls at ${width}x${height}`);
        }
      }
      if (capacity === 2) {
        await guest.bringToFront();
        if (await guest.evaluate(() => matchMedia("(pointer: coarse)").matches)) {
          const pad = guest.locator("[data-movement-stick]");
          const rect = await pad.boundingBox();
          assert.ok(rect, "guest movement stick is available");
          await guest.mouse.move(rect.x + 40, rect.y + 80);
          await guest.mouse.down();
          await guest.mouse.move(rect.x + 100, rect.y + 80);
          assert.match(await pad.locator("div").last().evaluate(el => el.style.transform), /52px/);
          await guest.mouse.up();
          await guest.getByRole("button", {name: "Directional buttons"}).click();
          await guest.getByRole("button", {name: "↑", exact: true}).waitFor();
          await guest.getByRole("button", {name: "Directional buttons"}).click();
          await pad.waitFor();
        }
        if (process.env.SHOT_DIR) await guest.screenshot({path: process.env.SHOT_DIR + "/guest.jpg"});
        await guest.locator(".party-roster summary").click();
        await guest.locator(".party-roster").getByText("Host", { exact: true }).waitFor();
        if (process.env.NEXT_PUBLIC_DIAGNOSTICS !== "off") {
          await guest.locator("[data-link-stats]").waitFor();
          await host.locator(".party-roster summary").click();
          await host.locator("[data-link-stats]").waitFor();
          await host.locator(".party-roster summary").click();
        }
        await guest.locator(".party-roster summary").click();
        // Interrupt only the media path. Data and room seats must survive.
        await guest.locator("video").evaluate(v => { v.srcObject = null; });
        await guest.getByText("Reconnecting video…", { exact: true }).waitFor();
        await guest.waitForFunction(() => document.querySelector("video")?.readyState >= 2);
        await guest.getByRole("button",{name:"Cast",exact:true}).and(guest.locator(":enabled")).waitFor();
      }
      await guest.keyboard.down("f");
      try {
        await guest.waitForFunction(() => {
          const text =
            document.querySelector('[aria-label="Party battlefield"]')
              ?.textContent ?? "";
          const mana = text.match(/Aether (\d+)/);
          return !!mana && Number(mana[1]) < 100;
        });
      } finally {
        await guest.keyboard.up("f");
      }
    }
    await guests.pop().getByRole("button", { name: "Leave room" }).click();
    await host
      .locator("[data-party-host]")
      .getByText(`Party ${capacity - 1}/${capacity}`)
      .waitFor();
    if (guests.length) {
      await host.locator("[data-archmage-game-root]").focus();
      await host.keyboard.press("p");
      await guests[0].getByText("Host paused the run").waitFor();
      assert.equal(await guests[0].getByRole("button", { name: "Cast", exact: true }).isDisabled(), true);
    }
    await host.getByRole("button", { name: "End room" }).click();
    if (capacity === 2) {
      await host.getByRole("button", { name: "Cancel", exact: true }).click();
      await host.getByRole("button", { name: "End room" }).click();
    }
    await host.getByRole("button", { name: "Confirm end" }).click();
    for (const guest of guests)
      await guest
        .getByText("The host closed the room or disconnected.")
        .waitFor();
    assert.deepEqual(errors, []);
    console.log(`PASS ${capacity}-player room`);
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
}
try {
  for (const n of [2, 3, 4]) await exercise(n);
} finally {
  await browser.close();
}
