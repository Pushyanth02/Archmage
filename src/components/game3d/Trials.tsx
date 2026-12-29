"use client";
import { useState, type ChangeEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import type { RiftEngine } from "@/game3d/engine";
import {
  BOSS_DEFS,
  ENEMY_DEFS,
  ENEMY_ORDER,
  SPELLS,
  STARTER_SPELLS,
  type ElementId,
} from "@/game3d/content";
import {
  elementIcon,
  ENEMY_PREVIEW,
  BOSS_PREVIEW,
  PREVIEW,
} from "@/game3d/palette";
import { dailySeed } from "@/game3d/backup";
import { useRiftStore } from "@/game3d/store";
import {
  allowedElements,
  controls,
  descriptions,
  links,
  modes,
  prefs,
  readPack,
  records,
  savePrefs,
  scoreKey,
  slotStats,
  trialDefaults,
  weeklySeed,
  type Mode,
  practiceTarget,
  type TrialEntry,
  type Trial,
  type Slot,
} from "@/game3d/trials";

const catalog = {
  en: {
    name: "Trial hall",
    run: "Expedition",
    kit: "Loadout",
    links: "Synergies",
    history: "Field notes",
    inputs: "Controls",
    go: "Start run",
    close: "Done",
    daily: "Daily",
    weekly: "Weekly",
    best: "Local best",
    target: "Practice target",
    mode: "Mode",
    rules: "No glyphs or discoveries are saved in special modes.",
  },
  es: {
    name: "Sala de pruebas",
    run: "Expedición",
    kit: "Hechizos",
    links: "Sinergias",
    history: "Diario",
    inputs: "Controles",
    go: "Comenzar",
    close: "Listo",
    daily: "Diario",
    weekly: "Semanal",
    best: "Récord local",
    target: "Objetivo",
    mode: "Modo",
    rules: "Los modos especiales no guardan glifos ni descubrimientos.",
  },
};
export function Trials({
  entry,
  engine,
  close,
  start,
  onBindings,
}: {
  entry?: TrialEntry;
  engine: RiftEngine;
  onBindings: (keys: typeof prefs.keys) => void;
  close: () => void;
  start: (seed: string, config: Trial) => void;
}) {
  const meta = useRiftStore((s) => s.meta);
  const slot = useRiftStore((s) => s.activeSlot);
  const paused = engine.phase === "paused";
  const initialTab = entry && "tab" in entry ? entry.tab : undefined;
  const initialTarget = entry && "target" in entry
    ? practiceTarget(entry.target, meta.seenBosses, ENEMY_ORDER, BOSS_DEFS.map(b => b.id)) : null;
  const [tab, setTab] = useState<string>(initialTab ?? (paused ? "history" : "run"));
  const [seed, setSeed] = useState(useRiftStore.getState().seed);
  const [trial, setTrial] = useState<Trial>(() =>
    paused
      ? engine.trial
      : {
          ...trialDefaults(),
          ...(initialTarget && { mode: "training" as const, target: initialTarget }),
          slot,
          bosses: BOSS_DEFS.filter((b) => meta.seenBosses.includes(b.id)).map(
            (b) => b.id,
          ),
        },
  );
  const [focus, setFocus] = useState(0);
  const [message, setMessage] = useState("");
  const [pref, setPref] = useState(engine.preferences);
  const [binding, setBinding] = useState("");
  const [targetBoss, setTargetBoss] = useState("");
  const t = catalog[pref.language === "es" ? "es" : "en"];
  const scores = records(slot);
  const update = (patch: Partial<typeof prefs>) => {
    const next = { ...pref, ...patch };
    engine.configureControls(next);
    setPref(next);
    onBindings(next.keys);
    document.documentElement.style.fontSize = next.scale + "%";
    if (!savePrefs(next))
      setMessage("Preferences will last for this session only.");
  };
  const targets = BOSS_DEFS.filter((b) => meta.seenBosses.includes(b.id));
  const changeMode = (mode: Mode) => {
    setFocus(0);
    setTrial({
      ...trial,
      mode,
      assist: false,
      loadout: [...STARTER_SPELLS],
      target: "goblin",
    });
    setMessage("");
  };
  const unavailable =
    (trial.mode === "rush" && !targets.length) ||
    (trial.mode === "custom" && !trial.pack);
  const equip = (id: ElementId) => {
    const loadout = [...trial.loadout],
      old = loadout.indexOf(id);
    if (old >= 0) loadout[old] = loadout[focus];
    loadout[focus] = id;
    setTrial({ ...trial, loadout });
  };
  const slots: Slot[] = paused ? engine.equipped : trial.loadout;
  const read = async (ev: ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 2048) throw Error();
      const pack = readPack(await file.text());
      setTrial((prev) => ({ ...prev, pack }));
      setMessage("Pack verified");
    } catch {
      setTrial((prev) => ({ ...prev, pack: undefined }));
      setMessage("Invalid pack. Use the format below, up to 2 KB.");
    }
  };
  const boss = targets.find((b) => b.id === trial.target);
  const modeBest = scores[scoreKey(trial.mode, seed)];
  const tabs = paused
    ? ["history", "kit", "links", "inputs"]
    : ["run", "kit", "links", "history", "inputs"];
  const linkId = engine.activeLink;
  const [chosen, setChosen] = useState(linkId);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        className="trial-panel"
        onKeyDown={(ev) => {
          if (!binding) return;
          ev.preventDefault();
          ev.stopPropagation();
          const key = ev.key.toLowerCase();
          if (key === "escape") {
            setBinding("");
            return;
          }
          if (!/^[a-z0-9 ]$/.test(key) || key === "m") {
            setMessage("Choose a letter, number or Space. M is reserved.");
            return;
          }
          const keys = { ...pref.keys },
            other = Object.keys(keys).find((k) => keys[k] === key);
          if (other) keys[other] = keys[binding];
          keys[binding] = key;
          update({ keys });
          setBinding("");
          setMessage("");
        }}
      >
        <div>
          <DialogTitle className="font-display text-2xl text-[#f6d586]">
            {t.name}
          </DialogTitle>
          <DialogDescription className="mt-1 text-[#adbcda]">
            {paused
              ? "Wave " + engine.wave + " · " + modes[trial.mode]
              : t.rules}
          </DialogDescription>
        </div>
        <div className="trial-tabs">
          {tabs.map((k) => (
            <button
              key={k}
              aria-pressed={tab === k}
              onClick={() => {
                setTab(k);
                setMessage("");
                setBinding("");
              }}
            >
              {t[k as keyof typeof t]}
            </button>
          ))}
        </div>
        <section key={tab} className="trial-body">
          {tab === "run" && (
            <>
              <label>
                {t.mode}
                <select
                  aria-label="Trial mode"
                  value={trial.mode}
                  onChange={(ev) => changeMode(ev.target.value as Mode)}
                >
                  {Object.entries(modes).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <p>{descriptions[trial.mode]}</p>
              {trial.mode === "training" && (
                <>
                  <div className="flex items-center gap-4">
                    <img
                      width="76"
                      alt=""
                      className="[image-rendering:pixelated]"
                      src={
                        boss
                          ? PREVIEW.boss(BOSS_PREVIEW[boss.id])
                          : PREVIEW.enemies(ENEMY_PREVIEW[trial.target]!)
                      }
                    />
                    <label className="min-w-0 flex-1">
                      {t.target}
                      <select
                        aria-label="Practice target"
                        value={trial.target}
                        onChange={(e) =>
                          setTrial({ ...trial, target: e.target.value })
                        }
                      >
                        {ENEMY_ORDER.map((id) => (
                          <option key={id} value={id}>
                            {ENEMY_DEFS[id].name}
                          </option>
                        ))}
                        {targets.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label>
                    <input
                      type="checkbox"
                      checked={trial.assist}
                      onChange={(e) =>
                        setTrial({ ...trial, assist: e.target.checked })
                      }
                    />{" "}
                    Fateweaver · aim at the nearest enemy and cast the selected
                    spell when ready.
                  </label>
                </>
              )}
              {trial.mode === "rush" &&
                (targets.length ? (
                  <label>
                    First tyrant
                    <select
                      value={targetBoss}
                      onChange={(e) => setTargetBoss(e.target.value)}
                    >
                      <option value="">Discovery roster</option>
                      {targets.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <p>Encounter a boss in Adventure to unlock Boss rush.</p>
                ))}
              {trial.mode === "custom" && (
                <>
                  <label>
                    Load JSON rules
                    <input type="file" accept=".json" onChange={read} />
                  </label>
                  <p>
                    Multipliers range from 0.5 to 2. Only these fields are
                    accepted.
                  </p>
                  <code>
                    {JSON.stringify(
                      trial.pack ?? {
                        version: 1,
                        health: 1,
                        speed: 1.1,
                        damage: 1,
                      },
                    )}
                  </code>
                </>
              )}
              <div className="trial-row">
                <button onClick={() => setSeed(dailySeed())}>{t.daily}</button>
                <button onClick={() => setSeed(weeklySeed())}>
                  {t.weekly}
                </button>
                <span>{seed} · UTC</span>
              </div>
              <div className="trial-row">
                <button onClick={() => setTab("kit")}>{t.kit}</button>
                {trial.loadout
                  .slice(0, trial.mode === "single" ? 1 : 3)
                  .map((el) => (
                    <img
                      key={el}
                      width="34"
                      src={elementIcon(el)}
                      alt={SPELLS[el].name}
                    />
                  ))}
                {modeBest != null && (
                  <span>
                    {t.best} {modeBest}
                  </span>
                )}
              </div>
            </>
          )}
          {tab === "kit" && (
            <>
              <p>
                {paused
                  ? "Choose two slots to swap their spells and cooldowns."
                  : "Choose a slot, then a spell. Choosing an equipped spell swaps the two slots."}
              </p>
              <div className="trial-grid">
                {slots.slice(0, trial.mode === "single" ? 1 : 3).map((s, i) => {
                  const v = slotStats(s, paused ? engine.evolved : {});
                  return (
                    <button
                      aria-pressed={focus === i}
                      key={i}
                      onClick={() => setFocus(i)}
                    >
                      Slot {i + 1}
                      <br />
                      {v.parts.map((id) => SPELLS[id].name).join(" + ") ||
                        "Empty"}
                      <br />
                      {v.mana.toFixed(1)} Aether ·{" "}
                      {(v.cd * (paused ? engine.player.cdMult : 1)).toFixed(2)}s
                    </button>
                  );
                })}
              </div>
              {paused ? (
                <div className="trial-row">
                  {slots.map(
                    (_, i) =>
                      i !== focus && (
                        <button
                          disabled={
                            !!engine.party ||
                            engine.inLesson ||
                            trial.mode === "single"
                          }
                          key={i}
                          onClick={() => {
                            engine.swapSlots(focus, i);
                            setFocus(i);
                          }}
                        >
                          Swap with {i + 1}
                        </button>
                      ),
                  )}
                </div>
              ) : (
                <div className="trial-grid">
                  {allowedElements(meta.seenSpells, trial.mode).map((el) => (
                    <button
                      key={el}
                      aria-pressed={el === trial.loadout[focus]}
                      onClick={() => equip(el)}
                    >
                      <img
                        src={elementIcon(el)}
                        width="30"
                        alt=""
                        className="mx-auto"
                      />
                      {SPELLS[el].name}
                      <br />
                      {SPELLS[el].manaCost} Aether · {SPELLS[el].cooldown}s
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
          {tab === "links" && (
            <>
              <p>
                One active bonus at a time. Combine Vault upgrades and tribute
                boons. Switch for free while paused.
              </p>
              {links.map((link) => (
                <button
                  className="block w-full text-left"
                  key={link.id}
                  aria-pressed={paused && chosen === link.id}
                  disabled={!paused || !engine.linkReady(link.id)}
                  onClick={() => {
                    engine.chooseLink(link.id);
                    setChosen(link.id);
                  }}
                >
                  <b>{link.name}</b> · {link.keys.join(" + ")}
                  <br />
                  {link.text}
                </button>
              ))}
            </>
          )}
          {tab === "history" && (
            <>
              <p>
                Contracting ring · shot or charge incoming. Move sideways.
                <br />
                Bright lane · dash path. Step outside its edge.
                <br />
                Blink · teal is clear, amber shortened, red blocked.
              </p>
              <b>Personal bests · slot {slot + 1}</b>
              <p>
                Wave {meta.bestWave} · {meta.bestScore} points
              </p>
              {Object.entries(scores).map(([key, v]) => (
                <div key={key}>
                  {modes[key as Mode] ?? key} · {v}
                </div>
              ))}
              {paused && (
                <>
                  <b>Combat timeline</b>
                  {engine.timeline.length ? (
                    engine.timeline.map((line, i) => <div key={i}>{line}</div>)
                  ) : (
                    <p>No recent events.</p>
                  )}
                </>
              )}
            </>
          )}
          {tab === "inputs" && (
            <>
              <label>
                Trial hall language
                <select
                  value={pref.language}
                  onChange={(e) => update({ language: e.target.value })}
                >
                  <option value="en">English</option>
                  <option value="es">Español</option>
                </select>
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={pref.toggle}
                  onChange={(ev) => update({ toggle: ev.target.checked })}
                />{" "}
                Toggle cast instead of holding
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={pref.preview}
                  onChange={(ev) => update({ preview: ev.target.checked })}
                />{" "}
                Blink range and landing preview
              </label>
              {(
                [
                  ["deadzone", "Gamepad dead zone (%)", 5, 50],
                  ["scale", "Text size (%)", 90, 125],
                  ["cadence", "Narration interval (seconds, 0 off)", 0, 15],
                  ["gap", "Touch button gap", 6, 18],
                  ["inset", "Touch control inset", 8, 28],
                ] as const
              ).map(([k, title, min, max]) => {
                const mult = k === "deadzone" ? 100 : 1;
                return (
                  <label key={k}>
                    {title} · {Math.round(pref[k] * mult)}
                    <input
                      type="range"
                      min={min}
                      max={max}
                      value={pref[k] * mult}
                      onChange={(e) =>
                        update({ [k]: Number(e.target.value) / mult })
                      }
                    />
                  </label>
                );
              })}
              <div className="trial-grid">
                {Object.entries(controls).map(([id, name]) => (
                  <button key={id} onClick={() => setBinding(id)}>
                    {name} ·{" "}
                    {binding === id
                      ? "Press key"
                      : pref.keys[id] === " "
                        ? "Space"
                        : pref.keys[id].toUpperCase()}
                  </button>
                ))}
              </div>
              <div className="trial-row">
                <button
                  onClick={() => {
                    update({ cadence: 0, preview: false });
                    useRiftStore
                      .getState()
                      .patchSettings({
                        reduceFlashes: true,
                        screenShake: false,
                        haptics: false,
                        vignette: 0,
                        damageNumbers: false,
                      });
                    setMessage("Reduced sensory settings enabled");
                  }}
                >
                  Reduced sensory preset
                </button>
                <button onClick={() => update(prefs)}>Reset controls</button>
              </div>
            </>
          )}
        </section>
        {message && <p role="status">{message}</p>}
        <div className="trial-row justify-end">
          <button onClick={close}>{t.close}</button>
          {!paused && tab !== "inputs" && (
            <button
              className="trial-launch"
              disabled={unavailable}
              onClick={() => {
                const bosses = [...trial.bosses];
                if (targetBoss)
                  bosses.unshift(
                    ...bosses.splice(bosses.indexOf(targetBoss), 1),
                  );
                start(seed, { ...trial, bosses, relics: meta.upgrades });
              }}
            >
              {t.go}
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
