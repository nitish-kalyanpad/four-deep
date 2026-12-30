// Phones talking to phones. The host's phone holds the game; everyone else
// keeps one data channel open to it and rebuilds that channel whenever it drops.

import { PEER_OPTIONS } from "./config.js";

const ID_PREFIX = "four-deep-table-";
const PING_MS = 4000;
const SILENCE_MS = 13000; // three missed pings
const CONNECT_MS = 15000;

const newPeer = (id) => (id ? new window.Peer(id, { debug: 0, ...PEER_OPTIONS }) : new window.Peer({ debug: 0, ...PEER_OPTIONS }));

const post = (conn, msg) => { try { if (conn.open) conn.send(msg); } catch { /* the silence timer will catch it */ } };

export class Host {
  // on: { hello(info) -> {id}|{error}, action(id, a), gone(id), view(id), status(s) }
  constructor(code, on, { resuming = false } = {}) {
    Object.assign(this, { code, on, conns: new Map(), closed: false, everOpen: false, clashes: 0, resuming });
    this.open();
    this.timer = setInterval(() => this.sweep(), PING_MS);
  }

  open() {
    if (this.closed) return;
    const peer = (this.peer = newPeer(ID_PREFIX + this.code));
    const retry = (ms) => {
      if (this.closed || this.peer !== peer) return;
      this.peer = null;
      peer.destroy();
      setTimeout(() => this.open(), ms);
    };
    peer.on("open", () => { this.everOpen = true; this.clashes = 0; this.on.status("open"); });
    peer.on("connection", (conn) => this.accept(conn));
    peer.on("disconnected", () => {
      // Lost the broker only. Phones already at the table stay connected.
      if (this.closed || peer.destroyed) return;
      this.on.status("offline");
      setTimeout(() => { if (!this.closed && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 2500);
    });
    peer.on("error", (e) => {
      if (e.type === "unavailable-id") {
        // After a reload the broker can take a minute to release our old name.
        if (!this.everOpen && !this.resuming) { this.close(); return this.on.status("clash"); }
        this.on.status(++this.clashes > 30 ? "stuck" : "offline");
        return retry(3000);
      }
      if (e.type === "browser-incompatible") return this.on.status("unsupported");
      if (["network", "server-error", "socket-error", "socket-closed"].includes(e.type)) {
        this.on.status("offline");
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
      if (m.t === "ping") return post(conn, { t: "pong" });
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
    for (const conn of this.conns.values()) post(conn, { t: "closed" });
    const peer = this.peer;
    setTimeout(() => peer?.destroy(), 400);
  }
}

export class Guest {
  // on: { view(v), status(s), ended(why) }
  constructor(code, hello, on) {
    Object.assign(this, { code, hello, on, closed: false, seated: false, failures: 0 });
    this.connect();
    this.timer = setInterval(() => this.beat(), PING_MS);
    this.wake = () => { if (document.visibilityState === "visible") this.beat(true); };
    document.addEventListener("visibilitychange", this.wake);
    addEventListener("online", this.wake);
  }

  connect() {
    if (this.closed) return;
    this.teardown();
    const peer = (this.peer = newPeer());
    const current = () => this.peer === peer && !this.closed;
    const fail = (why) => { if (current()) this.failed(why); };
    this.giveUp = setTimeout(() => fail("timeout"), CONNECT_MS);
    // Once seated, losing the broker doesn't matter: the channel to the host is direct.
    peer.on("error", (e) => { if (!this.live) fail(e.type); });
    peer.on("open", () => {
      if (!current()) return;
      const conn = (this.conn = peer.connect(ID_PREFIX + this.code, { reliable: true, serialization: "json" }));
      conn.on("open", () => { if (current()) { this.seen = Date.now(); post(conn, { t: "hello", ...this.hello }); } });
      conn.on("data", (m) => { if (current()) this.receive(m); });
      conn.on("close", () => fail("dropped"));
      conn.on("error", () => fail("dropped"));
    });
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

  failed(why) {
    this.live = false;
    this.teardown();
    if (why === "browser-incompatible") return this.end("unsupported");
    this.failures++;
    // Not seated yet: say what is wrong. Already seated: keep trying quietly.
    if (!this.seated && why === "peer-unavailable") return this.end("missing");
    if (!this.seated && this.failures >= 3) return this.end("unreachable");
    this.on.status("offline");
    this.retry = setTimeout(() => this.connect(), Math.min(5000, 800 * this.failures));
  }

  beat(woke = false) {
    if (this.closed || !this.live) return;
    if (!woke && Date.now() - this.seen > SILENCE_MS) return this.failed("silent");
    if (woke) {
      // Back from a locked screen: the channel may be dead without saying so.
      const asked = Date.now();
      setTimeout(() => { if (!this.closed && this.live && this.seen < asked) this.failed("silent"); }, 2500);
    }
    if (this.conn) post(this.conn, { t: "ping" });
  }

  act(a) { if (this.live && this.conn) post(this.conn, { t: "act", a }); }

  teardown() {
    clearTimeout(this.giveUp);
    clearTimeout(this.retry);
    const peer = this.peer;
    this.peer = this.conn = null;
    peer?.destroy();
  }

  end(why) { if (this.closed) return; this.close(); this.on.ended(why); }

  close() {
    this.closed = true;
    this.live = false;
    clearInterval(this.timer);
    document.removeEventListener("visibilitychange", this.wake);
    removeEventListener("online", this.wake);
    this.teardown();
  }
}
