/* Omar's Learning (Grade 3 · PYP): the questions for every subject. Each topic either makes new questions
   (maths, pilot maths, Arabic letters) or has a bank. A question: {q, o:[options], a: index of the right one,
   x: why, say: text read aloud (spelling), sub: a finer skill}. */
(function () {
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const sh = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // a multiple-choice question from the right answer and some wrong ones (duplicates removed)
  function mc(q, right, wrong, x, extra) {
    const seen = new Set([String(right)]), w = [];
    wrong.forEach(v => { const k = String(v); if (!seen.has(k) && w.length < 3 && !(typeof v === 'number' && v < 0)) { seen.add(k); w.push(v); } });
    let n = 1; while (w.length < 3 && typeof right === 'number') { const v = right + n * (n % 2 ? 1 : -1) * (Math.abs(right) > 20 ? 10 : 1); n++; if (v >= 0 && !seen.has(String(v))) { seen.add(String(v)); w.push(v); } }
    const o = sh([right].concat(w)); return Object.assign({ q, o: o.map(String), a: o.indexOf(right), x }, extra || {});
  }
  const near = (n, s) => [n + s, n - s, n + 2 * s, n - 1, n + 1, n + 10, n - 10];
  // from a bank entry [question, right, wrong1, wrong2, wrong3, why]
  const fromBank = e => mc(e[0], e[1], e.slice(2, 5), e[5] || ('The answer is ' + e[1] + '.'));
  const bank = list => () => fromBank(list[Math.floor(Math.random() * list.length)]);

  /* ---------------- Maths ---------------- */
  const M = {
    add: () => { const a = R(120, 680), b = R(105, 299); return mc(`${a} + ${b} = ?`, a + b, near(a + b, 10).concat([a + b + 100]), `Add the ones, then the tens, then the hundreds: ${a} + ${b} = ${a + b}.`); },
    sub: () => { const a = R(300, 950), b = R(105, a - 50); return mc(`${a} − ${b} = ?`, a - b, near(a - b, 10).concat([a - b + 100]), `Take away the hundreds, then the tens, then the ones: ${a} − ${b} = ${a - b}. Check: ${a - b} + ${b} = ${a}.`); },
    tables: () => { const a = R(2, 10), b = R(2, 12); return mc(`${a} × ${b} = ?`, a * b, [a * (b + 1), a * (b - 1), a * b + a, (a + 1) * b, a * b + 2], `${a} × ${b} = ${a * b}. Count in ${a}s ${b} times.`); },
    divide: () => { const a = R(2, 10), b = R(2, 10); return mc(`${a * b} ÷ ${a} = ?`, b, [b + 1, b - 1, a, b + 2], `${a} × ${b} = ${a * b}, so ${a * b} ÷ ${a} = ${b}.`); },
    place: () => { const n = R(101, 999), p = R(0, 2), nm = ['ones', 'tens', 'hundreds'][p], d = Math.floor(n / Math.pow(10, p)) % 10; const v = d * Math.pow(10, p);
      return Math.random() < .5 ? mc(`What is the value of the ${nm} digit in ${n}?`, v, [d, v * 10, Math.max(1, v / 10), d * 100 === v ? d * 10 : d * 100], `In ${n} the ${nm} digit is ${d}, so it is worth ${v}.`)
        : mc(`What is ${n} rounded to the nearest 10?`, Math.round(n / 10) * 10, [Math.floor(n / 10) * 10 === Math.round(n / 10) * 10 ? Math.ceil(n / 10) * 10 : Math.floor(n / 10) * 10, Math.round(n / 100) * 100, n + 10], `Look at the ones digit: 5 or more rounds up, 4 or less rounds down.`); },
    fractions: () => { const d = [2, 3, 4, 5, 10][R(0, 4)], n = d * R(2, 10), nm = { 2: 'a half', 3: 'a third', 4: 'a quarter', 5: 'a fifth', 10: 'a tenth' }[d];
      return mc(`What is ${nm} of ${n}?`, n / d, [n / d + 1, n / d - 1, n - n / d, d], `To find ${nm}, divide by ${d}: ${n} ÷ ${d} = ${n / d}.`); },
    time: () => { const h = R(1, 11), m = [0, 15, 30, 45][R(0, 3)], add = [15, 30, 45, 60][R(0, 3)], t = h * 60 + m + add, fmt = x => Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0');
      return mc(`A flight leaves at ${fmt(h * 60 + m)}. It lands ${add} minutes later. What time does it land?`, fmt(t), [fmt(t + 15), fmt(t - 15), fmt(h * 60 + m + add + 60)], `${fmt(h * 60 + m)} + ${add} minutes = ${fmt(t)}.`); },
    money: () => { const p = R(3, 45), pay = p < 10 ? 10 : p < 20 ? 20 : p < 50 ? 50 : 100; return mc(`A toy plane costs ${p} AED. You pay with ${pay} AED. How much change do you get?`, pay - p, [pay - p + 1, pay - p - 1, p, pay - p + 10], `${pay} − ${p} = ${pay - p} AED.`); },
    measure: () => { const k = R(0, 3);
      if (k === 0) { const m = R(1, 9); return mc(`How many centimetres are in ${m} metres?`, m * 100, [m * 10, m * 1000, m], `1 metre = 100 cm, so ${m} m = ${m * 100} cm.`); }
      if (k === 1) { const g = R(1, 9); return mc(`How many grams are in ${g} kilograms?`, g * 1000, [g * 100, g * 10, g], `1 kg = 1000 g, so ${g} kg = ${g * 1000} g.`); }
      if (k === 2) { const a = R(2, 9), b = R(2, 9); return mc(`A rectangle is ${a} cm long and ${b} cm wide. What is its perimeter?`, 2 * (a + b), [a + b, a * b, 2 * a + b], `Perimeter = all the way round: ${a} + ${b} + ${a} + ${b} = ${2 * (a + b)} cm.`); }
      const l = R(2, 9), w = R(2, 6); return mc(`How many squares are in a rectangle ${l} squares long and ${w} squares wide?`, l * w, [l + w, 2 * (l + w), l * w + l], `Area = rows × columns: ${l} × ${w} = ${l * w} squares.`); },
    words: () => { const k = R(0, 3);
      if (k === 0) { const r = R(3, 9), c = R(4, 9); return mc(`A plane has ${r} rows with ${c} seats in each row. How many seats are there?`, r * c, [r + c, r * c + c, r * (c - 1)], `${r} rows × ${c} seats = ${r * c} seats.`); }
      if (k === 1) { const a = R(120, 400), b = R(40, 150); return mc(`${a} passengers are on a plane. ${b} get off in Dubai. How many are still on the plane?`, a - b, [a + b, a - b + 10, a - b - 10], `${a} − ${b} = ${a - b}.`); }
      if (k === 2) { const n = R(3, 8), s = R(4, 9); return mc(`${n * s} suitcases are shared equally between ${n} trolleys. How many on each trolley?`, s, [s + 1, s - 1, n], `${n * s} ÷ ${n} = ${s}.`); }
      const a = R(150, 450), b = R(100, 300); return mc(`On Monday ${a} people flew. On Tuesday ${b} more people flew than on Monday. How many flew on Tuesday?`, a + b, [a, b, a + b + 100], `"More than" means add: ${a} + ${b} = ${a + b}.`); }
  };
  /* ---------------- English ---------------- */
  const GRAM = [
    ['Which word is a noun? "The pilot flew the plane."', 'pilot', 'flew', 'the', 'quickly', 'A noun is a person, place or thing: pilot.'],
    ['Which word is a verb? "The children jumped in the pool."', 'jumped', 'children', 'pool', 'the', 'A verb is a doing word: jumped.'],
    ['Which word is an adjective? "The tall tower was bright."', 'tall', 'tower', 'was', 'the', 'An adjective describes a noun: tall (also bright).'],
    ['Which word is an adverb? "She spoke softly."', 'softly', 'she', 'spoke', 'the', 'An adverb tells us how: softly. Many adverbs end in -ly.'],
    ['Which word is a proper noun?', 'Dubai', 'city', 'airport', 'plane', 'Proper nouns are names and start with a capital letter: Dubai.'],
    ['Which is a plural noun?', 'planes', 'plane', 'planed', 'planing', 'Plural means more than one: planes.'],
    ['What is the plural of "child"?', 'children', 'childs', 'childes', 'childen', '"Child" has a special plural: children.'],
    ['What is the plural of "box"?', 'boxes', 'boxs', 'boxen', 'boxies', 'Words ending in x add -es: boxes.'],
    ['What is the plural of "baby"?', 'babies', 'babys', 'babyes', 'babis', 'Consonant + y: change y to i and add -es: babies.'],
    ['Which word is a pronoun? "Omar said he was hungry."', 'he', 'Omar', 'said', 'hungry', 'A pronoun takes the place of a noun: he.'],
    ['Choose the conjunction: "I wanted to play ___ it was raining."', 'but', 'and', 'so', 'or', '"But" joins two ideas that are different.'],
    ['Choose the conjunction: "I was tired ___ I went to bed."', 'so', 'but', 'or', 'because', '"So" shows what happened next because of the first idea.'],
    ['Which word is an adjective? "We ate a delicious lunch."', 'delicious', 'ate', 'lunch', 'we', '"Delicious" describes the lunch.'],
    ['Which word is a preposition? "The cat sat under the table."', 'under', 'cat', 'sat', 'table', 'A preposition says where: under.'],
    ['"The dog wagged ___ tail." Which word fits?', 'its', "it's", 'it', 'is', '"Its" means belonging to it. "It\'s" means it is.'],
    ['Which word is a verb?', 'swim', 'happy', 'blue', 'table', 'Swim is a doing word.'],
    ['Pick the noun: "A loud thunderstorm scared the birds."', 'thunderstorm', 'loud', 'scared', 'a', 'A thunderstorm is a thing: a noun.'],
    ['Which word is an adverb of time?', 'yesterday', 'slowly', 'happy', 'under', 'Yesterday tells us when.'],
    ['Which sentence uses "an" correctly?', 'I ate an apple.', 'I ate an banana.', 'I saw an dog.', 'She has an cat.', 'Use "an" before a vowel sound: an apple.'],
    ['What is the collective noun? "A ___ of birds."', 'flock', 'herd', 'pack', 'school', 'A group of birds is a flock.']
  ];
  const PUNC = [
    ['Which sentence is punctuated correctly?', 'Where is my bag?', 'where is my bag?', 'Where is my bag.', 'Where is my bag', 'A question starts with a capital letter and ends with a question mark.'],
    ['Which sentence is punctuated correctly?', 'We flew to London on Monday.', 'we flew to London on Monday.', 'We flew to london on monday.', 'We flew to London on Monday', 'Capital letters for the start, places and days, and a full stop at the end.'],
    ['Which needs an exclamation mark?', 'What a huge plane', 'The plane is white', 'Where is the plane', 'I like planes', '"What a huge plane!" shows surprise.'],
    ['Where do the commas go? "I packed socks shirts and a hat."', 'I packed socks, shirts and a hat.', 'I packed, socks shirts and a hat.', 'I packed socks shirts, and, a hat.', 'I, packed socks shirts and a hat.', 'Commas separate things in a list.'],
    ['Which shows the right speech marks?', '"Fasten your seatbelts," said the pilot.', 'Fasten your seatbelts, "said the pilot."', '"Fasten your seatbelts, said the pilot."', 'Fasten "your seatbelts," said the pilot.', 'Speech marks go around the words that are spoken.'],
    ['Which word needs a capital letter? "my friend sami lives in sharjah."', 'all of: my, sami, sharjah', 'only friend', 'only lives', 'none of them', 'The first word, names and places need capitals: My, Sami, Sharjah.'],
    ['Which is the correct short form of "do not"?', "don't", "do'nt", 'dont', "d'ont", 'The apostrophe goes where the letter o is missing: don\'t.'],
    ['Which is the correct short form of "I am"?', "I'm", "Im'", 'Im', "I'am", 'I am → I\'m (the a is missing).'],
    ['"The pilot\'s hat" means…', 'the hat belongs to the pilot', 'there are many pilots', 'the pilot is a hat', 'the pilot has many hats', 'An apostrophe + s shows something belongs to someone.'],
    ['Which sentence is a command?', 'Close the door.', 'The door is closed.', 'Is the door closed?', 'What a big door!', 'A command tells someone to do something.'],
    ['Which is a question?', 'Can we go to the park?', 'We can go to the park.', 'Go to the park.', 'What a lovely park!', 'A question asks something and ends with ?'],
    ['Which sentence has the right ending?', 'The runway is very long.', 'The runway is very long?', 'The runway is very long,', 'the runway is very long', 'A statement ends with a full stop.']
  ];
  const TENSE = [
    ['Past tense of "walk":', 'walked', 'walks', 'walking', 'walken', 'Most verbs add -ed for the past.'],
    ['Past tense of "run":', 'ran', 'runned', 'runs', 'running', '"Run" is irregular: ran.'],
    ['Past tense of "fly":', 'flew', 'flied', 'flown', 'flys', '"Fly" is irregular: flew.'],
    ['Past tense of "go":', 'went', 'goed', 'gone', 'goes', '"Go" is irregular: went.'],
    ['Past tense of "eat":', 'ate', 'eated', 'eaten', 'eats', '"Eat" is irregular: ate.'],
    ['Past tense of "see":', 'saw', 'seed', 'seen', 'sees', '"See" is irregular: saw.'],
    ['Past tense of "write":', 'wrote', 'writed', 'written', 'writes', '"Write" is irregular: wrote.'],
    ['Past tense of "swim":', 'swam', 'swimmed', 'swum', 'swims', '"Swim" is irregular: swam.'],
    ['Choose the right word: "Yesterday I ___ to school."', 'went', 'go', 'going', 'will go', '"Yesterday" means the past: went.'],
    ['Choose the right word: "Tomorrow we ___ to the beach."', 'will go', 'went', 'gone', 'goed', '"Tomorrow" means the future: will go.'],
    ['Choose the right word: "They ___ playing football now."', 'are', 'is', 'was', 'be', '"They" goes with "are".'],
    ['Choose the right word: "She ___ a book every night."', 'reads', 'read', 'reading', 'readed', 'Every night (a habit) uses the present: reads.'],
    ['Past tense of "catch":', 'caught', 'catched', 'catches', 'cought', '"Catch" is irregular: caught.'],
    ['Past tense of "take":', 'took', 'taked', 'taken', 'takes', '"Take" is irregular: took.']
  ];
  const VOCAB = [
    ['A word that means the same as "big":', 'large', 'tiny', 'slow', 'cold', 'Big and large mean the same (synonyms).'],
    ['A word that means the same as "happy":', 'glad', 'sad', 'angry', 'tired', 'Happy and glad are synonyms.'],
    ['A word that means the same as "fast":', 'quick', 'slow', 'heavy', 'quiet', 'Fast and quick are synonyms.'],
    ['A word that means the same as "begin":', 'start', 'finish', 'stop', 'leave', 'Begin and start are synonyms.'],
    ['The opposite of "hot":', 'cold', 'warm', 'sunny', 'boiling', 'Hot and cold are opposites (antonyms).'],
    ['The opposite of "early":', 'late', 'soon', 'first', 'fast', 'Early and late are opposites.'],
    ['The opposite of "take off" (a plane):', 'land', 'fly', 'climb', 'turn', 'A plane takes off and then lands.'],
    ['The opposite of "full":', 'empty', 'heavy', 'open', 'big', 'Full and empty are opposites.'],
    ['What does "enormous" mean?', 'very big', 'very small', 'very fast', 'very old', 'Enormous means huge.'],
    ['What does "exhausted" mean?', 'very tired', 'very happy', 'very hungry', 'very cold', 'Exhausted means really tired.'],
    ['What does "brave" mean?', 'not afraid', 'very shy', 'very kind', 'very loud', 'Brave means you face things even when they are scary.'],
    ['Add a prefix to make the opposite of "happy":', 'unhappy', 'dishappy', 'rehappy', 'mishappy', 'The prefix un- means not.'],
    ['What does "re" mean in "rewrite"?', 'again', 'not', 'before', 'under', 'Re- means again: write again.'],
    ['Which word means a person who flies a plane?', 'pilot', 'passenger', 'engineer', 'chef', 'A pilot flies the plane.'],
    ['Which word rhymes with "flight"?', 'kite', 'flat', 'fly', 'float', 'Flight and kite both end with the "-ite" sound.'],
    ['A word that means the same as "shout":', 'yell', 'whisper', 'sing', 'hum', 'Shout and yell are synonyms.']
  ];
  const READ = [
    { p: 'Sara went to the airport with her dad. They arrived two hours early because the queue at check-in was long. While they waited at the gate, Sara watched the planes through the big window. A red and white plane took off, and she waved. When it was time to board, Sara showed her boarding pass and found seat 14A, next to the window.',
      q: [['Why did Sara and her dad arrive early?', 'The check-in queue was long', 'They wanted to eat', 'Their flight was cancelled', 'Sara was scared', 'The text says the queue at check-in was long.'],
        ['What did Sara do while she waited?', 'Watched the planes', 'Read a book', 'Slept', 'Played a game', 'She watched the planes through the big window.'],
        ['What colour was the plane that took off?', 'Red and white', 'Blue', 'Green and yellow', 'Black', 'A red and white plane took off.'],
        ['Where was seat 14A?', 'Next to the window', 'Next to the door', 'At the back', 'In the cockpit', 'She found seat 14A next to the window.']] },
    { p: 'Camels are perfect for the desert. They can walk for days without drinking water. Their wide feet stop them sinking into the sand, and long eyelashes keep the sand out of their eyes. The hump on a camel\'s back stores fat, not water. When food is hard to find, the camel uses the fat for energy.',
      q: [['What does a camel\'s hump store?', 'Fat', 'Water', 'Sand', 'Milk', 'The text says the hump stores fat, not water.'],
        ['Why do camels have wide feet?', 'So they do not sink into the sand', 'To run faster', 'To swim', 'To climb trees', 'Wide feet stop them sinking into the sand.'],
        ['What do the long eyelashes do?', 'Keep sand out of their eyes', 'Help them see at night', 'Keep them warm', 'Help them smell', 'They keep the sand out of their eyes.'],
        ['What is this text mainly about?', 'How camels survive in the desert', 'How to ride a camel', 'Camel races', 'Desert weather', 'Every sentence explains how camels cope in the desert.']] },
    { p: 'Omar planted a bean seed in a pot of soil. He watered it every morning and put the pot on a sunny windowsill. After five days, a small green shoot pushed up through the soil. A week later, the plant had two leaves. Omar measured it with a ruler: it was 6 centimetres tall. He drew a picture in his science book.',
      q: [['Where did Omar put the pot?', 'On a sunny windowsill', 'In a dark cupboard', 'In the fridge', 'Under his bed', 'He put it on a sunny windowsill.'],
        ['When did the shoot appear?', 'After five days', 'After one day', 'After a month', 'It never grew', 'After five days a shoot appeared.'],
        ['How tall was the plant when he measured it?', '6 centimetres', '6 metres', '2 centimetres', '14 centimetres', 'It was 6 centimetres tall.'],
        ['What do plants need to grow, from this story?', 'Water, soil and sunlight', 'Only darkness', 'Sweets', 'Nothing at all', 'Omar gave it soil, water every morning and sunlight.']] },
    { p: 'The school trip to the museum started at nine o\'clock. First, the class saw old aeroplanes made of wood and cloth. Next, they sat inside a flight simulator that shook like a real plane. After lunch, a guide told them how the first flight lasted only twelve seconds. Everyone agreed the simulator was the best part.',
      q: [['What time did the trip start?', 'Nine o\'clock', 'Twelve o\'clock', 'Ten o\'clock', 'After lunch', 'It started at nine o\'clock.'],
        ['What were the old aeroplanes made of?', 'Wood and cloth', 'Metal and glass', 'Plastic', 'Paper', 'They were made of wood and cloth.'],
        ['How long did the first flight last?', 'Twelve seconds', 'Twelve minutes', 'Two hours', 'One day', 'The first flight lasted only twelve seconds.'],
        ['What was the best part of the trip?', 'The flight simulator', 'Lunch', 'The bus ride', 'The gift shop', 'Everyone agreed the simulator was the best part.']] }
  ];
  const readQ = () => { const P = READ[Math.floor(Math.random() * READ.length)], e = P.q[Math.floor(Math.random() * P.q.length)]; return Object.assign(fromBank(e), { passage: P.p, think: 12 }); };
  /* ---------------- Spelling (Year 3/4 words, read aloud) ---------------- */
  const SPELL = [
    ['because', 'I stayed inside because it was raining.'], ['friend', 'My friend sits next to me.'], ['answer', 'Write the answer in your book.'], ['early', 'We woke up early for the flight.'],
    ['different', 'Every plane is a different colour.'], ['favourite', 'Maths is my favourite subject.'], ['heard', 'I heard the engines start.'], ['island', 'We flew over an island.'],
    ['learn', 'I want to learn to fly.'], ['minute', 'Wait one minute, please.'], ['probably', 'It will probably rain later.'], ['remember', 'Remember your passport.'],
    ['sentence', 'Write a sentence about planes.'], ['special', 'Today is a special day.'], ['straight', 'Walk straight to the gate.'], ['surprise', 'The party was a surprise.'],
    ['thought', 'I thought it was Tuesday.'], ['through', 'We walked through the tunnel.'], ['weight', 'Check the weight of your bag.'], ['address', 'Write your address on the label.'],
    ['busy', 'The airport is busy today.'], ['calendar', 'Look at the calendar.'], ['caught', 'He caught the ball.'], ['centre', 'Meet me in the centre.'],
    ['century', 'A century is one hundred years.'], ['decide', 'You can decide where we go.'], ['describe', 'Describe the view from the window.'], ['enough', 'Is there enough water?'],
    ['exercise', 'Exercise keeps you healthy.'], ['experience', 'Flying was a great experience.'], ['february', 'My birthday is in February.'], ['guard', 'The guard checked our tickets.'],
    ['guide', 'The guide showed us the cockpit.'], ['height', 'The plane climbed to a great height.'], ['important', 'It is important to listen.'], ['interest', 'I have an interest in planes.'],
    ['knowledge', 'Reading gives you knowledge.'], ['library', 'I borrowed a book from the library.'], ['material', 'What material is the wing made of?'], ['naughty', 'The kitten was naughty.'],
    ['notice', 'Did you notice the clouds?'], ['often', 'We often visit Grandma.'], ['opposite', 'Hot is the opposite of cold.'], ['ordinary', 'It was an ordinary day.'],
    ['particular', 'This particular plane is very old.'], ['peculiar', 'That is a peculiar noise.'], ['popular', 'Football is popular here.'], ['position', 'Put the pieces in position.'],
    ['possible', 'Is it possible to fly to the moon?'], ['promise', 'I promise to tidy my room.'], ['quarter', 'Eat a quarter of the pizza.'], ['question', 'Ask a good question.'],
    ['recent', 'This is a recent photo.'], ['regular', 'Brush your teeth at regular times.'], ['strength', 'Lifting needs strength.'], ['suppose', 'I suppose you are right.'],
    ['therefore', 'It was late, therefore we left.'], ['though', 'It was sunny, though cold.'], ['various', 'There are various kinds of planes.'], ['pilot', 'The pilot waved from the cockpit.'],
    ['runway', 'The plane raced along the runway.'], ['airport', 'We drove to the airport.'], ['passenger', 'Every passenger needs a ticket.'], ['luggage', 'Put your luggage on the belt.']
  ];
  // believable wrong spellings
  function misspell(w) {
    const out = new Set(), sw = [['ie', 'ei'], ['ei', 'ie'], ['ou', 'ow'], ['ough', 'uff'], ['ght', 'te'], ['ss', 's'], ['ll', 'l'], ['tt', 't'], ['rr', 'r'], ['c', 'k'], ['ph', 'f'], ['ture', 'cher'], ['tion', 'shun'], ['ea', 'ee'], ['ai', 'ay'], ['our', 'or'], ['er', 'a'], ['ible', 'able'], ['y', 'i'], ['e', ''], ['u', 'oo'], ['gu', 'g'], ['kn', 'n'], ['w', 'wh']];
    sh(sw).forEach(([a, b]) => { if (out.size < 6 && w.includes(a)) out.add(w.replace(a, b)); });
    for (let i = 1; out.size < 6 && i < w.length - 1; i++) { const d = w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2); if (d !== w) out.add(d); }
    out.delete(w); return [...out].filter(x => x.length > 2);
  }
  const spellQ = () => { const [w, s] = SPELL[Math.floor(Math.random() * SPELL.length)], bad = sh(misspell(w));
    return Object.assign(mc('Listen, then choose the right spelling.', w, bad, `"${w}" (${s})`), { say: w + '. ' + s + ' ' + w + '.', think: 6, sentence: s.replace(new RegExp(w, 'i'), '_____') }); };
  /* ---------------- Science / Unit of Inquiry ---------------- */
  const SCI = {
    plants: [['What do plants need to make their own food?', 'Sunlight, water and air', 'Only soil', 'Darkness', 'Sugar and salt', 'Plants use sunlight, water and air (carbon dioxide) to make food.'],
      ['Which part of a plant takes in water from the soil?', 'Roots', 'Petals', 'Leaves', 'Flowers', 'Roots take in water and hold the plant in the ground.'],
      ['Which part carries water up the plant?', 'Stem', 'Root hair', 'Seed', 'Petal', 'The stem carries water from the roots to the leaves.'],
      ['What is the job of a flower?', 'To make seeds', 'To take in water', 'To hold the plant up', 'To make soil', 'Flowers make seeds so new plants can grow.'],
      ['Which insect helps flowers by carrying pollen?', 'Bee', 'Ant', 'Spider', 'Fly', 'Bees carry pollen from flower to flower.'],
      ['What grows from a seed first?', 'A root', 'A flower', 'A fruit', 'A leaf', 'The first thing out of a seed is a tiny root.'],
      ['Where does a plant make most of its food?', 'In its leaves', 'In its roots', 'In its seeds', 'In the soil', 'Leaves catch sunlight to make food.'],
      ['How are seeds spread by the wind?', 'Light seeds with wings or fluff float away', 'Animals eat them', 'They roll down hills', 'People plant all of them', 'Dandelion and sycamore seeds float on the wind.'],
      ['A plant kept in a dark cupboard will…', 'turn yellow and weak', 'grow faster', 'turn blue', 'grow flowers', 'Without light a plant cannot make food.'],
      ['Which of these is a seed?', 'A bean', 'A leaf', 'A petal', 'A stem', 'A bean is a seed.']],
    animals: [['Which animal is a mammal?', 'Camel', 'Eagle', 'Shark', 'Lizard', 'Mammals have fur or hair and feed their babies milk.'],
      ['Which animal is a reptile?', 'Lizard', 'Frog', 'Dolphin', 'Owl', 'Reptiles have dry, scaly skin: lizards, snakes, turtles.'],
      ['Which animal is an amphibian?', 'Frog', 'Snake', 'Penguin', 'Bat', 'Amphibians live on land and in water: frogs.'],
      ['What do we call an animal that eats only plants?', 'Herbivore', 'Carnivore', 'Omnivore', 'Predator', 'Herbivores eat plants: cows, camels, rabbits.'],
      ['What do we call an animal that eats only meat?', 'Carnivore', 'Herbivore', 'Omnivore', 'Insect', 'Carnivores eat meat: lions, sharks.'],
      ['Humans eat plants and meat. We are…', 'omnivores', 'herbivores', 'carnivores', 'reptiles', 'Omnivores eat both.'],
      ['Which animal has a skeleton on the outside?', 'Beetle', 'Cat', 'Fish', 'Horse', 'Insects have an exoskeleton.'],
      ['How many legs does an insect have?', '6', '8', '4', '10', 'All insects have 6 legs. Spiders have 8.'],
      ['Where does a polar bear live?', 'The Arctic', 'The desert', 'The rainforest', 'The ocean floor', 'Polar bears live in the icy Arctic.'],
      ['Why do some animals have camouflage?', 'To hide from predators or prey', 'To look pretty', 'To keep warm', 'To swim faster', 'Camouflage helps them blend in.'],
      ['A caterpillar turns into a…', 'butterfly', 'beetle', 'spider', 'bird', 'Caterpillar → chrysalis → butterfly.'],
      ['Fish breathe using their…', 'gills', 'lungs', 'fins', 'scales', 'Gills take oxygen from water.']],
    body: [['Which organ pumps blood around the body?', 'Heart', 'Brain', 'Stomach', 'Lungs', 'The heart is a muscle that pumps blood.'],
      ['Which organ helps us breathe?', 'Lungs', 'Heart', 'Liver', 'Kidneys', 'Our lungs take in oxygen.'],
      ['What protects the brain?', 'The skull', 'The ribs', 'The spine', 'The muscles', 'The skull is a bony helmet for the brain.'],
      ['What do bones and muscles help us do?', 'Move and stand up', 'See and hear', 'Taste food', 'Sleep', 'Muscles pull on bones to move us.'],
      ['Which food group gives us energy?', 'Carbohydrates (bread, rice)', 'Water', 'Salt', 'Vitamins only', 'Carbohydrates are energy foods.'],
      ['Which food helps build strong muscles?', 'Protein (eggs, fish, beans)', 'Sweets', 'Fizzy drinks', 'Crisps', 'Protein helps the body grow and repair.'],
      ['Why should we wash our hands?', 'To remove germs', 'To make them grow', 'To change their colour', 'To keep them warm', 'Washing hands removes germs that make us ill.'],
      ['Which sense do we use our nose for?', 'Smell', 'Taste', 'Touch', 'Sight', 'We smell with our nose.'],
      ['How many senses do we have?', '5', '3', '7', '10', 'Sight, hearing, smell, taste and touch.'],
      ['What does exercise do for your heart?', 'Makes it stronger', 'Makes it smaller', 'Stops it', 'Makes it cold', 'Exercise makes the heart muscle stronger.']],
    materials: [['Which material is magnetic?', 'Iron', 'Wood', 'Plastic', 'Glass', 'Iron and steel are attracted to magnets.'],
      ['Which material is transparent (see-through)?', 'Glass', 'Wood', 'Metal', 'Brick', 'You can see through glass.'],
      ['Which material is best for a raincoat?', 'Plastic (waterproof)', 'Paper', 'Cotton wool', 'Sponge', 'A raincoat must be waterproof.'],
      ['Which material is flexible (bends)?', 'Rubber', 'Stone', 'Glass', 'Brick', 'Rubber bends without breaking.'],
      ['What happens to ice when it gets warm?', 'It melts into water', 'It turns into wood', 'It gets harder', 'Nothing', 'Heat melts ice into water.'],
      ['What is water when it is a gas?', 'Water vapour (steam)', 'Ice', 'Rain', 'Snow', 'Water boils into water vapour.'],
      ['Which of these is a solid?', 'A rock', 'Milk', 'Steam', 'Juice', 'Solids keep their shape.'],
      ['Which of these is a liquid?', 'Juice', 'A brick', 'A coin', 'Air', 'Liquids flow and take the shape of their container.'],
      ['Why are planes made of aluminium?', 'It is strong and light', 'It is soft', 'It is see-through', 'It is heavy', 'Aluminium is strong but light, so planes can fly.'],
      ['Which material is natural?', 'Wool', 'Plastic', 'Nylon', 'Glass', 'Wool comes from sheep.']],
    forces: [['What force pulls things down to the ground?', 'Gravity', 'Magnetism', 'Friction', 'Lift', 'Gravity pulls everything towards the Earth.'],
      ['What force slows things down when they rub?', 'Friction', 'Gravity', 'Lift', 'Thrust', 'Friction happens when surfaces rub together.'],
      ['Which surface has the most friction?', 'A rough carpet', 'Smooth ice', 'A wet slide', 'Polished glass', 'Rough surfaces grip more.'],
      ['A magnet has two ends called…', 'north and south poles', 'up and down', 'hot and cold', 'left and right', 'Magnets have a north pole and a south pole.'],
      ['Two north poles of magnets will…', 'push apart (repel)', 'stick together', 'melt', 'nothing', 'Like poles repel, opposite poles attract.'],
      ['Which force lifts a plane into the air?', 'Lift', 'Gravity', 'Drag', 'Friction', 'The wings make lift.'],
      ['Which force pushes a plane forwards?', 'Thrust', 'Drag', 'Weight', 'Lift', 'The engines make thrust.'],
      ['Air pushing against a moving plane is called…', 'drag', 'lift', 'thrust', 'gravity', 'Drag is air resistance.'],
      ['A push or a pull is called a…', 'force', 'magnet', 'machine', 'material', 'A force is a push or a pull.'],
      ['Why does a parachute fall slowly?', 'Air resistance pushes up on it', 'It has no weight', 'Gravity stops', 'It is magnetic', 'The big canopy catches lots of air.']],
    light: [['What do we need to see things?', 'Light', 'Sound', 'Wind', 'Water', 'Our eyes need light.'],
      ['How is a shadow made?', 'Something blocks the light', 'Light bends round a corner', 'Sound bounces', 'The sun goes out', 'A shadow forms where light is blocked.'],
      ['When is your shadow shortest?', 'At midday', 'In the early morning', 'In the evening', 'At night', 'The sun is highest at midday.'],
      ['Which of these makes its own light?', 'The Sun', 'The Moon', 'A mirror', 'A window', 'The Moon only reflects sunlight.'],
      ['What does a mirror do with light?', 'Reflects it', 'Eats it', 'Makes it hotter', 'Turns it into sound', 'Mirrors bounce (reflect) light.'],
      ['Why should we never look at the Sun?', 'It can damage our eyes', 'It is too far', 'It is boring', 'It makes us sleepy', 'Sunlight is strong enough to harm eyes.'],
      ['Which material makes the darkest shadow?', 'Wood (opaque)', 'Clear glass', 'Tissue paper', 'Clear plastic', 'Opaque materials block all light.'],
      ['What protects your eyes on a sunny day?', 'Sunglasses', 'A scarf', 'Gloves', 'A raincoat', 'Sunglasses block bright light.']],
    rocks: [['Which rock is made from lava?', 'Granite / basalt (igneous)', 'Chalk', 'Sandstone', 'Coal', 'Igneous rocks form from cooled lava or magma.'],
      ['What are fossils?', 'Remains of plants or animals in rock', 'Shiny stones', 'Pieces of glass', 'Old coins', 'Fossils form over millions of years.'],
      ['What is soil made of?', 'Tiny bits of rock, dead plants and water', 'Only sand', 'Only water', 'Plastic', 'Soil is a mix of rock, rotted plants, air and water.'],
      ['Which rock is soft and white?', 'Chalk', 'Granite', 'Marble', 'Slate', 'You can write with chalk.'],
      ['Sand in the desert is made of…', 'tiny pieces of rock', 'sugar', 'salt', 'snow', 'Wind and water break rocks into sand.'],
      ['Which rock is often used for roofs?', 'Slate', 'Chalk', 'Sandstone', 'Coal', 'Slate splits into flat sheets.'],
      ['Earthworms help soil by…', 'mixing it and letting air in', 'eating rocks', 'making it hard', 'drinking all the water', 'Worms dig tunnels that let air and water in.'],
      ['Which is permeable (lets water through)?', 'Sandstone', 'Slate', 'Granite', 'Marble', 'Water soaks through sandstone.']],
    space: [['What is at the centre of our solar system?', 'The Sun', 'The Earth', 'The Moon', 'Mars', 'All the planets go round the Sun.'],
      ['How long does the Earth take to go round the Sun?', 'One year', 'One day', 'One month', 'One week', 'It takes about 365 days.'],
      ['Why do we have day and night?', 'The Earth spins', 'The Sun turns off', 'The Moon covers the Sun', 'Clouds block the Sun', 'The Earth spins once every 24 hours.'],
      ['Which planet is called the Red Planet?', 'Mars', 'Venus', 'Jupiter', 'Saturn', 'Mars looks red because of rusty dust.'],
      ['Which is the biggest planet?', 'Jupiter', 'Earth', 'Mars', 'Mercury', 'Jupiter is the largest planet.'],
      ['The Moon goes round the…', 'Earth', 'Sun only', 'Mars', 'stars', 'The Moon orbits the Earth.'],
      ['What is a star?', 'A huge ball of burning gas', 'A rock in the sky', 'A planet', 'A cloud', 'The Sun is our nearest star.'],
      ['Which planet has big rings?', 'Saturn', 'Earth', 'Mercury', 'Mars', 'Saturn\'s rings are made of ice and rock.'],
      ['The UAE sent a probe to which planet?', 'Mars (the Hope Probe)', 'Jupiter', 'Venus', 'Neptune', 'The Hope Probe reached Mars in 2021.'],
      ['Who was the first Emirati to walk in space?', 'Sultan Al Neyadi', 'Hazza Al Mansouri', 'Neil Armstrong', 'Yuri Gagarin', 'Sultan Al Neyadi did a spacewalk in 2023.']],
    water: [['What is it called when water turns into vapour?', 'Evaporation', 'Freezing', 'Melting', 'Raining', 'Heat makes water evaporate.'],
      ['What is it called when water vapour forms clouds?', 'Condensation', 'Evaporation', 'Freezing', 'Boiling', 'Vapour cools and condenses into droplets.'],
      ['Rain, snow and hail are called…', 'precipitation', 'evaporation', 'condensation', 'collection', 'Precipitation is water falling from clouds.'],
      ['Where does most of Earth\'s water come from?', 'The oceans', 'Rivers', 'Taps', 'Lakes', 'About 97% of Earth\'s water is in the oceans.'],
      ['At what temperature does water freeze?', '0 °C', '100 °C', '50 °C', '10 °C', 'Water freezes at 0 °C.'],
      ['At what temperature does water boil?', '100 °C', '0 °C', '30 °C', '60 °C', 'Water boils at 100 °C.']]
  };
  /* ---------------- Arabic ---------------- */
  const LET = [['ا', 'alif'], ['ب', 'baa'], ['ت', 'taa'], ['ث', 'thaa'], ['ج', 'jeem'], ['ح', 'haa'], ['خ', 'khaa'], ['د', 'daal'], ['ذ', 'dhaal'], ['ر', 'raa'], ['ز', 'zay'], ['س', 'seen'], ['ش', 'sheen'], ['ص', 'saad'],
    ['ض', 'daad'], ['ط', 'taa (heavy)'], ['ظ', 'dhaa (heavy)'], ['ع', 'ayn'], ['غ', 'ghayn'], ['ف', 'faa'], ['ق', 'qaaf'], ['ك', 'kaaf'], ['ل', 'laam'], ['م', 'meem'], ['ن', 'noon'], ['ه', 'haa (soft)'], ['و', 'waw'], ['ي', 'yaa']];
  const AW = [['أحمر', 'red'], ['أزرق', 'blue'], ['أخضر', 'green'], ['أصفر', 'yellow'], ['أبيض', 'white'], ['أسود', 'black'], ['واحد', 'one'], ['اثنان', 'two'], ['ثلاثة', 'three'], ['أربعة', 'four'], ['خمسة', 'five'],
    ['ستة', 'six'], ['سبعة', 'seven'], ['ثمانية', 'eight'], ['تسعة', 'nine'], ['عشرة', 'ten'], ['أب', 'father'], ['أم', 'mother'], ['أخ', 'brother'], ['أخت', 'sister'], ['جد', 'grandfather'], ['جدة', 'grandmother'],
    ['قطة', 'cat'], ['كلب', 'dog'], ['جمل', 'camel'], ['حصان', 'horse'], ['أسد', 'lion'], ['سمكة', 'fish'], ['طائرة', 'aeroplane'], ['سيارة', 'car'], ['بيت', 'house'], ['مدرسة', 'school'], ['كتاب', 'book'],
    ['قلم', 'pen'], ['ماء', 'water'], ['شمس', 'sun'], ['قمر', 'moon'], ['باب', 'door'], ['تفاحة', 'apple'], ['شكرا', 'thank you'], ['مرحبا', 'hello'], ['صباح الخير', 'good morning']];
  const arLetter = () => { const i = Math.floor(Math.random() * LET.length), L = LET[i], w = sh(LET.filter((_, j) => j !== i)).slice(0, 3);
    return Math.random() < .5 ? mc(`Which letter is "${L[1]}"?`, L[0], w.map(x => x[0]), `${L[0]} is ${L[1]}.`, { big: true })
      : mc(`What is the name of this letter?  ${L[0]}`, L[1], w.map(x => x[1]), `${L[0]} is called ${L[1]}.`, { big: true }); };
  const arWord = () => { const i = Math.floor(Math.random() * AW.length), W = AW[i], w = sh(AW.filter((_, j) => j !== i)).slice(0, 3);
    return Math.random() < .6 ? mc(`What does this word mean?  ${W[0]}`, W[1], w.map(x => x[1]), `${W[0]} means "${W[1]}".`, { big: true })
      : mc(`Which word means "${W[1]}"?`, W[0], w.map(x => x[0]), `"${W[1]}" in Arabic is ${W[0]}.`, { big: true }); };
  /* ---------------- French ---------------- */
  const FR = [['bonjour', 'hello / good morning'], ['au revoir', 'goodbye'], ['merci', 'thank you'], ["s'il vous plaît", 'please'], ['oui', 'yes'], ['non', 'no'], ['bonne nuit', 'good night'], ['ça va ?', 'how are you?'],
    ['un', 'one'], ['deux', 'two'], ['trois', 'three'], ['quatre', 'four'], ['cinq', 'five'], ['six', 'six'], ['sept', 'seven'], ['huit', 'eight'], ['neuf', 'nine'], ['dix', 'ten'], ['onze', 'eleven'], ['douze', 'twelve'], ['quinze', 'fifteen'], ['vingt', 'twenty'],
    ['rouge', 'red'], ['bleu', 'blue'], ['vert', 'green'], ['jaune', 'yellow'], ['noir', 'black'], ['blanc', 'white'], ['orange', 'orange'], ['rose', 'pink'],
    ['le chat', 'the cat'], ['le chien', 'the dog'], ['le poisson', 'the fish'], ["l'oiseau", 'the bird'], ['le cheval', 'the horse'], ['le lapin', 'the rabbit'],
    ['lundi', 'Monday'], ['mardi', 'Tuesday'], ['mercredi', 'Wednesday'], ['jeudi', 'Thursday'], ['vendredi', 'Friday'], ['samedi', 'Saturday'], ['dimanche', 'Sunday'],
    ['la mère', 'the mother'], ['le père', 'the father'], ['le frère', 'the brother'], ['la sœur', 'the sister'], ["l'avion", 'the aeroplane'], ["l'aéroport", 'the airport'], ['le pilote', 'the pilot'],
    ["Je m'appelle Omar.", 'My name is Omar.'], ["J'ai huit ans.", 'I am eight years old.'], ["J'aime les avions.", 'I like aeroplanes.']];
  const frQ = (from, to) => () => { const i = Math.floor(Math.random() * (to - from)) + from, W = FR[i], pool = FR.slice(from, to), w = sh(pool.filter(x => x !== W)).slice(0, 3);
    return Math.random() < .6 ? mc(`What does "${W[0]}" mean?`, W[1], w.map(x => x[1]), `"${W[0]}" means "${W[1]}".`, { say: W[0], lang: 'fr-FR' })
      : mc(`How do you say "${W[1]}" in French?`, W[0], w.map(x => x[0]), `"${W[1]}" is "${W[0]}".`); };
  /* ---------------- Pilot ---------------- */
  const PIL = [['What is the front part of the plane where the pilots sit?', 'The cockpit', 'The cabin', 'The tail', 'The hold', 'Pilots fly from the cockpit.'],
    ['What do the wings make so a plane can fly?', 'Lift', 'Drag', 'Noise', 'Fuel', 'Wings shape the air to make lift.'],
    ['Who tells pilots when it is safe to take off and land?', 'Air traffic control', 'The passengers', 'The chef', 'The baggage team', 'Air traffic controllers talk to pilots by radio.'],
    ['What is the long strip a plane takes off from?', 'The runway', 'The taxi rank', 'The gate', 'The tower', 'Planes take off and land on runways.'],
    ['In the pilot alphabet, what word is used for the letter A?', 'Alpha', 'Apple', 'Ace', 'Arrow', 'A = Alpha, B = Bravo, C = Charlie.'],
    ['In the pilot alphabet, what is the word for B?', 'Bravo', 'Banana', 'Boat', 'Blue', 'B = Bravo.'],
    ['In the pilot alphabet, what is the word for C?', 'Charlie', 'Cat', 'Cake', 'Carl', 'C = Charlie.'],
    ['What is the three-letter code for Dubai International Airport?', 'DXB', 'DUB', 'DBI', 'UAE', 'Dubai\'s code is DXB.'],
    ['What do pilots call the speed at which the plane lifts off?', 'Take-off speed', 'Bus speed', 'Slow speed', 'Parking speed', 'Each plane has a take-off speed.'],
    ['Which part of the plane helps it turn left or right in the air (with the ailerons)?', 'The rudder on the tail', 'The seats', 'The wheels', 'The windows', 'The rudder and ailerons help the plane turn.'],
    ['What does the black box record?', 'Flight information and cockpit sounds', 'Music', 'Passengers\' photos', 'The food menu', 'It helps investigators learn what happened.'],
    ['What is the biggest passenger plane?', 'The Airbus A380', 'A helicopter', 'A Cessna', 'A glider', 'The A380 has two full decks.'],
    ['Who were the first to fly a powered plane?', 'The Wright brothers', 'Neil Armstrong', 'Ibn Battuta', 'Isaac Newton', 'Orville and Wilbur Wright flew in 1903.'],
    ['Which Muslim inventor tried to fly with wings over 1,000 years ago?', 'Abbas ibn Firnas', 'Al-Khwarizmi', 'Ibn Sina', 'Al-Biruni', 'Abbas ibn Firnas glided in Córdoba in the 9th century.'],
    ['What does a pilot check before every flight?', 'The plane, the weather and the fuel', 'Only the snacks', 'Nothing', 'The passengers\' homework', 'Pre-flight checks keep everyone safe.'],
    ['What is a pilot\'s co-pilot called?', 'The first officer', 'The waiter', 'The engineer', 'The passenger', 'The captain and first officer fly together.'],
    ['Which instrument shows how high the plane is?', 'The altimeter', 'The thermometer', 'The speedometer', 'The clock', 'The altimeter shows altitude.'],
    ['Why do passengers wear seatbelts?', 'To stay safe in bumpy air', 'To look smart', 'To keep warm', 'To sleep', 'Seatbelts keep you safe in turbulence.'],
    ['What is turbulence?', 'Bumpy air', 'A type of engine', 'A runway light', 'A meal', 'Turbulence is uneven moving air.'],
    ['What colour light is on the right wing tip?', 'Green', 'Red', 'Blue', 'Purple', 'Right (starboard) is green, left (port) is red.']];
  const pilotMaths = () => { const k = R(0, 3);
    if (k === 0) { const d = R(2, 6) * 100, h = R(2, 4); return mc(`A plane flies ${d} km every hour. How far does it fly in ${h} hours?`, d * h, [d + h, d * (h + 1), d * h - 100], `${d} × ${h} = ${d * h} km.`); }
    if (k === 1) { const a = R(2, 9) * 1000, b = R(1, 4) * 1000; return mc(`A plane is at ${a.toLocaleString()} feet. It climbs ${b.toLocaleString()} feet. How high is it now?`, a + b, [a - b, a + b + 1000, a], `${a} + ${b} = ${a + b} feet.`); }
    if (k === 2) { const r = R(20, 40), s = 6; return mc(`An A320 has ${r} rows with ${s} seats in each. How many passengers can it carry?`, r * s, [r + s, r * s - 6, r * 5], `${r} × ${s} = ${r * s}.`); }
    const g = R(1, 12), d = R(10, 50); return mc(`Gate ${g} is ${d} metres away. You walk there and back. How far do you walk?`, 2 * d, [d, d + 10, 3 * d], `There and back = 2 × ${d} = ${2 * d} m.`); };

  const T = (id, name, gen) => ({ id, name, gen });
  window.OMAR = {
    maths: { name: 'Maths', icon: '🔢', topics: [T('add', 'Adding 3-digit numbers', M.add), T('sub', 'Taking away 3-digit numbers', M.sub), T('tables', 'Times tables 2–10', M.tables), T('divide', 'Division facts', M.divide), T('place', 'Place value and rounding', M.place), T('fractions', 'Fractions of amounts', M.fractions), T('time', 'Time', M.time), T('money', 'Money and change', M.money), T('measure', 'Measuring, perimeter and area', M.measure), T('words', 'Word problems', M.words)] },
    english: { name: 'English', icon: '📖', topics: [T('reading', 'Reading comprehension', readQ), T('grammar', 'Grammar: word classes', bank(GRAM)), T('punctuation', 'Punctuation', bank(PUNC)), T('tense', 'Verbs and tenses', bank(TENSE)), T('vocab', 'Vocabulary', bank(VOCAB))] },
    spelling: { name: 'Spelling', icon: '🔤', topics: [T('spell', 'Year 3 and 4 spelling words', spellQ)] },
    science: { name: 'Science', icon: '🔬', topics: Object.keys(SCI).map(k => T(k, { plants: 'Plants', animals: 'Animals and habitats', body: 'The human body', materials: 'Materials', forces: 'Forces and magnets', light: 'Light and shadows', rocks: 'Rocks and soil', space: 'Earth and space', water: 'The water cycle' }[k], bank(SCI[k]))) },
    arabic: { name: 'Arabic', icon: '🌙', topics: [T('letters', 'Arabic letters', arLetter), T('words', 'Arabic words', arWord)] },
    french: { name: 'French', icon: '🇫🇷', topics: [T('greet', 'Greetings and phrases', frQ(0, 8)), T('numbers', 'Numbers 1–20', frQ(8, 22)), T('colours', 'Colours', frQ(22, 30)), T('animals', 'Animals', frQ(30, 36)), T('days', 'Days of the week', frQ(36, 43)), T('family', 'Family, travel and me', frQ(43, FR.length))] },
    pilot: { name: 'Pilot training', icon: '✈️', topics: [T('knowledge', 'Pilot knowledge', bank(PIL)), T('pmaths', 'Pilot maths', pilotMaths)] }
  };
})();
