/*
  Everything the audience reads is in this file.

  type:   lobby | intro | tot (poll) | rof (real or fake) | slide | clip | stomp | match | moves | podium | cta
  answer: 1 = real, 2 = fake
  skip:   add  skip: true,  to any step to drop it from the show
  who:    rob, oscar or both. Decides whose phone says it’s their turn (?rob and ?oscar)
  talk:   what they say. then: what they say after the click. jump: a line for the other one
  notes:  for whoever is clicking, on the host page
  phone:  extra fact on phones, after the answer is up (on slides it shows right away)
  words:  vocab on phones, same timing
  src:    link shown to the host in case somebody argues

  Pictures: put the file in img/ with the name listed here. If it isn't there
  the slide tries the next address in the list, then falls back to a big kanji.
*/

const SITE = 'https://www.dallassumoclub.org';
const TRAINING_URL = SITE + '/training';
const CDN = 'https://images.squarespace-cdn.com/content/v1/62ce08f459dafa4c0a65b395/';

const CLUB = {
  cowboyzuna: 'img/logo_cowboyzuna.webp',
  wordmark: 'img/logo_club.webp',
  bout: CDN + 'dd4a2b5d-736a-4ac1-a14c-38149a02e28d/CHRISTIAN+VS+BUBBA.jpg?format=1500w',
  team: CDN + '0405051e-cfbc-4a3f-94a2-c9c30433dcc4/our+team.jpg?format=1500w',
  ussf: 'img/logo_ussf.webp',
  ifs: 'img/logo_ifs.webp'
};

// Check these against the website the week of the con.
const PRACTICE = {
  where: 'Ridgewood/Belcher Recreation Center, 6818 Fisher Rd, Dallas',
  when: 'Saturdays, 10:30 am to 1:30 pm',
  cost: 'First practice is free. We have loaner mawashi.',
  who: 'Any age, any size. There’s no minimum weight.'
};

// Same dates as the Rollertown page.
const ROLLERTOWN = {
  link: SITE + '/rollertown',
  date: 'Saturday, April 24, 2027',
  where: 'Rollertown Beerworks, 6450 Main St, Frisco',
  extra: 'Friday the 23rd is free to get in.',
  days: ['Friday April 23rd', 'Saturday April 24th'],
  hosts: 'Dallas Sumo Club & Rollertown Beerworks',
  back: 'img/roll_back.webp',
  logo: 'img/roll_logo.webp',
  wrestlers: 'img/roll_wrestlers.webp',
  artist: 'Art by Siggy Sauer'
};

// Shows on the last slide and at the bottom of everyone’s phone.
const CREDIT = { text: 'Slides and voting by Cynthia Henderson', site: 'cynhenderson.com', link: 'https://cynhenderson.com' };

