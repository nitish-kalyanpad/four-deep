// Turns one player's view of the game into markup. Pure functions, no state.

import { SIPS_PER_GLASS, MAX_PLAYERS } from "./config.js";

/* ---------- escaping by default ---------- */

class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const put = (v) =>
  v instanceof Raw ? v.s : Array.isArray(v) ? v.map(put).join("") : v === null || v === undefined || v === false ? "" : esc(v);
export const h = (parts, ...vals) => new Raw(parts.reduce((out, p, i) => out + put(vals[i - 1]) + p));

/* ---------- words ---------- */

export const NAMES = {
  shuffle: "House mix", fib: "Spot the lie", liar: "Find the liar", kings: "Kings", likely: "Most likely to", never: "Never have I ever",
  split: "Would you rather", sync: "Think alike", truth: "Truth or dare", draw: "Quick draw", hilo: "Higher or lower", water: "Water round", scores: "Scores so far",
};
// How each game describes itself, for the number of people actually playing.
const blurbs = (v, w) => {
  const two = v.players.length === 2;
  return {
    shuffle: "A bit of everything except Kings",
    fib: `18+. 700 claims, mostly Bollywood, plenty of them rude. Half are true. Get fooled and ${w.pay}`,
    liar: "You all share a secret, except one of you. Talk, then vote",
    kings: "Draw a card, do what it says, fear the fourth king",
    likely: two ? `Agree who it is and they ${w.pay}. Disagree and you both do` : `Vote in secret. The winner ${w.pays} for every vote`,
    never: two ? `Own up on your phone. The guilty ${w.pay}` : "Own up in secret, then work out who did it",
    split: two ? `Pick a side. Disagree and you both ${w.pay}` : `Pick a side. The smaller side ${w.pays}`,
    sync: two ? `Pick the same answer, or you both ${w.pay}` : `Match someone else's answer, or ${w.pay}`,
    truth: "18+. Filthy questions, lots of Bollywood. Spot who's lying",
    draw: v.players.length > 4 ? `The two slowest thumbs ${w.pay}` : `The slowest thumb ${w.pays}`,
    hilo: "Call the next card before the pot finds you",
  };
};

// The same rules in two vocabularies: sips, or points for a night without drinks.
const WORDS = {
  drinks: {
    unit: "sip", pay: "drink", pays: "drinks",
    owe: (n) => `drink ${n}`, owes: (n) => `drinks ${n}`,
    shout: (n) => `Drink ${n}`, none: "Nobody drinks", also: "Also drinking: ", who: "Drinking: ",
  },
  points: {
    unit: "point", pay: "take points", pays: "takes points",
    owe: (n) => `take ${count(n, "point")}`, owes: (n) => `takes ${count(n, "point")}`,
    shout: (n) => `+${count(n, "point")}`, none: "No points", also: "Also scoring: ", who: "Scoring: ",
  },
};
const words = (v) => WORDS[v.stakes] ?? WORDS.drinks;

export const DRINK_NAMES = { pint: "Beer", wine: "Wine", tumbler: "Mixer", soft: "Alcohol-free" };
export const COLORS = ["#F5B02E", "#FF6A4D", "#5BB9F2", "#FF97BD", "#C5DB3F", "#BDA4FF"];

