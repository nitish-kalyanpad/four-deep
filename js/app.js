import qrcode from "../vendor/qrcode.mjs";
import * as engine from "./engine.js";
import * as ui from "./ui.js";
import { Host, Guest } from "./net.js";

const $ = (sel, el = document) => el.querySelector(sel);
const main = $("#main"), bar = $("#bar"), topbar = $("#top"), banner = $("#banner"), toastBox = $("#toast");
const LETTERS = "BCDFGHJKLMNPQRSTVWXZ"; // no vowels, so no accidental words
const DAY_PART = 8 * 3600e3;

/* ---------- storage ---------- */

const store = (area) => ({
  get(k) { try { return JSON.parse(area.getItem("four-deep." + k)); } catch { return null; } },
  set(k, v) { try { v === null ? area.removeItem("four-deep." + k) : area.setItem("four-deep." + k, JSON.stringify(v)); } catch { /* private mode */ } },
});
const tab = store(sessionStorage); // which seat this tab is sitting in
const device = store(localStorage); // name, drink, and any table this phone hosts

const random = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const newCode = () => Array.from({ length: 4 }, () => LETTERS[random(LETTERS.length)]).join("");
const newToken = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
// People paste the whole link into the code box, so look past the # if there is one.
const cleanCode = (s) => String(s ?? "").split("#").pop().toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
const codeInLink = () => { const c = cleanCode(location.hash); return c.length === 4 ? c : ""; };
const linkTo = (code) => location.href.split("#")[0] + "#" + code;
const setHash = (code) => history.replaceState(null, "", code ? "#" + code : location.pathname + location.search);

/* ---------- being at a table ---------- */

let game = null; // { code, act(a), leave(), host }
let view = null;
let form = { name: device.get("me")?.name ?? "", drink: device.get("me")?.drink ?? "pint", error: "", busy: "" };

function openTable(saved = null) {
  const token = saved?.token ?? newToken();
  const state = saved?.state ?? engine.createRoom(newCode(), device.get("decks"));
  if (saved) state.players.forEach((p) => { p.connected = p.id === state.hostId || !!p.bot; });
  else engine.join(state, { token, name: form.name, drink: form.drink });
  const me = state.hostId, code = state.code;

  const refresh = () => {
    device.set("table", { token, state, at: Date.now() });
    device.set("decks", state.bags);
    net.broadcast();
    show(engine.viewFor(state, me));
  };
  const bots = setInterval(() => {
    const next = engine.botMove(state);
    if (next && engine.act(state, next.id, next.action)) refresh();
  }, 1100);
  const net = new Host(code, {
    hello: (m) => engine.join(state, m),
    joined: refresh,
    gone: (id) => { if (engine.setConnected(state, id, false)) refresh(); },
    action: (id, a) => {
      // Hosting powers belong to this phone alone; the engine checks that too.
      if (a?.type === "leave") { engine.removePlayer(state, id); net.dismiss(id); return refresh(); }
      if (engine.act(state, id, a)) refresh();
    },
    view: (id) => engine.viewFor(state, id),
    status: (s) => {
      if (s === "clash") { clearInterval(bots); game = null; return openTable(); }
      say(s === "open" ? "" : s === "stuck" ? "This table seems to be open in another tab."
        : "Connecting… nobody new can join until this clears.");
    },
  }, { resuming: !!saved });

  game = {
    code, host: true,
    act: (a) => {
      if (!engine.act(state, me, a)) return;
      if (a.type === "kick") net.dismiss(a.id);
      refresh();
    },
    leave: () => { clearInterval(bots); net.close(); device.set("table", null); },
  };
  tab.set("seat", { role: "host", code });
  setHash(code);
  refresh();
}

