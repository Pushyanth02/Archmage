"use client";
import { useEffect, useState } from "react";
import { assetPath } from "@/lib/asset-path";

const script = assetPath("/archmage-offline.js");
function ready(worker: ServiceWorker) {
  return new Promise<void>((resolve, reject) => {
    function check() {
      if (worker.state === "activated" || worker.state === "installed")
        resolve();
      else if (worker.state === "redundant")
        reject(Error("Installation failed"));
      else return;
      worker.removeEventListener("statechange", check);
    }
    worker.addEventListener("statechange", check);
    check();
  });
}
export function Offline() {
  const [online,setOnline]=useState(true);
  useEffect(()=>{
    const refresh=()=>setOnline(navigator.onLine);refresh();
    window.addEventListener("online",refresh);window.addEventListener("offline",refresh);
    return ()=>{window.removeEventListener("online",refresh);window.removeEventListener("offline",refresh)}
  },[]);
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if ("serviceWorker" in navigator)
      void navigator.serviceWorker
        .getRegistration(script)
        .then((reg) => {
          setActive(!!reg?.active?.scriptURL.endsWith(script));
        })
        .catch(() => setMessage("Offline storage unavailable."));
  }, []);
  async function toggle() {
    setBusy(true);
    setMessage("");
    try {
      if (!active) {
        const reg = await navigator.serviceWorker.register(script);
        const worker = reg.installing ?? reg.waiting ?? reg.active;
        if (!worker) throw Error();
        await ready(worker);
        setActive(true);
        setMessage(
          "Offline copy saved. Reopen the game after closing this tab.",
        );
      } else {
        const reg = await navigator.serviceWorker.getRegistration(script);
        if (reg?.active?.scriptURL.endsWith(script)) await reg.unregister();
        const prefix =
          "archmage-" + new URL(assetPath("/"), location.href).href + "-";
        for (const key of await caches.keys())
          if (key.startsWith(prefix)) await caches.delete(key);
        setActive(false);
        setMessage("Offline copy removed. Your saves are unchanged.");
      }
    } catch {
      setMessage(
        "Offline storage unavailable. Check free space and your connection.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-2 text-xs text-[#eadbbe]">
      <strong>Offline solo play · {online?"Online":"Disconnected"} · {active?"Installed":"Not installed"}</strong>
      <p>
        Keep a local copy of the game on this device. Online rooms still need a
        connection.
      </p>
      <button className="px-btn min-h-11 px-3" disabled={busy} onClick={toggle}>
        {busy
          ? "Updating…"
          : active
            ? "Remove offline copy"
            : "Save for offline play"}
      </button>
      <p role="status">{message}</p>
    </section>
  );
}