const yt = id => ['https://i.ytimg.com/vi/' + id + '/maxresdefault.jpg', 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'];

// Shows up on phones at the end.
const WATCH = [
  ['Hinomaru Sumo', 'High school club, tiny lead, real throws. Start here.'],
  ['Rowdy Sumo Wrestler Matsutaro', 'A huge guy with zero work ethic joins a stable.'],
  ['Aah! Harimanada', '1992. A loudmouth yokozuna picks a fight with the whole sport.'],
  ['Dandadan', 'Episode 2, the sumo alien.'],
  ['One Piece', 'Episodes 902 and 903. Luffy fights a yokozuna in Wano.'],
  ['Record of Ragnarok', 'Season 2, starting at episode 7. Raiden vs. Shiva.']
];

// Rick and Bubba do all three of these during the panel. The crowd picks the first,
// then picks from the two that are left, and the last one plays by itself.
// watch goes on the big screen. say is for the host, and shows up for whichever move won.
// The real fight comes later.
const MOVES = [
  { img: ['img/move_kake.jpg'], en: 'Hook and throw', jp: 'Kake-nage', watch: 'Watch the leg.',
    say: 'One leg goes between the other guy’s legs and hooks up and back. That tips him over, and the arms finish it. If anybody here does judo, it looks a lot like uchi mata.' },
  { img: ['img/move_kaina.jpg'], en: 'Twist him down', jp: 'Kaina-hineri', watch: 'Watch the arm.',
    say: 'He traps one of the other guy’s arms with both of his, turns in, and twists him down. He doesn’t even need the belt.' },
  { img: ['img/move_tsuri.jpg'], en: 'Lift him out', jp: 'Tsuri-dashi', watch: 'Watch the feet.',
    say: 'He grabs the belt, picks the guy up, and sets him down outside the ring. Now picture doing that to somebody who weighs 400 pounds.' }
];
const MOVE_CREDIT = 'Based on drawings from zuragbaatar.com';

const DECK = [
  {
    type: 'lobby', label: 'Lobby',
    who: 'both',
    talk: ['Read some of the names out loud, especially the weird ones.', '“Scan the code. No app, no email, just make up a name.”', 'When it’s time, say who you are and how you got into sumo.', '“There are 11 questions and we’re keeping score.”', 'Introduce Rick and Bubba. “These two are going to throw each other around later.”'],
    notes: 'Leave this up while people find seats. Click once Rob and Oscar have said hi.'
  },

  // Ring entrances, off for now. Take out the skip lines to bring them back.
  {
    skip: true,
    type: 'intro', label: 'Entrance: Rick', side: 'east', name: 'Rick', img: ['img/rick.jpg'],
    notes: 'Get the lights down before this one. The screen goes dark and the clappers play. When Rick is at the door, hit the button and he walks in on the drum.'
  },
  {
    skip: true,
    type: 'intro', label: 'Entrance: Bubba', side: 'west', name: 'Bubba', img: ['img/bubba.jpg'],
    notes: 'Same thing from the other side of the room. Once they’re both up front, have them face off for a second before you say a word.'
  },

  // Warm-up
  {
    type: 'tot', label: 'Poll: Goku or Luffy',
    q: 'Real sumo rules, no powers. Who wins?',
    a: 'Goku', b: 'Luffy',
    imgA: 'img/poll_goku.jpg', imgB: 'img/poll_luffy.jpg',
    src: 'https://thetvdb.com/series/dragon-ball/episodes/206779',
    phone: 'In episode 903 we find out Luffy has never lost to Usopp at sumo. So he’s got that going for him.',
    who: 'oscar',
    talk: ['“Real sumo rules. No Kamehameha, no Gear anything.”', '“First one to leave the ring or touch the ground loses.”', 'Get one person from each side to yell why.', '“If your phone isn’t working, wave at us now.”'],
    then: ['“Bad news for Goku. He’s already lost this way.”', 'In the original Dragon Ball he was falling out of the ring in the tournament final, got hit by a truck, and touched the ground first. In sumo that’s a loss too.', '“Luffy’s been in a real sumo match.” That picture is from it, in Wano.'],
    notes: 'This is the phone test, so give it a minute.'
  },
  {
    type: 'tot', label: 'Poll: push or throw',
    q: 'You’re in the ring. What’s the plan?',
    a: 'Push them out', b: 'Grab the belt and throw',
    imgA: 'img/poll_push.jpg', imgB: 'img/hinomaru.jpg',
    phone: 'If the belt comes off, the guy wearing it loses. It happened in 2000, for the first time in 83 years.',
    words: [['Oshi', 'pushing'], ['Yotsu', 'belt fighting']],
    who: 'rob',
    talk: ['“There are two kinds of sumo wrestlers. Some shove you. Some grab your belt.”', 'Pushing is oshi. Belt fighting is yotsu.', 'Say which one you are, and why.'],
    then: ['“Most pro matches end with a guy getting forced out or knocked over. The big throws are rarer.”', '“So if you picked throwing, you picked the fun way to lose.”'],
    notes: 'Show the split when Rob’s done picking his side.'
  },
  {
    type: 'tot', label: 'Poll: stomps or cooking',
    q: 'Your first day at a sumo stable. Pick one.',
    a: 'Leg stomps at 5 am', b: 'Lunch for 30 wrestlers',
    imgA: 'img/poll_shiko.jpg', imgB: 'img/poll_chanko.jpg', wholeA: true,
    phone: 'Getting up early is the only thing the new guys get to do first.',
    words: [['Asa-geiko', 'morning practice']],
    who: 'rob',
    talk: ['“You just moved into a sumo stable. It’s your first day.”', '“You can stomp at 5 in the morning, or make lunch for 30 huge guys.”', 'Ask who can cook for 30 people.'],
    then: ['“Trick question. The new guy does both.”', '“Remember what you picked. We’re coming back to it.”'],
    notes: 'We come back to this one after the question about who eats first.'
  },

  // The rules
  {
    type: 'slide', layout: 'scene', label: 'The rules, per Dandadan',
    title: 'Momo already explained the rules',
    img: ['img/dandadan.jpg', ...yt('0XJxfbN36Uw')], glyph: '負', credit: 'Dandadan',
    body: [
      'In episode 2 an alien stomps around the yard like a sumo wrestler. Momo figures it has to lose like one too, so they drag its hand to the ground.',
      'She’s right. <b>Step out of the ring and you lose. Touch down with anything except the soles of your feet and you lose.</b>',
      'No rounds, no points. Most matches are over in a few seconds.'
    ],
    words: [['Dohyō', 'the ring, about 15 feet across'], ['Rikishi', 'a sumo wrestler'], ['Mawashi', 'the belt'], ['Shiko', 'the big leg stomp the alien does']],
    src: 'https://www.crunchyroll.com/news/features/2024/10/14/dan-da-dan-episode-2-recap',
    who: 'oscar',
    talk: ['“Who’s seen episode 2?”', 'Tell the scene your way: the sumo alien, the yard, dragging its hand down.', 'Two ways to lose: step out, or touch down with anything but the bottoms of your feet.', '“No pins, no points, no rounds. It’s usually over in a few seconds, so don’t look away.”'],
    notes: 'Keep it moving. No demo here. Rick and Bubba get up for the first time in a few minutes.'
  },
  {
    type: 'rof', label: 'Q1: topknot',
    statement: 'If your topknot touches the dirt before the other guy goes down, you lose.',
    answer: 1, img: ['img/onepiece.jpg'], credit: 'One Piece',
    fact: 'It counts the same as a knee or a fingertip. The topknot is a big deal in general: when a wrestler retires, there’s a ceremony where people take turns snipping at it. So when Kiku lops off Urashima’s in One Piece, she’s ending his career.',
    src: 'https://www.sumo.or.jp/pdf/en/sumo_introduction.pdf',
    phone: 'You can’t pull it, either. In 2003 a yokozuna got disqualified for yanking a guy down by his topknot. That had never happened before, and it made the front page.',
    words: [['Mage', 'the topknot'], ['Danpatsu-shiki', 'the haircut ceremony when you retire']],
    who: 'oscar',
    talk: ['Read it out loud.', '“Who in here has long hair? You might be in trouble.”'],
    then: ['“It counts the same as a knee or a finger.”', 'In One Piece, Kiku slices off Urashima’s topknot. When a real wrestler retires, people take turns cutting his in a ceremony. “So she pretty much retired him.”', 'If a sumo nerd argues: yes, there’s an exception if you’re already throwing the other guy.'],
    notes: 'One Piece episode 902. The rule is in the Japan Sumo Association’s own handbook.'
  },
  {
    type: 'tot', label: 'Poll: call the match',
    q: 'Real match coming up. Who’s winning?',
    a: 'Mitakeumi, the big one', b: 'Midorifuji, the small one',
    imgA: 'img/poll_mitakeumi.jpg', imgB: 'img/poll_midorifuji.jpg',
    phone: 'Watch their hands. It starts when both of them have both hands on the ground. Nobody says go.',
    words: [['Tachiai', 'the first hit, when they crash into each other']],
    who: 'rob',
    talk: ['“This is a real match. Mitakeumi is the big one. Midorifuji is the small one.”', '“Pick now. No switching once it starts.”', 'Ask somebody why they picked the small guy.'],
    then: ['“Okay, let’s see who’s right.” Go straight into the video.'],
    notes: 'Close the poll, then go straight to the video.'
  },
  {
    type: 'clip', label: 'Clip: Mitakeumi vs. Midorifuji',
    title: 'Mitakeumi vs. Midorifuji', line: 'Big one or small one?',
    yt: 'CgtEJfxYwhw', start: 544, end: 578, glyph: '立合', credit: 'Japan Sumo Association',
    who: 'rob',
    talk: ['Watch this one ahead of time so you know who wins. Don’t give it away.', '“Watch their hands. It starts when both guys have both hands on the ground. Nobody says go.”'],
    then: ['Let it play.', '“Who called it?”', '“That’s the whole match.”'],
    notes: 'About 35 seconds. Rick and Bubba are up next, so make sure they’re ready.'
  },
  {
    type: 'moves', round: 1, label: 'Live move 1', moves: MOVES,
    title: 'Which one do you want to see up close?',
    who: 'rob',
    talk: ['“That was fast. Want to see one up close?”', '“There are 82 official ways to win. Rick and Bubba have three ready, and you’re picking.”', 'Get everybody to cheer for Rick and Bubba while they walk up.'],
    then: ['Count them in: “Three, two, one!”', '“Who blinked?” They do it one more time.', 'Big hand. They sit back down.'],
    notes: 'Mats out. Show the winner once the votes slow down. Don’t click ahead until Rick and Bubba are sitting.'
  },

  // Small guys
  {
    type: 'clip', label: 'Clip: Hinomaru Sumo',
    title: 'Hinomaru Sumo', line: 'Who’s seen this one?',
    yt: 'zoEzDFQzyDw', start: 66, end: 126, img: ['img/hinomaru_fire.jpg'], glyph: '小', credit: 'Hinomaru Sumo',
    who: 'oscar',
    talk: ['“That’s how it looks in real life. Here’s how it looks in anime.”', '“Who’s seen this one?”', '“Hinomaru is the short one with the red in his hair.”'],
    then: ['Let it play. It’s one minute.'],
    notes: 'If YouTube blocks it, the picture stays up. Just click ahead and Oscar keeps talking.'
  },
  {
    type: 'slide', layout: 'scene', flip: true, label: 'Too short to go pro',
    title: 'Hinomaru is too short to go pro',
    img: ['img/hinomaru.jpg', ...yt('p5uQ87OItqU')], glyph: '小', credit: 'Hinomaru Sumo',
    body: [
      'That part is based on a real rule. You used to need to be 5′8″ to get into pro sumo. Later they dropped it to about 5′6″.',
      'Hinomaru’s plan is to win so much in high school that they have to let him in.',
      'In 2023 the height check went away. Not enough people were signing up.'
    ],
    words: [['Ōzumō', 'pro sumo in Japan'], ['Yokozuna', 'the top rank'], ['Shin-deshi', 'a new recruit']],
    src: 'https://tachiai.org/2023/09/28/sumo-world-reforms-announced/',
    who: 'oscar',
    talk: ['“He’s too short to go pro, and that was a real rule.”', '“If you’re under 5′6″, raise your hand. You couldn’t have done it.”', 'His plan is to win so much in high school that they have to let him in.', 'If your smallest club member has ever beaten your biggest one, tell that story here.'],
    notes: 'The height check ended in 2023.'
  },
  {
    type: 'rof', label: 'Q2: the height check',
    statement: 'A wrestler once had silicone put in his scalp so he’d be tall enough to pass the height check.',
    answer: 1, img: ['img/mainoumi.jpg'],
    fact: 'His name is Mainoumi. He was short by about an inch and a half, so he talked a doctor into it, passed, and went on to beat men twice his size. He made it to komusubi, the fourth-highest rank.',
    src: 'https://en.wikipedia.org/wiki/Mainoumi_Sh%C5%ABhei',
    phone: 'A year and a half later he beat a guy who was 6′8″ and 440 pounds. Remember that guy. He comes up again.',
    words: [['Mitokorozeme', 'the move he used. Trip one leg, grab the other, shove with your head.']],
    who: 'rob',
    talk: ['“Same rule, but this is about a real guy.”', 'Read it, then make a face like it can’t be true.'],
    then: ['“His name is Mainoumi, and he failed the first time.”', '“Before the silicone, a guy told him he could make him taller by putting his hands on his knees. It didn’t work.”', 'He weighed about 215 pounds.', '“They banned it after that.”'],
    notes: 'Phones say he later beat a giant. We find out who after the question about foreign yokozuna.'
  },
  {
    type: 'rof', label: 'Q3: weight classes',
    statement: 'Pro sumo has weight classes, so a guy like Hinomaru would only fight people his own size.',
    answer: 2,
    fact: 'There are none. A 220-pound wrestler can get matched with somebody who weighs 400. Amateur sumo, which is what we do, does have weight classes.',
    img: ['img/club_throw.jpg'], credit: 'Photo: Scott Fischer',
    src: 'https://www.sumo.or.jp/pdf/en/sumo_introduction.pdf',
    phone: 'There’s a guy in pro sumo right now who weighs about 133 pounds. He went 5-2 in November. You’ll find out his name later, and it’s a good one.',
    words: [['Kohyō', 'a small wrestler']],
    who: 'rob',
    talk: ['“So would a small guy only have to fight other small guys?”', 'Read it out loud.'],
    then: ['“Nope. You get who you get.”', '“220 pounds against 400. That happens.”', '“Our club does have weight classes.” Ask Rick and Bubba what class they’re in.'],
    jump: 'If it’s quiet: “So who does Hinomaru have to fight?”',
    notes: 'Amateur sumo has classes. The pros don’t.'
  },

  // Gods and legends
  {
    type: 'slide', layout: 'scene', label: 'Squid under the ring',
    title: 'There’s a dried squid buried under the ring',
    img: ['img/club_ring.jpg', CLUB.bout], glyph: '神', credit: 'Dallas Sumo Club',
    body: [
      'The day before every pro tournament, the referees dress as Shinto priests and bury squid, salt, rice, kelp and chestnuts in the middle of it. It’s an offering to the gods.',
      'The salt they throw cleans the ring. The stomping scares off evil spirits.',
      'In Japan’s oldest surviving book, two gods wrestle to decide who gets the country. The winner is Takemikazuchi. DanMachi fans have met him.'
    ],
    words: [['Gyōji', 'the referee'], ['Kami', 'gods or spirits'], ['Dohyō-matsuri', 'the ceremony where they bury the squid']],
    src: 'https://www.sumo.or.jp/EnKyokai/information?id=237',
    phone: 'They throw about 100 pounds of salt a day.',
    who: 'rob',
    talk: ['“Before every pro tournament, somebody buries a squid.”', 'It’s an offering to the gods, with salt, rice, kelp and chestnuts.', '“The salt cleans the ring. The stomping scares off evil spirits.”', 'Two gods wrestled for the whole country. Ask Oscar who won.'],
    jump: 'When Rob gets to the two gods: “Takemikazuchi. If you’ve seen DanMachi, you’ve met him.”',
    notes: 'The stomp is next, so Rick and Bubba need to be on their feet.'
  },
  {
    type: 'stomp', label: 'The big stomp', reps: 4,
    title: 'Everybody up', line: 'Feet wide. Leg up, stomp, and yell “Yoisho!” Sitting down counts too.',
    done: 'No more evil spirits',
    who: 'oscar',
    talk: ['“Everybody up! If you’d rather sit, stomp from your chair.”', '“It scares off evil spirits, and this is an anime con, so we’d better do it.”', 'Practice the yell: “Yo-i-sho!” Do it twice.', '“Copy Rick and Bubba.”'],
    then: ['Follow the big screen: four stomps, switching legs.', 'Yell it with them every time.', '“That’s what a real crowd yells for a yokozuna. Okay, sit.”'],
    notes: 'Rick and Bubba do it up front. Start it after the practice yell. The screen does all four stomps by itself.'
  },
  {
    type: 'rof', label: 'Q4: the referee’s knife',
    statement: 'The head referee wears a dagger. By tradition, it’s for himself if he gets a call wrong.',
    answer: 1, img: ['img/gyoji.jpg'],
    fact: 'Only the top two referees carry one. It means they’d stake their life on the call. If they blow one today, they offer to resign.',
    src: 'https://www.insidejapantours.com/blog/?p=6780',
    phone: 'Referees also write the ranking sheet by hand. Every wrestler’s name, with a brush, before every tournament.',
    words: [['Gunbai', 'the fan he points at the winner'], ['Tantō', 'the dagger']],
    who: 'rob',
    talk: ['Read it slowly and seriously.'],
    then: ['“Only the top two referees get one.”', '“It means they’d stake their life on the call. Now they just offer to quit.”', '“Picture NFL refs doing that.”', 'The top referee’s name gets passed down. The one in the picture is the 36th Kimura Shonosuke.'],
    notes: 'The dagger is stuck in his belt.'
  },
  {
    type: 'slide', layout: 'pair', label: 'Baki and Ragnarok',
    title: 'Two characters who come from actual sumo history',
    pair: [
      { img: ['img/baki_sukune.jpg'], glyph: '宿禰', name: 'Nomi no Sukune, Baki', text: 'Sumo’s founding legend. A chronicle from the year 720 says he won his big match by kicking the other man’s ribs in. That move is no longer allowed.' },
      { img: ['img/ragnarok_raiden.jpg'], glyph: '雷電', name: 'Raiden, Record of Ragnarok', text: 'Raiden Tameemon, 6′5″, around 1800. He won 254 matches and lost 10. The story goes that they banned his best moves and he kept winning.' }
    ],
    words: [['23 BCE', 'when the Sukune match supposedly happened'], ['96.2%', 'Raiden’s win rate, still the best ever'], ['Never', 'how often Raiden made yokozuna. Nobody knows why.']],
    src: 'https://fivethirtyeight.com/features/the-sumo-matchup-centuries-in-the-making/',
    who: 'oscar',
    talk: ['“Both of these guys come from real sumo history.”', 'Sukune is the founding legend. He won by kicking the other man’s ribs in. “You can’t do that anymore.”', 'Raiden was real: 254 wins, 10 losses, 6′5″ in 1800.', '“He never made yokozuna, and nobody knows why.”', 'The Baki sumo arc is only in the manga so far. Don’t spoil it.'],
    jump: 'After Raiden’s record: “That’s still the best win rate ever. 96 percent.”',
    notes: 'Both pictures are up at once.'
  },

  // Ranks and stable life
  {
    type: 'slide', layout: 'banzuke', label: 'Ranks',
    title: 'The ranks, in Naruto terms',
    tiers: [
      { jp: '横綱', name: 'Yokozuna', text: 'Grand champion. Only 75 people have ever made it.', nar: 'Hokage' },
      { jp: '大関 関脇 小結', name: 'Ozeki, sekiwake, komusubi', text: 'The titleholders right below.', nar: 'Jonin' },
      { jp: '前頭 十両', name: 'Maegashira, juryo', text: 'The rest of the top 70. From here up, you get paid.', nar: 'Chunin' },
      { jp: '幕下 三段目 序二段 序ノ口', name: 'Makushita and below', text: 'Hundreds of guys. No salary, lots of dishes.', nar: 'Genin' }
    ],
    words: [['Banzuke', 'the ranking sheet. Higher rank, bigger writing, just like on screen.'], ['Kachi-koshi', 'more wins than losses. You go up.'], ['Make-koshi', 'more losses than wins. You go down.']],
    src: 'https://the-sumo.com/ranks/yokozuna/',
    who: 'oscar',
    talk: ['“If you know Naruto, you know this.” Start at the bottom and work up.', '“Genin do the dishes. Chunin and up get paid.”', '“Yokozuna is Hokage. There have only been 75, ever.”', 'On the real ranking sheet the lowest names are so small that fans joke you need a magnifying glass.'],
    notes: 'Nobody should say what happens to a yokozuna who loses. That’s the next question.'
  },
  {
    type: 'rof', label: 'Q5: demotion',
    statement: 'If a yokozuna has a bad year, he gets knocked back down to ozeki.',
    answer: 2, img: ['img/rope.jpg'],
    fact: 'It’s the one rank you can’t lose. If you can’t win anymore, you’re expected to retire, and that’s how almost all of them go out.',
    src: 'https://the-sumo.com/ranks/yokozuna/',
    phone: 'When a yokozuna loses to somebody ranked lower, the crowd throws seat cushions. They get asked not to. They do it anyway.',
    words: [['Zabuton', 'the seat cushion'], ['Tsuna', 'the rope']],
    who: 'rob',
    talk: ['“Everybody else moves up or down after every tournament. That’s six times a year.”', '“So what about the guy at the top?”'],
    then: ['“It’s the one rank they can’t take away.”', '“But if you can’t win anymore, you’re expected to quit.”', 'That’s the rope in the picture. Only a yokozuna wears one.'],
    notes: 'The picture is the yokozuna rope.'
  },
  {
    type: 'slide', layout: 'scene', flip: true, label: 'Life in the stable',
    title: 'Matsutaro would hate the real schedule',
    img: ['img/matsutaro.jpg'], glyph: '朝', credit: 'Rowdy Sumo Wrestler Matsutaro',
    body: [
      'He’s the laziest wrestler in anime, drawn by the artist behind Ashita no Joe. A real stable would be rough on him.',
      '<b>Up around 5.</b> Training starts on an empty stomach. The first meal is chanko, late in the morning, and then everybody takes a nap.',
      'Chicken is the lucky chanko meat. A chicken stands on two legs. Cows and pigs are already on all fours, so they’ve lost.'
    ],
    words: [['Heya', 'the stable where wrestlers live and train'], ['Chanko-nabe', 'the hot pot'], ['Keiko', 'practice'], ['Oyakata', 'the retired wrestler who runs the place']],
    src: 'https://en.wikipedia.org/wiki/Notari_Matsutar%C5%8D',
    who: 'oscar',
    talk: ['“Matsutaro is the laziest wrestler in anime. This would kill him.”', 'Pass the practice mawashi around while you talk. “Feel how stiff that is.”', 'Up around 5. No breakfast. Hot pot late in the morning. Then a nap. “The nap part sounds good.”', '“Chicken is lucky because it stands on two legs. A cow’s already on all fours, so it lost.”'],
    notes: 'Have the practice mawashi ready to pass around.'
  },
  {
    type: 'rof', label: 'Q6: who eats first',
    statement: 'The new guys eat first so they can put on weight faster.',
    answer: 2, img: ['img/stable.jpg'],
    fact: 'Highest rank eats first and bathes first. The new guys cook it, serve it, wait, and get what’s left.',
    phone: 'It gets worse. The bottom two divisions wear a thin cotton robe and wooden sandals outside, even in winter. No coat.',
    words: [['Yukata', 'the cotton robe'], ['Geta', 'the wooden sandals']],
    who: 'rob',
    talk: ['“The new guys have been up since 5. They must be starving.”', 'Read it out loud.'],
    then: ['“Who picked cooking at the start? You get leftovers.”', 'The board on the wall lists everybody in the stable by rank. The highest is on the right.', 'The guy on the right is Aonishiki. “Remember him.”'],
    notes: 'Rick and Bubba are up next.'
  },
  {
    type: 'moves', round: 2, label: 'Live move 2', moves: MOVES,
    title: 'It’s 5 am. What are they practicing?',
    who: 'rob',
    talk: ['“They eat last, but they practice first. So let’s practice.”', '“Rick, Bubba, it’s 5 am. Get up.”', '“Two moves left. You pick.”'],
    then: ['Count them in: “Three, two, one!”', 'One more time for anybody who missed it.', '“There’s one left. You’ll get it later.”'],
    notes: 'Mats out. Don’t click ahead until Rick and Bubba are sitting.'
  },
  {
    type: 'rof', label: 'Q7: driving',
    statement: 'Pro sumo wrestlers aren’t allowed to drive a car.',
    answer: 1, img: ['img/osunaarashi.jpg'],
    fact: 'It’s been banned since a wrestler caused a crash in 1985. Osunaarashi, the first pro from Egypt, got caught behind the wheel in 2018. His career was over two months later.',
    src: 'https://www.ksl.com/article/46277084',
    phone: 'He told them his wife was driving. Then somebody checked the security camera.',
    who: 'rob',
    talk: ['“These guys are famous. They’ve got money. Can they drive?”'],
    then: ['“Not since a wrestler caused a crash in 1985.”', 'Osunaarashi was the first pro from Egypt. He got caught driving in 2018, and he was out two months later.', '“So they take the train, in a robe, with their hair done.”', '“Look at your phone to see what he told them.”'],
    notes: 'Give people a second to read their phones. That one gets a laugh.'
  },
  {
    type: 'slide', layout: 'names', label: 'Normal ring names',
    title: 'Most ring names sound like a final boss',
    names: [
      { kj: '朝青龍', who: 'Morning Blue Dragon', name: 'Asashōryū' },
      { kj: '白鵬', who: 'White Mythical Bird', name: 'Hakuhō' },
      { kj: '照ノ富士', who: 'Shining Mount Fuji', name: 'Terunofuji' },
      { kj: '豊昇龍', who: 'Rising Dragon', name: 'Hōshōryū' }
    ],
    words: [['Shikona', 'a ring name'], ['Ryū', 'dragon'], ['Fuji', 'the mountain'], ['Nishiki', 'brocade, the fancy cloth. Aonishiki is a blue one.']],
    who: 'oscar',
    talk: ['Read the English ones like an anime announcer.', '“These are all real, and they all made yokozuna.”', 'Ask what somebody’s ring name would be.', 'Don’t say where they’re from. That’s a question later.'],
    notes: 'This sets up the fake name one.'
  },
  {
    type: 'slide', layout: 'names', label: 'Which name is fake',
    title: 'Which of these ring names did we make up?',
    twist: 'None of them. They’re all real.',
    names: [
      { kj: '電気燈', who: 'Electric Light', name: 'From when light bulbs were still exciting.' },
      { kj: '自動車', who: 'Automobile', name: 'His first name was Hayatarō. The “haya” means fast.' },
      { kj: '三毛猫', who: 'Calico Cat', name: 'His first name was Nakitarō. The “naki” means crying.' },
      { kj: '宇瑠寅', who: 'Ultra Tarō', name: 'This one’s recent. Yes, it sounds just like Ultraman Taro.' }
    ],
    words: [['Black Cat', 'His first name was Whitey, more or less.'], ['Hero', 'Just Hero.']],
    src: 'https://www.excite.co.jp/news/article/Shueishapn_20190524_108927/',
    phone: 'Ultra Tarō is the 133-pound guy. The head of his stable said he wanted him to go all out for three minutes, like Ultraman.',
    who: 'oscar',
    talk: ['“We made one of these up.” Keep a straight face.', 'Read all four like you believe in them.', '“This one doesn’t count for points.”'],
    then: ['“We lied. They’re all real.”', 'The first three are from around 1900, when light bulbs and cars were exciting.', '“There was also a Black Cat whose first name was basically Whitey.”', 'The guy who got caught driving? His name means Great Sandstorm.'],
    notes: 'Wait for most of the votes before you click. The bars fill in when the answer comes up.'
  },

  // Sumo and anime now
  {
    type: 'clip', label: 'JJK season 4',
    title: 'JJK is getting a sumo guy', line: 'Manga readers, keep it to yourselves.',
    img: ['img/jjk.jpg'], glyph: '呪', credit: 'Jujutsu Kaisen, TOHO animation',
    still: { img: ['img/jjk_ring.jpg'], title: 'They drew a real ring', line: 'Four of the bales stick out. That’s correct.' },
    yt: 'p8uEJBTwXoc', start: 20,
    words: [['Dohyō', 'the ring'], ['Tokudawara', 'the four bales that sit a little farther out'], ['Shikiri-sen', 'the two white lines you start behind']],
    src: 'https://www.japantimes.co.jp/sports/2018/09/09/sumo/sumo-101-ring',
    who: 'oscar',
    talk: ['“Manga readers, keep it to yourselves.”', 'That’s Miyo. He’s an old sorcerer who mostly just wants to wrestle. That’s Maki across from him.', '“It comes out in Japan in October 2027.”'],
    then: ['“Look at the ring. Four of the bales stick out, and they got that right.”', 'When sumo was outside, that’s where the rainwater drained.', '“If you’re about to go out, it gives you a few extra inches.”'],
    notes: 'Two pictures. Click for the second one when he starts talking about the ring.'
  },
  {
    type: 'rof', label: 'Q8: anime in the ring',
    statement: 'No yokozuna has ever walked into the ring wearing anime characters.',
    answer: 2, img: ['img/kisenosato_raoh.jpg'], credit: 'Coamix, NHK',
    fact: 'Kisenosato did it in 2017. His ceremonial apron had Raoh from Fist of the North Star on it, and the two wrestlers beside him wore Kenshiro and Toki. He picked the villain himself.',
    src: 'https://www.animenewsnetwork.com/interest/2017-04-30/sumo-champion-kisenosato-to-wear-fist-of-the-north-star-apron/.115290',
    phone: 'In 2026 the sumo association sold official Sanrio merch. Pompompurin wore the apron and Kuromi was the referee.',
    words: [['Keshō-mawashi', 'the fancy apron'], ['Dohyō-iri', 'the ring entrance']],
    who: 'oscar',
    talk: ['“Sumo’s really traditional. They wouldn’t do that.” Sell it.'],
    then: ['“2017. Fist of the North Star.”', '“He picked the villain himself.”', 'The paper strips on his rope covered most of Raoh, so people watching on TV could barely see him. You can see it in the photo.'],
    jump: 'After the answer: “He was a yokozuna. That’s the top guy, wearing that.”',
    notes: 'He wore it on opening day in May 2017.'
  },

  // Everybody else
  {
    type: 'rof', label: 'Q9: women',
    statement: 'Women can’t compete in sumo anywhere in the world.',
    answer: 2, img: ['img/mell.jpg'], credit: 'Mell Miranda',
    fact: 'They can’t compete in pro sumo in Japan. Amateur sumo has had women’s world championships since 2001. Our own Mell Miranda came home from the 2025 worlds with a team silver for the US.',
    src: 'https://oakcliff.advocatemag.com/2026/02/dallas-sumo-club/',
    phone: 'Mell’s first tournament was in February 2025. She had a world silver medal before the year was over.',
    who: 'rob',
    talk: ['Read it, then let people talk for a second.'],
    then: ['“Not in the pros. Everywhere else, yes.”', '“Mell trains with us, and she’s got a silver medal from the world championships.”', 'If Mell or anyone else who competes is here, get them to stand up. Lead the clapping.', 'The medal in the photo is a different one, from the US Sumo Federation.'],
    notes: 'If Mell’s doing the last move, this is her heads-up.'
  },
  {
    type: 'slide', layout: 'table', label: 'Pro and amateur',
    title: 'The sumo on TV and the sumo we do',
    cols: ['', 'Pro, in Japan', 'Amateur, everywhere else'],
    rows: [
      ['Who', 'Men only', 'Everybody'],
      ['Size', 'No weight classes', 'Five classes, plus an open one'],
      ['Living', 'In the stable, with your coach', 'At home, with your cat'],
      ['Season', 'Six tournaments, 15 days each', 'Usually one day, a bunch of matches'],
      ['Rules', 'Step out or touch down, you lose', 'Same']
    ],
    words: [['Basho', 'a pro tournament'], ['Featherweight', 'the new lightest class. Under 165 lb for men, under 132 lb for women.'], ['Openweight', 'anybody can enter, any size']],
    src: 'https://sumocup.com/international-sumo-federation',
    who: 'rob',
    talk: ['“The left side is what’s on TV. The right side is us.”', '“They live with their coach. We live with our cats.”', 'Featherweight is new. It starts at the 2027 worlds in Tokyo: under 165 for men, under 132 for women.', 'Do the last row last. “The rules? Same.”'],
    notes: 'Rick and Bubba (or Mell) are up next.'
  },
  {
    type: 'moves', round: 3, label: 'Live move 3', moves: MOVES,
    title: 'Same rules. One move left.',
    who: 'rob',
    talk: ['“Same rules. Here, we’ll prove it.”', '“You’ve seen two. There’s one left, so no vote.”'],
    then: ['Count them in: “Three, two, one!”', 'One more time.', 'Big hand. Don’t mention the real fight yet.'],
    notes: 'No vote. If Mell’s here, she’s practiced it, and she said yes ahead of time, she could do this one. After this Rick and Bubba rest until the phone match.'
  },
  {
    type: 'slide', layout: 'scene', label: 'Aonishiki',
    title: 'Aonishiki has the most anime backstory in sumo',
    img: ['img/aonishiki.jpg'], glyph: '新大',
    body: [
      'He’s from Ukraine. At 15 he met a Japanese wrestler named Arata at a junior tournament and they stayed in touch.',
      'Then the war started. He messaged Arata, and Arata’s family took him in.',
      'He won his first top-division title at 21 and has three now. His full ring name is Aonishiki Arata. He took his friend’s name.'
    ],
    words: [['Ozeki', 'his rank, second from the top'], ['14', 'tournaments it took him to get there, the fastest since 1958 for anyone who started at the bottom']],
    src: 'https://en.wikipedia.org/wiki/Aonishiki_Arata',
    who: 'oscar',
    talk: ['Tell it like you’re explaining a show. “So there’s this kid from Ukraine.”', '“The war starts. He messages the one guy he knows in Japan.”', '“Now he’s one of the best in the world, and he uses his friend’s name.”', 'Say how he did in his last tournament. Look it up that week.'],
    jump: 'After Oscar’s story: “It took him 14 tournaments to get to the second-highest rank. That’s nuts.”',
    notes: 'Check his results the week before. He went 7-8 in November with a bad left leg, then broke a bone in his right foot. He needs a winning record in January (the 10th to the 24th) or he loses ozeki. If that happens, change the rank on the phones. He already lost it once, in 2026, and won it right back.'
  },
  {
    type: 'rof', label: 'Q10: foreign yokozuna',
    statement: 'Most of the yokozuna promoted since 2000 weren’t born in Japan.',
    answer: 1, img: ['img/hoshoryu.jpg'],
    fact: 'Six out of eight, and all six are from Mongolia. The latest is Hōshōryū, who was promoted in 2025. His uncle was one too.',
    src: 'https://en.wikipedia.org/wiki/List_of_yokozuna',
    phone: 'The first yokozuna from outside Japan was Akebono, from Hawaii, in 1993. He’s the 6′8″ guy Mainoumi beat.',
    who: 'rob',
    talk: ['“Remember those four ring names? I didn’t say where they were from.”', 'Read it out loud.'],
    then: ['“Six out of eight, and all six are from Mongolia.”', '“Mongolia has its own wrestling, and they’re really good at it.”', 'The other two are Kisenosato and Onosato, both from Japan.', '“Your phone finally tells you who that giant was.”'],
    notes: 'Mongolia: Asashoryu, Hakuho, Harumafuji, Kakuryu, Terunofuji, Hoshoryu. Japan: Kisenosato and Onosato. If anyone new gets promoted before the con, change this and the 75 on the ranks slide.'
  },

  // The club
  {
    type: 'slide', layout: 'scene', flip: true, label: 'Dallas Sumo Club', logos: true, whole: true,
    title: 'And there’s a club in Dallas',
    img: ['img/club_team.jpg', CLUB.team], glyph: '天馬', credit: 'Dallas Sumo Club',
    body: [
      'We’re a nonprofit. We have international gold medalists and total beginners, and they practice together.',
      'We’re part of the United States Sumo Federation. More than 80 countries have one.'
    ],
    words: [['天馬部屋', 'Tenma-beya, our stable'], ['Dosukoi', 'what you yell']],
    who: 'both',
    talk: {
      rob: ['You go first. How did you end up in a sumo club?', 'Point out anybody in the photo who’s in the room.', '“We’ve got gold medalists and people on their first day, and they practice together.”'],
      oscar: ['You go second. How did you end up in a sumo club?', 'Did an anime have anything to do with it? Tell them which one.', '“You don’t have to be big.”']
    },
    notes: 'Let them talk. Click when they’re both done.'
  },
  {
    type: 'clip', label: 'Clip: our practice',
    title: 'This is us', line: PRACTICE.when, tall: true,
    file: 'clips/club.mp4', yt: 'HMOuQ4-NqJw', start: 0, end: 45, img: ['img/club_garden.jpg', CLUB.bout], glyph: '稽古', credit: 'Dallas Sumo Club',
    who: 'oscar',
    talk: ['“Here’s what it looks like.”'],
    then: ['Let it play. It’s about 20 seconds, with sound.', '“Any age can join. How young? Well...”'],
    notes: 'If the file won’t load, it plays the September 2025 practice from YouTube.'
  },
  {
    type: 'rof', label: 'Q11: crying babies',
    statement: 'In Japan, sumo wrestlers hold babies in the ring, and the first baby to cry wins.',
    answer: 1, img: ['img/nakizumo.jpg'], wide: true,
    fact: 'It’s a festival, and it’s about 400 years old. A good loud cry is supposed to scare off demons and keep the baby healthy. If nobody’s crying, they put on scary masks. If both babies go at once, the louder one wins.',
    src: 'https://en.wikipedia.org/wiki/Naki_Sumo_Crying_Baby_Festival',
    phone: 'The wrestlers yell “Naki! Naki!” at them, which means “Cry! Cry!” Some of the babies just laugh.',
    words: [['Naku ko wa sodatsu', 'an old saying: crying babies grow fastest'], ['Oni', 'a demon, like the masks']],
    who: 'rob',
    talk: ['“Last question. This is for all the points.” It isn’t, but say it.', 'Read it with a straight face.'],
    then: ['“It’s real, it’s about 400 years old, and the parents sign up for it.”', '“A loud cry scares off demons.”', '“If nobody’s crying, they get out the masks.”', 'In some towns it’s backwards, and the first one to cry loses.'],
    notes: 'The next click shows the winners.'
  },
  {
    skip: true, // take this line out to bring the shorts question back
    type: 'rof', label: 'Q11: under the belt',
    statement: 'To practice with us, you have to wear the belt with nothing underneath.',
    answer: 2, img: ['img/mell_and_hayden.jpg'], credit: 'Mell Miranda and Hayden Southall',
    fact: 'Shorts are fine. Mell and Hayden both have them on here. In pro sumo there’s nothing under there, so that part of the rumor is true.',
    notes: 'Everybody wonders and nobody asks. Say it with a straight face.'
  },

  {
    type: 'podium', label: 'Winners',
    who: 'oscar',
    talk: ['Read third place first, then second, then first.', 'Get each one to stand up. Everybody claps.', '“White’s a win, black’s a loss. Ties go to whoever was faster.”', '“Everybody else, your rank’s on your phone.”'],
    notes: 'If it says it’s counting, give it a few seconds.'
  },
  {
    type: 'match', label: 'Phone match',
    title: 'Pick a side', a: 'Rick', b: 'Bubba', end: 'Now let’s see the real one',
    who: 'both',
    talk: {
      rob: ['You’re in Rick’s corner. Get people to pick him.', '“Two thumbs. Tap as fast as you can.”', 'Count it down with Oscar: “Three, two, one!”'],
      oscar: ['You’re in Bubba’s corner. Get people to pick him.', '“It’s an average, so a bigger side doesn’t just win.”', 'Count it down with Rob: “Three, two, one!”']
    },
    then: {
      rob: ['Yell for Rick the whole time.', 'Then: “Okay, phones down. Now the real one.”', 'Bring Rick in. Let them do the salt and the staring.', 'After it’s over: “Which move was that?” Let the crowd answer.'],
      oscar: ['Yell for Bubba the whole time.', 'Bring Bubba in.', 'Call the match like an anime fight.', 'Let people cheer before the next slide.']
    },
    notes: 'Give everyone a few seconds to pick a side, then start it on their countdown. It ends by itself. If the Wi-Fi is bad, push for them on the projector laptop: A key for Rick, L key for Bubba. The real fight happens right after, on this screen. Don’t click ahead until the cheering dies down.'
  },
  {
    type: 'slide', layout: 'event', label: 'Rollertown',
    title: 'Want to see 315 more of those?',
    name: 'Rollertown Showdown',
    body: ['East vs. West, with wrestlers from all over the world. The pros take 15 days to fight 15 matches. Here they do all 15 in one day.'],
    src: 'https://www.dallassumoclub.org/rollertown',
    who: 'oscar',
    talk: ['Go while they’re still cheering. “Want to see 315 more of those?”'],
    then: ['“Saturday, April 24th, in Frisco. Friday’s free.”', '“The pros take 15 days to do 15 matches. We do all 15 in one day.”', 'One show called it “the best party disguised as a sumo tournament.”', '“Who’s coming?”'],
    notes: 'The poster comes in with a drum hit, so give it a second. Then click for the date and QR code. It’s from Grand Sumo Breakdown, if anybody asks about the quote.'
  },
  {
    type: 'cta', label: 'Come train, Q&A',
    who: 'both',
    talk: {
      rob: ['“Saturdays, 10:30. Your first practice is free.”', '“We’ve got a belt you can borrow.”', 'Take questions. You’ve got the pro sumo ones.'],
      oscar: ['“The list of sumo anime is on your phone.”', 'Take questions. You’ve got the anime ones.', 'Thank Rick, Bubba and Cynthia.']
    },
    notes: 'Leave this up for questions. The club usually skips practice on event weekends, so check Instagram before anybody says “this Saturday.”'
  }
];
