import { assetPath } from "@/lib/asset-path";

export function PixelArenaBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 bg-cover bg-center"
      style={{ backgroundImage: `url(${assetPath("/assets/v31/menu-backdrop-clean.webp")})` }} />
  );
}
