export async function invite(code: string, share: boolean) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("room", code);
  if (share && navigator.share) {
    try {
      await navigator.share({ title: "Archmage party", url: url.href });
      return "shared";
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return "cancelled";
    }
  }
  await navigator.clipboard.writeText(url.href);
  return "copied";
}

export function relayServer(value: unknown, now: number): RTCIceServer {
  const v = value as Record<string, unknown>;
  if (
    !v ||
    typeof v.expiresAt !== "number" ||
    !Number.isFinite(v.expiresAt) ||
    v.expiresAt <= now + 30000 ||
    v.expiresAt > now + 3600000 ||
    typeof v.username !== "string" ||
    !v.username ||
    v.username.length > 256 ||
    typeof v.credential !== "string" ||
    !v.credential ||
    v.credential.length > 512 ||
    !Array.isArray(v.urls) ||
    !v.urls.length ||
    v.urls.length > 6 ||
    !v.urls.every(
      (u) =>
        typeof u === "string" &&
        /^turns?:[\w.-]+(:\d{1,5})?(\?transport=(tcp|udp))?$/.test(u),
    )
  ) {
    throw Error("Invalid relay response");
  }
  return { urls: v.urls, username: v.username, credential: v.credential };
}

// Optional, isolated to joining/hosting. Never persist credentials or retry
// failed requests in a loop. Hosts can still connect directly without TURN.
export async function fetchRelay(endpoint: string, signal: AbortSignal) {
  const url = new URL(endpoint);
  if (url.protocol !== "https:" || url.username || url.password)
    throw Error("Use HTTPS for the relay");
  const response = await fetch(url, {
    signal,
    credentials: "omit",
    cache: "no-store",
    redirect: "error",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok) throw Error("Relay unavailable");
  return relayServer(await response.json(), Date.now());
}
