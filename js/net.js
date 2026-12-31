// Phones talking to phones. The host's phone holds the game; everyone else
// keeps one connection open to it and rebuilds that whenever it drops. It can
// be a direct one (WebRTC) or go through a relay: see config.js.

import { PEER_OPTIONS, RELAYS } from "./config.js";
import { hostRelay, guestRelay } from "./relay.js";

const ID_PREFIX = "four-deep-table-";
const PING_MS = 4000;
const SILENCE_MS = 13000; // three missed pings
const CONNECT_MS = 15000;
const WAIT_MS = 120000; // how long to look for a table that isn't answering

const newPeer = (id) => (id ? new window.Peer(id, { debug: 0, ...PEER_OPTIONS }) : new window.Peer({ debug: 0, ...PEER_OPTIONS }));

const post = (conn, msg) => { try { if (conn.open) conn.send(msg); } catch { /* the silence timer will catch it */ } };

export class Host {
  // on: { hello(info) -> {id}|{error}, action(id, a), gone(id), view(id), status(s) }
  constructor(code, on, { resuming = false } = {}) {
    Object.assign(this, { code, on, conns: new Map(), closed: false, everOpen: false, clashes: 0, resuming, direct: false });
    this.relays = RELAYS.map((url) => hostRelay(url, code, { connection: (conn) => this.accept(conn), up: () => this.report(), down: () => this.report() }));
    this.open();
    this.wake = () => {
      if (document.visibilityState !== "visible") { this.hid = Date.now(); return; }
      // Sending the link means leaving this page, and phones quietly cut off
      // pages they can't see. Don't wait to find out: hang up and call again.
      if (!this.hid || Date.now() - this.hid < 3000) return;
      this.hid = 0;
      this.relays.forEach((r) => r.restart());
      if (this.peer && !this.peer.destroyed && !this.peer.disconnected) this.peer.disconnect();
    };
    document.addEventListener("visibilitychange", this.wake);
    this.timer = setInterval(() => this.sweep(), PING_MS);
  }

  // New people can sit down as long as one way in is working.
  report() {
    if (this.closed) return;
    this.on.status(this.clashes > 30 ? "stuck" : this.direct || this.relays.some((r) => r.up) ? "open" : "offline");
  }

