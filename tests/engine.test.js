import test from "node:test";
import assert from "node:assert/strict";
import { createRoom, join, act, botMove, viewFor, setConnected, removePlayer, GAMES } from "../js/engine.js";
import { FACTS } from "../js/facts.js";
import { FILMI } from "../js/filmi.js";
import { FILMI_SPICY } from "../js/filmispicy.js";
import { PAIRS } from "../js/liar.js";
import * as spicy from "../js/spicy.js";
import { stamped } from "../stamp.mjs";
import { readFileSync } from "node:fs";
import * as content from "../js/content.js";
import * as ui from "../js/ui.js";
import { MAX_SIPS_PER_ROUND, MAX_PLAYERS } from "../js/config.js";

function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const token = (i) => "token-000" + i;
function table(n = 4) {
  const s = createRoom("ABCD");
  for (let i = 0; i < n; i++) join(s, { token: token(i), name: "P" + i, drink: "pint" });
  return { s, ids: s.players.map((p) => p.id) };
}
const hasPrompt = (s) => s.round.card?.rank === 10 || Object.keys(s.round.dares ?? {}).length > 0;
const send = (s, id, type, extra = {}, rng) => act(s, id, { type, n: s.n, stage: s.round?.stage, ...extra }, rng);
const sips = (s) => s.players.map((p) => p.sips);
function drawRank(s, rank) {
  const i = s.kings.deck.findIndex((c) => c.rank === rank);
  s.kings.deck.push(...s.kings.deck.splice(i, 1));
  const by = s.turn;
  assert.ok(send(s, by, "draw"));
  return by;
}

test("joining: seats, duplicate names, full table, reclaiming a dropped seat", () => {
  const { s, ids } = table(4);
  assert.equal(s.hostId, ids[0]);
  assert.equal(join(s, { token: "another-one", name: "p1" }).error, "taken");
  assert.equal(join(s, { token: token(1), name: "whatever" }).id, ids[1]);
  setConnected(s, ids[1], false);
  assert.equal(join(s, { token: "another-one", name: "p1" }).id, ids[1]);
  assert.equal(join(s, { token: "long-enough", name: "   " }).error, "name");
  for (let i = 4; i < MAX_PLAYERS; i++) join(s, { token: token(i), name: "P" + i });
  assert.equal(join(s, { token: "one-too-many", name: "Zed" }).error, "full");
  assert.equal(new Set(s.players.map((p) => p.color)).size, MAX_PLAYERS);
});

test("the host's own seat cannot be claimed by name", () => {
  const { s, ids } = table(2);
  setConnected(s, ids[0], false);
  assert.equal(join(s, { token: "impostor-1", name: "P0" }).error, "taken");
});

test("only the host picks games", () => {
  const { s, ids } = table(2);
  assert.equal(act(s, ids[1], { type: "game", game: "likely" }), false);
  assert.ok(act(s, ids[0], { type: "game", game: "likely" }));
  assert.equal(s.players.length, 2);
});

test("starting alone: pretend players fill in and every game runs by itself between your turns", () => {
  for (const game of GAMES) {
    for (let seed = 1; seed <= 6; seed++) {
      const rng = seeded(seed), { s, ids: [me] } = table(1);
      act(s, me, { type: "game", game }, rng);
      assert.equal(s.players.length, 4);
      const mine = () => {
        const other = s.players[1 + Math.floor(rng() * 3)].id;
        return send(s, me, "next", {}, rng) || send(s, me, "vote", { id: other }, rng) || send(s, me, "answer", { value: 0 }, rng) ||
          send(s, me, "ready", {}, rng) || send(s, me, "tap", { ms: 300 }, rng) || send(s, me, "guess", { higher: true }, rng) || send(s, me, "draw", {}, rng) ||
          send(s, me, "pick", { id: other }, rng) || send(s, me, "rule", { text: "Rule" }, rng) || send(s, me, "choose", { what: "dare" }, rng) || send(s, me, "performed", { done: true }, rng);
      };
      for (let i = 0; i < 300; i++) {
        const next = botMove(s, rng);
        assert.ok(next ? act(s, next.id, next.action, rng) : mine(), `${game} stuck in ${s.round.game}/${s.round.stage}`);
      }
      assert.ok(s.n > 20);
      act(s, me, { type: "lobby" }, rng);
      assert.deepEqual([s.players.length, s.players[0].sips, botMove(s)], [1, 0, null]);
    }
  }
});

