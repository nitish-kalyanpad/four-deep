// The way round networks that won't let phones talk to each other, which is
// most mobile data. Every phone can reach a website, so messages are passed
// through a public message relay (MQTT over a secure WebSocket) instead.
//
// Anyone can listen to a public relay, so everything is encrypted with a key
// made from the table code. That keeps out the curious, not the determined:
// a four-letter code can be guessed, so nothing private belongs in here.

const text = new TextEncoder(), untext = new TextDecoder();
const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
const randomId = () => hex(crypto.getRandomValues(new Uint8Array(8)));

/* ---------- just enough MQTT 3.1.1 to publish and to follow one topic ---------- */

const str = (s) => { const b = text.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(type, body) {
  const size = [];
  let n = body.length;
  do { const more = n > 127; size.push((n & 127) | (more ? 128 : 0)); n >>= 7; } while (n);
  const out = new Uint8Array(1 + size.length + body.length);
  out[0] = type;
  out.set(size, 1);
  out.set(body, 1 + size.length);
  return out;
}

class Line {
  // on: { up(), down(), message(bytes) }
  constructor(url, topic, on) {
    // wss://name:password@host signs in; browsers won't take that form themselves.
    const [, scheme, name, password, rest] = /^(wss?:\/\/)(?:([^:@/]*):([^@/]*)@)?(.*)$/.exec(url);
    const flags = name ? 0xc2 : 2; // always a clean session
    this.greeting = () => packet(0x10, [...str("MQTT"), 4, flags, 0, 60, ...str("fd" + randomId()), ...(name ? [...str(name), ...str(password)] : [])]);
    Object.assign(this, { url: scheme + rest, topic, on, up: false, closed: false, tries: 0 });
    this.open();
    this.timer = setInterval(() => {
      if (!this.up) return;
      if (this.quiet) return this.restart(); // asked last time and heard nothing
      this.quiet = true;
      this.write(packet(0xc0, []));
    }, 15000);
  }

  open() {
    if (this.closed) return;
    let ws;
    const lost = () => {
      if (this.ws !== ws || this.closed) return;
      this.drop();
      this.again = setTimeout(() => this.open(), Math.min(6000, 700 * ++this.tries) + Math.random() * 400);
    };
    try { ws = this.ws = new WebSocket(this.url, "mqtt"); } catch { this.ws = ws; return lost(); }
    ws.binaryType = "arraybuffer";
    this.buffer = new Uint8Array(0);
    this.patience = setTimeout(lost, 9000);
    ws.onopen = () => this.write(this.greeting());
    ws.onclose = ws.onerror = lost;
    ws.onmessage = (e) => { if (this.ws === ws) this.read(new Uint8Array(e.data), lost); };
  }

  read(bytes, lost) {
    this.quiet = false;
    let b = new Uint8Array(this.buffer.length + bytes.length);
    b.set(this.buffer);
    b.set(bytes, this.buffer.length);
    for (;;) {
      let size = 0, at = 1, shift = 0, byte = 128;
      while (byte & 128 && at < b.length) { byte = b[at++]; size += (byte & 127) * 2 ** shift; shift += 7; }
      if (b.length < 2 || byte & 128 || b.length < at + size) break;
      const type = b[0] >> 4, body = b.subarray(at, at + size);
      b = b.subarray(at + size);
      if (type === 2) { if (body[1]) return lost(); this.write(packet(0x82, [0, 1, ...str(this.topic), 0])); }
      if (type === 9) {
        if (body[2] & 128) return lost();
        clearTimeout(this.patience);
        this.up = true;
        this.tries = 0;
        this.on.up();
      }
      if (type === 3) this.on.message(body.slice(2 + (body[0] << 8) + body[1]));
    }
    this.buffer = b.slice();
  }

  write(bytes) { try { if (this.ws?.readyState === 1) this.ws.send(bytes); } catch { /* it will reconnect */ } }
  publish(topic, bytes) {
    const head = str(topic), body = new Uint8Array(head.length + bytes.length);
    body.set(head);
    body.set(bytes, head.length);
    if (this.up) this.write(packet(0x30, body));
  }

  drop() {
    const ws = this.ws, was = this.up;
    clearTimeout(this.patience);
    clearTimeout(this.again);
    this.ws = null;
    this.up = this.quiet = false;
    if (ws) { ws.onopen = ws.onclose = ws.onerror = ws.onmessage = null; try { ws.close(); } catch { /* already gone */ } }
    if (was) this.on.down();
  }
  restart() { this.drop(); this.tries = 0; this.open(); }
  close() { this.closed = true; clearInterval(this.timer); this.drop(); }
}

/* ---------- secrets ---------- */

const keys = new Map();
function keyFor(code) {
  if (!keys.has(code)) keys.set(code, (async () => {
    const base = await crypto.subtle.importKey("raw", text.encode(code), "PBKDF2", false, ["deriveBits"]);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: text.encode("four-deep table"), iterations: 100000 }, base, 384));
    return { topic: "four-deep/" + hex(bits.slice(0, 16)), key: await crypto.subtle.importKey("raw", bits.slice(16), "AES-GCM", false, ["encrypt", "decrypt"]) };
  })());
  return keys.get(code);
}
async function seal(key, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, text.encode(JSON.stringify(data))));
  const out = new Uint8Array(12 + sealed.length);
  out.set(iv);
  out.set(sealed, 12);
  return out;
}
const unseal = async (key, bytes) => JSON.parse(untext.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12) }, key, bytes.slice(12))));