function joinTable(code, token = newToken()) {
  const { name, drink } = form;
  form.busy = `Looking for table ${code}…`;
  form.error = "";
  const net = new Guest(code, { token, name, drink }, {
    view: (v) => {
      form.busy = "";
      tab.set("seat", { role: "guest", code, token });
      show(v);
    },
    status: (s) => {
      if (!view) {
        if (s !== "waiting") return;
        form.busy = `Table ${code} hasn't answered yet. Check the code, and ask the host to go back to the game on their phone. Still trying…`;
        return showHome();
      }
      const host = view.players.find((p) => p.id === view.hostId)?.name;
      say(s === "open" ? "" : `Lost ${host}'s phone. Trying again… ${host} needs to keep the game on screen.`);
    },
    ended: (why) => goHome({
      missing: `There's no table ${code} open right now. Check the code, or ask the host to open the game on their phone.`,
      unreachable: `Couldn't get through to table ${code}. Check your internet, or switch between Wi-Fi and mobile data.`,
      full: "That table is full.",
      taken: `Someone at table ${code} is already called ${name}. Use another name.`,
      removed: "You've left the table.",
      closed: "The host closed the table. Thanks for playing.",
      replaced: "You're playing in another tab.",
    }[why] ?? "That didn't work. Try again.", why === "closed" || why === "replaced" ? "" : code),
  });
  game = { code, host: false, act: (a) => net.act(a), leave: () => { net.act({ type: "leave" }); setTimeout(() => net.close(), 300); }, cancel: () => net.close() };
  setHash(code);
  showHome();
}

function goHome(error = "", hash = "") {
  game = view = null;
  tab.set("seat", null);
  setHash(hash);
  say("");
  Object.assign(form, { error, busy: "" });
  showHome();
}

/* ---------- drawing the screen ---------- */

let painted = "", screenKey = "";

function paint(html, key) {
  html = String(html);
  // The round-by-round clip ids change every time; ignore them when comparing.
  const same = html.replace(/\bg\d+\b/g, "");
  if (same === painted && key === screenKey) return;
  const fresh = key !== screenKey;
  painted = same;
  screenKey = key;
  main.innerHTML = html;
  main.classList.toggle("enter", fresh);
  if (fresh) {
    scrollTo(0, 0);
    main.focus({ preventScroll: true });
    void main.offsetWidth;
  }
  armPad();
}

function showHome() {
  document.body.dataset.game = "home";
  topbar.innerHTML = "";
  bar.hidden = true;
  const saved = device.get("table");
  const reopen = saved && Date.now() - saved.at < DAY_PART ? saved.state.code : "";
  paint(ui.home({ ...form, code: codeInLink(), reopen }), "home");
}

function show(v) {
  const before = view;
  view = v;
  const playing = v.mode && v.round;
  document.body.dataset.game = playing ? v.round.game : "lobby";
  topbar.innerHTML = ui.top(v);
  if (playing) paint(ui.round(v), `${v.n}/${v.round.stage}/${v.round.stage === "guess" ? v.turn : ""}`);
  else paint(ui.lobby(v, { qr: qr(linkTo(v.code)) }), "lobby");
  drawBar(v);
  const landed = playing && v.round.stage === "reveal" && !(before?.n === v.n && before.round?.stage === "reveal");
  if (landed && v.round.sips[v.you]) navigator.vibrate?.([60, 60, 120]);
  stayAwake();
}

// The glasses are updated in place so the drink can be seen going down.
let barKey = "";
function drawBar(v) {
  bar.hidden = false;
  const key = v.you + v.players.map((p) => p.id + p.name + p.drink).join();
  if (key !== barKey) { barKey = key; bar.innerHTML = v.players.map((p) => ui.seat(v, p)).join(""); }
  const r = v.mode && v.round;
  const turnBased = r && ["guess", "draw", "pick", "rule", "choose", "bluff", "bet", "perform"].includes(r.stage);
  for (const p of v.players) {
    const el = $(`[data-seat="${p.id}"]`, bar);
    $(".glass", el).style.setProperty("--drop", ui.drop(p) + "px");
    $(".sips", el).textContent = p.connected ? ui.tally(v, p.sips) : "away";
    el.classList.toggle("away", !p.connected);
    el.classList.toggle("turn", !!turnBased && v.turn === p.id);
    el.classList.toggle("done", !!r && r.stage !== "reveal" && !!r.answered?.includes(p.id));
    el.classList.toggle("drinking", !!r && r.stage === "reveal" && !!r.sips[p.id] && (r.dares?.[p.id]?.state ?? "bottled") === "bottled");
    if (p.id === v.you) el.setAttribute("aria-label", `Your glass, ${ui.tally(v, p.sips)}. Tap to log one more.`);
  }
}