test("pretend players make way for a real one, at any moment", () => {
  for (const game of GAMES) for (let steps = 0; steps < 12; steps++) {
    const rng = seeded(steps + 1), { s, ids: [me] } = table(1);
    act(s, me, { type: "game", game }, rng);
    for (let i = 0; i < steps; i++) { const next = botMove(s, rng); if (next) act(s, next.id, next.action, rng); else { send(s, me, "answer", { value: 1 }, rng); send(s, me, "draw", {}, rng); send(s, me, "next", {}, rng); } }
    const { id } = join(s, { token: "a-real-person", name: "Sam" }, rng);
    assert.deepEqual(s.players.map((p) => p.name), ["P0", "Sam"]);
    assert.ok(s.players.some((p) => p.id === s.turn));
    assert.ok(!/undefined|NaN/.test(String(ui.round(viewFor(s, id))) + ui.round(viewFor(s, me))));
  }
});

test("most likely: top vote-getter drinks their votes, and votes stay secret until then", () => {
  const { s, ids } = table();
  act(s, ids[0], { type: "game", game: "likely" });
  send(s, ids[0], "vote", { id: ids[2] });
  assert.equal(send(s, ids[0], "vote", { id: ids[1] }), false);
  const v = viewFor(s, ids[1]);
  assert.deepEqual(v.round.answered, [ids[0]]);
  assert.equal(v.round.given, undefined);
  assert.equal(v.round.mine, null);
  assert.ok(!JSON.stringify(v).includes("token"));
  send(s, ids[1], "vote", { id: ids[2] });
  send(s, ids[2], "vote", { id: ids[0] });
  send(s, ids[3], "vote", { id: ids[2] });
  assert.equal(s.round.stage, "reveal");
  assert.deepEqual(sips(s), [0, 0, 3, 0]);
});

function owned(answers) {
  const { s, ids } = table(answers.length);
  act(s, ids[0], { type: "game", game: "never" });
  ids.forEach((id, i) => send(s, id, "answer", { value: answers[i] }));
  return { s, ids };
}

test("never: only the number of guilty is shown, then accusations settle it", () => {
  const { s, ids } = owned([0, 1, 0, 1]);
  assert.equal(s.round.stage, "accuse");
  const v = viewFor(s, ids[0]);
  assert.equal(v.round.count, 2);
  assert.ok(!("owned" in v.round) && !("teller" in v.round) && !("secret" in v.round) && !("given" in v.round));
  assert.deepEqual(v.round.answered, []);
  assert.equal(send(s, ids[0], "vote", { id: ids[0] }), false);
  send(s, ids[0], "vote", { id: ids[1] });
  send(s, ids[1], "vote", { id: ids[2] });
  send(s, ids[2], "vote", { id: ids[1] });
  send(s, ids[3], "vote", { id: ids[1] });
  // Player 1 is caught by three; player 3 gets away, and nobody innocent was wrong.
  assert.deepEqual(sips(s), [0, 3, 0, 0]);
  const end = viewFor(s, ids[0]).round;
  assert.deepEqual(end.owned, [ids[1], ids[3]]);
  assert.ok(end.owned.includes(end.teller));
});

test("never: wrong accusers pay, and there's no accusing when the number says it all", () => {
  const { s, ids } = owned([1, 0, 0]);
  send(s, ids[0], "vote", { id: ids[1] });
  send(s, ids[1], "vote", { id: ids[2] });
  send(s, ids[2], "vote", { id: ids[0] });
  // The guilty one's own bluff costs nothing extra.
  assert.deepEqual(sips(s), [1, 1, 0]);
  for (const [answers, want] of [[[0, 0, 0], [0, 0, 0]], [[1, 1, 1], [1, 1, 1]], [[1, 0], [1, 0]]]) {
    const t = owned(answers);
    assert.equal(t.s.round.stage, "reveal");
    assert.deepEqual(sips(t.s), want);
  }
});

test("split: minority drinks, a tie costs everyone, agreement is free", () => {
  for (const [answers, want] of [[[0, 0, 0, 1], [0, 0, 0, 2]], [[0, 0, 1, 1], [1, 1, 1, 1]], [[1, 1, 1, 1], [0, 0, 0, 0]]]) {
    const { s, ids } = table();
    act(s, ids[0], { type: "game", game: "split" });
    ids.forEach((id, i) => send(s, id, "answer", { value: answers[i] }));
    assert.deepEqual(sips(s), want);
  }
});

