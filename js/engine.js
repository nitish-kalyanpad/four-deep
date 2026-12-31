// The rules. No DOM and no network in here: the host's browser feeds in
// actions, and every phone gets its own view with the secrets taken out.

import { LIKELY, NEVER, SPLIT, CATEGORIES, RULES, DARES, TRUTHS, SYNC, BOLLYWOOD_TRUTHS, BOLLYWOOD_DARES, HOLLYWOOD_TRUTHS, HOLLYWOOD_DARES } from "./content.js";
import { FACTS } from "./facts.js";
import { FILMI } from "./filmi.js";
import { FILMI_SPICY } from "./filmispicy.js";
import { PAIRS } from "./liar.js";
import { SPICY_TRUTHS, SPICY_DARES, SPICY_BOLLYWOOD_TRUTHS, SPICY_BOLLYWOOD_DARES } from "./spicy.js";
import { MAX_PLAYERS, PRETEND_PLAYERS, MAX_SIPS_PER_ROUND, WATER_EVERY } from "./config.js";

export const DRINKS = ["pint", "wine", "tumbler", "soft"];
export const GAMES = ["shuffle", "fib", "liar", "kings", "likely", "never", "split", "sync", "truth", "draw", "hilo"];
export const STAKES = ["drinks", "points"]; // points is the no-drinks version
const SHUFFLED = GAMES.filter((g) => g !== "shuffle" && g !== "kings");
const TURN_STAGES = ["guess", "draw", "pick", "rule", "choose", "bluff", "bet", "perform"];
const SUITS = ["S", "H", "D", "C"];
export const NEEDS_THREE = ["liar"]; // no use to two people
// What Truth or dare asks, in turn: Bollywood three times in five, first one included.
const FILM_MIX = ["bollywood", "bollywood", "hollywood", "bollywood", "general"];
const PROMPTS = {
  truth: { bollywood: BOLLYWOOD_TRUTHS, hollywood: HOLLYWOOD_TRUTHS, general: TRUTHS },
  dare: { bollywood: BOLLYWOOD_DARES, hollywood: HOLLYWOOD_DARES, general: DARES },
};
// The 18+ version, played when the host picks Truth or dare by name. In House
// mix it keeps to the clean prompts above.
const SPICY_MIX = ["bollywood", "general", "bollywood", "general", "bollywood"];
const SPICY = {
  truth: { bollywood: SPICY_BOLLYWOOD_TRUTHS, general: SPICY_TRUTHS },
  dare: { bollywood: SPICY_BOLLYWOOD_DARES, general: SPICY_DARES },
};
// Spot the lie is Bollywood four times in five, and half of that is 18+ unless
// it came up in House mix.
const FIB_MIX = ["rude", "film", "rude", "film", "general"];
const ALL_DARES = [...DARES, ...BOLLYWOOD_DARES, ...HOLLYWOOD_DARES];
const TIMEOUT_MS = 3000;

// Which submissions each stage waits for before it can move on by itself.
const COLLECTS = {
  vote: { fib: "answer", likely: "vote", never: "answer", split: "answer", sync: "answer" },
  brief: { liar: "ready" },
  accuse: { never: "vote", liar: "vote" },
  ready: { draw: "ready" },
  bluff: { truth: "answer" }, // 0 for true, 1 for a lie
  bet: { truth: "answer" }, // 0 for they'll do it, 1 for they won't
  armed: { draw: "tap" },
  race: { kings: "tap" },
};

// `decks` is what this phone hadn't used up by the end of its last table. They
// are shuffled again, so every table starts differently and nothing comes round
// twice until a whole list is spent.
export function createRoom(code, decks = null, rng = Math.random) {
  const bags = {};
  for (const [key, left] of Object.entries(decks ?? {})) {
    if (Array.isArray(left) && left.every(Number.isInteger)) bags[key] = shuffle([...left], rng);
  }
  return {
    code, stakes: "drinks", players: [], nextId: 1, hostId: null, mode: null, n: 0, sinceWater: 0,
    turn: null, lastGame: null, round: null, kings: null, bags,
  };
}

export const cleanName = (s) =>
  String(s ?? "").replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, 12).trim();

