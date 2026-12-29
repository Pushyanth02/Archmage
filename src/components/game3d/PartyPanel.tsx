"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { bossBar } from "@/game3d/party/boss";
import { PartyRoom, type RoomView, type Field } from "@/game3d/party/room";
import { PartyCombat, partyKits, idleInput } from "@/game3d/party-combat";
import { useRiftStore } from "@/game3d/store";
import { invite, fetchRelay } from "@/game3d/party/services";
import { StreamWatch } from "@/game3d/party/watch";
import { MovementStick } from "./TouchControls";
import { usePointerCoarse } from "@/game3d/capability";
import { elementIcon, PORTRAIT } from "@/game3d/palette";
import { SPELLS } from "@/game3d/content";
import { sfx } from "@/game3d/audio";
import type { RiftEngine } from "@/game3d/engine";

interface Props {
  engine: RefObject<RiftEngine | null>;
  initialCode: string;
  start: () => void;
  exit: () => void;
  endHost: () => void;
}
const button = "px-btn min-h-11 px-4 py-2 text-sm disabled:opacity-45";
function SeatPortrait({ seat }: { seat: number }) {
  const form = ["stormcaller", "cryomancer", "pyromancer", "aethermancer"][seat - 1];
  return <img alt="" className="seat-portrait" width={32} height={32} src={PORTRAIT.class(form)} />;
}
function Roster({ room, seat, connection }: {
  room: RoomView;
  seat: number;
  connection: RefObject<PartyRoom | null>;
}) {
  const [open, setOpen] = useState(false);
  const [metrics, setMetrics] = useState<Record<number, string>>({});
  useEffect(() => {
    if (!open || process.env.NEXT_PUBLIC_DIAGNOSTICS === "off") return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      const current = connection.current;
      if (!current) return;
      const values = await current.videoStats();
      if (disposed || current !== connection.current) return;
      setMetrics(values);
      timer = setTimeout(refresh, 3000);
    }
    void refresh();
    return () => { disposed = true; clearTimeout(timer); };
  }, [open, connection]);
  return <details className="party-roster pointer-events-auto" onToggle={e => {
    setOpen(e.currentTarget.open);
    if (!e.currentTarget.open) setMetrics({});
  }}>
    <summary>P{seat} · {seat === 1 ? "Host" : "You"} · Party {room.members.length}/{room.limit}</summary>
    <div className="party-strip p-2">
      {room.members.map(m => <div className="flex flex-wrap items-center gap-x-2 py-1" key={m.seat}>
        <SeatPortrait seat={m.seat} />
        <b>P{m.seat}</b><span className="flex-1 truncate">{m.name}</span>
        {m.seat === seat && <b>You</b>}{m.seat === 1 && <b>Host</b>}
        {metrics[m.seat] && <small className="basis-full text-[11px] leading-4 text-[#b9e8ff]" data-link-stats>{metrics[m.seat]}</small>}
      </div>)}
    </div>
  </details>;
}
function EndRoom({ end }: { end: () => void }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timeout = setTimeout(() => setArmed(false), 6000);
    return () => clearTimeout(timeout);
  }, [armed]);
  return armed ? (
    <>
      <button className="min-h-11 px-2 underline" onClick={() => setArmed(false)}>Cancel</button>
      <button className="min-h-11 px-2 font-bold text-[#ffad92]" onClick={end}>Confirm end</button>
    </>
  ) : <button className="min-h-11 px-2 underline" onClick={() => setArmed(true)}>End room</button>;
}