test("quick draw: slowest drinks 2, false starts drink 3", () => {
  const { s, ids } = table();
  act(s, ids[0], { type: "game", game: "draw" });
  ids.forEach((id) => send(s, id, "ready"));
  assert.equal(s.round.stage, "armed");
  assert.equal(send(s, ids[0], "tap", { ms: NaN }), false);
  send(s, ids[0], "tap", { ms: 250 });
  send(s, ids[1], "tap", { early: true });
  send(s, ids[2], "tap", { ms: 400 });
  send(s, ids[3], "tap", { ms: 300 });
  assert.deepEqual(sips(s), [0, 3, 2, 0]);
});

test("higher or lower: the pot grows, passes on, and lands on whoever is wrong", () => {
  const { s, ids } = table();
  act(s, ids[0], { type: "game", game: "hilo" });
  s.round.card = { rank: 2, suit: "S" };
  assert.equal(send(s, ids[1], "guess", { higher: true }), false);
  send(s, ids[0], "guess", { higher: true });
  assert.equal(s.round.pot, 2);
  assert.equal(s.turn, ids[1]);
  s.round.card = { rank: 14, suit: "S" };
  send(s, ids[1], "guess", { higher: true });
  assert.equal(s.round.stage, "reveal");
  assert.deepEqual(sips(s), [0, 2, 0, 0]);
  assert.equal(s.turn, ids[2]);
});

test("kings: mates drink together, the fourth king empties the cup and ends the deck", () => {
  const { s, ids } = table();
  act(s, ids[0], { type: "game", game: "kings" });
  drawRank(s, 8);
  assert.equal(send(s, ids[0], "pick", { id: ids[0] }), false);
  send(s, ids[0], "pick", { id: ids[3] });
  send(s, ids[2], "next");
  drawRank(s, 2);
  send(s, ids[1], "pick", { id: ids[0] });
  assert.deepEqual(sips(s), [2, 0, 0, 2]);
  for (let i = 0; i < 4; i++) { send(s, ids[0], "next"); drawRank(s, 13); }
  assert.equal(s.kings.count, 4);
  assert.equal(Math.max(...Object.values(s.round.sips)), 5);
  send(s, ids[0], "next");
  assert.equal(s.kings.count, 0);
  assert.equal(s.kings.deck.length, 52);
  assert.ok(!("deck" in viewFor(s, ids[1]).kings));
});

test("kings: neighbours, floor race and house rules", () => {
  const { s, ids } = table();
  act(s, ids[0], { type: "game", game: "kings" });
  drawRank(s, 5);
  assert.deepEqual(sips(s), [0, 1, 0, 1]);
  send(s, ids[0], "next");
  drawRank(s, 4);
  ids.forEach((id, i) => send(s, id, "tap", { ms: 100 * (i + 1) }));
  assert.deepEqual(sips(s), [0, 1, 0, 3]);
  send(s, ids[0], "next");
  const by = drawRank(s, 11);
  assert.equal(send(s, by, "rule", { text: "   " }), false);
  send(s, by, "rule", { text: "No  first names" });
  assert.equal(s.kings.rules[0].text, "No first names");
});

test("a dropped phone never holds up the table", () => {
  const { s, ids } = table();
  act(s, ids[0], { type: "game", game: "never" });
  ids.slice(0, 3).forEach((id) => send(s, id, "answer", { value: 0 }));
  assert.equal(s.round.stage, "vote");
  setConnected(s, ids[3], false);
  assert.equal(s.round.stage, "reveal");
});

test("a second Next press for the same round does nothing", () => {
  const { s, ids } = table();
  act(s, ids[0], { type: "game", game: "never" });
  ids.forEach((id) => send(s, id, "answer", { value: 0 }));
  const n = s.n;
  assert.ok(act(s, ids[0], { type: "next", n }));
  assert.equal(act(s, ids[1], { type: "next", n }), false);
});

test("removing the player whose turn it is moves play along", () => {
  for (const rank of [null, 2, 11]) {
    const { s, ids } = table();
    act(s, ids[0], { type: "game", game: "kings" });
    s.turn = ids[1];
    if (rank) drawRank(s, rank);
    assert.ok(removePlayer(s, ids[1]));
    assert.ok(s.players.some((p) => p.id === s.turn));
    assert.equal(s.round.stage, rank ? "reveal" : "draw");
  }
});

const endVote = (s, ids, values) => ids.forEach((id, i) => send(s, id, "answer", { value: values[i] }));
function voted(game, values) {
  const { s, ids } = table(values.length);
  act(s, ids[0], { type: "game", game });
  endVote(s, ids, values);
  return sips(s);
}

