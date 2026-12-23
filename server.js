import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const HOST = '0.0.0.0';

// Custom MIME mapping for any edge-case extensions
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.mpeg': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.eot': 'application/vnd.ms-fontobject',
};

function serveFileWithMime(reqOrRes, filePathOrReq, maybeFilePath) {
  // Support both (res, filePath) and (req, res, filePath)
  let req = null;
  let res = reqOrRes;
  let filePath = filePathOrReq;
  if (maybeFilePath) {
    req = reqOrRes;
    res = filePathOrReq;
    filePath = maybeFilePath;
  }
  const ext = path.extname(filePath).toLowerCase();
  if (mimeTypes[ext]) {
    res.setHeader('Content-Type', mimeTypes[ext]);
  }
  if ((ext === '.mp4' || ext === '.webm') && req) {
    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const range = req.headers && req.headers.range;
    const maxChunk = 4 * 1024 * 1024; // 4 MiB chunks for smooth Cloud Run streaming
    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10) || 0;
      const requestedEnd = parts[1] ? parseInt(parts[1], 10) : Math.min(start + maxChunk - 1, fileSize - 1);
      const end = Math.min(requestedEnd, start + maxChunk - 1, fileSize - 1);
      if (start >= fileSize) {
        res.status(416).setHeader('Content-Range', `bytes */${fileSize}`);
        return res.end();
      }
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Content-Length', end - start + 1);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return fs.createReadStream(filePath, { start, end }).pipe(res);
    }
  }
  return res.sendFile(filePath);
}

let cachedGeminiKey = '';
let cachedGeminiClient = null;
const invalidGeminiKeys = new Set();