const sameName = (a, b) => a.toLocaleLowerCase() === b.toLocaleLowerCase();
const player = (s, id) => s.players.find((p) => p.id === id);
const here = (s) => s.players.filter((p) => p.connected);
// The player on the spot doesn't get to guess about themselves.
const sitsOut = (s, id) => id === s.turn && ["bluff", "bet"].includes(s.round.stage);

// Seats a player, or gives them their old seat back. The token is a secret only
// that phone knows; a matching name also works if the seat's phone has dropped.
export function join(s, { token, name, drink }, rng = Math.random) {
  name = cleanName(name);
  if (typeof token !== "string" || token.length < 8 || token.length > 64) return { error: "bad" };
  let p = s.players.find((q) => q.token === token);
  if (!p) {
    if (!name) return { error: "name" };
    p = s.players.find((q) => !q.bot && sameName(q.name, name));
    if (p && (p.connected || p.id === s.hostId)) return { error: "taken" };
    if (p) p.token = token;
  }
  if (p) {
    if (p.id !== s.hostId) removeBots(s, rng);
    p.connected = true;
    return { id: p.id };
  }
  if (s.players.filter((q) => !q.bot).length >= MAX_PLAYERS) return { error: "full" };
  removeBots(s, rng); // somebody real is here
  p = seat(s, { token, name, drink });
  s.hostId ??= p.id;
  s.turn ??= p.id;
  return { id: p.id };
}

function seat(s, { token = null, name, drink, bot = false }) {
  const used = new Set(s.players.map((q) => q.color));
  let color = 0;
  while (used.has(color)) color++;
  const p = { id: "p" + s.nextId++, token, name, color, drink: DRINKS.includes(drink) ? drink : "pint", sips: 0, connected: true, bot };
  s.players.push(p);
  return p;
}

/* ---------- pretend players ---------- */

function addBots(s) {
  PRETEND_PLAYERS.slice(0, MAX_PLAYERS - s.players.length)
    .forEach((name, i) => seat(s, { name, drink: DRINKS[(i + 1) % DRINKS.length], bot: true }));
}

// Practice doesn't count, so the tally starts again once they've gone.
function removeBots(s, rng) {
  const bots = s.players.filter((p) => p.bot);
  if (!bots.length) return;
  bots.forEach((p) => removePlayer(s, p.id, rng));
  s.players.forEach((p) => { p.sips = 0; });
}

// The next thing a pretend player would do, as { id, action }, or null if they
// are all waiting for a person.
export function botMove(s, rng = Math.random) {
  const r = s.round, bots = s.players.filter((p) => p.bot);
  if (!s.mode || !r || !bots.length || r.stage === "reveal") return null;
  const move = (id, action) => ({ id, action: { n: s.n, stage: r.stage, ...action } });
  const someone = (list) => list[int(rng, list.length)].id;

  const wanted = COLLECTS[r.stage]?.[r.game];
  if (wanted) {
    const bot = bots.find((p) => !(p.id in r.in) && !sitsOut(s, p.id));
    if (!bot) return null;
    if (wanted === "ready") return move(bot.id, { type: "ready" });
    if (wanted === "vote") return move(bot.id, { type: "vote", id: someone(s.players.filter((p) => p !== bot)) });
    if (wanted === "answer") return move(bot.id, { type: "answer", value: int(rng, r.options?.length ?? 2) });
    // Races are timed on each phone, so they wait to see you tap first.
    if (here(s).some((p) => !p.bot && !(p.id in r.in))) return null;
    return move(bot.id, rng() < 0.08 ? { type: "tap", early: true, ms: 0 } : { type: "tap", ms: 230 + int(rng, 420) });
  }
  const bot = bots.find((p) => p.id === s.turn);
  if (!bot) return null;
  return move(bot.id, {
    guess: { type: "guess", higher: r.card?.rank < 8 },
    draw: { type: "draw" },
    pick: { type: "pick", id: someone(s.players.filter((p) => p !== bot)) },
    rule: { type: "rule", text: r.idea },
    choose: { type: "choose", what: rng() < 0.5 ? "truth" : "dare" },
    perform: { type: "performed", done: rng() < 0.8 },
  }[r.stage]);
}