test("think alike: loners pay, at every table size", () => {
  assert.deepEqual(voted("sync", [0, 0]), [0, 0]);
  assert.deepEqual(voted("sync", [0, 3]), [1, 1]);
  assert.deepEqual(voted("sync", [1, 1, 2]), [0, 0, 2]);
  assert.deepEqual(voted("sync", [0, 1, 2]), [1, 1, 1]);
  assert.deepEqual(voted("sync", [0, 0, 1, 1, 2, 3]), [0, 0, 0, 0, 1, 1]);
  const { s, ids } = table(2);
  act(s, ids[0], { type: "game", game: "sync" });
  assert.equal(send(s, ids[0], "answer", { value: 4 }), false);
});

test("the claims: 500 general, 100 Bollywood and 100 rude Bollywood, evenly split, complete and all different", () => {
  assert.equal(FACTS.length, 500);
  assert.equal(FILMI.length, 100);
  assert.equal(FILMI_SPICY.length, 100);
  const all = [...FACTS, ...FILMI, ...FILMI_SPICY], lies = FACTS.filter((f) => f.lie).length;
  assert.ok(lies >= 240 && lies <= 260, `${lies} lies`);
  for (const list of [FILMI, FILMI_SPICY]) assert.equal(list.filter((f) => f.lie).length, 50);
  assert.deepEqual(all.filter((f) => !(f.claim && f.story && f.claim.length < 125 && !/[.!]$/.test(f.story))), []);
  assert.equal(new Set(all.map((f) => f.claim.toLowerCase())).size, 700);
  for (const [name, list] of Object.entries(content)) assert.equal(new Set(list.map(String)).size, list.length, name);
  assert.ok(content.SYNC.every(([q, o]) => q && new Set(o).size === 4));
});

// The table asked for clean, general fun. Add words here rather than relying on memory.
test("prompts stay clean: no nudity, romance, hangovers or toilet humour", () => {
  const off = /\b(naked|nud(e|ity)|skinny.dipping|topless|undress\w*|underwear|breasts?|in the act|kiss\w*|ex|exes|crush|crushes|fancied|flirt\w*|situationship|sex\w*|seduce|aphrodisiac|hangovers?|hungover|drunk-\w+|twerk|farts?|farting|pee|peed|poos?|wee|weeing|urine|bums?|toilet trip|vagina\w*)\b/i;
  const all = [...Object.values(content).flat(9), ...[...FACTS, ...FILMI].flatMap((f) => [f.claim, f.story]), ...PAIRS.flatMap((p) => [p.says, p.clues].flat(9))];
  assert.deepEqual(all.filter((line) => off.test(line)), []);
});

test("spot the lie: the answer stays hidden until everyone has guessed, then the fooled pay", () => {
  const { s, ids } = table(3);
  act(s, ids[0], { type: "game", game: "fib" });
  const { lie, story } = s.round.secret, right = lie ? 1 : 0;
  send(s, ids[0], "answer", { value: right });
  for (const id of ids) {
    const v = viewFor(s, id);
    assert.ok(!("lie" in v.round) && !("secret" in v.round) && !JSON.stringify(v).includes(story));
  }
  send(s, ids[1], "answer", { value: right });
  send(s, ids[2], "answer", { value: 1 - right });
  assert.deepEqual(sips(s), [0, 0, 2]);
  assert.equal(viewFor(s, ids[1]).round.lie, lie);
});

test("facts: a fresh order each table, and four in five Bollywood, no repeats until a deck runs out", () => {
  const openers = new Set(), kinds = [FILMI_SPICY, FILMI, FILMI_SPICY, FILMI, FACTS];
  const seen = new Map(kinds.map((list) => [list, new Set()]));
  let decks = null;
  for (let night = 0; night < 50; night++) {
    const s = createRoom("ABCD", decks && JSON.parse(JSON.stringify(decks)));
    for (let i = 0; i < 2; i++) join(s, { token: token(i), name: "P" + i });
    const ids = s.players.map((p) => p.id);
    act(s, ids[0], { type: "game", game: "fib" });
    openers.add(s.round.claim);
    for (let k = 0; k < 50; k++) {
      while (s.round.game === "water") send(s, ids[0], "next");
      const { claim } = s.round, list = kinds[k % 5], deck = seen.get(list);
      assert.ok(list.some((f) => f.claim === claim), `round ${k} came from the wrong list`);
      assert.ok(!deck.has(claim), "repeat");
      deck.add(claim);
      if (list !== FACTS && deck.size === list.length) deck.clear();
      if (k === 49) break;
      ids.forEach((id) => send(s, id, "answer", { value: 0 }));
      send(s, ids[0], "next");
    }
    decks = s.bags;
  }
  assert.equal(seen.get(FACTS).size, 500);
  assert.ok(openers.size > 25, `${openers.size} openers`);
  assert.deepEqual(createRoom("ABCD", { junk: "no", bad: [1, "x"] }).bags, {});
});

