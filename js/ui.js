// Turns one player's view of the game into markup. Pure functions, no state.

import { SIPS_PER_GLASS } from "./config.js";

/* ---------- escaping by default ---------- */

class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const put = (v) =>
  v instanceof Raw ? v.s : Array.isArray(v) ? v.map(put).join("") : v === null || v === undefined || v === false ? "" : esc(v);
export const h = (parts, ...vals) => new Raw(parts.reduce((out, p, i) => out + put(vals[i - 1]) + p));

/* ---------- words ---------- */

export const NAMES = {
  shuffle: "House mix", kings: "Kings", likely: "Most likely to", never: "Never have I ever",
  split: "Would you rather", draw: "Quick draw", hilo: "Higher or lower", water: "Water round",
};
const BLURBS = {
  shuffle: "A bit of everything except Kings",
  kings: "Draw a card, do what it says, fear the fourth king",
  likely: "Vote in secret. The winner drinks their votes",
  never: "Own up on your phone. The guilty drink",
  split: "Pick a side. The smaller side drinks",
  draw: "Slowest thumb drinks",
  hilo: "Call the next card before the pot finds you",
};
export const DRINK_NAMES = { pint: "Beer", wine: "Wine", tumbler: "Mixer", soft: "Alcohol-free" };
export const COLORS = ["#F5B02E", "#FF6A4D", "#5BB9F2", "#FF97BD", "#C5DB3F", "#BDA4FF"];

const KINGS = {
  14: ["Cheers", "Everyone clinks and takes a sip."],
  2: ["You", "Choose who drinks 2."],
  3: ["Me", "Whoever drew it drinks 2."],
  4: ["Floor", "Last to hit the floor drinks 2."],
  5: ["Neighbours", "The people either side drink 1."],
  6: ["All but one", "Everyone except the drawer drinks 1."],
  7: ["Heaven", "Nobody drinks. Look pleased about it."],
  8: ["Mate", "Choose a mate. When you drink a card, so do they."],
  9: ["Rhyme", "Say a word, then go round the table rhyming with it. Tap whoever gets stuck: they drink 2."],
  10: ["Category", "Go round the table naming one each. Tap whoever gets stuck: they drink 2."],
  11: ["House rule", "Make a rule. Break it and you log a sip."],
  12: ["Question master", "Answer any question they ask and you log a sip. Lasts until the next queen."],
  13: ["King", "The first three kings fill the cup. The fourth drinks it."],
};
const SUIT = { S: "♠\uFE0E", H: "♥\uFE0E", D: "♦\uFE0E", C: "♣\uFE0E" };
const SUIT_WORD = { S: "spades", H: "hearts", D: "diamonds", C: "clubs" };
const FACE = { 11: "J", 12: "Q", 13: "K", 14: "A" };
const FACE_WORD = { 11: "Jack", 12: "Queen", 13: "King", 14: "Ace" };

const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const listing = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1));
const who = (v, id) => v.players.find((p) => p.id === id);
const name = (v, id) => (id === v.you ? "You" : who(v, id)?.name ?? "Someone");
const names = (v, ids) => listing([...ids].sort((a, b) => (b === v.you) - (a === v.you)).map((id, i) => (id === v.you && i ? "you" : name(v, id))));

/* ---------- pictures ---------- */