export default function PartyPanel({
  engine,
  initialCode,
  start,
  exit,
  endHost,
}: Props) {
  const [code, setCode] = useState(initialCode),
    [name, setName] = useState(""),
    [limit, setLimit] = useState(2);
  const [view, setView] = useState<RoomView | null>(null),
    [seat, setSeat] = useState(0);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [copied, setCopied] = useState(false);
  const [field, setField] = useState<Field | null>(null),
    [stream, setStream] = useState<MediaStream | null>(null);
  const [selected, setSelected] = useState(0),
    [sound, setSound] = useState(false);
  const connecting = useRef<AbortController | null>(null);
  const room = useRef<PartyRoom | null>(null),
    audio = useRef<ReturnType<typeof sfx.partyAudio>>(undefined),
    video = useRef<HTMLVideoElement>(null);
  const input = useRef(idleInput()),
    hostRun = useRef(false);
  const held = useRef(new Set<string>());
  const [videoState, setVideoState] = useState<"waiting"|"live"|"retry"|"stalled">("waiting");
  const touch = usePointerCoarse();
  const [arrows, setArrows] = useState(false);
  const mirrored = useRiftStore(s => s.meta.settings.leftHanded);
  const own = view?.members.find((p) => p.seat === seat);
  const guestPlaying = !!(view?.started && seat > 1);
  const hostPlaying = !!(view?.started && seat === 1);
  const canPlay = guestPlaying && !!stream && videoState === "live" && field?.phase === "playing" && !field.countdown;
  function cleanup() {
    connecting.current?.abort();
    connecting.current = null;
    room.current?.close();
    room.current = null;
    audio.current?.close();
    audio.current = undefined;
    if (hostRun.current) {
      engine.current?.detachParty();
      hostRun.current = false;
    }
    held.current.clear();
    input.current = idleInput();
  }
  const cleanupRef = useRef(cleanup);
  useEffect(() => {
    cleanupRef.current = cleanup;
  });
  useEffect(() => () => cleanupRef.current(), []);
  const dialog = useRef<HTMLElement>(null);
  useEffect(() => {
    if (guestPlaying || hostPlaying) return;
    const previous = document.activeElement;
    const panel = dialog.current;
    panel?.querySelector<HTMLElement>("input,button")?.focus();
    function keepFocus(e: KeyboardEvent) {
      if (e.key !== "Tab" || !panel) return;
      const controls = panel.querySelectorAll<HTMLElement>(
        "button:not(:disabled), input:not(:disabled), select:not(:disabled)",
      );
      if (!controls.length) return;
      const first = controls[0],
        last = controls[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", keepFocus);
    return () => {
      document.removeEventListener("keydown", keepFocus);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [guestPlaying, hostPlaying]);
  const holdVideo = useRef(false);
  useEffect(() => {
    holdVideo.current = !!field && field.phase !== "playing";
  }, [field]);
  useEffect(() => {
    if (!guestPlaying) return;
    const watch = new StreamWatch(performance.now());
    const timer = setInterval(() => {
      const v = video.current;
      const frames = v && v.readyState >= 2 && v.videoWidth
        ? v.getVideoPlaybackQuality?.().totalVideoFrames || v.currentTime : null;
      const state = watch.sample(performance.now(), frames, document.hidden || holdVideo.current);
      if (state === "wait") return;
      setVideoState(state);
      if (state === "retry") room.current?.recover();
    }, 500);
    return () => clearInterval(timer);
  }, [guestPlaying]);
  function leave() {
    const wasHost = hostRun.current;
    cleanup();
    if (wasHost) endHost();
    exit();
  }
  async function connect(host: boolean) {
    if (room.current || connecting.current) return;
    setBusy(true);
    setError("");
    setSelected(0);
    setCopied(false);
    setVideoState("waiting");
    setField(null);
    setSound(false);
    try {
      let relay: RTCIceServer | undefined;
      const endpoint = process.env.NEXT_PUBLIC_PARTY_RELAY_URL;
      if (endpoint) {
        const request = new AbortController();
        connecting.current = request;
        const timer = setTimeout(() => request.abort(), 4000);
        try { relay = await fetchRelay(endpoint,request.signal); }
        catch { /* Direct connections remain available. */ }
        finally { clearTimeout(timer); }
        if (connecting.current !== request) return;
        connecting.current = null;
      }
      room.current = new PartyRoom(host, code, limit, name, {
        lobby: (v, s) => {
          setView(v);
          setSeat(s);
          setBusy(false);
        },
        video: setStream,
        field: setField,
        error: (reason) => {
          const wasHost = hostRun.current;
          cleanup();
          if (wasHost) endHost();
          setBusy(false);
          setStream(null);
          setView(null);
          setError(reason);
        },
        input: (s, i, revision) => engine.current?.party?.receive(s, i, revision),
        drop: (s) => engine.current?.party?.remove(s),
        read: (s) => {
          const e = engine.current!;
          const a = e.party?.allies.get(s);
          return {
            phase: e.phase,
            wave: e.wave,
            hp: Math.ceil(e.player.hp),
            max: e.player.hpMax,
            mana: Math.round(a?.ctx.player.aether ?? 0),
            blink: a?.ctx.player.blinkCd ?? 0,
            countdown: Math.ceil(e.countdownT),
            revision: e.party?.revision,
            cooldowns: a?.cooldowns,
            boss: bossBar(e.enemies.boss),
          };
        },
      }, relay);
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "Could not open a room.");
    }
  }
  function begin() {
    const e = engine.current;
    if (!e || !view || !room.current) return;
    if (!e.combatArtReady) {
      setError("The battlefield is loading. Try starting in a moment.");
      return;
    }
    let capture: MediaStream | undefined;
    try {
      if (!e.canvas.captureStream)
        throw Error(
          "This browser cannot host the battlefield video. Join a room or host in Chrome or Firefox.",
        );
      const canvas: HTMLCanvasElement = e.canvas;
      capture = canvas.captureStream(30);
      sfx.resume();
      audio.current = sfx.partyAudio();
      if (audio.current) capture.addTrack(audio.current.track);
      start();
      hostRun.current = true;
      e.attachParty(new PartyCombat(e));
      const members = room.current.start(capture);
      for (const member of members) {
        if (member.seat > 1) e.party!.add(member.seat, member.name);
      }
    } catch (err) {
      const wasHost = hostRun.current;
      capture?.getTracks().forEach((t) => t.stop());
      cleanup();
      if (wasHost) endHost();
      setView(null);
      setError(err instanceof Error ? err.message : "Could not start the run.");
    }
  }
  function send() {
    if (canPlay) room.current?.setInput(input.current);
  }
  function move(x: number, z: number) {
    input.current.x = x;
    input.current.z = z;
    send();
  }
  function keyMove(key: string, down: boolean) {
    if (down) held.current.add(key);
    else held.current.delete(key);
    const has = (a: string, b: string) =>
      Number(held.current.has(a) || held.current.has(b));
    move(has("d", "arrowright") - has("a", "arrowleft"),
      has("s", "arrowdown") - has("w", "arrowup"));
  }
  function slot(n: number) {
    input.current.slot = n;
    setSelected(n);
    send();
  }
  useEffect(() => {
    if (!canPlay) return;
    const event = (e: KeyboardEvent) => {
      if (e.key === " " && e.target instanceof HTMLButtonElement) return;
      if (e.repeat) return;
      const k = e.key.toLowerCase(),
        down = e.type === "keydown";
      if (
        ![
          "w",
          "a",
          "s",
          "d",
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
          "1",
          "2",
          "3",
          " ",
          "f",
        ].includes(k)
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if ("123".includes(k) && down) slot(Number(k) - 1);
      else if (k === "f") {
        input.current.cast = down;
        send();
      } else if (k === " " && down && !e.repeat) {
        input.current.blink = true;
        send();
        input.current.blink = false;
      } else keyMove(k, down);
    };
    const clear = () => {
      held.current.clear();
      input.current = { ...idleInput(), slot: input.current.slot };
      send();
    };
    const visibility = () => {
      if (document.hidden) clear();
    };
    window.addEventListener("keydown", event, true);
    window.addEventListener("keyup", event, true);
    window.addEventListener("blur", clear);
    window.addEventListener("resize", clear);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      held.current.clear();
      input.current = { ...idleInput(), slot: input.current.slot };
      room.current?.setInput(input.current);
      window.removeEventListener("keydown", event, true);
      window.removeEventListener("keyup", event, true);
      window.removeEventListener("blur", clear);
      window.removeEventListener("resize", clear);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [canPlay, field?.revision]);
  useEffect(() => {
    const v = video.current;
    if (!v || !stream || !guestPlaying) return;
    v.srcObject = stream;
    void v.play().catch(() => setSound(false));
    return () => {
      v.srcObject = null;
    };
  }, [stream, guestPlaying]);
  useEffect(() => {
    if (!hostPlaying) return;
    const timer = setInterval(() => {
      const phase = engine.current?.phase;
      if (phase === "menu") {
        cleanupRef.current();
        exit();
      }
    }, 200);
    return () => clearInterval(timer);
  }, [hostPlaying, engine, exit]);
  function aim(e: React.PointerEvent<HTMLVideoElement>) {
    if (!canPlay) return;
    const v = e.currentTarget;
    if (!v.videoWidth || !v.videoHeight) return;
    const r = v.getBoundingClientRect(),
      scale = Math.min(r.width / v.videoWidth, r.height / v.videoHeight);
    const w = v.videoWidth * scale,
      h = v.videoHeight * scale;
    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    input.current.aimX = clamp((e.clientX - r.left - (r.width - w) / 2) / w);
    input.current.aimY = clamp((e.clientY - r.top - (r.height - h) / 2) / h);
    input.current.aiming = true;
    send();
  }
  function touchKey(label: string, key: string) {
    const set = (v: boolean) => {
      if (key === "fire") {
        input.current.cast = v;
        input.current.aiming = false;
        send();
      } else keyMove(key, v);
    };
    return (
      <button
        key={key}
        aria-label={label}
        disabled={!canPlay}
        className={button + " touch-none"}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          set(true);
        }}
        onPointerUp={() => set(false)}
        onPointerCancel={() => set(false)}
        onLostPointerCapture={() => set(false)}
      >
        {label}
      </button>
    );
  }
  if (hostPlaying)
    return (
      <div
        className="party-strip safe-x safe-b fixed bottom-2 right-2 z-50 flex items-center text-xs"
        data-party-host
      >
        <Roster room={view!} seat={seat} connection={room} />
        {view!.notice && <small className="party-notice" role="status">{view!.notice}</small>}
        <EndRoom end={leave} />
      </div>
    );
  if (guestPlaying)
    return (
      <section
        className="fixed inset-0 z-[90] bg-black"
        aria-label="Party battlefield"
        data-party-interface
      >
        <video
          className="absolute inset-0 h-full w-full touch-none object-contain"
          autoPlay
          playsInline
          muted={!sound}
          ref={video}
          onPointerMove={aim}
          onPointerDown={(e) => {
            if (!canPlay) return;
            aim(e);
            e.currentTarget.setPointerCapture(e.pointerId);
            input.current.cast = true;
            send();
          }}
          onLostPointerCapture={() => {
            input.current.cast = false;
            send();
          }}
        />
        {touch && !arrows && canPlay && (
          <div className="guest-stick absolute inset-0 pointer-events-none" data-mirrored={mirrored}>
            <MovementStick onMove={move} />
          </div>
        )}
        <div className="party-header safe-t safe-x pointer-events-none absolute inset-x-2 top-2 flex items-start justify-between gap-2 text-xs">
          <div className="party-strip min-w-0 px-3 py-2">
            <Roster room={view!} seat={seat} connection={room} />
            {view!.notice && <small role="status">{view!.notice} · </small>}
            <div className="guest-health">
              Party HP {field?.hp ?? "…"} / {field?.max ?? "…"}
              <progress aria-label="Party HP" value={field?.hp ?? 0} max={field?.max || 1} />
            </div>
            <span className="guest-mana">Aether {field?.mana ?? "…"}</span>
            <span className="ml-2">Wave {field?.wave ?? "…"}</span>
          </div>
          {field?.boss && canPlay && (
            <div className="party-strip guest-boss pointer-events-none text-center">
              <div className="truncate font-bold text-white">{field.boss.name} · {field.boss.percent}%</div>
              <progress aria-label="Boss health" max={100} value={field.boss.percent} />
              {field.boss.cue && <div className="font-bold text-[#ffdf93]">{field.boss.cue}</div>}
            </div>
          )}
          <div className="party-tools pointer-events-auto flex gap-2">
            {touch && <button className={button} aria-label="Directional buttons" aria-pressed={arrows}
              onClick={() => {
                held.current.clear();
                move(0, 0);
                setArrows(!arrows);
              }}>{arrows ? "Stick" : "Arrows"}</button>}
            <button
              className={button}
              onClick={() => {
                setSound(!sound);
                void video.current?.play();
              }}
            >
              Sound {sound ? "on" : "off"}
            </button>
            <button className={button} onClick={leave}>
              Leave room
            </button>
          </div>
        </div>
        {!canPlay && (
          <p
            role="status"
            className="pointer-events-none absolute inset-x-0 top-1/3 text-center"
          >
            <span className="rounded bg-black/80 p-3">
              {videoState === "stalled" ? "Video stalled. Leave and ask the host to start a new room."
                : videoState === "retry" ? "Reconnecting video…"
                : !stream || videoState === "waiting" ? "Connecting battlefield video…"
                : !field ? "Waiting for host…"
                : (field.countdown ?? 0) > 0 ? `Resuming in ${field.countdown}`
                : field.phase === "gameover"
                  ? "Party defeated"
                  : field?.phase === "credits"
                    ? "Rift sealed"
                    : field?.phase === "paused"
                      ? "Host paused the run"
                      : "Host is choosing an upgrade"}
            </span>
          </p>
        )}
        <div data-mirrored={mirrored} className="party-deck safe-x safe-b absolute inset-x-2 bottom-2 flex flex-wrap items-end justify-between gap-2 text-xs">
          <div className="guest-motion">
            {touch && arrows && <div className="grid grid-cols-2 gap-1">
            {[
              ["↑", "w"],
              ["↓", "s"],
              ["←", "a"],
              ["→", "d"],
            ].map(([l, k]) => touchKey(l, k))}
            </div>}
          </div>
          <div className="party-strip min-w-0 p-1">
            <div className="flex gap-1">
              {partyKits[seat].map((el, n) => (
                <button
                  key={el}
                  disabled={!canPlay}
                  aria-pressed={selected === n}
                  onClick={() => slot(n)}
                  className={
                    button +
                    (selected === n ? " outline outline-amber-300" : "")
                  }
                >
                  <img src={elementIcon(el)} width={24} height={24} alt="" />
                  <span>{n + 1} {SPELLS[el].name}</span>
                  {(field?.cooldowns?.[n] ?? 0) > 0 && <small className="block">{field!.cooldowns![n].toFixed(1)}s</small>}
                </button>
              ))}
            </div>
            <p className="hidden pt-1 text-center [@media(pointer:fine)]:block">
              WASD move · Click to cast · Space blink
            </p>
          </div>
          <div className="guest-actions flex gap-1">
            {touchKey("Cast", "fire")}
            <button
              className={button}
              disabled={!canPlay}
              onClick={() => {
                input.current.blink = true;
                send();
                input.current.blink = false;
              }}
            >
              Blink
              {(field?.blink ?? 0) > 0 && <small className="block">{field!.blink.toFixed(1)}s</small>}
            </button>
          </div>
        </div>
      </section>
    );
  return (
    <section
      ref={dialog}
      role="dialog"
      aria-label="Online party"
      aria-modal="true"
      data-party-interface
      className="fixed inset-0 z-[90] grid place-items-center overflow-y-auto bg-black/80 p-3"
    >
      <div className="px-panel my-auto w-full max-w-md space-y-4 p-5 text-[#f3e6cd]">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl">Online party</h2>
          <button className={button} onClick={leave}>
            {view ? "Leave room" : "Back"}
          </button>
        </div>
        {view ? (
          <>
            <p>
              Room{" "}
              <strong
                className="select-all font-mono tracking-wider"
                data-party-code
              >
                {view.code}
              </strong>{" "}
              · {view.members.length}/{view.limit} players
            </p>
            <button
              className={button}
              onClick={async () => {
                try {
                  await invite(view.code,false);
                  setCopied(true);
                } catch {
                  setError("Share the room code shown above.");
                }
              }}
            >
              {copied ? "Invite copied" : "Copy invite link"}
            </button>
            {typeof navigator.share === "function" && process.env.NEXT_PUBLIC_SHARE !== "off" &&
              <button className={button+" ml-2"} onClick={async () => {
                try { setCopied(await invite(view.code,true) === "copied"); }
                catch { setError("Share the room code shown above."); }
              }}>Share invite</button>}
            {view.notice && <p role="status">{view.notice}</p>}
            <ul className="divide-y divide-white/10">
              {view.members.map((m) => (
                <li key={m.seat} className="flex items-center gap-3 py-1.5">
                  <SeatPortrait seat={m.seat} />
                  <b className="min-w-0 flex-1 truncate pr-2">
                    P{m.seat} · {m.name}
                    {seat === m.seat && " (You)"}
                  </b>
                  <span className={m.ready ? "text-teal-200" : "text-amber-200"}>
                    {m.seat === 1 ? "Host" : m.ready ? "Ready" : "Waiting"}
                  </span>
                </li>
              ))}
            </ul>
            {seat === 1 && (
              <p className="text-sm text-[#cedff5]" role="status">
                {view.members.length < 2 ? "Invite a player to begin." :
                  view.members.some(m => !m.ready) ? "All players must be ready to start." : "Everyone is ready."}
              </p>
            )}
            {seat === 1 ? (
              <button
                className={button + " w-full"}
                disabled={
                  view.members.length < 2 || view.members.some((m) => !m.ready)
                }
                onClick={begin}
              >
                Start party run
              </button>
            ) : (
              <button
                className={button + " w-full"}
                aria-pressed={own?.ready}
                onClick={() => room.current?.ready(!own?.ready)}
              >
                {own?.ready ? "Cancel ready" : "Ready up"}
              </button>
            )}
          </>
        ) : (
          <>
            <label className="block">
              Mage name
              <input
                maxLength={16}
                value={name}
                disabled={busy}
                placeholder="Your name"
                onChange={(e) => setName(e.target.value)}
                className="mt-1 block w-full rounded border border-white/25 bg-black/40 p-2"
              />
            </label>
            <div className="flex items-end gap-2">
              <label className="grow">
                Room size
                <select
                  className="mt-1 block w-full rounded bg-[#30223b] p-2"
                  value={limit}
                  disabled={busy}
                  onChange={(e) => setLimit(Number(e.target.value))}
                >
                  {[2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {n} players
                    </option>
                  ))}
                </select>
              </label>
              <button
                className={button}
                disabled={busy}
                onClick={() => connect(true)}
              >
                Host room
              </button>
            </div>
            <div className="flex items-end gap-2">
              <label className="grow">
                Room code
                <input
                  maxLength={7}
                  value={code}
                  disabled={busy}
                  onChange={(e) => setCode(e.target.value.trim().toUpperCase())}
                  className="mt-1 block w-full rounded border border-white/25 bg-black/40 p-2 font-mono uppercase"
                />
              </label>
              <button
                className={button}
                disabled={busy || code.length !== 7}
                onClick={() => connect(false)}
              >
                Join room
              </button>
            </div>
            <p className="text-xs text-[#c6bbcd]">
              Fight on the host’s battlefield with shared vitality. Each guest
              has a mage and three spells. The host chooses upgrades and keeps
              the room open.
            </p>
          </>
        )}
        {busy && <p role="status">Connecting to room service…</p>}
        {error && (
          <p role="alert" className="text-amber-300">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
