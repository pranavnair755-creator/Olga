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
  if (ext === '.mp4' && req) {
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

// Rich multi-tier curated trivia bank (Refreshed Broadcast Edition — balanced A/B/C/D)
const tier1Pool = [
  { category: "Calendar & Time", question: "How many calendar months in a standard year contain exactly 30 days?", a: "Three", b: "Four", c: "Five", d: "Six", correct: "b" },
  { category: "Animal Kingdom", question: "Which bird of prey is able to rotate its head up to about 270 degrees?", a: "Owl", b: "Falcon", c: "Pelican", d: "Albatross", correct: "a" },
  { category: "Food & Drink", question: "From which roasted beans is traditional espresso coffee prepared?", a: "Cocoa beans", b: "Vanilla beans", c: "Coffee beans", d: "Tonka beans", correct: "c" },
  { category: "Everyday Physics", question: "What force pulls dropped objects downward toward the center of the Earth?", a: "Friction", b: "Magnetism", c: "Buoyancy", d: "Gravity", correct: "d" },
  { category: "World Landmarks", question: "In which Australian harbor city does the sail-roofed Opera House stand?", a: "Perth", b: "Sydney", c: "Adelaide", d: "Darwin", correct: "b" },
  { category: "Sports", question: "Which racket sport uses a feathered or synthetic shuttlecock hit over a high net?", a: "Badminton", b: "Squash", c: "Racquetball", d: "Table tennis", correct: "a" },
  { category: "Geography", question: "Which continent has no permanent national borders and no indigenous human population?", a: "Australia", b: "South America", c: "Antarctica", d: "Europe", correct: "c" },
  { category: "Children's Classics", question: "In Carlo Collodi's story, what happens to Pinocchio's nose whenever he tells a lie?", a: "It turns blue", b: "It whistles", c: "It shrinks", d: "It grows longer", correct: "d" },
  { category: "Botany", question: "Which iconic tree leaf appears at the center of the national flag of Canada?", a: "Birch leaf", b: "Maple leaf", c: "Oak leaf", d: "Willow leaf", correct: "b" },
  { category: "Culinary Basics", question: "Tofu is made by coagulating milk pressed from which protein-rich legume?", a: "Soybean", b: "Black bean", c: "Chickpea", d: "Lentil", correct: "a" },
  { category: "US Geography", question: "The Statue of Liberty stands on Liberty Island in the harbor of which U.S. city?", a: "Boston", b: "Baltimore", c: "New York City", d: "San Francisco", correct: "c" },
  { category: "Solar System", question: "Which rocky planet sits closest in orbit to the Sun?", a: "Venus", b: "Earth", c: "Mars", d: "Mercury", correct: "d" },
  { category: "World Literature", question: "Who wrote the children's classic 'Charlie and the Chocolate Factory'?", a: "Enid Blyton", b: "Roald Dahl", c: "E. B. White", d: "Lewis Carroll", correct: "b" },
  { category: "Marine Life", question: "How many hearts does an octopus possess to pump blood through its gills and body?", a: "Three", b: "One", c: "Five", d: "Seven", correct: "a" },
  { category: "Earth Science", question: "Which gas makes up roughly 21 percent of Earth's atmosphere and sustains combustion?", a: "Argon", b: "Methane", c: "Oxygen", d: "Neon", correct: "c" },
  { category: "Music Basics", question: "How many musicians perform together in a standard string quartet?", a: "Three", b: "Five", c: "Six", d: "Four", correct: "d" },
  { category: "Mathematics", question: "What is the product whenever any finite real number is multiplied by zero?", a: "One", b: "Zero", c: "Ten", d: "Itself", correct: "b" },
  { category: "Human Senses", question: "Which colored ring inside the human eye adjusts the pupil to control light entry?", a: "Iris", b: "Retina", c: "Cornea", d: "Cochlea", correct: "a" },
  { category: "Animation", question: "In Pixar's 'Finding Nemo', what species of reef fish are Marlin and Nemo?", a: "Angelfish", b: "Pufferfish", c: "Clownfish", d: "Tang", correct: "c" },
  { category: "World Currencies", question: "Which North American nation uses the Peso with the official currency code MXN?", a: "Canada", b: "Belize", c: "Costa Rica", d: "Mexico", correct: "d" },
  { category: "Greek Mythology", question: "In Greek myth, which trident-wielding brother of Zeus rules over the seas?", a: "Apollo", b: "Poseidon", c: "Hephaestus", d: "Ares", correct: "b" },
  { category: "Chemistry", question: "Which chemical symbol represents Oxygen on the periodic table?", a: "O", b: "Ox", c: "Og", d: "Os", correct: "a" },
  { category: "Instruments", question: "Which classical stringed instrument is the largest and lowest-pitched in the string section?", a: "Viola", b: "Cello", c: "Double bass", d: "Harp", correct: "c" },
  { category: "Sports Rules", question: "In basketball, how many points is a shot worth from behind the three-point arc?", a: "One", b: "Two", c: "Four", d: "Three", correct: "d" },
  { category: "World Colors", question: "Mixing equal parts of primary blue and yellow pigment yields which secondary color?", a: "Purple", b: "Green", c: "Orange", d: "Brown", correct: "b" }
];

const tier2Pool = [
  { category: "Victorian Literature", question: "In Robert Louis Stevenson's 'Treasure Island', who is the one-legged ship's cook?", a: "Long John Silver", b: "Captain Flint", c: "Billy Bones", d: "Ben Gunn", correct: "a" },
  { category: "Island Geography", question: "Which large island off southeast Africa is known for wild lemurs and baobab trees?", a: "Sri Lanka", b: "Madagascar", c: "Mauritius", d: "Zanzibar", correct: "b" },
  { category: "Physics", question: "What term describes the upward force a fluid exerts to keep ships afloat?", a: "Viscosity", b: "Torque", c: "Buoyancy", d: "Inertia", correct: "c" },
  { category: "Classical Music", question: "Mozart composed the comic opera 'The Marriage of Figaro' in which language?", a: "German", b: "French", c: "Latin", d: "Italian", correct: "d" },
  { category: "World Cultures", question: "In Japanese craft, what is the art of mending broken pottery with gold-dusted lacquer?", a: "Kintsugi", b: "Ikebana", c: "Netsuke", d: "Bonsai", correct: "a" },
  { category: "Astronomy", question: "About how many Earth days does the Moon take to complete one full cycle of phases?", a: "14.5 days", b: "29.5 days", c: "45 days", d: "60 days", correct: "b" },
  { category: "Literature", question: "Which Scottish author wrote the 1887 detective novel 'A Study in Scarlet'?", a: "Wilkie Collins", b: "Agatha Christie", c: "Arthur Conan Doyle", d: "G. K. Chesterton", correct: "c" },
  { category: "World Cuisine", question: "Pho, an aromatic rice-noodle broth with star anise and ginger, hails from which country?", a: "Cambodia", b: "Philippines", c: "Malaysia", d: "Vietnam", correct: "d" },
  { category: "Indian Heritage", question: "In which Indian state are the ancient rock-cut caves of Ajanta and Ellora located?", a: "Maharashtra", b: "Gujarat", c: "Madhya Pradesh", d: "Bihar", correct: "a" },
  { category: "Measurement", question: "Which SI unit measures electric power, equal to one joule per second?", a: "Volt", b: "Watt", c: "Coulomb", d: "Tesla", correct: "b" },
  { category: "World Cinema", question: "Which 1954 Akira Kurosawa epic follows seven warriors protecting a farming village?", a: "Rashomon", b: "Yojimbo", c: "Seven Samurai", d: "Throne of Blood", correct: "c" },
  { category: "Geography", question: "Which narrow South American nation stretches over 4,200 kilometers north to south?", a: "Peru", b: "Ecuador", c: "Colombia", d: "Chile", correct: "d" },
  { category: "Chemistry", question: "Which yellow nonmetal with symbol 'S' gives volcanic springs their pungent odor?", a: "Sulfur", b: "Selenium", c: "Silicon", d: "Sodium", correct: "a" },
  { category: "World History", question: "Opened in 1869, which Egyptian canal links the Mediterranean Sea to the Red Sea?", a: "Kiel Canal", b: "Suez Canal", c: "Corinth Canal", d: "Erie Canal", correct: "b" },
  { category: "Popular Music", question: "Which British rock group released the landmark 1969 album 'Abbey Road'?", a: "The Rolling Stones", b: "Pink Floyd", c: "The Beatles", d: "The Kinks", correct: "c" },
  { category: "Wildlife", question: "Which spotted big cat of African and Asian savannas is the fastest land mammal?", a: "Pronghorn", b: "Thomson's gazelle", c: "Greyhound", d: "Cheetah", correct: "d" },
  { category: "Space Exploration", question: "Which NASA probe entered Jupiter's orbit in July 2016 to study its polar cyclones?", a: "Juno", b: "Voyager 2", c: "Pioneer 10", d: "Galileo", correct: "a" },
  { category: "World Capitals", question: "Which planned city replaced Rio de Janeiro as the capital of Brazil in 1960?", a: "Sao Paulo", b: "Brasilia", c: "Belo Horizonte", d: "Salvador", correct: "b" },
  { category: "Inventions", question: "Which French innovator created a raised tactile dot writing system in 1824?", a: "Louis Pasteur", b: "Joseph Niepce", c: "Louis Braille", d: "Blaise Pascal", correct: "c" },
  { category: "Botany", question: "True vanilla spice comes from the cured seed pods of which flowering plant family?", a: "Lily", b: "Hibiscus", c: "Jasmine", d: "Orchid", correct: "d" },
  { category: "Olympic History", question: "Which Spanish coastal city hosted the 1992 Summer Olympic Games?", a: "Barcelona", b: "Madrid", c: "Valencia", d: "Seville", correct: "a" },
  { category: "Earth Science", question: "Which atmospheric layer holds the ozone shield that absorbs ultraviolet radiation?", a: "Troposphere", b: "Stratosphere", c: "Mesosphere", d: "Thermosphere", correct: "b" },
  { category: "Indian Geography", question: "Which sacred river rises at Gangotri Glacier and flows into the Bay of Bengal?", a: "Godavari", b: "Narmada", c: "Ganga (Ganges)", d: "Kaveri", correct: "c" },
  { category: "Human Anatomy", question: "Which longest and strongest bone in the human body connects the hip to the knee?", a: "Tibia", b: "Humerus", c: "Fibula", d: "Femur", correct: "d" },
  { category: "Art History", question: "Which Mexican painter created the iconic double self-portrait 'The Two Fridas'?", a: "Frida Kahlo", b: "Remedios Varo", c: "Leonora Carrington", d: "Tina Modotti", correct: "a" },
  { category: "Modern Literature", question: "Who wrote 'The Road', winner of the 2007 Pulitzer Prize for Fiction?", a: "Don DeLillo", b: "Cormac McCarthy", c: "Philip Roth", d: "Toni Morrison", correct: "b" },
  { category: "Mathematics", question: "What is the sum of the four interior angles inside any flat quadrilateral?", a: "180 degrees", b: "450 degrees", c: "360 degrees", d: "540 degrees", correct: "c" },
  { category: "World Food", question: "Kimchi, a tangy fermented cabbage side dish, is a cornerstone of which cuisine?", a: "Mongolian", b: "Tibetan", c: "Burmese", d: "Korean", correct: "d" },
  { category: "Natural Wonders", question: "Victoria Falls lies along the Zambezi River on the border of Zambia and which nation?", a: "Zimbabwe", b: "Botswana", c: "Namibia", d: "Malawi", correct: "a" },
  { category: "Computing", question: "In relational database software, what does the acronym 'SQL' stand for?", a: "Sequential Query Logic", b: "Structured Query Language", c: "System Queue Link", d: "Standard Quick Lookup", correct: "b" }
];

const tier3Pool = [
  { category: "Ancient History", question: "The Cyrus Cylinder of 539 BCE records the capture of Babylon by which Persian ruler?", a: "Cyrus the Great", b: "Darius I", c: "Xerxes I", d: "Cambyses II", correct: "a" },
  { category: "European Architecture", question: "Filippo Brunelleschi engineered the landmark Renaissance dome atop which Italian cathedral?", a: "Milan Cathedral", b: "Florence Cathedral (Il Duomo)", c: "St. Mark's Basilica", d: "Siena Cathedral", correct: "b" },
  { category: "Literary History", question: "Which seven-volume French novel sequence by Marcel Proust begins with 'Swann's Way'?", a: "The Human Comedy", b: "Les Miserables", c: "In Search of Lost Time", d: "Germinal", correct: "c" },
  { category: "Classical Music", question: "Which orchestral cycle by Czech composer Bedrich Smetana portrays the Vltava River?", a: "Slavonic Dances", b: "Taras Bulba", c: "Sinfonietta", d: "Ma vlast (My Fatherland)", correct: "d" },
  { category: "Astrophysics", question: "What limit of roughly 1.4 solar masses defines the maximum mass of a stable white dwarf?", a: "Chandrasekhar limit", b: "Eddington limit", c: "Roche limit", d: "Schwarzschild limit", correct: "a" },
  { category: "Exploration History", question: "Which explorer led the 1519 voyage whose ship Victoria completed the first circumnavigation?", a: "Vasco da Gama", b: "Ferdinand Magellan", c: "Bartolomeu Dias", d: "Pedro Alvares Cabral", correct: "b" },
  { category: "Ethnomusicology", question: "The wooden double-reed duduk originates traditionally from which country?", a: "Portugal", b: "Finland", c: "Armenia", d: "Morocco", correct: "c" },
  { category: "American History", question: "Which 1862 U.S. statute granted 160 acres of public land to settlers who farmed it for five years?", a: "Morrill Act", b: "Dawes Act", c: "Pendleton Act", d: "Homestead Act", correct: "d" },
  { category: "Particle Physics", question: "Which Scottish physicist predicted in 1964 the boson responsible for giving particles mass?", a: "Peter Higgs", b: "John Bell", c: "Paul Dirac", d: "Abdus Salam", correct: "a" },
  { category: "World Architecture", question: "Carved into rose-red cliffs in Jordan, Al-Khazneh (The Treasury) sits in which ancient city?", a: "Palmyra", b: "Petra", c: "Baalbek", d: "Jerash", correct: "b" },
  { category: "Space History", question: "Which Soviet cosmonaut performed humanity's first spacewalk outside Voskhod 2 in 1965?", a: "Yuri Gagarin", b: "Gherman Titov", c: "Alexei Leonov", d: "Valentina Tereshkova", correct: "c" },
  { category: "Indian History", question: "Built by Emperor Ashoka in the 3rd century BCE, the Great Stupa stands at which Madhya Pradesh site?", a: "Sarnath", b: "Bodh Gaya", c: "Nalanda", d: "Sanchi", correct: "d" },
  { category: "Pure Mathematics", question: "Which Swiss mathematician solved the Seven Bridges of Konigsberg puzzle, founding graph theory?", a: "Leonhard Euler", b: "Carl Friedrich Gauss", c: "Pierre de Fermat", d: "Augustin-Louis Cauchy", correct: "a" },
  { category: "Classical Antiquity", question: "Which 5th-century BCE Greek writer from Halicarnassus authored 'The Histories'?", a: "Thucydides", b: "Herodotus", c: "Xenophon", d: "Polybius", correct: "b" },
  { category: "Optics & Microscopy", question: "Which Dutch lensmaker first documented single-celled organisms through handcrafted microscopes?", a: "Robert Hooke", b: "Zacharias Janssen", c: "Antonie van Leeuwenhoek", d: "Christiaan Huygens", correct: "c" },
  { category: "Economic Theory", question: "Which English economist formulated the trade principle of comparative advantage in 1817?", a: "Thomas Malthus", b: "John Stuart Mill", c: "Alfred Marshall", d: "David Ricardo", correct: "d" },
  { category: "Modern Art", question: "Which Russian-born abstract pioneer co-founded the Munich art group Der Blaue Reiter?", a: "Wassily Kandinsky", b: "Kazimir Malevich", c: "Marc Chagall", d: "Piet Mondrian", correct: "a" },
  { category: "Deep-Sea Oceanography", question: "In 1960, Piccard and Walsh descended to Challenger Deep aboard which bathyscaphe?", a: "Alvin", b: "Trieste", c: "Nautile", d: "Shinkai", correct: "b" },
  { category: "World Literature", question: "Which 11th-century Japanese noblewoman authored 'The Tale of Genji'?", a: "Sei Shonagon", b: "Ono no Komachi", c: "Murasaki Shikibu", d: "Izumi Shikibu", correct: "c" },
  { category: "Agricultural History", question: "Which agronomist won the 1970 Nobel Peace Prize for pioneering high-yield dwarf wheat?", a: "George Washington Carver", b: "M. S. Swaminathan", c: "Luther Burbank", d: "Norman Borlaug", correct: "d" },
  { category: "Medieval History", question: "Which 14th-century Moroccan scholar dictated the travel chronicle known as the 'Rihla'?", a: "Ibn Battuta", b: "Ibn Khaldun", c: "Al-Idrisi", d: "Averroes", correct: "a" },
  { category: "Musicology", question: "Which 1928 electronic instrument is played without physical touch using two metal antennas?", a: "Ondes Martenot", b: "Theremin", c: "Moog synthesizer", d: "Trautonium", correct: "b" },
  { category: "Royal History", question: "The 1707 Acts of Union joined England and Scotland into the single Kingdom of what?", a: "Commonwealth of England", b: "British Isles Federation", c: "Great Britain", d: "United Kingdom of Ireland", correct: "c" },
  { category: "Geology", question: "What name describes the single supercontinent that dominated Earth 250 million years ago?", a: "Gondwana", b: "Laurasia", c: "Rodinia", d: "Pangaea", correct: "d" },
  { category: "Constitutional History", question: "Which Athenian reformer laid the foundation for democracy with his 508 BCE constitution?", a: "Cleisthenes", b: "Draco", c: "Pericles", d: "Lycurgus", correct: "a" },
  { category: "Biochemistry", question: "Which Hungarian-American scientist isolated Vitamin C (ascorbic acid)?", a: "Otto Warburg", b: "Albert Szent-Gyorgyi", c: "Hans Krebs", d: "Emil Fischer", correct: "b" },
  { category: "Remote Geography", question: "Located in the southeastern Pacific, Rapa Nui is commonly known by what English name?", a: "Pitcairn Island", b: "Norfolk Island", c: "Easter Island", d: "Socotra", correct: "c" },
  { category: "World Heritage", question: "Mali's iconic mud-brick Great Mosque, replastered annually by its residents, stands in which town?", a: "Timbuktu", b: "Gao", c: "Segou", d: "Djenne", correct: "d" },
  { category: "Linguistics", question: "Samuel Johnson's monumental 1755 English folio revolutionized which reference genre?", a: "Dictionary", b: "World Atlas", c: "Encyclopedia", d: "Thesaurus", correct: "a" },
  { category: "1 MILLION Grand Finale", question: "What term did Fred Hoyle coin on BBC Radio for Georges Lemaitre's expanding-universe model?", a: "Steady State", b: "Big Bang", c: "Cosmic Inflation", d: "Heat Death", correct: "b" }
];

const switchPool = [
  { category: "Music", question: "Which Jamaican music genre was popularized worldwide by Bob Marley and The Wailers?", a: "Calypso", b: "Bossa nova", c: "Reggae", d: "Samba", correct: "c" },
  { category: "Chemistry", question: "What is the chemical symbol for Potassium, derived from Neo-Latin 'kalium'?", a: "K", b: "Po", c: "Pt", d: "P", correct: "a" },
  { category: "World Traditions", question: "In Japanese legend, folding how many origami paper cranes grants a special wish?", a: "One hundred", b: "One thousand", c: "Five hundred", d: "Seven hundred", correct: "b" },
  { category: "Astronomy", question: "Which star sits closest to Earth after the Sun, about 4.24 light-years away?", a: "Barnard's Star", b: "Sirius A", c: "Wolf 359", d: "Proxima Centauri", correct: "d" },
  { category: "Geography", question: "Which European confederation is organized into 26 regions called cantons?", a: "Switzerland", b: "Austria", c: "Luxembourg", d: "Liechtenstein", correct: "a" },
  { category: "Cinema", question: "Who directed the 1994 prison drama 'The Shawshank Redemption'?", a: "Rob Reiner", b: "Frank Darabont", c: "Robert Zemeckis", d: "Ron Howard", correct: "b" },
  { category: "Culinary Arts", question: "Which fermented soybean paste forms the savory base of classic Japanese soup?", a: "Tempeh", b: "Natto", c: "Miso", d: "Gochujang", correct: "c" },
  { category: "Indian Heritage", question: "Rani ki Vav and other grand stone stepwells are signature heritage sites of which state?", a: "Punjab", b: "Assam", c: "Odisha", d: "Gujarat", correct: "d" },
  { category: "Biology", question: "Which gel-like fluid fills a living cell and surrounds its internal organelles?", a: "Cytoplasm", b: "Cell wall", c: "Vacuole", d: "Chloroplast", correct: "a" },
  { category: "Physics", question: "In a vacuum, radio waves, X-rays, and visible light all share the exact same what?", a: "Wavelength", b: "Speed", c: "Frequency", d: "Amplitude", correct: "b" },
  { category: "Literature", question: "Which 1945 allegorical novella by George Orwell begins on Manor Farm?", a: "Brave New World", b: "Watership Down", c: "Animal Farm", d: "Lord of the Flies", correct: "c" },
  { category: "Sports", question: "In tennis scoring, what spoken word denotes zero points within a game?", a: "Nil", b: "Duck", c: "Zero", d: "Love", correct: "d" },
  { category: "World History", question: "In which German city did Johannes Gutenberg pioneer movable-type printing around 1440?", a: "Mainz", b: "Zurich", c: "Cologne", d: "Basel", correct: "a" },
  { category: "Jazz & Blues", question: "Which trumpeter nicknamed 'Satchmo' recorded 'What a Wonderful World' in 1967?", a: "Dizzy Gillespie", b: "Louis Armstrong", c: "Chet Baker", d: "Wynton Marsalis", correct: "b" },
  { category: "Space", question: "Which planet rolls along its orbit with an extreme axial tilt of roughly 98 degrees?", a: "Neptune", b: "Venus", c: "Uranus", d: "Saturn", correct: "c" },
  { category: "Human Body", question: "Which fibrous band of connective tissue anchors skeletal muscle to bone?", a: "Ligament", b: "Synovium", c: "Fascia", d: "Tendon", correct: "d" },
  { category: "Global Customs", question: "Which colorful Mexican remembrance festival held November 1–2 features marigold altars?", a: "Dia de los Muertos", b: "Cinco de Mayo", c: "Guelaguetza", d: "Feria de Abril", correct: "a" },
  { category: "Technology", question: "When browsing the web, what does the acronym 'URL' stand for?", a: "Universal Routing Link", b: "Uniform Resource Locator", c: "Unified Relay Layer", d: "User Reference List", correct: "b" },
  { category: "Geography", question: "Which mountain chain forms the traditional geographic divide between Europe and Asia?", a: "Caucasus Mountains", b: "Altai Mountains", c: "Ural Mountains", d: "Carpathians", correct: "c" },
  { category: "Food Science", question: "Which chemical reaction between amino acids and sugars browns toasted bread?", a: "Caramelization", b: "Fermentation", c: "Emulsification", d: "Maillard reaction", correct: "d" },
  { category: "Art History", question: "Who painted the 1931 Surrealist canvas 'The Persistence of Memory'?", a: "Salvador Dali", b: "Rene Magritte", c: "Joan Miro", d: "Max Ernst", correct: "a" },
  { category: "Meteorology", question: "Which weather instrument measures local atmospheric air pressure?", a: "Anemometer", b: "Barometer", c: "Hygrometer", d: "Pyranometer", correct: "b" },
  { category: "Indian Geography", question: "Which island territory of India sits in the Bay of Bengal southeast of the mainland?", a: "Lakshadweep", b: "Diu Island", c: "Andaman and Nicobar Islands", d: "Majuli", correct: "c" },
  { category: "Classical Music", question: "Which Norwegian composer wrote 'Morning Mood' for Henrik Ibsen's 'Peer Gynt'?", a: "Jean Sibelius", b: "Carl Nielsen", c: "Johan Svendsen", d: "Edvard Grieg", correct: "d" },
  { category: "World Cuisine", question: "Paella, a saffron rice dish cooked in a wide pan, originated around which country's Valencia region?", a: "Spain", b: "Portugal", c: "Greece", d: "Italy", correct: "a" },
  { category: "Mathematics", question: "What is the geometric term for a quadrilateral with exactly one pair of parallel sides?", a: "Rhombus", b: "Trapezoid", c: "Kite", d: "Parallelogram", correct: "b" },
  { category: "Mythology", question: "In Norse legend, what is the eight-legged steed ridden by Odin?", a: "Fenrir", b: "Huginn", c: "Sleipnir", d: "Jormungandr", correct: "c" },
  { category: "Oceanography", question: "Which landlocked salt lake borders the lowest elevation on dry land on Earth?", a: "Caspian Sea", b: "Red Sea", c: "Aral Sea", d: "Dead Sea", correct: "d" },
  { category: "Film History", question: "Which 2019 South Korean thriller won the Academy Award for Best Picture?", a: "Parasite", b: "Oldboy", c: "Minari", d: "Decision to Leave", correct: "a" },
  { category: "Inventions", question: "Who received the first U.S. patent for the practical telephone in 1876?", a: "Guglielmo Marconi", b: "Alexander Graham Bell", c: "Elisha Gray", d: "Reginald Fessenden", correct: "b" }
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

// Curated multi-round progressive pools with explanations for THE GAUNTLET offline/fallback generation
const gauntletFallbackPools = {
  1: [
    { category: "Animal Kingdom", question: "Which black-and-white striped mammal is native to the grasslands of Africa?", a: "Tapir", b: "Zebra", c: "Okapi", d: "Lemur", correct: "b", explanation: "Zebras are wild African equids known for their distinctive individual stripe patterns." },
    { category: "Geography", question: "In which Italian capital city does the ancient Colosseum stand?", a: "Venice", b: "Florence", c: "Rome", d: "Turin", correct: "c", explanation: "Completed in 80 CE, the Flavian Amphitheatre (Colosseum) stands in central Rome." },
    { category: "Everyday Science", question: "Which massive star at the center of our solar system supplies light and heat energy to Earth?", a: "Polaris", b: "The Sun", c: "Sirius", d: "Betelgeuse", correct: "b", explanation: "The Sun is a G-type main-sequence star whose radiation drives Earth's climate and photosynthesis." },
    { category: "Food & Nature", question: "Which golden liquid is produced by worker bees from flower nectar?", a: "Maple syrup", b: "Honey", c: "Molasses", d: "Agave", correct: "b", explanation: "Bees process and evaporate flower nectar inside hive honeycombs to produce honey." },
    { category: "Geometry", question: "How many equal sides does an equilateral triangle have?", a: "Two", b: "Three", c: "Four", d: "Five", correct: "b", explanation: "Every triangle has three sides, and an equilateral triangle has all three sides equal in length." },
    { category: "World Geography", question: "Which continent is bordered by both the Atlantic Ocean on the east and the Pacific Ocean on the west?", a: "Europe", b: "North America", c: "Africa", d: "Australia", correct: "b", explanation: "North America lies between the Atlantic Ocean to the east and the Pacific Ocean to the west." },
    { category: "Music", question: "Which wind instrument is commonly played by buzzing the lips into a cup-shaped brass mouthpiece with three valves?", a: "Flute", b: "Clarinet", c: "Trumpet", d: "Xylophone", correct: "c", explanation: "The trumpet uses three piston valves and lip vibration to sound notes in the brass family." },
    { category: "Calendar", question: "In the Gregorian calendar, which month is the only one with fewer than 30 days?", a: "January", b: "February", c: "April", d: "November", correct: "b", explanation: "February has 28 days in common years and 29 days in leap years." }
  ],
  2: [
    { category: "World Capitals", question: "What is the capital city of Greece, named after the goddess of wisdom?", a: "Thessaloniki", b: "Sparta", c: "Athens", d: "Rhodes", correct: "c", explanation: "Athens is one of the world's oldest cities and takes its name from Athena, patron goddess of wisdom." },
    { category: "Art", question: "Which Dutch painter created the geometric De Stijl grid paintings featuring red, yellow, and blue rectangles?", a: "Paul Klee", b: "Piet Mondrian", c: "Georges Braque", d: "Marc Chagall", correct: "b", explanation: "Piet Mondrian pioneered Neo-Plasticism, reducing painting to horizontal/vertical black lines and primary colors." },
    { category: "Biology", question: "Which liquid tissue circulates nutrients, oxygen, and immune cells through arteries and veins?", a: "Lymph", b: "Blood", c: "Plasma alone", d: "Bile", correct: "b", explanation: "Blood transports oxygen, nutrients, hormones, and immune cells throughout the circulatory system." },
    { category: "Physics", question: "At standard sea-level pressure, at what temperature Celsius does pure liquid water boil into steam?", a: "50°C", b: "80°C", c: "100°C", d: "120°C", correct: "c", explanation: "By definition on the Celsius scale, pure water boils at 100°C at standard atmospheric pressure." },
    { category: "Sports", question: "In boxing, how many minutes does each standard professional round last?", a: "Two minutes", b: "Three minutes", c: "Four minutes", d: "Five minutes", correct: "b", explanation: "Standard professional boxing bouts are contested in three-minute rounds with one-minute breaks." },
    { category: "Astronomy", question: "Which planet in our solar system is surrounded by a faint blue-green methane atmosphere and sits farthest from the Sun?", a: "Uranus", b: "Neptune", c: "Saturn", d: "Venus", correct: "b", explanation: "Neptune orbits eighth from the Sun and owes its vivid azure tint largely to atmospheric methane." },
    { category: "Literature", question: "Who wrote the fantasy trilogy 'The Lord of the Rings'?", a: "C. S. Lewis", b: "J. R. R. Tolkien", c: "Terry Pratchett", d: "Ursula K. Le Guin", correct: "b", explanation: "Oxford philologist J. R. R. Tolkien published 'The Lord of the Rings' across 1954–1955." },
    { category: "Economics", question: "What is the official national currency of Switzerland?", a: "Euro", b: "Swiss franc", c: "Swiss krone", d: "Mark", correct: "b", explanation: "Although surrounded by Eurozone neighbors, Switzerland retains the Swiss franc (CHF)." }
  ],
  3: [
    { category: "Chemistry", question: "What is the chemical symbol for Sodium on the periodic table?", a: "So", b: "Sd", c: "Na", d: "Sm", correct: "c", explanation: "Sodium's symbol 'Na' comes from its Latin name, natrium." },
    { category: "World Capitals", question: "What is the official capital city of South Africa's executive government branch?", a: "Johannesburg", b: "Pretoria", c: "Durban", d: "Port Elizabeth", correct: "b", explanation: "Pretoria serves as South Africa's executive capital alongside Cape Town (legislative) and Bloemfontein (judicial)." },
    { category: "Human Body", question: "Which large paired organs inside the thoracic cavity exchange inhaled oxygen for exhaled carbon dioxide?", a: "Kidneys", b: "Lungs", c: "Adrenal glands", d: "Tonsils", correct: "b", explanation: "Tiny alveoli inside the lungs allow oxygen to diffuse into blood and carbon dioxide to exit." },
    { category: "World History", question: "In which year did India officially adopt its constitution and become a democratic republic on January 26?", a: "1947", b: "1948", c: "1950", d: "1952", correct: "c", explanation: "On January 26, 1950—celebrated annually as Republic Day—the Constitution of India entered into force." },
    { category: "Science", question: "Which noble gas is lighter than air and widely used to lift scientific weather balloons safely without catching fire?", a: "Argon", b: "Helium", c: "Neon", d: "Radon", correct: "b", explanation: "Helium provides strong lift like hydrogen while being chemically inert and nonflammable." },
    { category: "Technology", question: "In computing, what acronym names the non-volatile firmware interface that initializes hardware on modern PCs instead of legacy BIOS?", a: "RAID", b: "UEFI", c: "DHCP", d: "SMTP", correct: "b", explanation: "UEFI (Unified Extensible Firmware Interface) replaced traditional 16-bit BIOS firmware on modern motherboards." },
    { category: "Geography", question: "Which European river flows through four national capitals: Vienna, Bratislava, Budapest, and Belgrade?", a: "Rhine", b: "Elbe", c: "Danube", d: "Vistula", correct: "c", explanation: "Flowing 2,850 kilometers to the Black Sea, the Danube passes through ten countries and four capitals." },
    { category: "Art", question: "Who painted 'The Night Watch', the dramatic 1642 civic militia portrait housed in Amsterdam's Rijksmuseum?", a: "Johannes Vermeer", b: "Rembrandt van Rijn", c: "Jan van Eyck", d: "Peter Paul Rubens", correct: "b", explanation: "Rembrandt van Rijn painted the monumental 'The Night Watch' with striking chiaroscuro lighting in 1642." }
  ],
  4: [
    { category: "Medicine", question: "Which French microbiologist developed the anthrax and rabies vaccines alongside the food-safety process named after him?", a: "Edward Jenner", b: "Louis Pasteur", c: "Robert Koch", d: "Ignaz Semmelweis", correct: "b", explanation: "Louis Pasteur pioneered germ theory, pasteurization, and several breakthrough vaccines." },
    { category: "Geography", question: "Which waterway separates the Malay Peninsula from the Indonesian island of Sumatra?", a: "Sunda Strait", b: "Strait of Malacca", c: "Bering Strait", d: "Torres Strait", correct: "b", explanation: "The Strait of Malacca is one of the busiest maritime trade corridors connecting the Indian and Pacific Oceans." },
    { category: "Literature", question: "Who wrote 'Fahrenheit 451', depicting a dystopian future where firemen burn banned books?", a: "Kurt Vonnegut", b: "Ray Bradbury", c: "Isaac Asimov", d: "Arthur C. Clarke", correct: "b", explanation: "Ray Bradbury published 'Fahrenheit 451' in 1953, referencing the paper autoignition temperature." },
    { category: "Geography", question: "Which landlocked Asian country lies wedged entirely between Russia to the north and China to the south?", a: "Kazakhstan", b: "Mongolia", c: "Kyrgyzstan", d: "Nepal", correct: "b", explanation: "Mongolia shares borders solely with Russia and China and has no direct coastline." },
    { category: "Music History", question: "Which Austrian prodigy composed the 'Symphony No. 40 in G minor' and 'The Magic Flute'?", a: "Joseph Haydn", b: "Wolfgang Amadeus Mozart", c: "Anton Bruckner", d: "Gustav Mahler", correct: "b", explanation: "Mozart completed Symphony No. 40 in 1788 and premiered 'The Magic Flute' in Vienna in 1791." },
    { category: "Physics", question: "What is the SI unit of magnetic flux density (magnetic field strength)?", a: "Weber", b: "Farad", c: "Tesla", d: "Henry", correct: "c", explanation: "The tesla (T) measures magnetic field strength and honors electrical pioneer Nikola Tesla." },
    { category: "History", question: "Issued in 1789 during the French Revolution, which landmark charter proclaimed universal civic equality?", a: "Edict of Fontainebleau", b: "Declaration of the Rights of Man and of the Citizen", c: "Treaty of Amiens", d: "Code Napoleon", correct: "b", explanation: "Adopted by France's National Constituent Assembly in August 1789, it shaped modern human-rights charters." },
    { category: "Computer Science", question: "Who co-invented the World Wide Web in 1989 while working as a software engineer at CERN?", a: "Vint Cerf", b: "Tim Berners-Lee", c: "Marc Andreessen", d: "Ken Thompson", correct: "b", explanation: "Sir Tim Berners-Lee proposed HTTP, HTML, and URLs at CERN in 1989–1990." }
  ],
  5: [
    { category: "Grand Finale", question: "Which 1912 geophysical theory by Alfred Wegener proposed that Earth's continents slowly drifted across the globe?", a: "Plate subduction", b: "Continental drift", c: "Seafloor spreading", d: "Isostasy", correct: "b", explanation: "Wegener's continental drift hypothesis compiled matching coastlines, fossils, and rock belts across oceans." },
    { category: "Grand Finale", question: "Which Scottish physicist unified electricity, magnetism, and light into four foundational equations published in 1865?", a: "Michael Faraday", b: "James Clerk Maxwell", c: "Lord Kelvin", d: "Heinrich Hertz", correct: "b", explanation: "Maxwell's equations proved that light itself travels as an electromagnetic wave." },
    { category: "Grand Finale", question: "Which 18th-century German philosopher authored 'Critique of Pure Reason', reshaping modern epistemology?", a: "Georg Wilhelm Friedrich Hegel", b: "Immanuel Kant", c: "Arthur Schopenhauer", d: "Gottfried Wilhelm Leibniz", correct: "b", explanation: "Published in 1781, Immanuel Kant's 'Critique of Pure Reason' bridged rationalism and empiricism." },
    { category: "Grand Finale", question: "Which ancient library complex in Nineveh, built in the 7th century BCE, preserved thousands of cuneiform clay tablets?", a: "Library of Pergamum", b: "Library of Ashurbanipal", c: "House of Wisdom", d: "Imperial Library of Constantinople", correct: "b", explanation: "Assyrian king Ashurbanipal assembled over 30,000 cuneiform tablets at Nineveh, including the Epic of Gilgamesh." }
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
    { category: "History", difficulty: "easy", question: "Which European ship sank on her maiden voyage across the North Atlantic in April 1912?", a: "RMS Lusitania", b: "RMS Titanic", c: "SS Andrea Doria", d: "HMS Hood", correct: "b", explanation: "RMS Titanic struck an iceberg on April 14–15, 1912 during her maiden voyage from Southampton toward New York." },
    { category: "Geography", difficulty: "easy", question: "Which mighty South American river flows eastward across Brazil to discharge into the Atlantic Ocean?", a: "Orinoco", b: "Amazon", c: "Parana", d: "Sao Francisco", correct: "b", explanation: "Draining the vast Amazon Basin, the Amazon empties into the Atlantic along Brazil's northeastern coast." },
    { category: "Science", difficulty: "easy", question: "What force opposes motion when two solid surfaces slide or rub directly against each other?", a: "Buoyancy", b: "Friction", c: "Tension", d: "Radiation", correct: "b", explanation: "Friction converts part of kinetic sliding energy into thermal heat between contacting surfaces." },
    { category: "Technology", difficulty: "easy", question: "Which two-letter programming language suffix commonly identifies Cascading Style Sheets on the web?", a: ".html", b: ".css", c: ".json", d: ".xml", correct: "b", explanation: "Stylesheet files ending in .css define visual layout, colors, and typography for HTML documents." },
    { category: "Sports", difficulty: "easy", question: "In golf, what term describes completing a hole in one stroke fewer than par?", a: "Eagle", b: "Birdie", c: "Bogey", d: "Albatross", correct: "b", explanation: "Scoring one under par on a hole is called a birdie, while two under par is an eagle." },
    { category: "Literature", difficulty: "easy", question: "Who created the fictional detective Miss Marple alongside Hercule Poirot?", a: "Dorothy L. Sayers", b: "Agatha Christie", c: "Ngaio Marsh", d: "P. D. James", correct: "b", explanation: "British mystery author Agatha Christie introduced both Hercule Poirot and Miss Jane Marple." },
    { category: "Entertainment", difficulty: "easy", question: "Which 2001 animated DreamWorks comedy features an ogre living in a swamp voiced by Mike Myers?", a: "Madagascar", b: "Shrek", c: "Kung Fu Panda", d: "Megamind", correct: "b", explanation: "DreamWorks released 'Shrek' in 2001, winning the inaugural Academy Award for Best Animated Feature." },
    { category: "Mathematics", difficulty: "easy", question: "What is the square root of 144?", a: "11", b: "12", c: "13", d: "14", correct: "b", explanation: "Multiplying 12 by 12 gives 144, so the principal square root of 144 is 12." },
    { category: "Politics", difficulty: "medium", question: "In which European city is the International Court of Justice headquartered inside the Peace Palace?", a: "Brussels", b: "The Hague", c: "Geneva", d: "Vienna", correct: "b", explanation: "The Peace Palace in The Hague, Netherlands houses the UN's International Court of Justice." },
    { category: "General Knowledge", difficulty: "medium", question: "How many individual dots make up the raised 2x3 cell grid in standard Grade-1 Braille?", a: "Four", b: "Six", c: "Eight", d: "Ten", correct: "b", explanation: "Standard Braille arranges up to six raised dots in two vertical columns of three." },
    { category: "History", difficulty: "medium", question: "Which 1919 peace treaty formally concluded the state of war between Germany and the Allied Powers after WWI?", a: "Treaty of Brest-Litovsk", b: "Treaty of Versailles", c: "Treaty of Sevres", d: "Treaty of Rapallo", correct: "b", explanation: "Signed in June 1919 at the Palace of Versailles, the treaty officially ended World War I with Germany." },
    { category: "Geography", difficulty: "medium", question: "Which narrow body of water separates mainland Australia from the island state of Tasmania?", a: "Torres Strait", b: "Bass Strait", c: "Cook Strait", d: "Sunda Strait", correct: "b", explanation: "Bass Strait separates Victoria on Australia's southern mainland from Tasmania." },
    { category: "Science", difficulty: "medium", question: "Which silvery reactive metal with atomic number 3 powers most modern rechargeable electric-vehicle batteries?", a: "Cobalt", b: "Lithium", c: "Cadmium", d: "Gallium", correct: "b", explanation: "Lithium-ion cells leverage lithium's tiny atomic mass and high electrochemical potential." },
    { category: "Technology", difficulty: "medium", question: "In Unix-like operating systems, what command prints the current working directory path?", a: "ls", b: "pwd", c: "grep", d: "chmod", correct: "b", explanation: "The 'pwd' command stands for Print Working Directory." },
    { category: "Sports", difficulty: "medium", question: "Which country won the first-ever Rugby World Cup tournament held in 1987?", a: "Australia", b: "New Zealand", c: "South Africa", d: "England", correct: "b", explanation: "New Zealand's All Blacks defeated France 29–9 in the inaugural 1987 Rugby World Cup final in Auckland." },
    { category: "Literature", difficulty: "medium", question: "In Jules Verne's 'Twenty Thousand Leagues Under the Seas', what is the name of Captain Nemo's submarine?", a: "Pequod", b: "Nautilus", c: "Albatross", d: "Calypso", correct: "b", explanation: "Captain Nemo commands the electrically powered submarine Nautilus beneath the world's oceans." },
    { category: "Entertainment", difficulty: "medium", question: "Which double-reed bass woodwind instrument often provides the comedic duck-like or deep orchestral voice in 'Peter and the Wolf'?", a: "Contrabass clarinet", b: "Bassoon", c: "English horn", d: "Baritone saxophone", correct: "b", explanation: "Prokofiev famously assigned the grumpy grandfather motif in 'Peter and the Wolf' to the bassoon." },
    { category: "Mathematics", difficulty: "medium", question: "In Roman numerals, which single letter represents the value 500?", a: "L", b: "C", c: "D", d: "M", correct: "c", explanation: "In standard Roman notation, I=1, V=5, X=10, L=50, C=100, D=500, and M=1000." },
    { category: "Politics", difficulty: "hard", question: "Which 1945 UN-system charter established the five permanent Security Council members at San Francisco?", a: "Atlantic Charter", b: "United Nations Charter", c: "Kellogg-Briand Pact", d: "Geneva Convention", correct: "b", explanation: "Delegates signed the United Nations Charter in San Francisco on June 26, 1945." },
    { category: "Science", difficulty: "hard", question: "Which elementary particle mediates the electromagnetic force in the Standard Model of physics?", a: "Gluon", b: "Photon", c: "W boson", d: "Neutrino", correct: "b", explanation: "Photons are massless gauge bosons responsible for transmitting all electromagnetic interactions." },
    { category: "Geography", difficulty: "hard", question: "Which large saltwater lake in Central Asia has shrunk drastically since the 1960s due to river diversion?", a: "Lake Balkhash", b: "Aral Sea", c: "Lake Issyk-Kul", d: "Lake Urmia", correct: "b", explanation: "Diverting the Amu Darya and Syr Darya rivers caused the Aral Sea to lose most of its surface area." },
    { category: "General Knowledge", difficulty: "hard", question: "Which 15th-century wooden string instrument with a pear-shaped body and angled pegbox flourished during the Renaissance?", a: "Balalaika", b: "Lute", c: "Sitar", d: "Mandocello", correct: "b", explanation: "The plucked lute was Europe's premier solo and accompaniment instrument throughout the Renaissance." },
    { category: "Technology", difficulty: "hard", question: "Which sorting algorithm divides an array around a chosen pivot element with average time complexity O(n log n)?", a: "Insertion sort", b: "Quicksort", c: "Bubble sort", d: "Counting sort", correct: "b", explanation: "Tony Hoare developed Quicksort in 1959, partitioning subarrays recursively around pivot values." },
    { category: "Sports", difficulty: "hard", question: "Which demanding two-day Olympic track-and-field competition tests athletes across ten separate running, jumping, and throwing events?", a: "Heptathlon", b: "Decathlon", c: "Pentathlon", d: "Triathlon", correct: "b", explanation: "The men's Olympic decathlon spans 10 events across two days, from the 100m sprint to the 1500m run." }
  ],
  round2: {
    tier100k: [
      { category: "History", difficulty: "r2_100k", question: "Discovered in 1901 in a Persian royal context, which black diorite stele preserves the famous Babylonian legal code?", a: "Rosetta Stone", b: "Code of Hammurabi", c: "Behistun Relief", d: "Moabite Stone", correct: "b", explanation: "King Hammurabi of Babylon promulgated 282 laws carved onto a diorite stele around 1750 BCE." },
      { category: "Science", difficulty: "r2_100k", question: "In chemistry, what law states that equal volumes of ideal gases at the same temperature and pressure contain equal numbers of molecules?", a: "Boyle's Law", b: "Avogadro's Law", c: "Dalton's Law", d: "Graham's Law", correct: "b", explanation: "Proposed by Amedeo Avogadro in 1811, this law underpins the modern mole concept." },
      { category: "Geography", difficulty: "r2_100k", question: "Which strait links the Aegean Sea to the Sea of Marmara west of Istanbul?", a: "Kerch Strait", b: "Dardanelles", c: "Strait of Otranto", d: "Strait of Bonifacio", correct: "b", explanation: "Known in antiquity as the Hellespont, the Dardanelles links the Aegean Sea with the Sea of Marmara." },
      { category: "Literature", difficulty: "r2_100k", question: "Which Mexican writer authored the landmark 1955 short novel 'Pedro Paramo'?", a: "Octavio Paz", b: "Juan Rulfo", c: "Carlos Fuentes", d: "Elena Garro", correct: "b", explanation: "Juan Rulfo's slim 1955 novel 'Pedro Paramo' strongly influenced modern Latin American literature." }
    ],
    tier250k: [
      { category: "Politics", difficulty: "r2_250k", question: "Signed in 1992, which European treaty laid the legal foundation for the European Union and the Euro currency?", a: "Treaty of Rome", b: "Maastricht Treaty", c: "Schengen Agreement", d: "Treaty of Lisbon", correct: "b", explanation: "The Maastricht Treaty formally created the European Union and set convergence criteria for the single currency." },
      { category: "Mathematics", difficulty: "r2_250k", question: "Which theorem guarantees that every integer greater than 1 can be factored uniquely into prime numbers?", a: "Chinese Remainder Theorem", b: "Fundamental Theorem of Arithmetic", c: "Fermat's Little Theorem", d: "Wilson's Theorem", correct: "b", explanation: "Unique prime factorization underpins number theory and modern RSA cryptography." },
      { category: "Technology", difficulty: "r2_250k", question: "Which 1976 paper by Whitfield Diffie and Martin Hellman introduced public-key cryptography?", a: "On Distributed Communications", b: "New Directions in Cryptography", c: "A Method for Obtaining Digital Signatures", d: "Communication Theory of Secrecy Systems", correct: "b", explanation: "Diffie and Hellman's 1976 landmark showed two parties could establish a shared secret over a public channel." },
      { category: "Sports", difficulty: "r2_250k", question: "Which gymnastic apparatus event is contested exclusively by women in standard artistic gymnastics competition?", a: "Vault", b: "Uneven bars", c: "Floor exercise", d: "Pommel horse", correct: "b", explanation: "Women compete on vault, uneven bars, balance beam, and floor exercise, whereas men compete on parallel bars and high bar." }
    ],
    tier500k: [
      { category: "Science", difficulty: "r2_500k", question: "Which experimental physicist earned the 1936 Nobel Prize for discovering the positron in cosmic-ray cloud chambers?", a: "Robert Millikan", b: "Carl David Anderson", c: "James Chadwick", d: "Arthur Compton", correct: "b", explanation: "Carl Anderson identified the first antimatter particle, the positively charged positron, in 1932." },
      { category: "History", difficulty: "r2_500k", question: "Which 13th-century Venetian merchant dictated a famous travelogue while imprisoned in Genoa detailing Kublai Khan's court?", a: "Niccolo de' Conti", b: "Marco Polo", c: "Giovanni da Pian del Carpine", d: "Matteo Ricci", correct: "b", explanation: "Marco Polo collaborated with writer Rustichello da Pisa to recount his decades in East Asia." },
      { category: "Entertainment", difficulty: "r2_500k", question: "Which 1959 film directed by William Wyler became the first movie in Oscar history to win 11 Academy Awards?", a: "Gone with the Wind", b: "Ben-Hur", c: "West Side Story", d: "Lawrence of Arabia", correct: "b", explanation: "Starring Charlton Heston, 'Ben-Hur' won 11 Oscars—a record equaled only by 'Titanic' and 'The Lord of the Rings: The Return of the King'." },
      { category: "Geography", difficulty: "r2_500k", question: "Which vast high-altitude plateau, averaging over 4,500 meters above sea level, is nicknamed 'the Roof of the World'?", a: "Altiplano", b: "Tibetan Plateau", c: "Deccan Plateau", d: "Putorana Plateau", correct: "b", explanation: "Covering around 2.5 million square kilometers, the Tibetan Plateau is Earth's highest and largest plateau." }
    ],
    tier1m: [
      { category: "Mathematics", difficulty: "r2_1m", question: "Which Norwegian mathematician proved in 1824 that there is no general algebraic radical formula for degree-five polynomials?", a: "Niels Henrik Abel", b: "Sophus Lie", c: "Evariste Galois", d: "Carl Jacobi", correct: "a", explanation: "Niels Henrik Abel published the proof of the unsolvability of the general quintic in 1824 (the Abel-Ruffini theorem)." },
      { category: "History", difficulty: "r2_1m", question: "Which 1689 English parliamentary statute established parliamentary supremacy and barred royal suspension of laws?", a: "Act of Settlement", b: "Bill of Rights 1689", c: "Petition of Right", d: "Habeas Corpus Act", correct: "b", explanation: "Passed after the Glorious Revolution, the 1689 English Bill of Rights curtailed monarchical authority." },
      { category: "Literature", difficulty: "r2_1m", question: "In Dante Alighieri's 'Inferno', which ancient Roman poet serves as Dante's guide through Hell and Purgatory?", a: "Ovid", b: "Virgil", c: "Horace", d: "Seneca", correct: "b", explanation: "Virgil, author of the 'Aeneid', guides Dante through the realms of the Inferno and Purgatorio." },
      { category: "Science", difficulty: "r2_1m", question: "Which English physicist discovered the neutron in 1932 by bombarding beryllium with alpha particles?", a: "Ernest Rutherford", b: "James Chadwick", c: "J. J. Thomson", d: "Frederick Soddy", correct: "b", explanation: "James Chadwick's 1932 discovery of the uncharged neutron earned the 1935 Nobel Prize in Physics." }
    ]
  },
  switchPool: [
    { category: "General Knowledge", difficulty: "medium", question: "Which Baroque keyboard instrument produces sound by plucking its strings with quills rather than striking them with hammers?", a: "Clavichord", b: "Harpsichord", c: "Accordion", d: "Celesta", correct: "b", explanation: "Unlike a hammer-action piano, a harpsichord plucks each string with a quill or plastic plectrum." },
    { category: "Science", difficulty: "medium", question: "Which noble gas emits a pale violet-blue glow in standard laboratory discharge tubes and is the third most abundant gas in dry air?", a: "Neon", b: "Argon", c: "Krypton", d: "Helium", correct: "b", explanation: "Argon makes up roughly 0.93% of dry Earth air, behind only nitrogen and oxygen." },
    { category: "Geography", difficulty: "medium", question: "Which country consists of more than 17,000 islands straddling the Equator between the Indian and Pacific Oceans?", a: "Philippines", b: "Indonesia", c: "Japan", d: "Maldives", correct: "b", explanation: "Indonesia is the world's largest archipelagic state, spanning Sumatra, Java, Borneo, Sulawesi, and thousands of smaller islands." },
    { category: "History", difficulty: "medium", question: "In which year did the Apollo 13 crew safely splash down in the Pacific Ocean after aborting their lunar landing?", a: "1968", b: "1970", c: "1972", d: "1974", correct: "b", explanation: "After an oxygen tank ruptured en route to the Moon, Apollo 13 returned safely to Earth on April 17, 1970." },
    { category: "Sports", difficulty: "medium", question: "In ice hockey, what achievement occurs when three goals are scored by the same player in a single game?", a: "Shutout", b: "Hat trick", c: "Power play", d: "Breakaway", correct: "b", explanation: "Scoring three goals in one game is celebrated as a hat trick, often marked by fans tossing caps onto the ice." },
    { category: "Entertainment", difficulty: "medium", question: "Which 1941 Orson Welles drama begins with newspaper tycoon Charles Foster Kane uttering the word 'Rosebud'?", a: "Casablanca", b: "Citizen Kane", c: "Sunset Boulevard", d: "The Maltese Falcon", correct: "b", explanation: "Orson Welles co-wrote, directed, and starred in 'Citizen Kane' (1941), a landmark of modern cinematography." },
    { category: "Politics", difficulty: "medium", question: "Which Swiss city on the shores of Lake Geneva houses the European headquarters of the United Nations at the Palais des Nations?", a: "Basel", b: "Geneva", c: "Zurich", d: "Lausanne", correct: "b", explanation: "Geneva hosts the Palais des Nations, the World Health Organization, and the Red Cross headquarters." },
    { category: "Technology", difficulty: "medium", question: "Which data format stands for 'JavaScript Object Notation' and uses human-readable key-value pairs?", a: "YAML", b: "JSON", c: "CSV", d: "BSON", correct: "b", explanation: "JSON (JavaScript Object Notation) is the lightweight text data interchange format ubiquitous in web APIs." }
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

// Track recently served questions so consecutive rounds never repeat
const recentQuestionTexts = [];
const MAX_RECENT_QUESTIONS = 120;

function recordRecentQuestions(questions) {
  if (!Array.isArray(questions)) return;
  for (const q of questions) {
    const text = (q && (q.question || q.q) || '').trim();
    if (text && !recentQuestionTexts.includes(text)) {
      recentQuestionTexts.push(text);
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
  const pickFromSegment = (seg, needed) => {
    if (needed <= 0 || !seg.length) return [];
    const fresh = seg.filter(q => !recentQuestionTexts.includes((q.question || '').trim()));
    const picked = shuffleArray(fresh).slice(0, needed);
    if (picked.length < needed) {
      const usedSet = new Set(picked.map(q => q.question));
      const rem = shuffleArray(seg.filter(q => !usedSet.has(q.question))).slice(0, needed - picked.length);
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
  const seen = new Set();
  const out = [];
  for (const q of list) {
    const txt = (q && q.question ? String(q.question) : '').trim();
    if (txt && !seen.has(txt) && !excludeSet.has(txt)) {
      seen.add(txt);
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
    const pickRound = (pool, count, roundNum, diffLabel) => {
      const filtered = pool.filter(q => !excludeSet.has((q.question || '').trim()));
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
    const usedStems = new Set(excludeSet);
    const takeUnique = (pool, count, roundNum, diffLabel) => {
      const out = [];
      const candidates = shuffleArray(prioritizePoolByTopic(pool, topic));
      for (const item of candidates) {
        if (out.length >= count) break;
        const validated = validateShuffleQuestion(item, roundNum, diffLabel || item.difficulty);
        if (validated && !usedStems.has(validated.question)) {
          usedStems.add(validated.question);
          out.push(validated);
        }
      }
      if (out.length < count) {
        const relaxed = shuffleArray(pool);
        for (const item of relaxed) {
          if (out.length >= count) break;
          const validated = validateShuffleQuestion(item, roundNum, diffLabel || item.difficulty);
          if (validated && !out.some(x => x.question === validated.question) && !excludeSet.has(validated.question)) {
            usedStems.add(validated.question);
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

async function getOpenTdbToken(forceNew = false) {
  if (openTdbSessionToken && !forceNew) return openTdbSessionToken;
  try {
    const resp = await fetch('https://opentdb.com/api_token.php?command=request');
    const data = await resp.json();
    if (data && data.response_code === 0 && data.token) {
      openTdbSessionToken = data.token;
      return openTdbSessionToken;
    }
  } catch (e) {
    // Ignore token request error
  }
  return null;
}

async function fetchOpenTdbBatch(amount, difficulty, categoryId = null) {
  const token = await getOpenTdbToken(false);
  const buildUrl = (tok, useCategory = true) => {
    let url = `https://opentdb.com/api.php?amount=${amount}&type=multiple`;
    if (difficulty) url += `&difficulty=${difficulty}`;
    if (useCategory && categoryId) url += `&category=${categoryId}`;
    if (tok) url += `&token=${encodeURIComponent(tok)}`;
    return url;
  };

  let resp = await fetch(buildUrl(token, true));
  let data = await resp.json();

  // If session token is exhausted (code 4) or invalid (code 3), request a fresh token and retry once
  if (data && (data.response_code === 3 || data.response_code === 4)) {
    const freshToken = await getOpenTdbToken(true);
    resp = await fetch(buildUrl(freshToken, true));
    data = await resp.json();
  }

  // If category-specific request returned insufficient results (code 1), retry without category lock
  if (categoryId && (!data || data.response_code !== 0 || !Array.isArray(data.results) || data.results.length < Math.min(amount, 3))) {
    resp = await fetch(buildUrl(token, false));
    data = await resp.json();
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
    const ai = getGeminiClient();
    // Priority 1: Gemini AI live generation (when GEMINI_API_KEY is configured)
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
          }
        });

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

// POST /api/lifeline-hint - Generates calibrated Phone-A-Friend or Ask The Host advice
app.post('/api/lifeline-hint', async (req, res) => {
  const body = req.body || {};
  const lifeline = body.lifeline === 'ath' ? 'ath' : 'paf';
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
    if (lifeline === 'ath') {
      if (confidence >= 84) {
        return `Looking closely at ${category}, I'm feeling very good about Option ${upper}${optLabel}. I'd put my confidence around ${confidence}% — trust the studio instincts!`;
      }
      const backupUpper = (suggestedLetter !== targetLetter ? targetLetter : decoys).toUpperCase();
      return `Tough call at Question ${level}! My gut leans toward Option ${upper}${optLabel}, though ${backupUpper} also crossed my mind. Around ${confidence}% confident — take a moment before you lock in.`;
    }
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
      const roleDesc = lifeline === 'ath'
        ? 'You are the witty, dramatic host of Who Wants To Be A Millionaire giving the contestant honest, helpful guidance.'
        : `You are ${fallbackPersona.name} (${fallbackPersona.title}), a sharp friend on Phone-A-Friend with only 30 seconds to help.`;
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

  // 1. Direct path from root
  const directPath = path.join(__dirname, decodedPath);
  if (fs.existsSync(directPath)) {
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