const GLASS = {
  pint: { body: "M11 6H53L48 75Q47.7 78 44.7 78H19.300Q16.300 78 16 75Z", top: 13, end: 78, foam: true },
  wine: { body: "M15 8C9 34 17 48 32 48S55 34 49 8Z", top: 18, end: 48, extra: "M32 48V76M18 77.5H46" },
  tumbler: { body: "M9 28H55L51 75Q50.7 78 47.7 78H16.300Q13.300 78 13 75Z", top: 37, end: 78, ice: true },
  soft: { body: "M16 14H48L46 75Q45.800 78 43 78H21Q18.200 78 18 75Z", top: 22, end: 78, extra: "M31 66L43 3H52" },
};
let clip = 0;
export function glass({ drink, color = 0, sips = 0 }) {
  const g = GLASS[drink] ?? GLASS.pint, id = "g" + ++clip;
  return h`<svg class="glass" viewBox="0 0 64 80" aria-hidden="true" style="--ink:${COLORS[color % COLORS.length]};--drop:${drop({ drink, sips })}px">
    <clipPath id="${id}"><path d="${g.body}"/></clipPath>
    <g clip-path="url(#${id})"><path class="empty" d="${g.body}"/><g class="liquid"><rect x="0" y="${g.top}" width="64" height="80"/>
    ${g.foam && h`<rect class="foam" x="0" y="${g.top - 5}" width="64" height="7"/>`}
    ${g.ice && h`<rect class="ice" x="20" y="${g.top + 4}" width="13" height="13" rx="2" transform="rotate(12 26 ${g.top + 10})"/><rect class="ice" x="34" y="${g.top + 9}" width="12" height="12" rx="2" transform="rotate(-16 40 ${g.top + 15})"/>`}</g></g>
    <path class="rim" d="${g.body}${g.extra ?? ""}"/></svg>`;
}
export function drop({ drink, sips }) {
  const g = GLASS[drink] ?? GLASS.pint;
  return ((g.end - g.top) * ((sips % SIPS_PER_GLASS) / SIPS_PER_GLASS)).toFixed(1);
}
const card = (c, cls = "") => h`<div class="card ${"HD".includes(c.suit) ? "red" : ""} ${cls}" role="img" aria-label="${FACE_WORD[c.rank] ?? c.rank} of ${SUIT_WORD[c.suit]}">
  <b>${FACE[c.rank] ?? c.rank}</b><i>${SUIT[c.suit]}</i></div>`;

/* ---------- home ---------- */

export function home({ code, name, drink, error, busy, reopen }) {
  return h`<section class="home">
    <h1 class="wordmark">Four<br>Deep</h1>
    <div class="shelf" aria-hidden="true">${Object.keys(GLASS).map((d, i) => glass({ drink: d, color: i, sips: [0, 3, 5, 2][i] }))}</div>
    <p class="lede">Six drinking games for one table and a phone each.</p>
    <form id="enter" novalidate>
      ${error && h`<p class="error" role="alert">${error}</p>`}
      <label class="field"><span>Your name</span>
        <input name="name" maxlength="12" autocomplete="given-name" autocapitalize="words" enterkeyhint="done" value="${name}"></label>
      <fieldset><legend>What are you drinking?</legend><div class="drinks">
        ${Object.entries(DRINK_NAMES).map(([d, label], i) => h`<label><input type="radio" name="drink" value="${d}" ${d === drink ? h`checked` : ""}>${glass({ drink: d, color: i })}<span>${label}</span></label>`)}
      </div></fieldset>
      ${busy ? h`<p class="busy" role="status">${busy}</p><button type="button" class="quiet" data-act="cancel">Cancel</button>`
      : code ? h`<button class="big" name="go" value="join">Join table ${code}</button>
        <button class="line" name="go" value="open">Open your own table</button>`
      : h`<button class="big" name="go" value="open">Open a table</button>
        ${reopen && h`<button class="line" type="button" data-act="reopen">Go back to table ${reopen}</button>`}
        <div class="joinrow"><label class="field"><span>Got a table code?</span>
          <input name="code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD"></label>
          <button class="line" name="go" value="join">Join</button></div>`}
    </form>
    <p class="fine">For people old enough to drink where they are. Alcohol-free plays exactly the same.</p>
  </section>`;
}

/* ---------- header and bar ---------- */

export const top = (v) => h`<span class="mini">Four Deep</span>
  <button class="code" data-act="share" aria-label="Share table ${v.code}">${v.code}</button>
  ${v.mode && v.you === v.hostId ? h`<button class="quiet" data-act="lobby">Change game</button>` : h`<button class="quiet" data-act="leave">Leave</button>`}`;

export const seat = (v, p) => h`<${raw(p.id === v.you ? "button" : "div")} class="seat" data-seat="${p.id}" ${p.id === v.you ? h`data-act="sip"` : ""}>
  ${glass(p)}<span class="who">${p.id === v.you ? "You" : p.name}</span><span class="sips"></span></${raw(p.id === v.you ? "button" : "div")}>`;
function raw(s) { return new Raw(s); }

/* ---------- lobby ---------- */