  open() {
    if (this.closed) return;
    let peer;
    try { peer = this.peer = newPeer(ID_PREFIX + this.code); } catch { return; } // no WebRTC here: the relay will do
    const retry = (ms) => {
      if (this.closed || this.peer !== peer) return;
      this.peer = null;
      peer.destroy();
      setTimeout(() => this.open(), ms);
    };
    peer.on("open", () => { this.everOpen = this.direct = true; this.clashes = 0; this.report(); });
    peer.on("connection", (conn) => this.accept(conn));
    peer.on("disconnected", () => {
      // Lost the broker only. Phones already at the table stay connected.
      if (this.closed || peer.destroyed) return;
      this.direct = false;
      this.report();
      setTimeout(() => { if (!this.closed && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 1500);
    });
    peer.on("error", (e) => {
      if (e.type === "unavailable-id") {
        // After a reload the broker can take a minute to release our old name.
        if (!this.everOpen && !this.resuming && !this.conns.size) { this.close(); return this.on.status("clash"); }
        this.direct = false;
        this.clashes++;
        this.report();
        return retry(3000);
      }
      if (["network", "server-error", "socket-error", "socket-closed"].includes(e.type)) {
        this.direct = false;
        this.report();
        if (peer.destroyed) retry(3000);
      }
    });
  }

  accept(conn) {
    let id = null;
    conn.seen = Date.now();
    conn.on("data", (m) => {
      conn.seen = Date.now();
      if (this.closed || !m || typeof m !== "object") return;
      if (m.t === "ping") {
        // Relays can lose a message, so a ping gets the whole picture back.
        return post(conn, id && this.conns.get(id) === conn ? { t: "view", view: this.on.view(id) } : { t: "pong" });
      }
      if (m.t === "hello" && !id) {
        const res = this.on.hello(m);
        if (res.error) { post(conn, { t: "reject", why: res.error }); setTimeout(() => conn.close(), 500); return; }
        id = res.id;
        const old = this.conns.get(id);
        this.conns.set(id, conn);
        if (old && old !== conn) { post(old, { t: "replaced" }); setTimeout(() => old.close(), 500); }
        this.on.joined();
        return;
      }
      if (m.t === "act" && id && this.conns.get(id) === conn) this.on.action(id, m.a);
    });
    conn.drop = () => {
      if (this.closed || !id || this.conns.get(id) !== conn) return;
      this.conns.delete(id);
      this.on.gone(id);
    };
    conn.on("close", conn.drop);
    conn.on("error", conn.drop);
  }

  sweep() {
    // If this phone was asleep, every timestamp is stale; give everyone a fresh start.
    const now = Date.now(), slept = now - (this.swept ?? now) > PING_MS * 2;
    this.swept = now;
    for (const conn of [...this.conns.values()]) {
      if (slept) conn.seen = now;
      else if (now - conn.seen > SILENCE_MS) { conn.drop(); conn.close(); }
    }
  }

  broadcast() { for (const [id, conn] of this.conns) post(conn, { t: "view", view: this.on.view(id) }); }

  dismiss(id) {
    const conn = this.conns.get(id);
    if (!conn) return;
    this.conns.delete(id);
    post(conn, { t: "reject", why: "removed" });
    setTimeout(() => conn.close(), 500);
  }

  close() {
    this.closed = true;
    clearInterval(this.timer);
    document.removeEventListener("visibilitychange", this.wake);
    for (const conn of this.conns.values()) post(conn, { t: "closed" });
    const peer = this.peer;
    setTimeout(() => { peer?.destroy(); this.relays.forEach((r) => r.close()); }, 400);
  }
}

export class Guest {
  // on: { view(v), status(s), ended(why) }
  // Until there's a seat, status is "waiting": nobody has answered yet.
  constructor(code, hello, on) {
    Object.assign(this, { code, hello, on, closed: false, seated: false, failures: 0, lines: [], since: Date.now() });
    this.connect();
    this.timer = setInterval(() => this.beat(), PING_MS);
    this.wake = () => {
      if (document.visibilityState !== "visible") return;
      if (this.live) this.beat(true);
      else if (!this.conn) this.connect();
    };
    document.addEventListener("visibilitychange", this.wake);
    addEventListener("online", this.wake);
    this.hint = setTimeout(() => { if (!this.seated && !this.closed) this.on.status("waiting"); }, 6000);
  }

  // Try every way in at once. The first to open wins and the rest are hung up.
  connect() {
    if (this.closed) return;
    this.teardown();
    const round = (this.round = {}), current = () => this.round === round && !this.closed;
    this.giveUp = setTimeout(() => { if (current()) this.failed(); }, CONNECT_MS);
    const won = (conn, line) => {
      if (!current() || this.conn) return;
      this.conn = conn;
      for (const other of this.lines) if (other !== line) other();
      this.lines = [line];
      this.seen = Date.now();
      post(conn, { t: "hello", ...this.hello });
    };
    const listen = (conn, line) => {
      conn.on("open", () => won(conn, line));
      conn.on("data", (m) => { if (current() && this.conn === conn) this.receive(m); });
      const lost = () => { if (current() && this.conn === conn) this.failed(); };
      conn.on("close", lost);
      conn.on("error", lost);
    };
    for (const url of RELAYS) {
      const conn = guestRelay(url, this.code), line = () => conn.close();
      this.lines.push(line);
      listen(conn, line);
      conn.on("reached", () => { this.reached = true; });
    }
    try { this.direct(current, listen); } catch { /* no WebRTC here: the relay will do */ }
  }

  direct(current, listen) {
    const peer = newPeer(), line = () => peer.destroy();
    this.lines.push(line);
    const call = () => { if (current() && !this.conn && !peer.destroyed && !peer.disconnected) listen(peer.connect(ID_PREFIX + this.code, { reliable: true, serialization: "json" }), line); };
    peer.on("open", call);
    // Once seated, losing the broker doesn't matter: the channel to the host is direct.
    peer.on("error", (e) => { if (e.type === "peer-unavailable") { this.reached = true; setTimeout(call, 2500); } });
  }

  receive(m) {
    this.seen = Date.now();
    if (m?.t === "view") {
      clearTimeout(this.giveUp);
      this.seated = true;
      this.live = true;
      this.failures = 0;
      this.on.status("open");
      this.on.view(m.view);
    }
    if (m?.t === "reject") this.end(m.why);
    if (m?.t === "closed" || m?.t === "replaced") this.end(m.t);
  }

  failed() {
    this.live = false;
    this.teardown();
    this.failures++;
    // Already seated: keep trying quietly. Not seated yet: give the host a
    // couple of minutes, because they may still be sending the link round.
    if (!this.seated && Date.now() - this.since > WAIT_MS) return this.end(this.reached ? "missing" : "unreachable");
    this.on.status(this.seated ? "offline" : "waiting");
    this.retry = setTimeout(() => this.connect(), Math.min(5000, 800 * this.failures));
  }

  beat(woke = false) {
    if (this.closed || !this.live) return;
    if (!woke && Date.now() - this.seen > SILENCE_MS) return this.failed();
    if (woke) {
      // Back from a locked screen: the channel may be dead without saying so.
      const asked = Date.now();
      setTimeout(() => { if (!this.closed && this.live && this.seen < asked) this.failed(); }, 2500);
    }
    if (this.conn) post(this.conn, { t: "ping" });
  }

  act(a) { if (this.live && this.conn) post(this.conn, { t: "act", a }); }

  teardown() {
    clearTimeout(this.giveUp);
    clearTimeout(this.retry);
    const lines = this.lines;
    this.lines = [];
    this.round = this.conn = null;
    lines.forEach((hangUp) => hangUp());
  }

  end(why) { if (this.closed) return; this.close(); this.on.ended(why); }

  close() {
    this.closed = true;
    this.live = false;
    clearInterval(this.timer);
    clearTimeout(this.hint);
    document.removeEventListener("visibilitychange", this.wake);
    removeEventListener("online", this.wake);
    this.teardown();
  }
}