test("find the liar: each phone sees only its own statement, and nobody is told they're the liar", () => {
  assert.ok(PAIRS.length >= 50 && PAIRS.every((p) => p.says.length === 2 && p.clues.every((c) => c.length === 3 && c.every(Boolean))));
  const { s, ids } = table(4);
  act(s, ids[0], { type: "game", game: "liar" });
  const { liar, civil, odd } = s.round.secret, good = ids.filter((id) => id !== liar);
  for (const id of ids) {
    const v = viewFor(s, id), text = JSON.stringify(v);
    assert.equal(v.round.statement, id === liar ? odd : civil);
    assert.ok(!text.includes(id === liar ? civil : odd) && !text.includes('"liar":"'));
  }
  ids.forEach((id) => send(s, id, "ready"));
  assert.equal(s.round.stage, "accuse");
  send(s, liar, "vote", { id: good[0] });
  send(s, good[0], "vote", { id: liar });
  send(s, good[1], "vote", { id: liar });
  send(s, good[2], "vote", { id: good[0] });
  assert.deepEqual(s.round.sips, { [liar]: 2, [good[2]]: 1 });
});

test("find the liar: needs three, and is called off if the liar leaves", () => {
  const two = table(2);
  assert.equal(act(two.s, two.ids[0], { type: "game", game: "liar" }), false);
  for (let i = 0; i < 40; i++) { act(two.s, two.ids[0], { type: "game", game: "shuffle" }); assert.notEqual(two.s.round.game, "liar"); act(two.s, two.ids[0], { type: "lobby" }); }
  for (let tries = 0; tries < 20; tries++) {
    const { s, ids } = table(4);
    act(s, ids[0], { type: "game", game: "liar" });
    if (s.round.secret.liar === ids[0]) continue;
    removePlayer(s, s.round.secret.liar);
    assert.ok(s.round.void && s.round.stage === "reveal");
    assert.deepEqual(s.round.sips, {});
    removePlayer(s, s.players[2].id);
    send(s, ids[0], "next");
    assert.equal(s.mode, null);
  }
});

// Plays one turn of Truth or dare with every other player giving `guess`.
function turnOf(s, what, guess = 0) {
  send(s, s.turn, "choose", { what });
  const asked = s.round.prompt, on = s.turn;
  for (const p of s.players) if (p.id !== on) send(s, p.id, "answer", { value: guess });
  send(s, on, "performed", { done: true });
  return asked;
}

test("House mix never shows a rude claim, and still leans on Bollywood", () => {
  const { s, ids } = table(3), got = [], rude = new Set(FILMI_SPICY.map((f) => f.claim)), film = new Set(FILMI.map((f) => f.claim));
  act(s, ids[0], { type: "game", game: "fib" });
  assert.ok(rude.has(s.round.claim));
  act(s, ids[0], { type: "lobby" });
  act(s, ids[0], { type: "game", game: "shuffle" });
  for (let i = 0; got.length < 30 && i < 6000; i++) {
    if (s.round.game === "fib" && s.round.stage === "vote") { got.push(s.round.claim); ids.forEach((id) => send(s, id, "answer", { value: 0 })); }
    else if (s.round.game === "truth" && s.round.stage === "choose") turnOf(s, "truth");
    else if (s.round.stage === "reveal") send(s, ids[0], "next");
    else if (s.round.stage === "guess") send(s, s.turn, "guess", { higher: true });
    else act(s, ids[0], { type: "skip", n: s.n });
    if (s.round.game === "draw" || s.round.stage === "armed") s.players.forEach((p) => send(s, p.id, "tap", { ms: 300 }));
  }
  assert.equal(got.length, 30);
  assert.deepEqual(got.filter((c) => rude.has(c)), []);
  assert.equal(got.filter((c) => film.has(c)).length, 24);
});

test("rude claims: no nudity, nobody under age, and no lies about real stars", () => {
  const off = /\b(naked|nud(e|ity)|topless|undress\w*|strip\w*|teen\w*|school(girl|boy)s?|child\w*|kids?|minors?)\b/i;
  const stars = /\b(Khan|Kapoor|Kapur|Hashmi|Salman|Shah Rukh|Aamir|Deepika|Alia|Katrina|Priyanka|Ranveer|Akshay|Amitabh|Aishwarya|Hrithik|Karan|Karisma|Kareena|Kajol|Sridevi|Madhuri|Malaika|Mallika|Bipasha|Vidya|Ayushmann|John|Sunny)\b/i;
  assert.deepEqual(FILMI_SPICY.filter((f) => off.test(f.claim + " " + f.story)).map((f) => f.claim), []);
  assert.deepEqual(FILMI_SPICY.filter((f) => f.lie && stars.test(f.claim + " " + f.story)).map((f) => f.claim), []);
});