export function setConnected(s, id, connected, rng = Math.random) {
  const p = player(s, id);
  if (!p || p.connected === connected) return false;
  p.connected = connected;
  settle(s, rng);
  return true;
}

export function removePlayer(s, id, rng = Math.random) {
  if (!player(s, id) || id === s.hostId) return false;
  if (s.turn === id) {
    if (s.round?.game === "truth" && ["bluff", "bet", "perform"].includes(s.round.stage)) callOff(s);
    else if (s.round && TURN_STAGES.includes(s.round.stage)) skip(s, rng);
    if (s.turn === id) passTurn(s);
  }
  s.players = s.players.filter((p) => p.id !== id);
  const r = s.round;
  // No liar, or nobody left to hide among: call the round off.
  if (r?.game === "liar" && r.stage !== "reveal" && (r.secret.liar === id || s.players.length < 3)) {
    callOff(s);
  }
  if (r?.in && r.stage !== "reveal") {
    delete r.in[id];
    if (r.secret?.owned) r.secret.owned = r.secret.owned.filter((q) => q !== id);
    if (r.game === "likely" || r.stage === "accuse") for (const k in r.in) if (r.in[k] === id) delete r.in[k];
  }
  if (s.kings) {
    if (s.kings.queen === id) s.kings.queen = null;
    if (s.kings.mate && [s.kings.mate.from, s.kings.mate.to].includes(id)) s.kings.mate = null;
  }
  settle(s, rng);
  return true;
}

