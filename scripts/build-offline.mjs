import { readdir, readFile, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";

// Only publish files present in this export. No API requests, source
// maps, save data, room codes or arbitrary cross-origin URLs are cached.
const entries = await readdir("out", { recursive: true, withFileTypes: true });
const paths = entries
  .filter((e) => e.isFile())
  .map(
    (e) =>
      (e.parentPath ?? e.path).replaceAll("\\", "/").slice(3) + "/" + e.name,
  )
  .filter(
    (p) =>
      /^\/(assets|art|particles|_next\/static)\//.test(p) ||
      /^\/(index\.html|manifest\.webmanifest|[^/]+\.(png|ico|svg))$/.test(p),
  )
  .filter((p) => !p.endsWith(".map"))
  .map((p) => p.slice(1));
if (!paths.includes("index.html") || !paths.some((p) => p.endsWith(".js")))
  throw Error("Incomplete export");
const template = await readFile("scripts/offline-worker.js", "utf8");
const release = {
  version: randomUUID(),
  files: process.env.OFFLINE_PLAY === "off" ? [] : paths,
};
await writeFile(
  "out/archmage-offline.js",
  "const release = " + JSON.stringify(release) + ";\n" + template,
);
console.log("Offline install manifest", release.files.length, "files");
