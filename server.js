import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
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

const modelCooldownUntil = new Map();
const TRIVIA_MODELS = ['gemini-3.5-flash-lite', 'gemini-helium'];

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
  console.info(`[Gemini:${context}] Fallback active:`, msg.slice(0, 220));
}

async function createFreshTriviaInteraction(ai, requestBody, timeoutMs, label) {
  let lastErr = null;
  const now = Date.now();
  for (const model of TRIVIA_MODELS) {
    const coolUntil = modelCooldownUntil.get(model) || 0;
    if (now < coolUntil) continue;
    try {
      const interaction = await withTimeout(
        ai.interactions.create({ ...requestBody, model }),
        timeoutMs,
        `${label}-${model}`
      );
      return { interaction, model };
    } catch (err) {
      lastErr = err;
      const msg = (err && (err.message || String(err))) || '';
      if (/RESOURCE_EXHAUSTED|quota|429|rate limit/i.test(msg)) {
        modelCooldownUntil.set(model, Date.now() + 5 * 60 * 1000);
        console.info(`[Gemini:${label}] ${model} rate-limited; cooling down 5m and trying next model.`);
        continue;
      }
      if (isNetworkOrTimeoutError(err) || /503|high demand|overloaded|unavailable/i.test(msg)) {
        modelCooldownUntil.set(model, Date.now() + 5 * 1000);
        continue;
      }
      throw err;
    }
  }
  throw lastErr || new Error('All trivia AI models are temporarily unavailable.');
}

app.use(express.json({ limit: '25mb' }));

// Rich multi-tier curated trivia bank (Refreshed Edition — balanced A/B/C/D)
const tier1Pool = [
  { category: "Calendar & Time", question: "How many months in the standard Gregorian calendar have exactly 30 days?", a: "Three", b: "Four", c: "Five", d: "Six", correct: "b" },
  { category: "Animal Kingdom", question: "Which ocean giant with baleen plates is the largest animal known to have ever lived on Earth?", a: "Blue whale", b: "Sperm whale", c: "Whale shark", d: "Giant squid", correct: "a" },
  { category: "Food & Drink", question: "Which golden sweet fluid is crafted by honeybees from collected flower nectar?", a: "Molasses", b: "Agave", c: "Honey", d: "Maple sap", correct: "c" },
  { category: "Everyday Physics", question: "Which simple tool uses a sloped flat surface to raise heavy loads with less effort?", a: "Wedge", b: "Pulley", c: "Axle", d: "Inclined plane", correct: "d" },
  { category: "World Landmarks", question: "Which colossal ancient amphitheater stands at the heart of Rome, Italy?", a: "Pantheon", b: "Colosseum", c: "Parthenon", d: "Circus Maximus", correct: "b" },
  { category: "Sports", question: "In basketball, what round inflatable object do players dribble and shoot through a hoop?", a: "Shuttle", b: "Puck", c: "Basketball", d: "Discus", correct: "c" },
  { category: "Geography", question: "Which cold continent encircles the geographic South Pole and holds most of Earth's ice?", a: "Antarctica", b: "Greenland", c: "Siberia", d: "Patagonia", correct: "a" },
  { category: "Children's Classics", question: "In Carlo Collodi's story, which wooden puppet's nose grows longer whenever he tells a lie?", a: "Geppetto", b: "Figaro", c: "Stromboli", d: "Pinocchio", correct: "d" },
  { category: "Botany", question: "Which flat green parts of most trees capture sunlight to drive photosynthesis?", a: "Bark", b: "Leaves", c: "Tubers", d: "Cones", correct: "b" },
  { category: "Culinary Basics", question: "Which crunchy Italian flatbread dish is traditionally topped with tomato sauce and melted mozzarella?", a: "Risotto", b: "Gnocchi", c: "Pizza", d: "Polenta", correct: "c" },
  { category: "World Geography", question: "Which northern country shares the longest international land border with the United States?", a: "Canada", b: "Mexico", c: "Russia", d: "Bahamas", correct: "a" },
  { category: "Solar System", question: "Which scorching planet closest to the Sun completes an orbit in just 88 Earth days?", a: "Venus", b: "Mars", c: "Ceres", d: "Mercury", correct: "d" },
  { category: "World Literature", question: "Which author penned the adventure novel 'Treasure Island' featuring Long John Silver?", a: "Rudyard Kipling", b: "Robert Louis Stevenson", c: "Daniel Defoe", d: "Jules Verne", correct: "b" },
  { category: "Marine Life", question: "Which playful marine mammal uses clicks and whistles and swims in social groups called pods?", a: "Walrus", b: "Manatee", c: "Dolphin", d: "Narwhal", correct: "c" },
  { category: "Earth Science", question: "What liquid precipitation falls directly from rainclouds when water droplets grow too heavy?", a: "Rain", b: "Frost", c: "Fog", d: "Hail", correct: "a" },
  { category: "Music Basics", question: "Which large four-stringed orchestral instrument sits lowest in pitch in the string family?", a: "Viola", b: "Cello", c: "Violin", d: "Double bass", correct: "d" },
  { category: "Mathematics", question: "How many sides does a standard flat triangle always have?", a: "Two", b: "Three", c: "Four", d: "Five", correct: "b" },
  { category: "Human Senses", question: "Which muscular organ inside the mouth holds thousands of taste buds for flavor detection?", a: "Palate", b: "Epiglottis", c: "Tongue", d: "Uvula", correct: "c" },
  { category: "Animation", question: "In Disney's 'Frozen', which cheerful talking snowman dreams of basking in warm summer sunshine?", a: "Olaf", b: "Sven", c: "Kristoff", d: "Hans", correct: "a" },
  { category: "World Currencies", question: "Which currency is shared by France, Germany, Spain, and Italy across the eurozone?", a: "Franc", b: "Mark", c: "Lira", d: "Euro", correct: "d" },
  { category: "Greek Mythology", question: "In Greek myth, which powerful god hurled bolts of lightning from atop Mount Olympus?", a: "Poseidon", b: "Zeus", c: "Hades", d: "Hermes", correct: "b" },
  { category: "Chemistry", question: "What common table seasoning has the chemical name sodium chloride (NaCl)?", a: "Baking soda", b: "Sugar", c: "Salt", d: "Vinegar", correct: "c" },
  { category: "Instruments", question: "Which brass instrument uses a sliding U-shaped metal tube to smoothly change musical pitch?", a: "Trombone", b: "Trumpet", c: "French horn", d: "Cornet", correct: "a" },
  { category: "Sports Rules", question: "In standard field tennis, what separates the two halves of the rectangular playing court?", a: "Ribbon", b: "Chalk wall", c: "Glass pane", d: "Net", correct: "d" },
  { category: "World Colors", question: "Mixing equal parts of primary yellow and blue pigments typically yields which hue?", a: "Magenta", b: "Green", c: "Crimson", d: "Amber", correct: "b" },
  { category: "Weather", question: "What colorful curved arc often appears in the sky when sunlight shines through falling rain?", a: "Corona", b: "Mirage", c: "Rainbow", d: "Cyclone", correct: "c" },
  { category: "Tools & Craft", question: "Which adjustable tool with a circular blade or toothed edge is used primarily to cut wood?", a: "Saw", b: "Level", c: "Trowel", d: "Wrench", correct: "a" },
  { category: "Astronomy", question: "Which gigantic star sits at the gravitational center of our entire Solar System?", a: "Sirius", b: "Polaris", c: "Vega", d: "The Sun", correct: "d" },
  { category: "Wildlife", question: "Which tiny buzzing bird can beat its wings so rapidly that it hovers and flies backward?", a: "Wren", b: "Hummingbird", c: "Swallow", d: "Finch", correct: "b" },
  { category: "Measurement", question: "How many seconds make up exactly one full minute on a standard clock?", a: "45", b: "50", c: "60", d: "90", correct: "c" }
];

const tier2Pool = [
  { category: "Victorian Literature", question: "In Robert Louis Stevenson's 1886 novella, which respectable doctor transforms into malicious Mr. Hyde?", a: "Dr. Jekyll", b: "Dr. Moreau", c: "Dr. Watson", d: "Dr. Seward", correct: "a" },
  { category: "Island Geography", question: "Which large volcanic island straddling the equator is famous for dragons found on neighboring Komodo?", a: "Borneo", b: "Sumatra", c: "Flores", d: "Sulawesi", correct: "c" },
  { category: "Physics", question: "Which optical law states that the angle of incidence equals the angle of reflection off a mirror?", a: "Snell's law", b: "Law of reflection", c: "Ohm's law", d: "Boyle's law", correct: "b" },
  { category: "Classical Music", question: "Which Austrian composer wrote the fiery 40th Symphony in G minor in 1788?", a: "Franz Haydn", b: "Gustav Mahler", c: "Anton Bruckner", d: "Wolfgang Amadeus Mozart", correct: "d" },
  { category: "World Cultures", question: "In Japan, what refined art folds square sheets of paper into cranes and animals without cutting?", a: "Origami", b: "Ikebana", c: "Kintsugi", d: "Bonsai", correct: "a" },
  { category: "Astronomy", question: "Which glowing comet visits the inner Solar System roughly every 75 to 76 Earth years?", a: "Hale-Bopp", b: "Hyakutake", c: "Halley's Comet", d: "Encke", correct: "c" },
  { category: "Literature", question: "Which Spanish author created the idealistic wandering knight Don Quixote de la Mancha?", a: "Lope de Vega", b: "Miguel de Cervantes", c: "Federico Garcia Lorca", d: "Calderon de la Barca", correct: "b" },
  { category: "World Cuisine", question: "Which velvety cold Spanish tomato soup originated in Andalusia and is served chilled in summer?", a: "Minestrone", b: "Bouillabaisse", c: "Ribollita", d: "Gazpacho", correct: "d" },
  { category: "Indian Heritage", question: "Which rock-cut cave temple complex in Maharashtra features intricate Buddhist, Hindu, and Jain shrines?", a: "Ellora Caves", b: "Elephanta Caves", c: "Barabar Caves", d: "Udayagiri Caves", correct: "a" },
  { category: "Measurement", question: "Which SI unit measures electric potential difference or voltage across two points?", a: "Watt", b: "Ampere", c: "Volt", d: "Tesla", correct: "c" },
  { category: "World Cinema", question: "Which acclaimed 1954 Japanese samurai epic directed by Akira Kurosawa inspired 'The Magnificent Seven'?", a: "Rashomon", b: "Seven Samurai", c: "Yojimbo", d: "Ran", correct: "b" },
  { category: "Geography", question: "Which rugged mountain chain separates France and Spain between the Bay of Biscay and Mediterranean?", a: "Alps", b: "Apennines", c: "Jura", d: "Pyrenees", correct: "d" },
  { category: "Chemistry", question: "Which abundant light metal with atomic number 13 is extracted chiefly from bauxite ore?", a: "Aluminum", b: "Titanium", c: "Magnesium", d: "Zinc", correct: "a" },
  { category: "World History", question: "Which ancient Roman general crossed the Rubicon river in 49 BCE, igniting a decisive civil war?", a: "Pompey", b: "Mark Antony", c: "Julius Caesar", d: "Scipio", correct: "c" },
  { category: "Popular Music", question: "Which Swedish pop quartet swept the 1974 Eurovision Song Contest with 'Waterloo'?", a: "Ace of Base", b: "ABBA", c: "Roxette", d: "Europe", correct: "b" },
  { category: "Wildlife", question: "Which massive flightless bird native to Africa lays the largest single egg of any living bird?", a: "Emu", b: "Cassowary", c: "Rhea", d: "Ostrich", correct: "d" },
  { category: "Space Exploration", question: "Which NASA lunar mission landed Neil Armstrong and Buzz Aldrin in the Sea of Tranquility in 1969?", a: "Apollo 11", b: "Apollo 8", c: "Apollo 13", d: "Apollo 17", correct: "a" },
  { category: "World Capitals", question: "What is the capital city of Hungary, formed in 1873 from Buda, Pest, and Obuda?", a: "Debrecen", b: "Szeged", c: "Budapest", d: "Pecs", correct: "c" },
  { category: "Inventions", question: "Which Scottish-born inventor received the landmark 1876 U.S. patent for the electric telephone?", a: "Thomas Edison", b: "Alexander Graham Bell", c: "Samuel Morse", d: "Guglielmo Marconi", correct: "b" },
  { category: "Botany", question: "Which crisp woody rings visible inside a cut tree trunk allow scientists to estimate the tree's age?", a: "Phloem bands", b: "Taproots", c: "Nodes", d: "Growth rings", correct: "d" },
  { category: "Olympic History", question: "Which iconic curved metallic device is carried by relay runners to ignite the Olympic cauldron?", a: "Olympic torch", b: "Olive laurel", c: "Relay baton", d: "Bronze chalice", correct: "a" },
  { category: "Earth Science", question: "Which thin atmospheric gas layer in the stratosphere shields Earth's surface from harmful UV radiation?", a: "Methane layer", b: "Argon shield", c: "Ozone layer", d: "Neon belt", correct: "c" },
  { category: "Indian Geography", question: "Which towering river rises in Tibet as the Tsangpo before winding through Assam and Bangladesh?", a: "Godavari", b: "Brahmaputra", c: "Krishna", d: "Narmada", correct: "b" },
  { category: "Human Anatomy", question: "Which long, sturdy thigh bone stretching from hip to knee is the longest bone in the human body?", a: "Tibia", b: "Humerus", c: "Fibula", d: "Femur", correct: "d" },
  { category: "Art History", question: "Which Italian Renaissance master painted the enigmatic portrait 'Mona Lisa' on poplar wood?", a: "Leonardo da Vinci", b: "Raphael", c: "Titian", d: "Caravaggio", correct: "a" },
  { category: "Modern Literature", question: "Which British author imagined a dystopian Oceania watched by Big Brother in the 1949 novel '1984'?", a: "Aldous Huxley", b: "Ray Bradbury", c: "George Orwell", d: "H. G. Wells", correct: "c" },
  { category: "Mathematics", question: "What is the exact value of 9 multiplied by 8, minus 12?", a: "58", b: "60", c: "62", d: "64", correct: "b" },
  { category: "World Food", question: "Which steamed East Asian bun filled with savory pork or sweet red bean paste is called baozi?", a: "Samosa", b: "Empanada", c: "Arepas", d: "Bao", correct: "d" },
  { category: "Natural Wonders", question: "Which vast plunging waterfall system spans the border between Ontario, Canada and New York, USA?", a: "Niagara Falls", b: "Iguazu Falls", c: "Victoria Falls", d: "Angel Falls", correct: "a" },
  { category: "Computing", question: "In computer networking, what does the acronym 'HTTP' stand for?", a: "Host Transfer Text Path", b: "High Terminal Transmission Port", c: "HyperText Transfer Protocol", d: "Home Telecom Tunnel Proxy", correct: "c" }
];