export function lobby(v, { qr, link }) {
  const host = v.you === v.hostId, alone = v.players.filter((p) => p.connected).length < 2;
  return h`<section class="lobby">
    <div class="invite"><div>
      <p>Table code</p><h1 class="bigcode">${v.code}</h1>
      <button class="line" data-act="share">Send the link</button></div>
      <figure>${raw(qr)}<figcaption>Scan to sit down</figcaption></figure></div>
    ${host && h`<ul class="guests">${v.players.filter((p) => p.id !== v.you).map((p) => h`<li>${p.name}${!p.connected && " (away)"} <button class="quiet" data-act="kick" data-id="${p.id}" aria-label="Remove ${p.name}">Remove</button></li>`)}</ul>`}
    ${host && h`<p class="fine">Your phone is running this table. Keep the game on screen, or everyone pauses.</p>`}
    <h2>${host ? (alone ? "Waiting for someone to join" : "Pick a game") : `${name(v, v.hostId)} is picking a game`}</h2>
    <ul class="menu">${Object.keys(BLURBS).map((g) => h`<li>${host
      ? h`<button class="game" data-act="game" data-game="${g}" ${alone ? h`disabled` : ""}><b>${NAMES[g]}</b><span>${BLURBS[g]}</span></button>`
      : h`<div class="game"><b>${NAMES[g]}</b><span>${BLURBS[g]}</span></div>`}</li>`)}</ul>
  </section>`;
}

/* ---------- rounds ---------- */

export function round(v) {
  const r = v.round;
  if (r.stage === "reveal") return result(v);
  const mine = r.mine !== null && r.mine !== undefined;
  const myTurn = v.turn === v.you, turn = name(v, v.turn);
  const title = h`<p class="kicker">${NAMES[r.game]}</p>`;

  if (r.stage === "vote") {
    if (mine) return h`<section>${title}${question(r)}${waiting(v)}</section>`;
    if (r.game === "likely") return h`<section>${title}${question(r)}<div class="picks">${v.players.map((p) => pick(v, p, "vote"))}</div></section>`;
    if (r.game === "never") return h`<section>${title}${question(r)}<div class="pair">
      <button class="slab a" data-act="answer" data-value="1">I have</button><button class="slab b" data-act="answer" data-value="0">Never</button></div></section>`;
    return h`<section>${title}<h1 class="sr">Would you rather</h1><div class="versus">
      <button class="slab a" data-act="answer" data-value="0">${r.options[0]}</button><em>or</em>
      <button class="slab b" data-act="answer" data-value="1">${r.options[1]}</button></div></section>`;
  }

  if (r.stage === "ready") return h`<section>${title}<h1>Thumbs up</h1>
    <p class="say">When the screen says TAP, tap. Slowest drinks 2. Jump early and it's 3.</p>
    ${mine ? waiting(v) : h`<button class="big" data-act="ready">I'm ready</button>`}</section>`;

  if (r.stage === "armed" || r.stage === "race") return mine
    ? h`<section>${title}<h1>${r.mine < 0 ? "Too early" : r.mine >= 3000 ? "Asleep?" : `${r.mine} ms`}</h1>${waiting(v)}</section>`
    : h`<section class="fill">${title}<button class="pad" data-pad="${r.stage}" data-delay="${r.stage === "armed" ? r.delay : 900}"><span>${r.stage === "armed" ? "Wait" : "Get low"}</span></button></section>`;

  if (r.stage === "guess") return h`<section>${title}
    <div class="table">${card(r.card, "deal")}<div class="pot"><b>${r.pot}</b><span>${r.pot === 1 ? "sip" : "sips"} in the pot</span></div></div>
    <p class="say">${r.last ? `${name(v, r.last.by)} said ${r.last.higher ? "higher" : "lower"}, and got away with it.` : "Aces are high. Wrong drinks the pot."}</p>
    ${myTurn ? h`<h1>Your call</h1><div class="pair"><button class="slab a" data-act="guess" data-higher="1">Higher</button><button class="slab b" data-act="guess">Lower</button></div>`
      : h`<h1>${turn} to call</h1>${hurry(v)}`}</section>`;

  // Kings from here on.
  if (r.stage === "draw") return h`<section>${title}
    <h1>${myTurn ? "Your draw" : `${turn} to draw`}</h1>
    ${myTurn ? h`<button class="deck" data-act="draw"><span>Tap to draw</span></button>` : h`<div class="deck still"></div>${hurry(v)}`}
    ${house(v)}</section>`;
  const [what, how] = KINGS[r.card.rank];
  if (r.stage === "pick") return h`<section>${title}${cardhead(r, what)}
    ${r.category && h`<p class="category">${r.category}</p>`}<p class="say">${how}</p>
    ${myTurn ? h`<div class="picks">${v.players.filter((p) => p.id !== v.you || r.card.rank > 8).map((p) => pick(v, p, "pick"))}</div>`
      : h`<p class="wait">${turn} ${r.card.rank > 8 ? "is keeping score" : "is choosing"}</p>${hurry(v)}`}</section>`;
  if (r.stage === "rule") return h`<section>${title}${cardhead(r, what)}<p class="say">${how}</p>
    ${myTurn ? h`<form id="rule"><label class="field"><span>Your rule</span><input name="text" maxlength="70" autocomplete="off" enterkeyhint="done" placeholder="No first names"></label><button class="big">Make it law</button></form>`
      : h`<p class="wait">${turn} is writing a rule</p>${hurry(v)}`}</section>`;
}