// Applies one action from one player. Returns true if anything changed.
export function act(s, pid, a, rng = Math.random) {
  const me = player(s, pid);
  if (!me || !a || typeof a !== "object") return false;
  const r = s.round;

  switch (a.type) {
    case "sip": me.sips++; return true;
    case "unsip": if (!me.sips) return false; me.sips--; return true;
    case "game":
      if (pid !== s.hostId || !GAMES.includes(a.game)) return false;
      if (here(s).length < 2) addBots(s);
      if (NEEDS_THREE.includes(a.game) && here(s).length < 3) { removeBots(s, rng); return false; }
      s.mode = a.game;
      s.kings = null;
      startRound(s, rng);
      return true;
    case "stakes":
      // Sips and points don't add up, so switching starts the tally again.
      if (pid !== s.hostId || s.mode || !STAKES.includes(a.stakes) || a.stakes === s.stakes) return false;
      s.stakes = a.stakes;
      s.players.forEach((p) => { p.sips = 0; });
      return true;
    case "lobby":
      if (pid !== s.hostId || !s.mode) return false;
      s.mode = null; s.round = null; s.kings = null;
      removeBots(s, rng);
      return true;
    case "kick": return pid === s.hostId && removePlayer(s, a.id, rng);
  }

  // Everything below is about the round on screen. A tap that was meant for an
  // earlier round or stage is dropped, so two people hitting Next is harmless.
  if (!r || a.n !== s.n || (a.stage && a.stage !== r.stage)) return false;

  if (a.type === "next") {
    if (r.stage !== "reveal" || daring(s).length) return false;
    startRound(s, rng);
    return true;
  }
  // Losers can swap what they owe for a dare, or change their mind and pay up.
  if (a.type === "dare") {
    if (r.stage !== "reveal" || r.game === "truth" || !r.sips[pid] || r.dares?.[pid]) return false;
    (r.dares ??= {})[pid] = { text: deal(s, "dares", ALL_DARES, rng), state: "doing" };
    me.sips = Math.max(0, me.sips - r.sips[pid]);
    return true;
  }
  if (a.type === "dared") {
    const d = r.dares?.[pid];
    if (d?.state !== "doing" || typeof a.done !== "boolean") return false;
    d.state = a.done ? "done" : "bottled";
    if (!a.done) me.sips += r.sips[pid];
    return true;
  }
  if (a.type === "skip") {
    if (pid !== s.hostId) return false;
    if (r.stage === "reveal") {
      if (!daring(s).length) return false;
      startRound(s, rng);
    } else skip(s, rng);
    return true;
  }

  const wanted = COLLECTS[r.stage]?.[r.game];
  if (wanted) {
    // Rather not answer? Pay up and nobody finds out what the phone told you.
    if (r.stage === "bluff" && a.type === "pass" && pid === s.turn) {
      delete r.secret;
      r.in = {};
      r.done = false;
      reveal(s, { [pid]: 2 });
      return true;
    }
    if (a.type !== wanted || pid in r.in || sitsOut(s, pid)) return false;
    let v = true;
    if (wanted === "vote") { if (!player(s, a.id) || (r.stage === "accuse" && a.id === pid)) return false; v = a.id; }
    if (wanted === "answer") { if (!Number.isInteger(a.value) || a.value < 0 || a.value >= (r.options?.length ?? 2)) return false; v = a.value; }
    if (wanted === "tap") {
      if (r.stage === "armed" && a.early === true) v = -1;
      else if (Number.isFinite(a.ms) && a.ms >= 0) v = Math.min(TIMEOUT_MS, Math.round(a.ms));
      else return false;
    }
    r.in[pid] = v;
    settle(s, rng);
    return true;
  }

  if (pid !== s.turn) return false;
  if (r.stage === "guess" && a.type === "guess" && typeof a.higher === "boolean") return guess(s, a.higher, rng);
  if (r.stage === "draw" && a.type === "draw") return drawKings(s, rng);
  if (r.stage === "pick" && a.type === "pick" && player(s, a.id)) return pickKings(s, a.id);
  if (r.stage === "choose" && a.type === "choose" && (a.what === "truth" || a.what === "dare")) {
    r.what = a.what;
    s.asked ??= { truth: 0, dare: 0 }; // counted apart, so always picking one still gets the full mix
    const mix = r.spicy ? SPICY_MIX : FILM_MIX, about = mix[s.asked[a.what]++ % mix.length];
    r.prompt = deal(s, `${r.spicy ? "spicy " : ""}${about} ${a.what} `, (r.spicy ? SPICY : PROMPTS)[a.what][about], rng);
    // Truth: the phone tells you whether to lie, and the rest work out which it was.
    // Dare: the rest bet on whether you'll go through with it.
    r.in = {};
    if (a.what === "truth") r.secret = { lying: rng() < 0.5 };
    r.stage = a.what === "truth" ? "bluff" : "bet";
    return true;
  }
  if (r.stage === "perform" && a.type === "performed" && typeof a.done === "boolean") {
    r.done = a.done;
    const sips = Object.fromEntries(Object.entries(r.in).filter(([id, bet]) => player(s, id) && bet !== (a.done ? 0 : 1)).map(([id]) => [id, 1]));
    if (!a.done) sips[pid] = 2;
    reveal(s, sips);
    return true;
  }
  if (r.stage === "rule" && a.type === "rule") {
    const text = String(a.text ?? "").replace(/\s+/g, " ").trim().slice(0, 70);
    if (!text) return false;
    s.kings.rules.push({ by: me.name, text });
    if (s.kings.rules.length > 4) s.kings.rules.shift();
    reveal(s, {});
    return true;
  }
  return false;
}

/* ---------- rounds ---------- */

