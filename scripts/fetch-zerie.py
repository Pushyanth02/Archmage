"""Fetch only Zerie's two free editions. Keep download tickets and ZIPs ephemeral."""
import http.cookiejar
import json
import re
import subprocess
import tempfile
import urllib.parse
import urllib.request
from pathlib import Path

ORIGIN = "https://zerie.itch.io"
PACKS = [("", "18166129"), ("-02", "18187855")]


def download(suffix, upload_id):
    opener = urllib.request.build_opener(
        urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    base = ORIGIN + "/tiny-rpg-character-asset-pack" + suffix

    def load(url, referer=None, html=None):
        headers = {"User-Agent": "Archmage/1.0 (free asset import)"}
        data = None
        if referer:
            headers["Referer"] = referer
        if html is not None:
            csrf = re.search(r'<meta name="csrf_token" (?:value|content)="([^"]+)"', html)
            if not csrf:
                raise ValueError("Creator page changed")
            data = urllib.parse.urlencode({"csrf_token": csrf[1]}).encode()
            headers.update({"X-Requested-With": "XMLHttpRequest", "Origin": ORIGIN})
        request = urllib.request.Request(url, data=data, headers=headers)
        with opener.open(request, timeout=18) as response:
            return response.read(2_000_000)

    landing = load(base).decode()
    ticket = json.loads(load(base + "/download_url", base, landing))["url"]
    if not ticket.startswith(base + "/download/"):
        raise ValueError("Unexpected download page")
    page = load(ticket, base).decode()
    if f'data-upload_id="{upload_id}"' not in page:
        raise ValueError("Free edition unavailable")
    endpoint = base + "/file/" + upload_id + "?source=game_download"
    url = json.loads(load(endpoint, ticket, page))["url"]
    host = urllib.parse.urlparse(url).hostname or ""
    if not url.startswith("https://") or not (host.endswith((".itch.zone", ".itch.io", ".hwcdn.net"))
                or host == "itchio-mirror.cb031a832f44726753d6267436f3b414.r2.cloudflarestorage.com"):
        raise ValueError("Unexpected content host")
    return load(url)


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as temp:
        paths = []
        try:
            for suffix, upload in PACKS:
                path = Path(temp, upload + ".zip")
                path.write_bytes(download(suffix, upload))
                paths.append(path)
        except Exception as error:
            # A ticket URL can appear in a network exception. Never log it.
            raise SystemExit("Free download unavailable (" + type(error).__name__ +
                             "). Use the local ZIP importer in docs/ASSETS.md.") from None
        subprocess.run(["node", "scripts/import-zerie.mjs", *paths], check=True)