function getCleanGeminiKey() {
  return (process.env.GEMINI_API_KEY || '').trim().replace(/^['"]|['"]$/g, '').trim();
}

function getGeminiClient() {
  const rawKey = getCleanGeminiKey();
  if (!rawKey || rawKey.length <= 10 || /^(placeholder|undefined|null|your_api_key)$/i.test(rawKey) || invalidGeminiKeys.has(rawKey)) {
    return null;
  }
  if (cachedGeminiClient && cachedGeminiKey === rawKey) {
    return cachedGeminiClient;
  }
  try {
    cachedGeminiClient = new GoogleGenAI({
      apiKey: rawKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    cachedGeminiKey = rawKey;
    return cachedGeminiClient;
  } catch (err) {
    return null;
  }
}

function handleGeminiError(context, err) {
  if (!err) return;
  const msg = err.message || String(err);
  if (/API key not valid|API_KEY_INVALID/i.test(msg)) {
    const rawKey = getCleanGeminiKey();
    if (rawKey) {
      invalidGeminiKeys.add(rawKey);
    }
    return;
  }
  if (!/RESOURCE_EXHAUSTED|quota|429/i.test(msg)) {
    console.info(`[Gemini:${context}] Fallback active:`, msg);
  }
}

app.use(express.json({ limit: '25mb' }));

// Rich multi-tier curated trivia bank (All-New Zero-Repetition Edition — balanced A/B/C/D)
const tier1Pool = [
  { category: "Calendar & Time", question: "How many days make up one full week on the standard calendar?", a: "Five", b: "Six", c: "Seven", d: "Eight", correct: "c" },
  { category: "Animal Kingdom", question: "Which marsupial carries its young joey inside a front-facing pouch and hops on strong hind legs?", a: "Kangaroo", b: "Capybara", c: "Badger", d: "Tapir", correct: "a" },
  { category: "Food & Drink", question: "What dairy spread is churned directly from cream until the fat globules coalesce?", a: "Yogurt", b: "Butter", c: "Custard", d: "Whey", correct: "b" },
  { category: "Everyday Physics", question: "Which simple machine consists of a stiff bar resting on a fixed turning point called a fulcrum?", a: "Pulley", b: "Wedge", c: "Screw", d: "Lever", correct: "d" },
  { category: "World Landmarks", question: "In which European capital does the wrought-iron Eiffel Tower rise above the Champ de Mars?", a: "Lyon", b: "Brussels", c: "Paris", d: "Geneva", correct: "c" },
  { category: "Sports", question: "In ice hockey, what flat vulcanized rubber disk do players strike across the rink?", a: "Puck", b: "Shuttle", c: "Quoit", d: "Baton", correct: "a" },
  { category: "Geography", question: "Which vast ocean lies between the eastern coast of Africa and the western coast of Australia?", a: "Arctic Ocean", b: "Indian Ocean", c: "Southern Ocean", d: "Atlantic Ocean", correct: "b" },
  { category: "Children's Classics", question: "In Beatrix Potter's tales, which mischievous rabbit sneaks into Mr. McGregor's vegetable garden?", a: "Benjamin Bunny", b: "Flopsy", c: "Cotton-tail", d: "Peter Rabbit", correct: "d" },
  { category: "Botany", question: "What underground structures absorb water and mineral nutrients to nourish most vascular plants?", a: "Petals", b: "Stamens", c: "Roots", d: "Spores", correct: "c" },
  { category: "Culinary Basics", question: "Which sweet amber syrup is boiled down from the winter sap of North American sugar maple trees?", a: "Maple syrup", b: "Molasses", c: "Treacle", d: "Agave nectar", correct: "a" },
  { category: "US Geography", question: "In which western U.S. state is the immense canyon carved by the Colorado River called the Grand Canyon?", a: "Utah", b: "Arizona", c: "Nevada", d: "Colorado", correct: "b" },
  { category: "Solar System", question: "Which bright ringed gas giant is the sixth planet outward from the Sun?", a: "Jupiter", b: "Uranus", c: "Neptune", d: "Saturn", correct: "d" },
  { category: "World Literature", question: "Which playwright authored the tragic love story 'Romeo and Juliet'?", a: "Christopher Marlowe", b: "Ben Jonson", c: "William Shakespeare", d: "John Webster", correct: "c" },
  { category: "Marine Life", question: "Which sleek aquatic bird of the Southern Hemisphere uses its wings like flippers to swim underwater?", a: "Penguin", b: "Pelican", c: "Puffin", d: "Seagull", correct: "a" },
  { category: "Earth Science", question: "What frozen white precipitation falls from winter clouds as six-sided ice crystals?", a: "Hail", b: "Snow", c: "Sleet", d: "Dew", correct: "b" },
  { category: "Music Basics", question: "How many black-and-white keys are found on a full-size modern acoustic grand piano?", a: "72", b: "76", c: "84", d: "88", correct: "d" },
  { category: "Mathematics", question: "What is the value of a dozen items multiplied by two?", a: "18", b: "20", c: "24", d: "36", correct: "c" },
  { category: "Human Senses", question: "Which spiral-shaped inner-ear organ translates sound vibrations into nerve signals for hearing?", a: "Cochlea", b: "Cornea", c: "Spleen", d: "Uvula", correct: "a" },
  { category: "Animation", question: "In Disney's 'The Lion King', what young lion cub grows up to reclaim Pride Rock from Scar?", a: "Kovu", b: "Simba", c: "Mufasa", d: "Banzai", correct: "b" },
  { category: "World Currencies", question: "Which nation uses the Pound Sterling as its official circulating currency?", a: "Ireland", b: "Denmark", c: "Sweden", d: "United Kingdom", correct: "d" },
  { category: "Greek Mythology", question: "In Greek myth, which winged horse sprang forth and carried heroes across the sky?", a: "Cerberus", b: "Minotaur", c: "Pegasus", d: "Chimera", correct: "c" },
  { category: "Chemistry", question: "What common household liquid has the simple chemical formula H2O?", a: "Pure water", b: "Vinegar", c: "Hydrogen peroxide", d: "Ethanol", correct: "a" },
  { category: "Instruments", question: "Which small six-stringed plucked instrument is standard in folk, blues, and rock music?", a: "Tuba", b: "Guitar", c: "Oboe", d: "Timpani", correct: "b" },
  { category: "Sports Rules", question: "In soccer (association football), how many players per team are allowed on the pitch at kickoff?", a: "Nine", b: "Ten", c: "Twelve", d: "Eleven", correct: "d" },
  { category: "World Colors", question: "Combining primary red and blue light or paint generally creates which cool hue?", a: "Orange", b: "Chartreuse", c: "Purple", d: "Teal", correct: "c" },
  { category: "Weather", question: "Which bright electrical discharge flashes across storm clouds before thunder rumbles?", a: "Lightning", b: "Mirage", c: "Aurora", d: "Sun dog", correct: "a" },
  { category: "Tools & Craft", question: "Which hand tool features a notched steel claw opposite a flat striking face for driving nails?", a: "Chisel", b: "Claw hammer", c: "Plane", d: "Pliers", correct: "b" },
  { category: "Astronomy", question: "What name is given to the natural rocky satellite that orbits Earth roughly once every four weeks?", a: "Phobos", b: "Ceres", c: "Europa", d: "The Moon", correct: "d" },
  { category: "Wildlife", question: "Which striped nocturnal North American mammal is known for washing food near streams and having a ringed tail?", a: "Opossum", b: "Skunk", c: "Raccoon", d: "Marten", correct: "c" },
  { category: "Measurement", question: "How many centimeters equal one exact meter in the metric system?", a: "100", b: "10", c: "500", d: "1,000", correct: "a" }
];

const tier2Pool = [
  { category: "Victorian Literature", question: "In Charles Dickens's 'A Christmas Carol', which miser is visited on Christmas Eve by three spirits?", a: "Uriah Heep", b: "Ebenezer Scrooge", c: "Fagin", d: "Mr. Micawber", correct: "b" },
  { category: "Island Geography", question: "Which Mediterranean island split between Greek and Turkish communities lies south of Anatolia?", a: "Crete", b: "Malta", c: "Cyprus", d: "Sardinia", correct: "c" },
  { category: "Physics", question: "Which property of matter measures an object's resistance to any change in its velocity?", a: "Inertia", b: "Viscosity", c: "Polarity", d: "Entropy", correct: "a" },
  { category: "Classical Music", question: "Which German composer wrote the choral finale 'Ode to Joy' in his Ninth Symphony?", a: "Franz Schubert", b: "Robert Schumann", c: "Johannes Brahms", d: "Ludwig van Beethoven", correct: "d" },
  { category: "World Cultures", question: "In traditional Maori culture of New Zealand, what vigorous ceremonial war dance is performed by rugby teams?", a: "Poi", b: "Haka", c: "Ta moko", d: "Waka", correct: "b" },
  { category: "Astronomy", question: "What term describes the bright daytime moment when the Moon briefly passes directly in front of the Sun?", a: "Lunar transit", b: "Solstice", c: "Solar eclipse", d: "Equinox", correct: "c" },
  { category: "Literature", question: "Which French novelist created the escaped convict Jean Valjean in 'Les Miserables'?", a: "Victor Hugo", b: "Emile Zola", c: "Honore de Balzac", d: "Gustave Flaubert", correct: "a" },
  { category: "World Cuisine", question: "Hummus, a smooth Middle Eastern dip drizzled with olive oil, is mashed mainly from which legume?", a: "Fava beans", b: "Soybeans", c: "Black-eyed peas", d: "Chickpeas", correct: "d" },
  { category: "Indian Heritage", question: "Which white marble mausoleum in Agra was commissioned by Mughal emperor Shah Jahan?", a: "Qutub Minar", b: "Taj Mahal", c: "Humayun's Tomb", d: "Gol Gumbaz", correct: "b" },
  { category: "Measurement", question: "Which SI unit measures electric current flowing through a circuit?", a: "Volt", b: "Ohm", c: "Ampere", d: "Joule", correct: "c" },
  { category: "World Cinema", question: "Which 1997 Italian tragicomedy directed by Roberto Benigni follows a father shielding his son in a camp?", a: "Life Is Beautiful", b: "Cinema Paradiso", c: "La Strada", d: "Il Postino", correct: "a" },
  { category: "Geography", question: "Which high mountain range forms the natural spine between Europe's France, Italy, Switzerland, and Austria?", a: "Pyrenees", b: "Carpathians", c: "Apennines", d: "The Alps", correct: "d" },
  { category: "Chemistry", question: "Which gaseous halogen element with atomic number 17 is used widely to disinfect municipal swimming pools?", a: "Fluorine", b: "Chlorine", c: "Bromine", d: "Iodine", correct: "b" },
  { category: "World History", question: "Which 1803 territorial acquisition doubled the land area of the young United States?", a: "Gadsden Purchase", b: "Alaska Purchase", c: "Louisiana Purchase", d: "Oregon Treaty", correct: "c" },
  { category: "Popular Music", question: "Which British pop-rock band led by Freddie Mercury recorded 'Bohemian Rhapsody' in 1975?", a: "Queen", b: "The Who", c: "Deep Purple", d: "Led Zeppelin", correct: "a" },
  { category: "Wildlife", question: "Which massive semi-aquatic African herbivore spends most daylight hours submerged in rivers to stay cool?", a: "White rhinoceros", b: "African buffalo", c: "Warthog", d: "Hippopotamus", correct: "d" },
  { category: "Space Exploration", question: "Which winged reusable spacecraft fleet flew 135 orbital missions for NASA between 1981 and 2011?", a: "Gemini Capsule", b: "Space Shuttle", c: "Skylab", d: "Soyuz TMA", correct: "b" },
  { category: "World Capitals", question: "What is the capital city of Egypt, positioned just south of the Nile River delta?", a: "Alexandria", b: "Luxor", c: "Cairo", d: "Aswan", correct: "c" },
  { category: "Inventions", question: "Which Swedish chemist and engineer invented dynamite in 1867 and endowed the Nobel Prizes?", a: "Alfred Nobel", b: "Anders Celsius", c: "Carl Linnaeus", d: "Jons Jacob Berzelius", correct: "a" },
  { category: "Botany", question: "What golden dusty grains produced on a flower's anthers carry male genetic material for fertilization?", a: "Nectar", b: "Resin", c: "Sap", d: "Pollen", correct: "d" },
  { category: "Olympic History", question: "In which modern European city were the first revived Summer Olympic Games staged in 1896?", a: "Paris", b: "Athens", c: "London", d: "Rome", correct: "b" },
  { category: "Earth Science", question: "Which molten rock material flows out across Earth's surface when a volcano erupts?", a: "Granite", b: "Shale", c: "Lava", d: "Obsidian", correct: "c" },
  { category: "Indian Geography", question: "Which arid desert covers a vast stretch of northwestern India in Rajasthan and eastern Pakistan?", a: "Thar Desert", b: "Gobi Desert", c: "Kalahari Desert", d: "Karakum Desert", correct: "a" },
  { category: "Human Anatomy", question: "Which large dome-shaped sheet of muscle below the lungs contracts to draw air inward during breathing?", a: "Trapezius", b: "Deltoid", c: "Sartorius", d: "Diaphragm", correct: "d" },
  { category: "Art History", question: "Which Dutch Post-Impressionist painter created 'The Starry Night' in Saint-Remy-de-Provence in 1889?", a: "Paul Gauguin", b: "Vincent van Gogh", c: "Paul Cezanne", d: "Henri Matisse", correct: "b" },
  { category: "Modern Literature", question: "Which American novelist authored 'The Great Gatsby' in 1925?", a: "Ernest Hemingway", b: "John Steinbeck", c: "F. Scott Fitzgerald", d: "William Faulkner", correct: "c" },
  { category: "Mathematics", question: "What is the exact value of 7 squared minus 9?", a: "40", b: "38", c: "42", d: "46", correct: "a" },
  { category: "World Food", question: "Which flaky crescent-shaped pastry is a breakfast staple of French bakeries?", a: "Brioche", b: "Churro", c: "Cannolo", d: "Croissant", correct: "d" },
  { category: "Natural Wonders", question: "Which coral ecosystem off the coast of Queensland, Australia is the largest reef system on Earth?", a: "Mesoamerican Reef", b: "Great Barrier Reef", c: "Red Sea Reef", d: "Ningaloo Reef", correct: "b" },
  { category: "Computing", question: "In web styling, what does the acronym 'HTML' stand for?", a: "High-Transfer Mail Link", b: "Home Tool Machine Logic", c: "HyperText Markup Language", d: "Host Type Meta Layer", correct: "c" }
];

const tier3Pool = [
  { category: "Ancient History", question: "Which Macedonian king founded Alexandria in Egypt and built an empire stretching to the Indus River?", a: "Philip II", b: "Alexander the Great", c: "Pyrrhus", d: "Ptolemy I", correct: "b" },
  { category: "European Architecture", question: "Which towering Gothic cathedral in Cologne, Germany took more than 600 years to complete?", a: "Speyer Cathedral", b: "Ulm Minster", c: "Cologne Cathedral", d: "Chartres Cathedral", correct: "c" },
  { category: "Literary History", question: "Which Norwegian playwright shook Victorian theater with the 1879 domestic drama 'A Doll's House'?", a: "Henrik Ibsen", b: "August Strindberg", c: "Bjornstjerne Bjornson", d: "Knut Hamsun", correct: "a" },
  { category: "Classical Music", question: "Which Russian composer wrote the ballet score for 'The Rite of Spring', sparking a famed 1913 Paris uproar?", a: "Sergei Prokofiev", b: "Dmitri Shostakovich", c: "Pyotr Tchaikovsky", d: "Igor Stravinsky", correct: "d" },
  { category: "Astrophysics", question: "What boundary around a black hole marks the point beyond which not even light can escape?", a: "Roche lobe", b: "Event horizon", c: "Photosphere", d: "Lagrange point", correct: "b" },
  { category: "Exploration History", question: "Which Norwegian polar explorer led the first expedition to reach the geographic South Pole in December 1911?", a: "Ernest Shackleton", b: "Robert Falcon Scott", c: "Roald Amundsen", d: "Fridtjof Nansen", correct: "c" },
  { category: "Ethnomusicology", question: "Which buzzing brass-like wind drone instrument crafted from hollowed eucalyptus wood originated with Indigenous Australians?", a: "Didgeridoo", b: "Shakuhachi", c: "Berimbau", d: "Kora", correct: "a" },
  { category: "American History", question: "Which 1903 coastal site in North Carolina witnessed the Wright brothers' first powered heavier-than-air flights?", a: "Cape Canaveral", b: "Montauk Point", c: "Assateague Island", d: "Kitty Hawk", correct: "d" },
  { category: "Particle Physics", question: "Which Austrian-born physicist formulated the exclusion principle forbidding identical fermions from sharing a quantum state?", a: "Werner Heisenberg", b: "Wolfgang Pauli", c: "Erwin Schrodinger", d: "Max Born", correct: "b" },
  { category: "World Architecture", question: "Which cantilevered 16th-century bridge in Mostar arches gracefully across the turquoise Neretva River?", a: "Ponte Vecchio", b: "Charles Bridge", c: "Stari Most", d: "Rialto Bridge", correct: "c" },
  { category: "Space History", question: "Which Soviet spacecraft became the first artificial satellite ever placed into Earth orbit in October 1957?", a: "Sputnik 1", b: "Vostok 1", c: "Luna 2", d: "Vanguard 1", correct: "a" },
  { category: "Indian History", question: "Which Chola emperor constructed the monumental granite Brihadisvara Temple at Thanjavur around 1010 CE?", a: "Krishnadevaraya", b: "Harshavardhana", c: "Pulakeshin II", d: "Rajaraja Chola I", correct: "d" },
  { category: "Pure Mathematics", question: "Which Italian mathematician introduced the famous recursive sequence 0, 1, 1, 2, 3, 5, 8 in his 1202 book 'Liber Abaci'?", a: "Gerolamo Cardano", b: "Fibonacci (Leonardo of Pisa)", c: "Niccolo Tartaglia", d: "Bonaventura Cavalieri", correct: "b" },
  { category: "Classical Antiquity", question: "Which Athenian philosopher drank hemlock in 399 BCE after being convicted of impiety and corrupting youth?", a: "Plato", b: "Epicurus", c: "Socrates", d: "Aristotle", correct: "c" },
  { category: "Optics & Microscopy", question: "Which Danish astronomer first estimated the finite speed of light in 1676 by timing eclipses of Jupiter's moon Io?", a: "Ole Romer", b: "Tycho Brahe", c: "Johannes Kepler", d: "Hans Lippershey", correct: "a" },
  { category: "Economic Theory", question: "Which British economist argued in 1936 that active government spending can stabilize deep economic recessions?", a: "Friedrich Hayek", b: "Milton Friedman", c: "Joseph Schumpeter", d: "John Maynard Keynes", correct: "d" },
  { category: "Modern Art", question: "Which Belgian Surrealist painted the bowler-hatted silhouette in 'The Son of Man'?", a: "Paul Delvaux", b: "Rene Magritte", c: "Yves Tanguy", d: "James Ensor", correct: "b" },
  { category: "Deep-Sea Oceanography", question: "Which deep volcanic trench in the western Pacific Ocean contains the Challenger Deep?", a: "Tonga Trench", b: "Puerto Rico Trench", c: "Mariana Trench", d: "Java Trench", correct: "c" },
  { category: "World Literature", question: "Which Irish modernist novelist set his epic 1922 novel 'Ulysses' across a single day in Dublin?", a: "James Joyce", b: "Samuel Beckett", c: "W. B. Yeats", d: "Flann O'Brien", correct: "a" },
  { category: "Agricultural History", question: "Which botanical staple domesticated in the high Andes of Peru transformed European diets after the 16th century?", a: "Sweet sorghum", b: "Cassava", c: "Barley", d: "Potato", correct: "d" },
  { category: "Medieval History", question: "Which 1453 siege by Ottoman Sultan Mehmed II brought the thousand-year Byzantine Empire to an end?", a: "Siege of Vienna", b: "Fall of Constantinople", c: "Battle of Lepanto", d: "Treaty of Tordesillas", correct: "b" },
  { category: "Musicology", question: "What term describes the simultaneous sounding of three or more harmonically stacked musical pitches?", a: "Arpeggio", b: "Cadence", c: "Chord", d: "Glissando", correct: "c" },
  { category: "Royal History", question: "Which Tudor queen reigned over England from 1558 to 1603 during the flowering of Shakespearean drama?", a: "Elizabeth I", b: "Mary I", c: "Jane Grey", d: "Anne Boleyn", correct: "a" },
  { category: "Geology", question: "What fine-grained dark volcanic rock forms most of Earth's oceanic crust beneath the seafloors?", a: "Limestone", b: "Marble", c: "Sandstone", d: "Basalt", correct: "d" },
  { category: "Constitutional History", question: "Which 1787 convention in Philadelphia drafted the Constitution of the United States?", a: "Albany Congress", b: "Constitutional Convention", c: "Annapolis Convention", d: "Stamp Act Congress", correct: "b" },
  { category: "Biochemistry", question: "Which British biochemist captured the crucial X-ray diffraction Photograph 51 revealing DNA's helical form?", a: "Dorothy Hodgkin", b: "Barbara McClintock", c: "Rosalind Franklin", d: "Lise Meitner", correct: "c" },
  { category: "Remote Geography", question: "Which stark volcanic island nation in the North Atlantic sits directly atop the Mid-Atlantic Ridge?", a: "Iceland", b: "Azores", c: "Faroe Islands", d: "Jan Mayen", correct: "a" },
  { category: "World Heritage", question: "Which desert rock fortress overlooking the Dead Sea served as King Herod's refuge in ancient Judea?", a: "Megiddo", b: "Qumran", c: "Caesarea", d: "Masada", correct: "d" },
  { category: "Linguistics", question: "Which ancient trilingual stone tablet enabled Jean-Francois Champollion to decipher Egyptian hieroglyphs?", a: "Behistun Inscription", b: "Rosetta Stone", c: "Emerald Tablet", d: "Palermo Stone", correct: "b" },
  { category: "1 MILLION Grand Finale", question: "Which German mathematician famously proved in 1931 that no consistent formal axiomatic system can prove all arithmetic truths?", a: "David Hilbert", b: "Georg Cantor", c: "Kurt Godel", d: "Emmy Noether", correct: "c" }
];

const switchPool = [
  { category: "Music", question: "Which plucked string instrument with four tunings is emblematic of Hawaiian coastal music?", a: "Banjo", b: "Ukulele", c: "Balalaika", d: "Zither", correct: "b" },
  { category: "Chemistry", question: "Which chemical element has the symbol 'Fe', drawn from its Latin name ferrum?", a: "Iron", b: "Fluorine", c: "Fermium", d: "Francium", correct: "a" },
  { category: "World Traditions", question: "In Spain's Valencia province, which August street festival involves tossing tons of ripe red tomatoes?", a: "San Fermin", b: "Las Fallas", c: "La Tomatina", d: "Feria de Abril", correct: "c" },
  { category: "Astronomy", question: "What is the closest planet to Earth on average across long orbital spans?", a: "Mars", b: "Jupiter", c: "Saturn", d: "Mercury", correct: "d" },
  { category: "Geography", question: "Which landlocked Himalayan kingdom between India and China measures progress using Gross National Happiness?", a: "Bhutan", b: "Nepal", c: "Laos", d: "Mongolia", correct: "a" },
  { category: "Cinema", question: "Who directed the 1975 thriller 'Jaws', widely credited with launching the summer blockbuster era?", a: "George Lucas", b: "Steven Spielberg", c: "Martin Scorsese", d: "Ridley Scott", correct: "b" },
  { category: "Culinary Arts", question: "Which bright orange aromatic spice comes from the dried stigmas of a purple crocus flower?", a: "Turmeric", b: "Paprika", c: "Saffron", d: "Sumac", correct: "c" },
  { category: "Indian Heritage", question: "In which southern Indian state are the ornate Hoysala stone temples of Belur and Halebidu located?", a: "Kerala", b: "Tamil Nadu", c: "Andhra Pradesh", d: "Karnataka", correct: "d" },
  { category: "Biology", question: "Which green sponge-like tissues inside plant leaves regulate gas exchange through tiny microscopic pores called stomata?", a: "Guard cells", b: "Osteocytes", c: "Platelets", d: "Villi", correct: "a" },
  { category: "Physics", question: "What acoustic phenomenon happens when sound waves reflect off a distant cliff back to the listener?", a: "Refraction", b: "Echo", c: "Resonance", d: "Diffraction", correct: "b" },
  { category: "Literature", question: "Who penned the 1818 gothic science-fiction classic 'Frankenstein; or, The Modern Prometheus'?", a: "Emily Bronte", b: "Jane Austen", c: "Mary Shelley", d: "Bram Stoker", correct: "c" },
  { category: "Sports", question: "In bowling, knocking down all ten pins with the very first roll of a frame is called what?", a: "Spare", b: "Split", c: "Turkey", d: "Strike", correct: "d" },
  { category: "World History", question: "Which Italian maritime city built its medieval wealth across a lagoon crossed by gondolas?", a: "Venice", b: "Pisa", c: "Genoa", d: "Amalfi", correct: "a" },
  { category: "Jazz & Blues", question: "Which jazz pianist and composer led his big band to signature hits like 'Take the \"A\" Train'?", a: "Count Basie", b: "Duke Ellington", c: "Thelonious Monk", d: "Oscar Peterson", correct: "b" },
  { category: "Space", question: "Which massive persistent anticyclonic storm has raged in Jupiter's southern hemisphere for centuries?", a: "Dark Vortex", b: "Cassini Division", c: "Great Red Spot", d: "Oort Cloud", correct: "c" },
  { category: "Human Body", question: "Which clear domed outer window covers the front of the human eye to help focus incoming light?", a: "Retina", b: "Optic nerve", c: "Lens", d: "Cornea", correct: "d" },
  { category: "Global Customs", question: "Which winter festival of lights observed by Jewish households spans eight nights using a menorah?", a: "Hanukkah", b: "Purim", c: "Passover", d: "Sukkot", correct: "a" },
  { category: "Technology", question: "In internet networking, what does the acronym 'PDF' stand for?", a: "Public Data Frame", b: "Portable Document Format", c: "Printable Display File", d: "Paged Digital Form", correct: "b" },
  { category: "Geography", question: "Which famous river winds past Paris through northern France into the English Channel?", a: "Rhone", b: "Loire", c: "Seine", d: "Garonne", correct: "c" },
  { category: "Food Science", question: "Which tiny single-celled fungus produces carbon dioxide bubbles that cause bread dough to rise?", a: "Lactobacillus", b: "Kelp", c: "Spirulina", d: "Yeast", correct: "d" },
  { category: "Art History", question: "Which Austrian Symbolist painter gilded his shimmering 1908 canvas 'The Kiss' with real gold leaf?", a: "Gustav Klimt", b: "Oskar Kokoschka", c: "Caspar David Friedrich", d: "Hans Holbein", correct: "a" },
  { category: "Meteorology", question: "Which rotating weather instrument with spinning cups measures wind speed?", a: "Barometer", b: "Anemometer", c: "Ceilometer", d: "Hygrometer", correct: "b" },
  { category: "Indian Geography", question: "Which bustling coastal megacity on India's Arabian Sea coast is home to the Gateway of India?", a: "Kochi", b: "Chennai", c: "Mumbai", d: "Surat", correct: "c" },
  { category: "Classical Music", question: "Which Italian Baroque composer wrote the four violin concertos known as 'The Four Seasons'?", a: "Tomaso Albinoni", b: "Arcangelo Corelli", c: "Domenico Scarlatti", d: "Antonio Vivaldi", correct: "d" },
  { category: "World Cuisine", question: "Which leavened Indian flatbread is traditionally slapped onto the scorching clay walls of a tandoor oven?", a: "Naan", b: "Idli", c: "Dosa", d: "Appam", correct: "a" },
  { category: "Mathematics", question: "What is the name for a triangle in which all three sides have completely different lengths?", a: "Isosceles", b: "Scalene", c: "Equilateral", d: "Right-angled", correct: "b" },
  { category: "Mythology", question: "In Greek myth, which swift messenger of the gods wore winged sandals and carried the caduceus staff?", a: "Apollo", b: "Ares", c: "Hermes", d: "Hephaestus", correct: "c" },
  { category: "Oceanography", question: "What twice-daily rise and fall of coastal sea levels is driven chiefly by the Moon's gravity?", a: "Gyre", b: "Thermocline", c: "Upwelling", d: "Tide", correct: "d" },
  { category: "Film History", question: "Which 1972 Francis Ford Coppola drama won Best Picture depicting the Corleone crime family?", a: "The Godfather", b: "Chinatown", c: "Goodfellas", d: "Taxi Driver", correct: "a" },
  { category: "Inventions", question: "Who pioneered alternating-current induction motors and polyphase power transmission systems?", a: "Thomas Edison", b: "Nikola Tesla", c: "Michael Faraday", d: "James Watt", correct: "b" }
];

// Helper: Shuffle array randomly
function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Helper: Randomize options A, B, C, D order so correct answer is unpredictably distributed
function randomizeQuestionOptions(rawQ) {
  const options = [
    { text: rawQ.a, isCorrect: String(rawQ.correct || 'a').toLowerCase() === 'a' },
    { text: rawQ.b, isCorrect: String(rawQ.correct || 'a').toLowerCase() === 'b' },
    { text: rawQ.c, isCorrect: String(rawQ.correct || 'a').toLowerCase() === 'c' },
    { text: rawQ.d, isCorrect: String(rawQ.correct || 'a').toLowerCase() === 'd' },
  ];
  const shuffled = shuffleArray(options);
  const keys = ['a', 'b', 'c', 'd'];
  const newQ = {
    category: rawQ.category,
    question: rawQ.question,
    imageUrl: rawQ.imageUrl || null,
  };
  if (rawQ.explanation) newQ.explanation = rawQ.explanation;
  if (rawQ.round !== undefined) newQ.round = rawQ.round;
  if (rawQ.difficulty) newQ.difficulty = rawQ.difficulty;
  let newCorrect = 'a';
  keys.forEach((k, idx) => {
    newQ[k] = shuffled[idx].text;
    if (shuffled[idx].isCorrect) {
      newCorrect = k;
    }
  });
  newQ.correct = newCorrect;
  return newQ;
}

// Curated multi-round progressive pools with explanations for THE GAUNTLET (Fresh Zero-Repeat Edition)
const gauntletFallbackPools = {
  1: [
    { category: "Animal Kingdom", question: "Which small spotted insect with red wing covers eats garden aphids?", a: "Earwig", b: "Ladybug", c: "Locust", d: "Cicada", correct: "b", explanation: "Ladybugs (ladybirds) are beneficial beetles prized by gardeners for preying on aphids." },
    { category: "Geography", question: "Which British capital city is bisected by the River Thames?", a: "Manchester", b: "Cardiff", c: "London", d: "Glasgow", correct: "c", explanation: "The tidal River Thames flows straight through central London beneath Tower Bridge." },
    { category: "Everyday Science", question: "What transparent atmospheric gas do animals inhale from air to stay alive?", a: "Helium", b: "Oxygen", c: "Chlorine", d: "Neon", correct: "b", explanation: "Oxygen powers cellular respiration in humans and most animals." },
    { category: "Food & Nature", question: "Which tropical yellow fruit grows in curved bunches called hands?", a: "Papaya", b: "Banana", c: "Guava", d: "Date", correct: "b", explanation: "Bananas develop in tiered clusters known as hands on tall herbaceous plants." },
    { category: "Geometry", question: "How many right angles are inside every standard rectangle?", a: "Two", b: "Four", c: "Three", d: "Six", correct: "b", explanation: "By definition, a rectangle has four interior angles measuring 90 degrees each." },
    { category: "World Geography", question: "Which country occupies the vast island continent in the Southern Hemisphere?", a: "Fiji", b: "Australia", c: "Borneo", d: "Tasmania", correct: "b", explanation: "Australia is unique in being both a sovereign nation and an entire continent." },
    { category: "Music", question: "Which tall orchestral percussion instrument consists of a large round drum with a stretched calfskin or plastic head struck by mallets?", a: "Oboe", b: "Flute", c: "Timpani", d: "Harp", correct: "c", explanation: "Timpani (kettle drums) are tunable orchestral drums played with padded mallets." },
    { category: "Calendar", question: "How many months in a calendar year begin with the letter J?", a: "Two", b: "Three", c: "Four", d: "Five", correct: "b", explanation: "January, June, and July are the three months beginning with J." }
  ],
  2: [
    { category: "World Capitals", question: "What is the capital city of Thailand, home to the Grand Palace and Chao Phraya River?", a: "Chiang Mai", b: "Phuket", c: "Bangkok", d: "Pattaya", correct: "c", explanation: "Bangkok (Krung Thep) has served as Thailand's capital since 1782." },
    { category: "Art", question: "Which French Impressionist founded his luminous water-garden estate at Giverny?", a: "Edgar Degas", b: "Pierre-Auguste Renoir", c: "Edouard Manet", d: "Claude Monet", correct: "d", explanation: "Claude Monet created over 250 Water Lilies canvases inspired by his Giverny pond." },
    { category: "Biology", question: "Which organ in the human body filters metabolic waste from blood to create urine?", a: "Pancreas", b: "Kidney", c: "Gallbladder", d: "Thyroid", correct: "b", explanation: "Each human kidney contains roughly a million nephrons that filter toxins and excess fluid." },
    { category: "Physics", question: "On the Celsius scale, at what temperature does pure liquid water freeze into ice at sea level?", a: "-10°C", b: "-5°C", c: "0°C", d: "32°C", correct: "c", explanation: "Pure water freezes at 0°C (32°F) at standard atmospheric pressure." },
    { category: "Sports", question: "How many bases including home plate must a baseball runner touch to score a home run?", a: "Three", b: "Four", c: "Five", d: "Two", correct: "b", explanation: "A runner circles first, second, third, and home plate to tally one run." },
    { category: "Astronomy", question: "Which icy dwarf planet demoted from ninth-planet status in 2006 has a heart-shaped nitrogen plain?", a: "Ceres", b: "Pluto", c: "Eris", d: "Haumea", correct: "b", explanation: "New Horizons photographed Pluto's bright heart-shaped basin, Tombaugh Regio, in 2015." },
    { category: "Literature", question: "Who created the boy wizard attending Hogwarts School of Witchcraft and Wizardry?", a: "Philip Pullman", b: "J. K. Rowling", c: "Rick Riordan", d: "Neil Gaiman", correct: "b", explanation: "British author J. K. Rowling introduced Harry Potter in 1997." },
    { category: "Economics", question: "What is the official circulating currency of South Korea?", a: "Baht", b: "Won", c: "Ringgit", d: "Dong", correct: "b", explanation: "South Korea uses the Korean won (KRW), symbolized by ₩." }
  ],
  3: [
    { category: "Chemistry", question: "Which noble gas gives reddish-orange glowing electric sign tubes their classic vivid hue?", a: "Argon", b: "Krypton", c: "Neon", d: "Xenon", correct: "c", explanation: "Neon emits a brilliant orange-red light when electrically excited inside glass tubes." },
    { category: "World Capitals", question: "Which Danube-side metropolis serves as the capital city of Austria?", a: "Salzburg", b: "Vienna", c: "Graz", d: "Innsbruck", correct: "b", explanation: "Vienna sits on the Danube River and has long been celebrated as a global capital of classical music." },
    { category: "Human Body", question: "Which sturdy outer bone protects the delicate human brain like a natural helmet?", a: "Sternum", b: "Cranium (skull)", c: "Clavicle", d: "Pelvis", correct: "b", explanation: "The fused plates of the cranium shield the brain from impact." },
    { category: "World History", question: "In which year did the First World War armistice silence the Western Front on November 11?", a: "1916", b: "1917", c: "1918", d: "1919", correct: "c", explanation: "The Armistice of Compiègne took effect on the 11th hour of November 11, 1918." },
    { category: "Science", question: "What natural process turns liquid water in puddles into invisible water vapor below boiling?", a: "Condensation", b: "Evaporation", c: "Deposition", d: "Sublimation", correct: "b", explanation: "Evaporation occurs at a liquid's surface when energetic molecules escape into the air." },
    { category: "Technology", question: "What three-letter abbreviation names a wireless local area network standard using radio waves?", a: "USB", b: "LAN", c: "SSD", d: "NFC", correct: "b", explanation: "LAN stands for Local Area Network, linking devices within a limited building or campus." },
    { category: "Geography", question: "Which South American capital city lies at the foot of the Andes as the seat of Chile's government?", a: "Lima", b: "Quito", c: "Santiago", d: "Bogota", correct: "c", explanation: "Santiago lies inside Chile's Central Valley flanked by the snow-dusted Andes." },
    { category: "Art", question: "Which Spanish architect designed the undulating stone apartments of Casa Mila in Barcelona?", a: "Salvador Dali", b: "Antoni Gaudi", c: "Santiago Calatrava", d: "Rafael Moneo", correct: "b", explanation: "Antoni Gaudi completed the organic Modernisme landmark Casa Mila (La Pedrera) in 1912." }
  ],
  4: [
    { category: "Medicine", question: "Which English country physician pioneered the world's first successful smallpox vaccine in 1796?", a: "Joseph Lister", b: "Edward Jenner", c: "Alexander Fleming", d: "Jonas Salk", correct: "b", explanation: "Edward Jenner inoculated patients with cowpox material to establish immunity to smallpox." },
    { category: "Geography", question: "Which narrow saltwater strait connects the Mediterranean Sea to the Black Sea via the Sea of Marmara?", a: "Strait of Hormuz", b: "Bosphorus", c: "Strait of Dover", d: "Mozambique Channel", correct: "b", explanation: "The Bosphorus divides European and Asian Istanbul while linking the Black and Marmara Seas." },
    { category: "Literature", question: "Who authored the 1847 novel 'Wuthering Heights', set on the windswept Yorkshire moors?", a: "Charlotte Bronte", b: "Emily Bronte", c: "Anne Bronte", d: "George Eliot", correct: "b", explanation: "Emily Bronte published her sole novel 'Wuthering Heights' under the pen name Ellis Bell." },
    { category: "Geography", question: "Which massive cold desert stretches across southern Mongolia and northern China?", a: "Rub' al Khali", b: "Gobi Desert", c: "Sonoran Desert", d: "Kyzylkum", correct: "b", explanation: "The Gobi is a rain-shadow desert sitting largely on a high plateau north of the Himalayas." },
    { category: "Music History", question: "Which Polish-French Romantic composer wrote almost exclusively for solo piano, including Nocturnes and Mazurkas?", a: "Franz Liszt", b: "Frederic Chopin", c: "Felix Mendelssohn", d: "Cesar Franck", correct: "b", explanation: "Frederic Chopin transformed piano technique and lyricism during the Romantic era." },
    { category: "Physics", question: "What SI unit measures mechanical force, equal to one kilogram-meter per second squared?", a: "Pascal", b: "Joule", c: "Newton", d: "Watt", correct: "c", explanation: "The newton (N) honors Sir Isaac Newton's second law of motion, F = ma." },
    { category: "History", question: "Which 1948 global declaration drafted under Eleanor Roosevelt's chairmanship affirmed fundamental freedoms?", a: "Atlantic Charter", b: "Universal Declaration of Human Rights", c: "Treaty of Rome", d: "Helsinki Accords", correct: "b", explanation: "The UN General Assembly adopted the Universal Declaration of Human Rights in Paris in December 1948." },
    { category: "Computer Science", question: "Which English pioneer wrote the first published computer algorithm for Babbage's Analytical Engine?", a: "Grace Hopper", b: "Ada Lovelace", c: "Hedy Lamarr", d: "Margaret Hamilton", correct: "b", explanation: "Ada Lovelace's 1843 notes contained a step-by-step Bernoulli-number algorithm for Babbage's machine." }
  ],
  5: [
    { category: "Grand Finale", question: "Which 1687 Latin treatise by Isaac Newton laid out universal gravitation and the three laws of motion?", a: "Opticks", b: "Principia Mathematica", c: "Dialogue Concerning Two Systems", d: "Harmonices Mundi", correct: "b", explanation: "Philosophiae Naturalis Principia Mathematica established classical mechanics for centuries." },
    { category: "Grand Finale", question: "Which 20th-century physicist introduced the uncertainty principle showing complementary pairs cannot both be known exactly?", a: "Niels Bohr", b: "Werner Heisenberg", c: "Enrico Fermi", d: "Richard Feynman", correct: "b", explanation: "Werner Heisenberg formulated the uncertainty principle in 1927 as a cornerstone of quantum mechanics." },
    { category: "Grand Finale", question: "Which Renaissance polymath compiled the astronomical heliocentric model in 'De revolutionibus' in 1543?", a: "Tycho Brahe", b: "Nicolaus Copernicus", c: "Galileo Galilei", d: "Giordano Bruno", correct: "b", explanation: "Nicolaus Copernicus placed the Sun near the center of the planetary system in 1543." },
    { category: "Grand Finale", question: "Which Mesopotamian epic poem inscribed on clay tablets chronicles the king of Uruk seeking immortality?", a: "Enuma Elish", b: "Epic of Gilgamesh", c: "Tale of Sinuhe", d: "Mahabharata", correct: "b", explanation: "Surviving chiefly from Nineveh tablets, the Epic of Gilgamesh is among humanity's earliest literary works." }
  ]
};

function normalizeGauntletQuestion(rawQ, roundNum, difficultyLabel) {
  const shuffled = randomizeQuestionOptions(rawQ);
  const answerText = shuffled[shuffled.correct] || '';
  if (!shuffled.explanation) {
    shuffled.explanation = `The correct answer is "${answerText}". This ${shuffled.category || 'general knowledge'} question belongs to Round ${roundNum} (${difficultyLabel}).`;
  }
  shuffled.round = roundNum;
  shuffled.difficulty = difficultyLabel;
  return shuffled;
}

const SHUFFLE_FALLBACK_POOL = {
  round1: [
    { category: "History", difficulty: "easy", question: "Which ancient Egyptian stone monuments near Giza served as monumental royal tombs?", a: "Ziggurats", b: "Pyramids", c: "Obelisks", d: "Aqueducts", correct: "b", explanation: "The Great Pyramids at Giza were built during Egypt's Fourth Dynasty as pharaoh tombs." },
    { category: "Geography", difficulty: "easy", question: "Which giant desert spans most of northern Africa from the Atlantic Ocean to the Red Sea?", a: "Kalahari", b: "Sahara", c: "Sonoran", d: "Simpson", correct: "b", explanation: "The Sahara is Earth's largest hot desert, covering roughly 9 million square kilometers." },
    { category: "Science", difficulty: "easy", question: "What term describes the path a planet follows as it travels around the Sun?", a: "Axis", b: "Orbit", c: "Equator", d: "Meridian", correct: "b", explanation: "Planets travel in elliptical orbits around the Sun under gravitational attraction." },
    { category: "Technology", difficulty: "easy", question: "Which ubiquitous pointing device moved across a desk guides the cursor on a desktop screen?", a: "Modem", b: "Mouse", c: "Router", d: "Plotter", correct: "b", explanation: "Douglas Engelbart demonstrated the first computer mouse in 1968." },
    { category: "Sports", difficulty: "easy", question: "In boxing, which cushioned hand gear do fighters wear during official bouts?", a: "Paddles", b: "Gloves", c: "Mitts", d: "Cuffs", correct: "b", explanation: "Padded boxing gloves were mandated under the Marquess of Queensberry rules." },
    { category: "Literature", difficulty: "easy", question: "Which British author created the bear from Peru fond of marmalade sandwiches?", a: "A. A. Milne", b: "Michael Bond", c: "Kenneth Grahame", d: "Roald Dahl", correct: "b", explanation: "Michael Bond introduced Paddington Bear in 1958." },
    { category: "Entertainment", difficulty: "easy", question: "Which 1995 Pixar feature became the first completely computer-animated theatrical movie?", a: "A Bug's Life", b: "Toy Story", c: "Antz", d: "Monsters, Inc.", correct: "b", explanation: "Pixar's 'Toy Story' debuted in November 1995 starring Woody and Buzz Lightyear." },
    { category: "Mathematics", difficulty: "easy", question: "How many degrees make up a full rotation around a circle?", a: "180", b: "360", c: "270", d: "400", correct: "b", explanation: "A complete circle is conventionally subdivided into 360 degrees." },
    { category: "Politics", difficulty: "medium", question: "In which Swiss lakeside city is the International Committee of the Red Cross headquartered?", a: "Bern", b: "Geneva", c: "Zurich", d: "Basel", correct: "b", explanation: "Henri Dunant founded the Red Cross movement in Geneva in 1863." },
    { category: "General Knowledge", difficulty: "medium", question: "What is the standard color of the international black-box flight data recorder inside commercial aircraft?", a: "Jet black", b: "Bright orange", c: "Royal blue", d: "Silver chrome", correct: "b", explanation: "Flight recorders are painted vivid fluorescent orange so crash investigators can spot them quickly." },
    { category: "History", difficulty: "medium", question: "Which medieval plague pandemic swept across Europe between 1347 and 1351?", a: "Spanish Flu", b: "Black Death", c: "Antonine Plague", d: "Sweating Sickness", correct: "b", explanation: "The Black Death caused catastrophic population loss across medieval Eurasia." },
    { category: "Geography", difficulty: "medium", question: "Which South American country shares no border with Brazil?", a: "Uruguay", b: "Chile", c: "Paraguay", d: "Peru", correct: "b", explanation: "Only Chile and Ecuador do not touch Brazil among mainland South American nations." },
    { category: "Science", difficulty: "medium", question: "What clear liquid layer cushions the human brain and spinal cord from sudden jolts?", a: "Bile", b: "Cerebrospinal fluid", c: "Synovial fluid", d: "Lymph", correct: "b", explanation: "Cerebrospinal fluid buoys and protects the central nervous system inside the skull and spine." },
    { category: "Technology", difficulty: "medium", question: "Which open-source operating system kernel was originally released by Linus Torvalds in 1991?", a: "Darwin", b: "Linux", c: "Plan 9", d: "Solaris", correct: "b", explanation: "Linus Torvalds announced the first Linux kernel hobby release in August 1991." },
    { category: "Sports", difficulty: "medium", question: "Which Grand Slam tennis tournament is played on slow red crushed-brick clay courts?", a: "Wimbledon", b: "French Open", c: "US Open", d: "Australian Open", correct: "b", explanation: "Roland-Garros in Paris hosts the clay-court French Open every late spring." },
    { category: "Literature", difficulty: "medium", question: "Which 1937 fantasy prelude introduced Bilbo Baggins setting out with thirteen dwarves?", a: "The Silmarillion", b: "The Hobbit", c: "Roverandom", d: "Earthsea", correct: "b", explanation: "J. R. R. Tolkien published 'The Hobbit' in 1937 before writing 'The Lord of the Rings'." },
    { category: "Entertainment", difficulty: "medium", question: "Which woodwind instrument with a single reed plays the sinuous opening glissando in Gershwin's 'Rhapsody in Blue'?", a: "Flute", b: "Clarinet", c: "Oboe", d: "Bassoon", correct: "b", explanation: "The iconic upward clarinet slide launches George Gershwin's 1924 concert piece." },
    { category: "Mathematics", difficulty: "medium", question: "What is the unique prime number between 18 and 22?", a: "20", b: "21", c: "19", d: "22", correct: "c", explanation: "19 has no positive integer divisors other than 1 and itself." },
    { category: "Politics", difficulty: "hard", question: "Which 1957 agreement established the European Economic Community among six founding Western European nations?", a: "Treaty of Ghent", b: "Treaty of Rome", c: "Treaty of Nice", d: "Treaty of Utrecht", correct: "b", explanation: "Signed in Rome on March 25, 1957, it created the predecessor to the European Union." },
    { category: "Science", difficulty: "hard", question: "Which law of thermodynamics states that the total entropy of an isolated system never decreases over time?", a: "First Law", b: "Second Law", c: "Third Law", d: "Zeroth Law", correct: "b", explanation: "The Second Law describes the irreversible tendency of isolated systems toward disorder." },
    { category: "Geography", difficulty: "hard", question: "Which icy fjord-lined island archipelago north of Norway houses the Global Seed Vault?", a: "Novaya Zemlya", b: "Svalbard", c: "Orkney", d: "Aland", correct: "b", explanation: "Longyearbyen in Svalbard hosts the permafrost Global Seed Vault safeguarding crop diversity." },
    { category: "General Knowledge", difficulty: "hard", question: "Which translucent hard-paste porcelain technique was guarded in China for centuries before Meissen replicated it?", a: "Raku", b: "Kaolin porcelain", c: "Delftware", d: "Terracotta", correct: "b", explanation: "True white porcelain combines kaolin clay and petuntse fired at extreme kiln heat." },
    { category: "Technology", difficulty: "hard", question: "What cryptographic hash family includes SHA-256, widely used for digital signatures and integrity checks?", a: "Symmetric Cipher", b: "Secure Hash Algorithm", c: "Serial Host Array", d: "Socket Header Auth", correct: "b", explanation: "NIST published SHA-256 as part of the SHA-2 cryptographic hash standard." },
    { category: "Sports", difficulty: "hard", question: "Which rowing university rivalry has been contested almost annually on London's Tideway since 1829?", a: "Harvard vs. Yale", b: "Oxford vs. Cambridge", c: "Eton vs. Harrow", d: "Durham vs. York", correct: "b", explanation: "The Boat Race pits Oxford and Cambridge eights along 4.2 miles of the River Thames." }
  ],
  round2: {
    tier100k: [
      { category: "History", difficulty: "r2_100k", question: "Which 16th-century Inca emperor was captured by Francisco Pizarro at Cajamarca in 1532?", a: "Pachacuti", b: "Atahualpa", c: "Huayna Capac", d: "Tupac Amaru", correct: "b", explanation: "Pizarro's ambush at Cajamarca seized Atahualpa despite a room-sized ransom of gold and silver." },
      { category: "Science", difficulty: "r2_100k", question: "Which gas law asserts that for a fixed gas at constant temperature, pressure varies inversely with volume?", a: "Charles's Law", b: "Boyle's Law", c: "Henry's Law", d: "Raoult's Law", correct: "b", explanation: "Robert Boyle published this inverse pressure-volume relationship in 1662." },
      { category: "Geography", difficulty: "r2_100k", question: "Which strait divides the Russian mainland from the island of Sakhalin near the Sea of Okhotsk?", a: "Bering Strait", b: "Tatar Strait", c: "Tsugaru Strait", d: "La Perouse Strait", correct: "b", explanation: "The Tatar Strait separates Sakhalin Island from mainland Siberia." },
      { category: "Literature", difficulty: "r2_100k", question: "Which Argentine writer authored the metaphysical short-story collection 'Ficciones'?", a: "Julio Cortazar", b: "Jorge Luis Borges", c: "Adolfo Bioy Casares", d: "Ernesto Sabato", correct: "b", explanation: "Jorge Luis Borges explored labyrinths, mirrors, and infinite libraries across 'Ficciones' (1944)." }
    ],
    tier250k: [
      { category: "Politics", difficulty: "r2_250k", question: "Which 1648 sequence of diplomatic treaties concluded Europe's devastating Thirty Years' War?", a: "Peace of Utrecht", b: "Peace of Westphalia", c: "Congress of Vienna", d: "Treaty of Tilsit", correct: "b", explanation: "Signed at Munster and Osnabruck, Westphalia shaped the modern doctrine of state sovereignty." },
      { category: "Mathematics", difficulty: "r2_250k", question: "What irrational constant approximately equal to 1.618 is known as the Golden Ratio?", a: "Euler's number e", b: "Phi (φ)", c: "Feigenbaum constant", d: "Catalan's constant", correct: "b", explanation: "Phi equals (1 + √5) / 2 and appears naturally in pentagons and Fibonacci ratios." },
      { category: "Technology", difficulty: "r2_250k", question: "Which programming language introduced by John Backus at IBM in 1957 revolutionized scientific computing?", a: "COBOL", b: "FORTRAN", c: "Algol", d: "Pascal", correct: "b", explanation: "Short for Formula Translation, FORTRAN was the first widely adopted high-level compiled language." },
      { category: "Sports", difficulty: "r2_250k", question: "Which cycling classic finishes inside the concrete velodrome at Roubaix after brutal cobblestone sectors?", a: "Milan–San Remo", b: "Paris–Roubaix", c: "Liege–Bastogne–Liege", d: "Tour of Flanders", correct: "b", explanation: "Known as 'The Hell of the North', Paris–Roubaix awards winners a mounted cobblestone trophy." }
    ],
    tier500k: [
      { category: "Science", difficulty: "r2_500k", question: "Which physicist won the 1921 Nobel Prize for explaining the photoelectric effect rather than relativity?", a: "Max Planck", b: "Albert Einstein", c: "Hendrik Lorentz", d: "Arthur Eddington", correct: "b", explanation: "Einstein's 1905 light-quantum explanation of the photoelectric effect earned the 1921 Physics Nobel." },
      { category: "History", difficulty: "r2_500k", question: "Which ancient trade network linked Han China with the Mediterranean world through Central Asian oases?", a: "Amber Road", b: "Silk Road", c: "Incense Route", d: "Royal Road", correct: "b", explanation: "Named by Ferdinand von Richthofen in 1877, the Silk Road carried silk, paper, spices, and ideas." },
      { category: "Entertainment", difficulty: "r2_500k", question: "Which Swedish auteur directed the philosophical 1957 drama 'The Seventh Seal' featuring chess with Death?", a: "Carl Theodor Dreyer", b: "Ingmar Bergman", c: "Victor Sjostrom", d: "Lukas Moodysson", correct: "b", explanation: "Ingmar Bergman's 'The Seventh Seal' stars Max von Sydow as a medieval knight returning from the Crusades." },
      { category: "Geography", difficulty: "r2_500k", question: "Which arid salt flat spanning over 10,000 square kilometers in southwestern Bolivia is the world's largest?", a: "Bonneville Salt Flats", b: "Salar de Uyuni", c: "Etosha Pan", d: "Makgadikgadi Pan", correct: "b", explanation: "After rains, Salar de Uyuni becomes a mirror reflecting the sky and holds massive lithium reserves." }
    ],
    tier1m: [
      { category: "Mathematics", difficulty: "r2_1m", question: "Which French prodigy founded group theory at age 20 before dying in a duel in 1832?", a: "Evariste Galois", b: "Joseph Fourier", c: "Blaise Pascal", d: "Henri Poincare", correct: "a", explanation: "Galois connected field extensions and permutation groups to characterize solvable polynomial equations." },
      { category: "History", difficulty: "r2_1m", question: "Which 1494 treaty mediated by Pope Alexander VI divided newly explored non-European lands between Spain and Portugal?", a: "Treaty of Zaragoza", b: "Treaty of Tordesillas", c: "Peace of Cateau-Cambresis", d: "Edict of Nantes", correct: "b", explanation: "The meridian of Tordesillas placed most of the Americas in Spain's sphere and Brazil in Portugal's." },
      { category: "Literature", difficulty: "r2_1m", question: "Which 1966 novel by Jean Rhys serves as a prequel imagining Bertha Mason's youth before 'Jane Eyre'?", a: "Good Morning, Midnight", b: "Wide Sargasso Sea", c: "Orlando", d: "To the Lighthouse", correct: "b", explanation: "'Wide Sargasso Sea' reimagines Antoinette Cosway's life in colonial Jamaica." },
      { category: "Science", difficulty: "r2_1m", question: "Which German chemist devised the ring structure of benzene in 1865 after famously dreaming of an ouroboros?", a: "Justus von Liebig", b: "August Kekule", c: "Robert Bunsen", d: "Hermann Kolbe", correct: "b", explanation: "Kekule's cyclical six-carbon structure launched modern aromatic organic chemistry." }
    ]
  },
  switchPool: [
    { category: "General Knowledge", difficulty: "medium", question: "What astronomical phenomenon occurs twice yearly when day and night are nearly equal across Earth?", a: "Solstice", b: "Equinox", c: "Aphelion", d: "Precession", correct: "b", explanation: "Spring and autumn equinoxes occur when the Sun crosses directly above the celestial equator." },
    { category: "Science", difficulty: "medium", question: "Which empirical scale numbered 0 to 12 estimates marine wind speeds from calm seas to hurricane force?", a: "Fujita scale", b: "Beaufort scale", c: "Kelvin scale", d: "Saffir scale", correct: "b", explanation: "Sir Francis Beaufort standardized the wind-force scale in 1805 for Royal Navy vessels." },
    { category: "Geography", difficulty: "medium", question: "Which narrow mountainous country separates Austria and Switzerland along the Upper Rhine?", a: "Andorra", b: "Liechtenstein", c: "Luxembourg", d: "Monaco", correct: "b", explanation: "Liechtenstein is a doubly landlocked Alpine principality with Vaduz as its capital." },
    { category: "History", difficulty: "medium", question: "In which year did the Berlin Airlift begin delivering food and coal to blockaded West Berlin?", a: "1946", b: "1948", c: "1951", d: "1954", correct: "b", explanation: "Allied cargo planes supplied West Berlin continuously from June 1948 until May 1949." },
    { category: "Sports", difficulty: "medium", question: "In cricket, what name is given to dismissing a batter without letting them score a single run?", a: "Googly", b: "Duck", c: "Yorker", d: "Beamer", correct: "b", explanation: "Being out for zero runs is called a duck, derived from 'duck's egg' resembling the numeral 0." },
    { category: "Entertainment", difficulty: "medium", question: "Which Japanese animator co-founded Studio Ghibli and directed 'Spirited Away'?", a: "Mamoru Hosoda", b: "Hayao Miyazaki", c: "Makoto Shinkai", d: "Satoshi Kon", correct: "b", explanation: "'Spirited Away' (2001) won the Academy Award for Best Animated Feature." },
    { category: "Politics", difficulty: "medium", question: "Which international organization established in 1944 lends funds for long-term development infrastructure?", a: "NATO", b: "World Bank", c: "INTERPOL", d: "ASEAN", correct: "b", explanation: "Born at the Bretton Woods Conference, the World Bank finances infrastructure and poverty reduction." },
    { category: "Technology", difficulty: "medium", question: "Which markup format developed in the 1990s uses angle-bracket tags like <item> and </item> for structured data?", a: "CSV", b: "XML", c: "INI", d: "TOML", correct: "b", explanation: "XML (eXtensible Markup Language) encodes human- and machine-readable hierarchical documents." }
  ]
};

function validateShuffleQuestion(rawQ, roundNum, difficultyLabel) {
  if (!rawQ || typeof rawQ !== 'object') return null;
  const qText = decodeHtmlEntities(String(rawQ.question || rawQ.q || '')).trim();
  const aText = decodeHtmlEntities(String(rawQ.a || '')).trim();
  const bText = decodeHtmlEntities(String(rawQ.b || '')).trim();
  const cText = decodeHtmlEntities(String(rawQ.c || '')).trim();
  const dText = decodeHtmlEntities(String(rawQ.d || '')).trim();
  const corr = String(rawQ.correct || '').trim().toLowerCase();
  if (!qText || !aText || !bText || !cText || !dText) return null;
  if (!['a', 'b', 'c', 'd'].includes(corr)) return null;
  const uniqueOpts = new Set([aText.toLowerCase(), bText.toLowerCase(), cText.toLowerCase(), dText.toLowerCase()]);
  if (uniqueOpts.size !== 4) return null;

  const shuffled = randomizeQuestionOptions({
    category: decodeHtmlEntities(String(rawQ.category || 'General Knowledge')).trim() || 'General Knowledge',
    question: qText,
    a: aText,
    b: bText,
    c: cText,
    d: dText,
    correct: corr,
    explanation: rawQ.explanation ? String(rawQ.explanation).trim() : '',
  });
  const answerText = shuffled[shuffled.correct] || '';
  if (!shuffled.explanation) {
    shuffled.explanation = `The correct answer is "${answerText}".`;
  }
  shuffled.round = roundNum;
  shuffled.difficulty = difficultyLabel || rawQ.difficulty || (roundNum === 1 ? 'mixed' : 'escalating');
  return shuffled;
}

// Normalized fingerprint helper prevents near-duplicate stems (case/punctuation/whitespace)
function normalizeQuestionFingerprint(str) {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

// Track recently served questions so consecutive rounds never repeat
const recentQuestionTexts = [];
const MAX_RECENT_QUESTIONS = 400;

function recordRecentQuestions(questions) {
  if (!Array.isArray(questions)) return;
  for (const q of questions) {
    const fp = normalizeQuestionFingerprint(q && (q.question || q.q));
    if (fp && !recentQuestionTexts.includes(fp)) {
      recentQuestionTexts.push(fp);
    }
  }
  while (recentQuestionTexts.length > MAX_RECENT_QUESTIONS) {
    recentQuestionTexts.shift();
  }
}

function buildTopicKeywords(topicFilter) {
  const t = String(topicFilter || '').toLowerCase();
  if (!t || t === 'all') return [];
  const keywords = t.split(/[\s,&/+-]+/).filter(w => w.length >= 3);
  if (t.includes('science') || t.includes('space')) {
    keywords.push('planet', 'star', 'atom', 'element', 'chemical', 'galaxy', 'newton', 'einstein', 'biology', 'physics', 'oxygen', 'dna', 'astronomy', 'botany', 'solar', 'gravity');
  }
  if (t.includes('history') || t.includes('myth')) {
    keywords.push('war', 'empire', 'king', 'queen', 'century', 'treaty', 'ancient', 'dynasty', 'president', 'revolution', 'myth', 'greek', 'roman');
  }
  if (t.includes('geograph') || t.includes('world')) {
    keywords.push('capital', 'river', 'mountain', 'ocean', 'country', 'continent', 'island', 'desert', 'sea', 'currency', 'city');
  }
  if (t.includes('film') || t.includes('music') || t.includes('tv')) {
    keywords.push('film', 'movie', 'actor', 'director', 'oscar', 'song', 'music', 'album', 'band', 'singer', 'piano', 'symphony', 'television');
  }
  if (t.includes('literature') || t.includes('art')) {
    keywords.push('novel', 'author', 'book', 'poet', 'shakespeare', 'painting', 'artist', 'museum', 'sculpture', 'opera');
  }
  if (t.includes('sport') || t.includes('game')) {
    keywords.push('sport', 'olympic', 'world cup', 'chess', 'tennis', 'football', 'basketball', 'cricket', 'golf', 'stadium', 'marathon');
  }
  if (t.includes('tech') || t.includes('ai') || t.includes('computer') || t.includes('coding')) {
    keywords.push('computer', 'internet', 'software', 'silicon', 'code', 'algorithm', 'robot', 'laser', 'electric', 'invention', 'engine', 'phone', 'web', 'digital', 'satellite');
  }
  if (t.includes('nature') || t.includes('animal')) {
    keywords.push('animal', 'species', 'mammal', 'bird', 'fish', 'whale', 'ocean', 'forest', 'tree', 'plant', 'flower', 'insect', 'reptile', 'coral', 'habitat');
  }
  if (t.includes('food') || t.includes('travel') || t.includes('culture')) {
    keywords.push('food', 'dish', 'spice', 'cheese', 'coffee', 'tea', 'wine', 'cuisine', 'festival', 'language', 'tradition', 'landmark', 'capital', 'city', 'country');
  }
  return keywords;
}

function partitionPoolByTopic(pool, topicFilter) {
  const keywords = buildTopicKeywords(topicFilter);
  if (!keywords.length || !Array.isArray(pool) || pool.length === 0) {
    return { matching: [], rest: Array.isArray(pool) ? pool : [] };
  }
  const matching = [];
  const rest = [];
  for (const item of pool) {
    const hay = `${item.category || ''} ${item.question || ''}`.toLowerCase();
    if (keywords.some(k => hay.includes(k))) {
      matching.push(item);
    } else {
      rest.push(item);
    }
  }
  return { matching, rest };
}

function pickNonRepeating(pool, count, topicFilter = 'all') {
  const recentSet = new Set(recentQuestionTexts);
  const pickFromSegment = (seg, needed) => {
    if (needed <= 0 || !seg.length) return [];
    const fresh = seg.filter(q => !recentSet.has(normalizeQuestionFingerprint(q.question)));
    const picked = shuffleArray(fresh).slice(0, needed);
    if (picked.length < needed) {
      const usedSet = new Set(picked.map(q => normalizeQuestionFingerprint(q.question)));
      const rem = shuffleArray(seg.filter(q => !usedSet.has(normalizeQuestionFingerprint(q.question)))).slice(0, needed - picked.length);
      picked.push(...rem);
    }
    return picked;
  };

  let selected = [];
  if (topicFilter && topicFilter !== 'all') {
    const { matching, rest } = partitionPoolByTopic(pool, topicFilter);
    selected = pickFromSegment(matching, count);
    if (selected.length < count) {
      selected.push(...pickFromSegment(rest, count - selected.length));
    }
  } else {
    selected = pickFromSegment(pool, count);
  }
  return selected.map(randomizeQuestionOptions);
}

function normalizeDifficultyFilter(raw) {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'easy' || val === 'medium' || val === 'hard' || val === 'expert') return val;
  return 'progressive';
}

function dedupeQuestionsList(list, excludeSet = new Set()) {
  const normalizedExclude = new Set();
  for (const ex of excludeSet) {
    const fp = normalizeQuestionFingerprint(ex);
    if (fp) normalizedExclude.add(fp);
  }
  const seen = new Set();
  const out = [];
  for (const q of list) {
    const fp = normalizeQuestionFingerprint(q && q.question);
    if (fp && !seen.has(fp) && !normalizedExclude.has(fp)) {
      seen.add(fp);
      out.push(q);
    }
  }
  return out;
}

function normalizeTopicFilter(rawTopic) {
  const s = String(rawTopic || '').trim();
  if (!s || /^all$/i.test(s) || /^mixed$/i.test(s)) return 'all';
  return s.slice(0, 60);
}

function mapTopicToOpenTdbCategory(topicFilter) {
  const t = String(topicFilter || '').toLowerCase();
  if (!t || t === 'all') return null;
  if (t.includes('science') || t.includes('space') || t.includes('astro') || t.includes('physics') || t.includes('biology') || t.includes('chem')) return 17;
  if (t.includes('tech') || t.includes('computer') || t.includes('coding')) return 18;
  if (t.includes('history') || t.includes('myth')) return 23;
  if (t.includes('geograph') || t.includes('world') || t.includes('travel') || t.includes('capital')) return 22;
  if (t.includes('music')) return 12;
  if (t.includes('film') || t.includes('movie') || t.includes('cinema') || t.includes('tv')) return 11;
  if (t.includes('literature') || t.includes('book') || t.includes('art')) return 10;
  if (t.includes('sport')) return 21;
  if (t.includes('math')) return 19;
  if (t.includes('animal') || t.includes('nature')) return 27;
  if (t.includes('food') || t.includes('travel') || t.includes('culture')) return 9;
  return null;
}

function prioritizePoolByTopic(pool, topicFilter) {
  const { matching, rest } = partitionPoolByTopic(pool, topicFilter);
  if (!matching.length) return pool;
  return [...matching, ...rest];
}

function getPoolByDifficulty(difficultyFilter, excludeSet = new Set(), topicFilter = 'all') {
  let rawPool = [];
  if (difficultyFilter === 'easy') {
    rawPool = [...tier1Pool, ...gauntletFallbackPools[1], ...gauntletFallbackPools[2]];
  } else if (difficultyFilter === 'medium') {
    rawPool = [...tier2Pool, ...switchPool, ...gauntletFallbackPools[3]];
  } else if (difficultyFilter === 'hard') {
    rawPool = [...tier3Pool, ...gauntletFallbackPools[4], ...gauntletFallbackPools[5]];
  } else if (difficultyFilter === 'expert') {
    rawPool = [...gauntletFallbackPools[5], ...tier3Pool, ...gauntletFallbackPools[4]];
  }
  const filtered = dedupeQuestionsList(rawPool, excludeSet);
  const base = filtered.length > 0 ? filtered : dedupeQuestionsList(rawPool);
  return prioritizePoolByTopic(base, topicFilter);
}

// Generates a brand new, randomized game + switch questions with optional difficulty & topic pool filtering
function generateDynamicGameQuestions(mode = 'solo', batchSize = 50, excludeSet = new Set(), difficultyFilter = 'progressive', topicFilter = 'all') {
  const diff = normalizeDifficultyFilter(difficultyFilter);
  const topic = normalizeTopicFilter(topicFilter);

  if (diff !== 'progressive') {
    const pool = getPoolByDifficulty(diff, excludeSet, topic);
    if (mode === 'rapid_fire') {
      const targetCount = Math.min(Math.max(Number(batchSize) || 50, 1), pool.length);
      const questions = pickNonRepeating(pool, targetCount, topic);
      recordRecentQuestions(questions);
      return { questions, switchQuestions: [] };
    }
    if (mode === 'tournament_elimination') {
      const picked = pickNonRepeating(pool, 20, topic);
      const questions = picked.slice(0, 10);
      const switchQuestions = picked.slice(10, 20);
      recordRecentQuestions(questions);
      return {
        questions,
        switchQuestions: switchQuestions.length >= 10 ? switchQuestions : pickNonRepeating(pool, 10, topic)
      };
    }
    if (mode === 'gauntlet') {
      const picked = pickNonRepeating(pool, 21, topic);
      const r1 = picked.slice(0, 5).map(q => normalizeGauntletQuestion(q, 1, 'warm_up'));
      const r2 = picked.slice(5, 10).map(q => normalizeGauntletQuestion(q, 2, 'speed'));
      const r3 = picked.slice(10, 15).map(q => normalizeGauntletQuestion(q, 3, 'brain_breaker'));
      const r4 = picked.slice(15, 20).map(q => normalizeGauntletQuestion(q, 4, 'eliminator'));
      const r5 = picked.slice(20, 21).map(q => normalizeGauntletQuestion(q, 5, 'final_showdown'));
      const questions = [...r1, ...r2, ...r3, ...r4, ...r5];
      recordRecentQuestions(questions);
      return { questions, switchQuestions: [] };
    }
    // solo (15+15) or tournament_finale (10+10) with fixed difficulty filter
    const targetLen = mode === 'tournament_finale' ? 10 : 15;
    const picked = pickNonRepeating(pool, targetLen * 2, topic);
    const questions = picked.slice(0, targetLen);
    const switchQuestions = picked.slice(targetLen, targetLen * 2);
    recordRecentQuestions(questions);
    return {
      questions,
      switchQuestions: switchQuestions.length >= targetLen ? switchQuestions : pickNonRepeating(pool, targetLen, topic)
    };
  }

  if (mode === 'rapid_fire') {
    const combinedRaw = [...tier1Pool, ...tier2Pool, ...tier3Pool, ...switchPool];
    const deduped = dedupeQuestionsList(combinedRaw, excludeSet);
    const targetCount = Math.min(Math.max(Number(batchSize) || 50, 1), 50);
    const questions = pickNonRepeating(deduped.length > 0 ? deduped : combinedRaw, targetCount, topic);
    recordRecentQuestions(questions);
    return {
      questions,
      switchQuestions: []
    };
  }
  if (mode === 'tournament_elimination') {
    const t1 = pickNonRepeating(tier1Pool, 3, topic);
    const t2 = pickNonRepeating(tier2Pool, 4, topic);
    const t3 = pickNonRepeating(tier3Pool, 3, topic);
    const questions = [...t1, ...t2, ...t3];
    recordRecentQuestions(questions);
    return {
      questions,
      switchQuestions: pickNonRepeating(switchPool, 10, topic)
    };
  }
  if (mode === 'tournament_finale') {
    const t2 = pickNonRepeating(tier2Pool, 4, topic);
    const t3 = pickNonRepeating(tier3Pool, 6, topic);
    const questions = [...t2, ...t3];
    recordRecentQuestions(questions);
    return {
      questions,
      switchQuestions: pickNonRepeating(tier3Pool, 10, topic)
    };
  }
  if (mode === 'gauntlet') {
    const normalizedExclude = new Set();
    for (const ex of excludeSet) {
      const fp = normalizeQuestionFingerprint(ex);
      if (fp) normalizedExclude.add(fp);
    }
    const pickRound = (pool, count, roundNum, diffLabel) => {
      const filtered = pool.filter(q => !normalizedExclude.has(normalizeQuestionFingerprint(q.question)));
      const picked = pickNonRepeating(filtered.length >= count ? filtered : pool, count, topic);
      return picked.map(q => normalizeGauntletQuestion(q, roundNum, diffLabel));
    };
    const r1 = pickRound(gauntletFallbackPools[1], 5, 1, 'warm_up');
    const r2 = pickRound(gauntletFallbackPools[2], 5, 2, 'speed');
    const r3 = pickRound(gauntletFallbackPools[3], 5, 3, 'brain_breaker');
    const r4 = pickRound(gauntletFallbackPools[4], 5, 4, 'eliminator');
    const r5 = pickRound(gauntletFallbackPools[5], 1, 5, 'final_showdown');
    const questions = [...r1, ...r2, ...r3, ...r4, ...r5];
    recordRecentQuestions(questions);
    return {
      questions,
      switchQuestions: []
    };
  }
  if (mode === 'shuffle') {
    const usedStems = new Set();
    for (const ex of excludeSet) {
      const fp = normalizeQuestionFingerprint(ex);
      if (fp) usedStems.add(fp);
    }
    const takeUnique = (pool, count, roundNum, diffLabel) => {
      const out = [];
      const candidates = shuffleArray(prioritizePoolByTopic(pool, topic));
      for (const item of candidates) {
        if (out.length >= count) break;
        const validated = validateShuffleQuestion(item, roundNum, diffLabel || item.difficulty);
        const fp = validated ? normalizeQuestionFingerprint(validated.question) : '';
        if (validated && fp && !usedStems.has(fp)) {
          usedStems.add(fp);
          out.push(validated);
        }
      }
      if (out.length < count) {
        const relaxed = shuffleArray(pool);
        for (const item of relaxed) {
          if (out.length >= count) break;
          const validated = validateShuffleQuestion(item, roundNum, diffLabel || item.difficulty);
          const fp = validated ? normalizeQuestionFingerprint(validated.question) : '';
          if (validated && fp && !out.some(x => normalizeQuestionFingerprint(x.question) === fp) && !usedStems.has(fp)) {
            usedStems.add(fp);
            out.push(validated);
          }
        }
      }
      return out;
    };

    const r1Combined = [...SHUFFLE_FALLBACK_POOL.round1, ...tier1Pool, ...tier2Pool, ...tier3Pool];
    const r1Questions = shuffleArray(takeUnique(r1Combined, 10, 1, 'shuffled'));
    const r2_11 = takeUnique([...SHUFFLE_FALLBACK_POOL.round2.tier100k, ...tier2Pool], 1, 2, 'r2_100k');
    const r2_12 = takeUnique([...SHUFFLE_FALLBACK_POOL.round2.tier250k, ...tier2Pool, ...tier3Pool], 1, 2, 'r2_250k');
    const r2_13 = takeUnique([...SHUFFLE_FALLBACK_POOL.round2.tier500k, ...tier3Pool], 1, 2, 'r2_500k');
    const r2_14 = takeUnique([...SHUFFLE_FALLBACK_POOL.round2.tier1m, ...tier3Pool], 1, 2, 'r2_1m');
    const questions = [...r1Questions, ...r2_11, ...r2_12, ...r2_13, ...r2_14];
    const switchQuestions = takeUnique([...SHUFFLE_FALLBACK_POOL.switchPool, ...switchPool, ...SHUFFLE_FALLBACK_POOL.round1], 8, 0, 'switch');
    recordRecentQuestions(questions);
    return { questions, switchQuestions };
  }
  const t1 = pickNonRepeating(tier1Pool, 5, topic);
  const t2 = pickNonRepeating(tier2Pool, 5, topic);
  const t3 = pickNonRepeating(tier3Pool, 5, topic);
  const questions = [...t1, ...t2, ...t3];
  recordRecentQuestions(questions);
  return {
    questions,
    switchQuestions: pickNonRepeating(switchPool, 15, topic)
  };
}

const questionItemSchema = {
  type: Type.OBJECT,
  properties: {
    category: { type: Type.STRING, description: "Short trivia category name." },
    question: { type: Type.STRING, description: "Clear, factual trivia question." },
    a: { type: Type.STRING, description: "Option A text." },
    b: { type: Type.STRING, description: "Option B text." },
    c: { type: Type.STRING, description: "Option C text." },
    d: { type: Type.STRING, description: "Option D text." },
    correct: { type: Type.STRING, description: "Correct option letter: 'a', 'b', 'c', or 'd'." },
  },
  required: ["category", "question", "a", "b", "c", "d", "correct"],
};

const gauntletQuestionItemSchema = {
  type: Type.OBJECT,
  properties: {
    category: { type: Type.STRING, description: "Knowledge category name (e.g. Science, History, Geography, Literature, Astronomy, Technology, Arts, Sports)." },
    question: { type: Type.STRING, description: "Clear, factual, unambiguous multiple-choice question." },
    a: { type: Type.STRING, description: "Option A text." },
    b: { type: Type.STRING, description: "Option B text." },
    c: { type: Type.STRING, description: "Option C text." },
    d: { type: Type.STRING, description: "Option D text." },
    correct: { type: Type.STRING, description: "Correct option letter: 'a', 'b', 'c', or 'd'." },
    round: { type: Type.INTEGER, description: "Gauntlet round number 1 to 5." },
    difficulty: { type: Type.STRING, description: "Difficulty tag: warm_up, speed, brain_breaker, eliminator, or final_showdown." },
    explanation: { type: Type.STRING, description: "Concise 1-2 sentence factual explanation clarifying why the correct answer is right." },
  },
  required: ["category", "question", "a", "b", "c", "d", "correct", "round", "difficulty", "explanation"],
};

const shuffleQuestionItemSchema = {
  type: Type.OBJECT,
  properties: {
    category: { type: Type.STRING, description: "Knowledge category across History, Geography, Science, Technology, Sports, Literature, Entertainment, Mathematics, Politics, or General Knowledge." },
    question: { type: Type.STRING, description: "Clear, factual, unambiguous multiple-choice trivia question." },
    a: { type: Type.STRING, description: "Option A text." },
    b: { type: Type.STRING, description: "Option B text." },
    c: { type: Type.STRING, description: "Option C text." },
    d: { type: Type.STRING, description: "Option D text." },
    correct: { type: Type.STRING, description: "Correct option letter: 'a', 'b', 'c', or 'd'." },
    round: { type: Type.INTEGER, description: "1 for Round 1 (Shuffle Round Q1-Q10), 2 for Round 2 (Million-Dollar Round Q11-Q14), or 0 for switch question." },
    difficulty: { type: Type.STRING, description: "Difficulty tag: easy, medium, hard, r2_100k, r2_250k, r2_500k, r2_1m, or switch." },
    explanation: { type: Type.STRING, description: "Concise 1-2 sentence factual explanation clarifying why the correct answer is right." },
  },
  required: ["category", "question", "a", "b", "c", "d", "correct", "round", "difficulty", "explanation"],
};

// Decode HTML entities returned by OpenTDB
function decodeHtmlEntities(str) {
  if (!str || typeof str !== 'string') return '';
  const named = {
    '&quot;': '"', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&apos;': "'",
    '&#039;': "'", '&nbsp;': ' ', '&ndash;': '–', '&mdash;': '—',
    '&lsquo;': '‘', '&rsquo;': '’', '&ldquo;': '“', '&rdquo;': '”',
    '&hellip;': '…', '&deg;': '°', '&eacute;': 'é', '&egrave;': 'è',
    '&aacute;': 'á', '&iacute;': 'í', '&oacute;': 'ó', '&uacute;': 'ú',
    '&ntilde;': 'ñ', '&uuml;': 'ü', '&ouml;': 'ö', '&auml;': 'ä',
    '&ccedil;': 'ç', '&szlig;': 'ß', '&pi;': 'π', '&times;': '×',
  };
  return str
    .replace(/&[a-zA-Z0-9#]+;/g, (entity) => {
      if (named[entity]) return named[entity];
      if (entity.startsWith('&#x') || entity.startsWith('&#X')) {
        const code = parseInt(entity.slice(3, -1), 16);
        return isNaN(code) ? entity : String.fromCharCode(code);
      }
      if (entity.startsWith('&#')) {
        const code = parseInt(entity.slice(2, -1), 10);
        return isNaN(code) ? entity : String.fromCharCode(code);
      }
      return entity;
    });
}

// Persistent OpenTDB session token so live trivia questions never repeat across rounds
let openTdbSessionToken = null;
let openTdbBackoffUntil = 0;
let geminiBackoffUntil = 0;

function withTimeout(promise, ms, label = 'operation') {
  let timer = null;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`${label} timed out after ${ms}ms`);
      err.code = 'ETIMEDOUT';
      reject(err);
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function isNetworkOrTimeoutError(err) {
  if (!err) return false;
  const msg = `${err.name || ''} ${err.code || ''} ${err.message || ''}`;
  return /timeout|ETIMEDOUT|ENOTFOUND|ECONNREFUSED|ECONNRESET|fetch failed|abort|network/i.test(msg);
}

async function fetchJsonWithTimeout(url, ms = 2500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const resp = await fetch(url, { signal: controller.signal });
    return await resp.json();
  } finally {
    clearTimeout(timer);
  }
}

async function getOpenTdbToken(forceNew = false) {
  if (Date.now() < openTdbBackoffUntil) return null;
  if (openTdbSessionToken && !forceNew) return openTdbSessionToken;
  try {
    const data = await fetchJsonWithTimeout('https://opentdb.com/api_token.php?command=request', 2500);
    if (data && data.response_code === 0 && data.token) {
      openTdbSessionToken = data.token;
      return openTdbSessionToken;
    }
  } catch (e) {
    if (isNetworkOrTimeoutError(e)) {
      openTdbBackoffUntil = Date.now() + 120000;
    }
  }
  return null;
}

async function fetchOpenTdbBatch(amount, difficulty, categoryId = null) {
  if (Date.now() < openTdbBackoffUntil) return [];
  const token = await getOpenTdbToken(false);
  if (Date.now() < openTdbBackoffUntil) return [];
  const buildUrl = (tok, useCategory = true) => {
    let url = `https://opentdb.com/api.php?amount=${amount}&type=multiple`;
    if (difficulty) url += `&difficulty=${difficulty}`;
    if (useCategory && categoryId) url += `&category=${categoryId}`;
    if (tok) url += `&token=${encodeURIComponent(tok)}`;
    return url;
  };

  let data;
  try {
    data = await fetchJsonWithTimeout(buildUrl(token, true), 2500);

    // If session token is exhausted (code 4) or invalid (code 3), request a fresh token and retry once
    if (data && (data.response_code === 3 || data.response_code === 4)) {
      const freshToken = await getOpenTdbToken(true);
      data = await fetchJsonWithTimeout(buildUrl(freshToken, true), 2500);
    }

    // If category-specific request returned insufficient results (code 1), retry without category lock
    if (categoryId && (!data || data.response_code !== 0 || !Array.isArray(data.results) || data.results.length < Math.min(amount, 3))) {
      data = await fetchJsonWithTimeout(buildUrl(token, false), 2500);
    }
  } catch (e) {
    if (isNetworkOrTimeoutError(e)) {
      openTdbBackoffUntil = Date.now() + 120000;
    }
    return [];
  }

  if (!data || data.response_code !== 0 || !Array.isArray(data.results)) {
    return [];
  }

  return data.results.map((item) => {
    const raw = {
      category: decodeHtmlEntities(item.category || 'General Knowledge').replace(/^Entertainment:\s*|^Science:\s*/i, ''),
      question: decodeHtmlEntities(item.question || ''),
      a: decodeHtmlEntities(item.correct_answer || ''),
      b: decodeHtmlEntities((item.incorrect_answers && item.incorrect_answers[0]) || ''),
      c: decodeHtmlEntities((item.incorrect_answers && item.incorrect_answers[1]) || ''),
      d: decodeHtmlEntities((item.incorrect_answers && item.incorrect_answers[2]) || ''),
      correct: 'a',
    };
    return randomizeQuestionOptions(raw);
  });
}

async function generateLiveOpenTdbQuestions(mode = 'solo', batchSize = 50, excludeSet = new Set(), difficultyFilter = 'progressive', topicFilter = 'all') {
  const diff = normalizeDifficultyFilter(difficultyFilter);
  const topicCatId = mapTopicToOpenTdbCategory(topicFilter);
  try {
    if (diff !== 'progressive') {
      if (mode === 'rapid_fire') {
        const count = Math.min(Math.max(Number(batchSize) || 50, 10), 50);
        const rawBatch = await fetchOpenTdbBatch(count, diff, topicCatId);
        const filtered = rawBatch.filter(q => !excludeSet.has((q.question || '').trim()));
        if (filtered.length >= 15) {
          recordRecentQuestions(filtered);
          return { questions: filtered.slice(0, count), switchQuestions: [] };
        }
      } else if (mode === 'tournament_elimination') {
        const batch = await fetchOpenTdbBatch(10, diff, topicCatId);
        if (batch.length >= 10) {
          recordRecentQuestions(batch);
          return {
            questions: batch.slice(0, 10),
            switchQuestions: pickNonRepeating(getPoolByDifficulty(diff, excludeSet, topicFilter), 10, topicFilter),
          };
        }
      } else if (mode === 'gauntlet') {
        const rawBatch = await fetchOpenTdbBatch(25, diff, topicCatId);
        const nichePattern = /video games|anime|manga|musicals|board games|comics|cartoon/i;
        const cleanMainstream = rawBatch.filter(q => !excludeSet.has((q.question || '').trim()) && !nichePattern.test(q.category || ''));
        const usable = cleanMainstream.length >= 21 ? cleanMainstream : rawBatch.filter(q => !excludeSet.has((q.question || '').trim()));
        if (usable.length >= 10) {
          const fallbackDiffPool = getPoolByDifficulty(diff, excludeSet, topicFilter);
          const merged = [...usable];
          for (const fq of fallbackDiffPool) {
            if (merged.length >= 21) break;
            if (!merged.some(m => m.question === fq.question)) {
              merged.push(fq);
            }
          }
          const r1 = merged.slice(0, 5).map(q => normalizeGauntletQuestion(q, 1, 'warm_up'));
          const remaining = merged.slice(5);
          const speedRaw = [...remaining].sort((a, b) => (a.question || '').length - (b.question || '').length).slice(0, 5);
          const rest = remaining.filter(q => !speedRaw.includes(q));
          const r2 = speedRaw.map(q => normalizeGauntletQuestion(q, 2, 'speed'));
          const r3 = rest.slice(0, 5).map(q => normalizeGauntletQuestion(q, 3, 'brain_breaker'));
          const r4 = rest.slice(5, 10).map(q => normalizeGauntletQuestion(q, 4, 'eliminator'));
          const r5 = rest.slice(10, 11).map(q => normalizeGauntletQuestion(q, 5, 'final_showdown'));
          const combined = [...r1, ...r2, ...r3, ...r4, ...r5];
          if (combined.length >= 21) {
            recordRecentQuestions(combined);
            return { questions: combined, switchQuestions: [] };
          }
        }
      } else if (mode === 'shuffle') {
        const [mixedBatch, hardBatch, swBatch] = await Promise.all([
          fetchOpenTdbBatch(12, diff, topicCatId),
          fetchOpenTdbBatch(6, diff, topicCatId),
          fetchOpenTdbBatch(8, diff, topicCatId),
        ]);
        const seenStems = new Set(excludeSet);
        const r1Out = [];
        for (const q of shuffleArray(mixedBatch)) {
          if (r1Out.length >= 10) break;
          const v = validateShuffleQuestion(q, 1, diff);
          if (v && !seenStems.has(v.question)) {
            seenStems.add(v.question);
            r1Out.push(v);
          }
        }
        const r2Tiers = ['r2_100k', 'r2_250k', 'r2_500k', 'r2_1m'];
        const r2Out = [];
        for (const q of hardBatch) {
          if (r2Out.length >= 4) break;
          const v = validateShuffleQuestion(q, 2, r2Tiers[r2Out.length]);
          if (v && !seenStems.has(v.question)) {
            seenStems.add(v.question);
            r2Out.push(v);
          }
        }
        const fallback = generateDynamicGameQuestions('shuffle', 14, seenStems, diff, topicFilter);
        for (const fq of fallback.questions.filter(x => x.round === 1)) {
          if (r1Out.length >= 10) break;
          if (!seenStems.has(fq.question)) {
            seenStems.add(fq.question);
            r1Out.push(fq);
          }
        }
        for (const fq of fallback.questions.filter(x => x.round === 2)) {
          if (r2Out.length >= 4) break;
          if (!seenStems.has(fq.question)) {
            seenStems.add(fq.question);
            r2Out.push(fq);
          }
        }
        if (r1Out.length === 10 && r2Out.length === 4) {
          const combined = [...shuffleArray(r1Out), ...r2Out];
          const swOut = swBatch.map(s => validateShuffleQuestion(s, 0, 'switch')).filter(s => s && !seenStems.has(s.question));
          recordRecentQuestions(combined);
          return {
            questions: combined,
            switchQuestions: swOut.length >= 4 ? swOut : fallback.switchQuestions,
          };
        }
      } else {
        // solo (15+15) or tournament_finale (10+10) filtered to chosen difficulty
        const targetLen = mode === 'tournament_finale' ? 10 : 15;
        const [mainBatch, switchBatch] = await Promise.all([
          fetchOpenTdbBatch(targetLen, diff, topicCatId),
          fetchOpenTdbBatch(targetLen, diff, topicCatId),
        ]);
        if (mainBatch.length >= targetLen) {
          recordRecentQuestions(mainBatch);
          return {
            questions: mainBatch.slice(0, targetLen),
            switchQuestions: switchBatch.length >= targetLen ? switchBatch.slice(0, targetLen) : pickNonRepeating(getPoolByDifficulty(diff, excludeSet, topicFilter), targetLen, topicFilter),
          };
        }
      }
      return null;
    }

    if (mode === 'rapid_fire') {
      // Rapid Fire: single 50-question mixed-difficulty OpenTDB request avoids 5s rate limits
      const count = Math.min(Math.max(Number(batchSize) || 50, 10), 50);
      const rawBatch = await fetchOpenTdbBatch(count, null, topicCatId);
      const filtered = rawBatch.filter(q => !excludeSet.has((q.question || '').trim()));
      if (filtered.length >= 15) {
        recordRecentQuestions(filtered);
        return {
          questions: filtered.slice(0, count),
          switchQuestions: [],
        };
      }
    } else if (mode === 'tournament_finale') {
      // 10-question Finale: 100% HARD questions — significantly tougher than the Elimination Round
      const [hardMain, hardSwitch] = await Promise.all([
        fetchOpenTdbBatch(10, 'hard', topicCatId),
        fetchOpenTdbBatch(10, 'hard', topicCatId),
      ]);
      if (hardMain.length >= 10) {
        recordRecentQuestions(hardMain);
        return {
          questions: hardMain.slice(0, 10),
          switchQuestions: hardSwitch.length >= 10 ? hardSwitch.slice(0, 10) : pickNonRepeating(tier3Pool, 10, topicFilter),
        };
      }
    } else if (mode === 'tournament_elimination') {
      // Elimination Round: progressive easy (3) -> medium (4) -> hard (3)
      const [easy, medium, hard] = await Promise.all([
        fetchOpenTdbBatch(3, 'easy', topicCatId),
        fetchOpenTdbBatch(4, 'medium', topicCatId),
        fetchOpenTdbBatch(3, 'hard', topicCatId),
      ]);
      const combined = [...easy, ...medium, ...hard];
      if (combined.length >= 10) {
        recordRecentQuestions(combined);
        return {
          questions: combined.slice(0, 10),
          switchQuestions: pickNonRepeating(switchPool, 10, topicFilter),
        };
      }
    } else if (mode === 'gauntlet') {
      // The Gauntlet: Balanced & accessible 5-round progression (mainstream knowledge categories, short Speed Round prompts)
      const [easy, medium, hard] = await Promise.all([
        fetchOpenTdbBatch(25, 'easy'),
        fetchOpenTdbBatch(25, 'medium'),
        fetchOpenTdbBatch(10, 'hard'),
      ]);
      const nichePattern = /video games|anime|manga|musicals|board games|comics|cartoon/i;
      const filterMainstream = (list) => {
        const filtered = list.filter(q => !excludeSet.has((q.question || '').trim()) && !nichePattern.test(q.category || ''));
        return filtered.length > 0 ? filtered : list.filter(q => !excludeSet.has((q.question || '').trim()));
      };
      const cleanEasy = filterMainstream(easy);
      const cleanMed = filterMainstream(medium);
      const cleanHard = filterMainstream(hard);

      const r1Raw = cleanEasy.length >= 5 ? cleanEasy.slice(0, 5) : pickNonRepeating(gauntletFallbackPools[1], 5);
      // Speed Round (10s timer): choose concise remaining easy (or shortest medium) questions so players can read quickly
      const remainingEasy = cleanEasy.slice(5);
      const speedCandidates = remainingEasy.length >= 5
        ? [...remainingEasy].sort((a, b) => (a.question || '').length - (b.question || '').length).slice(0, 5)
        : (cleanEasy.length + cleanMed.length >= 10
          ? [...remainingEasy, ...[...cleanMed].sort((a, b) => (a.question || '').length - (b.question || '').length)].slice(0, 5)
          : pickNonRepeating(gauntletFallbackPools[2], 5));

      const availMed = cleanMed.filter(q => !speedCandidates.includes(q));
      const r3Raw = availMed.length >= 5 ? availMed.slice(0, 5) : pickNonRepeating(gauntletFallbackPools[3], 5);
      const r4Med = availMed.slice(5);
      const r4Raw = r4Med.length >= 5
        ? r4Med.slice(0, 5)
        : (r4Med.length + cleanHard.length >= 5 && cleanHard.length > 0
          ? [...r4Med, ...cleanHard.slice(0, 5 - r4Med.length)]
          : pickNonRepeating(gauntletFallbackPools[4], 5));
      const unusedHard = cleanHard.filter(q => !r4Raw.includes(q));
      const r5Raw = unusedHard.length >= 1
        ? unusedHard.slice(0, 1)
        : (availMed.length > 5 + r4Med.length ? availMed.slice(5 + r4Med.length, 6 + r4Med.length) : pickNonRepeating(gauntletFallbackPools[5], 1));

      const r1 = r1Raw.map(q => normalizeGauntletQuestion(q, 1, 'warm_up'));
      const r2 = speedCandidates.map(q => normalizeGauntletQuestion(q, 2, 'speed'));
      const r3 = r3Raw.map(q => normalizeGauntletQuestion(q, 3, 'brain_breaker'));
      const r4 = r4Raw.map(q => normalizeGauntletQuestion(q, 4, 'eliminator'));
      const r5 = r5Raw.map(q => normalizeGauntletQuestion(q, 5, 'final_showdown'));
      if (easy.length >= 3 || medium.length >= 3) {
        const combined = [...r1, ...r2, ...r3, ...r4, ...r5];
        recordRecentQuestions(combined);
        return {
          questions: combined,
          switchQuestions: [],
        };
      }
    } else if (mode === 'shuffle') {
      const [mixedBatch, hardBatch, swBatch] = await Promise.all([
        fetchOpenTdbBatch(15, null, topicCatId),
        fetchOpenTdbBatch(8, 'hard', topicCatId),
        fetchOpenTdbBatch(8, 'medium', topicCatId),
      ]);
      const seenStems = new Set(excludeSet);
      const r1Out = [];
      for (const q of shuffleArray(mixedBatch)) {
        if (r1Out.length >= 10) break;
        const v = validateShuffleQuestion(q, 1, 'shuffled');
        if (v && !seenStems.has(v.question)) {
          seenStems.add(v.question);
          r1Out.push(v);
        }
      }
      const r2Tiers = ['r2_100k', 'r2_250k', 'r2_500k', 'r2_1m'];
      const r2Out = [];
      for (const q of hardBatch) {
        if (r2Out.length >= 4) break;
        const v = validateShuffleQuestion(q, 2, r2Tiers[r2Out.length]);
        if (v && !seenStems.has(v.question)) {
          seenStems.add(v.question);
          r2Out.push(v);
        }
      }
      const fallback = generateDynamicGameQuestions('shuffle', 14, seenStems, difficultyFilter, topicFilter);
      for (const fq of fallback.questions.filter(x => x.round === 1)) {
        if (r1Out.length >= 10) break;
        if (!seenStems.has(fq.question)) {
          seenStems.add(fq.question);
          r1Out.push(fq);
        }
      }
      for (const fq of fallback.questions.filter(x => x.round === 2)) {
        if (r2Out.length >= 4) break;
        if (!seenStems.has(fq.question)) {
          seenStems.add(fq.question);
          r2Out.push(fq);
        }
      }
      const swOut = [];
      for (const sq of [...swBatch, ...fallback.switchQuestions]) {
        if (swOut.length >= 8) break;
        const v = validateShuffleQuestion(sq, 0, 'switch');
        if (v && !seenStems.has(v.question)) {
          seenStems.add(v.question);
          swOut.push(v);
        }
      }
      if (r1Out.length === 10 && r2Out.length === 4) {
        const combined = [...shuffleArray(r1Out), ...r2Out];
        recordRecentQuestions(combined);
        return {
          questions: combined,
          switchQuestions: swOut.length >= 4 ? swOut : fallback.switchQuestions,
        };
      }
    } else {
      // Solo 15-question mode: progressive easy (5) -> medium (5) -> hard (5) + 15 switch
      const [easy, medium, hard, sw] = await Promise.all([
        fetchOpenTdbBatch(5, 'easy', topicCatId),
        fetchOpenTdbBatch(5, 'medium', topicCatId),
        fetchOpenTdbBatch(5, 'hard', topicCatId),
        fetchOpenTdbBatch(15, 'medium', topicCatId),
      ]);
      const combined = [...easy, ...medium, ...hard];
      if (combined.length >= 15) {
        recordRecentQuestions(combined);
        return {
          questions: combined.slice(0, 15),
          switchQuestions: sw.length >= 10 ? sw.slice(0, 15) : pickNonRepeating(switchPool, 15),
        };
      }
    }
  } catch (e) {
    // Fall through to local pool if offline
  }
  return null;
}

// POST /api/generate-questions - Generates a brand new progressively tougher (or host/topic-filtered) set of questions
app.post('/api/generate-questions', async (req, res) => {
  const body = req.body || {};
  const isHard10Q = !!(body.format === '10q' || body.mode === 'tournament_finale' || (!body.mode && body.difficulty === 'hard'));
  const mode = body.mode || (isHard10Q ? 'tournament_finale' : 'solo');
  const difficultyFilter = normalizeDifficultyFilter(body.difficultyFilter);
  const topicFilter = normalizeTopicFilter(body.topic);
  const requestedBatchSize = Math.min(Math.max(Number(body.batchSize) || 50, 10), 50);
  const excludeArray = Array.isArray(body.excludeQuestions) ? body.excludeQuestions.slice(-100) : [];
  const excludeSet = new Set(excludeArray.map(q => String(q || '').trim()).filter(Boolean));
  const roundNonce = `${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
  const avoidList = [...new Set([...recentQuestionTexts.slice(-60), ...excludeArray])].slice(-80);
  const avoidInstruction = avoidList.length > 0
    ? `\nDo NOT repeat or closely paraphrase any of these recently asked questions:\n- ${avoidList.join('\n- ')}\n`
    : '';
  const diffDirective = difficultyFilter === 'easy'
    ? `\nHOST DIFFICULTY OVERRIDE — EASY POOL ONLY: Every single question generated MUST be approachable, widely known Easy-level trivia suitable for casual players.`
    : (difficultyFilter === 'medium'
      ? `\nHOST DIFFICULTY OVERRIDE — MEDIUM POOL ONLY: Every single question generated MUST be solid Medium/Intermediate general-knowledge trivia (avoid trivial warmups and ultra-obscure academic minutiae).`
      : (difficultyFilter === 'hard'
        ? `\nHOST DIFFICULTY OVERRIDE — HARD POOL ONLY: Every single question generated MUST be Hard, genuinely challenging championship-caliber trivia across the entire set.`
        : (difficultyFilter === 'expert'
          ? `\nHOST DIFFICULTY OVERRIDE — EXPERT GRANDMASTER POOL ONLY: Every single question generated MUST be elite, encyclopedic, championship-finalist trivia (zero warmups, zero basic pop facts) with crystal-clear unambiguous answers.`
          : '')));
  const topicDirective = topicFilter !== 'all'
    ? `\nQUIZ TOPIC FOCUS — "${topicFilter}": Focus heavily (at least 80% of questions) on "${topicFilter}" while keeping every question 100% factually verified, clear, and escalating smoothly in difficulty.`
    : '';

  try {
    const ai = Date.now() >= geminiBackoffUntil ? getGeminiClient() : null;
    // Priority 1: Gemini AI live generation (when GEMINI_API_KEY is configured and responsive)
    if (ai) {
      try {
        let prompt = '';
        let expectedMin = 15;
        let needSwitch = true;

        if (mode === 'rapid_fire') {
          const rfCount = Math.min(requestedBatchSize, 35);
          expectedMin = Math.min(rfCount, 20);
          needSwitch = false;
          prompt = `Round Session ID: ${roundNonce}
Generate a BRAND NEW, fast-paced batch of ${rfCount} Who Wants To Be A Millionaire Rapid Fire trivia questions.
Every question must be concise, crisp, unambiguous, factually verified, and span wide-ranging trivia (science, world history, geography, cinema, music, sports, literature, pop culture, inventions, space, nature).
Mix difficulty smoothly from approachable warmups to clever curveballs.${topicDirective}${diffDirective}${avoidInstruction}
Return a JSON object with a "questions" array of exactly ${rfCount} items.`;
        } else if (mode === 'tournament_elimination') {
          expectedMin = 10;
          needSwitch = false;
          prompt = `Round Session ID: ${roundNonce}
Generate a BRAND NEW set of 10 Who Wants To Be A Millionaire Tournament Elimination questions.
Every single question must be fresh, factually verified, unambiguous, and cover diverse topics (world history, science, geography, literature, arts, sports, economics, space, technology, culture).
STRICTLY ESCALATING DIFFICULTY:
- Q1 to Q3: Accessible warmup trivia.
- Q4 to Q6: Moderate-to-challenging general knowledge.
- Q7 to Q8: Challenging intermediate trivia.
- Q9 to Q10: Hard specialist knockout questions.${topicDirective}${diffDirective}${avoidInstruction}
Return a JSON object with a "questions" array of exactly 10 items.`;
        } else if (mode === 'tournament_finale') {
          expectedMin = 10;
          prompt = `Round Session ID: ${roundNonce}
Generate a BRAND NEW set of exactly 10 BRUTALLY TOUGH, championship-level Who Wants To Be A Millionaire questions for the 10-question $1 Million Finale and 10 equally hard alternative switch questions.
These 10-question Finale questions MUST be SIGNIFICANTLY TOUGHER than the Elimination Round — zero easy or moderate warmups!
The game is played in US Dollars (from $1,000 up to $1,000,000 in 10 questions). Span deep global history, science, literature, music, geography, economics, and culture.
STRICTLY ESCALATING GRANDMASTER DIFFICULTY:
- Q1 to Q3 ($1,000 – $5,000): Already hard specialist trivia (deep world history, advanced science, niche geography, economics, classical literature).
- Q4 to Q6 ($10,000 – $50,000): Very hard expert trivia (lesser-known historical treaties, Nobel laureates, astrophysics, rare biological/chemical facts).
- Q7 to Q8 ($100,000 – $250,000): Elite championship difficulty requiring deep academic/encyclopedic knowledge.
- Q9 to Q10 ($500,000 – $1 MILLION): Grandmaster / $1 MILLION finale difficulty — genuinely formidable, obscure-yet-unambiguous facts.${topicDirective}${diffDirective}${avoidInstruction}
Return a JSON object with "questions" (exactly 10 items) and "switchQuestions" (exactly 10 items).`;
        } else if (mode === 'gauntlet') {
          expectedMin = 21;
          needSwitch = false;
          prompt = `Round Session ID: ${roundNonce}
Generate a BRAND NEW, non-repeating set of 21 enjoyable, mainstream general-knowledge questions for THE GAUNTLET mode of Who Wants To Be A Millionaire, spanning well-known categories (Science, History, Geography, Literature, Space, Everyday Technology, Arts & Music, Nature, Sports).
Avoid obscure specialist minutiae, hyper-niche pop-culture dates, or PhD-level trivia—questions should feel fair, rewarding, and progressively challenging:
- Items 1–5 (round: 1, difficulty: "warm_up"): 5 VERY EASY household general knowledge warm-up questions (famous landmarks, everyday science, well-known geography/animals; 15s timer).
- Items 6–10 (round: 2, difficulty: "speed"): 5 EASY-to-LIGHT-MODERATE, very short 1-line quick-recall questions ideal for a fast 10-second speed round.
- Items 11–15 (round: 3, difficulty: "brain_breaker"): 5 FAIR MODERATE trivia questions (high-school science, well-known history, world capitals, classic books/art; 20s timer).
- Items 16–20 (round: 4, difficulty: "eliminator"): 5 SOLID UPPER-MODERATE general knowledge questions—solvable by well-read players without obscure trivia (15s timer).
- Item 21 (round: 5, difficulty: "final_showdown"): 1 challenging yet fair championship question on a famous historical milestone, scientific discovery, or classic work (30s timer).
Every question MUST be factually verified, have 4 unambiguous options (a, b, c, d), and include a clear 1–2 sentence "explanation" clarifying why the correct answer is right.${topicDirective}${diffDirective}${avoidInstruction}
Return a JSON object with a "questions" array of exactly 21 items.`;
        } else if (mode === 'shuffle') {
          expectedMin = 14;
          needSwitch = true;
          prompt = `Round Session ID: ${roundNonce}
Generate a BRAND NEW, completely non-repeating set of 14 Who Wants To Be A Millionaire – SHUFFLE FORMAT (2010–2011) questions plus 6 reserve switchQuestions.
Ensure wide coverage across ALL TEN knowledge domains: History, Geography, Science, Technology, Sports, Literature, Entertainment, Mathematics, Politics, and General Knowledge.
REQUIRED STRUCTURE:
- Items 1–10 (round: 1, The Shuffle Round): 10 general-knowledge questions with RANDOMLY SHUFFLED difficulties (mix easy, medium, and hard unpredictability across positions 1–10 — do NOT escalate sequentially in Round 1).
- Items 11–14 (round: 2, The Million-Dollar Round): 4 STRICTLY ESCALATING questions:
  * Item 11 (difficulty: "r2_100k", $100,000 milestone): solid medium-hard challenge.
  * Item 12 (difficulty: "r2_250k", $250,000 milestone): hard specialist question.
  * Item 13 (difficulty: "r2_500k", $500,000 milestone): very hard elite trivia.
  * Item 14 (difficulty: "r2_1m", $1,000,000 milestone): grandmaster championship question.
- "switchQuestions": 6 diverse reserve questions (round: 0, difficulty: "switch") distinct from all 14 main questions.
VALIDATION RULES:
- Every question MUST be factually verified, have 4 distinct non-empty options (a, b, c, d), exactly 1 correct letter ('a'|'b'|'c'|'d'), zero duplicate questions, and a concise 1–2 sentence factual "explanation".${topicDirective}${diffDirective}${avoidInstruction}
Return a JSON object with "questions" (14 items) and "switchQuestions" (6 items).`;
        } else {
          expectedMin = 15;
          prompt = `Round Session ID: ${roundNonce}
Generate a BRAND NEW set of 15 Who Wants To Be A Millionaire Solo Hot Seat questions and 15 alternative switch questions for the "Switch the Question" lifeline.
The game is played in US Dollars (from $500 up to $1,000,000).
Span diverse trivia: world history, geography, science & technology, cinema & arts, sports, literature, economics, music, and nature.
STRICTLY ESCALATING DIFFICULTY as the player climbs the money tree:
- Q1 to Q3 ($500 – $1,500): Easy, fun, accessible trivia.
- Q4 to Q5 ($2,000 – $2,500): Moderate general knowledge.
- Q6 to Q8 ($5,000 – $20,000): Challenging intermediate trivia.
- Q9 to Q11 ($30,000 – $75,000): Hard specialist knowledge.
- Q12 to Q15 ($125,000 – $1,000,000): Very hard to brutal grandmaster / $1 MILLION difficulty.${topicDirective}${diffDirective}${avoidInstruction}
Return a JSON object with "questions" (15 items) and "switchQuestions" (15 items).`;
        }

        const itemSchema = mode === 'gauntlet'
          ? gauntletQuestionItemSchema
          : (mode === 'shuffle' ? shuffleQuestionItemSchema : questionItemSchema);
        const schemaProperties = {
          questions: {
            type: Type.ARRAY,
            items: itemSchema,
          }
        };
        const requiredFields = ["questions"];
        if (needSwitch) {
          schemaProperties.switchQuestions = {
            type: Type.ARRAY,
            items: itemSchema,
          };
          requiredFields.push("switchQuestions");
        }

        const response = await withTimeout(
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: schemaProperties,
                required: requiredFields,
              },
            }
          }),
          5000,
          'gemini-generate-questions'
        );

        const cleaned = (response.text || '').replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
        const parsed = JSON.parse(cleaned);

        if (parsed && Array.isArray(parsed.questions) && parsed.questions.length >= expectedMin) {
          if (mode === 'shuffle') {
            const seen = new Set(excludeSet);
            const rawList = parsed.questions;
            const r1Valid = [];
            const r2Valid = [];
            const r2Tiers = ['r2_100k', 'r2_250k', 'r2_500k', 'r2_1m'];
            rawList.forEach((item, idx) => {
              const targetRound = (item && item.round === 2) || idx >= 10 ? 2 : 1;
              if (targetRound === 1 && r1Valid.length < 10) {
                const v = validateShuffleQuestion(item, 1, item.difficulty || 'shuffled');
                if (v && !seen.has(v.question)) {
                  seen.add(v.question);
                  r1Valid.push(v);
                }
              } else if (r2Valid.length < 4) {
                const v = validateShuffleQuestion(item, 2, r2Tiers[r2Valid.length]);
                if (v && !seen.has(v.question)) {
                  seen.add(v.question);
                  r2Valid.push(v);
                }
              }
            });
            const fallbackFill = generateDynamicGameQuestions('shuffle', 14, seen, difficultyFilter, topicFilter);
            for (const fq of fallbackFill.questions.filter(x => x.round === 1)) {
              if (r1Valid.length >= 10) break;
              if (!seen.has(fq.question)) {
                seen.add(fq.question);
                r1Valid.push(fq);
              }
            }
            for (const fq of fallbackFill.questions.filter(x => x.round === 2)) {
              if (r2Valid.length >= 4) break;
              if (!seen.has(fq.question)) {
                seen.add(fq.question);
                r2Valid.push(fq);
              }
            }
            const swValid = [];
            const rawSw = Array.isArray(parsed.switchQuestions) ? parsed.switchQuestions : [];
            for (const sq of [...rawSw, ...fallbackFill.switchQuestions]) {
              if (swValid.length >= 8) break;
              const v = validateShuffleQuestion(sq, 0, 'switch');
              if (v && !seen.has(v.question)) {
                seen.add(v.question);
                swValid.push(v);
              }
            }
            const finalShuffle = [...shuffleArray(r1Valid.slice(0, 10)), ...r2Valid.slice(0, 4)];
            recordRecentQuestions(finalShuffle);
            return res.json({
              success: true,
              source: 'gemini-4-hydrogen',
              mode,
              difficultyFilter,
              topic: topicFilter,
              questions: finalShuffle,
              switchQuestions: swValid
            });
          }

          const sliceLimit = mode === 'rapid_fire' ? requestedBatchSize : ((mode === 'tournament_elimination' || mode === 'tournament_finale') ? 10 : (mode === 'gauntlet' ? 21 : 15));
          const switchLimit = mode === 'tournament_finale' ? 10 : 15;
          const finalQuestions = parsed.questions.slice(0, sliceLimit).map((q, idx) => {
            if (mode === 'gauntlet') {
              const rNum = idx < 5 ? 1 : idx < 10 ? 2 : idx < 15 ? 3 : idx < 20 ? 4 : 5;
              const dMap = { 1: 'warm_up', 2: 'speed', 3: 'brain_breaker', 4: 'eliminator', 5: 'final_showdown' };
              return normalizeGauntletQuestion(q, rNum, dMap[rNum]);
            }
            return randomizeQuestionOptions(q);
          });
          recordRecentQuestions(finalQuestions);
          const finalSwitch = !needSwitch ? [] : (Array.isArray(parsed.switchQuestions) && parsed.switchQuestions.length >= 10)
            ? parsed.switchQuestions.slice(0, switchLimit).map(randomizeQuestionOptions)
            : pickNonRepeating(mode === 'tournament_finale' ? tier3Pool : switchPool, switchLimit);
          return res.json({
            success: true,
            source: 'gemini-4-hydrogen',
            mode,
            difficultyFilter,
            topic: topicFilter,
            questions: finalQuestions,
            switchQuestions: finalSwitch
          });
        }
      } catch (apiError) {
        if (isNetworkOrTimeoutError(apiError)) {
          geminiBackoffUntil = Date.now() + 120000;
        }
        handleGeminiError('generate-questions', apiError);
      }
    }

    // Priority 2: Live OpenTDB API with session token (brand new, non-repeating questions every round)
    const liveOpenTdb = await generateLiveOpenTdbQuestions(mode, requestedBatchSize, excludeSet, difficultyFilter, topicFilter);
    if (liveOpenTdb) {
      return res.json({
        success: true,
        source: mode === 'tournament_finale' ? 'opentdb_hard_10q' : (mode === 'rapid_fire' ? 'opentdb_rapid_fire' : 'opentdb_live'),
        mode,
        difficultyFilter,
        topic: topicFilter,
        questions: liveOpenTdb.questions,
        switchQuestions: liveOpenTdb.switchQuestions
      });
    }

    // Priority 3: Offline fallback from curated multi-tier pools
    const dynamicGame = generateDynamicGameQuestions(mode, requestedBatchSize, excludeSet, difficultyFilter, topicFilter);
    return res.json({
      success: true,
      source: mode === 'tournament_finale' ? 'dynamic_hard_10q' : (mode === 'rapid_fire' ? 'dynamic_rapid_fire' : 'dynamic_engine'),
      mode,
      difficultyFilter,
      topic: topicFilter,
      questions: dynamicGame.questions,
      switchQuestions: dynamicGame.switchQuestions
    });
  } catch (err) {
    handleGeminiError('generate-questions-outer', err);
    const dynamicGame = generateDynamicGameQuestions(mode, requestedBatchSize, excludeSet, difficultyFilter, topicFilter);
    return res.json({
      success: true,
      source: 'dynamic_fallback',
      mode,
      difficultyFilter,
      topic: topicFilter,
      questions: dynamicGame.questions,
      switchQuestions: dynamicGame.switchQuestions
    });
  }
});

// POST /api/random-question - Generates a single fresh random trivia question on demand
app.post('/api/random-question', async (req, res) => {
  const body = req.body || {};
  const rawDiff = String(body.difficulty || 'any').trim().toLowerCase();
  const difficulty = (rawDiff === 'easy' || rawDiff === 'medium' || rawDiff === 'hard' || rawDiff === 'expert') ? rawDiff : 'any';
  const topicFilter = normalizeTopicFilter(body.topic);
  const excludeArray = Array.isArray(body.excludeQuestions) ? body.excludeQuestions.slice(-60) : [];
  const excludeSet = new Set(excludeArray.map(q => String(q || '').trim()).filter(Boolean));
  const pickedDiff = difficulty === 'any'
    ? ['easy', 'medium', 'hard'][Math.floor(Math.random() * 3)]
    : difficulty;

  const sanitizeSingleQuestion = (q, sourceLabel) => {
    if (!q || !q.question || !q.a || !q.b || !q.c || !q.d) return null;
    const norm = randomizeQuestionOptions({
      category: String(q.category || (topicFilter !== 'all' ? topicFilter : 'General Knowledge')).trim(),
      question: String(q.question).trim(),
      a: String(q.a).trim(),
      b: String(q.b).trim(),
      c: String(q.c).trim(),
      d: String(q.d).trim(),
      correct: ['a', 'b', 'c', 'd'].includes(String(q.correct || '').toLowerCase()) ? String(q.correct).toLowerCase() : 'a',
      explanation: q.explanation ? String(q.explanation).trim() : '',
    });
    return {
      ...norm,
      difficulty: pickedDiff,
      source: sourceLabel,
    };
  };

  try {
    // Priority 1: Live Gemini generation when configured
    const ai = getGeminiClient();
    if (ai) {
      try {
        const avoidSnippet = excludeArray.length
          ? `\nDo NOT repeat any of these questions:\n- ${excludeArray.slice(-20).join('\n- ')}`
          : '';
        const topicSnippet = topicFilter !== 'all'
          ? ` about "${topicFilter}"`
          : ' from any broad general-knowledge category';
        const prompt = `Generate 1 fresh, factually verified, unambiguous Who Wants To Be A Millionaire trivia question${topicSnippet} at ${pickedDiff.toUpperCase()} difficulty. Include 4 distinct plausible options (a, b, c, d), the single correct letter ('a'|'b'|'c'|'d'), a concise category label, and a 1-sentence factual explanation.${avoidSnippet}`;

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                question: { type: Type.STRING },
                a: { type: Type.STRING },
                b: { type: Type.STRING },
                c: { type: Type.STRING },
                d: { type: Type.STRING },
                correct: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['category', 'question', 'a', 'b', 'c', 'd', 'correct', 'explanation'],
            },
          },
        });
        const cleaned = (response.text || '').replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
        const parsed = JSON.parse(cleaned);
        const sanitized = sanitizeSingleQuestion(parsed, 'AI Generated');
        if (sanitized && !excludeSet.has(sanitized.question)) {
          recordRecentQuestions([sanitized]);
          return res.json({ success: true, question: sanitized });
        }
      } catch (apiErr) {
        handleGeminiError('random-question', apiErr);
      }
    }

    // Priority 2: Live OpenTDB API
    const tdbDiff = pickedDiff === 'expert' ? 'hard' : pickedDiff;
    const topicCatId = mapTopicToOpenTdbCategory(topicFilter);
    const liveBatch = await fetchOpenTdbBatch(5, tdbDiff, topicCatId);
    const freshLive = liveBatch.filter(q => q && q.question && !excludeSet.has(String(q.question).trim()));
    if (freshLive.length > 0) {
      const choice = sanitizeSingleQuestion(freshLive[Math.floor(Math.random() * freshLive.length)], 'Live Trivia');
      if (choice) {
        recordRecentQuestions([choice]);
        return res.json({ success: true, question: choice });
      }
    }
  } catch (err) {
    handleGeminiError('random-question-outer', err);
  }

  // Priority 3: Instant curated fallback pool
  const pool = pickedDiff === 'easy'
    ? getPoolByDifficulty('easy', excludeSet, topicFilter)
    : (pickedDiff === 'medium'
      ? getPoolByDifficulty('medium', excludeSet, topicFilter)
      : getPoolByDifficulty(pickedDiff === 'expert' ? 'expert' : 'hard', excludeSet, topicFilter));
  const fallbackList = pool.length > 0 ? pool : [...tier1Pool, ...tier2Pool, ...tier3Pool, ...switchPool];
  const candidate = fallbackList[Math.floor(Math.random() * fallbackList.length)];
  const sanitizedFallback = sanitizeSingleQuestion(candidate, 'Studio Archive');
  return res.json({ success: true, question: sanitizedFallback });
});

// POST /api/shuffle/expand-questions - Gemini AI Question Expansion dedicated to Shuffle Format
app.post('/api/shuffle/expand-questions', async (req, res) => {
  const body = req.body || {};
  const rawTheme = String(body.theme || '').trim().slice(0, 100);
  const theme = rawTheme || 'Diverse General Knowledge';
  const targetRoundRaw = String(body.targetRound || 'all').trim().toLowerCase();
  const targetRound = ['all', 'round1', 'round2', 'switch'].includes(targetRoundRaw) ? targetRoundRaw : 'all';
  const diffRaw = String(body.difficultyStyle || 'authentic').trim().toLowerCase();
  const difficultyStyle = ['authentic', 'championship', 'accessible'].includes(diffRaw) ? diffRaw : 'authentic';

  const defaultCount = targetRound === 'round2' ? 4 : (targetRound === 'switch' ? 6 : 10);
  const requestedCount = Math.min(Math.max(parseInt(body.count, 10) || defaultCount, 2), 12);

  const excludeArray = Array.isArray(body.excludeQuestions) ? body.excludeQuestions.slice(-120) : [];
  const excludeSet = new Set(excludeArray.map(q => String(q || '').trim()).filter(Boolean));
  const avoidList = [...new Set([...recentQuestionTexts.slice(-60), ...excludeArray])].slice(-85);
  const avoidInstruction = avoidList.length > 0
    ? `\nDo NOT repeat, reword, or closely paraphrase any of these existing questions:\n- ${avoidList.join('\n- ')}\n`
    : '';

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      success: false,
      code: 'NO_API_KEY',
      error: 'Gemini AI expansion requires a valid GEMINI_API_KEY configured in Settings > Secrets.'
    });
  }

  const diffGuidance = difficultyStyle === 'championship'
    ? 'Use championship-caliber difficulty: intriguing, brain-teasing, specialist-grade questions across every slot (while remaining 100% factually verifiable and fair).'
    : (difficultyStyle === 'accessible'
      ? 'Use accessible, broad-audience trivia for Round 1 and crisp, approachable milestone questions for Round 2.'
      : 'Use authentic 2010–2011 Shuffle Format pacing: unpredictable mixed easy/medium/hard difficulty across Round 1, and strictly escalating $100k -> $250k -> $500k -> $1M challenge in Round 2.');

  const themeGuidance = rawTheme && !/^(all|mixed|diverse general knowledge)$/i.test(rawTheme)
    ? `THEME FOCUS: Center these expanded Shuffle questions around "${theme}" (spanning multiple angles, eras, subfields, and trivia styles within "${theme}").`
    : 'THEME FOCUS: Span broad, surprising trivia across History, Geography, Science, Technology, Sports, Literature, Entertainment, Mathematics, Politics, and General Knowledge.';

  let roundDirective = '';
  const schemaProperties = {};
  const requiredFields = [];

  if (targetRound === 'all') {
    roundDirective = `Generate a rich SHUFFLE FORMAT EXPANSION PACK containing:
- "round1Questions": ${Math.min(requestedCount, 10)} Round 1 Shuffle questions (round: 1, randomly shuffled difficulties, hidden values $100–$25,000).
- "round2Questions": 4 strictly escalating Round 2 Million-Dollar Round questions (round: 2, difficulty tags in order: "r2_100k", "r2_250k", "r2_500k", "r2_1m").
- "switchQuestions": 4 distinct Switch-the-Question reserve questions (round: 0, difficulty: "switch").`;
    schemaProperties.round1Questions = { type: Type.ARRAY, items: shuffleQuestionItemSchema };
    schemaProperties.round2Questions = { type: Type.ARRAY, items: shuffleQuestionItemSchema };
    schemaProperties.switchQuestions = { type: Type.ARRAY, items: shuffleQuestionItemSchema };
    requiredFields.push('round1Questions', 'round2Questions', 'switchQuestions');
  } else if (targetRound === 'round1') {
    roundDirective = `Generate ${requestedCount} NEW Round 1 Shuffle questions (round: 1, randomly shuffled easy/medium/hard difficulties—do NOT sort them sequentially).`;
    schemaProperties.round1Questions = { type: Type.ARRAY, items: shuffleQuestionItemSchema };
    requiredFields.push('round1Questions');
  } else if (targetRound === 'round2') {
    roundDirective = `Generate 4 strictly escalating Round 2 Million-Dollar Round questions (round: 2):
- Item 1 (difficulty: "r2_100k"): $100,000 milestone challenge
- Item 2 (difficulty: "r2_250k"): $250,000 hard specialist question
- Item 3 (difficulty: "r2_500k"): $500,000 very hard elite question
- Item 4 (difficulty: "r2_1m"): $1,000,000 grandmaster question`;
    schemaProperties.round2Questions = { type: Type.ARRAY, items: shuffleQuestionItemSchema };
    requiredFields.push('round2Questions');
  } else {
    roundDirective = `Generate ${requestedCount} NEW reserve Switch-the-Question alternatives (round: 0, difficulty: "switch") suitable for high-tension Shuffle Format swaps.`;
    schemaProperties.switchQuestions = { type: Type.ARRAY, items: shuffleQuestionItemSchema };
    requiredFields.push('switchQuestions');
  }

  const prompt = `Expansion Session ID: ${Date.now()}-${Math.floor(Math.random() * 1e9)}
You are the Head Question Writer for "Who Wants To Be A Millionaire – Shuffle Format (2010–2011)".
${themeGuidance}
${diffGuidance}
${roundDirective}
QUALITY & VALIDATION RULES:
- Every question MUST be 100% factually accurate, unambiguous, and self-contained.
- Provide 4 distinct, plausible options (a, b, c, d), exactly one correct answer ('a'|'b'|'c'|'d'), and a crisp 1–2 sentence factual "explanation".
- Assign an accurate short "category" label to every question.${avoidInstruction}
Return strictly matching JSON.`;

  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: schemaProperties,
            required: requiredFields,
          },
        },
      });

      const cleaned = (response.text || '{}').replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
      const parsed = JSON.parse(cleaned);
      const seen = new Set(excludeSet);

      const round1Questions = [];
      const round2Questions = [];
      const switchQuestions = [];

      if (Array.isArray(parsed.round1Questions)) {
        for (const rawItem of parsed.round1Questions) {
          const v = validateShuffleQuestion(rawItem, 1, rawItem && rawItem.difficulty ? String(rawItem.difficulty) : 'shuffled');
          if (v && !seen.has(v.question)) {
            seen.add(v.question);
            round1Questions.push(v);
          }
        }
      }

      if (Array.isArray(parsed.round2Questions)) {
        const r2Tiers = ['r2_100k', 'r2_250k', 'r2_500k', 'r2_1m'];
        for (const rawItem of parsed.round2Questions) {
          const v = validateShuffleQuestion(rawItem, 2, r2Tiers[Math.min(round2Questions.length, 3)]);
          if (v && !seen.has(v.question)) {
            seen.add(v.question);
            round2Questions.push(v);
          }
        }
      }

      if (Array.isArray(parsed.switchQuestions)) {
        for (const rawItem of parsed.switchQuestions) {
          const v = validateShuffleQuestion(rawItem, 0, 'switch');
          if (v && !seen.has(v.question)) {
            seen.add(v.question);
            switchQuestions.push(v);
          }
        }
      }

      const totalGenerated = round1Questions.length + round2Questions.length + switchQuestions.length;
      if (totalGenerated === 0) {
        return res.status(502).json({
          success: false,
          code: 'EMPTY_GENERATION',
          error: 'Gemini returned no valid unique questions for that prompt. Try a broader theme and retry.'
        });
      }

      recordRecentQuestions([...round1Questions, ...round2Questions, ...switchQuestions]);

      return res.json({
        success: true,
        source: 'gemini-4-hydrogen',
        theme,
        targetRound,
        difficultyStyle,
        totalGenerated,
        round1Questions: shuffleArray(round1Questions),
        round2Questions,
        switchQuestions,
      });
    } catch (err) {
      lastErr = err;
      handleGeminiError('shuffle-expand-questions', err);
      const errMsg = (err && err.message) ? err.message : String(err || '');
      const isNonRetryable = /API_KEY_INVALID|API key not valid|PERMISSION_DENIED|RESOURCE_EXHAUSTED|NOT_FOUND|400|401|403|404|429/i.test(errMsg);
      if (isNonRetryable || attempt === 1) break;
      await new Promise(resolve => setTimeout(resolve, 650 * (attempt + 1)));
    }
  }

  const msg = (lastErr && lastErr.message) ? lastErr.message : 'Unable to reach Gemini AI service.';
  if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED|401|403/i.test(msg)) {
    return res.status(403).json({
      success: false,
      code: 'API_KEY_INVALID',
      error: 'Gemini API key was rejected. Please check your GEMINI_API_KEY in Settings > Secrets.'
    });
  }
  if (/RESOURCE_EXHAUSTED|quota|429/i.test(msg)) {
    return res.status(429).json({
      success: false,
      code: 'QUOTA_EXCEEDED',
      error: 'Gemini API quota reached (429). You can check or upgrade your billing-enabled API key in Settings > Secrets.'
    });
  }
  return res.status(502).json({
    success: false,
    code: 'GEMINI_UPSTREAM_ERROR',
    error: `Gemini question expansion failed: ${msg}`
  });
});

// POST /api/lifeline-hint - Generates calibrated Phone-A-Friend advice
app.post('/api/lifeline-hint', async (req, res) => {
  const body = req.body || {};
  const question = String(body.question || '').replace(/<[^>]*>/g, ' ').trim();
  const options = body.options && typeof body.options === 'object' ? body.options : {};
  const eliminated = Array.isArray(body.eliminated) ? body.eliminated.map(x => String(x).toLowerCase()) : [];
  const correctLetter = ['a', 'b', 'c', 'd'].includes(String(body.correct || '').toLowerCase())
    ? String(body.correct).toLowerCase()
    : 'a';
  const level = Math.max(1, Math.min(15, Number(body.level) || 1));
  const category = String(body.category || 'General Knowledge').trim();

  const activeLetters = ['a', 'b', 'c', 'd'].filter(l => !eliminated.includes(l));
  const targetLetter = activeLetters.includes(correctLetter) ? correctLetter : (activeLetters[0] || correctLetter);
  const targetText = options[targetLetter] || '';
  const altLetters = activeLetters.filter(l => l !== targetLetter);
  const decoys = altLetters.length ? altLetters[Math.floor(Math.random() * altLetters.length)] : targetLetter;

  // Difficulty-calibrated confidence (higher early on, realistic uncertainty at Q11+)
  const accuracyRoll = Math.random();
  const accurateThreshold = level <= 5 ? 0.96 : (level <= 10 ? 0.85 : 0.72);
  const suggestedLetter = accuracyRoll <= accurateThreshold ? targetLetter : decoys;
  const baseConfidence = level <= 5 ? 90 : (level <= 10 ? 78 : 64);
  const confidence = Math.min(97, Math.max(52, baseConfidence + Math.floor(Math.random() * 11) - 4));

  const fallbackPersona = (() => {
    const catLower = category.toLowerCase();
    if (catLower.includes('science') || catLower.includes('space') || catLower.includes('tech')) {
      return { name: 'Dr. Elena Vance', title: 'Astrophysicist & Quiz Captain' };
    }
    if (catLower.includes('history') || catLower.includes('geograph')) {
      return { name: 'Marcus Reid', title: 'World Historian' };
    }
    if (catLower.includes('art') || catLower.includes('literature') || catLower.includes('music') || catLower.includes('film')) {
      return { name: 'Priya Nair', title: 'Arts & Culture Critic' };
    }
    return { name: 'Sam Chen', title: 'Encyclopedia Enthusiast' };
  })();

  const buildFallbackAdvice = () => {
    const upper = suggestedLetter.toUpperCase();
    const optLabel = options[suggestedLetter] ? ` ("${options[suggestedLetter]}")` : '';
    if (confidence >= 84) {
      return `Hey! I actually know this one — ${category} is right up my alley. Go with ${upper}${optLabel}. I'm about ${confidence}% sure!`;
    }
    return `Hmm, let me think fast... On a Question ${level} like this, ${upper}${optLabel} sounds the strongest to me, maybe ${confidence}% confident. Lock it in if it matches your hunch!`;
  };

  try {
    const ai = getGeminiClient();
    if (ai && question) {
      const optionsBlock = ['a', 'b', 'c', 'd']
        .map(l => `${l.toUpperCase()}: ${eliminated.includes(l) ? '[ELIMINATED BY 50:50]' : (options[l] || '')}`)
        .join('\n');
      const roleDesc = `You are ${fallbackPersona.name} (${fallbackPersona.title}), a sharp friend on Phone-A-Friend with only 30 seconds to help.`;
      const prompt = `${roleDesc}
Question #${level} (${category}): "${question}"
Options:
${optionsBlock}
Hint direction: Lean toward Option ${suggestedLetter.toUpperCase()} ("${options[suggestedLetter] || targetText}") with roughly ${confidence}% confidence. Never mention eliminated options. Respond with 2 natural, spoken-style sentences (under 42 words) without spoiling meta instructions.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              advice: { type: Type.STRING, description: 'Spoken-style 2-sentence advice under 42 words.' },
              confidence: { type: Type.INTEGER, description: 'Integer 50 to 98.' },
              suggestedLetter: { type: Type.STRING, description: 'a, b, c, or d' }
            },
            required: ['advice', 'confidence', 'suggestedLetter']
          }
        }
      });
      const parsed = JSON.parse((response.text || '{}').replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim());
      if (parsed && parsed.advice) {
        return res.json({
          success: true,
          source: 'gemini-4-hydrogen',
          persona: fallbackPersona,
          suggestedLetter: ['a', 'b', 'c', 'd'].includes(String(parsed.suggestedLetter).toLowerCase()) ? String(parsed.suggestedLetter).toLowerCase() : suggestedLetter,
          confidence: Math.min(98, Math.max(50, parseInt(parsed.confidence, 10) || confidence)),
          advice: String(parsed.advice)
        });
      }
    }
  } catch (e) {
    // Graceful fallback below
  }

  return res.json({
    success: true,
    source: 'studio_engine',
    persona: fallbackPersona,
    suggestedLetter,
    confidence,
    advice: buildFallbackAdvice()
  });
});


// POST /api/remix-soundtrack - Generate music remixes using lyria-3-clip-preview / lyria-3-pro-preview
app.post('/api/remix-soundtrack', async (req, res) => {
  try {
    const { style = "synthwave", track = "main_theme" } = req.body || {};
    const prompt = `A 30-second tense and dramatic ${style} remix of the iconic Who Wants To Be A Millionaire ${track} soundtrack, featuring driving bass pulses, atmospheric synth arpeggios, and suspenseful game show orchestral tension.`;
    const ai = getGeminiClient();

    if (ai) {
      try {
        const response = await ai.models.generateContentStream({
          model: "lyria-3-clip-preview",
          contents: prompt,
        });

        const audioChunks = [];
        let mimeType = "audio/mpeg";

        for await (const chunk of response) {
          const parts = chunk.candidates?.[0]?.content?.parts;
          if (!parts) continue;
          for (const part of parts) {
            if (part.inlineData?.data) {
              if (audioChunks.length === 0 && part.inlineData.mimeType) {
                mimeType = part.inlineData.mimeType;
              }
              audioChunks.push(Buffer.from(part.inlineData.data, "base64"));
            }
          }
        }

        if (audioChunks.length > 0) {
          const audioBase64 = Buffer.concat(audioChunks).toString("base64");
          return res.json({
            success: true,
            audioDataUrl: `data:${mimeType};base64,${audioBase64}`,
            source: 'lyria-3-clip-preview',
            style: style
          });
        }
      } catch (lyriaErr) {
        handleGeminiError('remix-soundtrack', lyriaErr);
      }
    }

    return res.json({
      success: true,
      source: 'preset_remix',
      style: style,
      message: `Activated ${style} sound profile`
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/generate-image-question - Generate picture question with gemini-3.1-flash-lite-image / gemini-nano-banana-3
app.post('/api/generate-image-question', async (req, res) => {
  try {
    const { topic = "world monuments and astronomy" } = req.body || {};
    const ai = getGeminiClient();

    if (ai) {
      try {
        const textPrompt = `Generate a high-stakes Picture Question for Who Wants to Be a Millionaire about ${topic}.
Provide a vivid image generation prompt, question text referring directly to the image ("Which... is shown in this image?"), four distinct options a, b, c, d, and the correct option letter ('a','b','c', or 'd').`;
        const textRes = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: textPrompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                imagePrompt: { type: Type.STRING },
                question: { type: Type.STRING },
                category: { type: Type.STRING },
                a: { type: Type.STRING },
                b: { type: Type.STRING },
                c: { type: Type.STRING },
                d: { type: Type.STRING },
                correct: { type: Type.STRING },
              },
              required: ["imagePrompt", "question", "category", "a", "b", "c", "d", "correct"],
            },
          }
        });

        const cleanedText = (textRes.text || "{}").replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
        const qData = JSON.parse(cleanedText);
        let generatedImageUrl = null;
        let imageSource = 'gemini-3.1-flash-lite-image';

        if (qData.imagePrompt) {
          try {
            const imgRes = await ai.models.generateContent({
              model: 'gemini-3.1-flash-lite-image',
              contents: { parts: [{ text: qData.imagePrompt }] },
              config: { imageConfig: { aspectRatio: "16:9" } }
            });
            for (const part of imgRes.candidates?.[0]?.content?.parts ?? []) {
              if (part.thought) continue;
              if (part.inlineData?.data) {
                generatedImageUrl = `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
                break;
              }
            }
          } catch (liteImgErr) {
            handleGeminiError('generate-image-question-lite', liteImgErr);
            try {
              const imgRes2 = await ai.models.generateContent({
                model: 'gemini-nano-banana-3',
                contents: { parts: [{ text: qData.imagePrompt }] },
                config: { imageConfig: { aspectRatio: "16:9", imageSize: "1K" } }
              });
              for (const part of imgRes2.candidates?.[0]?.content?.parts ?? []) {
                if (part.thought) continue;
                if (part.inlineData?.data) {
                  generatedImageUrl = `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
                  imageSource = 'gemini-nano-banana-3';
                  break;
                }
              }
            } catch (nanoErr) {
              handleGeminiError('generate-image-question-nano', nanoErr);
            }
          }
        }

        if (generatedImageUrl && qData.question) {
          qData.imageUrl = generatedImageUrl;
          return res.json({
            success: true,
            source: imageSource,
            question: qData
          });
        }
      } catch (aiImgQErr) {
        handleGeminiError('generate-image-question', aiImgQErr);
      }
    }

    const curatedBackup = [
      {
        category: "World Landmarks",
        question: "Built from volcanic basalt blocks on Easter Island, what are the famous colossal carved stone head statues called?",
        a: "Moai", b: "Inukshuk", c: "Dolmen", d: "Stele",
        correct: "a"
      },
      {
        category: "Deep Space",
        question: "What name is given to the glowing dusty halo that surrounds the solid icy nucleus of an active comet near the Sun?",
        a: "Corona", b: "Coma", c: "Photosphere", d: "Oort shell",
        correct: "b"
      },
      {
        category: "World Heritage",
        question: "Which ancient Roman aqueduct bridge in southern France spans three tiers of arches across the Gardon River?",
        a: "Pont Neuf", b: "Pont du Gard", c: "Aqueduct of Segovia", d: "Ponte Vecchio",
        correct: "b"
      },
      {
        category: "Marine Biology",
        question: "Which massive whalebone filter-feeding shark is the largest living fish species in Earth's oceans?",
        a: "Basking shark", b: "Whale shark", c: "Greenland shark", d: "Megamouth shark",
        correct: "b"
      }
    ];

    const pick = curatedBackup[Math.floor(Math.random() * curatedBackup.length)];
    return res.json({
      success: true,
      source: 'curated_picture_library',
      question: pick
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/transcribe - Audio speech-to-text using gemini-3.5-transcribe
app.post('/api/transcribe', async (req, res) => {
  try {
    const { base64Audio, mimeType = "audio/webm" } = req.body || {};
    if (!base64Audio) {
      return res.status(400).json({ error: "Missing base64Audio parameter" });
    }

    const ai = getGeminiClient();
    let lastErrMessage = '';
    if (ai) {
      try {
        const audioPart = {
          inlineData: {
            mimeType: mimeType,
            data: base64Audio,
          },
        };

        const response = await ai.models.generateContent({
          model: "gemini-3.5-transcribe",
          contents: { parts: [audioPart, { text: "Transcribe this audio precisely. Extract any mention of choice A, B, C, or D, 'final answer', 'lock in', or lifelines like '50:50', 'phone a friend', or 'ask the audience'." }] },
        });

        return res.json({
          success: true,
          transcript: (response.text || "").trim(),
          source: 'gemini-3.5-transcribe'
        });
      } catch (transcribeErr) {
        handleGeminiError('transcribe', transcribeErr);
        lastErrMessage = transcribeErr?.message || String(transcribeErr);
      }
    }

    return res.json({
      success: false,
      error: lastErrMessage || "Transcription unavailable; check GEMINI_API_KEY in Settings > Secrets"
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Entrypoint
app.get(['/', '/index.html', '/default.html'], (req, res) => {
  const indexHtml = path.join(__dirname, 'index.html');
  if (fs.existsSync(indexHtml)) {
    return serveFileWithMime(res, indexHtml);
  }
  return serveFileWithMime(res, path.join(__dirname, 'default.html'));
});

// Smart static asset handler
app.use((req, res, next) => {
  let decodedPath = '';
  try {
    decodedPath = decodeURIComponent(req.path);
  } catch (err) {
    decodedPath = req.path;
  }

  // Block hidden dotfiles (.env, .git, .aistudio, etc.) from static HTTP access
  if (/(^|\/)\./.test(decodedPath)) {
    return res.status(403).end();
  }

  // 1. Direct path from root (strictly confined to app root)
  const resolvedRoot = path.resolve(__dirname);
  const directPath = path.resolve(resolvedRoot, '.' + (decodedPath.startsWith('/') ? decodedPath : '/' + decodedPath));
  if (directPath.startsWith(resolvedRoot + path.sep) && fs.existsSync(directPath)) {
    try {
      const stat = fs.statSync(directPath);
      if (stat.isFile()) {
        return serveFileWithMime(req, res, directPath);
      }
    } catch (e) {
      // Ignore stat error and continue
    }
  }

  // 2. Basename resolution (maps /Images/foo.png or /Images/timer/bar/clockbar1.png -> /clockbar1.png, or /foo.mp3 -> /Sounds/foo.mp3)
  const baseName = path.basename(decodedPath);
  if (baseName && baseName !== '.') {
    let rootPath = path.join(__dirname, baseName);
    if (fs.existsSync(rootPath)) {
      try {
        const stat = fs.statSync(rootPath);
        if (stat.isFile()) {
          return serveFileWithMime(req, res, rootPath);
        }
      } catch (e) {
        // Ignore stat error and continue
      }
    }
    const soundsPath = path.join(__dirname, 'Sounds', baseName);
    if (fs.existsSync(soundsPath)) {
      try {
        const stat = fs.statSync(soundsPath);
        if (stat.isFile()) {
          return serveFileWithMime(req, res, soundsPath);
        }
      } catch (e) {
        // Ignore stat error and continue
      }
    }
    // Also check for SVG alternative if PNG was requested
    if (baseName.endsWith('.png')) {
      const svgAlternative = path.join(__dirname, baseName.replace(/\.png$/, '.svg'));
      if (fs.existsSync(svgAlternative)) {
        return serveFileWithMime(req, res, svgAlternative);
      }
    }
  }

  next();
});

// Fallback to Express static (dotfiles denied)
app.use(express.static(__dirname, { dotfiles: 'deny' }));

// Start server
app.listen(PORT, HOST, () => {
  console.log(`Who Wants To Be A Millionaire server running at http://${HOST}:${PORT}`);
});