test("truth or dare is mostly Bollywood, 18+ when picked by name and clean in House mix", () => {
  for (const what of ["truth", "dare"]) for (const rude of [true, false]) {
    const { s, ids } = table(3), got = [], kind = what.toUpperCase() + "S";
    act(s, ids[0], { type: "game", game: rude ? "truth" : "shuffle" });
    for (let i = 0; got.length < 20 && i < 4000; i++) {
      if (s.round.game === "truth" && s.round.stage === "choose") got.push(turnOf(s, what));
      else if (s.round.stage === "reveal") send(s, ids[0], "next");
      else if (s.round.stage === "guess") send(s, s.turn, "guess", { higher: true });
      else act(s, ids[0], { type: "skip", n: s.n });
      if (s.round.game === "draw" || s.round.stage === "armed") s.players.forEach((p) => send(s, p.id, "tap", { ms: 300 }));
    }
    const lists = rude ? spicy : content, pre = rude ? "SPICY_" : "";
    const count = (list) => got.filter((p) => list.includes(p)).length;
    assert.equal(got.length, 20);
    assert.ok(lists[pre + "BOLLYWOOD_" + kind].includes(got[0]));
    assert.equal(count(lists[pre + "BOLLYWOOD_" + kind]), 12);
    assert.equal(count(rude ? Object.values(content).flat() : Object.values(spicy).flat()), 0);
    assert.equal(new Set(got).size, 20);
  }
});

test("the 18+ prompts: enough of them, all different, nobody undressed and no real stars", () => {
  const all = Object.values(spicy).flat();
  assert.equal(new Set(all).size, all.length);
  assert.ok(spicy.SPICY_TRUTHS.length >= 45 && spicy.SPICY_BOLLYWOOD_TRUTHS.length >= 30 && spicy.SPICY_DARES.length >= 30 && spicy.SPICY_BOLLYWOOD_DARES.length >= 20);
  assert.deepEqual(all.filter((p) => /\b(naked|nudes?|strip|undress\w*|topless|teen\w*|school\w*|kids?|child\w*|young\w*|Khan|Kapoor|Salman|Shah Rukh|Deepika|Alia|Priyanka|Ranveer|Akshay|Amitabh|Karan|Sridevi)\b/i.test(p)), []);
  assert.deepEqual([...spicy.SPICY_BOLLYWOOD_TRUTHS, ...spicy.SPICY_BOLLYWOOD_DARES].filter((p) => !/Bollywood|Suhaag|Aa ja/.test(p)), []);
});


test("every Bollywood prompt is plainly about Bollywood", () => {
  const plain = /Bollywood|Khan\b|Shah Rukh|Salman|Amitabh|Akshay|Ranveer|Deepika|Kapoor|Karan|Sridevi|Baburao|Gabbar|Geet|Bigg Boss|Hera Pheri|3 Idiots|Munna Bhai|Munni|Dil Chahta Hai|Zindagi Na|Filmfare|Indian Idol|Naatu|Mogambo|Kitne aadmi|Picture abhi/;
  assert.deepEqual([...content.BOLLYWOOD_TRUTHS, ...content.BOLLYWOOD_DARES].filter((p) => !plain.test(p)), []);
});

test("the version is stamped: run `node stamp.mjs` if this fails", () => {
  for (const [file, text] of Object.entries(stamped())) assert.equal(readFileSync(new URL("../" + file, import.meta.url), "utf8"), text, file);
});

test("two players: no double for being the only one, and no pointless choices in kings", () => {
  assert.deepEqual(voted("never", [1, 0]), [1, 0]);
  assert.deepEqual(voted("split", [1, 0]), [1, 1]);
  for (const [rank, want] of [[2, [0, 2]], [5, [0, 1]], [8, [0, 0]]]) {
    const { s, ids } = table(2);
    act(s, ids[0], { type: "game", game: "kings" });
    drawRank(s, rank);
    assert.equal(s.round.stage, "reveal");
    assert.deepEqual(sips(s), want);
    if (rank === 8) assert.deepEqual(s.kings.mate, { from: ids[0], to: ids[1] });
  }
});

