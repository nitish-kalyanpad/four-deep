// Find the liar. Each line is a pair of statements close enough to bluff:
//   one | the other | a clue for the first | a clue for the second | two clues that fit both
// Either side can end up as the liar's. The clues are only for pretend players.

const LINES = String.raw`
I spent the whole day at the beach | I spent the whole day in the desert | I went in up to my knees | I should have brought more water | There was sand everywhere | I got quite sunburnt
I got stuck in a lift for three hours | I got stuck on a train for three hours | I pressed every button | I had a window seat | I got to know the strangers very well | I really wanted a snack
I adopted a tiger | I adopted a very angry cat | The neighbours have moved out | It sleeps on my face | The scratches are healing | It eats better than I do
I won a hot dog eating contest | I won a pie eating contest | The bun was the hardest part | The crust was the hardest part | I couldn't move for a day | My family is very proud
I met the king | I met a famous footballer | I didn't know whether to bow | I asked about his left foot | I forgot how to speak | He was shorter than I expected
I ran a marathon dressed as a banana | I ran a marathon dressed as a chicken | I kept slipping | I lost some feathers | Children were cheering for me | It was very hot in there
I spent a night in a haunted castle | I spent a night in a museum | The stairs were freezing | A guard walked past twice | I heard footsteps | I didn't sleep at all
I jumped out of a plane | I jumped off a bridge on a bungee cord | The view on the way down was lovely | I bounced more than I expected | I screamed the whole time | I'd do it again
I was chased by a goose | I was chased by a bull | It hissed at me | I was wearing the wrong colour | I've never run so fast | It started it, not me
I cooked dinner for a hundred people | I cooked dinner for one very fussy chef | I ran out of plates | He sent it back twice | I was sweating a lot | I burnt the first attempt
I found treasure in my garden | I found a dinosaur bone in my garden | I'm thinking of buying a boat | The museum rang me | I was only planting a tree | I've told almost nobody
I lost my phone in the sea | I lost my phone in a volcano | A fish has it now | It melted straight away | I nearly went in after it | I hadn't backed it up
I drove a tank | I drove a racing car | Parking was easy, I went over things | The corners were terrifying | It was much louder than I thought | I had to wear a helmet
I joined the circus | I joined a rock band | I'm learning to juggle | The drummer doesn't like me | We travel at night | I have a very shiny costume
I was in a film with a famous actor | I was in an advert for toothpaste | I played a dead body | I smiled for nine hours | We did it about forty times | My mum has shown everyone
I got lost in a maze | I got lost in a huge furniture shop | The hedges all looked the same | I sat down on a few sofas | I went past the same spot four times | I nearly cried
I built a treehouse | I built an igloo | A bird has moved in | I couldn't have a heater | It took all weekend | It only fits one person
I went to space | I went to the bottom of the ocean | I could see my house | Something with teeth swam past | It was very dark and quiet | The food came in packets
I swam with sharks | I swam with dolphins | They kept me in a cage | One of them did a flip | I kept my hands in close | The photos came out blurry
I baked a wedding cake and dropped it | I baked a birthday cake and sat on it | The bride was calm, considering | The candles were not lit, luckily | There was icing everywhere | I blamed the dog
I learned to ride a unicycle | I learned to ride a horse | I mostly fell forwards | It didn't like me at first | My legs hurt for a week | Balance is everything
I had dinner with a pirate | I had dinner with a knight | His parrot ate my chips | He clanked when he sat down | His stories went on a bit | He carried a sword
I won the lottery and lost the ticket | I won a car and I can't drive | I've checked every pocket | It's just sitting outside | I try not to think about it | Everyone has given me advice
I got a tattoo of a potato | I got a tattoo with a spelling mistake | It looks a bit like a cloud | My teacher noticed first | It seemed like a good idea | I wear long sleeves now
I climbed a mountain in sandals | I climbed a mountain with a piano | My toes have not forgiven me | I played a song at the top | People stared at me | Going down was worse
I slept through an earthquake | I slept through my own birthday party | The bookshelf was on the floor | They'd already cut the cake | I woke up very confused | Everybody was shouting
I taught a parrot to swear | I taught a parrot to sing | It did it in front of my gran | It only knows the chorus | It won't stop | It does it at five in the morning
I became mayor by accident | I became a teacher by accident | I had to cut a ribbon | They all called me "sir" | I just walked into the wrong room | I made up some rules
I had a food fight in a restaurant | I had a snowball fight in a car park | The spaghetti was a mistake | I couldn't feel my fingers | I got one in the face | I was asked to leave
I found a snake in my shoe | I found a frog in my shoe | It was longer than I'd have liked | It jumped before I did | I check every morning now | I screamed quite loudly
I hosted a TV cookery show | I hosted a TV quiz show | I set fire to a tea towel | I read the answer out by mistake | The lights were very bright | I had to wear make-up
I danced on stage in front of thousands | I fell over on stage in front of thousands | I'd practised for weeks | Someone had left a cable out | I got a round of applause | I pretended it was all planned
I went camping in a storm | I went sailing in a storm | The tent blew into a tree | I was holding on to a rope | Everything I own is wet | I lived on biscuits
I trained a squirrel to fetch things | I trained a dog to dance | It only brings nuts | It's best at the waltz | It took a lot of snacks | It has more followers than me
I rode an elephant to work | I rode a camel to work | It drank from the fountain | There were bumps involved | I was late | I couldn't find anywhere to park
I accidentally joined a parade | I accidentally joined a marathon | They gave me a trumpet | They gave me a banana at the end | I just kept going | People were clapping, so I waved
I discovered a new planet | I discovered a new island | You need a very good telescope | I was on a boat at the time | I named it after myself | Nobody believed me at first
I ate the hottest chilli in the world | I ate the sourest sweet in the world | I drank a litre of milk | My face folded in half | I cried in front of everyone | I couldn't feel my tongue
I had lunch on top of the Eiffel Tower | I had lunch on top of the Empire State Building | I ordered in bad French | A yellow taxi took me there | It was very windy | My ears popped
I broke a world record for hopping | I broke a world record for sneezing | My left leg is bigger now | Everybody kept saying "bless you" | A man with a clipboard counted | I needed a lie down afterwards
I sold ice cream at the North Pole | I sold umbrellas in the desert | The queue was mostly bears | I had one customer in a month | Business was slow | I hadn't thought it through
I got my head stuck in a fence | I got my hand stuck in a vending machine | I was looking at a dog | I'd paid for it, too | The fire brigade came | They used butter
I wrote a song about cheese | I wrote a poem about cheese | The guitar solo is two minutes long | Not much rhymes with cheddar | People cried | I've got a sequel planned
I moved into a lighthouse | I moved into a windmill | Ships seem grateful | The walls creak when it blows | The rooms are all round | There are a lot of stairs
I was the goalkeeper in a cup final | I was the referee in a cup final | I dived the wrong way | I'd forgotten my whistle | Half the crowd hated me | I was shaking all day
I had a pillow fight with a wrestler | I had an arm-wrestle with a grandmother | There were feathers for weeks | She'd clearly done it before | I lost in seconds | We're friends now
I got locked in a sweet shop overnight | I got locked in a toy shop overnight | My teeth hurt | One of the dolls was watching me | I'd do it again tomorrow | I made a bed out of the stock
I trod on a sandcastle that took a week | I knocked over a domino run that took a week | The tide would have got it anyway | It sounded lovely, actually | I said sorry a lot | They made me help fix it
I was a judge at a dog show | I was a judge at a vegetable show | One of them licked me | The marrow was enormous | The owners take it very seriously | I gave everyone a prize
I invented a time machine | I invented a machine that butters toast | I've already seen this evening | It goes through a lot of bread | It exploded the first time | It takes up the whole kitchen
`;

export const PAIRS = LINES.trim().split("\n").map((line) => {
  const [a, b, clueA, clueB, ...shared] = line.split(" | ");
  return { says: [a, b], clues: [[clueA, ...shared], [clueB, ...shared]] };
});