const kingsCard = (v, w) => {
  const two = v.players.length === 2;
  return {
    14: ["Cheers", w === WORDS.points ? "High fives all round. Everyone takes 1 point." : "Everyone clinks and takes a sip."],
    2: ["You", two ? `The other player ${w.owes(2)}.` : `Choose who ${w.owes(2)}.`],
    3: ["Me", `Whoever drew it ${w.owes(2)}.`],
    4: ["Floor", `Last to hit the floor ${w.owes(2)}.`],
    5: two ? ["Neighbour", `The other player ${w.owes(1)}.`] : ["Neighbours", `The people either side ${w.owe(1)}.`],
    6: ["All but one", `Everyone except the drawer ${w.owes(1)}.`],
    7: ["Heaven", `${w.none}. Look pleased about it.`],
    8: ["Mate", `Choose a mate. When a card makes you ${w.pay}, they do too.`],
    9: ["Rhyme", `Say a word, then take turns rhyming with it. Tap whoever gets stuck: they ${w.owe(2)}.`],
    10: ["Category", `Take turns naming one each. Tap whoever gets stuck: they ${w.owe(2)}.`],
    11: ["House rule", `Make a rule. Break it and you log a ${w.unit}.`],
    12: ["Question master", ""],
    13: ["King", ""],
  };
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
    <p class="lede">Party games for two to six people and a phone each. With drinks or without.</p>
    <form id="enter" novalidate>
      ${error && h`<p class="error" role="alert">${error}</p>`}
      <label class="field"><span>Your name</span>
        <input name="name" maxlength="12" autocomplete="given-name" autocapitalize="words" enterkeyhint="done" value="${name}"></label>
      <fieldset><legend>What are you drinking?</legend><div class="drinks">
        ${Object.entries(DRINK_NAMES).map(([d, label], i) => h`<label><input type="radio" name="drink" value="${d}" ${d === drink ? h`checked` : ""}>${glass({ drink: d, color: i })}<span>${label}</span></label>`)}
      </div></fieldset>
      ${busy ? h`<p class="busy" role="status">${busy}</p><button type="button" class="quiet" data-act="cancel">Cancel</button>`
      : h`${reopen && reopen === code && h`<button class="big" type="button" data-act="reopen">Go back to your table ${reopen}</button>`}
        <div class="join"><label class="field"><span>${code ? "Your table code" : "Got a code?"}</span>
          <input name="code" maxlength="200" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="ABCD" value="${code}"></label>
          <button class="big" name="go" value="join">Join table</button></div>
        <p class="or">or</p>
        <button class="line" name="go" value="open">Open a new table</button>
        ${reopen && reopen !== code && h`<button class="line" type="button" data-act="reopen">Go back to your table ${reopen}</button>`}`}
    </form>
    <p class="fine">Only drink if you're old enough where you are. The host can also switch to No drinks and play for points.</p>
  </section>`;
}

/* ---------- header and bar ---------- */

export const top = (v) => h`<span class="mini">Four Deep</span>
  <button class="code" data-act="share" aria-label="Share table ${v.code}">${v.code}</button>
  ${v.mode && v.you === v.hostId ? h`<button class="quiet" data-act="lobby">Change game</button>` : h`<button class="quiet" data-act="leave">Leave</button>`}`;

export const tally = (v, n) => (v.stakes === "points" ? `${n} pt${n === 1 ? "" : "s"}` : count(n, "sip"));
export const seat = (v, p) => h`<${raw(p.id === v.you ? "button" : "div")} class="seat" data-seat="${p.id}" ${p.id === v.you ? h`data-act="sip"` : ""}>
  ${glass(p)}<span class="who">${p.id === v.you ? "You" : p.name}</span><span class="sips"></span></${raw(p.id === v.you ? "button" : "div")}>`;
function raw(s) { return new Raw(s); }

/* ---------- lobby ---------- */

export function lobby(v, { qr, link }) {
  const host = v.you === v.hostId, alone = v.players.filter((p) => p.connected).length < 2;
  const w = words(v), about = blurbs(v, w), locked = (g) => g === "liar" && v.players.filter((p) => p.connected).length === 2, seats = v.players.length, room = MAX_PLAYERS - seats;
  return h`<section class="lobby">
    <div class="invite"><div>
      <p>Table code</p><h1 class="bigcode">${v.code}</h1>
      <button class="line" data-act="share">Send the link</button></div>
      <figure>${raw(qr)}<figcaption>Scan to sit down</figcaption></figure></div>
    <p class="count"><b>${seats === 1 ? "Just you so far" : `${seats} playing`}</b> ${room ? `Room for ${room} more, even once you've started.` : "The table is full."}</p>
    ${host && h`<p class="fine">Friends can scan this, tap the link, or type the code at the site. Your phone runs the table, so once you've sent the link, come back here to let them in.</p>`}
    ${host ? h`<div class="stakes" role="group" aria-label="What are you playing for?">${[["drinks", "With drinks", "Losers sip or do a dare"], ["points", "No drinks", "Losers take points or do a dare"]].map(([k, t, d]) =>
        h`<button data-act="stakes" data-stakes="${k}" aria-pressed="${v.stakes === k ? "true" : "false"}"><b>${t}</b><span>${d}</span></button>`)}</div>`
      : h`<p class="say">${v.stakes === "points" ? "No drinks tonight. Losers take points or do a dare, and the lowest score wins." : "Playing with drinks. Losers sip or do a dare."}</p>`}
    ${host && alone && h`<p class="say">On your own? Pick any game and three pretend players will join in, so you can see how it works. They leave when a real person sits down.</p>`}
    <h2>${host ? "Pick a game" : `${name(v, v.hostId)} is picking a game`}</h2>
    <ul class="menu">${Object.keys(about).map((g) => h`<li>${host
      ? h`<button class="game" data-act="game" data-game="${g}" ${locked(g) ? h`disabled` : ""}><b>${NAMES[g]}</b><span>${locked(g) ? "Needs three or more players" : about[g]}</span></button>`
      : h`<div class="game"><b>${NAMES[g]}</b><span>${about[g]}</span></div>`}</li>`)}</ul>
    ${host && h`<ul class="guests">${v.players.filter((p) => p.id !== v.you).map((p) => h`<li>${p.name}${!p.connected && " (away)"} <button class="quiet" data-act="kick" data-id="${p.id}" aria-label="Remove ${p.name}">Remove</button></li>`)}</ul>`}
  </section>`;
}

/* ---------- rounds ---------- */

export function round(v) {
  const r = v.round;
  if (r.stage === "reveal") return result(v);
  const w = words(v);
  const mine = r.mine !== null && r.mine !== undefined;
  const myTurn = v.turn === v.you, turn = name(v, v.turn);
  const title = h`<p class="kicker">${NAMES[r.game]}</p>`;

  if (r.stage === "vote") {
    if (mine) return h`<section>${title}${question(r)}${waiting(v)}</section>`;
    if (r.game === "likely") return h`<section>${title}${question(r)}<div class="picks">${v.players.map((p) => pick(v, p, "vote"))}</div></section>`;
    if (r.game === "fib") return h`<section>${title}${question(r)}<div class="pair">
      <button class="slab a" data-act="answer" data-value="0">True</button><button class="slab b" data-act="answer" data-value="1">Lie</button></div></section>`;
    if (r.game === "never") return h`<section>${title}${question(r)}<div class="pair">
      <button class="slab a" data-act="answer" data-value="1">I have</button><button class="slab b" data-act="answer" data-value="0">Never</button></div></section>`;
    if (r.game === "sync") return h`<section>${title}${question(r)}<div class="picks">${r.options.map((o, i) => h`<button class="slab tone${i}" data-act="answer" data-value="${i}">${o}</button>`)}</div></section>`;
    return h`<section>${title}<h1 class="sr">Would you rather</h1><div class="versus">
      <button class="slab a" data-act="answer" data-value="0">${r.options[0]}</button><em>or</em>
      <button class="slab b" data-act="answer" data-value="1">${r.options[1]}</button></div></section>`;
  }

  if (r.game === "liar") {
    const said = r.clues && h`<dl class="tally">${Object.entries(r.clues).filter(([id]) => who(v, id)).map(([id, text]) => h`<div><dt>${name(v, id)}</dt><dd>“${text}”</dd></div>`)}</dl>`;
    if (r.stage === "brief") return h`<section>${title}<p class="say">Your secret. Don't show anyone:</p><h1 class="q">${r.statement}</h1>
      <p class="say">One of you has a different one, and it could be you. Take turns saying one thing about yours, as if it really happened. Too vague looks guilty. Too clear helps the liar.</p>
      ${said || h`<p class="wait">${r.first === v.you ? "You start" : `${name(v, r.first)} starts`}, then go along the glasses</p>`}
      ${mine ? waiting(v) : h`<button class="big" data-act="ready">Everyone's had a turn</button>`}</section>`;
    return h`<section>${title}<h1>Who's the liar?</h1><p class="say">Yours was: ${r.statement}</p>${said}
      ${mine ? waiting(v) : h`<div class="picks">${v.players.filter((p) => p.id !== v.you).map((p) => pick(v, p, "vote"))}</div>`}</section>`;
  }
  if (r.stage === "accuse") {
    const guess = `${r.count === 1 ? "One of you has" : `${r.count} of you have`} done it. ${mine ? "" : "Who?"}`;
    return h`<section>${title}<p class="say">Never have I ever ${r.prompt}</p><h1>${guess}</h1>
      ${mine ? waiting(v) : h`<p class="say">Guess wrong and you ${w.owe(1)}. Guilty? Blame someone else.</p>
      <div class="picks">${v.players.filter((p) => p.id !== v.you).map((p) => pick(v, p, "vote"))}</div>`}</section>`;
  }

  if (r.stage === "ready") return h`<section>${title}<h1>Thumbs up</h1>
    <p class="say">When the screen says TAP, tap. Slowest ${w.owes(2)}${v.players.length > 4 ? ", second slowest 1" : ""}. Jump early and it's 3.</p>
    ${mine ? waiting(v) : h`<button class="big" data-act="ready">I'm ready</button>`}</section>`;

  if (r.stage === "armed" || r.stage === "race") return mine
    ? h`<section>${title}<h1>${r.mine < 0 ? "Too early" : r.mine >= 3000 ? "Asleep?" : `${r.mine} ms`}</h1>${waiting(v)}</section>`
    : h`<section class="fill">${title}<button class="pad" data-pad="${r.stage}" data-delay="${r.stage === "armed" ? r.delay : 900}"><span>${r.stage === "armed" ? "Wait" : "Get low"}</span></button></section>`;

  if (r.stage === "guess") return h`<section>${title}
    <div class="table">${card(r.card, "deal")}<div class="pot"><b>${r.pot}</b><span>${w.unit}${r.pot === 1 ? "" : "s"} in the pot</span></div></div>
    <p class="say">${r.last ? `${name(v, r.last.by)} said ${r.last.higher ? "higher" : "lower"}, and got away with it.` : `Aces are high. Guess wrong and you ${w === WORDS.points ? "take" : "drink"} the pot.`}</p>
    ${myTurn ? h`<h1>Your call</h1><div class="pair"><button class="slab a" data-act="guess" data-higher="1">Higher</button><button class="slab b" data-act="guess">Lower</button></div>`
      : h`<h1>${turn} to call</h1>${hurry(v)}`}</section>`;

  if (r.stage === "choose") return h`<section>${title}
    ${r.spicy && h`<p class="say">18+. Everyone here should be an adult and happy to play. Nobody has to do anything they don't want to.</p>`}
    <h1>${myTurn ? "Pick your poison" : `${turn} is choosing`}</h1>
    ${myTurn ? h`<div class="pair"><button class="slab a" data-act="choose" data-what="truth">Truth</button><button class="slab b" data-act="choose" data-what="dare">Dare</button></div>` : hurry(v)}</section>`;
  if (r.stage === "bluff") return h`<section>${title}
    <p class="say">${myTurn ? "Read this out, then answer it:" : `${turn} has to answer:`}</p><h1 class="q">${r.prompt}</h1>
    ${myTurn ? h`<p class="order"><b>${r.lying ? "Lie" : "Tell the truth"}</b><span>Only you can see this. ${r.lying ? "Make something up and sell it." : "Make it sound like a lie."} If most of them read you right, you ${w.owe(1)}.</span></p>
      <button class="line" data-act="pass">Not answering that, I'll ${w.owe(2)}</button>${waiting(v)}`
    : mine ? waiting(v) : h`<p class="say">${who(v, v.turn)?.bot ? "Pretend players can't talk, so just guess." : "Hear the answer first. Their phone told them to be honest or to lie."} Guess wrong and you ${w.owe(1)}.</p>
      <div class="pair"><button class="slab a" data-act="answer" data-value="0">True</button><button class="slab b" data-act="answer" data-value="1">Lie</button></div>`}</section>`;
  if (r.stage === "bet") return h`<section>${title}
    <p class="say">${myTurn ? "Your dare:" : `${turn}'s dare:`}</p><h1 class="q">${r.prompt}</h1>
    ${myTurn ? h`<p class="say">Don't start yet. They're betting on whether you'll do it.</p>${waiting(v)}`
    : mine ? waiting(v) : h`<p class="say">Will ${turn} do it? Bet wrong and you ${w.owe(1)}.</p>
      <div class="pair"><button class="slab a" data-act="answer" data-value="0">Will do it</button><button class="slab b" data-act="answer" data-value="1">No chance</button></div>`}</section>`;
  if (r.stage === "perform") return h`<section>${title}
    <p class="say">${myTurn ? "The bets are in. Your dare:" : `The bets are in. ${turn}'s dare:`}</p>
    <h1 class="q">${r.prompt}</h1>
    ${myTurn ? h`<button class="big" data-act="performed" data-done="1">Did it</button><button class="line" data-act="performed">No chance, I'll ${w.owe(2)}</button>` : hurry(v)}</section>`;

  // Kings from here on.
  if (r.stage === "draw") return h`<section>${title}
    <h1>${myTurn ? "Your draw" : `${turn} to draw`}</h1>
    ${myTurn ? h`<button class="deck" data-act="draw"><span>Tap to draw</span></button>` : h`<div class="deck still"></div>${hurry(v)}`}
    ${house(v)}</section>`;
  const [what, how] = kingsCard(v, w)[r.card.rank];
  if (r.stage === "pick") return h`<section>${title}${cardhead(r, what)}
    ${r.category && h`<p class="category">${r.category}</p>`}<p class="say">${how}</p>
    ${myTurn ? h`<div class="picks">${v.players.filter((p) => p.id !== v.you || r.card.rank > 8).map((p) => pick(v, p, "pick"))}</div>`
      : h`<p class="wait">${turn} ${r.card.rank > 8 ? "is keeping score" : "is choosing"}</p>${hurry(v)}`}</section>`;
  if (r.stage === "rule") return h`<section>${title}${cardhead(r, what)}<p class="say">${how}</p>
    ${myTurn ? h`<form id="rule"><label class="field"><span>Your rule</span><input name="text" maxlength="70" autocomplete="off" enterkeyhint="done" placeholder="No first names"></label><button class="big">Make it law</button><button type="button" class="line" data-act="idea" data-text="${r.idea}">Stuck? How about: ${r.idea}</button></form>`
      : h`<p class="wait">${turn} is writing a rule</p>${hurry(v)}`}</section>`;
}

const question = (r) => r.game === "split"
  ? h`<h1 class="q">${r.options[0]}, or ${lower(r.options[1])}?</h1>`
  : r.game === "fib" ? h`<h1 class="q">${r.claim}</h1>`
  : r.game === "sync" ? h`<h1 class="q">${r.prompt}?</h1>`
  : h`<h1 class="q">${r.game === "likely" ? "Who's most likely to " : "Never have I ever "}${r.prompt}${r.game === "likely" ? "?" : ""}</h1>`;
const lower = (s) => s[0].toLowerCase() + s.slice(1);
const pick = (v, p, act) => h`<button class="pick" style="--ink:${COLORS[p.color % COLORS.length]}" data-act="${act}" data-id="${p.id}">${p.id === v.you ? "Me" : p.name}</button>`;
const cardhead = (r, what) => h`<div class="cardhead">${card(r.card, "deal")}<h1>${what}</h1></div>`;

function waiting(v) {
  const left = v.players.filter((p) => p.connected && !v.round.answered.includes(p.id) && !(p.id === v.turn && ["bluff", "bet"].includes(v.round.stage)));
  return h`<p class="wait">Waiting for ${left.length ? names(v, left.map((p) => p.id)) : "someone to come back"}</p>
    ${v.you === v.hostId && (!left.length || left.some((p) => !p.bot)) && h`<button class="quiet" data-act="skip">${left.length ? `Go without ${left.length === 1 ? "them" : "them all"}` : "Move on"}</button>`}`;
}
const hurry = (v) => v.you === v.hostId && v.turn !== v.you && !who(v, v.turn)?.bot && h`<button class="quiet" data-act="skip">Skip ${name(v, v.turn)}</button>`;

function house(v) {
  const k = v.kings, w = words(v), out = [];
  if (k.mate) out.push(h`<li><b>Mates</b>When a card makes ${lowerYou(v, k.mate.from)} ${w.pay}, ${lowerYou(v, k.mate.to)} ${k.mate.to === v.you ? "do" : "does"} too</li>`);
  if (k.queen) out.push(h`<li><b>Question master</b>${k.queen === v.you ? "You. Ask away" : `${name(v, k.queen)}. Don't answer them`}</li>`);
  for (const r of k.rules) out.push(h`<li><b>${r.by}'s rule</b>${r.text}</li>`);
  return h`<p class="cups" role="img" aria-label="${count(k.count, "king")} drawn">${[1, 2, 3, 4].map((i) => h`<span class="${i <= k.count ? "on" : ""}">K</span>`)}<small>${count(k.left, "card")} left</small></p>
    ${out.length > 0 && h`<ul class="house">${out}</ul>`}`;
}
const lowerYou = (v, id) => (id === v.you ? "you" : name(v, id));