test("quick draw: with five or more the second slowest pays too", () => {
  for (const [n, want] of [[4, [0, 0, 0, 2]], [5, [0, 0, 0, 1, 2]], [6, [0, 0, 0, 0, 1, 2]]]) {
    const { s, ids } = table(n);
    act(s, ids[0], { type: "game", game: "draw" });
    ids.forEach((id) => send(s, id, "ready"));
    ids.forEach((id, i) => send(s, id, "tap", { ms: 200 + i * 10 }));
    assert.deepEqual(sips(s), want);
  }
});

test("dares: swap what you owe, hold the table up, or bottle it and pay", () => {
  const { s, ids } = table(3);
  act(s, ids[0], { type: "game", game: "sync" });
  endVote(s, ids, [0, 1, 2]);
  assert.ok(send(s, ids[1], "dare"));
  assert.equal(send(s, ids[1], "dare"), false);
  assert.ok(send(s, ids[2], "dare"));
  assert.deepEqual(sips(s), [1, 0, 0]);
  assert.equal(send(s, ids[0], "next"), false);
  send(s, ids[1], "dared", { done: true });
  assert.equal(send(s, ids[0], "next"), false);
  send(s, ids[2], "dared", { done: false });
  assert.equal(send(s, ids[2], "dared", { done: true }), false);
  assert.deepEqual(sips(s), [1, 0, 1]);
  assert.ok(send(s, ids[0], "next"));
});

test("dares: the host can move on, and a dropped phone doesn't block", () => {
  for (const how of ["skip", "drop"]) {
    const { s, ids } = table(3);
    act(s, ids[0], { type: "game", game: "sync" });
    endVote(s, ids, [0, 1, 2]);
    send(s, ids[1], "dare");
    assert.equal(send(s, ids[2], "skip"), false);
    if (how === "skip") assert.ok(send(s, ids[0], "skip"));
    else { setConnected(s, ids[1], false); assert.ok(send(s, ids[2], "next")); }
    assert.equal(s.n, 2);
  }
});

test("truth or dare: only the one answering knows if it's a lie, and the rest guess", () => {
  for (const always of [0, 0.9]) { // told to lie, told to be honest
    const { s, ids } = table(4), lie = always < 0.5 ? 1 : 0;
    act(s, ids[0], { type: "game", game: "truth" });
    assert.equal(send(s, ids[1], "choose", { what: "truth" }), false);
    send(s, ids[0], "choose", { what: "truth" }, () => always);
    assert.equal(viewFor(s, ids[0]).round.lying, !!lie);
    assert.ok(!JSON.stringify(viewFor(s, ids[1])).includes("lying"));
    assert.equal(send(s, ids[0], "answer", { value: 0 }), false);
    send(s, ids[1], "answer", { value: lie });
    send(s, ids[2], "answer", { value: lie });
    assert.equal(s.round.stage, "bluff");
    send(s, ids[3], "answer", { value: 1 - lie });
    assert.deepEqual(sips(s), [1, 0, 0, 1]); // read by two of three
    assert.equal(viewFor(s, ids[1]).round.lying, !!lie);
    assert.equal(s.turn, ids[1]);
  }
});

test("truth or dare: refusing to answer costs 2 and gives nothing away", () => {
  const { s, ids } = table(3);
  act(s, ids[0], { type: "game", game: "truth" });
  send(s, ids[0], "choose", { what: "truth" });
  send(s, ids[1], "answer", { value: 1 });
  assert.equal(send(s, ids[1], "pass"), false);
  assert.ok(send(s, ids[0], "pass"));
  assert.deepEqual(sips(s), [2, 0, 0]);
  assert.ok(!JSON.stringify(viewFor(s, ids[1])).includes("lying"));
  assert.match(String(ui.round(viewFor(s, ids[1]))), /wouldn.{1,6}t answer/);
  assert.equal(send(s, ids[0], "dare"), false);
  assert.equal(s.turn, ids[1]);
});

test("truth or dare: dares are bet on first, and backing out costs 2", () => {
  for (const done of [true, false]) {
    const { s, ids } = table(3);
    act(s, ids[0], { type: "game", game: "truth" });
    send(s, ids[0], "choose", { what: "dare" });
    assert.equal(send(s, ids[0], "performed", { done }), false);
    send(s, ids[1], "answer", { value: 0 });
    send(s, ids[2], "answer", { value: 1 });
    assert.equal(s.round.stage, "perform");
    send(s, ids[0], "performed", { done });
    assert.deepEqual(sips(s), done ? [0, 0, 1] : [2, 1, 0]);
  }
});