const qrs = {};
function qr(text) {
  if (!qrs[text]) {
    const q = qrcode(0, "M");
    q.addData(text);
    q.make();
    qrs[text] = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true, alt: "QR code that opens this table" });
  }
  return qrs[text];
}

const say = (text) => { banner.textContent = text; banner.hidden = !text; };

let toastTimer;
function toast(text, undo) {
  toastBox.innerHTML = "";
  toastBox.append(text);
  if (undo) {
    const b = Object.assign(document.createElement("button"), { textContent: "Undo", className: "quiet" });
    b.onclick = () => { undo(); toastBox.classList.remove("on"); };
    toastBox.append(b);
  }
  toastBox.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBox.classList.remove("on"), 3500);
}

function ask(question, yes) {
  const box = $("#ask");
  box.innerHTML = ui.h`<form method="dialog"><p>${question}</p><button class="big" value="yes">${yes}</button><button class="line" value="no">Never mind</button></form>`;
  box.returnValue = "no";
  box.showModal();
  return new Promise((done) => box.addEventListener("close", () => done(box.returnValue === "yes"), { once: true }));
}

/* ---------- the reaction pad ---------- */

// Each phone times its own thumb from its own screen, so a slow connection
// never costs anyone a sip.
let pad = null;
function armPad() {
  if (pad) { clearTimeout(pad.go); clearTimeout(pad.stop); pad = null; }
  const el = $("[data-pad]", main);
  if (!el) return;
  const n = view.n, stage = el.dataset.pad, delay = +el.dataset.delay, label = $("span", el);
  const mine = (pad = { live: 0, sent: false });
  const send = (a, text) => {
    if (mine.sent) return;
    mine.sent = true;
    clearTimeout(mine.go); clearTimeout(mine.stop);
    el.className = "pad sent";
    label.textContent = text;
    game.act({ type: "tap", n, stage, ...a });
  };
  mine.go = setTimeout(() => {
    if (mine.sent) return;
    el.classList.add("live");
    label.textContent = stage === "race" ? "Floor!" : "Tap!";
    mine.live = performance.now();
    requestAnimationFrame(() => { if (pad === mine) mine.live = performance.now(); });
  }, delay);
  mine.stop = setTimeout(() => send({ ms: 3000 }, "Too slow"), delay + 3000);
  mine.tap = () => {
    if (mine.live) { const ms = Math.max(0, Math.round(performance.now() - mine.live)); send({ ms }, `${ms} ms`); }
    else if (stage === "armed") send({ early: true }, "Too early");
  };
}
main.addEventListener("pointerdown", (e) => { if (e.target.closest("[data-pad]")) { e.preventDefault(); pad?.tap(); } });
main.addEventListener("keydown", (e) => { if (e.target.closest("[data-pad]") && (e.key === " " || e.key === "Enter")) { e.preventDefault(); if (!e.repeat) pad?.tap(); } });

/* ---------- taps ---------- */

const here = (a) => ({ n: view.n, stage: view.round?.stage, ...a });
const does = {
  async game(d) {
    if (["truth", "fib"].includes(d.game) && !(await ask("This one's 18+ and very rude. Is everyone at the table an adult who wants to play it?", "Yes, start"))) return;
    game?.act({ type: "game", game: d.game });
  },
  vote: (d) => game.act(here({ type: "vote", id: d.id })),
  answer: (d) => game.act(here({ type: "answer", value: +d.value })),
  ready: () => game.act(here({ type: "ready" })),
  guess: (d) => game.act(here({ type: "guess", higher: d.higher === "1" })),
  draw: () => game.act(here({ type: "draw" })),
  pick: (d) => game.act(here({ type: "pick", id: d.id })),
  next: () => game.act(here({ type: "next" })),
  skip: () => game.act(here({ type: "skip" })),
  sip: () => { game.act({ type: "sip" }); toast(`One more ${view.stakes === "points" ? "point" : "sip"} logged. `, () => game?.act({ type: "unsip" })); },
  choose: (d) => game.act(here({ type: "choose", what: d.what })),
  pass: () => game.act(here({ type: "pass" })),
  performed: (d) => game.act(here({ type: "performed", done: d.done === "1" })),
  idea: (d) => { const box = $("#rule [name=text]"); box.value = d.text; box.focus(); },
  dare: () => game.act(here({ type: "dare" })),
  dared: (d) => game.act(here({ type: "dared", done: d.done === "1" })),
  async stakes(d) {
    if (d.stakes === view.stakes) return;
    if (view.players.some((p) => p.sips) && !(await ask("Switch? Everyone's tally goes back to zero.", "Switch"))) return;
    game?.act({ type: "stakes", stakes: d.stakes });
  },
  async kick(d) {
    const p = view.players.find((q) => q.id === d.id);
    if (p && (await ask(`Remove ${p.name} from the table?`, "Remove"))) game?.act({ type: "kick", id: d.id });
  },
  async lobby() {
    if (view.mode !== "kings" || (await ask("Change game? This deck of Kings will be cleared.", "Change game"))) game?.act({ type: "lobby" });
  },
  async leave() {
    if (!(await ask(game.host ? "Close the table? The game ends for everyone." : "Leave the table?", game.host ? "Close table" : "Leave"))) return;
    game?.leave();
    goHome();
  },
  async share() {
    const url = linkTo(view.code);
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: "Four Deep", text: `Come and sit down. Table ${view.code}`, url }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); toast("Link copied."); } catch { toast(url); }
  },
  cancel: () => { game?.cancel?.(); goHome("", codeInLink()); },
  reopen: () => openTable(device.get("table")),
};

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el || el.disabled) return;
  does[el.dataset.act]?.(el.dataset);
});

