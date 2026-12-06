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

let ai = null;
let isGeminiAvailable = false;

const rawKey = (process.env.GEMINI_API_KEY || '').trim();
if (rawKey && rawKey.length > 10 && !/^(placeholder|undefined|null|your_api_key)$/i.test(rawKey)) {
  try {
    ai = new GoogleGenAI({
      apiKey: rawKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    isGeminiAvailable = true;
  } catch (err) {
    ai = null;
    isGeminiAvailable = false;
  }
}

function handleGeminiError(err) {
  if (!err) return;
  const msg = (err.message || String(err));
  if (/API key not valid|API_KEY_INVALID|INVALID_ARGUMENT|unauthorized|forbidden|400|403|PERMISSION_DENIED|quota/i.test(msg)) {
    isGeminiAvailable = false;
  }
}

app.use(express.json({ limit: '25mb' }));

// Rich multi-tier curated trivia bank (Christmas Special Edition — Refreshed)
const tier1Pool = [
  { category: "Christmas Classics", question: "On which date is Christmas Day celebrated each year around the world?", a: "December 24", b: "December 25", c: "December 26", d: "January 1", correct: "b" },
  { category: "Holiday Traditions", question: "According to classic folklore, through which part of a house does Santa Claus enter to deliver presents?", a: "The chimney", b: "The cellar door", c: "The garden gate", d: "The attic window", correct: "a" },
  { category: "Festive Treats", question: "Which peppermint-flavored holiday sweet is traditionally shaped like a shepherd's staff?", a: "Gingerbread", b: "Marzipan", c: "Candy cane", d: "Yule log", correct: "c" },
  { category: "Winter Weather", question: "At standard atmospheric pressure, pure water freezes into ice at what temperature on the Celsius scale?", a: "-10°C", b: "0°C", c: "10°C", d: "32°C", correct: "b" },
  { category: "Christmas Carols", question: "In 'The Twelve Days of Christmas', what bird is gifted perched in a pear tree?", a: "Turtle dove", b: "Partridge", c: "French hen", d: "Swan", correct: "b" },
  { category: "Winter Sports", question: "In which sport do athletes glide across ice wearing blades to score goals with sticks and a puck?", a: "Curling", b: "Figure skating", c: "Ice hockey", d: "Speed skating", correct: "c" },
  { category: "Geography", question: "Which continent experiences warm summer weather during the month of December?", a: "Europe", b: "North America", c: "Australia", d: "Asia", correct: "c" },
  { category: "Holiday Figures", question: "In the famous song, what type of eyes does Frosty the Snowman have?", a: "Sapphire", b: "Coal", c: "Button", d: "Buttoned glass", correct: "b" },
  { category: "Botany", question: "What kind of trees are most traditional Christmas trees such as firs, spruces, and pines?", a: "Deciduous", b: "Evergreen", c: "Mangrove", d: "Succulent", correct: "b" },
  { category: "Food & Drink", question: "Eggnog, a classic winter holiday drink, is traditionally dusted on top with which warm spice?", a: "Turmeric", b: "Nutmeg", c: "Cardamom", d: "Paprika", correct: "b" },
  { category: "World Landmarks", question: "Rockefeller Center, famous for its towering Christmas tree and ice rink, is located in which U.S. city?", a: "Chicago", b: "Boston", c: "New York City", d: "Philadelphia", correct: "c" },
  { category: "Astronomy", question: "Which planet is the largest in our solar system?", a: "Earth", b: "Saturn", c: "Jupiter", d: "Neptune", correct: "c" },
  { category: "Literature", question: "Who created the grumpy green character known as the Grinch who tried to steal Christmas?", a: "Roald Dahl", b: "Dr. Seuss", c: "A. A. Milne", d: "Beatrix Potter", correct: "b" },
  { category: "Animal Kingdom", question: "What large Arctic bear has thick white-appearing fur and lives on sea ice?", a: "Grizzly bear", b: "Polar bear", c: "Sun bear", d: "Spectacled bear", correct: "b" },
  { category: "General Science", question: "Which gas do green plants absorb from the air during photosynthesis?", a: "Carbon dioxide", b: "Helium", c: "Neon", d: "Argon", correct: "a" },
  { category: "Festive Music", question: "Which holiday song begins with the lyrics 'Dashing through the snow, in a one-horse open sleigh'?", a: "Silent Night", b: "Jingle Bells", c: "Deck the Halls", d: "Winter Wonderland", correct: "b" },
  { category: "Calendar", question: "How many weeks are there in the traditional Christian season of Advent leading up to Christmas?", a: "Two", b: "Three", c: "Four", d: "Six", correct: "c" },
  { category: "Human Body", question: "How many chambers make up the normal human heart?", a: "Two", b: "Three", c: "Four", d: "Six", correct: "c" },
  { category: "Cinema", question: "In the 1990 comedy 'Home Alone', what is the first name of the young boy accidentally left behind?", a: "Kevin", b: "Charlie", c: "Billy", d: "Peter", correct: "a" },
  { category: "Currencies", question: "Which country uses the Japanese Yen as its official national currency?", a: "South Korea", b: "Thailand", c: "Japan", d: "Vietnam", correct: "c" },
  { category: "Mythology", question: "In Greek mythology, who is the king of the Olympian gods and ruler of the sky?", a: "Poseidon", b: "Hades", c: "Zeus", d: "Hermes", correct: "c" },
  { category: "Holiday Decor", question: "What circular floral arrangement of evergreens and ribbons is commonly hung on front doors at Christmas?", a: "Garland", b: "Wreath", c: "Bouquet", d: "Tassel", correct: "b" },
  { category: "Chemistry", question: "What is the chemical formula for common table water?", a: "CO2", b: "H2O", c: "NaCl", d: "O3", correct: "b" },
  { category: "Music", question: "How many strings does a standard concert acoustic guitar have?", a: "Four", b: "Five", c: "Six", d: "Eight", correct: "c" },
  { category: "Sports", question: "How many players are on the field for one soccer team during a standard match?", a: "9", b: "10", c: "11", d: "12", correct: "c" }
];

const tier2Pool = [
  { category: "Christmas History", question: "In 'A Christmas Carol', what was the first name of Ebenezer Scrooge's deceased business partner?", a: "Bob", b: "Jacob", c: "Fred", d: "Tiny", correct: "b" },
  { category: "Holiday Geography", question: "Christmas Island, famous for its annual red crab migration, is an external territory of which country?", a: "United Kingdom", b: "Australia", c: "New Zealand", d: "Indonesia", correct: "b" },
  { category: "Winter Science", question: "What physical process turns water vapor directly into frost crystals without passing through a liquid phase?", a: "Sublimation", b: "Deposition", c: "Evaporation", d: "Condensation", correct: "b" },
  { category: "Classical Music", question: "George Frideric Handel's famous oratorio 'Messiah', featuring the 'Hallelujah' chorus, premiered in 1742 in which city?", a: "London", b: "Vienna", c: "Dublin", d: "Hamburg", correct: "c" },
  { category: "World Traditions", question: "In Austria and Bavaria, what horned folklore figure is said to accompany St. Nicholas to frighten misbehaving children?", a: "Belsnickel", b: "Krampus", c: "Knecht Ruprecht", d: "Père Fouettard", correct: "b" },
  { category: "Astronomy", question: "Around December 21 each year, the Northern Hemisphere experiences which astronomical event?", a: "Vernal equinox", b: "Summer solstice", c: "Winter solstice", d: "Autumnal equinox", correct: "c" },
  { category: "Literature", question: "Which American poet is traditionally credited with popularizing the eight reindeer names in the 1823 poem 'A Visit from St. Nicholas'?", a: "Henry Wadsworth Longfellow", b: "Clement Clarke Moore", c: "Walt Whitman", d: "Washington Irving", correct: "b" },
  { category: "World Cuisine", question: "Bûche de Noël, a rolled sponge cake shaped like a wooden log, is a traditional Christmas dessert from which country?", a: "France", b: "Austria", c: "Poland", d: "Portugal", correct: "a" },
  { category: "Indian Heritage", question: "St. Thomas Mount and San Thome Basilica, associated with early Christianity in India, are located in which city?", a: "Kochi", b: "Chennai", c: "Panaji", d: "Shillong", correct: "b" },
  { category: "Physics", question: "Which unit in the International System (SI) is used to measure frequency, equal to one cycle per second?", a: "Joule", b: "Pascal", c: "Hertz", d: "Newton", correct: "c" },
  { category: "Cinema", question: "Which 1946 Frank Capra film stars James Stewart as George Bailey, shown what life would be like had he never been born?", a: "Miracle on 34th Street", b: "It's a Wonderful Life", c: "White Christmas", d: "The Shop Around the Corner", correct: "b" },
  { category: "Geography", question: "Which Nordic country is nicknamed the 'Land of Fire and Ice' for its volcanoes and glaciers?", a: "Norway", b: "Sweden", c: "Iceland", d: "Denmark", correct: "c" },
  { category: "Chemistry", question: "Which noble gas fills standard glowing neon signs with a bright reddish-orange light?", a: "Argon", b: "Neon", c: "Krypton", d: "Xenon", correct: "b" },
  { category: "World History", question: "In 1955, which U.S. defense predecessor began the beloved tradition of tracking Santa Claus after a misprinted department store phone number?", a: "NASA", b: "CONAD / NORAD", c: "NOAA", d: "FAA", correct: "b" },
  { category: "Festive Music", question: "Which 1942 Bing Crosby recording remains the best-selling physical single of all time according to Guinness World Records?", a: "Silent Night", b: "White Christmas", c: "Jingle Bell Rock", d: "The Christmas Song", correct: "b" },
  { category: "Wildlife", question: "Which Arctic deer species is the only one in which both males and females regularly grow antlers?", a: "Elk", b: "Moose", c: "Reindeer (Caribou)", d: "Red deer", correct: "c" },
  { category: "Space Exploration", question: "What was the name of the first spacecraft to fly past Pluto in July 2015?", a: "Cassini", b: "New Horizons", c: "Juno", d: "Rosetta", correct: "b" },
  { category: "World Capitals", question: "Which city serves as the capital of Finland?", a: "Oslo", b: "Stockholm", c: "Helsinki", d: "Tallinn", correct: "c" },
  { category: "Inventions", question: "Which American inventor patented the incandescent light bulb commercially in 1879-1880 and helped electrify Manhattan?", a: "Nikola Tesla", b: "Thomas Edison", c: "George Westinghouse", d: "Michael Faraday", correct: "b" },
  { category: "Botany", question: "Frankincense and myrrh, two traditional Nativity gifts, are aromatic resins harvested from what?", a: "Ocean corals", b: "Tree bark", c: "Volcanic rocks", d: "Dried flower bulbs", correct: "b" },
  { category: "Olympic History", question: "In which French Alpine town were the very first Winter Olympic Games held in 1924?", a: "Grenoble", b: "Albertville", c: "Chamonix", d: "Annecy", correct: "c" },
  { category: "Earth Science", question: "The shimmering curtains of the Aurora Borealis are caused by charged solar particles colliding with Earth's what?", a: "Ocean currents", b: "Upper atmosphere", c: "Tectonic plates", d: "Ozone layer alone", correct: "b" },
  { category: "Indian Geography", question: "Which Himalayan hill station served as the summer capital of British India and is known for Christmas snowfalls?", a: "Darjeeling", b: "Shimla", c: "Ooty", d: "Mount Abu", correct: "b" },
  { category: "Human Anatomy", question: "Which pigment in red blood cells binds to oxygen and gives blood its crimson color?", a: "Melanin", b: "Hemoglobin", c: "Bilirubin", d: "Keratin", correct: "b" },
  { category: "Art History", question: "Who painted 'The Hunters in the Snow', the celebrated 1565 winter landscape panel?", a: "Pieter Bruegel the Elder", b: "Johannes Vermeer", c: "Rembrandt van Rijn", d: "Hieronymus Bosch", correct: "a" },
  { category: "Literature", question: "In C. S. Lewis's 'The Lion, the Witch and the Wardrobe', which holiday does Father Christmas bring back to Narnia?", a: "Always winter but never Christmas", b: "Always autumn and harvest", c: "Eternal spring", d: "Perpetual midnight", correct: "a" },
  { category: "Mathematics", question: "What is the only even prime number in mathematics?", a: "0", b: "2", c: "4", d: "6", correct: "b" },
  { category: "Baking Traditions", question: "Stollen, a rich fruit bread dusted thickly with powdered sugar, is a famous Christmas specialty from which German city?", a: "Munich", b: "Dresden", c: "Hamburg", d: "Cologne", correct: "b" },
  { category: "World Landmarks", question: "Waitangi and Bethlehem are towns in which Southern Hemisphere nation known for summer beach barbecues on Christmas?", a: "South Africa", b: "New Zealand", c: "Chile", d: "Argentina", correct: "b" },
  { category: "Technology", question: "What programming language, created by Guido van Rossum and released in 1991, was named after Monty Python?", a: "Ruby", b: "Python", c: "Perl", d: "Java", correct: "b" }
];

const tier3Pool = [
  { category: "Historical Calendar", question: "In 336 CE, the earliest recorded celebration of Christmas on December 25 appears in the Roman Chronograph compiled during whose reign?", a: "Emperor Augustus", b: "Emperor Constantine", c: "Emperor Justinian", d: "Emperor Hadrian", correct: "b" },
  { category: "Victorian History", question: "Which British royal figure popularized the decorated Christmas tree in Britain after an 1848 Illustrated London News engraving of Windsor Castle?", a: "King George III", b: "Prince Albert", c: "Queen Anne", d: "Duke of Wellington", correct: "b" },
  { category: "Literature & Publishing", question: "In what year did Charles Dickens publish the first edition of 'A Christmas Carol', selling out 6,000 copies before Christmas?", a: "1837", b: "1843", c: "1851", d: "1860", correct: "b" },
  { category: "Classical Music", question: "Johann Sebastian Bach's 'Christmas Oratorio' (BWV 248), composed for Leipzig in 1734, consists of how many individual cantatas?", a: "Three", b: "Four", c: "Six", d: "Twelve", correct: "c" },
  { category: "Astrophysics", question: "In 1610, Galileo Galilei famously observed the four largest moons of Jupiter; which German astronomer suggested the Star of Bethlehem might have been a 7 BCE planetary conjunction?", a: "Tycho Brahe", b: "Johannes Kepler", c: "Nicolaus Copernicus", d: "Christiaan Huygens", correct: "b" },
  { category: "Polar Exploration", question: "On December 14, 1911, which Norwegian explorer's expedition became the first to reach the Geographic South Pole?", a: "Fridtjof Nansen", b: "Roald Amundsen", c: "Robert Falcon Scott", d: "Ernest Shackleton", correct: "b" },
  { category: "Christmas Carols", question: "Which famous carol was based on an original Ukrainian winter folk chant ('Shchedryk') arranged by Mykola Leontovych?", a: "O Holy Night", b: "Carol of the Bells", c: "Good King Wenceslas", d: "God Rest Ye Merry, Gentlemen", correct: "b" },
  { category: "American History", question: "On Christmas night 1776, George Washington led the Continental Army across which ice-choked river before the Battle of Trenton?", a: "Potomac River", b: "Delaware River", c: "Hudson River", d: "Susquehanna River", correct: "b" },
  { category: "Chemistry & Physics", question: "Which physicist coined the term 'radioactivity' and discovered polonium and radium alongside Pierre Curie?", a: "Lise Meitner", b: "Marie Curie", c: "Rosalind Franklin", d: "Irène Joliot-Curie", correct: "b" },
  { category: "World Architecture", question: "Completed in 1957 and designated a UNESCO World Heritage site, St. Mary's Basilica in Kraków is famous for its carved wooden altarpiece by which Gothic master?", a: "Albrecht Dürer", b: "Veit Stoss", c: "Lucas Cranach", d: "Tilman Riemenschneider", correct: "b" },
  { category: "Space History", question: "Which NASA astronaut aboard Apollo 8 read the opening lines of Genesis during the Christmas Eve 1968 lunar orbit broadcast?", a: "Frank Borman, Jim Lovell, and Bill Anders", b: "Neil Armstrong and Buzz Aldrin", c: "Pete Conrad and Alan Bean", d: "John Glenn and Scott Carpenter", correct: "a" },
  { category: "Indian History", question: "Which 19th-century scholar and social reformer founded the Brahmo Samaj in Calcutta in 1828?", a: "Swami Vivekananda", b: "Raja Ram Mohan Roy", c: "Ishwar Chandra Vidyasagar", d: "Dayananda Saraswati", correct: "b" },
  { category: "Mathematics", question: "Which Indian mathematical prodigy, born on December 22, 1887, famously collaborated with G. H. Hardy at Cambridge?", a: "S. N. Bose", b: "Srinivasa Ramanujan", c: "C. R. Rao", d: "Harish-Chandra", correct: "b" },
  { category: "European Folklore", question: "According to 4th-century hagiography, Saint Nicholas served as Bishop of which ancient Mediterranean town in modern-day Turkey?", a: "Nicaea", b: "Myra", c: "Ephesus", d: "Antioch", correct: "b" },
  { category: "Crystallography", question: "In 1611, which astronomer published 'De Nive Sexangula' ('On the Six-Cornered Snowflake'), one of the earliest treatises on crystal symmetry?", a: "Robert Hooke", b: "Johannes Kepler", c: "René Descartes", d: "Blaise Pascal", correct: "b" },
  { category: "Economics", question: "Which Austrian-born economist authored 'The Road to Serfdom' in 1944 and won the 1974 Nobel Memorial Prize?", a: "Ludwig von Mises", b: "Friedrich Hayek", c: "Joseph Schumpeter", d: "Milton Friedman", correct: "b" },
  { category: "Art History", question: "Who created the iconic plump, red-suited Santa Claus illustrations for Coca-Cola's holiday advertising campaigns starting in 1931?", a: "Norman Rockwell", b: "Haddon Sundblom", c: "Thomas Nast", d: "J. C. Leyendecker", correct: "b" },
  { category: "Oceanography", question: "Which oceanographic expedition from 1872 to 1876 laid the foundation for modern marine science across 68,890 nautical miles?", a: "HMS Beagle", b: "HMS Challenger", c: "RV Calypso", d: "Fram Expedition", correct: "b" },
  { category: "World Literature", question: "In 1865, Mary Mapes Dodge published 'Hans Brinker, or the Silver Skates', set in which European country?", a: "Switzerland", b: "The Netherlands", c: "Belgium", d: "Denmark", correct: "b" },
  { category: "Botany & Spice Trade", question: "Native to the Banda Islands of Indonesia, which single tree yields both nutmeg and the crimson spice mace?", a: "Syzygium aromaticum", b: "Myristica fragrans", c: "Cinnamomum verum", d: "Elettaria cardamomum", correct: "b" },
  { category: "Medieval History", question: "On Christmas Day in the year 800 CE, which Frankish king was crowned Imperator Romanorum by Pope Leo III in Rome?", a: "Charles Martel", b: "Charlemagne", c: "Pepin the Short", d: "Clovis I", correct: "b" },
  { category: "Musicology", question: "Tchaikovsky's 'Dance of the Sugar Plum Fairy' in 'The Nutcracker' prominently introduced orchestral audiences in 1892 to which keyboard instrument?", a: "Harpsichord", b: "Celesta", c: "Glockenspiel", d: "Calliope", correct: "b" },
  { category: "English Monarchy", question: "On Christmas Day 1066, which Norman duke was crowned King of England at Westminster Abbey?", a: "Henry I", b: "William the Conqueror", c: "Richard I", d: "Stephen of Blois", correct: "b" },
  { category: "Geology", question: "What is the scientific name for perennially frozen ground that remains at or below 0°C for at least two consecutive years?", a: "Firn", b: "Permafrost", c: "Glacial till", d: "Cryosphere", correct: "b" },
  { category: "Constitutional History", question: "Adopted on November 26, 1949, the Constitution of India came into full effect on which historic date?", a: "August 15, 1949", b: "January 26, 1950", c: "December 25, 1949", d: "January 1, 1951", correct: "b" },
  { category: "Nuclear Physics", question: "Which Italian-born Nobel laureate led the team that achieved the first self-sustaining nuclear chain reaction in December 1942?", a: "Emilio Segrè", b: "Enrico Fermi", c: "Ettore Majorana", d: "Guglielmo Marconi", correct: "b" },
  { category: "Polar Geography", question: "Which remote volcanic island in the South Atlantic, claimed by Norway, is recognized as the most isolated island on Earth?", a: "Tristan da Cunha", b: "Bouvet Island", c: "South Georgia", d: "Jan Mayen", correct: "b" },
  { category: "World Heritage", question: "The ancient wooden stave churches of Urnes and Borgund, built in the 12th century, are architectural treasures of which country?", a: "Finland", b: "Norway", c: "Iceland", d: "Estonia", correct: "b" },
  { category: "Philology", question: "Derived from Old Norse 'jól', what traditional English word refers to the midwinter festival season and Christmas logs?", a: "Noel", b: "Yule", c: "Solstice", d: "Advent", correct: "b" },
  { category: "1 MILLION Grand Finale", question: "In 1965, astronauts Wally Schirra and Thomas Stafford became the first humans to perform a musical instrument in space—playing 'Jingle Bells' on what instruments?", a: "A pocket flute and tambourine", b: "A miniature harmonica and sleigh bells", c: "A kazoo and tuning fork", d: "A jew's harp and brass bell", correct: "b" }
];

const switchPool = [
  { category: "Christmas Music", question: "Which 1984 charity single by Band Aid begins with 'It's Christmas time, there's no need to be afraid'?", a: "Last Christmas", b: "Do They Know It's Christmas?", c: "Happy Xmas (War Is Over)", d: "Wonderful Christmastime", correct: "b" },
  { category: "Science", question: "What is the chemical symbol for Silver, often featured in festive ornaments and bells?", a: "Si", b: "Ag", c: "Sr", d: "Au", correct: "b" },
  { category: "Holiday Traditions", question: "In Spain, eating twelve grapes at midnight on New Year's Eve is known as 'Las doce uvas de la suerte', symbolizing what?", a: "Twelve months of good luck", b: "Twelve apostles", c: "Twelve harvests", d: "Twelve winter winds", correct: "a" },
  { category: "Astronomy", question: "Which bright star in Orion is a reddish supergiant marking the hunter's shoulder?", a: "Rigel", b: "Betelgeuse", c: "Sirius", d: "Aldebaran", correct: "b" },
  { category: "Geography", question: "Which European country is home to the town of St. Nicholas's legendary snow-covered Lapland border along the Tornio River?", a: "Sweden", b: "Switzerland", c: "Belgium", d: "Denmark", correct: "a" },
  { category: "Cinema", question: "In the animated classic 'The Polar Express', what souvenir gift does the young boy choose from Santa?", a: "A silver sleigh bell", b: "A wooden train whistle", c: "A golden pocket watch", d: "A snow globe", correct: "a" },
  { category: "Food & Drink", question: "Which aromatic bark spice gives classic gingerbread cookies and mulled cider their signature warmth?", a: "Cumin", b: "Cinnamon", c: "Oregano", d: "Saffron", correct: "b" },
  { category: "Indian Heritage", question: "Old Goa's Church of St. Cajetan and Se Cathedral date back to which century of Portuguese rule?", a: "12th–13th century", b: "16th–17th century", c: "19th century", d: "9th century", correct: "b" },
  { category: "Biology", question: "Which evergreen shrub with bright red berries and glossy spiky leaves is traditionally woven into winter wreaths?", a: "Lavender", b: "Holly", c: "Bamboo", d: "Eucalyptus", correct: "b" },
  { category: "Physics", question: "What property of snow causes fresh snowpacks to appear bright white in daylight?", a: "Blue fluorescence", b: "Diffuse reflection of all visible wavelengths", c: "Refraction through liquid salt", d: "Infrared emission", correct: "b" },
  { category: "Literature", question: "In Beatrix Potter's 'The Tailor of Gloucester', who secretly finishes the Mayor's embroidered coat before Christmas morning?", a: "Robins", b: "Mice", c: "Squirrels", d: "Hedgehogs", correct: "b" },
  { category: "Sports", question: "In curling, what heavy polished stone material are regulation curling stones carved from?", a: "Marble", b: "Granite", c: "Basalt", d: "Quartzite", correct: "b" },
  { category: "World History", question: "In which German city is the historic Christkindlesmarkt, one of Europe's oldest Christmas markets, held annually?", a: "Nuremberg", b: "Bonn", c: "Bremen", d: "Hannover", correct: "a" },
  { category: "Music", question: "Which jazz pianist and composer created the celebrated 1965 soundtrack for 'A Charlie Brown Christmas'?", a: "Dave Brubeck", b: "Vince Guaraldi", c: "Oscar Peterson", d: "Bill Evans", correct: "b" },
  { category: "Space", question: "Which planet has the shortest day in the solar system, rotating once roughly every 9 hours and 55 minutes?", a: "Mercury", b: "Jupiter", c: "Mars", d: "Venus", correct: "b" },
  { category: "Human Body", question: "Which mineral gives human bones and teeth much of their structural rigidity alongside phosphorus?", a: "Potassium", b: "Calcium", c: "Zinc", d: "Magnesium", correct: "b" },
  { category: "World Traditions", question: "On December 26, Commonwealth countries including the UK, Canada, and Australia observe which public holiday?", a: "St. Stephen's Eve", b: "Boxing Day", c: "Twelfth Night", d: "Epiphany", correct: "b" },
  { category: "Technology", question: "Which short-range wireless standard is named after the 10th-century Scandinavian king Harald Gormsson?", a: "Wi-Fi", b: "Bluetooth", c: "Zigbee", d: "NFC", correct: "b" },
  { category: "Geography", question: "Which mountain range forms a natural border between France and Spain?", a: "Alps", b: "Pyrenees", c: "Carpathians", d: "Apennines", correct: "b" },
  { category: "Baking & Sweets", question: "Turrón, a classic Spanish Christmas confection, is made chiefly from honey, sugar, egg whites, and which nut?", a: "Walnuts", b: "Almonds", c: "Pecans", d: "Cashews", correct: "b" },
  { category: "Art History", question: "Which Renaissance master painted 'The Adoration of the Magi' housed in Florence's Uffizi Gallery around 1475?", a: "Sandro Botticelli", b: "Michelangelo", c: "Titian", d: "Raphael", correct: "a" },
  { category: "Meteorology", question: "What term describes the phenomenon when cold air moves over warm lake water, dropping heavy localized snowfall downwind?", a: "Katabatic wind", b: "Lake-effect snow", c: "Chinook snow", d: "Virga", correct: "b" },
  { category: "Indian Geography", question: "Which hill town in Meghalaya, India, is famous for glowing winter festivals and living root bridges nearby?", a: "Shillong", b: "Munnar", c: "Coorg", d: "Nainital", correct: "a" },
  { category: "Classical Music", question: "Antonio Vivaldi's 'Winter' concerto is the fourth section of which famous set of violin concertos?", a: "Water Music", b: "The Four Seasons", c: "Brandenburg Concertos", d: "Peer Gynt", correct: "b" },
  { category: "World Cuisine", question: "In Japan, eating fried chicken from which fast-food chain became a wildly popular Christmas Eve tradition starting in 1974?", a: "McDonald's", b: "KFC", c: "Wendy's", d: "Popeyes", correct: "b" },
  { category: "Mathematics", question: "Approximately equal to 1.618, which mathematical constant is commonly known as the Golden Ratio?", a: "Pi", b: "Phi", c: "Euler's number", d: "Avogadro's constant", correct: "b" },
  { category: "Holiday Folklore", question: "According to the poem 'A Visit from St. Nicholas', which reindeer's name means 'thunder' in Dutch/German?", a: "Comet", b: "Donner (Dunder)", c: "Vixen", d: "Prancer", correct: "b" },
  { category: "Oceanography", question: "Which ocean surrounds the continent of Antarctica?", a: "Arctic Ocean", b: "Southern Ocean", c: "Indian Ocean", d: "Atlantic Ocean", correct: "b" },
  { category: "Pop Culture", question: "Which 1994 Mariah Carey song became an annual holiday chart-topper worldwide?", a: "All I Want for Christmas Is You", b: "Santa Tell Me", c: "Underneath the Tree", d: "Mistletoe", correct: "a" },
  { category: "Inventions", question: "Who invented the modern mercury thermometer scale in 1724 setting freezing at 32° and boiling at 212°?", a: "Anders Celsius", b: "Daniel Gabriel Fahrenheit", c: "William Thomson (Kelvin)", d: "Galileo Galilei", correct: "b" }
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
    { category: "Space", question: "Which planet in our solar system is commonly called the Red Planet?", a: "Venus", b: "Mars", c: "Jupiter", d: "Saturn", correct: "b", explanation: "Iron oxide dust across Mars's surface gives the planet its familiar reddish appearance." },
    { category: "Geography", question: "In which European city does the Eiffel Tower stand?", a: "London", b: "Rome", c: "Paris", d: "Vienna", correct: "c", explanation: "Built for the 1889 World's Fair, the Eiffel Tower is Paris's most famous landmark." },
    { category: "Science", question: "What is the chemical formula for ordinary water?", a: "CO2", b: "H2O", c: "O2", d: "NaCl", correct: "b", explanation: "Every water molecule contains two hydrogen atoms bonded to one oxygen atom (H₂O)." },
    { category: "Nature", question: "Which mammal is the largest living animal on Earth?", a: "African elephant", b: "Blue whale", c: "Giraffe", d: "Hippopotamus", correct: "b", explanation: "Reaching lengths of up to 30 meters, the blue whale is the largest animal ever known to live." },
    { category: "Mathematics", question: "How many straight sides does a hexagon have?", a: "Five", b: "Six", c: "Seven", d: "Eight", correct: "b", explanation: "From the Greek root 'hex' meaning six, a hexagon is a six-sided polygon." },
    { category: "Geography", question: "Which is the largest ocean on Earth?", a: "Atlantic Ocean", b: "Indian Ocean", c: "Pacific Ocean", d: "Arctic Ocean", correct: "c", explanation: "Covering roughly one-third of Earth's surface, the Pacific is the largest and deepest ocean." },
    { category: "Music", question: "How many keys does a standard full-size concert piano have?", a: "72", b: "84", c: "88", d: "96", correct: "c", explanation: "A standard concert piano has 52 white keys and 36 black keys, making 88 keys in total." },
    { category: "Calendar", question: "How many days are there in a standard leap year?", a: "364", b: "365", c: "366", d: "367", correct: "c", explanation: "Leap years add February 29, bringing the annual total from 365 days to 366." }
  ],
  2: [
    { category: "World Capitals", question: "What is the capital city of Japan?", a: "Kyoto", b: "Osaka", c: "Tokyo", d: "Nagoya", correct: "c", explanation: "Tokyo has been Japan's capital since 1868 when Emperor Meiji relocated the imperial court from Kyoto." },
    { category: "Art", question: "Who painted the famous portrait 'Mona Lisa'?", a: "Pablo Picasso", b: "Leonardo da Vinci", c: "Vincent van Gogh", d: "Claude Monet", correct: "b", explanation: "Renaissance artist Leonardo da Vinci began painting the Mona Lisa in Florence around 1503." },
    { category: "Biology", question: "Which gas do green plants absorb from the air for photosynthesis?", a: "Nitrogen", b: "Carbon dioxide", c: "Helium", d: "Argon", correct: "b", explanation: "Plants combine carbon dioxide and water using sunlight to produce glucose and release oxygen." },
    { category: "Physics", question: "At standard sea-level pressure, at what temperature Celsius does pure water freeze?", a: "-10°C", b: "0°C", c: "32°C", d: "100°C", correct: "b", explanation: "On the Celsius temperature scale, 0°C is the freezing point of water and 100°C is its boiling point." },
    { category: "Sports", question: "How many players from one team are on the field at once in standard soccer?", a: "9", b: "10", c: "11", d: "12", correct: "c", explanation: "A standard soccer team fields 11 players on the pitch, including one goalkeeper." },
    { category: "Astronomy", question: "Which planet is best known for its bright, extensive ring system?", a: "Mars", b: "Saturn", c: "Mercury", d: "Venus", correct: "b", explanation: "Saturn's icy rings span hundreds of thousands of kilometers and are easily visible through small telescopes." },
    { category: "Literature", question: "Who wrote the 'Harry Potter' book series?", a: "Suzanne Collins", b: "J. K. Rowling", c: "Roald Dahl", d: "Rick Riordan", correct: "b", explanation: "British author J. K. Rowling published the first Harry Potter novel in 1997." },
    { category: "Economics", question: "What is the official currency of the United Kingdom?", a: "Euro", b: "Pound sterling", c: "British franc", d: "Crown", correct: "b", explanation: "The United Kingdom uses the pound sterling (£), abbreviated GBP." }
  ],
  3: [
    { category: "Chemistry", question: "What is the chemical symbol for Gold on the periodic table?", a: "Gd", b: "Go", c: "Au", d: "Ag", correct: "c", explanation: "Gold's chemical symbol 'Au' comes from its Latin name, aurum." },
    { category: "World Capitals", question: "What is the capital city of Australia?", a: "Sydney", b: "Melbourne", c: "Canberra", d: "Brisbane", correct: "c", explanation: "Canberra was purpose-built in 1913 as a compromise between rivals Sydney and Melbourne." },
    { category: "Human Body", question: "Which organ in the human body produces the hormone insulin?", a: "Liver", b: "Pancreas", c: "Kidney", d: "Spleen", correct: "b", explanation: "Islet cells inside the pancreas secrete insulin to regulate blood sugar levels." },
    { category: "World History", question: "In which year did World War II end?", a: "1943", b: "1944", c: "1945", d: "1947", correct: "c", explanation: "World War II ended in 1945 after Germany surrendered in May and Japan surrendered in September." },
    { category: "Science", question: "Which element is the only metal that is liquid at standard room temperature?", a: "Gallium", b: "Mercury", c: "Aluminum", d: "Bismuth", correct: "b", explanation: "Mercury melts at -38.8°C, making it liquid at ordinary room temperature." },
    { category: "Technology", question: "In binary computing, how many bits make up a single byte?", a: "4", b: "8", c: "16", d: "32", correct: "b", explanation: "One byte equals 8 bits, capable of storing 256 distinct values." },
    { category: "Geography", question: "Which river carries the largest volume of water of any river on Earth?", a: "Nile", b: "Congo", c: "Amazon", d: "Yangtze", correct: "c", explanation: "The Amazon discharges about 209,000 cubic meters of water per second—more than the next seven largest rivers combined." },
    { category: "Art", question: "Who painted 'The Starry Night' in 1889?", a: "Claude Monet", b: "Vincent van Gogh", c: "Paul Cézanne", d: "Edgar Degas", correct: "b", explanation: "Dutch artist Vincent van Gogh painted 'The Starry Night' from his room in Saint-Rémy-de-Provence in 1889." }
  ],
  4: [
    { category: "Biology", question: "Which Scottish scientist discovered penicillin in 1928?", a: "Louis Pasteur", b: "Alexander Fleming", c: "Robert Koch", d: "Joseph Lister", correct: "b", explanation: "Alexander Fleming noticed Penicillium mold inhibiting bacteria on a Petri dish in September 1928." },
    { category: "Geography", question: "Which strait separates Spain from Morocco and connects the Atlantic Ocean to the Mediterranean Sea?", a: "Strait of Hormuz", b: "Strait of Malacca", c: "Strait of Gibraltar", d: "Bosphorus Strait", correct: "c", explanation: "The Strait of Gibraltar spans about 14 kilometers at its narrowest point between Spain and Morocco." },
    { category: "Literature", question: "Who wrote the classic dystopian novel '1984'?", a: "Aldous Huxley", b: "George Orwell", c: "Ray Bradbury", d: "H. G. Wells", correct: "b", explanation: "English author George Orwell published 'Nineteen Eighty-Four' in 1949." },
    { category: "Geography", question: "Which landlocked South American country shares Lake Titicaca with Peru?", a: "Paraguay", b: "Bolivia", c: "Uruguay", d: "Ecuador", correct: "b", explanation: "Sitting at 3,812 meters in the Andes, Lake Titicaca straddles the border between Peru and Bolivia." },
    { category: "Music History", question: "Which composer completed his Ninth Symphony while profoundly deaf?", a: "Wolfgang Amadeus Mozart", b: "Ludwig van Beethoven", c: "Franz Schubert", d: "Johannes Brahms", correct: "b", explanation: "Beethoven premiered his Ninth Symphony in Vienna in 1824 despite nearly total hearing loss." },
    { category: "Physics", question: "What is the SI unit of electrical resistance?", a: "Volt", b: "Ampere", c: "Ohm", d: "Watt", correct: "c", explanation: "Electrical resistance is measured in ohms (Ω), named after physicist Georg Simon Ohm." },
    { category: "History", question: "Which 1215 English charter established that even the king was subject to the law?", a: "Treaty of Verdun", b: "Magna Carta", c: "Bill of Rights", d: "Edict of Nantes", correct: "b", explanation: "Sealed by King John at Runnymede in 1215, Magna Carta became a milestone in constitutional law." },
    { category: "Computer Science", question: "Which mathematician formalized the theoretical 'Turing machine' in 1936?", a: "John von Neumann", b: "Alan Turing", c: "Claude Shannon", d: "Charles Babbage", correct: "b", explanation: "Alan Turing's 1936 paper on computable numbers laid the theoretical foundation for modern computing." }
  ],
  5: [
    { category: "Grand Finale", question: "In 1953, Rosalind Franklin's X-ray diffraction 'Photo 51' provided crucial evidence for the double-helix structure of which molecule?", a: "Insulin", b: "DNA", c: "Hemoglobin", d: "Chlorophyll", correct: "b", explanation: "Rosalind Franklin and Raymond Gosling captured Photo 51 at King's College London, revealing the helical geometry of DNA." },
    { category: "Grand Finale", question: "Which Renaissance astronomer placed the Sun rather than the Earth at the center of the solar system in his 1543 book 'De revolutionibus'?", a: "Tycho Brahe", b: "Nicolaus Copernicus", c: "Johannes Kepler", d: "Galileo Galilei", correct: "b", explanation: "Polish polymath Nicolaus Copernicus published his heliocentric model shortly before his death in 1543." },
    { category: "Grand Finale", question: "Which Scottish philosopher and economist published 'The Wealth of Nations' in 1776?", a: "David Hume", b: "Adam Smith", c: "John Locke", d: "Thomas Malthus", correct: "b", explanation: "Adam Smith's 1776 work founded modern economics with ideas such as division of labor and market self-regulation." },
    { category: "Grand Finale", question: "Which British archaeologist led the 1922 expedition that uncovered the intact tomb of Pharaoh Tutankhamun in the Valley of the Kings?", a: "Arthur Evans", b: "Howard Carter", c: "Flinders Petrie", d: "Heinrich Schliemann", correct: "b", explanation: "Howard Carter and sponsor Lord Carnarvon opened Tutankhamun's sealed tomb (KV62) in November 1922." }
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

function pickNonRepeating(pool, count) {
  const fresh = pool.filter(q => !recentQuestionTexts.includes((q.question || '').trim()));
  const selected = shuffleArray(fresh).slice(0, count);
  if (selected.length < count) {
    const usedSet = new Set(selected.map(q => q.question));
    const remainder = shuffleArray(pool.filter(q => !usedSet.has(q.question))).slice(0, count - selected.length);
    selected.push(...remainder);
  }
  return selected.map(randomizeQuestionOptions);
}

function normalizeDifficultyFilter(raw) {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'easy' || val === 'medium' || val === 'hard') return val;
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

function getPoolByDifficulty(difficultyFilter, excludeSet = new Set()) {
  let rawPool = [];
  if (difficultyFilter === 'easy') {
    rawPool = [...tier1Pool, ...gauntletFallbackPools[1], ...gauntletFallbackPools[2]];
  } else if (difficultyFilter === 'medium') {
    rawPool = [...tier2Pool, ...switchPool, ...gauntletFallbackPools[3]];
  } else if (difficultyFilter === 'hard') {
    rawPool = [...tier3Pool, ...gauntletFallbackPools[4], ...gauntletFallbackPools[5]];
  }
  const filtered = dedupeQuestionsList(rawPool, excludeSet);
  return filtered.length > 0 ? filtered : dedupeQuestionsList(rawPool);
}

// Generates a brand new, randomized game + switch questions with optional difficulty pool filtering
function generateDynamicGameQuestions(mode = 'solo', batchSize = 50, excludeSet = new Set(), difficultyFilter = 'progressive') {
  const diff = normalizeDifficultyFilter(difficultyFilter);

  if (diff !== 'progressive') {
    const pool = getPoolByDifficulty(diff, excludeSet);
    if (mode === 'rapid_fire') {
      const targetCount = Math.min(Math.max(Number(batchSize) || 50, 1), pool.length);
      const questions = pickNonRepeating(pool, targetCount);
      recordRecentQuestions(questions);
      return { questions, switchQuestions: [] };
    }
    if (mode === 'tournament_elimination') {
      const picked = pickNonRepeating(pool, 20);
      const questions = picked.slice(0, 10);
      const switchQuestions = picked.slice(10, 20);
      recordRecentQuestions(questions);
      return {
        questions,
        switchQuestions: switchQuestions.length >= 10 ? switchQuestions : pickNonRepeating(pool, 10)
      };
    }
    if (mode === 'gauntlet') {
      const picked = pickNonRepeating(pool, 21);
      const r1 = picked.slice(0, 5).map(q => normalizeGauntletQuestion(q, 1, 'warm_up'));
      const r2 = picked.slice(5, 10).map(q => normalizeGauntletQuestion(q, 2, 'speed'));
      const r3 = picked.slice(10, 15).map(q => normalizeGauntletQuestion(q, 3, 'brain_breaker'));
      const r4 = picked.slice(15, 20).map(q => normalizeGauntletQuestion(q, 4, 'eliminator'));
      const r5 = picked.slice(20, 21).map(q => normalizeGauntletQuestion(q, 5, 'final_showdown'));
      const questions = [...r1, ...r2, ...r3, ...r4, ...r5];
      recordRecentQuestions(questions);
      return { questions, switchQuestions: [] };
    }
    // solo or tournament_finale with fixed difficulty filter: 15 distinct main + 15 distinct switch
    const picked = pickNonRepeating(pool, 30);
    const questions = picked.slice(0, 15);
    const switchQuestions = picked.slice(15, 30);
    recordRecentQuestions(questions);
    return {
      questions,
      switchQuestions: switchQuestions.length >= 10 ? switchQuestions : pickNonRepeating(pool, 15)
    };
  }

  if (mode === 'rapid_fire') {
    const combinedRaw = [...tier1Pool, ...tier2Pool, ...tier3Pool, ...switchPool];
    const deduped = dedupeQuestionsList(combinedRaw, excludeSet);
    const targetCount = Math.min(Math.max(Number(batchSize) || 50, 1), 50);
    const questions = pickNonRepeating(deduped.length > 0 ? deduped : combinedRaw, targetCount);
    recordRecentQuestions(questions);
    return {
      questions,
      switchQuestions: []
    };
  }
  if (mode === 'tournament_elimination') {
    const t1 = pickNonRepeating(tier1Pool, 3);
    const t2 = pickNonRepeating(tier2Pool, 4);
    const t3 = pickNonRepeating(tier3Pool, 3);
    const questions = [...t1, ...t2, ...t3];
    recordRecentQuestions(questions);
    return {
      questions,
      switchQuestions: pickNonRepeating(switchPool, 10)
    };
  }
  if (mode === 'tournament_finale') {
    const t2 = pickNonRepeating(tier2Pool, 5);
    const t3 = pickNonRepeating(tier3Pool, 10);
    const questions = [...t2, ...t3];
    recordRecentQuestions(questions);
    return {
      questions,
      switchQuestions: pickNonRepeating(tier3Pool, 15)
    };
  }
  if (mode === 'gauntlet') {
    const pickRound = (pool, count, roundNum, diffLabel) => {
      const filtered = pool.filter(q => !excludeSet.has((q.question || '').trim()));
      const picked = pickNonRepeating(filtered.length >= count ? filtered : pool, count);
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
  const t1 = pickNonRepeating(tier1Pool, 5);
  const t2 = pickNonRepeating(tier2Pool, 5);
  const t3 = pickNonRepeating(tier3Pool, 5);
  const questions = [...t1, ...t2, ...t3];
  recordRecentQuestions(questions);
  return {
    questions,
    switchQuestions: pickNonRepeating(switchPool, 15)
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

async function fetchOpenTdbBatch(amount, difficulty) {
  const token = await getOpenTdbToken(false);
  const buildUrl = (tok) => {
    let url = `https://opentdb.com/api.php?amount=${amount}&type=multiple`;
    if (difficulty) url += `&difficulty=${difficulty}`;
    if (tok) url += `&token=${encodeURIComponent(tok)}`;
    return url;
  };

  let resp = await fetch(buildUrl(token));
  let data = await resp.json();

  // If session token is exhausted (code 4) or invalid (code 3), request a fresh token and retry once
  if (data && (data.response_code === 3 || data.response_code === 4)) {
    const freshToken = await getOpenTdbToken(true);
    resp = await fetch(buildUrl(freshToken));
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

async function generateLiveOpenTdbQuestions(mode = 'solo', batchSize = 50, excludeSet = new Set(), difficultyFilter = 'progressive') {
  const diff = normalizeDifficultyFilter(difficultyFilter);
  try {
    if (diff !== 'progressive') {
      if (mode === 'rapid_fire') {
        const count = Math.min(Math.max(Number(batchSize) || 50, 10), 50);
        const rawBatch = await fetchOpenTdbBatch(count, diff);
        const filtered = rawBatch.filter(q => !excludeSet.has((q.question || '').trim()));
        if (filtered.length >= 15) {
          recordRecentQuestions(filtered);
          return { questions: filtered.slice(0, count), switchQuestions: [] };
        }
      } else if (mode === 'tournament_elimination') {
        const batch = await fetchOpenTdbBatch(10, diff);
        if (batch.length >= 10) {
          recordRecentQuestions(batch);
          return {
            questions: batch.slice(0, 10),
            switchQuestions: pickNonRepeating(getPoolByDifficulty(diff, excludeSet), 10),
          };
        }
      } else if (mode === 'gauntlet') {
        const rawBatch = await fetchOpenTdbBatch(25, diff);
        const nichePattern = /video games|anime|manga|musicals|board games|comics|cartoon/i;
        const cleanMainstream = rawBatch.filter(q => !excludeSet.has((q.question || '').trim()) && !nichePattern.test(q.category || ''));
        const usable = cleanMainstream.length >= 21 ? cleanMainstream : rawBatch.filter(q => !excludeSet.has((q.question || '').trim()));
        if (usable.length >= 10) {
          const fallbackDiffPool = getPoolByDifficulty(diff, excludeSet);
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
      } else {
        // solo or tournament_finale filtered to chosen difficulty
        const [mainBatch, switchBatch] = await Promise.all([
          fetchOpenTdbBatch(15, diff),
          fetchOpenTdbBatch(15, diff),
        ]);
        if (mainBatch.length >= 15) {
          recordRecentQuestions(mainBatch);
          return {
            questions: mainBatch.slice(0, 15),
            switchQuestions: switchBatch.length >= 10 ? switchBatch.slice(0, 15) : pickNonRepeating(getPoolByDifficulty(diff, excludeSet), 15),
          };
        }
      }
      return null;
    }

    if (mode === 'rapid_fire') {
      // Rapid Fire: single 50-question mixed-difficulty OpenTDB request avoids 5s rate limits
      const count = Math.min(Math.max(Number(batchSize) || 50, 10), 50);
      const rawBatch = await fetchOpenTdbBatch(count);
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
        fetchOpenTdbBatch(15, 'hard'),
        fetchOpenTdbBatch(15, 'hard'),
      ]);
      if (hardMain.length >= 10) {
        recordRecentQuestions(hardMain);
        return {
          questions: hardMain.slice(0, 15),
          switchQuestions: hardSwitch.length >= 10 ? hardSwitch.slice(0, 15) : pickNonRepeating(tier3Pool, 15),
        };
      }
    } else if (mode === 'tournament_elimination') {
      // Elimination Round: progressive easy (3) -> medium (4) -> hard (3)
      const [easy, medium, hard] = await Promise.all([
        fetchOpenTdbBatch(3, 'easy'),
        fetchOpenTdbBatch(4, 'medium'),
        fetchOpenTdbBatch(3, 'hard'),
      ]);
      const combined = [...easy, ...medium, ...hard];
      if (combined.length >= 10) {
        recordRecentQuestions(combined);
        return {
          questions: combined.slice(0, 10),
          switchQuestions: pickNonRepeating(switchPool, 10),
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
    } else {
      // Solo 15-question mode: progressive easy (5) -> medium (5) -> hard (5) + 15 switch
      const [easy, medium, hard, sw] = await Promise.all([
        fetchOpenTdbBatch(5, 'easy'),
        fetchOpenTdbBatch(5, 'medium'),
        fetchOpenTdbBatch(5, 'hard'),
        fetchOpenTdbBatch(15, 'medium'),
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

// POST /api/generate-questions - Generates a brand new progressively tougher (or host-filtered) set of questions
app.post('/api/generate-questions', async (req, res) => {
  const body = req.body || {};
  const isHard10Q = !!(body.format === '10q' || body.mode === 'tournament_finale' || (!body.mode && body.difficulty === 'hard'));
  const mode = body.mode || (isHard10Q ? 'tournament_finale' : 'solo');
  const difficultyFilter = normalizeDifficultyFilter(body.difficultyFilter);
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
        : ''));

  try {
    // Priority 1: Gemini AI live generation (when GEMINI_API_KEY is configured)
    if (isGeminiAvailable && ai) {
      try {
        let prompt = '';
        let expectedMin = 15;
        let needSwitch = true;

        if (mode === 'rapid_fire') {
          const rfCount = Math.min(requestedBatchSize, 35);
          expectedMin = Math.min(rfCount, 20);
          needSwitch = false;
          prompt = `Round Session ID: ${roundNonce}
Generate a BRAND NEW, fast-paced Christmas Special batch of ${rfCount} Who Wants To Be A Millionaire Rapid Fire trivia questions.
Every question must be concise, crisp, unambiguous, factually verified, and span wide-ranging trivia (Christmas & winter holiday traditions, science, world history, geography, cinema, music, sports, literature, pop culture, inventions, space, nature).
Include a festive sprinkling (roughly 25-35%) of Christmas and winter holiday questions alongside diverse general trivia, mixing difficulty smoothly from approachable warmups to clever curveballs.${diffDirective}${avoidInstruction}
Return a JSON object with a "questions" array of exactly ${rfCount} items.`;
        } else if (mode === 'tournament_elimination') {
          expectedMin = 10;
          needSwitch = false;
          prompt = `Round Session ID: ${roundNonce}
Generate a BRAND NEW Christmas Special set of 10 Who Wants To Be A Millionaire Tournament Elimination questions.
Every single question must be fresh, factually verified, unambiguous, and cover diverse topics (Christmas & winter traditions, world history, science, geography, literature, arts, sports, economics, space, technology, culture).
STRICTLY ESCALATING DIFFICULTY:
- Q1 to Q3: Accessible warmup trivia.
- Q4 to Q6: Moderate-to-challenging general knowledge.
- Q7 to Q8: Challenging intermediate trivia.
- Q9 to Q10: Hard specialist knockout questions.${diffDirective}${avoidInstruction}
Return a JSON object with a "questions" array of exactly 10 items.`;
        } else if (mode === 'tournament_finale') {
          expectedMin = 10;
          prompt = `Round Session ID: ${roundNonce}
Generate a BRAND NEW Christmas Special set of 15 BRUTALLY TOUGH, championship-level Who Wants To Be A Millionaire questions (10 for the $1 Million Finale + 5 reserve) and 15 equally hard alternative switch questions.
These 10-question Finale questions MUST be SIGNIFICANTLY TOUGHER than the Elimination Round — zero easy or moderate warmups!
The game is played in US Dollars (from $1,000 up to $1,000,000 in 10 questions). Include occasional festive holiday history/literature/music among deep global trivia.
STRICTLY ESCALATING GRANDMASTER DIFFICULTY:
- Q1 to Q3 ($1,000 – $5,000): Already hard specialist trivia (deep world history, advanced science, niche geography, economics, classical literature).
- Q4 to Q6 ($10,000 – $50,000): Very hard expert trivia (lesser-known historical treaties, Nobel laureates, astrophysics, rare biological/chemical facts).
- Q7 to Q8 ($100,000 – $250,000): Elite championship difficulty requiring deep academic/encyclopedic knowledge.
- Q9 to Q10 & reserve ($500,000 – $1 MILLION): Grandmaster / $1 MILLION finale difficulty — genuinely formidable, obscure-yet-unambiguous facts.${diffDirective}${avoidInstruction}
Return a JSON object with "questions" (15 items) and "switchQuestions" (15 items).`;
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
Every question MUST be factually verified, have 4 unambiguous options (a, b, c, d), and include a clear 1–2 sentence "explanation" clarifying why the correct answer is right.${diffDirective}${avoidInstruction}
Return a JSON object with a "questions" array of exactly 21 items.`;
        } else {
          expectedMin = 15;
          prompt = `Round Session ID: ${roundNonce}
Generate a BRAND NEW Christmas Special set of 15 Who Wants To Be A Millionaire Solo Hot Seat questions and 15 alternative switch questions for the "Switch the Question" lifeline.
The game is played in US Dollars (from $500 up to $1,000,000).
Include a festive mix (roughly 30%) of Christmas, winter, and holiday traditions/history/music alongside diverse trivia: world & Indian history, geography, science & technology, cinema & arts, sports, literature, economics, and nature.
STRICTLY ESCALATING DIFFICULTY as the player climbs the money tree:
- Q1 to Q3 ($500 – $1,500): Easy, fun, accessible trivia.
- Q4 to Q5 ($2,000 – $2,500): Moderate general knowledge.
- Q6 to Q8 ($5,000 – $20,000): Challenging intermediate trivia.
- Q9 to Q11 ($30,000 – $75,000): Hard specialist knowledge.
- Q12 to Q15 ($125,000 – $1,000,000): Very hard to brutal grandmaster / $1 MILLION difficulty.${diffDirective}${avoidInstruction}
Return a JSON object with "questions" (15 items) and "switchQuestions" (15 items).`;
        }

        const itemSchema = mode === 'gauntlet' ? gauntletQuestionItemSchema : questionItemSchema;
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
          const sliceLimit = mode === 'rapid_fire' ? requestedBatchSize : (mode === 'tournament_elimination' ? 10 : (mode === 'gauntlet' ? 21 : 15));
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
            ? parsed.switchQuestions.slice(0, 15).map(randomizeQuestionOptions)
            : pickNonRepeating(mode === 'tournament_finale' ? tier3Pool : switchPool, 15);
          return res.json({
            success: true,
            source: 'gemini-4-hydrogen',
            mode,
            difficultyFilter,
            questions: finalQuestions,
            switchQuestions: finalSwitch
          });
        }
      } catch (apiError) {
        handleGeminiError(apiError);
      }
    }

    // Priority 2: Live OpenTDB API with session token (brand new, non-repeating questions every round)
    const liveOpenTdb = await generateLiveOpenTdbQuestions(mode, requestedBatchSize, excludeSet, difficultyFilter);
    if (liveOpenTdb) {
      return res.json({
        success: true,
        source: mode === 'tournament_finale' ? 'opentdb_hard_10q' : (mode === 'rapid_fire' ? 'opentdb_rapid_fire' : 'opentdb_live'),
        mode,
        difficultyFilter,
        questions: liveOpenTdb.questions,
        switchQuestions: liveOpenTdb.switchQuestions
      });
    }

    // Priority 3: Offline fallback from curated multi-tier pools
    const dynamicGame = generateDynamicGameQuestions(mode, requestedBatchSize, excludeSet, difficultyFilter);
    return res.json({
      success: true,
      source: mode === 'tournament_finale' ? 'dynamic_hard_10q' : (mode === 'rapid_fire' ? 'dynamic_rapid_fire' : 'dynamic_engine'),
      mode,
      difficultyFilter,
      questions: dynamicGame.questions,
      switchQuestions: dynamicGame.switchQuestions
    });
  } catch (err) {
    handleGeminiError(err);
    const dynamicGame = generateDynamicGameQuestions(mode, requestedBatchSize, excludeSet, difficultyFilter);
    return res.json({
      success: true,
      source: 'dynamic_fallback',
      mode,
      difficultyFilter,
      questions: dynamicGame.questions,
      switchQuestions: dynamicGame.switchQuestions
    });
  }
});


// POST /api/remix-soundtrack - Generate music remixes using lyria-3-clip-preview / lyria-3-pro-preview
app.post('/api/remix-soundtrack', async (req, res) => {
  try {
    const { style = "synthwave", track = "main_theme" } = req.body;
    const prompt = `A 30-second tense and dramatic ${style} remix of the iconic Who Wants To Be A Millionaire ${track} soundtrack, featuring driving bass pulses, atmospheric synth arpeggios, and suspenseful game show orchestral tension.`;

    if (isGeminiAvailable && ai) {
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
        handleGeminiError(lyriaErr);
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

// POST /api/generate-image-question - Generate picture question with gemini-nano-banana-2.1 or gemini-3.1-flash-lite-image
app.post('/api/generate-image-question', async (req, res) => {
  try {
    const { topic = "world monuments and astronomy" } = req.body;

    if (isGeminiAvailable && ai) {
      try {
        const textPrompt = `Generate a high-stakes Picture Question for Who Wants to Be a Millionaire about ${topic}.
Provide a vivid image generation prompt, question text referring directly to the image ("Which... is shown in this image?"), four distinct options a, b, c, d, and the correct option letter ('a','b','c', or 'd').
Return JSON:
{
  "imagePrompt": "A photorealistic detailed shot of...",
  "question": "Which...",
  "category": "Picture Question",
  "a": "...", "b": "...", "c": "...", "d": "...",
  "correct": "a"
}`;
        const textRes = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: textPrompt,
          config: { responseMimeType: 'application/json' }
        });

        const qData = JSON.parse(textRes.text || "{}");
        let generatedImageUrl = null;

        if (qData.imagePrompt) {
          try {
            const imgRes = await ai.models.generateContent({
              model: 'gemini-nano-banana-2.1',
              contents: { parts: [{ text: qData.imagePrompt }] },
              config: { imageConfig: { aspectRatio: "16:9", imageSize: "1K" } }
            });
            for (const part of imgRes.candidates?.[0]?.content?.parts ?? []) {
              if (part.inlineData?.data) {
                generatedImageUrl = `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
                break;
              }
            }
          } catch (nanoErr) {
            handleGeminiError(nanoErr);
            try {
              const imgRes2 = await ai.models.generateContent({
                model: 'gemini-3.1-flash-lite-image',
                contents: { parts: [{ text: qData.imagePrompt }] },
                config: { imageConfig: { aspectRatio: "16:9" } }
              });
              for (const part of imgRes2.candidates?.[0]?.content?.parts ?? []) {
                if (part.inlineData?.data) {
                  generatedImageUrl = `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
                  break;
                }
              }
            } catch (liteImgErr) {
              handleGeminiError(liteImgErr);
            }
          }
        }

        if (generatedImageUrl && qData.question) {
          qData.imageUrl = generatedImageUrl;
          return res.json({
            success: true,
            source: 'gemini-nano-banana',
            question: qData
          });
        }
      } catch (aiImgQErr) {
        handleGeminiError(aiImgQErr);
      }
    }

    const curatedBackup = [
      {
        category: "Christmas Traditions",
        question: "Every December since 1947, which Nordic capital city gifts London a towering Norwegian spruce for Trafalgar Square?",
        a: "Oslo", b: "Stockholm", c: "Copenhagen", d: "Helsinki",
        correct: "a"
      },
      {
        category: "Winter Astronomy",
        question: "Which bright star in Orion is a bluish-white supergiant marking the hunter's foot opposite Betelgeuse?",
        a: "Aldebaran", b: "Rigel", c: "Sirius", d: "Procyon",
        correct: "b"
      },
      {
        category: "Holiday History",
        question: "In 1843, Sir Henry Cole commissioned artist John Callcott Horsley in London to produce the world's first commercial what?",
        a: "Nutcracker doll", b: "Christmas card", c: "Snow globe", d: "Advent calendar",
        correct: "b"
      },
      {
        category: "Winter Wildlife",
        question: "Which Arctic deer species is the only one in which both males and females regularly grow antlers?",
        a: "Elk", b: "Reindeer (Caribou)", c: "Moose", d: "Roe deer",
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
    const { base64Audio, mimeType = "audio/webm" } = req.body;
    if (!base64Audio) {
      return res.status(400).json({ error: "Missing base64Audio parameter" });
    }

    if (isGeminiAvailable && ai) {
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
        handleGeminiError(transcribeErr);
      }
    }

    return res.json({
      success: false,
      error: "Transcription unavailable, check API key"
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
        return serveFileWithMime(res, svgAlternative);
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
