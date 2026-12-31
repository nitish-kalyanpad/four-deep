// The 18+ Bollywood claims for Spot the lie, in the same format as facts.js.
// They only come up when the host picks the game by name, never in House mix.
// House rules: never invent anything sexual about a real person. The lies are
// about films, characters, censors and the public. No nudity.

const LINES = String.raw`
T | India's censor chief said he'd allow the word "intercourse" in a trailer if 100,000 people voted for it | 2017, for Jab Harry Met Sejal. Democracy in action
T | A censor chief famous for cutting kisses had once produced a film with a song called "Khada Hai" | Andaz, 1994. It means "it's standing". It wasn't about a bus
T | Indian censors cut James Bond's kisses in half | Spectre, 2015. Licence to peck
T | The big kiss in Raja Hindustani took three days to film, and they shivered between takes | February in Ooty. That's not passion, that's a cold
T | Karisma Kapoor's mum visited the set on all three days of the Raja Hindustani kiss | So the director says. Nothing sets the mood like Mummy
T | Censors blurred out a bra in Queen | Nobody was wearing it. She was holding it
T | The word "lesbian" was muted in Dum Laga Ke Haisha | So the whole cinema lip-read it instead
T | "Sexy Sexy Sexy Mujhe Log Bole" had to be changed to "Baby Baby Baby" | Khuddar, 1994. Nobody was fooled, baby
T | Emraan Hashmi used to buy his wife a handbag for every film he kissed in | His own story. She has a whole cupboard of them
T | Ayushmann Khurrana donated sperm on a reality show years before he played a sperm donor | Roadies. That's what you call research
T | Ranveer Singh once fronted a condom campaign that came with its own dance | Do the Rex. For afterwards, not during
T | The Dirty Picture had more than 50 cuts for TV, and was still pulled on the day | What was left was mostly the word "The"
T | Lust Stories plays the Kabhi Khushi Kabhie Gham song during a vibrator scene | It's all about loving your family. They were in the room
T | One of India's first famous screen kisses was between a real husband and wife | Karma, 1933. The last married couple in films to bother
T | Choli Ke Peeche was banned from state radio and television | Everyone bought the cassette to find out what was behind it
T | A court once summoned Hrithik Roshan and Aishwarya Rai over a kiss in Dhoom 2 | All that stealing, and it was the kiss that got them
T | There's a Bollywood film where thieves rob a truck for electronics and get boxes of condoms | Helmet. At least they were protected
T | There's a Bollywood film about a chemistry graduate who gets a job testing condoms | Chhatriwali. Somebody has to
T | There's a Bollywood film about a small-town woman who shocks everyone by selling condoms | Janhit Mein Jaari. Door to door is the brave part
T | Gehraiyaan put the person in charge of its love scenes on the poster | The intimacy director. Best job title at any school reunion
T | A producer said a censor asked how she could make such a film "being a woman" | Babumoshai Bandookbaaz. They wanted 48 cuts too
T | An Indian judge ordered Richard Gere's arrest for kissing Shilpa Shetty on the cheek | 2007, at an AIDS awareness event. It was later put on hold
T | Fifty Shades of Grey was refused in India even after the rude bits had been taken out | Leaving a short film about a man with a lot of ties
T | In PK, an alien gets his clothes by stealing them from couples in rocking cars | "Dancing cars", he calls them. Bless him
T | Censors refused Lipstick Under My Burkha for being "lady oriented" | A shocking thing to do to half the population
T | Akshay Kumar played a messenger from Shiva in an adults-only film about sex education | OMG 2. Even the gods think you should have paid attention
T | A hit song from Delhi Belly turns into a swear word if you keep repeating it | Bhaag D.K. Bose. Go on, try it. Not near your nani
T | Vicky Donor, a comedy about a sperm donor, was a proper family hit | Dozens of families, technically
T | Shubh Mangal Saavdhan explains the hero's bedroom problem with a soggy biscuit | You'll never dunk one again without thinking of him
T | In Good Newwz, a clinic mixes up the sperm of two couples with the same surname | Both called Batra. Always check the label
T | There's a Bollywood comedy about twins who have two different fathers | Bad Newz. And it really can happen
T | In Dostana, two straight men pretend to be a couple so they can rent a flat | In Miami, at those prices, you'd consider it
T | In Dream Girl, the most wanted woman on a phone chat line is really a man | Ayushmann again. He does pick them
T | In Tumhari Sulu, a housewife becomes a star by being sultry on late-night radio | Vidya Balan says hello, and half the city drops its dinner
T | Badhaai Ho is about a grown man horrified that his mum is pregnant | It means they still do it. He'd like to move out now
T | In Khandaani Shafakhana, Sonakshi Sinha's character inherits a sex clinic from her uncle | Most people just get a watch
T | There's a Bollywood film about a woman hunting for her first orgasm | Thank You For Coming. Yes, that's the title
T | Doctor G is about a man who gets stuck studying gynaecology | He wanted bones. He got a different view of life
T | Old Bollywood films showed two flowers bumping together instead of a kiss | A whole generation was very confused by gardening
T | In Chachi 420, a man dressed as a nanny is so charming that his father-in-law wants to marry him | It's the sari. It does something for everyone
T | In Ajnabee, the hero's neighbour suggests that they swap wives for the night | He could have started with borrowing sugar
T | A film song called "Sexy Mama" was renamed "Crazy Mama" for its TV promos | From 13B. Mama has been called worse
T | A shot of a bra was cut from Baar Baar Dekho | The title means "look again and again". You couldn't look once
T | In Jab We Met, the hotel man assumes the couple only want the room for an hour or so | Hotel Decent. The name was doing a lot of work
T | In DDLJ, Raj lets Simran think they slept together after she gets drunk | They hadn't. He gives a speech about honour, after a good laugh
T | "I Am a Hunter" from Gangs of Wasseypur isn't really about hunting | He has a gun, and she'd like to see it. You work it out
T | Salman Khan is famous for refusing to kiss on screen | The heroine gets a hug, and a man through a wall
T | After losing his job, the censor chief who hated kisses promoted an adults-only film | Julie 2. Everyone needs a hobby
T | The censor board once sent out a list of swear words that films couldn't use | 2015. Easily the best thing they ever wrote
T | In Luka Chuppi, a couple living in sin have to fake a marriage when his family turns up | Now they're "married", they never get a minute alone
L | Censors once timed kisses with a stopwatch: four seconds if the characters were married, two if not | Longer if your mother-in-law was watching
L | Censors asked for Choli Ke Peeche to end by saying there was a cardigan behind it | Technically the safest answer
L | A condom called Mogambo went on sale in 1988 with the slogan "Khush hua" | It would have flown off the shelves
L | The two flowers in old kissing scenes were rehearsed by a flower coach | They had natural chemistry
L | A family planning poster in Bhopal showed Gabbar asking "Kitne bachche the?" | Do, sardar. Do is plenty
L | A farmer rents out his mustard field to DDLJ fans by the half hour, no questions asked | Bade bade kheton mein, chhoti chhoti baatein
L | A hotel in Goa does a film-style wedding night with a man playing the shehnai until you're done | Some poor man would be home in four minutes
L | The wedding night milk in films is really paint, because the actors kept falling asleep | Falling asleep would be more realistic
L | Jism got its title approved because the clerk thought it was a film about a gym | Plenty of heavy breathing either way
L | A Delhi fertility clinic played Aashiq Banaya Aapne in its waiting room until staff complained | It would speed up the queue
L | A plumbing firm had to drop Tip Tip Barsa Paani from its advert because it was too sexy | Nobody has ever looked at a leak that way
L | Miami letting agents were shown Dostana to help them spot fake couples | The real ones would be arguing about the bins
L | Masti was released in Germany as "Three Husbands, No Sense" | It would have been fair
L | Censors asked for a duvet to be pulled up two inches in Kabhi Alvida Naa Kehna | A brave man had to go in and measure
L | The same round bed has been used in 62 Bollywood love scenes and has its own agent | It's seen more action than the stuntmen
L | A Kolkata cinema charged extra for the back row during Aashiqui 2 | And nothing at all for the screen
L | Cinemas in Kanpur handed out paper fans with every ticket to Murder | For the heat. Obviously for the heat
L | One edition of the Kama Sutra uses Bollywood dance steps to explain the positions | Turn on the light bulb, pat the dog, call an ambulance
L | A Swiss clinic has a leaflet for couples who get frostbite copying Bollywood love songs | Chiffon is not a coat
L | Hum Dil De Chuke Sanam was shown on TV with the word "honeymoon" bleeped out | They went to Italy for the bleep
L | An airline took Dhoom 2 off its flights because couples kept copying it in the toilets | There isn't room to copy anything in there
L | Tickets for Lipstick Under My Burkha came with a free lipstick, and the censors asked for one each | Lady oriented, but make it coral
L | PK credits a "Bounce Supervisor" for the rocking cars | It's all in the suspension
L | A biscuit company sent Shubh Mangal Saavdhan a box of extra firm ones to clear its name | Holds up well under pressure, allegedly
L | There's a real Hotel Decent in Ratlam with a sign saying "Not that kind" | The sign would only make people ask
L | A Lucknow woman saw Grand Masti nine times so she could write a full list of complaints | Thorough. Very thorough
L | One woman from Thane did the moaning in Bollywood love scenes for 20 years, while knitting | Knit one, purl one, ooh
L | A 1970s thriller called Bed Number Nine had to be renamed Chair Number Nine | Still raises questions
L | The censor board keeps a fan and a jug of cold water ready for love scenes | They only watch it six times to be sure
L | Censors made the ghost in a horror film swap her nightie for a cardigan | Now she's terrifying and warm
L | A Mumbai insurance firm sold cover for actors' lips during kissing scenes | It would be an interesting claim form
L | A dentist near Film City has a kissing scene discount on Fridays | Say aah. Now say it with feeling
L | Bollywood's love scenes are first rehearsed with two cushions called Raj and Simran | Ja, Simran, ja. Back on the sofa
L | A couple in Indore named their twins Vicky and Donor | One of them would never forgive the other
L | A Nagpur hospital had a baby boom nine months after Aashiq Banaya Aapne came out | A full ward, and every one of them born humming it
L | Patna's fire brigade complained that Beedi Jalaile encouraged people to light things with body heat | Jigar se is not an approved method
L | Chikni Chameli was first written as an advert for body oil | It would have been a slippery slope
L | After Fevicol Se, one glue company printed "Not for romantic use" on its tubs | You'd have to be very committed
L | Bollywood rain has to be heated to body temperature for love songs, by law | They really do just freeze. That's why they cling
L | A Mumbai shop sells sofas from film love scenes with a certificate of what happened on them | You'd still want to have it cleaned
L | Doordarshan once covered a love scene with nine minutes of film about onion farming | Many layers, and everyone ends up crying
L | A shop in Surat was fined for selling "wet look" sarees that were just wet | To be fair, they did what it said
L | A retirement home cancelled its Kabhi Khushi Kabhie Gham singalong because of Lust Stories | The residents had voted to keep it
L | After Good Newwz, a Chandigarh clinic gave everyone called Batra a numbered badge | In Chandigarh, they'd run out of numbers
L | A deleted DDLJ scene has Bauji finding a condom inside Raj's mandolin | He'd never have let go of her hand after that
L | Film City spends more on petals for wedding night beds than on stunts | You try getting them out of your hair
L | Sharing a cola bottle in Taal was cut in Kuwait for being "a kiss by post" | They do share one. The straw had a lovely time
L | A Jaipur court once ruled that two flowers touching counts as a kiss | Bees would be in serious trouble
L | Police in Pune raided a film set because a neighbour thought the love scene was real | Best review the actors ever had
L | Firefighters had to free 11 couples who got stuck copying the jacket pose from Aashiqui 2 | It only fits two if neither of you has had dinner
`;

export const FILMI_SPICY = LINES.trim().split("\n").map((line) => {
  const [kind, claim, story] = line.split(" | ");
  return { claim, story, lie: kind === "L" };
});
