// The relay, against a tiny pretend MQTT broker.
import test from "node:test";
import assert from "node:assert/strict";
import { hostRelay, guestRelay } from "../js/relay.js";

const sockets = new Set(), seen = [];
let down = false;
globalThis.WebSocket = class {
  constructor() { this.readyState = 0; setTimeout(() => { if (down) return this.onclose?.(); this.readyState = 1; sockets.add(this); this.onopen?.(); }); }
  close() { this.readyState = 3; sockets.delete(this); }
  // Replies arrive split in two, as real ones can.
  give(bytes) { const b = Uint8Array.from(bytes); setTimeout(() => { this.onmessage?.({ data: b.slice(0, 1).buffer }); this.onmessage?.({ data: b.slice(1).buffer }); }); }
  send(b) {
    let at = 1;
    while (b[at++] & 128);
    const text = (i) => new TextDecoder().decode(b.slice(i + 2, i + 2 + b[i] * 256 + b[i + 1]));
    if (b[0] === 0x10) this.give([0x20, 2, 0, 0]);
    if (b[0] === 0x82) { this.topic = text(at + 2); this.give([0x90, 3, b[at], b[at + 1], 0]); }
    if (b[0] === 0x30) { seen.push(new TextDecoder().decode(b)); for (const s of sockets) if (s.topic === text(at)) s.give(b); }
  }
};
const until = async (what) => { for (let i = 0; i < 400 && !what(); i++) await new Promise((r) => setTimeout(r, 10)); assert.ok(what()); };

test("relay: joins with the right code only, keeps order, hides the contents, and waits for a host who is away", async () => {
  down = true;
  const heard = [], replies = [];
  let atHost, stranger = false, ended = false;
  const guest = guestRelay("ws://x", "BCDF"), wrong = guestRelay("ws://x", "ZZZZ");
  guest.on("data", (d) => replies.push(d));
  guest.on("close", () => { ended = true; });
  wrong.on("open", () => { stranger = true; });
  await new Promise((r) => setTimeout(r, 50));
  down = false;
  const host = hostRelay("ws://x", "BCDF", { up() {}, down() {}, connection(conn) { atHost = conn; conn.on("data", (d) => heard.push(d)); } });
  await until(() => guest.open);
  const big = "Maya's secret ".repeat(3000); // long enough to need a three-byte length
  for (let i = 0; i < 20; i++) guest.send({ i });
  atHost.send({ big });
  await until(() => heard.length === 20 && replies.length === 1);
  assert.deepEqual(heard.map((m) => m.i), [...Array(20).keys()]);
  assert.equal(replies[0].big, big);
  assert.ok(!seen.some((m) => m.includes("Maya") || m.includes("BCDF")));
  host.restart(); // back from another app: the same guest carries on
  await until(() => host.up);
  guest.send({ i: 20 });
  await until(() => heard.length === 21);
  atHost.close();
  await until(() => ended);
  assert.equal(stranger, false);
  wrong.close();
  host.close();
});
