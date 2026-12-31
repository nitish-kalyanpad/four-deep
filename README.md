# Four Deep

Party games for two to six people, with drinks or without. One person opens a table, everyone else scans the code, and all the phones play together. No app, no accounts, no server to run.

| Game | How you end up drinking |
| --- | --- |
| Spot the lie (18+) | 700 claims, half of them true. Four in five are about Bollywood, and half of those are rude. House mix uses only the clean ones. Get fooled and drink 1, or 2 if it was only you |
| Find the liar | Everyone gets the same secret statement except one person, who isn't told. Talk about yours, then vote. Wrong guesses drink 1; the liar drinks for everyone who caught them, up to 3. Needs three players |
| Most likely to | Vote in secret. Whoever gets the most votes drinks that many |
| Never have I ever | Own up in secret, see how many have done it, then accuse someone. Wrong guesses drink 1; the guilty drink for everyone who caught them, up to 3 |
| Would you rather | The smaller side drinks 2. A tie costs everyone 1 |
| Quick draw | Slowest thumb drinks 2. Going early costs 3 |
| Higher or lower | The pot grows with every right answer. Wrong drinks it |
| Think alike | Pick the same answer as someone else. Loners drink |
| Truth or dare (18+) | Rude questions and dares, mostly Bollywood. Your phone tells you to answer honestly or lie, and the rest guess which. Dares are bet on. House mix uses clean prompts instead |
| Kings | A full deck with mates, house rules, a question master and the fourth king's cup |

**House mix** shuffles everything except Kings. A water round comes up after every 12 rounds, and no round hands out more than 5 sips. Anyone can play alcohol-free.

## Two to six players

There's nothing to set. The rules follow however many people have joined, and people can join or leave mid-game.

- **On your own:** pick any game and three pretend players join in, so you can see how it works. They leave when a real person sits down, and practice scores are wiped.
- **Two:** *Never have I ever* skips the accusing and the guilty drink 1, being the only one fooled no longer costs double, *Would you rather* and *Think alike* become "do we agree?", and Kings skips choices with only one answer.
- **Five or six:** the second slowest in *Quick draw* drinks 1 as well.

## Different every time

Every table shuffles its questions. The host's phone also remembers what it has already used, so nothing repeats from one night to the next until the whole list has been played.

## With drinks or without

The host chooses in the lobby. **No drinks** plays every game for points, the lowest score wins, and the water round becomes a scoreboard. In both modes anyone who loses a round can do a dare instead. Back out of the dare and you pay up after all.

## Put it online with GitHub Pages

1. Push these files to a GitHub repository.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
4. After a minute or so the site is at `https://<your-username>.github.io/<repository>/`.

There is no build step. On a free GitHub account the repository has to be public for Pages to work.

## How the phones talk to each other

GitHub Pages only serves files, so one phone runs the game: the one that opened the table. The others try two ways to reach it at once and use whichever answers first: through a free public message relay (MQTT), which works on any network including mobile data, or directly over WebRTC, introduced by the free [PeerJS](https://peerjs.com) broker. Relay messages are encrypted with a key made from the table code. That stops casual snooping, but four letters can be guessed, so don't treat a table as private.

- **The host's phone must stay on the game screen.** If it locks or switches app, everyone sees a "trying again" message until it's back. The game asks the phone not to sleep.
- **Reloading is safe.** Guests get their seat back, and the host's phone restores the table. A guest who closed the tab can rejoin with the same name.
- **You can join while the host is away**, say sending the link round. Your phone keeps trying for two minutes and gets in when the host comes back.
- **The public relays and broker have no uptime guarantee**, so several are used at once. To use your own, change `RELAYS` (any MQTT broker with secure WebSockets) or `PEER_OPTIONS` ([peerjs-server](https://github.com/peers/peerjs-server)) in `js/config.js`.

## Make it yours

- `js/content.js` has every clean question, dare and category, `js/spicy.js` has the 18+ ones, `js/facts.js`, `js/filmi.js` and `js/filmispicy.js` (18+) have the 700 claims, and `js/liar.js` has the pairs for Find the liar. Edit freely.
- `js/config.js` has the player limit, sips per glass, the cap per round and how often water comes up.
- `js/engine.js` has the rules, `js/ui.js` the screens, `js/net.js` the connections.

After changing anything, run `node stamp.mjs` before you push. It renames the version so phones with an old copy update themselves. Without it the change still goes live, but some phones may take a while to notice.

## Run it on your computer

```bash
npm start
```

Then open http://localhost:8080. Each browser tab can be a different player. `npm test` runs the rules tests. You need Python 3 for the first and Node 22 for the second.

## Credits

[PeerJS](https://github.com/peers/peerjs) and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT). Dela Gothic One and Figtree (SIL Open Font License). Licences are next to the files.