function startRound(s, rng) {
  s.n++;
  if (s.sinceWater >= WATER_EVERY) {
    s.sinceWater = 0;
    s.round = { game: s.stakes === "points" ? "scores" : "water", stage: "reveal", sips: {} };
    return;
  }
  s.sinceWater++;
  let game = s.mode;
  if (game === "shuffle") {
    const pool = SHUFFLED.filter((g) => g !== s.lastGame && (here(s).length > 2 || !NEEDS_THREE.includes(g)));
    game = pool[int(rng, pool.length)];
  }
  if (NEEDS_THREE.includes(game) && here(s).length < 3) { // people have left: back to the lobby
    s.mode = null;
    s.round = null;
    return;
  }
  s.lastGame = game;
  if (!player(s, s.turn)?.connected) passTurn(s);

  if (game === "fib") {
    s.fibs ??= 0;
    const about = FIB_MIX[s.fibs++ % FIB_MIX.length];
    const { claim, story, lie } = about === "general" ? deal(s, "facts", FACTS, rng)
      : about === "rude" && s.mode === "fib" ? deal(s, "rude filmi", FILMI_SPICY, rng)
      : deal(s, "filmi", FILMI, rng);
    s.round = { game, stage: "vote", claim, secret: { story, lie }, in: {} };
  }
  if (game === "liar") {
    const { says, clues } = deal(s, "pairs", PAIRS, rng), odd = int(rng, 2);
    const liar = here(s)[int(rng, here(s).length)].id;
    s.round = { game, stage: "brief", first: s.turn, secret: { liar, civil: says[1 - odd], odd: says[odd] }, in: {} };
    const lines = shuffle([...clues[1 - odd]], rng);
    const bots = s.players.filter((p) => p.bot);
    if (bots.length) s.round.clues = Object.fromEntries(bots.map((p) => [p.id, p.id === liar ? clues[odd][0] : lines.pop()]));
  }
  if (game === "likely") s.round = { game, stage: "vote", prompt: deal(s, "likely", LIKELY, rng), in: {} };
  if (game === "never") s.round = { game, stage: "vote", prompt: deal(s, "never", NEVER, rng), in: {} };
  if (game === "split") s.round = { game, stage: "vote", options: deal(s, "split", SPLIT, rng), in: {} };
  if (game === "sync") {
    const [prompt, options] = deal(s, "sync", SYNC, rng);
    s.round = { game, stage: "vote", prompt, options, in: {} };
  }
  if (game === "truth") s.round = { game, stage: "choose", spicy: s.mode === "truth" };
  if (game === "draw") s.round = { game, stage: "ready", in: {} };
  if (game === "hilo") s.round = { game, stage: "guess", card: card(rng), pot: 1, last: null };
  if (game === "kings") {
    if (!s.kings || s.kings.count === 4 || !s.kings.deck.length) {
      s.kings = { deck: shuffle(SUITS.flatMap((x) => range(13).map((i) => ({ rank: i + 2, suit: x }))), rng), count: 0, mate: null, queen: null, rules: [] };
    }
    s.round = { game, stage: "draw" };
  }
}

// Moves on when everyone who is still connected has answered.
function settle(s, rng) {
  const r = s.round;
  if (!r || !COLLECTS[r.stage]?.[r.game]) return;
  const waiting = here(s).filter((p) => !sitsOut(s, p.id));
  if (waiting.length && waiting.every((p) => p.id in r.in)) finish(s, rng);
}

// The host's way past someone who has wandered off.
function skip(s, rng) {
  const r = s.round;
  if (sitsOut(s, s.turn) && !player(s, s.turn)?.connected) return callOff(s);
  if (COLLECTS[r.stage]?.[r.game]) return finish(s, rng);
  if (["guess", "draw", "choose"].includes(r.stage)) return passTurn(s);
  reveal(s, {});
}