const tier3Pool = [
  { category: "Ancient History", question: "Which Babylonian king compiled one of the earliest comprehensive written legal codes around 1750 BCE?", a: "Hammurabi", b: "Nebuchadnezzar", c: "Sargon", d: "Darius I", correct: "a" },
  { category: "European Architecture", question: "Which soaring brick dome engineered by Filippo Brunelleschi crowns the cathedral of Florence?", a: "St. Mark's Dome", b: "St. Peter's Dome", c: "Santa Maria del Fiore", d: "Pantheon Cupola", correct: "c" },
  { category: "Literary History", question: "Which Russian playwright penned the four-act drama 'The Cherry Orchard' just before his death in 1904?", a: "Nikolai Gogol", b: "Anton Chekhov", c: "Maxim Gorky", d: "Ivan Turgenev", correct: "b" },
  { category: "Classical Music", question: "Which Hungarian composer wrote the energetic 'Hungarian Rhapsody No. 2' for solo piano?", a: "Bela Bartok", b: "Zoltan Kodaly", c: "Johannes Brahms", d: "Franz Liszt", correct: "d" },
  { category: "Astrophysics", question: "What apparent shift in light wavelength stretches spectra from distant receding galaxies toward the red end?", a: "Redshift", b: "Precession", c: "Lensing", d: "Aberration", correct: "a" },
  { category: "Exploration History", question: "Which Portuguese navigator led the first expedition to sail around the southern tip of Africa in 1488?", a: "Vasco da Gama", b: "Ferdinand Magellan", c: "Bartolomeu Dias", d: "Pedro Alvares Cabral", correct: "c" },
  { category: "Ethnomusicology", question: "Which long-necked plucked lute with sympathetic drone strings defines classical North Indian ragas?", a: "Sarangi", b: "Sitar", c: "Shehnai", d: "Tabla", correct: "b" },
  { category: "American History", question: "Which 1862 legislation granted 160 acres of public western land to settlers willing to farm it for five years?", a: "Dawes Act", b: "Morrill Act", c: "Kansas-Nebraska Act", d: "Homestead Act", correct: "d" },
  { category: "Particle Physics", question: "Which Scottish theoretical physicist predicted the field and boson confirmed at CERN's LHC in 2012?", a: "Peter Higgs", b: "Paul Dirac", c: "James Clerk Maxwell", d: "Lord Kelvin", correct: "a" },
  { category: "World Architecture", question: "Which monumental pink sandstone city carved directly into cliff faces thrives in southern Jordan?", a: "Palmyra", b: "Persepolis", c: "Petra", d: "Ephesus", correct: "c" },
  { category: "Space History", question: "Which Soviet cosmonaut became the very first human to orbit Earth aboard Vostok 1 in April 1961?", a: "Alexei Leonov", b: "Yuri Gagarin", c: "Gherman Titov", d: "Vladimir Komarov", correct: "b" },
  { category: "Indian History", question: "Which Mauryan emperor embraced Buddhism after the Kalinga War and inscribed edicts on stone pillars?", a: "Chandragupta", b: "Bindusara", c: "Samudragupta", d: "Ashoka", correct: "d" },
  { category: "Pure Mathematics", question: "Which prolific 18th-century Swiss mathematician popularized the symbols e, f(x), and i for imaginary numbers?", a: "Leonhard Euler", b: "Carl Gauss", c: "Jakob Bernoulli", d: "Pierre Laplace", correct: "a" },
  { category: "Classical Antiquity", question: "Which ancient Greek physician from Kos inspired the traditional ethical oath sworn by doctors?", a: "Galen", b: "Aristotle", c: "Hippocrates", d: "Archimedes", correct: "c" },
  { category: "Optics & Microscopy", question: "Which Dutch drapery merchant built crisp single-lens microscopes and first observed bacteria in pond water?", a: "Christiaan Huygens", b: "Antonie van Leeuwenhoek", c: "Zacharias Janssen", d: "Robert Hooke", correct: "b" },
  { category: "Economic Theory", question: "Which 1776 Scottish moral philosopher argued for division of labor in 'The Wealth of Nations'?", a: "David Ricardo", b: "Thomas Malthus", c: "Karl Marx", d: "Adam Smith", correct: "d" },
  { category: "Modern Art", question: "Which Spanish Catalan painter depicted limp melting pocket watches in 'The Persistence of Memory'?", a: "Salvador Dali", b: "Joan Miro", c: "Pablo Picasso", d: "Diego Rivera", correct: "a" },
  { category: "Deep-Sea Oceanography", question: "Which deep-sea hydrothermal chimney features eject superheated mineral-rich black fluid onto the seafloor?", a: "Atolls", b: "Guyots", c: "Black smokers", d: "Seamounts", correct: "c" },
  { category: "World Literature", question: "Which Russian author penned the sweeping Napoleonic-era novel 'War and Peace'?", a: "Fyodor Dostoevsky", b: "Leo Tolstoy", c: "Alexander Pushkin", d: "Mikhail Bulgakov", correct: "b" },
  { category: "Agricultural History", question: "Which golden-kernel cereal grain domesticated in ancient Mexico became the global staple maize?", a: "Rye", b: "Millet", c: "Spelt", d: "Corn", correct: "d" },
  { category: "Medieval History", question: "Which Frankish monarch was crowned Emperor of the Romans by Pope Leo III on Christmas Day 800 CE?", a: "Charlemagne", b: "Clovis I", c: "Charles Martel", d: "Pepin the Short", correct: "a" },
  { category: "Musicology", question: "What term denotes a rapid alternation back and forth between two adjacent musical pitches?", a: "Staccato", b: "Fermata", c: "Trill", d: "Legato", correct: "c" },
  { category: "Royal History", question: "Which French king nicknamed the Sun King constructed the opulent palace estate at Versailles?", a: "Louis XIII", b: "Louis XIV", c: "Louis XVI", d: "Francis I", correct: "b" },
  { category: "Geology", question: "What glassy jet-black volcanic rock forms when silica-rich lava cools so swiftly no crystals grow?", a: "Pumice", b: "Shale", c: "Quartzite", d: "Obsidian", correct: "d" },
  { category: "Constitutional History", question: "Which 1689 English parliamentary statute restricted royal prerogative and affirmed civil liberties?", a: "English Bill of Rights", b: "Act of Union", c: "Reform Act", d: "Statute of Westminster", correct: "a" },
  { category: "Biochemistry", question: "Which biological molecule shaped like a double helix carries hereditary instructions inside cells?", a: "ATP", b: "Cholesterol", c: "DNA", d: "Starch", correct: "c" },
  { category: "Remote Geography", question: "Which vast icy Danish autonomous island sits northeast of Canada as Earth's largest island?", a: "Baffin Island", b: "Greenland", c: "Svalbard", d: "Ellesmere Island", correct: "b" },
  { category: "World Heritage", question: "Which soaring sandstone temple complex in Cambodia is the largest religious monument on Earth?", a: "Borobudur", b: "Bagan", c: "Prambanan", d: "Angkor Wat", correct: "d" },
  { category: "Linguistics", question: "Which ancient clay-impressed writing system evolved in Sumer using wedge-shaped stylus marks?", a: "Cuneiform", b: "Linear B", c: "Demotic", d: "Runes", correct: "a" },
  { category: "1 MILLION Grand Finale", question: "Which French chemist proved in the 1860s that microorganisms cause fermentation and developed rabies vaccination?", a: "Antoine Lavoisier", b: "Pierre Curie", c: "Louis Pasteur", d: "Claude Bernard", correct: "c" }
];

