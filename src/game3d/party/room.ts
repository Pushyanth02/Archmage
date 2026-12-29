import { validBar, type BossBar } from "./boss";
import { readStream } from "./stats";
import Peer, {
  type DataConnection,
  type MediaConnection,
  type PeerOptions,
} from "peerjs";
import { idleInput, validInput, type PartyInput } from "../party-combat";

const PROTOCOL = 2;
const INCOMPATIBLE = "Party versions differ. Refresh the game on both devices.";
const PREFIX = "archmage-rift-v1-";
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export type Member = { seat: number; name: string; ready: boolean };
export type RoomView = {
  code: string;
  limit: number;
  members: Member[];
  started: boolean;
  notice?: string;
};
export type Field = {
  phase: string;
  wave: number;
  hp: number;
  max: number;
  mana: number;
  blink: number;
  countdown?: number;
  cooldowns?: number[];
  boss?: BossBar;
  revision?: number;
};
type Hooks = {
  lobby: (view: RoomView, seat: number) => void;
  field: (field: Field) => void;
  video: (stream: MediaStream) => void;
  error: (reason: string) => void;
  input: (seat: number, input: PartyInput, revision?: number) => void;
  drop: (seat: number) => void;
  read: (seat: number) => Field;
};
type Link = {
  wire: DataConnection;
  member: Member;
  last: number;
  call?: MediaConnection;
  calledAt?: number;
};
type Packet = Record<string, unknown>;
function packet(value: unknown): value is Packet {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function displayName(value: unknown, seat: number) {
  return (
    (typeof value === "string"
      ? Array.from(value.trim()).slice(0, 16).join("")
      : "") || "Mage " + seat
  );
}
function createCode() {
  return Array.from(
    crypto.getRandomValues(new Uint8Array(7)),
    (n) => ALPHABET[n % ALPHABET.length],
  ).join("");
}
function options(relay?: RTCIceServer): PeerOptions {
  const options: PeerOptions = {};
  const signal = process.env.NEXT_PUBLIC_PARTY_SIGNAL_URL;
  if (signal) {
    const u = new URL(signal);
    options.host = u.hostname;
    options.secure = u.protocol === "https:";
    options.port = Number(u.port) || (options.secure ? 443 : 80);
    options.path = u.pathname;
  }
  if (process.env.NEXT_PUBLIC_PARTY_ICE_SERVERS)
    options.config = {
      iceServers: JSON.parse(process.env.NEXT_PUBLIC_PARTY_ICE_SERVERS),
    };
  if (relay) options.config = { iceServers: [...(options.config?.iceServers ?? []), relay] };
  return options;
}
export class PartyRoom {
  private peer: Peer;
  private hostWire?: DataConnection;
  private links = new Map<string, Link>();
  private media?: MediaStream;
  private guestCall?: MediaConnection;
  private closed = false;
  private openAt = performance.now();
  private heard = performance.now();
  private timer: ReturnType<typeof setInterval>;
  private joined = false;
  private view: RoomView;
  private seat = 0;
  private lastSend = 0;
  private controls = idleInput();
  private castPulse = false;
  private revision?: number;
  constructor(
    readonly host: boolean,
    code: string,
    limit: number,
    name: string,
    private hooks: Hooks,
    relay?: RTCIceServer,
  ) {
    const roomCode = host ? createCode() : code.trim().toUpperCase();
    if (!/^[A-Z2-9]{7}$/.test(roomCode))
      throw Error("Enter the seven-character room code.");
    if (![2, 3, 4].includes(limit))
      throw Error("Choose a room for two to four players.");
    this.view = { code: roomCode, limit, members: [], started: false };
    this.peer = host
      ? new Peer(PREFIX + roomCode, options(relay))
      : new Peer(options(relay));
    this.peer.on("open", () => {
      if (this.closed) return;
      if (host) {
        this.joined = true;
        this.seat = 1;
        this.view.members = [
          { seat: 1, name: displayName(name, 1), ready: true },
        ];
        this.publish();
      } else this.join(name);
    });
    this.peer.on("connection", (c) => {
      if (!host) {
        c.close();
        return;
      }
      this.admit(c);
    });
    this.peer.on("call", (call) => {
      if (host || call.peer !== PREFIX + roomCode || this.guestCall || this.closed) {
        call.close();
        return;
      }
      this.guestCall = call;
      call.on("stream", (s) => {
        if (!this.closed && this.guestCall === call) this.hooks.video(s);
      });
      const release = () => {
        if (this.guestCall === call) this.guestCall = undefined;
      };
      call.on("close", release);
      call.on("error", release);
      call.answer();
    });
    this.peer.on("error", (err) => {
      if (host && this.joined && err.type === "peer-unavailable") return;
      this.fail(
        err.type === "peer-unavailable"
          ? "Room not found. Check the code with the host."
          : err.type === "unavailable-id"
            ? "That room code is in use. Host a new room."
            : "Room connection failed. Check your connection and try again.",
      );
    });
    this.peer.on("disconnected", () =>
      this.fail(
        "Lost the room signaling connection. Open a new room to play again.",
      ),
    );
    this.timer = setInterval(() => this.tick(), 60);
  }
  private fail(reason: string) {
    if (this.closed) return;
    this.close();
    this.hooks.error(reason);
  }
  private join(name: string) {
    const c = this.peer.connect(PREFIX + this.view.code, {
      reliable: true,
      serialization: "json",
      metadata: { protocol: PROTOCOL, name: displayName(name, 2) },
    });
    this.hostWire = c;
    c.on("open", () => {
      this.heard = performance.now();
    });
    c.on("close", () => this.fail("The host closed the room or disconnected."));
    c.on("error", () => this.fail("Could not reach the host."));
    c.on("data", (raw) => {
      if (!packet(raw) || this.closed) return;
      this.heard = performance.now();
      if (raw.type === "reject" || raw.type === "end") {
        this.fail(String(raw.reason || "Room closed.").slice(0, 120));
        return;
      }
      if (raw.type === "lobby" && packet(raw.room)) {
        if (raw.protocol !== PROTOCOL) return this.fail(INCOMPATIBLE);
        const r = raw.room,
          seat = Number(raw.seat);
        if (
          r.code !== this.view.code ||
          ![2, 3, 4].includes(Number(r.limit)) ||
          !Array.isArray(r.members) ||
          r.members.length > 4 ||
          ![2, 3, 4].includes(seat)
        )
          return;
        const members = r.members
          .filter((m) => packet(m) && [1, 2, 3, 4].includes(Number(m.seat)))
          .map((m) => ({
            seat: Number(m.seat),
            name: displayName(m.name, Number(m.seat)),
            ready: m.ready === true,
          }));
        this.view = {
          code: this.view.code,
          limit: Number(r.limit),
          started: r.started === true,
          notice: typeof r.notice === "string" ? r.notice.slice(0,80) : undefined,
          members,
        };
        this.seat = seat;
        this.joined = true;
        this.publish();
      } else if (raw.type === "field" && packet(raw.field)) {
        const f = raw.field;
        if (
          typeof f.phase === "string" &&
          ["wave", "hp", "max", "mana", "blink"].every(
            (k) => typeof f[k] === "number" && Number.isFinite(f[k]),
          )
        ) {
          const field = f as Field;
          if (field.boss !== undefined && !validBar(field.boss)) return;
          if (field.countdown !== undefined && !Number.isFinite(field.countdown)) return;
          if (field.cooldowns !== undefined && (!Array.isArray(field.cooldowns) ||
            field.cooldowns.length !== 3 || !field.cooldowns.every(Number.isFinite))) return;
          if (!Number.isSafeInteger(field.revision)) return;
          if (this.revision !== field.revision || field.phase !== "playing" || (field.countdown ?? 0) > 0) {
            this.controls = idleInput();
            this.castPulse = false;
          }
          this.revision = field.revision;
          this.hooks.field(field);
        }
      }
    });
  }
  private admit(c: DataConnection) {
    c.on("open", () => {
      if (this.closed) {
        c.close();
        return;
      }
      if (c.metadata?.protocol !== PROTOCOL) {
        c.send({ type: "reject", reason: INCOMPATIBLE });
        setTimeout(() => c.close(), 250);
        return;
      }
      const seat = [2, 3, 4].find(
        (n) =>
          n <= this.view.limit && !this.view.members.some((m) => m.seat === n),
      );
      if (this.view.started || !seat || this.links.has(c.peer)) {
        c.send({
          type: "reject",
          reason: this.view.started
            ? "The run has already started."
            : "This room is full.",
        });
        setTimeout(() => c.close(), 250);
        return;
      }
      const member = {
        seat,
        name: displayName(c.metadata?.name, seat),
        ready: false,
      };
      this.links.set(c.peer, { wire: c, member, last: performance.now() });
      this.view.notice = undefined;
      this.view.members.push(member);
      this.publish();
    });
    c.on("data", (v) => {
      const link = this.links.get(c.peer);
      if (link?.wire !== c || !packet(v)) return;
      link.last = performance.now();
      if (v.type === "recover" && this.media && link.last - (link.calledAt ?? 0) >= 4000) {
        this.callGuest(link, this.media);
      } else if (
        v.type === "ready" &&
        !this.view.started &&
        typeof v.value === "boolean" &&
        link.member.ready !== v.value
      ) {
        link.member.ready = v.value;
        this.publish();
      } else if (
        v.type === "controls" &&
        this.view.started &&
        Number.isSafeInteger(v.revision) && validInput(v.input)
      )
        this.hooks.input(link.member.seat, v.input, typeof v.revision === "number" ? v.revision : undefined);
    });
    const drop = () => {
      const l = this.links.get(c.peer);
      if (l?.wire !== c) return;
      this.links.delete(c.peer);
      l.call?.close();
      this.view.members = this.view.members.filter(
        (m) => m.seat !== l.member.seat,
      );
      this.view.notice = "P" + l.member.seat + (performance.now() - l.last > 18000 ? " timed out" : " left the room");
      this.hooks.drop(l.member.seat);
      this.publish();
    };
    c.on("close", drop);
    c.on("error", drop);
  }
  private publish() {
    if (this.closed) return;
    const snapshot = {
      ...this.view,
      members: this.view.members
        .map((m) => ({ ...m }))
        .sort((a, b) => a.seat - b.seat),
    };
    this.hooks.lobby(snapshot, this.seat);
    if (this.host)
      for (const l of this.links.values())
        if (l.wire.open)
          l.wire.send({ type: "lobby", protocol: PROTOCOL, room: snapshot, seat: l.member.seat });
  }
  ready(value: boolean) {
    if (this.hostWire?.open) this.hostWire.send({ type: "ready", value });
  }
  setInput(i: PartyInput) {
    if (i.cast && !this.controls.cast) this.castPulse = true;
    this.controls = { ...i, blink: i.blink || this.controls.blink };
  }
  start(stream: MediaStream) {
    if (
      this.closed ||
      !this.host ||
      this.view.started ||
      !this.links.size ||
      this.view.members.some((m) => !m.ready)
    )
      throw Error("Wait for every guest to ready up.");
    this.media = stream;
    this.view.started = true;
    this.publish();
    for (const l of this.links.values()) this.callGuest(l,stream);
    return this.view.members;
  }
  async videoStats(): Promise<Record<number, string>> {
    if (this.closed) return {};
    if (!this.host) return { 1: await readStream(this.guestCall?.peerConnection) };
    const links = [...this.links.values()];
    const rows = await Promise.all(links.map(async link =>
      [link.member.seat, await readStream(link.call?.peerConnection)] as const));
    return Object.fromEntries(rows);
  }

  private callGuest(link: Link, stream: MediaStream) {
    link.calledAt = performance.now();
    link.call?.close();
    link.call = this.peer.call(link.wire.peer, stream);
    // The guest watchdog requests a fresh track if delivery fails.
    const call = link.call;
    call.on("error", () => call.close());
  }
  recover() {
    if (this.closed || !this.hostWire?.open || !this.view.started) return;
    this.controls = idleInput();
    this.castPulse = false;
    this.guestCall?.close();
    this.guestCall = undefined;
    this.hostWire.send({ type: "recover" });
  }
  private tick() {
    const now = performance.now();
    if (!this.joined) {
      if (now - this.openAt > 30000)
        this.fail(
          "Could not connect to the room. Check the code. Networks that block peer connections need a working TURN relay.",
        );
      return;
    }
    if (this.host) {
      if (now - this.lastSend < 250) return;
      this.lastSend = now;
      for (const l of this.links.values()) {
        if (now - l.last > 18000) {
          l.wire.close();
          continue;
        }
        if (l.wire.open)
          l.wire.send(
            this.view.started
              ? { type: "field", field: this.hooks.read(l.member.seat) }
              : { type: "pulse" },
          );
      }
    } else {
      if (now - this.heard > 18000) {
        this.fail("The host stopped responding.");
        return;
      }
      if (this.hostWire?.open) {
        if (this.view.started) {
          this.hostWire.send({
            type: "controls",
            revision: this.revision,
            input: {
              ...this.controls,
              cast: this.controls.cast || this.castPulse,
            },
          });
          this.controls.blink = false;
          this.castPulse = false;
        } else if (now - this.lastSend > 800) {
          this.hostWire.send({ type: "pulse" });
          this.lastSend = now;
        }
      }
    }
  }
  close() {
    if (this.closed) return;
    this.closed = true;
    clearInterval(this.timer);
    for (const l of this.links.values()) {
      l.call?.close();
      l.wire.close();
    }
    this.links.clear();
    this.guestCall?.close();
    this.hostWire?.close();
    this.peer.destroy();
    this.media?.getTracks().forEach((t) => t.stop());
  }
}