function finish(s, rng) {
  const r = s.round;
  const entries = Object.entries(r.in).filter(([id]) => player(s, id));

  if (r.stage === "brief") {
    r.stage = "accuse";
    r.in = {};
    return;
  }
  if (r.game === "liar") return accusations(s, entries, [r.secret.liar]);
  if (r.stage === "bet") { r.stage = "perform"; return; }
  if (r.stage === "bluff") {
    // Guess wrong and pay 1. If most of them saw through you, you pay 1 instead.
    const wrong = entries.filter(([, v]) => v !== (r.secret.lying ? 1 : 0)), sips = Object.fromEntries(wrong.map(([id]) => [id, 1]));
    if (entries.length - wrong.length > wrong.length) sips[s.turn] = 1;
    return reveal(s, sips);
  }
  if (r.stage === "ready") {
    r.stage = "armed";
    r.delay = 1800 + int(rng, 3700);
    r.in = {};
    return;
  }
  if (r.stage === "armed" || r.stage === "race") {
    const sips = {};
    for (const [id, ms] of entries) if (ms < 0) sips[id] = 3;
    const timed = entries.filter(([, ms]) => ms >= 0);
    const worst = Math.max(...timed.map(([, ms]) => ms));
    // Alone among the false starters still means you were slowest, but you did it right.
    if (timed.length > 1) for (const [id, ms] of timed) if (ms === worst) sips[id] = 2;
    // With five or six playing, second slowest isn't safe either.
    if (timed.length > 4) {
      const next = Math.max(...timed.map(([, ms]) => ms).filter((ms) => ms < worst));
      for (const [id, ms] of timed) if (ms === next) sips[id] = 1;
    }
    return reveal(s, sips);
  }
  if (r.game === "likely") {
    const tally = {};
    for (const [, id] of entries) tally[id] = (tally[id] || 0) + 1;
    const top = Math.max(0, ...Object.values(tally));
    return reveal(s, Object.fromEntries(Object.entries(tally).filter(([, c]) => c === top)));
  }
  if (r.game === "never") {
    if (r.stage === "vote") {
      const owned = entries.filter(([, v]) => v === 1).map(([id]) => id);
      r.secret = { owned, teller: owned.length ? owned[int(rng, owned.length)] : null };
      r.count = owned.length;
      // Two players, or everyone the same: the number alone gives it away.
      if (entries.length < 3 || !owned.length || owned.length === entries.length) {
        return reveal(s, Object.fromEntries(owned.map((id) => [id, 1])));
      }
      r.stage = "accuse";
      r.in = {};
      return;
    }
    return accusations(s, entries, r.secret.owned);
  }
  if (r.game === "fib") {
    const fooled = entries.filter(([, v]) => (v === 1) !== r.secret.lie);
    return reveal(s, Object.fromEntries(fooled.map(([id]) => [id, alone(fooled, entries)])));
  }
  if (r.game === "sync") {
    const loners = entries.filter(([id, v]) => !entries.some(([other, w]) => other !== id && w === v));
    return reveal(s, entries.length < 2 ? {} : Object.fromEntries(loners.map(([id]) => [id, alone(loners, entries)])));
  }
  if (r.game === "split") {
    const a = entries.filter(([, v]) => v === 0), b = entries.filter(([, v]) => v === 1);
    if (!a.length || !b.length) return reveal(s, {});
    const losers = a.length === b.length ? entries : a.length < b.length ? a : b;
    return reveal(s, Object.fromEntries(losers.map(([id]) => [id, a.length === b.length ? 1 : 2])));
  }
}

// An innocent who accuses the wrong person pays 1. The guilty pay for each
// person who caught them, up to 3. Their own accusation is only a bluff, so
// it's free, and a good enough poker face gets away with it.
function accusations(s, entries, guilty) {
  const sips = {};
  for (const [id, accused] of entries) {
    if (guilty.includes(accused)) sips[accused] = Math.min(3, (sips[accused] || 0) + 1);
    else if (!guilty.includes(id)) sips[id] = 1;
  }
  reveal(s, sips);
}

// Being the only one costs double, except between two people, where one of you
// always is.
const alone = (losers, everyone) => (losers.length === 1 && everyone.length > 2 ? 2 : 1);

// Players part-way through a dare. Everyone waits for them.
const daring = (s) => here(s).filter((p) => s.round.dares?.[p.id]?.state === "doing");

// The person it was about has gone, so nobody owes anything.
function callOff(s) {
  s.round.void = true;
  s.round.in = {};
  reveal(s, {});
}

function reveal(s, sips) {
  const total = { ...sips };
  const mate = s.round.game === "kings" && s.kings.mate;
  if (mate && sips[mate.from]) total[mate.to] = (total[mate.to] || 0) + sips[mate.from];
  for (const id in total) {
    total[id] = Math.min(MAX_SIPS_PER_ROUND, total[id]);
    const p = player(s, id);
    if (p) p.sips += total[id];
  }
  s.round.stage = "reveal";
  s.round.sips = total;
  if (["kings", "hilo", "truth", "liar"].includes(s.round.game)) {
    s.round.by = s.turn;
    passTurn(s);
  }
}

function guess(s, higher, rng) {
  const r = s.round;
  let next;
  do next = card(rng); while (next.rank === r.card.rank); // never a tie to argue about
  const ok = next.rank > r.card.rank === higher;
  r.last = { by: s.turn, higher, from: r.card, ok };
  r.card = next;
  if (!ok) return reveal(s, { [s.turn]: r.pot }), true;
  r.pot = Math.min(MAX_SIPS_PER_ROUND, r.pot + 1);
  passTurn(s);
  return true;
}