const switchPool = [
  { category: "Music", question: "Which brass instrument coiled in a sweeping circle is played by inserting the right hand inside the bell?", a: "Tuba", b: "French horn", c: "Flugelhorn", d: "Baritone", correct: "b" },
  { category: "Chemistry", question: "Which chemical element carries the symbol 'Na', derived from Latin natrium?", a: "Sodium", b: "Nitrogen", c: "Neon", d: "Nickel", correct: "a" },
  { category: "World Traditions", question: "Which annual Munich autumn celebration attracts millions for Bavarian folk music and pretzels?", a: "Karneval", b: "Walpurgis", c: "Oktoberfest", d: "Fasching", correct: "c" },
  { category: "Astronomy", question: "Which giant outer planet displays the most prominent and extensive visible ring system?", a: "Uranus", b: "Neptune", c: "Jupiter", d: "Saturn", correct: "d" },
  { category: "Geography", question: "Which long mountain nation sits wedged between the Pacific Ocean and the towering Andes?", a: "Chile", b: "Paraguay", c: "Uruguay", d: "Bolivia", correct: "a" },
  { category: "Cinema", question: "Who directed the 1994 classic 'Pulp Fiction', celebrated for its nonlinear storytelling?", a: "David Fincher", b: "Quentin Tarantino", c: "Coen Brothers", d: "Spike Lee", correct: "b" },
  { category: "Culinary Arts", question: "Which pungent pale-green paste served beside sushi is grated from a root stem related to horseradish?", a: "Daikon", b: "Miso", c: "Wasabi", d: "Yuzu", correct: "c" },
  { category: "Indian Heritage", question: "Which historic temple town in Tamil Nadu is famed for the towering colorful gopurams of Meenakshi Temple?", a: "Kochi", b: "Mysuru", c: "Tirupati", d: "Madurai", correct: "d" },
  { category: "Biology", question: "Which tiny bean-shaped air sacs inside human lungs exchange oxygen and carbon dioxide with blood?", a: "Alveoli", b: "Nephrons", c: "Axons", d: "Villi", correct: "a" },
  { category: "Physics", question: "Which color of visible light carries the shortest wavelength and highest frequency?", a: "Red", b: "Violet", c: "Green", d: "Orange", correct: "b" },
  { category: "Literature", question: "Who authored the sweeping 1851 maritime epic 'Moby-Dick; or, The Whale'?", a: "Nathaniel Hawthorne", b: "Edgar Allan Poe", c: "Herman Melville", d: "Mark Twain", correct: "c" },
  { category: "Sports", question: "In baseball, how many innings make up a standard regulation game before extra innings?", a: "Seven", b: "Eight", c: "Ten", d: "Nine", correct: "d" },
  { category: "World History", question: "Which ancient Greek city-state pioneered direct democratic assembly voting in the 5th century BCE?", a: "Athens", b: "Sparta", c: "Thebes", d: "Corinth", correct: "a" },
  { category: "Jazz & Blues", question: "Which gravelly-voiced trumpeter earned the nickname 'Satchmo' and recorded 'What a Wonderful World'?", a: "Miles Davis", b: "Louis Armstrong", c: "Dizzy Gillespie", d: "Chet Baker", correct: "b" },
  { category: "Space", question: "What astronomical name is given to the point directly overhead in an observer's local sky?", a: "Nadir", b: "Apogee", c: "Zenith", d: "Perigee", correct: "c" },
  { category: "Human Body", question: "Which protective white fibrous outer coat covers most of the visible human eyeball?", a: "Iris", b: "Retina", c: "Choroid", d: "Sclera", correct: "d" },
  { category: "Global Customs", question: "Which lively lantern festival marks the fifteenth and final day of traditional Lunar New Year celebrations?", a: "Lantern Festival", b: "Songkran", c: "Tanabata", d: "Chuseok", correct: "a" },
  { category: "Technology", question: "In computing, what does the acronym 'URL' stand for?", a: "Universal Relay Link", b: "Uniform Resource Locator", c: "Unified Routing Layer", d: "User Reference List", correct: "b" },
  { category: "Geography", question: "Which mighty river courses through Egypt northward before emptying into the Mediterranean Sea?", a: "Niger", b: "Congo", c: "Nile", d: "Zambezi", correct: "c" },
  { category: "Food Science", question: "Which process heats milk briefly to destroy harmful bacteria without altering flavor heavily?", a: "Fermentation", b: "Distillation", c: "Emulsification", d: "Pasteurization", correct: "d" },
  { category: "Art History", question: "Which Spanish Baroque court painter crafted the complex mirror-filled masterpiece 'Las Meninas'?", a: "Diego Velazquez", b: "Francisco Goya", c: "El Greco", d: "Bartolome Murillo", correct: "a" },
  { category: "Meteorology", question: "Which sealed atmospheric pressure instrument helps forecasters detect approaching storm fronts?", a: "Anemometer", b: "Barometer", c: "Psychrometer", d: "Pyrometer", correct: "b" },
  { category: "Indian Geography", question: "Which lofty mountain state in northeastern India shares borders with Nepal, Bhutan, and Tibet?", a: "Tripura", b: "Nagaland", c: "Sikkim", d: "Manipur", correct: "c" },
  { category: "Classical Music", question: "Which German composer wrote the triumphant 'Brandenburg Concertos' and 'Mass in B Minor'?", a: "Johannes Brahms", b: "Felix Mendelssohn", c: "Robert Schumann", d: "Johann Sebastian Bach", correct: "d" },
  { category: "World Cuisine", question: "Which savory crepe crafted from fermented rice and lentil batter is a breakfast staple of southern India?", a: "Dosa", b: "Pita", c: "Injera", d: "Lavash", correct: "a" },
  { category: "Mathematics", question: "What is the geometric name for a straight line touching a circle at exactly one single point?", a: "Chord", b: "Tangent", c: "Secant", d: "Radius", correct: "b" },
  { category: "Mythology", question: "In Roman mythology, which goddess of wisdom and crafts corresponds to the Greek Athena?", a: "Juno", b: "Vesta", c: "Minerva", d: "Ceres", correct: "c" },
  { category: "Oceanography", question: "Which colossal Pacific current circles clockwise around the North Pacific Ocean basin?", a: "Agulhas Current", b: "Benguela Current", c: "Gulf Stream", d: "Kuroshio Current", correct: "d" },
  { category: "Film History", question: "Which 1994 Frank Darabont prison drama adapted from Stephen King stars Tim Robbins and Morgan Freeman?", a: "The Shawshank Redemption", b: "The Green Mile", c: "Heat", d: "Se7en", correct: "a" },
  { category: "Inventions", question: "Who pioneered the practical movable metal-type printing press in Europe around 1440?", a: "Galileo Galilei", b: "Johannes Gutenberg", c: "Leonardo da Vinci", d: "Robert Hooke", correct: "b" }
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

// Helper: Randomize options A, B, C, D order so correct answer is unpredictably distributed (preserving synchronized en pair if present)
function randomizeQuestionOptions(rawQ) {
  const corrLetter = String(rawQ.correct || 'a').toLowerCase();
  const hasEn = !!(rawQ.en && typeof rawQ.en === 'object' && rawQ.en.question && rawQ.en.a && rawQ.en.b && rawQ.en.c && rawQ.en.d);
  const options = [
    { text: rawQ.a, enText: hasEn ? String(rawQ.en.a).trim() : null, isCorrect: corrLetter === 'a' },
    { text: rawQ.b, enText: hasEn ? String(rawQ.en.b).trim() : null, isCorrect: corrLetter === 'b' },
    { text: rawQ.c, enText: hasEn ? String(rawQ.en.c).trim() : null, isCorrect: corrLetter === 'c' },
    { text: rawQ.d, enText: hasEn ? String(rawQ.en.d).trim() : null, isCorrect: corrLetter === 'd' },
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
  if (hasEn) {
    newQ.en = {
      category: String(rawQ.en.category || rawQ.category || 'General Knowledge').trim(),
      question: String(rawQ.en.question).trim(),
      a: shuffled[0].enText,
      b: shuffled[1].enText,
      c: shuffled[2].enText,
      d: shuffled[3].enText,
    };
  }
  return newQ;
}

// Curated supplementary pools by difficulty tier (used for Easy/Medium/Hard/Expert filters)
const extraDifficultyPools = {
  1: [
    { category: "Animal Kingdom", question: "Which black-and-orange striped big cat is native chiefly to forests across Asia?", a: "Cheetah", b: "Tiger", c: "Jaguar", d: "Lynx", correct: "b", explanation: "Tigers are the largest wild cat species and range across South, East, and Southeast Asia." },
    { category: "Geography", question: "Which iconic Japanese capital city stands beside Tokyo Bay on Honshu Island?", a: "Osaka", b: "Nagoya", c: "Tokyo", d: "Sapporo", correct: "c", explanation: "Tokyo became Japan's imperial capital in 1868 and anchors the world's most populous metro area." },
    { category: "Everyday Science", question: "Which yellow star gives Earth the light and heat needed to sustain life?", a: "Polaris", b: "The Sun", c: "Sirius", d: "Betelgeuse", correct: "b", explanation: "The Sun drives Earth's climate, weather cycles, and photosynthesis." },
    { category: "Food & Nature", question: "Which crunchy orange root vegetable is rich in beta-carotene and prized by rabbits?", a: "Parsnip", b: "Carrot", c: "Radish", d: "Celery", correct: "b", explanation: "Beta-carotene gives carrots their bright orange color and converts to vitamin A." },
    { category: "Geometry", question: "How many equal sides belong to a standard flat square?", a: "Three", b: "Four", c: "Five", d: "Six", correct: "b", explanation: "A square is a regular quadrilateral with four equal sides and four 90-degree corners." },
    { category: "World Geography", question: "Which immense northern ocean encircles the geographic North Pole?", a: "Indian Ocean", b: "Arctic Ocean", c: "Southern Ocean", d: "Atlantic Ocean", correct: "b", explanation: "The Arctic Ocean is the smallest and shallowest of the world's five major oceans." },
    { category: "Music", question: "Which hollow curved wooden wind instrument with a reed is iconic in jazz solos?", a: "Tuba", b: "Flute", c: "Saxophone", d: "Viola", correct: "c", explanation: "Adolphe Sax invented the brass-bodied single-reed saxophone in the 1840s." },
    { category: "Calendar", question: "How many weeks make up a typical 365-day calendar year?", a: "48", b: "52", c: "56", d: "60", correct: "b", explanation: "365 divided by 7 equals 52 full weeks plus one extra day." }
  ],
  2: [
    { category: "World Capitals", question: "What is the capital city of Spain, sitting high on the central Meseta plateau?", a: "Seville", b: "Valencia", c: "Madrid", d: "Bilbao", correct: "c", explanation: "Madrid became Spain's royal capital under King Philip II in 1561." },
    { category: "Art", question: "Which celebrated Spanish artist co-founded Cubism and painted 'Les Demoiselles d'Avignon'?", a: "Joan Miro", b: "Francisco Goya", c: "El Greco", d: "Pablo Picasso", correct: "d", explanation: "Pablo Picasso and Georges Braque launched Cubism in early 20th-century Paris." },
    { category: "Biology", question: "Which tireless four-chambered muscular organ pumps oxygenated blood around the human body?", a: "Lung", b: "Heart", c: "Liver", d: "Stomach", correct: "b", explanation: "The human heart beats roughly 100,000 times a day to circulate blood." },
    { category: "Physics", question: "On the Celsius scale, at what temperature does pure liquid water boil at standard sea-level pressure?", a: "80°C", b: "90°C", c: "100°C", d: "120°C", correct: "c", explanation: "Pure water boils at 100°C (212°F) at 1 atmosphere of pressure." },
    { category: "Sports", question: "In soccer, what card color does a referee show to immediately send a player off the field?", a: "Yellow", b: "Red", c: "Green", d: "Blue", correct: "b", explanation: "A red card ejects a player from the match and leaves the team short-handed." },
    { category: "Astronomy", question: "Which large icy ring-bearing seventh planet from the Sun tilts nearly sideways?", a: "Neptune", b: "Uranus", c: "Saturn", d: "Jupiter", correct: "b", explanation: "Uranus spins at an axial tilt of nearly 98 degrees." },
    { category: "Literature", question: "Who authored the 1813 romantic comedy of manners 'Pride and Prejudice'?", a: "Mary Shelley", b: "Jane Austen", c: "Emily Bronte", d: "George Eliot", correct: "b", explanation: "Jane Austen introduced Elizabeth Bennet and Mr. Darcy in 'Pride and Prejudice'." },
    { category: "Economics", question: "What is the official circulating currency of Brazil?", a: "Peso", b: "Real", c: "Sol", d: "Bolivar", correct: "b", explanation: "Brazil introduced the Brazilian real (BRL) in 1994." }
  ],
  3: [
    { category: "Chemistry", question: "Which reactive soft alkali metal explodes vigorously on contact with water and has symbol 'K'?", a: "Calcium", b: "Sodium", c: "Potassium", d: "Lithium", correct: "c", explanation: "Potassium derives its symbol 'K' from Neo-Latin kalium." },
    { category: "World Capitals", question: "Which historic city astride the Tiber River serves as the capital of Italy?", a: "Milan", b: "Rome", c: "Florence", d: "Naples", correct: "b", explanation: "Rome has been the unified capital of Italy since 1871." },
    { category: "Human Body", question: "Which tough outer white coating protects the crowns of human teeth from decay?", a: "Dentin", b: "Enamel", c: "Cartilage", d: "Marrow", correct: "b", explanation: "Tooth enamel is the hardest mineralized tissue in the entire human body." },
    { category: "World History", question: "In which year did the historic Apollo 11 crew make humanity's first footsteps on the Moon?", a: "1967", b: "1968", c: "1969", d: "1971", correct: "c", explanation: "Neil Armstrong stepped onto the lunar surface on July 20, 1969." },
    { category: "Science", question: "What state change occurs when invisible water vapor cools on a cold glass and turns to droplets?", a: "Sublimation", b: "Condensation", c: "Melting", d: "Ionization", correct: "b", explanation: "Condensation transforms gaseous water vapor into liquid water droplets." },
    { category: "Technology", question: "What three-letter acronym names the encrypted file-transfer address prefix used for modern secure websites?", a: "XML", b: "SSL", c: "CSV", d: "FTP", correct: "b", explanation: "SSL/TLS protocols encrypt web connections between browsers and servers." },
    { category: "Geography", question: "Which elevated Andean capital city is the seat of government for Colombia?", a: "Caracas", b: "Quito", c: "Bogota", d: "La Paz", correct: "c", explanation: "Bogota sits over 2,600 meters above sea level in the Andes." },
    { category: "Art", question: "Which Italian sculptor carved the colossal 1504 marble statue of David in Florence?", a: "Bernini", b: "Michelangelo", c: "Donatello", d: "Cellini", correct: "b", explanation: "Michelangelo sculpted David from a single towering block of Carrara marble." }
  ],
  4: [
    { category: "Medicine", question: "Which Scottish bacteriologist accidentally discovered the antibiotic penicillin in 1928?", a: "Robert Koch", b: "Alexander Fleming", c: "Edward Jenner", d: "Joseph Lister", correct: "b", explanation: "Fleming spotted Penicillium mold inhibiting Staphylococcus bacteria on a petri dish." },
    { category: "Geography", question: "Which strategic shipping canal across Egypt links the Mediterranean Sea to the Red Sea?", a: "Panama Canal", b: "Suez Canal", c: "Kiel Canal", d: "Corinth Canal", correct: "b", explanation: "Opened in 1869, the Suez Canal lets vessels bypass sailing around Africa." },
    { category: "Literature", question: "Which French author crafted the sweeping revenge tale 'The Count of Monte Cristo'?", a: "Victor Hugo", b: "Alexandre Dumas", c: "Jules Verne", d: "Stendhal", correct: "b", explanation: "Alexandre Dumas serialized Edmond Dantes' story between 1844 and 1846." },
    { category: "Geography", question: "Which arid rocky desert occupies the northern third of Chile and ranks among Earth's driest places?", a: "Namib Desert", b: "Atacama Desert", c: "Mojave Desert", d: "Thar Desert", correct: "b", explanation: "Rain shadows from the Andes and coastal ranges leave parts of the Atacama nearly rainless." },
    { category: "Music History", question: "Which Czech composer incorporated folk rhythms into his famous 'New World Symphony'?", a: "Bedrich Smetana", b: "Antonin Dvorak", c: "Leos Janacek", d: "Bohuslav Martinu", correct: "b", explanation: "Dvorak composed Symphony No. 9 in 1893 while directing the National Conservatory in New York." },
    { category: "Physics", question: "What SI unit quantifies electrical resistance across a conducting material?", a: "Farad", b: "Henry", c: "Ohm", d: "Weber", correct: "c", explanation: "One ohm (Ω) equals one volt divided by one ampere." },
    { category: "History", question: "Which 1945 wartime conference near the Black Sea brought Roosevelt, Churchill, and Stalin together?", a: "Geneva Summit", b: "Yalta Conference", c: "Munich Agreement", d: "Versailles Treaty", correct: "b", explanation: "The Big Three met in Crimea in February 1945 to plan postwar Europe." },
    { category: "Computer Science", question: "Which Bell Labs computer scientist co-created the C programming language alongside Brian Kernighan?", a: "Donald Knuth", b: "Dennis Ritchie", c: "Alan Kay", d: "Ken Thompson", correct: "b", explanation: "Dennis Ritchie developed C in the early 1970s while building Unix at Bell Labs." }
  ],
  5: [
    { category: "Grand Finale", question: "Which 1859 landmark work by Charles Darwin laid out natural selection as the engine of evolution?", a: "The Descent of Man", b: "On the Origin of Species", c: "Systema Naturae", d: "Principles of Geology", correct: "b", explanation: "Darwin published 'On the Origin of Species' in November 1859 following decades of research." },
    { category: "Grand Finale", question: "Which Danish physicist proposed quantized electron shells inside atoms in 1913?", a: "Erwin Schrodinger", b: "Niels Bohr", c: "Max Born", d: "Werner Heisenberg", correct: "b", explanation: "Bohr's atomic model explained hydrogen's discrete emission spectrum." },
    { category: "Grand Finale", question: "Which German astronomer formulated the three mathematical laws describing elliptical planetary orbits?", a: "Galileo Galilei", b: "Johannes Kepler", c: "Tycho Brahe", d: "Christiaan Huygens", correct: "b", explanation: "Kepler published his first two laws in 1609 and the third in 1619." },
    { category: "Grand Finale", question: "Which ancient Sanskrit epic relates the great dynastic war of Kurukshetra and includes the Bhagavad Gita?", a: "Ramayana", b: "Mahabharata", c: "Panchatantra", d: "Arthashastra", correct: "b", explanation: "The Mahabharata is one of the longest epic poems in world literature." }
  ]
};

const SHUFFLE_FALLBACK_POOL = {
  round1: [
    { category: "History", difficulty: "easy", question: "Which legendary ship carried Pilgrims from England to Plymouth, Massachusetts in 1620?", a: "Endeavour", b: "Mayflower", c: "Victory", d: "Beagle", correct: "b", explanation: "The Mayflower crossed the Atlantic in 1620 with 102 passengers aboard." },
    { category: "Geography", difficulty: "easy", question: "Which colossal South American river carries the largest volume of freshwater on Earth?", a: "Orinoco", b: "Amazon River", c: "Parana", d: "Magdalena", correct: "b", explanation: "The Amazon discharges more water than the next several largest rivers combined." },
    { category: "Science", difficulty: "easy", question: "Which central planet in our neighborhood spins visibly surrounded by icy rings?", a: "Mars", b: "Saturn", c: "Venus", d: "Mercury", correct: "b", explanation: "Saturn's brilliant rings consist mostly of water ice chunks ranging from dust to boulders." },
    { category: "Technology", difficulty: "easy", question: "Which flat typewriter-style input device lets users enter letters, numbers, and commands?", a: "Monitor", b: "Keyboard", c: "Scanner", d: "Speaker", correct: "b", explanation: "Modern keyboards descend from the QWERTY layout introduced in the 1870s." },
    { category: "Sports", difficulty: "easy", question: "In baseball, which padded leather mitt catches pitches behind home plate?", a: "Cap", b: "Catcher's mitt", c: "Helmet", d: "Shin guard", correct: "b", explanation: "The catcher's mitt lacks individual finger slots to absorb fastball impact." },
    { category: "Literature", difficulty: "easy", question: "Which author penned the beloved fantasy tale 'Charlie and the Chocolate Factory'?", a: "C. S. Lewis", b: "Roald Dahl", c: "E. B. White", d: "Enid Blyton", correct: "b", explanation: "Roald Dahl published Willy Wonka's factory adventure in 1964." },
    { category: "Entertainment", difficulty: "easy", question: "Which 1994 Disney animated classic follows a young lion cub named Simba?", a: "Aladdin", b: "The Lion King", c: "Mulan", d: "Tarzan", correct: "b", explanation: "'The Lion King' became the highest-grossing hand-drawn animated movie of all time." },
    { category: "Mathematics", difficulty: "easy", question: "How many sides does a regular hexagon possess?", a: "Five", b: "Six", c: "Seven", d: "Eight", correct: "b", explanation: "Hexagons have six equal sides and appear naturally in honeybee wax cells." },
    { category: "Politics", difficulty: "medium", question: "Which Dutch city hosts the International Court of Justice inside the Peace Palace?", a: "Amsterdam", b: "The Hague", c: "Rotterdam", d: "Utrecht", correct: "b", explanation: "The Hague serves as the UN's principal judicial seat." },
    { category: "General Knowledge", difficulty: "medium", question: "Which soft pencil core mineral is actually a crystalline form of pure carbon?", a: "Lead", b: "Graphite", c: "Slate", d: "Zinc", correct: "b", explanation: "Graphite sheets glide smoothly across paper without containing toxic metallic lead." },
    { category: "History", difficulty: "medium", question: "Which monumental French fortress-prison fell to Parisian crowds on July 14, 1789?", a: "Louvre", b: "Bastille", c: "Versailles", d: "Invalides", correct: "b", explanation: "The storming of the Bastille ignited the French Revolution." },
    { category: "Geography", difficulty: "medium", question: "Which narrow European country lies sandwiched between France and Germany along the Rhine?", a: "Liechtenstein", b: "Luxembourg", c: "Andorra", d: "Monaco", correct: "b", explanation: "Luxembourg is a small Grand Duchy bordered by Belgium, France, and Germany." },
    { category: "Science", difficulty: "medium", question: "Which vital cell pigment inside human red blood cells binds oxygen?", a: "Melanin", b: "Hemoglobin", c: "Collagen", d: "Keratin", correct: "b", explanation: "Iron-rich hemoglobin delivers oxygen from lung alveoli to tissues." },
    { category: "Technology", difficulty: "medium", question: "Which widely used object-oriented language developed at Sun Microsystems adopted a steaming coffee cup logo?", a: "Ruby", b: "Java", c: "Python", d: "Swift", correct: "b", explanation: "James Gosling led Java's release in 1995 under the slogan 'Write once, run anywhere'." },
    { category: "Sports", difficulty: "medium", question: "Which iconic London lawn tennis Grand Slam enforces an all-white player dress code?", a: "US Open", b: "Wimbledon", c: "French Open", d: "Australian Open", correct: "b", explanation: "First staged in 1877, Wimbledon is tennis's oldest championship." },
    { category: "Literature", difficulty: "medium", question: "Which French novelist wrote 'Twenty Thousand Leagues Under the Seas' starring Captain Nemo?", a: "Victor Hugo", b: "Jules Verne", c: "Honore de Balzac", d: "Emile Zola", correct: "b", explanation: "Jules Verne imagined the electric submarine Nautilus in 1870." },
    { category: "Entertainment", difficulty: "medium", question: "Which gleaming double-reed woodwind instrument plays the standard concert tuning note 'A' for orchestras?", a: "Clarinet", b: "Oboe", c: "Flute", d: "Piccolo", correct: "b", explanation: "Its steady, piercing pitch makes the oboe the orchestra's traditional tuning leader." },
    { category: "Mathematics", difficulty: "medium", question: "Which integer is the smallest two-digit prime number?", a: "10", b: "12", c: "11", d: "13", correct: "c", explanation: "11 is divisible only by 1 and itself." },
    { category: "Politics", difficulty: "hard", question: "Which 1919 diplomatic pact formally ended the state of war between Germany and the Allied Powers?", a: "Treaty of Utrecht", b: "Treaty of Versailles", c: "Treaty of Ghent", d: "Treaty of Westphalia", correct: "b", explanation: "Signed at Versailles in June 1919, it redrew European borders and founded the League of Nations." },
    { category: "Science", difficulty: "hard", question: "Which principle explains why spinning ice skaters accelerate when pulling their arms inward?", a: "Hooke's law", b: "Conservation of angular momentum", c: "Coulomb's law", d: "Avogadro's law", correct: "b", explanation: "Reducing moment of inertia forces angular speed to rise when net torque is zero." },
    { category: "Geography", difficulty: "hard", question: "Which deep rift valley cuts north-to-south across East Africa creating massive freshwater lakes?", a: "Rhine Graben", b: "Great Rift Valley", c: "San Andreas", d: "Baikal Trench", correct: "b", explanation: "Tectonic pulling forms the dramatic lakes of the East African Rift." },
    { category: "General Knowledge", difficulty: "hard", question: "Which delicate fermented Korean side dish centers primarily on napa cabbage, chili, and garlic?", a: "Tempura", b: "Kimchi", c: "Sauerkraut", d: "Achar", correct: "b", explanation: "Traditional kimchi fermentation techniques date back millennia on the Korean Peninsula." },
    { category: "Technology", difficulty: "hard", question: "Which lossless image compression format introduced in 1996 supports alpha transparency on the web?", a: "JPEG", b: "PNG", c: "BMP", d: "TIFF", correct: "b", explanation: "Portable Network Graphics (PNG) replaced patent-encumbered GIF for crisp graphics." },
    { category: "Sports", difficulty: "hard", question: "Which venerable American horse-racing crown opens each May at Churchill Downs in Louisville?", a: "Preakness Stakes", b: "Kentucky Derby", c: "Belmont Stakes", d: "Travers Stakes", correct: "b", explanation: "The Kentucky Derby is nicknamed 'The Run for the Roses'." }
  ],
  round2: {
    tier100k: [
      { category: "History", difficulty: "r2_100k", question: "Which Byzantine emperor codified Roman law in the sweeping 'Corpus Juris Civilis' in the 6th century?", a: "Constantine", b: "Justinian I", c: "Heraclius", d: "Theodosius", correct: "b", explanation: "Justinian's legal code shaped European civil law traditions for centuries." },
      { category: "Science", difficulty: "r2_100k", question: "Which gas law asserts that gas volume expands proportionally to absolute temperature at constant pressure?", a: "Boyle's Law", b: "Charles's Law", c: "Dalton's Law", d: "Graham's Law", correct: "b", explanation: "Jacques Charles established this direct volume-temperature relationship in the 1780s." },
      { category: "Geography", difficulty: "r2_100k", question: "Which narrow oceanic channel divides England from northern France at Dover and Calais?", a: "Irish Sea", b: "English Channel", c: "St. George's Channel", d: "North Channel", correct: "b", explanation: "The Channel Tunnel runs beneath the Strait of Dover inside the English Channel." },
      { category: "Literature", difficulty: "r2_100k", question: "Which Japanese Heian-era court lady authored 'The Tale of Genji' around 1010 CE?", a: "Sei Shonagon", b: "Murasaki Shikibu", c: "Ono no Komachi", d: "Izumi Shikibu", correct: "b", explanation: "Many scholars regard 'The Tale of Genji' as the world's first psychological novel." }
    ],
    tier250k: [
      { category: "Politics", difficulty: "r2_250k", question: "Which 1814–1815 European diplomatic congress reorganized the continent after Napoleon's defeat?", a: "Treaty of Tilsit", b: "Congress of Vienna", c: "Peace of Amiens", d: "Diet of Worms", correct: "b", explanation: "Chaired by Klemens von Metternich, Vienna sought a stable balance of power." },
      { category: "Mathematics", difficulty: "r2_250k", question: "Which natural logarithm base equals roughly 2.71828?", a: "Pi", b: "Euler's number (e)", c: "Phi", d: "Omega", correct: "b", explanation: "Euler's number e underpins continuous compounding and calculus derivatives." },
      { category: "Technology", difficulty: "r2_250k", question: "Which groundbreaking relational query language evolved at IBM in the 1970s under Chamberlin and Boyce?", a: "COBOL", b: "SQL", c: "Prolog", d: "Lisp", correct: "b", explanation: "Structured Query Language (SQL) powers virtually every modern relational database." },
      { category: "Sports", difficulty: "r2_250k", question: "Which historic motorsport endurance race runs nonstop for 24 hours each June in France?", a: "Indy 500", b: "24 Hours of Le Mans", c: "Monaco Grand Prix", d: "Daytona 500", correct: "b", explanation: "First run in 1923, Le Mans tests both speed and mechanical reliability." }
    ],
    tier500k: [
      { category: "Science", difficulty: "r2_500k", question: "Which German physicist introduced energy quanta in 1900 to solve the ultraviolet catastrophe?", a: "Heinrich Hertz", b: "Max Planck", c: "Wilhelm Wien", d: "Hermann Helmholtz", correct: "b", explanation: "Planck's constant h became the defining scale of quantum physics." },
      { category: "History", difficulty: "r2_500k", question: "Which royal Persian express postal highway ran from Susa to Sardis in the 5th century BCE?", a: "Amber Road", b: "Royal Road", c: "Tea Horse Road", d: "Incense Trail", correct: "b", explanation: "Herodotus praised the couriers of the Persian Royal Road for unmatched speed." },
      { category: "Entertainment", difficulty: "r2_500k", question: "Which Italian filmmaker directed the Oscar-winning surrealist 1963 drama '8½'?", a: "Michelangelo Antonioni", b: "Federico Fellini", c: "Luchino Visconti", d: "Pier Paolo Pasolini", correct: "b", explanation: "Fellini's '8½' stars Marcello Mastroianni as a director struggling with creative block." },
      { category: "Geography", difficulty: "r2_500k", question: "Which monumental submerged limestone sinkhole offshore of Belize draws divers from around the globe?", a: "Cenote Ik Kil", b: "Great Blue Hole", c: "Dean's Blue Hole", d: "Dragon Hole", correct: "b", explanation: "The Great Blue Hole spans over 300 meters wide along Lighthouse Reef." }
    ],
    tier1m: [
      { category: "Mathematics", difficulty: "r2_1m", question: "Which 19th-century German mathematician connected abstract symmetries directly to conservation laws?", a: "Emmy Noether", b: "Sofia Kovalevskaya", c: "Ada Lovelace", d: "Sophie Germain", correct: "a", explanation: "Noether's theorem links every continuous symmetry of a physical system to a conserved quantity." },
      { category: "History", difficulty: "r2_1m", question: "Which 1598 royal decree issued by Henry IV of France granted religious toleration to Huguenots?", a: "Peace of Augsburg", b: "Edict of Nantes", c: "Pragmatic Sanction", d: "Treaty of Blois", correct: "b", explanation: "The Edict of Nantes ended decades of bloody French Wars of Religion." },
      { category: "Literature", difficulty: "r2_1m", question: "Which Nobel-winning Polish poet penned the meditative collection 'View with a Grain of Sand'?", a: "Czeslaw Milosz", b: "Wislawa Szymborska", c: "Adam Zagajewski", d: "Zbigniew Herbert", correct: "b", explanation: "Wislawa Szymborska received the 1996 Nobel Prize in Literature for her ironic precision." },
      { category: "Science", difficulty: "r2_1m", question: "Which Indian-American astrophysicist calculated the maximum mass limit for stable white dwarf stars?", a: "C. V. Raman", b: "Subrahmanyan Chandrasekhar", c: "Meghnad Saha", d: "Satyendra Bose", correct: "b", explanation: "The Chandrasekhar limit (~1.4 solar masses) governs whether stars collapse past white dwarfs." }
    ]
  },
  switchPool: [
    { category: "General Knowledge", difficulty: "medium", question: "Which calendar month is the only one that regularly alternates between 28 and 29 days?", a: "April", b: "February", c: "November", d: "September", correct: "b", explanation: "Leap years add February 29 roughly every four years to stay aligned with Earth's orbit." },
    { category: "Science", difficulty: "medium", question: "Which thermal scale sets absolute zero—the coldest possible theoretical temperature—at 0?", a: "Celsius", b: "Kelvin", c: "Fahrenheit", d: "Rankine", correct: "b", explanation: "0 K corresponds to -273.15°C on the Celsius scale." },
    { category: "Geography", difficulty: "medium", question: "Which small Alpine republic sits wholly landlocked between Italy and the Adriatic slopes near Rimini?", a: "Monaco", b: "San Marino", c: "Andorra", d: "Malta", correct: "b", explanation: "San Marino claims to be the world's oldest surviving constitutional republic." },
    { category: "History", difficulty: "medium", question: "In which year did the United Nations Charter officially enter into force?", a: "1943", b: "1945", c: "1948", d: "1950", correct: "b", explanation: "The UN was formally established on October 24, 1945, after World War II." },
    { category: "Sports", difficulty: "medium", question: "In golf, what name is given to finishing a hole two strokes under par?", a: "Birdie", b: "Eagle", c: "Bogey", d: "Mulligan", correct: "b", explanation: "Scoring two under par is an eagle; one under is a birdie." },
    { category: "Entertainment", difficulty: "medium", question: "Which South Korean director won Best Picture at the 2020 Oscars for 'Parasite'?", a: "Park Chan-wook", b: "Bong Joon-ho", c: "Lee Chang-dong", d: "Na Hong-jin", correct: "b", explanation: "'Parasite' became the first non-English film to win the Academy Award for Best Picture." },
    { category: "Politics", difficulty: "medium", question: "Which global health agency headquartered in Geneva coordinates international outbreak responses?", a: "IMF", b: "WHO", c: "WTO", d: "ICAO", correct: "b", explanation: "The World Health Organization (WHO) was founded in April 1948." },
    { category: "Technology", difficulty: "medium", question: "Which lightweight text format using curly braces and key-value pairs dominates modern web APIs?", a: "XML", b: "JSON", c: "SQL", d: "YAML", correct: "b", explanation: "JavaScript Object Notation (JSON) is concise, readable, and natively parsed across web apps." }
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
    en: (rawQ.en && typeof rawQ.en === 'object') ? rawQ.en : undefined,
  });
  const answerText = shuffled[shuffled.correct] || '';
  if (!shuffled.explanation) {
    shuffled.explanation = `The correct answer is "${answerText}".`;
  }
  shuffled.round = roundNum;
  shuffled.difficulty = difficultyLabel || rawQ.difficulty || (roundNum === 1 ? 'mixed' : 'escalating');
  return shuffled;
}

// Unicode-safe normalized fingerprint helper prevents near-duplicate stems across all 30 languages
function normalizeQuestionFingerprint(str) {
  return String(str || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

// Track recently served questions so consecutive rounds never repeat (primary language + English pair)
const recentQuestionTexts = [];
const MAX_RECENT_QUESTIONS = 1000;

function recordRecentQuestions(questions) {
  if (!Array.isArray(questions)) return;
  for (const q of questions) {
    const fp = normalizeQuestionFingerprint(q && (q.question || q.q));
    if (fp && !recentQuestionTexts.includes(fp)) {
      recentQuestionTexts.push(fp);
    }
    const enFp = normalizeQuestionFingerprint(q && q.en && (q.en.question || q.en.q));
    if (enFp && !recentQuestionTexts.includes(enFp)) {
      recentQuestionTexts.push(enFp);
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
    rawPool = [...tier1Pool, ...extraDifficultyPools[1], ...extraDifficultyPools[2]];
  } else if (difficultyFilter === 'medium') {
    rawPool = [...tier2Pool, ...switchPool, ...extraDifficultyPools[3]];
  } else if (difficultyFilter === 'hard') {
    rawPool = [...tier3Pool, ...extraDifficultyPools[4], ...extraDifficultyPools[5]];
  } else if (difficultyFilter === 'expert') {
    rawPool = [...extraDifficultyPools[5], ...tier3Pool, ...extraDifficultyPools[4]];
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
    if (mode === 'rapid_fire') {
      const easyRaw = [...tier1Pool, ...extraDifficultyPools[1]];
      const dedupedEasy = dedupeQuestionsList(easyRaw, excludeSet);
      const sourceEasy = dedupedEasy.length > 0 ? dedupedEasy : dedupeQuestionsList(easyRaw);
      const targetCount = Math.min(Math.max(Number(batchSize) || 50, 1), sourceEasy.length);
      const questions = pickNonRepeating(sourceEasy, targetCount, topic);
      recordRecentQuestions(questions);
      return { questions, switchQuestions: [] };
    }
    const pool = getPoolByDifficulty(diff, excludeSet, topic);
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
    const easyRaw = [...tier1Pool, ...extraDifficultyPools[1]];
    const dedupedEasy = dedupeQuestionsList(easyRaw, excludeSet);
    const sourceEasy = dedupedEasy.length > 0 ? dedupedEasy : dedupeQuestionsList(easyRaw);
    const targetCount = Math.min(Math.max(Number(batchSize) || 50, 1), sourceEasy.length);
    const questions = pickNonRepeating(sourceEasy, targetCount, topic);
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

// Single-request OpenTDB 50-question buffer avoids OpenTDB's strict 1-req/5s rate limit
const openTdbSpareQueue = { easy: [], medium: [], hard: [] };
let openTdbLastFetchAt = 0;

async function drawOpenTdbQuestions(neededEasy, neededMed, neededHard, neededSwitch, topicCatId, diffHint, excludeSet) {
  const totalInBuffer = openTdbSpareQueue.easy.length + openTdbSpareQueue.medium.length + openTdbSpareQueue.hard.length;
  const needTotal = neededEasy + neededMed + neededHard + neededSwitch;
  if (totalInBuffer < Math.max(needTotal, 18) && Date.now() - openTdbLastFetchAt > 5200) {
    openTdbLastFetchAt = Date.now();
    const apiDiff = (diffHint === 'easy' || diffHint === 'medium' || diffHint === 'hard') ? diffHint : null;
    const fresh = await fetchOpenTdbBatch(50, apiDiff, topicCatId);
    const seen = new Set([...excludeSet, ...recentQuestionTexts].map(normalizeQuestionFingerprint).filter(Boolean));
    for (const q of fresh) {
      const fp = normalizeQuestionFingerprint(q && q.question);
      if (!fp || seen.has(fp)) continue;
      seen.add(fp);
      const bucket = q.difficulty === 'easy' ? 'easy' : (q.difficulty === 'hard' ? 'hard' : 'medium');
      openTdbSpareQueue[bucket].push(q);
    }
  }
  const take = (bucketName, count) => {
    const out = [];
    const primary = openTdbSpareQueue[bucketName];
    while (out.length < count && primary.length) out.push(primary.shift());
    const fallbacks = bucketName === 'hard' ? ['medium', 'easy'] : (bucketName === 'easy' ? ['medium', 'hard'] : ['easy', 'hard']);
    for (const fb of fallbacks) {
      while (out.length < count && openTdbSpareQueue[fb].length) out.push(openTdbSpareQueue[fb].shift());
    }
    return out;
  };
  return {
    easy: take('easy', neededEasy),
    medium: take('medium', neededMed),
    hard: take('hard', neededHard),
    sw: take('medium', neededSwitch),
  };
}

async function generateLiveOpenTdbQuestions(mode = 'solo', batchSize = 50, excludeSet = new Set(), difficultyFilter = 'progressive', topicFilter = 'all') {
  const diff = normalizeDifficultyFilter(difficultyFilter);
  const topicCatId = mapTopicToOpenTdbCategory(topicFilter);
  const diffHint = diff !== 'progressive' ? diff : null;
  try {
    if (mode === 'rapid_fire') {
      const count = Math.min(Math.max(Number(batchSize) || 50, 10), 50);
      const { easy } = await drawOpenTdbQuestions(count, 0, 0, 0, topicCatId, 'easy', excludeSet);
      const easyOnly = shuffleArray([...easy]);
      if (easyOnly.length >= 10) {
        recordRecentQuestions(easyOnly);
        return { questions: easyOnly.slice(0, count), switchQuestions: [] };
      }
      return null;
    }
    if (mode === 'tournament_finale') {
      const { hard, sw } = await drawOpenTdbQuestions(0, 0, 10, 4, topicCatId, 'hard', excludeSet);
      if (hard.length >= 10) {
        recordRecentQuestions(hard);
        return { questions: hard.slice(0, 10), switchQuestions: sw.length >= 4 ? sw : pickNonRepeating(tier3Pool, 10, topicFilter) };
      }
      return null;
    }
    if (mode === 'tournament_elimination') {
      const { easy, medium, hard } = await drawOpenTdbQuestions(3, 4, 3, 0, topicCatId, diffHint, excludeSet);
      const combined = [...easy, ...medium, ...hard];
      if (combined.length >= 10) {
        recordRecentQuestions(combined);
        return { questions: combined.slice(0, 10), switchQuestions: pickNonRepeating(switchPool, 10, topicFilter) };
      }
      return null;
    }
    if (mode === 'shuffle') {
      const { easy, medium, hard, sw } = await drawOpenTdbQuestions(4, 6, 4, 6, topicCatId, diffHint, excludeSet);
      const r1Out = [...easy, ...medium].slice(0, 10).map(q => validateShuffleQuestion(q, 1, diffHint || 'shuffled')).filter(Boolean);
      const r2Tiers = ['r2_100k', 'r2_250k', 'r2_500k', 'r2_1m'];
      const r2Out = hard.slice(0, 4).map((q, idx) => validateShuffleQuestion(q, 2, r2Tiers[idx])).filter(Boolean);
      const swOut = sw.slice(0, 6).map(q => validateShuffleQuestion(q, 0, 'switch')).filter(Boolean);
      if (r1Out.length === 10 && r2Out.length === 4) {
        const combined = [...shuffleArray(r1Out), ...r2Out];
        recordRecentQuestions(combined);
        return { questions: combined, switchQuestions: swOut };
      }
      return null;
    }
    // Solo 15-question mode
    const { easy, medium, hard, sw } = await drawOpenTdbQuestions(5, 5, 5, 5, topicCatId, diffHint, excludeSet);
    const combined = [...easy, ...medium, ...hard];
    if (combined.length >= 15) {
      recordRecentQuestions(combined);
      return {
        questions: combined.slice(0, 15),
        switchQuestions: sw.length >= 4 ? sw : pickNonRepeating(switchPool, 10, topicFilter),
      };
    }
  } catch (e) {
    // Fall through to local pool if offline
  }
  return null;
}

// Single-use pre-warm cache keyed by (mode|lang|difficulty|topic) so new game starts feel instant without ever reusing a set
const aiPrefetchCache = new Map();
const aiPrefetchInFlight = new Map();
const MAX_PREFETCH_KEYS = 16;

function buildPrefetchKey(mode, lang, diff, topic) {
  return [String(mode || 'solo'), String(lang || 'en').toLowerCase(), String(diff || 'progressive'), String(topic || 'all').toLowerCase()].join('|');
}

function getPrefetchedQuestionSet(key) {
  const entry = aiPrefetchCache.get(key);
  if (!entry || !entry.length) return null;
  const fresh = entry.shift();
  if (!entry.length) aiPrefetchCache.delete(key);
  if (fresh && Date.now() - fresh.createdAt < 10 * 60 * 1000) {
    return fresh.payload;
  }
  return null;
}

function storePrefetchedQuestionSet(key, payload) {
  if (!payload || !Array.isArray(payload.questions) || !payload.questions.length) return;
  if (aiPrefetchCache.size >= MAX_PREFETCH_KEYS && !aiPrefetchCache.has(key)) {
    const oldestKey = aiPrefetchCache.keys().next().value;
    aiPrefetchCache.delete(oldestKey);
  }
  const bucket = aiPrefetchCache.get(key) || [];
  if (bucket.length < 1) {
    bucket.push({ createdAt: Date.now(), payload });
    aiPrefetchCache.set(key, bucket);
  }
}

// POST /api/generate-questions - Generates a brand new progressively tougher (or host/topic-filtered) set of questions
app.post('/api/generate-questions', async (req, res) => {
  const body = req.body || {};
  const isHard10Q = !!(body.format === '10q' || body.mode === 'tournament_finale' || (!body.mode && body.difficulty === 'hard'));
  const mode = body.mode || (isHard10Q ? 'tournament_finale' : 'solo');
  const difficultyFilter = normalizeDifficultyFilter(body.difficultyFilter);
  const topicFilter = normalizeTopicFilter(body.topic);
  const requestedBatchSize = Math.min(Math.max(Number(body.batchSize) || 15, 10), 50);
  const excludeArray = Array.isArray(body.excludeQuestions) ? body.excludeQuestions.slice(-100) : [];
  const excludeSet = new Set(excludeArray.map(q => String(q || '').trim()).filter(Boolean));
  const roundNonce = `${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
  const avoidList = [...new Set([...recentQuestionTexts.slice(-25), ...excludeArray])].slice(-35);
  const avoidInstruction = avoidList.length > 0
    ? `\nDo NOT repeat or paraphrase: ${avoidList.join('; ')}\n`
    : '';
  const languageCode = String(body.language || 'en').toLowerCase();
  const LANG_NAME_MAP = {
    te: 'Telugu (తెలుగు script)',
    hi: 'Hindi (Devanagari / हिन्दी script)',
    ml: 'Malayalam (മലയാളം script)',
    kn: 'Kannada (ಕನ್ನಡ script)',
    ta: 'Tamil (தமிழ் script)',
    bho: 'Bhojpuri (Devanagari / भोजपुरी script)',
    mr: 'Marathi (Devanagari / मराठी script)',
    bn: 'Bengali (বাংলা script)',
    gu: 'Gujarati (ગુજરાતી script)',
    pa: 'Punjabi (Gurmukhi / ਪੰਜਾਬੀ script)',
    or: 'Odia (ଓଡ଼ିଆ script)',
    ur: 'Urdu (اردو Nastaliq/Arabic script)',
    fa: 'Persian (فارسی script)',
    th: 'Thai (ไทย script)',
    vi: 'Vietnamese (Tiếng Việt)',
    id: 'Indonesian (Bahasa Indonesia)',
    it: 'Italian (Italiano)',
    pl: 'Polish (Polski)',
    sw: 'Swahili (Kiswahili)',
    tr: 'Turkish (Türkçe)',
    es: 'Spanish (Español)',
    zh: 'Mandarin Chinese (Simplified 中文)',
    fr: 'French (Français)',
    ar: 'Arabic (العربية script)',
    pt: 'Portuguese (Português)',
    ru: 'Russian (Русский Cyrillic script)',
    ja: 'Japanese (日本語 script)',
    de: 'German (Deutsch)',
    ko: 'Korean (한국어 Hangul script)',
    af: 'Afrikaans',
    am: 'Amharic (አማርኛ Ethiopic script)',
    as: 'Assamese (অসমীয়া Bengali-Assamese script)',
    cs: 'Czech (Čeština)',
    da: 'Danish (Dansk)',
    nl: 'Dutch (Nederlands)',
    tl: 'Filipino (Tagalog / Filipino)',
    fi: 'Finnish (Suomi)',
    el: 'Greek (Ελληνικά Greek script)',
    he: 'Hebrew (עברית Hebrew script)',
    hu: 'Hungarian (Magyar)',
    kk: 'Kazakh (Қазақша Cyrillic script)',
    ms: 'Malay (Bahasa Melayu)',
    ne: 'Nepali (नेपाली Devanagari script)',
    no: 'Norwegian (Norsk)',
    ro: 'Romanian (Română)',
    si: 'Sinhala (සිංහල Sinhala script)',
    sv: 'Swedish (Svenska)',
    uk: 'Ukrainian (Українська Cyrillic script)',
    yo: 'Yoruba (Yorùbá)'
  };
  const langDirective = LANG_NAME_MAP[languageCode]
    ? `\nLANGUAGE REQUIREMENT: Write every single question text and all 4 options (a, b, c, d) strictly in ${LANG_NAME_MAP[languageCode]}. Do NOT translate into English or transliterate in Latin letters.`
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

  const isNonEnglish = languageCode !== 'en' && !!LANG_NAME_MAP[languageCode];
  const bilingualDirective = isNonEnglish
    ? `\nBILINGUAL ENGLISH PAIR REQUIREMENT: For EVERY single question object, include an "en" object containing the exact English translation ("category", "question", "a", "b", "c", "d") in the STRICTLY IDENTICAL option order A, B, C, D so instant English toggling matches 1:1.`
    : '';
  const freshOptionsDirective = `\nFRESHNESS & OPTIONS REQUIREMENT: Every single question AND all 4 answer options (a, b, c, d) must be brand new, inventive, factually verified, plausible, and completely distinct from recycled trivia clichés (strictly avoid overused questions like largest ocean on Earth, capital of France, red planet, or Mona Lisa). Never output duplicate options within a question.`;
  const seedEntropy = Math.floor(Math.random() * 2147483647);

  const prefetchKey = buildPrefetchKey(mode, languageCode, difficultyFilter, topicFilter);
  const bypassPrefetch = !!body.bypassPrefetch;
  if (!bypassPrefetch && (mode === 'solo' || mode === 'tournament_finale' || mode === 'shuffle')) {
    const cachedSet = getPrefetchedQuestionSet(prefetchKey);
    if (cachedSet && Array.isArray(cachedSet.questions) && cachedSet.questions.length >= (mode === 'solo' ? 15 : 10)) {
      const overlapCount = cachedSet.questions.filter(q => excludeSet.has(String((q && q.question) || '').trim())).length;
      if (overlapCount === 0) {
        recordRecentQuestions(cachedSet.questions);
        // Silently pre-warm the next fresh single-use set in the background
        setImmediate(() => {
          warmPrefetchQuestionSet({ mode, languageCode, difficultyFilter, topicFilter, isNonEnglish }).catch(() => {});
        });
        return res.json({
          ...cachedSet,
          prefetched: true,
        });
      }
    }
  }

  try {
    const ai = Date.now() >= geminiBackoffUntil ? getGeminiClient() : null;
    // Priority 1: Gemini AI live generation via Interactions API (gemini-helium)
    if (ai) {
      try {
        let prompt = '';
        let expectedMin = 15;
        let needSwitch = true;

        if (mode === 'rapid_fire') {
          const rfCount = Math.min(requestedBatchSize, 15);
          expectedMin = Math.min(rfCount, 10);
          needSwitch = false;
          const rfEasyDirective = `\nDIFFICULTY REQUIREMENT: EVERY SINGLE question MUST be SUPER EASY, fun, universally known Q1-level beginner trivia that almost anyone (even a child or casual viewer) can answer in 3-5 seconds. Use everyday facts, colors, common animals, planets, simple math, famous foods, well-known capitals, famous landmarks, basic science, classic sports, and iconic movies. ZERO obscure names, dates, technical jargon, or tricky academic trivia. Never output duplicate options within a question.`;
          prompt = `Session ${roundNonce}: Generate ${rfCount} brand-new, diverse, non-repeating SUPER EASY trivia questions with concise wording and 4 distinct answer options.${langDirective}${bilingualDirective}${rfEasyDirective}${topicDirective}${avoidInstruction}
Return JSON with "questions" (${rfCount} items).`;
        } else if (mode === 'tournament_elimination') {
          expectedMin = 10;
          needSwitch = false;
          prompt = `Session ${roundNonce}: Generate 10 brand-new, diverse, escalating trivia questions (Q1-3 easy, Q4-6 medium, Q7-8 hard, Q9-10 expert).${langDirective}${bilingualDirective}${freshOptionsDirective}${topicDirective}${diffDirective}${avoidInstruction}
Return JSON with "questions" (10 items).`;
        } else if (mode === 'tournament_finale') {
          expectedMin = 10;
          prompt = `Session ${roundNonce}: Generate 10 brand-new, escalating hard-to-grandmaster trivia questions plus 2 reserve switchQuestions.${langDirective}${bilingualDirective}${freshOptionsDirective}${topicDirective}${diffDirective}${avoidInstruction}
Return JSON with "questions" (10 items) and "switchQuestions" (2 items).`;
        } else if (mode === 'shuffle') {
          expectedMin = 14;
          needSwitch = true;
          prompt = `Session ${roundNonce}: Generate 14 brand-new, diverse Shuffle trivia questions plus 2 reserve switchQuestions.
Items 1-10 (round: 1): mixed difficulties. Items 11-14 (round: 2): escalating r2_100k, r2_250k, r2_500k, r2_1m. Reserve switchQuestions (round: 0, difficulty: "switch").${langDirective}${bilingualDirective}${freshOptionsDirective}${topicDirective}${diffDirective}${avoidInstruction}
Return JSON with "questions" (14 items) and "switchQuestions" (2 items).`;
        } else {
          expectedMin = 15;
          prompt = `Session ${roundNonce}: Generate 15 brand-new, diverse WWTBAM questions (strictly escalating Q1-3 easy, Q4-5 moderate, Q6-8 intermediate, Q9-11 hard, Q12-15 grandmaster) plus 2 reserve switchQuestions.${langDirective}${bilingualDirective}${freshOptionsDirective}${topicDirective}${diffDirective}${avoidInstruction}
Return JSON with "questions" (15 items) and "switchQuestions" (2 items).`;
        }

        const enPairJsonSchema = {
          type: 'object',
          properties: {
            category: { type: 'string' },
            question: { type: 'string' },
            a: { type: 'string' },
            b: { type: 'string' },
            c: { type: 'string' },
            d: { type: 'string' },
          },
          required: ['category', 'question', 'a', 'b', 'c', 'd'],
        };

        const baseItemProps = {
          category: { type: 'string' },
          question: { type: 'string' },
          a: { type: 'string' },
          b: { type: 'string' },
          c: { type: 'string' },
          d: { type: 'string' },
          correct: { type: 'string', enum: ['a', 'b', 'c', 'd'] },
        };
        const baseItemRequired = ['category', 'question', 'a', 'b', 'c', 'd', 'correct'];

        if (mode === 'shuffle') {
          baseItemProps.round = { type: 'integer' };
          baseItemProps.difficulty = { type: 'string' };
          baseItemRequired.push('round', 'difficulty');
        }
        if (isNonEnglish) {
          baseItemProps.en = enPairJsonSchema;
          baseItemRequired.push('en');
        }

        const itemJsonSchema = {
          type: 'object',
          properties: baseItemProps,
          required: baseItemRequired,
        };

        const schemaProperties = {
          questions: {
            type: 'array',
            items: itemJsonSchema,
          },
        };
        const requiredFields = ['questions'];
        if (needSwitch) {
          schemaProperties.switchQuestions = {
            type: 'array',
            items: itemJsonSchema,
          };
          requiredFields.push('switchQuestions');
        }

        const { interaction, model: usedModel } = await createFreshTriviaInteraction(
          ai,
          {
            input: prompt,
            system_instruction: 'You are a master quiz writer for Who Wants To Be A Millionaire. Always invent completely original, factually verified trivia questions with fresh, distinct, plausible 4-option choices. Never repeat recent questions or recycled clichés. Keep wording concise so it fits cleanly inside TV lozenges.',
            generation_config: {
              thinking_level: 'minimal',
              seed: seedEntropy,
            },
            store: false,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: schemaProperties,
                required: requiredFields,
              },
            },
          },
          10000,
          'generate-questions'
        );

        const rawText = (interaction.output_text || '').replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
        const parsed = JSON.parse(rawText);

        if (parsed && Array.isArray(parsed.questions) && parsed.questions.length >= expectedMin) {
          if (mode === 'shuffle') {
            const seen = new Set(excludeSet.map(normalizeQuestionFingerprint).filter(Boolean));
            const rawList = parsed.questions;
            const r1Valid = [];
            const r2Valid = [];
            const r2Tiers = ['r2_100k', 'r2_250k', 'r2_500k', 'r2_1m'];
            rawList.forEach((item, idx) => {
              const targetRound = (item && item.round === 2) || idx >= 10 ? 2 : 1;
              if (targetRound === 1 && r1Valid.length < 10) {
                const v = validateShuffleQuestion(item, 1, item.difficulty || 'shuffled');
                const fp = v ? normalizeQuestionFingerprint(v.question) : '';
                if (v && fp && !seen.has(fp)) {
                  seen.add(fp);
                  r1Valid.push(v);
                }
              } else if (r2Valid.length < 4) {
                const v = validateShuffleQuestion(item, 2, r2Tiers[r2Valid.length]);
                const fp = v ? normalizeQuestionFingerprint(v.question) : '';
                if (v && fp && !seen.has(fp)) {
                  seen.add(fp);
                  r2Valid.push(v);
                }
              }
            });
            const swValid = [];
            const rawSw = Array.isArray(parsed.switchQuestions) ? parsed.switchQuestions : [];
            for (const sq of rawSw) {
              if (swValid.length >= 8) break;
              const v = validateShuffleQuestion(sq, 0, 'switch');
              const fp = v ? normalizeQuestionFingerprint(v.question) : '';
              if (v && fp && !seen.has(fp)) {
                seen.add(fp);
                swValid.push(v);
              }
            }
            if (!isNonEnglish && (r1Valid.length < 10 || r2Valid.length < 4)) {
              const fallbackFill = generateDynamicGameQuestions('shuffle', 14, seen, difficultyFilter, topicFilter);
              for (const fq of fallbackFill.questions.filter(x => x.round === 1)) {
                if (r1Valid.length >= 10) break;
                const fp = normalizeQuestionFingerprint(fq.question);
                if (fp && !seen.has(fp)) {
                  seen.add(fp);
                  r1Valid.push(fq);
                }
              }
              for (const fq of fallbackFill.questions.filter(x => x.round === 2)) {
                if (r2Valid.length >= 4) break;
                const fp = normalizeQuestionFingerprint(fq.question);
                if (fp && !seen.has(fp)) {
                  seen.add(fp);
                  r2Valid.push(fq);
                }
              }
              for (const fq of fallbackFill.switchQuestions) {
                if (swValid.length >= 8) break;
                const fp = normalizeQuestionFingerprint(fq.question);
                if (fp && !seen.has(fp)) {
                  seen.add(fp);
                  swValid.push(fq);
                }
              }
            }
            if (r1Valid.length >= 10 && r2Valid.length >= 4) {
              const finalShuffle = [...shuffleArray(r1Valid.slice(0, 10)), ...r2Valid.slice(0, 4)];
              recordRecentQuestions(finalShuffle);
              return res.json({
                success: true,
                source: usedModel,
                language: languageCode,
                mode,
                difficultyFilter,
                topic: topicFilter,
                questions: finalShuffle,
                switchQuestions: swValid
              });
            }
          } else {
            const sliceLimit = mode === 'rapid_fire' ? Math.min(requestedBatchSize, parsed.questions.length) : ((mode === 'tournament_elimination' || mode === 'tournament_finale') ? 10 : 15);
            const switchLimit = mode === 'tournament_finale' ? 10 : 15;
            const excludeFps = new Set([...excludeSet, ...recentQuestionTexts.slice(-160)].map(normalizeQuestionFingerprint).filter(Boolean));
            const cleanAll = parsed.questions.filter(q => {
              if (!q || !q.question || !q.a || !q.b || !q.c || !q.d) return false;
              const uniq = new Set([String(q.a).trim().toLowerCase(), String(q.b).trim().toLowerCase(), String(q.c).trim().toLowerCase(), String(q.d).trim().toLowerCase()]);
              return uniq.size === 4;
            });
            const seenBatch = new Set();
            const freshOnly = cleanAll.filter(q => {
              const fp = normalizeQuestionFingerprint(q.question);
              const enFp = q.en && q.en.question ? normalizeQuestionFingerprint(q.en.question) : '';
              if (!fp || seenBatch.has(fp) || excludeFps.has(fp) || (enFp && excludeFps.has(enFp))) return false;
              seenBatch.add(fp);
              return true;
            });
            const cleanValid = freshOnly.length >= expectedMin ? freshOnly : cleanAll;
            if (cleanValid.length >= expectedMin) {
              const finalQuestions = cleanValid.slice(0, sliceLimit).map(randomizeQuestionOptions);
              recordRecentQuestions(finalQuestions);
              const rawSwList = Array.isArray(parsed.switchQuestions) ? parsed.switchQuestions.filter(q => q && q.question && q.a && q.b && q.c && q.d) : [];
              const finalSwitch = !needSwitch ? [] : (rawSwList.length >= 1)
                ? rawSwList.slice(0, switchLimit).map(randomizeQuestionOptions)
                : (!isNonEnglish ? pickNonRepeating(mode === 'tournament_finale' ? tier3Pool : switchPool, switchLimit) : finalQuestions.slice().reverse().slice(0, Math.min(10, finalQuestions.length)));
              // Pre-warm the next fresh single-use set in the background so the next New Game / Q1 is instant
              if (mode === 'solo' || mode === 'tournament_finale' || mode === 'shuffle') {
                setImmediate(() => {
                  warmPrefetchQuestionSet({ mode, languageCode, difficultyFilter, topicFilter, isNonEnglish }).catch(() => {});
                });
              }
              return res.json({
                success: true,
                source: usedModel,
                language: languageCode,
                mode,
                difficultyFilter,
                topic: topicFilter,
                questions: finalQuestions,
                switchQuestions: finalSwitch
              });
            }
          }
        }
      } catch (apiError) {
        handleGeminiError('generate-questions', apiError);
      }
    }

    // For non-English languages, signal the client to use its shuffled native-language bank instead of silently mixing in English
    if (isNonEnglish) {
      return res.json({
        success: false,
        fallbackRequired: true,
        language: languageCode,
        mode,
        error: 'Live AI questions unavailable right now.'
      });
    }

    // Priority 2: Live OpenTDB API with session token (English only)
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

    // Priority 3: Offline fallback from curated multi-tier pools (English only)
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

// POST /api/prefetch-questions - Disabled so idle Home loads never burn AI quota; every new game generates fresh
app.post('/api/prefetch-questions', (_req, res) => {
  return res.json({ success: true, status: 'disabled' });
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

// In-memory cache for fast live K-key question/option translations
const liveTranslationCache = new Map();
const TRANSLATE_LANG_NAMES = {
  te: 'Telugu (తెలుగు script)',
  hi: 'Hindi (हिन्दी Devanagari script)',
  ml: 'Malayalam (മലയാളം script)',
  kn: 'Kannada (ಕನ್ನಡ script)',
  ta: 'Tamil (தமிழ் script)',
  bho: 'Bhojpuri (भोजपुरी Devanagari script)',
  mr: 'Marathi (मराठी Devanagari script)',
  bn: 'Bengali (বাংলা script)',
  gu: 'Gujarati (ગુજરાતી script)',
  pa: 'Punjabi (Gurmukhi / ਪੰਜਾਬੀ script)',
  or: 'Odia (ଓଡ଼ିଆ script)',
  ur: 'Urdu (اردو script)',
  fa: 'Persian (فارسی script)',
  th: 'Thai (ไทย script)',
  vi: 'Vietnamese (Tiếng Việt)',
  id: 'Indonesian (Bahasa Indonesia)',
  it: 'Italian (Italiano)',
  pl: 'Polish (Polski)',
  sw: 'Swahili (Kiswahili)',
  tr: 'Turkish (Türkçe)',
  en: 'English',
  es: 'Spanish (Español)',
  zh: 'Mandarin Chinese (Simplified 中文)',
  fr: 'French (Français)',
  ar: 'Arabic (العربية script)',
  pt: 'Portuguese (Português)',
  ru: 'Russian (Русский Cyrillic script)',
  ja: 'Japanese (日本語 script)',
  de: 'German (Deutsch)',
  ko: 'Korean (한국어 Hangul script)',
  af: 'Afrikaans',
  am: 'Amharic (አማርኛ Ethiopic script)',
  as: 'Assamese (অসমীয়া Bengali-Assamese script)',
  cs: 'Czech (Čeština)',
  da: 'Danish (Dansk)',
  nl: 'Dutch (Nederlands)',
  tl: 'Filipino (Tagalog / Filipino)',
  fi: 'Finnish (Suomi)',
  el: 'Greek (Ελληνικά Greek script)',
  he: 'Hebrew (עברית Hebrew script)',
  hu: 'Hungarian (Magyar)',
  kk: 'Kazakh (Қазақша Cyrillic script)',
  ms: 'Malay (Bahasa Melayu)',
  ne: 'Nepali (नेपाली Devanagari script)',
  no: 'Norwegian (Norsk)',
  ro: 'Romanian (Română)',
  si: 'Sinhala (සිංහල Sinhala script)',
  sv: 'Swedish (Svenska)',
  uk: 'Ukrainian (Українська Cyrillic script)',
  yo: 'Yoruba (Yorùbá)'
};

// POST /api/translate-question - Translate current question, A/B/C/D options & category in-place
app.post('/api/translate-question', async (req, res) => {
  const body = req.body || {};
  const targetLang = String(body.targetLanguage || 'en').toLowerCase().trim();
  const targetName = TRANSLATE_LANG_NAMES[targetLang];
  const question = String(body.question || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const a = String(body.a || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const b = String(body.b || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const c = String(body.c || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const d = String(body.d || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const category = String(body.category || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

  if (!targetName || !question || !a || !b || !c || !d) {
    return res.status(400).json({ success: false, error: 'Missing question, options, or unsupported targetLanguage.' });
  }

  const cacheKey = `${targetLang}::${category}||${question}||${a}||${b}||${c}||${d}`;
  if (liveTranslationCache.has(cacheKey)) {
    return res.json({ success: true, cached: true, ...liveTranslationCache.get(cacheKey) });
  }

  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.json({ success: false, error: 'Translation service unavailable.' });
    }
    const prompt = `Translate this Who Wants To Be A Millionaire trivia question, its 4 options, and its category label accurately and concisely into ${targetName}.
Rules:
- Keep the exact meaning and difficulty.
- Keep the option order A, B, C, D strictly identical (do not swap or reorder options).
- Keep numbers, years, and chemical symbols (like Au, Fe, 1930) accurate.
- Keep wording concise so it fits neatly inside TV game-show lozenges without expanding text size.
- Output strictly in ${targetName}.

Category: ${category || 'General Knowledge'}
Question: ${question}
A: ${a}
B: ${b}
C: ${c}
D: ${d}`;

    const response = await withTimeout(
      ai.models.generateContent({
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
              d: { type: Type.STRING }
            },
            required: ['category', 'question', 'a', 'b', 'c', 'd']
          }
        }
      }),
      4500,
      'gemini-translate-question'
    );
    const parsed = JSON.parse((response.text || '{}').replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim());
    if (parsed && parsed.question && parsed.a && parsed.b && parsed.c && parsed.d) {
      const payload = {
        category: String(parsed.category || category || 'General Knowledge').trim(),
        question: String(parsed.question).trim(),
        a: String(parsed.a).trim(),
        b: String(parsed.b).trim(),
        c: String(parsed.c).trim(),
        d: String(parsed.d).trim(),
        targetLanguage: targetLang
      };
      if (liveTranslationCache.size >= 400) {
        const firstKey = liveTranslationCache.keys().next().value;
        liveTranslationCache.delete(firstKey);
      }
      liveTranslationCache.set(cacheKey, payload);
      return res.json({ success: true, cached: false, ...payload });
    }
  } catch (e) {
    handleGeminiError('translate-question', e);
  }

  return res.json({ success: false, error: 'Could not translate question right now.' });
});

// POST /api/translate-super-question - Translate a Super Question (question, category, answer & aliases) in-place
app.post('/api/translate-super-question', async (req, res) => {
  const body = req.body || {};
  const targetLang = String(body.targetLanguage || 'en').toLowerCase().trim();
  const targetName = TRANSLATE_LANG_NAMES[targetLang];
  const question = String(body.question || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const answer = String(body.answer || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const category = String(body.category || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const aliases = Array.isArray(body.aliases) ? body.aliases.map(x => String(x || '').trim()).filter(Boolean).slice(0, 6) : [];

  if (!targetName || !question || !answer) {
    return res.status(400).json({ success: false, error: 'Missing question, answer, or unsupported targetLanguage.' });
  }

  const cacheKey = `sq::${targetLang}::${category}||${question}||${answer}`;
  if (liveTranslationCache.has(cacheKey)) {
    return res.json({ success: true, cached: true, ...liveTranslationCache.get(cacheKey) });
  }

  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.json({ success: false, error: 'Translation service unavailable.' });
    }
    const prompt = `Translate this Who Wants To Be A Millionaire "Super Question" (typed answer, no options) accurately and concisely into ${targetName}.
Rules:
- Keep numbers, years, and chemical symbols accurate.
- Keep wording concise so it fits neatly inside a TV game-show lozenge.
- Provide the translated title label for "SUPER QUESTION" (short, 1–2 words, uppercase if applicable).
- Provide the natural translated answer plus up to 3 common alternate spellings/forms in ${targetName} (do not transliterate unnecessarily).
- Output strictly in ${targetName}.

Category: ${category || 'General Knowledge'}
Question: ${question}
Answer: ${answer}${aliases.length ? `\nAliases: ${aliases.join(', ')}` : ''}`;

    const response = await withTimeout(
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              category: { type: Type.STRING },
              question: { type: Type.STRING },
              answer: { type: Type.STRING },
              aliases: { type: Type.ARRAY, items: { type: Type.STRING } },
              placeholder: { type: Type.STRING }
            },
            required: ['title', 'category', 'question', 'answer']
          }
        }
      }),
      5000,
      'gemini-translate-super-question'
    );
    const parsed = JSON.parse((response.text || '{}').replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim());
    if (parsed && parsed.question && parsed.answer) {
      const payload = {
        title: String(parsed.title || 'SUPER QUESTION').trim(),
        category: String(parsed.category || category || 'General Knowledge').trim(),
        question: String(parsed.question).trim(),
        answer: String(parsed.answer).trim(),
        aliases: Array.isArray(parsed.aliases) ? parsed.aliases.map(x => String(x || '').trim()).filter(Boolean).slice(0, 6) : [],
        placeholder: String(parsed.placeholder || 'Type your answer here...').trim(),
        targetLanguage: targetLang
      };
      if (liveTranslationCache.size >= 400) {
        const firstKey = liveTranslationCache.keys().next().value;
        liveTranslationCache.delete(firstKey);
      }
      liveTranslationCache.set(cacheKey, payload);
      return res.json({ success: true, cached: false, ...payload });
    }
  } catch (e) {
    handleGeminiError('translate-super-question', e);
  }

  return res.json({ success: false, error: 'Could not translate Super Question right now.' });
});

// POST /api/generate-new-options - Generate 3 brand-new plausible wrong options via Gemini AI while keeping the correct answer
app.post('/api/generate-new-options', async (req, res) => {
  const body = req.body || {};
  const question = String(body.question || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const optsMap = {
    a: String(body.a || '').trim(),
    b: String(body.b || '').trim(),
    c: String(body.c || '').trim(),
    d: String(body.d || '').trim(),
  };
  const corrLetter = ['a', 'b', 'c', 'd'].includes(String(body.correct || '').toLowerCase())
    ? String(body.correct).toLowerCase()
    : 'a';
  const correctText = optsMap[corrLetter];
  const category = String(body.category || 'General Knowledge').trim();
  const languageCode = String(body.language || 'en').toLowerCase().trim();
  const targetLangName = TRANSLATE_LANG_NAMES[languageCode];
  const isNonEnglish = languageCode !== 'en' && !!targetLangName;
  const previousOptions = Array.isArray(body.previousOptions)
    ? body.previousOptions.map(x => String(x || '').trim()).filter(Boolean).slice(-24)
    : [];
  const currentDistractors = ['a', 'b', 'c', 'd'].filter(k => k !== corrLetter).map(k => optsMap[k]).filter(Boolean);
  const avoidOptions = [...new Set([...currentDistractors, ...previousOptions])].slice(-24);

  if (!question || !correctText) {
    return res.status(400).json({ success: false, error: 'Missing active question or correct answer.' });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({ success: false, error: 'AI option generator is unavailable right now.' });
  }

  const enRef = body.en && typeof body.en === 'object' ? body.en : null;
  const enCorrectText = enRef && enRef[corrLetter] ? String(enRef[corrLetter]).trim() : '';

  try {
    const schemaProps = {
      distractors: {
        type: 'array',
        items: { type: 'string' },
        description: 'Exactly 3 brand-new, plausible, distinct WRONG answer options in the target language.',
      },
    };
    const schemaRequired = ['distractors'];
    if (isNonEnglish) {
      schemaProps.enDistractors = {
        type: 'array',
        items: { type: 'string' },
        description: 'Exact English translations of the 3 distractors in the same order.',
      };
      schemaRequired.push('enDistractors');
    }

    const prompt = `Round Option Refresh Seed: ${Date.now()}-${Math.floor(Math.random() * 1e9)}
For this Who Wants To Be A Millionaire trivia question, invent EXACTLY 3 COMPLETELY NEW, plausible, factually incorrect distractor options that belong to the same category and format as the correct answer.
Rules:
- Keep them concise so they fit cleanly inside TV answer lozenges.
- All 3 must be completely different from each other AND different from the correct answer.
- Do NOT repeat ANY of these previously used wrong options: ${avoidOptions.join(', ') || 'None'}.
- Language requirement: ${isNonEnglish ? `Write "distractors" strictly in ${targetLangName}, and provide their exact English equivalents in "enDistractors" in the exact same order.` : 'Write "distractors" in English.'}

Category: ${category}
Question: ${question}
Correct Answer (MUST NOT be changed or repeated as a distractor): ${correctText}`;

    const { interaction, model: optModel } = await createFreshTriviaInteraction(
      ai,
      {
        input: prompt,
        system_instruction: 'You are a trivia editor creating fresh, plausible, unambiguous wrong answer choices. Never include the correct answer or synonyms of the correct answer among the distractors.',
        generation_config: {
          thinking_level: 'minimal',
          seed: Math.floor(Math.random() * 2147483647),
        },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: schemaProps,
            required: schemaRequired,
          },
        },
      },
      12000,
      'generate-new-options'
    );

    const parsed = JSON.parse((interaction.output_text || '{}').replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim());
    const rawDist = Array.isArray(parsed.distractors) ? parsed.distractors.map(x => String(x || '').trim()).filter(Boolean) : [];
    const rawEnDist = isNonEnglish && Array.isArray(parsed.enDistractors)
      ? parsed.enDistractors.map(x => String(x || '').trim())
      : [];

    const seenLower = new Set([correctText.toLowerCase()]);
    const cleanItems = [{ text: correctText, enText: enCorrectText || null, isCorrect: true }];
    for (let i = 0; i < rawDist.length && cleanItems.length < 4; i++) {
      const dText = rawDist[i];
      const dLow = dText.toLowerCase();
      if (!seenLower.has(dLow)) {
        seenLower.add(dLow);
        cleanItems.push({ text: dText, enText: rawEnDist[i] || null, isCorrect: false });
      }
    }

    if (cleanItems.length !== 4) {
      return res.status(502).json({ success: false, error: 'AI did not return 3 distinct new options. Try again.' });
    }

    const shuffled = shuffleArray(cleanItems);
    const keys = ['a', 'b', 'c', 'd'];
    const result = { success: true, source: optModel };
    let newCorrect = 'a';
    keys.forEach((k, idx) => {
      result[k] = shuffled[idx].text;
      if (shuffled[idx].isCorrect) newCorrect = k;
    });
    result.correct = newCorrect;
    if (isNonEnglish && enRef && enRef.question && shuffled.every(x => x.enText)) {
      result.en = {
        category: String(enRef.category || category).trim(),
        question: String(enRef.question).trim(),
        a: shuffled[0].enText,
        b: shuffled[1].enText,
        c: shuffled[2].enText,
        d: shuffled[3].enText,
      };
    }
    return res.json(result);
  } catch (e) {
    handleGeminiError('generate-new-options', e);
    return res.status(502).json({ success: false, error: 'Could not generate new options right now.' });
  }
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

async function warmPrefetchQuestionSet({ mode = 'solo', languageCode = 'en', difficultyFilter = 'progressive', topicFilter = 'all', isNonEnglish = false } = {}) {
  const key = buildPrefetchKey(mode, languageCode, difficultyFilter, topicFilter);
  if (aiPrefetchInFlight.has(key) || (aiPrefetchCache.get(key) || []).length >= 1) return;
  const ai = Date.now() >= geminiBackoffUntil ? getGeminiClient() : null;
  if (!ai) return;
  const promise = (async () => {
    try {
      const roundNonce = `${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
      const avoidList = recentQuestionTexts.slice(-25);
      const avoidInstruction = avoidList.length > 0 ? `\nDo NOT repeat or paraphrase: ${avoidList.join('; ')}\n` : '';
      const diffDirective = difficultyFilter === 'easy'
        ? '\nHOST DIFFICULTY OVERRIDE — EASY POOL ONLY.'
        : (difficultyFilter === 'medium'
          ? '\nHOST DIFFICULTY OVERRIDE — MEDIUM POOL ONLY.'
          : (difficultyFilter === 'hard'
            ? '\nHOST DIFFICULTY OVERRIDE — HARD POOL ONLY.'
            : (difficultyFilter === 'expert' ? '\nHOST DIFFICULTY OVERRIDE — EXPERT GRANDMASTER POOL ONLY.' : '')));
      const topicDirective = topicFilter !== 'all' ? `\nQUIZ TOPIC FOCUS — "${topicFilter}": focus at least 80% on "${topicFilter}".` : '';
      const expectedMin = mode === 'solo' ? 15 : 10;
      const prompt = mode === 'solo'
        ? `Session ${roundNonce}: Generate 15 brand-new, diverse WWTBAM questions (strictly escalating Q1-3 easy, Q4-5 moderate, Q6-8 intermediate, Q9-11 hard, Q12-15 grandmaster) plus 2 reserve switchQuestions.${topicDirective}${diffDirective}${avoidInstruction}\nReturn JSON with "questions" (15 items) and "switchQuestions" (2 items).`
        : `Session ${roundNonce}: Generate 10 brand-new, escalating hard-to-grandmaster trivia questions plus 2 reserve switchQuestions.${topicDirective}${diffDirective}${avoidInstruction}\nReturn JSON with "questions" (10 items) and "switchQuestions" (2 items).`;
      if (isNonEnglish) return;
      const itemSchema = {
        type: 'object',
        properties: {
          category: { type: 'string' },
          question: { type: 'string' },
          a: { type: 'string' },
          b: { type: 'string' },
          c: { type: 'string' },
          d: { type: 'string' },
          correct: { type: 'string', enum: ['a', 'b', 'c', 'd'] },
        },
        required: ['category', 'question', 'a', 'b', 'c', 'd', 'correct'],
      };
      const { interaction, model: usedModel } = await createFreshTriviaInteraction(
        ai,
        {
          input: prompt,
          system_instruction: 'You are a master quiz writer for Who Wants To Be A Millionaire. Invent completely original, factually verified trivia with concise TV wording and 4 distinct options.',
          generation_config: { thinking_level: 'minimal', seed: Math.floor(Math.random() * 2147483647) },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                questions: { type: 'array', items: itemSchema },
                switchQuestions: { type: 'array', items: itemSchema },
              },
              required: ['questions', 'switchQuestions'],
            },
          },
        },
        12000,
        'prefetch-questions'
      );
      const rawText = (interaction.output_text || '').replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
      const parsed = JSON.parse(rawText);
      if (parsed && Array.isArray(parsed.questions) && parsed.questions.length >= expectedMin) {
        const cleanValid = parsed.questions.filter(q => {
          if (!q || !q.question || !q.a || !q.b || !q.c || !q.d) return false;
          const uniq = new Set([String(q.a).trim().toLowerCase(), String(q.b).trim().toLowerCase(), String(q.c).trim().toLowerCase(), String(q.d).trim().toLowerCase()]);
          return uniq.size === 4;
        });
        if (cleanValid.length >= expectedMin) {
          const finalQuestions = cleanValid.slice(0, expectedMin).map(randomizeQuestionOptions);
          const rawSwList = Array.isArray(parsed.switchQuestions) ? parsed.switchQuestions.filter(q => q && q.question && q.a && q.b && q.c && q.d) : [];
          const finalSwitch = rawSwList.length >= 1 ? rawSwList.slice(0, 15).map(randomizeQuestionOptions) : pickNonRepeating(switchPool, 10);
          storePrefetchedQuestionSet(key, {
            success: true,
            source: usedModel,
            language: languageCode,
            mode,
            difficultyFilter,
            topic: topicFilter,
            questions: finalQuestions,
            switchQuestions: finalSwitch,
          });
        }
      }
    } catch (_e) {
      // Silent background prefetch failure is harmless
    } finally {
      aiPrefetchInFlight.delete(key);
    }
  })();
  aiPrefetchInFlight.set(key, promise);
}

// =============================================================================
// LIVE 2-PLAYER HOST & PLAYER ROOM SERVER (WebSocket on /ws/live-room)
// =============================================================================
const LIVE_ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const LIVE_ROOM_TTL_MS = 3 * 60 * 60 * 1000;
const LIVE_ROOM_MAX_ROOMS = 200;
const LIVE_ALLOWED_COMMANDS = new Set([
  'next', 'lock', 'timer', 'tree', 'lifeline', 'lightsDown', 'winnings',
  'undoLock', 'undoLl', 'playClue', 'soundboard', 'pacing', 'callout',
  'audience', 'newGame'
]);
const liveRooms = new Map();

function sanitizeRoomId(raw) {
  const clean = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  return clean.length >= 4 ? clean : '';
}

function generateRoomCode() {
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    const bytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i++) {
      code += LIVE_ROOM_ALPHABET[bytes[i] % LIVE_ROOM_ALPHABET.length];
    }
    if (!liveRooms.has(code)) return code;
  }
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

function pruneStaleRooms() {
  const now = Date.now();
  for (const [id, room] of liveRooms.entries()) {
    const empty = room.hosts.size === 0 && room.players.size === 0;
    if (empty && (now - room.updatedAt) > LIVE_ROOM_TTL_MS) {
      liveRooms.delete(id);
    }
  }
  if (liveRooms.size > LIVE_ROOM_MAX_ROOMS) {
    const sorted = Array.from(liveRooms.entries()).sort((a, b) => a[1].updatedAt - b[1].updatedAt);
    for (let i = 0; i < sorted.length && liveRooms.size > LIVE_ROOM_MAX_ROOMS; i++) {
      const [id, room] = sorted[i];
      if (room.hosts.size === 0 && room.players.size === 0) liveRooms.delete(id);
    }
  }
}

function getOrCreateLiveRoom(roomId) {
  const id = sanitizeRoomId(roomId);
  if (!id) return null;
  let room = liveRooms.get(id);
  if (!room) {
    pruneStaleRooms();
    room = {
      id,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      playerLocked: true,
      lastSnapshot: null,
      lastBuzz: null,
      hosts: new Set(),
      players: new Set(),
      seenEventIds: new Set(),
      seenEventOrder: [],
    };
    liveRooms.set(id, room);
  }
  room.updatedAt = Date.now();
  return room;
}

function recordRoomEventId(room, eventId) {
  if (!eventId) return true;
  if (room.seenEventIds.has(eventId)) return false;
  room.seenEventIds.add(eventId);
  room.seenEventOrder.push(eventId);
  if (room.seenEventOrder.length > 250) {
    const old = room.seenEventOrder.shift();
    if (old) room.seenEventIds.delete(old);
  }
  return true;
}

function sendJsonSafe(ws, obj) {
  if (!ws || ws.readyState !== 1) return;
  try {
    ws.send(JSON.stringify(obj));
  } catch (_e) {}
}

function broadcastRoomPresence(room) {
  const payload = {
    type: 'room:presence',
    roomId: room.id,
    hostCount: room.hosts.size,
    playerCount: room.players.size,
    playerLocked: !!room.playerLocked,
    lastBuzz: room.lastBuzz || null,
    ts: Date.now(),
  };
  for (const client of room.hosts) sendJsonSafe(client, payload);
  for (const client of room.players) sendJsonSafe(client, payload);
}

app.get('/api/live-room/create', (_req, res) => {
  pruneStaleRooms();
  const roomId = generateRoomCode();
  const room = getOrCreateLiveRoom(roomId);
  if (!room) return res.status(500).json({ ok: false, error: 'Could not create room.' });
  res.json({
    ok: true,
    roomId: room.id,
    hostUrl: `?view=host&room=${room.id}`,
    playerUrl: `?room=${room.id}&role=player`,
  });
});

app.get('/api/live-room/:roomId/status', (req, res) => {
  const id = sanitizeRoomId(req.params.roomId);
  const room = id ? liveRooms.get(id) : null;
  if (!room) return res.json({ ok: true, exists: false, hostCount: 0, playerCount: 0, playerLocked: true });
  res.json({
    ok: true,
    exists: true,
    roomId: room.id,
    hostCount: room.hosts.size,
    playerCount: room.players.size,
    playerLocked: !!room.playerLocked,
  });
});

// Start HTTP + WebSocket server on port 3000
const httpServer = http.createServer(app);
const wss = new WebSocketServer({
  server: httpServer,
  path: '/ws/live-room',
  maxPayload: 65536,
});

wss.on('connection', (ws, req) => {
  let reqUrl;
  try {
    reqUrl = new URL(req.url || '/', 'http://localhost');
  } catch (_e) {
    ws.close(1008, 'Invalid URL');
    return;
  }
  const roomId = sanitizeRoomId(reqUrl.searchParams.get('room'));
  const role = reqUrl.searchParams.get('role') === 'host' ? 'host' : 'player';
  if (!roomId) {
    ws.close(1008, 'Invalid room code');
    return;
  }
  const room = getOrCreateLiveRoom(roomId);
  if (!room) {
    ws.close(1008, 'Room unavailable');
    return;
  }
  ws._roomId = room.id;
  ws._role = role;
  ws._isAlive = true;

  if (role === 'host') room.hosts.add(ws);
  else room.players.add(ws);

  sendJsonSafe(ws, {
    type: 'room:state',
    roomId: room.id,
    role,
    hostCount: room.hosts.size,
    playerCount: room.players.size,
    playerLocked: !!room.playerLocked,
    lastBuzz: room.lastBuzz || null,
    snapshot: room.lastSnapshot || null,
    ts: Date.now(),
  });
  broadcastRoomPresence(room);

  ws.on('pong', () => {
    ws._isAlive = true;
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw || ''));
    } catch (_e) {
      return;
    }
    if (!msg || typeof msg !== 'object') return;
    room.updatedAt = Date.now();

    if (msg.type === 'snapshot' && role === 'player' && msg.payload && typeof msg.payload === 'object') {
      room.lastSnapshot = msg.payload;
      const out = { type: 'snapshot', roomId: room.id, payload: msg.payload, ts: Date.now() };
      for (const h of room.hosts) sendJsonSafe(h, out);
      return;
    }

    if (msg.type === 'command' && role === 'host') {
      const action = String(msg.action || '');
      if (!LIVE_ALLOWED_COMMANDS.has(action)) return;
      const eventId = typeof msg.eventId === 'string' ? msg.eventId.slice(0, 80) : '';
      if (!recordRoomEventId(room, eventId)) return;
      const value = typeof msg.value === 'string' ? msg.value.slice(0, 120) : '';
      if (action === 'lock' || action === 'next' || action === 'newGame') {
        room.lastBuzz = null;
      }
      const out = { type: 'command', roomId: room.id, eventId, action, value, ts: Date.now() };
      for (const p of room.players) sendJsonSafe(p, out);
      return;
    }

    if (msg.type === 'control:lock' && role === 'host') {
      room.playerLocked = !!msg.locked;
      broadcastRoomPresence(room);
      return;
    }

    if (msg.type === 'player:buzz' && role === 'player') {
      const choice = String(msg.choice || '').toUpperCase().slice(0, 16);
      if (!choice) return;
      room.lastBuzz = { choice, ts: Date.now() };
      const out = { type: 'player:buzz', roomId: room.id, choice, ts: room.lastBuzz.ts };
      for (const h of room.hosts) sendJsonSafe(h, out);
      return;
    }

    if (msg.type === 'request:snapshot' && role === 'host') {
      if (room.lastSnapshot) {
        sendJsonSafe(ws, { type: 'snapshot', roomId: room.id, payload: room.lastSnapshot, ts: Date.now() });
      }
      for (const p of room.players) sendJsonSafe(p, { type: 'request:snapshot', roomId: room.id, ts: Date.now() });
    }
  });

  ws.on('close', () => {
    if (role === 'host') room.hosts.delete(ws);
    else room.players.delete(ws);
    room.updatedAt = Date.now();
    broadcastRoomPresence(room);
  });
});

const liveHeartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws._isAlive === false) {
      ws.terminate();
      continue;
    }
    ws._isAlive = false;
    try { ws.ping(); } catch (_e) {}
  }
}, 25000);
wss.on('close', () => clearInterval(liveHeartbeat));

httpServer.listen(PORT, HOST, () => {
  console.log(`Who Wants To Be A Millionaire server running at http://${HOST}:${PORT}`);
  setTimeout(() => {
    warmPrefetchQuestionSet({ mode: 'solo', languageCode: 'en', difficultyFilter: 'progressive', topicFilter: 'all' }).catch(() => {});
  }, 600);
});