function result(v) {
  const r = v.round, w = words(v), mine = r.sips[v.you] ?? 0, dares = r.dares ?? {}, dare = dares[v.you];
  if (r.game === "scores") return scores(v);
  if (r.game === "water") return h`<section class="outcome"><p class="kicker">Water round</p>
    <h1 class="shout">Drink<br>water</h1><p class="say">A proper gulp, all of you. This one doesn't count.</p>${next("Done")}</section>`;

  const others = Object.entries(r.sips).filter(([id]) => id !== v.you && who(v, id));
  const drinkers = others.filter(([id]) => !dares[id] || dares[id].state === "bottled").map(([id, n]) => `${name(v, id)} ${n}`);
  const daring = v.players.filter((p) => p.connected && dares[p.id]?.state === "doing");
  const nobody = !mine && !others.length;
  return h`<section class="outcome ${mine ? "hit" : ""}"><p class="kicker">${NAMES[r.game]}</p>
    ${r.game === "kings" && kingsWhy(v)}
    ${r.game === "liar" && !r.void && h`<p class="verdict">${r.liar === v.you ? "You were the liar" : `${name(v, r.liar)} was the liar`}</p>`}
    ${r.game === "truth" && "lying" in r && !r.void && h`<p class="verdict">${r.by === v.you ? "You were" : `${name(v, r.by)} was`} ${r.lying ? "lying" : "telling the truth"}</p>`}
    ${r.game === "fib" && h`<p class="verdict">${r.lie ? "That's a lie" : "That's true"}</p>`}
    <h1 class="shout">${dare?.state === "doing" ? "Dare!" : dare?.state === "done" ? "You're off the hook" : mine ? w.shout(mine) : nobody ? w.none : "You're safe"}</h1>
    ${dare?.state === "doing" ? h`<p class="dare">${dare.text}</p><button class="big" data-act="dared" data-done="1">Did it</button><button class="line" data-act="dared">No chance, I'll ${w.owe(mine)}</button>`
      : mine && !dare && r.game !== "truth" ? h`<button class="line" data-act="dare">Do a dare instead</button>` : ""}