// "Done" on the keyboard after typing a name shouldn't pick a button for you.
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.name === "name") { e.preventDefault(); e.target.blur(); }
});

document.addEventListener("submit", (e) => {
  if (e.target.id === "rule") {
    e.preventDefault();
    const text = e.target.text.value.trim();
    if (text) game.act(here({ type: "rule", text }));
    else e.target.text.focus();
  }
  if (e.target.id !== "enter") return;
  e.preventDefault();
  if (form.busy) return;
  const data = new FormData(e.target), typed = cleanCode(data.get("code"));
  const join = e.submitter?.value === "join";
  Object.assign(form, { name: engine.cleanName(data.get("name")), drink: data.get("drink") ?? "pint", error: "" });
  const code = typed || codeInLink();
  if (!form.name) form.error = "Add your name so the table knows who to blame.";
  else if (join && code.length !== 4) form.error = "Table codes are four letters. The host can see theirs at the top of the screen.";
  if (form.error) {
    showHome();
    main.querySelector(form.name ? "[name=code]" : "[name=name]")?.focus();
    return;
  }
  device.set("me", { name: form.name, drink: form.drink });
  join ? joinTable(code) : openTable();
});

addEventListener("hashchange", () => { if (!game) showHome(); });

/* ---------- keep the screen on: a sleeping host pauses everyone ---------- */

let lock = null;
async function stayAwake() {
  if (lock || !game || !navigator.wakeLock || document.visibilityState !== "visible") return;
  lock = "asking";
  try {
    lock = await navigator.wakeLock.request("screen");
    lock.addEventListener("release", () => { lock = null; });
  } catch { lock = null; }
}
document.addEventListener("visibilitychange", stayAwake);

/* ---------- keep up to date ---------- */

// Phones hang on to old copies of a page for a long time. Ask which version is
// current and reload if it isn't this one, but never in the middle of a round
// or while somebody is typing. Seats and tables survive a reload.
const VERSION = $("meta[name=version]")?.content;
async function update() {
  try {
    const latest = (await (await fetch("version.txt?" + Date.now(), { cache: "no-store" })).text()).trim();
    if (!/^\w{6,20}$/.test(latest) || latest === VERSION || tab.get("updated") === latest) return;
    if (view?.mode || form.busy || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
    const page = await (await fetch(location.pathname + location.search, { cache: "reload" })).text();
    if (!page.includes(latest)) return; // still being published: next time
    tab.set("updated", latest); // once is enough, even if it doesn't take
    location.reload();
  } catch { /* offline: carry on with what we have */ }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") update(); });
update();

/* ---------- start, or pick up where this tab left off ---------- */

const seat = tab.get("seat"), linked = codeInLink();
if (seat && (!linked || linked === seat.code)) {
  const saved = device.get("table");
  if (seat.role === "host" && saved?.state.code === seat.code) openTable(saved);
  else if (seat.role === "guest") joinTable(seat.code, seat.token);
  else goHome();
} else showHome();
