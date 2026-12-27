"use client";
import { useRef, useState } from "react";
import { useRiftStore } from "@/game3d/store";
import { SAVE_SLOT_COUNT, type MetaSave } from "@/game3d/content";
import {
  exportSave,
  previewSave,
  installSave,
  MAX_BACKUP_BYTES,
  recoveryKey,
} from "@/game3d/backup";

const button = "px-btn px-btn--ghost min-h-11 px-3 text-xs";
export function Backups({ changed }: { changed: (s: string) => void }) {
  const active = useRiftStore((s) => s.activeSlot);
  const enabled = useRiftStore((s) => s.phase === "menu");
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<MetaSave | null>(null);
  const [target, setTarget] = useState((active + 1) % SAVE_SLOT_COUNT);
  const [message, setMessage] = useState("");
  function download() {
    const blob = new Blob([exportSave(useRiftStore.getState().meta)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "archmage-slot-" + (active + 1) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async function review(file?: File) {
    setPreview(null);
    setMessage("");
    try {
      if (file && file.size > MAX_BACKUP_BYTES) throw Error();
      setPreview(
        previewSave(
          file
            ? await file.text()
            : (localStorage.getItem(recoveryKey(target)) ?? ""),
        ),
      );
    } catch {
      setMessage(
        file
          ? "Choose a valid Archmage backup under 256 KB."
          : "No recovery copy available for this slot.",
      );
    }
  }
  function replace() {
    const state = useRiftStore.getState();
    if (!preview || state.phase !== "menu") return;
    try {
      installSave(localStorage, target, state.activeSlot, preview);
      setPreview(null);
      changed("Saved to slot " + (target + 1) + ". Select Switch to play it.");
    } catch {
      setMessage(
        "Could not save a recovery copy or write this slot. Check browser storage.",
      );
    }
  }
  return (
    <section className="space-y-2 rounded-lg border border-[#cbad7455] bg-[#071228] p-3 text-xs text-[#eadbbe]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>Mage backups</strong>
        <button className={button} onClick={download}>
          Export slot {active + 1}
        </button>
      </div>
      <p>
        Import into an inactive slot. Replacing a mage keeps one recovery copy
        on this device.
      </p>
      <div className="flex flex-wrap gap-2">
        <select
          className="min-h-11 rounded bg-[#243455] px-2"
          disabled={!enabled || !!preview}
          value={target}
          aria-label="Import destination"
          onChange={(e) => {
            setMessage("");
            setTarget(Number(e.target.value));
          }}
        >
          {Array.from(
            { length: SAVE_SLOT_COUNT },
            (_, i) =>
              i !== active && (
                <option value={i} key={i}>
                  Slot {i + 1}
                </option>
              ),
          )}
        </select>
        <input
          hidden
          type="file"
          ref={input}
          accept=".json,application/json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void review(file);
          }}
        />
        <button
          className={button}
          disabled={!enabled || !!preview}
          onClick={() => input.current?.click()}
        >
          Import file
        </button>
        <button
          className={button}
          disabled={!enabled || !!preview}
          onClick={() => void review()}
        >
          Recover
        </button>
      </div>
      {preview && (
        <div className="space-y-2">
          <p>
            Incoming mage · Wave {preview.bestWave} · {preview.shards} glyphs ·{" "}
            {preview.runs} trials
          </p>
          <button
            className={button}
            onClick={() => {
              setPreview(null);
              setMessage("");
            }}
          >
            Cancel
          </button>
          <button className={button} disabled={!enabled} onClick={replace}>
            Replace slot {target + 1}
          </button>
        </div>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
