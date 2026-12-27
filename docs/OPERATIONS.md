# ARCHMAGE: RIFTBOUND — Operations

Build, verify, deploy. Companions: root README (project layout), `docs/AUDITS.md` (verification history).

## Two build modes

| Mode | Command | Output | Target |
|---|---|---|---|
| Default (standalone) | `bun run build` | `.next/standalone/` + packaged static/public | Vercel, any Node host |
| GitHub Pages static | `BUILD_MODE=pages BASE_PATH=/Archmage bun run build:pages` | `out/` | GitHub Pages project site |

The modes never contaminate each other; Pages is selected purely through environment variables. In pages mode `next.config.ts` switches `output` to `"export"`, sets `images.unoptimized`, applies `basePath`/`assetPrefix`, and mirrors `BASE_PATH` into `NEXT_PUBLIC_BASE_PATH`. The `assetPath()` helper (`src/lib/asset-path.ts`) prefixes hand-written public URLs (icons, key art, the GLB manifest), which Next's basePath rewrites do not touch. `public/.nojekyll` rides along so Pages skips Jekyll and keeps `_next/` intact. A user-root site builds by omitting `BASE_PATH`.

## CI and Pages deployment

The CI workflow runs on pull requests, pushes to `main`, and manual dispatch. Lint, TypeScript and the validators run before the builds. CI tests each party size with independent Firefox sessions against the standalone server and a local signaling service. The production Pages export uses the public signaling configuration.

CI checks the project base path, brand assets and metadata, removes source maps, and uploads the checked export on `main`. The deploy job publishes that same artifact after every verification step passes. To redeploy manually, run **Actions → CI → Run workflow** on `main`. The repository Pages source must be **GitHub Actions**.

## Local verification

Run `bun run test:tutorial` against the served build to check the menu widths, lesson progression and HUD geometry. See [the test setup](../scripts/README.md#tutorial-and-layouts) for browser and base path options. This check runs locally and is separate from the party workflow.

```bash
bun install
bun run dev                      # http://localhost:3000
bun run lint && bunx tsc --noEmit
bun scripts/validate-saves.ts
bun scripts/validate-foundations.ts  # persistence, input and visual regressions
bun scripts/validate-routes.ts       # 300 connected maps, classic fixture and quality parity
bun scripts/validate-terrain.ts  # seed determinism, 100 seeds
bun scripts/validate-runcommit.ts
bun scripts/validate-enemy-motion.ts
bun scripts/validate-audio-mute.ts
bun scripts/validate-blink.ts
bun scripts/validate-spell-offer.ts
bun scripts/validate-mercy.ts
bun scripts/validate-evolutions.ts
bun scripts/validate-web.ts      # version/SEO/llms/robots pinning
bun scripts/validate-assets.ts   # disk and license inventory
BUILD_MODE=pages BASE_PATH=/Archmage NEXT_PUBLIC_BASE_PATH=/Archmage bun run build:pages
mkdir -p /tmp/rift-preview
ln -sfn "$PWD/out" /tmp/rift-preview/Archmage
python3 -m http.server 4173 --directory /tmp/rift-preview
```

`validate-web.ts` is the maintenance contract: it pins version equality across `GAME_VERSION` / `SITE_VERSION` / `CHANGELOG[0].version`, update-name equality, llms.txt version/URLs/stance, the static sitemap, canonical + JSON-LD in the layout, the single prerendered `<h1>`, and changelog-derived labels. Any drift fails CI before it can ship.

### The ONE preload (v3.5.0)

`src/game3d/preload.ts` owns the boot-time fetch set: terrain floor textures and the scenery atlas (parked in a shared THREE texture cache that `arena.ts`/`grove-scenery.ts` draw from — an act change never re-fetches), the full combat sheet set (`V31_COMBAT_SHEETS` through the sheet cache in `v31sheets.ts`), and every UI bitmap the menus can render — element icons, currency icons, relics, staves, class and boss portraits, and the 45 Codex previews (derived from the same resolver maps the UI renders with, so the warm list cannot drift). The boot gate in `GameShell.tsx` waits for both the manifest tiers and this handle, blending the two progress tracks, with a 12 s cap. When adding a menu asset, add its URL to `uiBitmapUrls()` (or route it through an existing map) or it will stream on first render.

## Vercel

The default build is Vercel-ready as-is. Do not set `BUILD_MODE` or `BASE_PATH` there (that would force the static export). No environment variables are required; `NEXT_PUBLIC_SITE_URL` is optional for canonical/OG metadata.

## Version updates

Build both modes sequentially because Next writes intermediate files under `.next/`. The Pages workflow deploys changes from `main`.

Update the package version, site identity, game changelog and `public/llms.txt` together. Capture README media from the built game. The still serves readers who prefer reduced motion.

[Release notes](../CHANGELOG.md) · [Asset licenses](../public/assets/manifests/assets.json)

## Debugging

- `F3` toggles the in-engine telemetry overlay (FPS, frame ms, draw calls, quality scale, asset and memory telemetry).
- The pause screen shows the active rift seed; paste it into the menu seed field to replay the identical world.
- `dev.log` captures the dev server output.

## Online room connections

The static export supports rooms. The default client connects to PeerJS Cloud for signaling. PeerJS supplies STUN/TURN configuration for WebRTC. A shared room streams the host’s game canvas and synthesized game audio. Hosting works in browsers with WebRTC and canvas capture on HTTPS or localhost. Game code never requests camera or microphone access.

To run with a local signal server, start the following from a separate terminal.

```sh
bunx peerjs --host 127.0.0.1 --port 9102 --path /
```

Start the game with `NEXT_PUBLIC_PARTY_SIGNAL_URL=http://127.0.0.1:9102 bun run dev`. For a public self-hosted signal server, set its HTTPS URL during the client build. Peer traffic also needs a working ICE path. Set `NEXT_PUBLIC_PARTY_ICE_SERVERS` to a JSON array of RTCIceServer descriptors to supply your own STUN or TURN service. For GitHub Pages the equivalent repository Actions variables are `PARTY_SIGNAL_URL` and `PARTY_ICE_SERVERS`. Leaving them unset uses PeerJS Cloud. These build-time settings are visible to clients. Use browser-appropriate credentials for your relay.

Check two distinct browser sessions, then three and four. Verify that each guest receives video, moves the correct mage, and spends their own aether. Check a late join, a guest leaving during combat and the host ending the room. A closed room requires a new invite.