const question = (r) => r.game === "split"
  ? h`<h1 class="q">${r.options[0]}, or ${lower(r.options[1])}?</h1>`
  : h`<h1 class="q">${r.game === "likely" ? "Who's most likely to " : "Never have I ever "}${r.prompt}${r.game === "likely" ? "?" : ""}</h1>`;
const lower = (s) => s[0].toLowerCase() + s.slice(1);
const pick = (v, p, act) => h`<button class="pick" style="--ink:${COLORS[p.color % COLORS.length]}" data-act="${act}" data-id="${p.id}">${p.id === v.you ? "Me" : p.name}</button>`;
const cardhead = (r, what) => h`<div class="cardhead">${card(r.card, "deal")}<h1>${what}</h1></div>`;

function waiting(v) {
  const left = v.players.filter((p) => p.connected && !v.round.answered.includes(p.id));
  return h`<p class="wait">Waiting for ${names(v, left.map((p) => p.id))}</p>
    ${v.you === v.hostId && h`<button class="quiet" data-act="skip">Go without ${left.length === 1 ? "them" : "them all"}</button>`}`;
}
const hurry = (v) => v.you === v.hostId && v.turn !== v.you && h`<button class="quiet" data-act="skip">Skip ${name(v, v.turn)}</button>`;

function house(v) {
  const k = v.kings, out = [];
  if (k.mate) out.push(h`<li><b>Mates</b>When ${lowerYou(v, k.mate.from)} ${k.mate.from === v.you ? "drink" : "drinks"} a card, ${lowerYou(v, k.mate.to)} ${k.mate.to === v.you ? "do" : "does"} too</li>`);
  if (k.queen) out.push(h`<li><b>Question master</b>${k.queen === v.you ? "You. Ask away" : `${name(v, k.queen)}. Don't answer them`}</li>`);
  for (const r of k.rules) out.push(h`<li><b>${r.by}'s rule</b>${r.text}</li>`);
  return h`<p class="cups" role="img" aria-label="${count(k.count, "king")} drawn">${[1, 2, 3, 4].map((i) => h`<span class="${i <= k.count ? "on" : ""}">K</span>`)}<small>${count(k.left, "card")} left</small></p>
    ${out.length > 0 && h`<ul class="house">${out}</ul>`}`;
}
const lowerYou = (v, id) => (id === v.you ? "you" : name(v, id));

function result(v) {
  const r = v.round, mine = r.sips[v.you] ?? 0;
  if (r.game === "water") return h`<section class="outcome"><p class="kicker">Water round</p>
    <h1 class="shout">Drink<br>water</h1><p class="say">A proper gulp, all of you. This one doesn't count.</p>${next("Done")}</section>`;

  const others = Object.entries(r.sips).filter(([id]) => id !== v.you && who(v, id));
  const drinkers = others.map(([id, n]) => `${name(v, id)} ${n}`);
  const nobody = !mine && !others.length;
  return h`<section class="outcome ${mine ? "hit" : ""}"><p class="kicker">${NAMES[r.game]}</p>
    ${r.game === "kings" && kingsWhy(v)}
    <h1 class="shout">${mine ? h`Drink ${mine}` : nobody ? "Nobody drinks" : "You're safe"}</h1>
    ${drinkers.length > 0 && h`<p class="also">${mine ? "Also drinking: " : "Drinking: "}${listing(drinkers)}</p>`}
    ${why(v)}
    ${next(r.game === "kings" ? (v.kings.count === 4 || !v.kings.left ? "Shuffle a new deck" : v.turn === v.you ? "Your turn to draw" : `On to ${name(v, v.turn)}`) : "Next round")}
    ${r.game === "kings" && house(v)}</section>`;
}
const next = (label) => h`<button class="big" data-act="next">${label}</button>`;

function kingsWhy(v) {
  const r = v.round;
  if (!r.card) return "";
  const [what, how] = KINGS[r.card.rank], by = name(v, r.by);
  const text =
    r.card.rank === 13 ? (v.kings.count === 4 ? `Fourth king. ${by} ${r.by === v.you ? "empty" : "empties"} the cup.` : `King number ${v.kings.count}. The cup gets fuller.`)
    : r.card.rank === 12 ? (r.by === v.you ? "You're the question master. Anyone who answers you logs a sip." : `${by} is the question master. Answer them and you log a sip.`)
    : r.card.rank === 8 && r.picked ? `${by} picked ${lowerYou(v, r.picked)}. From now on, when ${lowerYou(v, r.by)} ${r.by === v.you ? "drink" : "drinks"} a card, ${lowerYou(v, r.picked)} ${r.picked === v.you ? "do" : "does"} too.`
    : r.card.rank === 11 && v.kings.rules.length ? `New rule: ${v.kings.rules.at(-1).text}`
    : r.card.rank === 9 || r.card.rank === 10 ? (r.picked ? `${name(v, r.picked)} got stuck.` : "Skipped.")
    : how;
  return h`${cardhead(r, what)}<p class="say">${text}</p>`;
}

function why(v) {
  const r = v.round, g = r.given ?? {};
  const voters = (value) => Object.keys(g).filter((id) => g[id] === value && who(v, id));
  if (r.game === "likely") {
    const rows = v.players.map((p) => [p, voters(p.id)]).filter(([, x]) => x.length).sort((a, b) => b[1].length - a[1].length);
    return h`${question(r)}<dl class="tally">${rows.map(([p, x]) => h`<div><dt>${name(v, p.id)}</dt><dd>${count(x.length, "vote")} from ${lcList(v, x)}</dd></div>`)}</dl>`;
  }
  if (r.game === "never") return h`${question(r)}<dl class="tally">
    <div><dt>Have</dt><dd>${names(v, voters(1)) || "Nobody, apparently"}</dd></div><div><dt>Never</dt><dd>${names(v, voters(0)) || "Nobody"}</dd></div></dl>`;
  if (r.game === "split") return h`<dl class="tally">${r.options.map((o, i) => h`<div><dt>${o}</dt><dd>${names(v, voters(i)) || "Nobody"}</dd></div>`)}</dl>`;
  if (r.game === "draw" || r.stage === "race" || (r.game === "kings" && r.given)) {
    const rows = Object.entries(g).filter(([id]) => who(v, id)).sort((a, b) => (a[1] < 0) - (b[1] < 0) || a[1] - b[1]);
    return h`<dl class="tally">${rows.map(([id, ms]) => h`<div><dt>${name(v, id)}</dt><dd>${ms < 0 ? "Too early" : ms >= 3000 ? "Never tapped" : `${ms} ms`}</dd></div>`)}</dl>`;
  }
  if (r.game === "hilo") return h`<div class="table">${card(r.last.from, "old")}${card(r.card, "deal")}</div>
    <p class="say">${name(v, r.last.by)} said ${r.last.higher ? "higher" : "lower"}. It was not.</p>`;
}
const lcList = (v, ids) => { const s = names(v, ids); return s.startsWith("You") && ids.includes(v.you) ? "y" + s.slice(1) : s; };
