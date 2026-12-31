// The Bollywood half of Spot the lie, in the same format as facts.js. Lies about
// real people have to be harmless as well as silly. "They say" stories are ones
// told by the people involved or in the press, and nobody can prove them now.

const LINES = String.raw`
T | The cockroach that chased Sridevi in Mr. India was given rum to help it act | Old Monk, says the director. A true professional
T | Kishore Kumar once came to a shoot with make-up on half his face, because he'd had half his pay | Or so they say. Half the money, half the make-up
T | Kishore Kumar hung a "Beware of Kishore" sign at home, then bit a visitor's hand | They say he asked the man if he'd read the sign
T | Bollywood's most famous on-screen drunk never drank | Johnny Walker. Named after a whisky he wouldn't touch
T | One Bollywood actor played a police inspector in 144 films | Jagdish Raj. Always arrived after the fight was over
T | Switzerland named a train after a Bollywood director | Yash Chopra. After all those songs, it was only polite
T | A fan buys Shah Rukh Khan a plot of land on the Moon every birthday | He says so himself. Like Mannat, but quieter outside
T | A temple in Kolkata worships Amitabh Bachchan, and keeps a pair of his film shoes | The white ones from Agneepath. Please remove your own
T | The leading lady of India's first full-length feature film was a man | Anna Salunke. No woman would take the part
T | In a 1917 Indian film, the same man played both Ram and Sita | Anna Salunke again. Must have been an easy marriage
T | Zindagi Na Milegi Dobara brought 16 tonnes of tomatoes into Spain for its tomato fight | From Portugal. The Spanish ones weren't ripe
T | The public voted to call it Jab We Met instead of Punjab Mail or Ishq Via Bhatinda | Democracy works
T | The hero of Disco Dancer develops a crippling fear of guitars | An electric one killed his mum. It's a very serious film about disco
T | Anil Kapoor went to court to protect the word "jhakaas" | He won an order in 2023. You know what he said
T | In the same year, Rakhee played Amitabh Bachchan's mother in one film and his leading lady in another | 1982. A confusing year on set
T | The Filmfare Awards were first named after a newspaper's film critic | The Clares, after Clare Mendonça. Nobody has thanked a critic since
T | Kishore Kumar chewed paan while recording Khaike Paan Banaraswala | They say he had the studio floor covered so he could spit
T | The makers of Zandu Balm sent a legal notice over Munni Badnaam Hui | Then they settled, and used the song in their advert
T | There's a Bollywood film where a dog tracks down the men who killed his owner | Teri Meherbaniyan. Moti is a better detective than most
T | A Hindi film from 1932 has about 70 songs in it | Indrasabha. The plot had to fit in between
T | Sanjeev Kumar played nine different people in one film | Naya Din Nai Raat. Only one salary, presumably
T | Priyanka Chopra played all 12 women the hero meets while looking for a wife | What's Your Raashee? One for each star sign
T | Sunil Dutt made a whole film with himself as the only actor in it | Yaadein, 1964. He directed it too. No arguments
T | Raj Kapoor's Mera Naam Joker was so long that it had two intervals | Samosa sellers cried when it ended
T | Censors made Sholay change its ending so the police could win | Thakur was meant to finish Gabbar off himself
T | Gabbar Singh's wild bandit country is actually a short drive from Bangalore | Ramanagara. These days he'd be stuck in traffic
T | One Mumbai cinema kept showing DDLJ for more than 25 years | Maratha Mandir. Simran still caught the train every time
T | The director of DDLJ first imagined Tom Cruise as Raj | His father talked him out of it. Palat, Tom
T | Akshay Kumar cooked and waited tables in Bangkok before he was famous | Your noodles, and a flying kick
T | Boman Irani ran a snack shop, and only broke into Bollywood in his forties | It's never too late, unless you wanted wafers
T | Gabbar Singh once starred in a biscuit advert | Glucose biscuits. Even bandits need tea
T | In Hum Aapke Hain Koun, a dog saves the day by delivering a letter | Tuffy. More reliable than anyone in the family
T | In Khoon Bhari Maang, Rekha is thrown to a crocodile and returns as a glamorous model | The crocodile's side of the story was never told
T | In Amar Akbar Anthony, three brothers give blood to the same woman at the same time | She's their mum. None of them know. Doctors have questions
T | One song in Om Shanti Om has more than 30 film stars in it | Imagine the parking
T | The opening lines of Hawa Hawai don't mean anything at all | Pure nonsense, on purpose. You still know every word
T | All India Radio turned down Amitabh Bachchan | Yes, for his voice. That voice
T | The film Coolie freezes in the middle of a fight to point out a real injury | Amitabh Bachchan's. Then the fight just carries on
T | Karan Johar stopped starting film titles with K after watching Lage Raho Munna Bhai | It made fun of numerology. Kuch kuch happened
T | A love song in Ek Duuje Ke Liye is made almost entirely of film titles | Mere Jeevan Saathi. The laziest homework ever to become a hit
T | Raaj Kumar was a real police sub-inspector before he became a star | Imagine being told off in that voice
T | In one Akshay Kumar film, a forgotten village fakes an alien visit to get some attention | Joker, 2012. Still quicker than filling in a form
T | Aamir Khan once set up a barber's stall and gave fans his Ghajini haircut | Two brave fans in Delhi. No refunds
T | One Bollywood film is about a real man who spent years proving he wasn't dead | Kaagaz. The paperwork said otherwise
T | Britney Spears' Toxic borrows its famous strings from a Bollywood song | Tere Mere Beech Mein, from 1981
T | Mother India is said to have missed out on an Oscar by one vote | Somebody still owes Nargis an apology
T | Rishi Kapoor's first screen appearance took a chocolate bribe | He was a toddler walking in the rain. Nargis paid up
T | In Jaane Bhi Do Yaaro, a dead body ends up on stage in the Mahabharat | Dressed as Draupadi. Gave a very still performance
T | In Mr. India, you can see the invisible hero by looking through red glass | Mogambo was one pair of party glasses away
T | Shah Rukh Khan's Swades was partly filmed at the real NASA | Then he went home to fix the electricity
L | Mogambo's throne from Mr. India ended up as the waiting chair in a Pune hair salon | Mogambo would not be khush
L | "K-k-k-Kiran" in Darr began as a hiccup that the director refused to cut | A glass of water would have changed film history
L | While filming DDLJ, the train left with Kajol on board and nobody noticed until Lonavala | Ja, Simran, ja. No, really, come back
L | Jai's coin from Sholay was lost for years, then turned up in a Nagpur parking meter | Heads on both sides, no change given
L | A village in Rajasthan holds a yearly contest for the best Amrish Puri laugh | We'd go. We'd be frightened, but we'd go
L | A Swiss village put up signs asking Bollywood couples not to roll down its hills | The cows would have signed the petition
L | Amitabh Bachchan's running in Don was so fast that the police van had to be swapped for a quicker one | Catching Don is difficult. And also impossible
L | Salman Khan's bracelet has its own seat at film premieres | It would still get better reviews than some of the films
L | Hotels ask Hrithik Roshan to sign a promise not to practise dancing after 10pm | The people downstairs would only film it anyway
L | A pair of Govinda's yellow trousers is on show in a Belgian museum of light | Visible from space, so why pay for a ticket
L | Akshay Kumar gets up so early that his building once put him in charge of the milk | He does get up early. The milk is safe
L | Basanti's horse from Sholay had a fan club that sent out a monthly newsletter | Dhanno had no comment
L | Air India once had a safety video presented by Mogambo | Seat belts on. Mogambo khush hua
L | A bank used Karan Arjun to advertise an account that pays out in your next life | Mere Karan Arjun aayenge, with interest
L | Lata Mangeshkar once recorded the siren for the Mumbai fire brigade | People would have stayed in to hear the second verse
L | Chaiyya Chaiyya was first written as an advert for toothpaste | It grew out of a Sufi song. Fresh breath not included
L | Two dancers in Chaiyya Chaiyya were fined for being on the train roof without a ticket | Roof class would cost extra
L | Fans once posted Rajesh Khanna a live baby elephant | Haathi Mere Saathi was a film, not a request
L | A town in Karnataka holds a water tank proposal day in honour of Sholay | Mausi would never allow it
L | "Mere paas maa hai" was once printed on a set of Mother's Day stamps | Mum would still say you never write
L | The cricket match in Lagaan is in the official record books as a win for Champaner | It should be. We all saw it
L | The dog in Hum Aapke Hain Koun was given an honorary umpire's badge by a cricket club | He did umpire in the film. Badly, for a dog of his talent
L | A Delhi school plays Chatur's speech from 3 Idiots to teach spelling | The chief guest has left the building
L | Queen Elizabeth asked for her own copy of Disco Dancer after a trip to India | It was huge in the Soviet Union, though. That part's real
L | Jadoo from Koi... Mil Gaya was nominated for a Filmfare Award for Best Newcomer | Robbed. He'd travelled the furthest
L | Jeetendra's white shoes had their own dressing room | One each, for the left and the right
L | Bappi Lahiri's gold once set off a metal detector in the terminal next door | It would explain a few delays
L | The hand pump Sunny Deol ripped out in Gadar was bought at auction by a plumber | He'd have quoted double to put it back
L | A TV show once weighed Sunny Deol's "two and a half kilo hand" and got 1.9 | Nobody would dare tell him
L | The word Bollywood began as a spelling mistake on a cinema ticket | It's just Bombay plus Hollywood. No mystery at all
L | Nirupa Roy's contracts said she could lose no more than two sons per film | Every mela was a risk for that woman
L | A Punjab farmer won a year's supply of tickets after DDLJ fans flattened his mustard field | He'd have asked for a fence
L | The snake expert on Nagina walked out because the dancing wasn't realistic | Real snakes have no hips to work with
L | A Mumbai film museum keeps a spare Anupam Kher head, polished every Monday | He only has the one, and he looks after it himself
L | The computer on Kaun Banega Crorepati was once sent a tax bill in its own name | Computer ji would need a lifeline
L | A judge in Kanpur settled a family fight by making both sides watch Baghban together | Cruel, but you'd call your parents after
L | One Swiss cow appeared in four Yash Chopra films and has a plaque | She'd want it known she did her own stunts
L | A Jaipur hotel asked for its curtains back after spotting them on Ranveer Singh | Easy mistake. He'd have worn the rail too
L | Mumbai traffic police once took lessons from Saroj Khan to make their hand signals clearer | Ek, do, teen, now you may turn left
L | An elephant from Mughal-e-Azam wandered off set and was found leading a wedding | The groom would have looked better on it
L | A 1980s Bollywood space film was cancelled after its spaceship was towed away | No parking, not even for Martians
L | New judges in Mumbai are shown the "tareekh pe tareekh" speech on their first day | It's on the timetable. They keep moving the date
L | Shah Rukh Khan's violin in Mohabbatein had no strings, because the neighbours had complained | It's a mansion. The neighbours are trees
L | The helicopter in Kabhi Khushi Kabhie Gham first landed at the wrong house and stayed for lunch | That mum would have sensed them coming too
L | After Dhoom, Mumbai police asked for faster motorbikes and were sent bicycles | At least they'd be good for the knees
L | Crime Master Gogo from Andaz Apna Apna once won 212 votes in a real Mumbai election | He'd have come for the eyes and left with a seat
L | A shop in Dubai sold jars of air from outside Shah Rukh Khan's house | It would mostly be traffic
L | The palace in Bhool Bhulaiyaa charges guests extra if they want to meet the ghost | Manjulika does not do bookings
L | Interpol used Don as a training film until someone pointed out that he gets away | Eleven countries' police, and nobody watched to the end
L | School inspectors once wrote to ask why there are no lessons in Student of the Year | It's a fair question. Is there a teacher in the building
`;

export const FILMI = LINES.trim().split("\n").map((line) => {
  const [kind, claim, story] = line.split(" | ");
  return { claim, story, lie: kind === "L" };
});