test("truth or dare: if the one on the spot leaves, nobody owes anything", () => {
  for (const what of ["truth", "dare"]) for (const how of ["leave", "vanish"]) {
    const { s, ids } = table(3);
    act(s, ids[0], { type: "game", game: "truth" });
    turnOf(s, "truth");
    s.players.forEach((p) => { p.sips = 0; });
    send(s, ids[0], "next");
    send(s, ids[1], "choose", { what });
    send(s, ids[2], "answer", { value: 1 });
    if (how === "leave") removePlayer(s, ids[1]);
    else { setConnected(s, ids[1], false); send(s, ids[0], "skip"); }
    assert.equal(s.round.stage, "reveal");
    assert.ok(s.players.every((p) => p.sips === 0));
    assert.equal(s.turn, ids[2]);
    assert.match(String(ui.round(viewFor(s, ids[0]))), /count/);
  }
});

test("no-drinks mode: host only, only between games, and it resets the tally", () => {
  const { s, ids } = table(3);
  s.players[1].sips = 4;
  assert.equal(act(s, ids[1], { type: "stakes", stakes: "points" }), false);
  assert.ok(act(s, ids[0], { type: "stakes", stakes: "points" }));
  assert.deepEqual(sips(s), [0, 0, 0]);
  act(s, ids[0], { type: "game", game: "likely" });
  assert.equal(act(s, ids[0], { type: "stakes", stakes: "drinks" }), false);
});

test("thousands of random moves: nothing sticks, throws or over-pours", () => {
  for (let seed = 1; seed <= 60; seed++) {
    const rng = seeded(seed);
    const { s, ids } = table(2 + (seed % 5));
    const dry = seed % 2 === 0;
    if (dry) act(s, ids[0], { type: "stakes", stakes: "points" });
    const seen = new Set();
    let last = 0, stuck = 0;
    act(s, ids[0], { type: "game", game: GAMES[seed % GAMES.length] }, rng);
    for (let i = 0; i < 1500; i++) {
      if (!s.round) act(s, ids[0], { type: "game", game: "shuffle" }, rng); // too few left for that game
      const before = JSON.stringify(s);
      const pid = s.players[Math.floor(rng() * s.players.length)].id;
      const other = s.players[Math.floor(rng() * s.players.length)].id;
      if (rng() < 0.03 && pid !== s.hostId) setConnected(s, pid, !s.players.find((p) => p.id === pid).connected, rng);
      const r = s.round;
      seen.add(r.game);
      const page = String(ui.round(viewFor(s, pid))).replace(/<[^>]*>/g, " ");
      assert.ok(!/undefined|NaN|\[object/.test(page), page);
      // Prompts can mention drinks; the game's own words must not.
      if (dry && ["kings", "hilo", "draw", "scores"].includes(r.game) && !hasPrompt(s)) assert.ok(!/\bdrink(s|ing)?\b(?! came)|\bsips?\b/i.test(page.replace("Words for being drunk", "")), page);
      if (r.stage === "reveal") {
        assert.ok(Object.values(r.sips).every((x) => x > 0 && x <= MAX_SIPS_PER_ROUND));
        if (rng() < 0.4) send(s, pid, "dare", {}, rng);
        send(s, pid, "dared", { done: rng() < 0.5 }, rng);
        send(s, pid, "next", {}, rng);
      } else {
        send(s, pid, "vote", { id: other }, rng);
        send(s, pid, "answer", { value: rng() < 0.5 ? 0 : 1 }, rng);
        send(s, pid, "ready", {}, rng);
        send(s, pid, "tap", rng() < 0.1 ? { early: true, ms: 9 } : { ms: rng() * 900 }, rng);
        send(s, pid, "guess", { higher: rng() < 0.5 }, rng);
        send(s, pid, "choose", { what: rng() < 0.5 ? "truth" : "dare" }, rng);
        send(s, pid, "performed", { done: rng() < 0.5 }, rng);
        if (rng() < 0.05) send(s, pid, "pass", {}, rng);
        send(s, pid, "draw", {}, rng);
        send(s, pid, "pick", { id: other }, rng);
        send(s, pid, "rule", { text: "Rule" }, rng);
        if (rng() < 0.05) send(s, s.hostId, "skip", {}, rng);
      }
      stuck = JSON.stringify(s) === before ? stuck + 1 : 0;
      assert.ok(stuck < 120, `stuck in ${r.game}/${r.stage}`);
      last = s.n;
    }
    assert.ok(last > 50, `only ${last} rounds`);
    assert.ok(seen.has(dry ? "scores" : "water"));
  }
});