/* ---------- a line that sends and receives sealed notes, in order ---------- */

class Post {
  constructor(url, code, mailbox, on) {
    this.closed = false;
    this.out = this.in = keyFor(code).then(({ topic, key }) => {
      if (this.closed) return;
      this.topic = topic;
      this.key = key;
      this.line = new Line(url, topic + mailbox, {
        up: () => on.up?.(),
        down: () => on.down?.(),
        message: (bytes) => { this.in = this.in.then(async () => { const note = await unseal(key, bytes); if (!this.closed) on.note(note); }).catch(() => {}); },
      });
    });
  }
  get up() { return !!this.line?.up; }
  send(mailbox, note) {
    this.out = this.out.then(async () => { if (this.line?.up) this.line.publish(this.topic + mailbox, await seal(this.key, note)); }).catch(() => {});
  }
  restart() { this.line?.restart(); }
  close() { this.out = this.out.then(() => { this.closed = true; this.line?.close(); }); }
}

// Looks enough like a PeerJS connection for net.js not to care which it has.
class Conn {
  constructor(send, bye) { Object.assign(this, { open: false, heard: {}, send, bye }); }
  on(what, fn) { this.heard[what] = fn; }
  tell(what, value) { this.heard[what]?.(value); }
  close() { if (this.shut) return; this.shut = true; this.open = false; this.bye(); this.tell("close"); }
}

/* ---------- the two ends ---------- */

// on: { connection(conn), up(), down() }
export function hostRelay(url, code, on) {
  const conns = new Map();
  const post = new Post(url, code, "/host", {
    up: on.up,
    down: on.down,
    note({ g, k, d }) {
      if (typeof g !== "string") return;
      const box = "/" + g;
      let conn = conns.get(g);
      if (k === "knock") {
        if (!conn) {
          if (conns.size >= 40) conns.values().next().value.close();
          conn = new Conn((data) => post.send(box, { k: "say", d: data }), () => { conns.delete(g); post.send(box, { k: "bye" }); });
          conn.open = true;
          conns.set(g, conn);
          on.connection(conn);
        }
        post.send(box, { k: "come in" });
      } else if (!conn) { if (k !== "bye") post.send(box, { k: "bye" }); } // from before a reload: start again
      else if (k === "say") conn.tell("data", d);
      else if (k === "bye") conn.close();
    },
  });
  return { get up() { return post.up; }, restart: () => post.restart(), close: () => post.close() };
}

export function guestRelay(url, code) {
  const g = randomId();
  let knocking;
  const conn = new Conn((d) => post.send("/host", { g, k: "say", d }), () => { clearInterval(knocking); post.send("/host", { g, k: "bye" }); post.close(); });
  const knock = () => { if (!conn.open && post.up) post.send("/host", { g, k: "knock" }); };
  const post = new Post(url, code, "/" + g, {
    up: () => { conn.tell("reached"); knock(); },
    note({ k, d }) {
      if (k === "come in" && !conn.open) { conn.open = true; clearInterval(knocking); conn.tell("open"); }
      if (k === "say") conn.tell("data", d);
      if (k === "bye") conn.close();
    },
  });
  // The host may be off sending somebody the link, so keep knocking.
  knocking = setInterval(knock, 1200);
  return conn;
}
