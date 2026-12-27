// The creator permits game use but prohibits redistribution of the sheets.
// Read the two free ZIPs locally. Only the compiled game consumes the result.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import sharp from "sharp";

const archives = [
  ["9f1818c7ddc17b99e4bae81feae8b25a3692bf6bc269bb2797e36bd7faec3ba2",
    { Orc: "enemy_ghoul", Soldier: "enemy_shieldbone_knight" }],
  ["3e805180b49479a3ad5367d33b81316bc967078b57c644af11afecb5ac26ffeb",
    { Demon_A: "enemy_fire_imp", "Blood Monster_A": "enemy_skitter" }],
];
const result = {};
for (const [index, [hash, names]] of archives.entries()) {
  const file = process.argv[2 + index];
  if (!file) throw Error("Expected the free Zerie Pack 01 v2.0 and Pack 02 v1.01 ZIPs in that order.");
  if (createHash("sha256").update(readFileSync(file)).digest("hex") !== hash)
    throw Error("Check the free edition and version of pack " + (index + 1));
  const zip = (...args) => execFileSync("unzip", [args[0], resolve(file), ...args.slice(1)]);
  const paths = zip("-Z1").toString().split(/\r?\n/);
  for (const [name, assetId] of Object.entries(names)) {
    const strips = [], animations = [];
    let columns = 0, pivot, hitbox, preview;
    const states = { idle: "Idle", walk: "Walk", attack: "Attack01", hit: "Hurt", death: "Death" };
    for (const [state, action] of Object.entries(states)) {
      const path = paths.find(p => p.endsWith(`/${name}/${name}/${name}_${action}.png`));
      if (!path) throw Error("Missing action " + name + " " + action);
      const input = zip("-p", path);
      const { width, height } = await sharp(input).metadata();
      if (height !== 100 || width % 100 !== 0) throw Error("Unexpected frame size");
      if (!pivot) {
        const first = await sharp(input).extract({ left: 0, top: 0, width: 100, height: 100 }).png().toBuffer();
        const { data, info } = await sharp(first).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
        hitbox = { x: -info.trimOffsetLeft, y: -info.trimOffsetTop, w: info.width, h: info.height };
        pivot = { x: 50, y: hitbox.y + hitbox.h };
        preview = "data:image/webp;base64," + (await sharp(data)
          .resize(144, 144, { fit: "contain", background: "#00000000", kernel: "nearest" })
          .webp({ lossless: true }).toBuffer()).toString("base64");
      }
      const row = strips.length, frameCount = width / 100;
      columns = Math.max(columns, frameCount);
      strips.push({ input, left: 0, top: row * 100 });
      animations.push({ state, direction: "down", row, frameCount, pivot, hitbox,
        fps: { idle: 8, walk: 12, hit: 22, attack: frameCount / 0.4, death: 8 }[state],
        loop: state === "idle" || state === "walk" });
    }
    const rows = strips.length;
    const texture = await sharp({ create: { width: columns * 100, height: rows * 100, channels: 4, background: "#00000000" } })
      .composite(strips).png().toBuffer();
    result[assetId] = { image: "data:image/png;base64," + texture.toString("base64"), preview,
      manifest: { assetId, frameWidth: 100, frameHeight: 100, columns, rows, animations } };
    console.log(name, assetId, hitbox);
  }
}
writeFileSync(".zerie.local.json", JSON.stringify(result));