/* ---------- kings ---------- */

function drawKings(s, rng) {
  const r = s.round, k = s.kings, me = s.turn;
  r.card = k.deck.pop();
  const all = (n) => Object.fromEntries(here(s).map((p) => [p.id, n]));
  switch (r.card.rank) {
    case 14: reveal(s, all(1)); break;
    case 2: case 8: case 9: r.stage = "pick"; break;
    case 3: reveal(s, { [me]: 2 }); break;
    case 4: r.stage = "race"; r.in = {}; break;
    case 5: // with two players both neighbours are the same person
      reveal(s, { [neighbour(s, me, 1)]: 1, [neighbour(s, me, -1)]: 1 }); break;
    case 6: { const sips = all(1); delete sips[me]; reveal(s, sips); break; }
    case 7: reveal(s, {}); break;
    case 10: r.stage = "pick"; r.category = deal(s, "categories", CATEGORIES, rng); break;
    case 11: r.stage = "rule"; 
      // Without drinks, skip the ideas that are about drinking.
      do r.idea = deal(s, "rules", RULES, rng); while (s.stakes === "points" && /drink|sip|glass/i.test(r.idea));
      break;
    case 12: k.queen = me; reveal(s, {}); break;
    case 13: k.count++; reveal(s, k.count === 4 ? { [me]: 5 } : {}); break;
  }
  // Two players: there is only one person to choose, so don't ask.
  const others = s.players.filter((p) => p.id !== me);
  if (r.stage === "pick" && (r.card.rank === 2 || r.card.rank === 8) && others.length === 1) pickKings(s, others[0].id);
  return true;
}

function pickKings(s, id) {
  const r = s.round;
  if (r.card.rank === 8) {
    if (id === s.turn) return false;
    s.kings.mate = { from: s.turn, to: id };
    r.picked = id;
    reveal(s, {});
    return true;
  }
  if (r.card.rank === 2 && id === s.turn) return false;
  r.picked = id;
  reveal(s, { [id]: 2 });
  return true;
}

/* ---------- helpers ---------- */

function neighbour(s, id, step) {
  const ps = s.players;
  let i = ps.findIndex((p) => p.id === id);
  for (let k = 0; k < ps.length; k++) {
    i = (i + step + ps.length) % ps.length;
    if (ps[i].connected) return ps[i].id;
  }
  return id;
}
const passTurn = (s) => { s.turn = neighbour(s, s.turn, 1); };
const range = (n) => [...Array(n).keys()];
const int = (rng, n) => Math.floor(rng() * n);
const card = (rng) => ({ rank: 2 + int(rng, 13), suit: SUITS[int(rng, 4)] });

function shuffle(a, rng) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = int(rng, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Works through a whole list in random order before repeating anything.
function deal(s, key, list, rng) {
  key += list.length; // edit a list and its old deck is simply forgotten
  if (!s.bags[key]?.length) s.bags[key] = shuffle(range(list.length), rng);
  return list[s.bags[key].pop()] ?? list[0];
}

/* ---------- what one phone is allowed to see ---------- */

export function viewFor(s, pid) {
  const r = s.round;
  let round = null;
  if (r) {
    const { in: given, secret, ...rest } = r;
    round = { ...rest };
    if (secret && r.stage === "reveal") Object.assign(round, secret);
    // Each phone is told its own statement, but not that it's the odd one.
    else if (secret && "lying" in secret) { if (pid === s.turn) round.lying = secret.lying; }
    else if (secret?.liar) round.statement = pid === secret.liar ? secret.odd : secret.civil;
    if (given) {
      round.answered = Object.keys(given);
      round.mine = given[pid] ?? null;
      if (r.stage === "reveal") round.given = given;
    }
  }
  return {
    code: s.code, stakes: s.stakes ?? "drinks", you: pid, hostId: s.hostId, mode: s.mode, n: s.n, turn: s.turn,
    players: s.players.map(({ token, ...p }) => p),
    round,
    kings: s.kings && { left: s.kings.deck.length, count: s.kings.count, mate: s.kings.mate, queen: s.kings.queen, rules: s.kings.rules },
  };
}
