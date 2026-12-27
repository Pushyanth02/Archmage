import type { V31Manifest } from "./v31sheets";

// Private pack imports are compiled into the game and never served as raw sheets.
export const tinyRpg: Record<string, { image: string; preview: string; manifest: V31Manifest }> =
  JSON.parse(process.env.NEXT_PUBLIC_ZERIE || "{}");