${others.filter(([id]) => dares[id]?.state === "doing").map(([id]) => h`<p class="also">${name(v, id)}'s dare: ${dares[id].text}</p>`)}
    ${[["done", "did the dare"], ["bottled", "backed out of a dare"]].map(([state, text]) => {
      const ids = others.filter(([id]) => dares[id]?.state === state).map(([id]) => name(v, id));
      return ids.length > 0 && h`<p class="say">${listing(ids)} ${text}</p>`;
    })}
    ${drinkers.length > 0 && h`<p class="also">${mine && (!dare || dare.state === "bottled") ? w.also : w.who}${listing(drinkers)}</p>`}
    ${why(v)}
    ${daring.length ? (dare?.state === "doing" ? "" : h`<p class="wait">Waiting for ${listing(daring.map((p) => p.name))} to do it</p>${v.you === v.hostId && h`<button class="quiet" data-act="skip">Move on</button>`}`)
      : next(r.game === "kings" ? (v.kings.count === 4 || !v.kings.left ? "Shuffle a new deck" : v.turn === v.you ? "Your turn to draw" : `On to ${name(v, v.turn)}`) : "Next round")}
    ${r.game === "kings" && house(v)}</section>`;
}
// Stands in for the water round when nobody is drinking.
function scores(v) {
  const order = [...v.players].sort((a, b) => a.sips - b.sips), best = order[0].sips;
  const winners = order.filter((p) => p.sips === best).map((p) => p.id);
  return h`<section class="outcome"><p class="kicker">Scores so far</p>
    <h1 class="shout">${winners.length === v.players.length ? "All level" : winners.length > 1 ? "A tie on top" : `${name(v, winners[0])} ${winners[0] === v.you ? "lead" : "leads"}`}</h1>
    <p class="say">Lowest score wins.</p>
    <dl class="tally">${order.map((p) => h`<div><dt>${name(v, p.id)}</dt><dd>${count(p.sips, "point")}</dd></div>`)}</dl>${next("Keep playing")}</section>`;
}
const next = (label) => h`<button class="big" data-act="next">${label}</button>`;

function kingsWhy(v) {
  const r = v.round, w = words(v);
  if (!r.card) return "";
  const [what, how] = kingsCard(v, w)[r.card.rank], by = name(v, r.by);
  const text =
    r.card.rank === 13 ? (v.kings.count === 4 ? `Fourth king. ${by} ${r.by === v.you ? "empty" : "empties"} the cup.` : `King number ${v.kings.count}. The cup gets fuller.`)
    : r.card.rank === 12 ? (r.by === v.you ? `You're the question master. Anyone who answers you logs a ${w.unit}, until the next queen.` : `${by} is the question master. Answer them and you log a ${w.unit}, until the next queen.`)
    : r.card.rank === 8 && r.picked ? `${by} picked ${lowerYou(v, r.picked)}. From now on, when a card makes ${lowerYou(v, r.by)} ${w.pay}, ${lowerYou(v, r.picked)} ${r.picked === v.you ? "do" : "does"} too.`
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
  if (r.game === "liar") {
    if (r.void) return h`<p class="say">Somebody left, so this one doesn't count.</p>`;
    const caught = voters(r.liar), wrong = Object.keys(g).filter((id) => who(v, id) && id !== r.liar && g[id] !== r.liar);
    return h`<dl class="tally"><div><dt>${r.liar === v.you ? "You had" : `${name(v, r.liar)} had`}</dt><dd>${r.odd}</dd></div>
      <div><dt>Everyone else had</dt><dd>${r.civil}</dd></div>
      <div><dt>Caught by</dt><dd>${names(v, caught) || "Nobody. A perfect lie"}</dd></div>
      ${wrong.length > 0 && h`<div><dt>Got it wrong</dt><dd>${names(v, wrong)}</dd></div>`}</dl>`;
  }
  if (r.game === "fib") return h`${question(r)}<p class="say">${r.story}.</p>
    <dl class="tally"><div><dt>Got it</dt><dd>${names(v, voters(r.lie ? 1 : 0)) || "Nobody"}</dd></div><div><dt>Fooled</dt><dd>${names(v, voters(r.lie ? 0 : 1)) || "Nobody"}</dd></div></dl>`;
  if (r.game === "never") {
    const owned = (r.owned ?? []).filter((id) => who(v, id)), accused = Object.values(g).some((x) => typeof x === "string");
    const caught = owned.filter((id) => voters(id).length), away = owned.filter((id) => !voters(id).length);
    const wrong = Object.keys(g).filter((id) => who(v, id) && !owned.includes(id) && !owned.includes(g[id]));
    return h`${question(r)}
      ${!owned.length ? h`<p class="say">Not one of you? Sure.</p>` : owned.length === v.players.length ? h`<p class="say">Every single one of you. Beautiful.</p>` : ""}
      ${owned.length > 0 && h`<dl class="tally">${accused
        ? h`${caught.map((id) => h`<div><dt>${name(v, id)}</dt><dd>Caught by ${lcList(v, voters(id))}</dd></div>`)}
          ${away.map((id) => h`<div><dt>${name(v, id)}</dt><dd>Did it, and got away with it</dd></div>`)}
          ${wrong.length > 0 && h`<div><dt>${names(v, wrong)}</dt><dd>Accused the innocent</dd></div>`}`
        : h`<div><dt>Guilty</dt><dd>${names(v, owned)}</dd></div>`}</dl>`}
      ${who(v, r.teller) && h`<p class="verdict">Story time</p><p class="say">${r.teller === v.you ? "You've been picked. The table wants the full story." : `${name(v, r.teller)} has to tell the full story. Ask questions.`}</p>`}`;
  }
  if (r.game === "truth") {
    if (r.void || r.done === undefined && !("lying" in r)) return h`<p class="say">Skipped, so this one doesn't count.</p>`;
    const dare = r.what === "dare", right = dare ? (r.done ? 0 : 1) : r.lying ? 1 : 0;
    const hit = voters(right), miss = voters(1 - right);
    return h`<h1 class="q">${r.prompt}</h1>
      ${dare ? h`<p class="say">${name(v, r.by)} ${r.done ? "did the dare." : "backed out."}</p>` : !("lying" in r) ? h`<p class="say">${name(v, r.by)} wouldn't answer. Read into that what you like.</p>` : ""}
      ${hit.length + miss.length > 0 && h`<dl class="tally"><div><dt>${dare ? "Bet right" : "Got it"}</dt><dd>${names(v, hit) || "Nobody"}</dd></div><div><dt>${dare ? "Bet wrong" : "Fooled"}</dt><dd>${names(v, miss) || "Nobody"}</dd></div></dl>`}`;
  }
  if (r.game === "sync") return h`${question(r)}<dl class="tally">${r.options.map((o, i) => [o, voters(i)]).filter(([, x]) => x.length).map(([o, x]) => h`<div><dt>${o}</dt><dd>${names(v, x)}</dd></div>`)}</dl>`;
  if (r.game === "split") return h`<dl class="tally">${r.options.map((o, i) => h`<div><dt>${o}</dt><dd>${names(v, voters(i)) || "Nobody"}</dd></div>`)}</dl>`;
  if (r.game === "draw" || r.stage === "race" || (r.game === "kings" && r.given)) {
    const rows = Object.entries(g).filter(([id]) => who(v, id)).sort((a, b) => (a[1] < 0) - (b[1] < 0) || a[1] - b[1]);
    return h`<dl class="tally">${rows.map(([id, ms]) => h`<div><dt>${name(v, id)}</dt><dd>${ms < 0 ? "Too early" : ms >= 3000 ? "Never tapped" : `${ms} ms`}</dd></div>`)}</dl>`;
  }
  if (r.game === "hilo") return h`<div class="table">${card(r.last.from, "old")}${card(r.card, "deal")}</div>
    <p class="say">${name(v, r.last.by)} said ${r.last.higher ? "higher" : "lower"}. It was not.</p>`;
}
const lcList = (v, ids) => { const s = names(v, ids); return s.startsWith("You") && ids.includes(v.you) ? "y" + s.slice(1) : s; };
