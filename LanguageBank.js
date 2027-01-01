/**
 * LanguageBank.js
 * Multi-language configuration (50 languages: Indian and major world languages),
 * brand-new fresh 15-question progressive trivia banks (with exact 1:1 English pairs for instant 0ms
 * K-key toggling), and synced Home Menu + Broadcast Control Deck language bars.
 *
 * Original lozenge font sizes (29pt question, 30pt options, 13.5-18px category) and normal game timers
 * are preserved across all languages.
 */
(function () {
  var STORAGE_KEY = 'wwtbam_selected_language_v1';
  var PREFERRED_KEY = 'wwtbam_preferred_indic_lang_v1';

  var LANGUAGES = [
    { code: 'af',  name: 'Afrikaans',  native: 'Afrikaans',        isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'am',  name: 'Amharic',    native: 'አማርኛ',             isIndic: false, isRtl: false, scriptFont: "'Noto Sans Ethiopic', 'Noto Sans', sans-serif" },
    { code: 'ar',  name: 'Arabic',     native: 'العربية',          isIndic: false, isRtl: true,  scriptFont: "'Noto Sans Arabic', 'Noto Sans', sans-serif" },
    { code: 'as',  name: 'Assamese',   native: 'অসমীয়া',            isIndic: true,  isRtl: false, scriptFont: "'Noto Sans Bengali', 'Noto Sans', sans-serif" },
    { code: 'bn',  name: 'Bengali',    native: 'বাংলা',            isIndic: true,  isRtl: false, scriptFont: "'Noto Sans Bengali', 'Noto Sans', sans-serif" },
    { code: 'bho', name: 'Bhojpuri',   native: 'भोजपुरी',          isIndic: true,  isRtl: false, scriptFont: "'Noto Sans Devanagari', 'Noto Sans', sans-serif" },
    { code: 'zh',  name: 'Chinese',    native: '中文',              isIndic: false, isRtl: false, scriptFont: "'Noto Sans SC', 'Noto Sans', sans-serif" },
    { code: 'cs',  name: 'Czech',      native: 'Čeština',          isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'da',  name: 'Danish',     native: 'Dansk',            isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'nl',  name: 'Dutch',      native: 'Nederlands',       isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'en',  name: 'English',    native: 'English',          isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'tl',  name: 'Filipino',   native: 'Filipino',         isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'fi',  name: 'Finnish',    native: 'Suomi',            isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'fr',  name: 'French',     native: 'Français',         isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'de',  name: 'German',     native: 'Deutsch',          isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'el',  name: 'Greek',      native: 'Ελληνικά',         isIndic: false, isRtl: false, scriptFont: "'Noto Sans', Verdana, sans-serif" },
    { code: 'gu',  name: 'Gujarati',   native: 'ગુજરાતી',           isIndic: true,  isRtl: false, scriptFont: "'Noto Sans Gujarati', 'Noto Sans', sans-serif" },
    { code: 'he',  name: 'Hebrew',     native: 'עברית',            isIndic: false, isRtl: true,  scriptFont: "'Noto Sans Hebrew', 'Noto Sans', sans-serif" },
    { code: 'hi',  name: 'Hindi',      native: 'हिन्दी',           isIndic: true,  isRtl: false, scriptFont: "'Noto Sans Devanagari', 'Noto Sans', sans-serif" },
    { code: 'hu',  name: 'Hungarian',  native: 'Magyar',           isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'id',  name: 'Indonesian', native: 'Bahasa Indonesia', isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'it',  name: 'Italian',    native: 'Italiano',         isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'ja',  name: 'Japanese',   native: '日本語',            isIndic: false, isRtl: false, scriptFont: "'Noto Sans JP', 'Noto Sans', sans-serif" },
    { code: 'kn',  name: 'Kannada',    native: 'ಕನ್ನಡ',            isIndic: true,  isRtl: false, scriptFont: "'Noto Sans Kannada', 'Noto Sans', sans-serif" },
    { code: 'kk',  name: 'Kazakh',     native: 'Қазақша',          isIndic: false, isRtl: false, scriptFont: "'Noto Sans', Verdana, sans-serif" },
    { code: 'ko',  name: 'Korean',     native: '한국어',            isIndic: false, isRtl: false, scriptFont: "'Noto Sans KR', 'Noto Sans', sans-serif" },
    { code: 'ms',  name: 'Malay',      native: 'Bahasa Melayu',    isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'ml',  name: 'Malayalam',  native: 'മലയാളം',          isIndic: true,  isRtl: false, scriptFont: "'Noto Sans Malayalam', 'Noto Sans', sans-serif" },
    { code: 'mr',  name: 'Marathi',    native: 'मराठी',            isIndic: true,  isRtl: false, scriptFont: "'Noto Sans Devanagari', 'Noto Sans', sans-serif" },
    { code: 'ne',  name: 'Nepali',     native: 'नेपाली',           isIndic: true,  isRtl: false, scriptFont: "'Noto Sans Devanagari', 'Noto Sans', sans-serif" },
    { code: 'no',  name: 'Norwegian',  native: 'Norsk',            isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'or',  name: 'Odia',       native: 'ଓଡ଼ିଆ',             isIndic: true,  isRtl: false, scriptFont: "'Noto Sans Oriya', 'Noto Sans', sans-serif" },
    { code: 'fa',  name: 'Persian',    native: 'فارسی',            isIndic: false, isRtl: true,  scriptFont: "'Noto Sans Arabic', 'Noto Sans', sans-serif" },
    { code: 'pl',  name: 'Polish',     native: 'Polski',           isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'pt',  name: 'Portuguese', native: 'Português',        isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'pa',  name: 'Punjabi',    native: 'ਪੰਜਾਬੀ',            isIndic: true,  isRtl: false, scriptFont: "'Noto Sans Gurmukhi', 'Noto Sans', sans-serif" },
    { code: 'ro',  name: 'Romanian',   native: 'Română',           isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'ru',  name: 'Russian',    native: 'Русский',          isIndic: false, isRtl: false, scriptFont: "'Noto Sans', Verdana, sans-serif" },
    { code: 'si',  name: 'Sinhala',    native: 'සිංහල',            isIndic: true,  isRtl: false, scriptFont: "'Noto Sans Sinhala', 'Noto Sans', sans-serif" },
    { code: 'es',  name: 'Spanish',    native: 'Español',          isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'sw',  name: 'Swahili',    native: 'Kiswahili',        isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'sv',  name: 'Swedish',    native: 'Svenska',          isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'ta',  name: 'Tamil',      native: 'தமிழ்',           isIndic: true,  isRtl: false, scriptFont: "'Noto Sans Tamil', 'Noto Sans', sans-serif" },
    { code: 'te',  name: 'Telugu',     native: 'తెలుగు',           isIndic: true,  isRtl: false, scriptFont: "'Noto Sans Telugu', 'Noto Sans', sans-serif" },
    { code: 'th',  name: 'Thai',       native: 'ไทย',              isIndic: false, isRtl: false, scriptFont: "'Noto Sans Thai', 'Noto Sans', sans-serif" },
    { code: 'tr',  name: 'Turkish',    native: 'Türkçe',           isIndic: false, isRtl: false, scriptFont: "" },
    { code: 'uk',  name: 'Ukrainian',  native: 'Українська',       isIndic: false, isRtl: false, scriptFont: "'Noto Sans', Verdana, sans-serif" },
    { code: 'ur',  name: 'Urdu',       native: 'اردو',             isIndic: false, isRtl: true,  scriptFont: "'Noto Sans Arabic', 'Noto Sans', sans-serif" },
    { code: 'vi',  name: 'Vietnamese', native: 'Tiếng Việt',       isIndic: false, isRtl: false, scriptFont: "'Noto Sans', Verdana, sans-serif" },
    { code: 'yo',  name: 'Yoruba',     native: 'Yorùbá',           isIndic: false, isRtl: false, scriptFont: "'Noto Sans', Verdana, sans-serif" }
  ];

  // Unified "Pts " display across all languages (keeps numeric ladder values aligned for fair rankings & game logic)
  var PTS_FORMAT = { prefix: 'Pts ', suffix: '', locale: 'en-US', symbol: 'Pts', millionText: 'Pts 1 MILLION', shortMillion: 'Pts 1M', rangeText: 'Pts 100–1M', topPrizeSpec: 'Pts 1,000,000' };
  var CURRENCY_CONFIG = {};
  for (var __li = 0; __li < LANGUAGES.length; __li++) {
    CURRENCY_CONFIG[LANGUAGES[__li].code] = PTS_FORMAT;
  }

  var __langSearchQuery = '';

  // BRAND-NEW FRESH progressive 15-question sets (Q1 Easy -> Q15 Hard)
  // Replaced every previous question with fresh trivia across geography, nature, science, sports, cinema, history, space, and literature.
  var QUESTION_BANKS = {
    te: [
      { category: 'Geography', question: 'భూమిపై ఉన్న అతిపెద్ద మహాసముద్రం ఏది?', a: 'అట్లాంటిక్', b: 'హిందూ', c: 'పసిఫిక్', d: 'ఆర్కిటిక్', correct: 'c',
        en: { category: 'Geography', question: 'Which is the largest ocean on Earth?', a: 'Atlantic', b: 'Indian', c: 'Pacific', d: 'Arctic' } },
      { category: 'Nature', question: 'తేనెను ఉత్పత్తి చేసే కీటకం ఏది?', a: 'చీమ', b: 'తేనెటీగ', c: 'సీతాకోకచిలుక', d: 'మిడత', correct: 'b',
        en: { category: 'Nature', question: 'Which insect produces natural honey?', a: 'Ant', b: 'Honeybee', c: 'Butterfly', d: 'Grasshopper' } },
      { category: 'General Knowledge', question: 'లీపు సంవత్సరంలో మొత్తం ఎన్ని రోజులు ఉంటాయి?', a: '364', b: '365', c: '366', d: '367', correct: 'c',
        en: { category: 'General Knowledge', question: 'How many days are there in a leap year?', a: '364', b: '365', c: '366', d: '367' } },
      { category: 'Sports', question: 'ఒక క్రికెట్ జట్టులో మైదానంలో ఆడే ఆటగాళ్ల సంఖ్య ఎంత?', a: '9', b: '10', c: '11', d: '12', correct: 'c',
        en: { category: 'Sports', question: 'How many players are on a cricket team?', a: '9', b: '10', c: '11', d: '12' } },
      { category: 'Science', question: 'గది ఉష్ణోగ్రత వద్ద ద్రవ రూపంలో ఉండే లోహం ఏది?', a: 'రాగి', b: 'పాదరసం', c: 'అల్యూమినియం', d: 'వెండి', correct: 'b',
        en: { category: 'Science', question: 'Which metal stays liquid at room temperature?', a: 'Copper', b: 'Mercury', c: 'Aluminum', d: 'Silver' } },
      { category: 'History', question: 'హైదరాబాద్‌లోని ప్రసిద్ధ "చార్మినార్"ను నిర్మించిన పాలకుడు ఎవరు?', a: 'కులీ కుతుబ్ షా', b: 'అక్బర్', c: 'షాజహాన్', d: 'టిప్పు సుల్తాన్', correct: 'a',
        en: { category: 'History', question: 'Who built the iconic Charminar in Hyderabad?', a: 'Quli Qutb Shah', b: 'Akbar', c: 'Shah Jahan', d: 'Tipu Sultan' } },
      { category: 'Astronomy', question: 'సౌరమండలంలో అత్యంత పెద్ద గ్రహం ఏది?', a: 'శని', b: 'గురుడు (బృహస్పతి)', c: 'నెప్ట్యూన్', d: 'యూరేనస్', correct: 'b',
        en: { category: 'Astronomy', question: 'Which is the largest planet in our solar system?', a: 'Saturn', b: 'Jupiter', c: 'Neptune', d: 'Uranus' } },
      { category: 'Film', question: 'ఆస్కార్ గెలుచుకున్న "నాటు నాటు" పాట ఏ సినిమాలోనిది?', a: 'బాహుబలి', b: 'RRR', c: 'మగధీర', d: 'ఈగ', correct: 'b',
        en: { category: 'Film', question: 'From which film is the Oscar-winning song "Naatu Naatu"?', a: 'Baahubali', b: 'RRR', c: 'Magadheera', d: 'Eega' } },
      { category: 'Geography', question: 'ప్రపంచంలోనే అత్యంత లోతైన సరస్సు ఏది?', a: 'విక్టోరియా', b: 'బైకాల్', c: 'సుపీరియర్', d: 'డల్ సరస్సు', correct: 'b',
        en: { category: 'Geography', question: 'Which is the deepest lake in the world?', a: 'Victoria', b: 'Baikal', c: 'Superior', d: 'Dal Lake' } },
      { category: 'Science', question: 'మానవ శరీరంలో అతి పొడవైన ఎముక ఏది?', a: 'హ్యూమరస్', b: 'ఫీమర్ (తొడ ఎముక)', c: 'టిబియా', d: 'కళేబర ఎముక', correct: 'b',
        en: { category: 'Science', question: 'Which is the longest bone in the human body?', a: 'Humerus', b: 'Femur (thighbone)', c: 'Tibia', d: 'Rib bone' } },
      { category: 'Literature', question: 'తెలుగు "మహాప్రస్థానం" కవితా సంపుటిని రచించిన కవి ఎవరు?', a: 'శ్రీశ్రీ', b: 'విశ్వనాథ సత్యనారాయణ', c: 'గురజాడ అప్పారావు', d: 'సి. నారాయణరెడ్డి', correct: 'a',
        en: { category: 'Literature', question: 'Who wrote the famed Telugu poetry collection "Maha Prasthanam"?', a: 'Sri Sri', b: 'Viswanatha Satyanarayana', c: 'Gurajada Apparao', d: 'C. Narayana Reddy' } },
      { category: 'Technology', question: 'కంప్యూటర్లలో ఒక బైట్ (Byte)లో ఎన్ని బిట్లు (bits) ఉంటాయి?', a: '4', b: '8', c: '16', d: '32', correct: 'b',
        en: { category: 'Technology', question: 'How many bits make up one byte in computing?', a: '4', b: '8', c: '16', d: '32' } },
      { category: 'Geography', question: 'భారతదేశంలో "భూకంపం" తక్కువగా, "మసాలా దినుసుల తోట"గా పిలువబడే రాష్ట్రం ఏది?', a: 'గోవా', b: 'కేరళ', c: 'సిక్కిం', d: 'పంజాబ్', correct: 'b',
        en: { category: 'Geography', question: 'Which Indian state is popularly known as the "Spice Garden of India"?', a: 'Goa', b: 'Kerala', c: 'Sikkim', d: 'Punjab' } },
      { category: 'History', question: 'వరంగల్ కోటలో ప్రసిద్ధ "కాకతీయ కళా తోరణం" ఏ వంశానికి చెందినది?', a: 'శాతవాహనులు', b: 'కాకతీయులు', c: 'చాళుక్యులు', d: 'పల్లవులు', correct: 'b',
        en: { category: 'History', question: 'Which dynasty built the famous Kakatiya Kala Thoranam arch in Warangal?', a: 'Satavahanas', b: 'Kakatiyas', c: 'Chalukyas', d: 'Pallavas' } },
      { category: 'Science', question: 'విద్యుత్ నిరోధకతను (Electrical Resistance) కొలిచే SI ప్రమాణం ఏది?', a: 'వాట్', b: 'ఓమ్ (Ohm)', c: 'ఆంపియర్', d: 'జౌల్', correct: 'b',
        en: { category: 'Science', question: 'What is the SI unit for measuring electrical resistance?', a: 'Watt', b: 'Ohm', c: 'Ampere', d: 'Joule' } }
    ],

    hi: [
      { category: 'Geography', question: 'पृथ्वी पर सबसे बड़ा महासागर कौन सा है?', a: 'अटलांटिक', b: 'हिंद', c: 'प्रशांत', d: 'आर्कटिक', correct: 'c',
        en: { category: 'Geography', question: 'Which is the largest ocean on Earth?', a: 'Atlantic', b: 'Indian', c: 'Pacific', d: 'Arctic' } },
      { category: 'General Knowledge', question: 'एक लीप वर्ष में कुल कितने दिन होते हैं?', a: '364', b: '365', c: '366', d: '367', correct: 'c',
        en: { category: 'General Knowledge', question: 'How many days are there in a leap year?', a: '364', b: '365', c: '366', d: '367' } },
      { category: 'Nature', question: 'कौन सा कीट फूलों से शहद बनाता है?', a: 'चींटी', b: 'मधुमक्खी', c: 'तितली', d: 'झींगुर', correct: 'b',
        en: { category: 'Nature', question: 'Which insect produces honey from flower nectar?', a: 'Ant', b: 'Honeybee', c: 'Butterfly', d: 'Cricket' } },
      { category: 'Sports', question: 'क्रिकेट की एक टीम में कितने खिलाड़ी होते हैं?', a: '9', b: '10', c: '11', d: '12', correct: 'c',
        en: { category: 'Sports', question: 'How many players are on a cricket team?', a: '9', b: '10', c: '11', d: '12' } },
      { category: 'History', question: 'आगरा का विश्व प्रसिद्ध ताजमहल किस मुग़ल सम्राट ने बनवाया था?', a: 'अकबर', b: 'शाहजहाँ', c: 'बाबर', d: 'हुमायूँ', correct: 'b',
        en: { category: 'History', question: 'Which Mughal emperor built the world-famous Taj Mahal in Agra?', a: 'Akbar', b: 'Shah Jahan', c: 'Babur', d: 'Humayun' } },
      { category: 'Science', question: 'कमरे के तापमान पर कौन सी धातु द्रव (तरल) रूप में रहती है?', a: 'ताँबा', b: 'पारा', c: 'लोहा', d: 'जस्ता', correct: 'b',
        en: { category: 'Science', question: 'Which metal stays liquid at room temperature?', a: 'Copper', b: 'Mercury', c: 'Iron', d: 'Zinc' } },
      { category: 'Astronomy', question: 'हमारे सौरमंडल का सबसे बड़ा ग्रह कौन सा है?', a: 'शनि', b: 'बृहस्पति', c: 'मंगल', d: 'नेपच्यून', correct: 'b',
        en: { category: 'Astronomy', question: 'Which is the largest planet in our solar system?', a: 'Saturn', b: 'Jupiter', c: 'Mars', d: 'Neptune' } },
      { category: 'Geography', question: 'किस शहर को भारत की "पिंक सिटी" (गुलाबी शहर) कहा जाता है?', a: 'उदयपुर', b: 'जयपुर', c: 'जोधपुर', d: 'भोपाल', correct: 'b',
        en: { category: 'Geography', question: 'Which city is famously known as the "Pink City" of India?', a: 'Udaipur', b: 'Jaipur', c: 'Jodhpur', d: 'Bhopal' } },
      { category: 'Literature', question: '"मधुशाला" किस प्रसिद्ध हिंदी कवि की अमर रचना है?', a: 'हरिवंश राय बच्चन', b: 'सुमित्रानंदन पंत', c: 'मैथिलीशरण गुप्त', d: 'सूर्यकांत त्रिपाठी निराला', correct: 'a',
        en: { category: 'Literature', question: 'Which renowned Hindi poet wrote the classic work "Madhushala"?', a: 'Harivansh Rai Bachchan', b: 'Sumitranandan Pant', c: 'Maithili Sharan Gupt', d: 'Suryakant Tripathi Nirala' } },
      { category: 'Science', question: 'मानव शरीर की सबसे लंबी हड्डी कौन सी है?', a: 'ह्यूमरस', b: 'फीमर (जांघ की हड्डी)', c: 'टिबिया', d: 'हंसली', correct: 'b',
        en: { category: 'Science', question: 'Which is the longest bone in the human body?', a: 'Humerus', b: 'Femur (thighbone)', c: 'Tibia', d: 'Collarbone' } },
      { category: 'Geography', question: 'विश्व की सबसे गहरी झील कौन सी है?', a: 'विक्टोरिया', b: 'बैकाल', c: 'सुपीरियर', d: 'वुलर', correct: 'b',
        en: { category: 'Geography', question: 'Which is the deepest lake in the world?', a: 'Lake Victoria', b: 'Lake Baikal', c: 'Lake Superior', d: 'Wular Lake' } },
      { category: 'Technology', question: 'कंप्यूटर में एक बाइट (Byte) में कितने बिट्स (bits) होते हैं?', a: '4', b: '8', c: '16', d: '32', correct: 'b',
        en: { category: 'Technology', question: 'How many bits make up one byte in computing?', a: '4', b: '8', c: '16', d: '32' } },
      { category: 'Film', question: 'ऑस्कर जीतने वाली पहली भारतीय महिला डिज़ाइनर कौन थीं?', a: 'मनीष मल्होत्रा', b: 'भानु अथैया', c: 'नीता लुल्ला', d: 'रेशमा', correct: 'b',
        en: { category: 'Film', question: 'Who was the first Indian woman to win an Academy Award (Oscar)?', a: 'Manish Malhotra', b: 'Bhanu Athaiya', c: 'Neeta Lulla', d: 'Reshma' } },
      { category: 'History', question: 'अजंता और एलोरा की प्रसिद्ध गुफाएँ भारत के किस राज्य में स्थित हैं?', a: 'कर्नाटक', b: 'महाराष्ट्र', c: 'गुजरात', d: 'मध्य प्रदेश', correct: 'b',
        en: { category: 'History', question: 'In which Indian state are the famous Ajanta and Ellora caves located?', a: 'Karnataka', b: 'Maharashtra', c: 'Gujarat', d: 'Madhya Pradesh' } },
      { category: 'Science', question: 'विद्युत प्रतिरोध (Electrical Resistance) की SI इकाई क्या है?', a: 'वाट', b: 'ओम (Ohm)', c: 'एम्पियर', d: 'जूल', correct: 'b',
        en: { category: 'Science', question: 'What is the SI unit of electrical resistance?', a: 'Watt', b: 'Ohm', c: 'Ampere', d: 'Joule' } }
    ],

    ml: [
      { category: 'Geography', question: 'ഭൂമിയിലെ ഏറ്റവും വലിയ മഹാസമുദ്രം ഏതാണ്?', a: 'അറ്റ്ലാന്റിക്', b: 'ഇന്ത്യൻ', c: 'പസഫിക്', d: 'ആർട്ടിക്', correct: 'c',
        en: { category: 'Geography', question: 'Which is the largest ocean on Earth?', a: 'Atlantic', b: 'Indian', c: 'Pacific', d: 'Arctic' } },
      { category: 'General Knowledge', question: 'ഒരു അധിവർഷത്തിൽ (Leap Year) എത്ര ദിവസങ്ങളാണുള്ളത്?', a: '364', b: '365', c: '366', d: '367', correct: 'c',
        en: { category: 'General Knowledge', question: 'How many days are there in a leap year?', a: '364', b: '365', c: '366', d: '367' } },
      { category: 'Nature', question: 'കേരളത്തിന്റെ ഔദ്യോഗിക പുഷ്പം ഏതാണ്?', a: 'താമര', b: 'കണിക്കൊന്ന', c: 'ചെമ്പരത്തി', d: 'മുല്ല', correct: 'b',
        en: { category: 'Nature', question: 'Which is the official state flower of Kerala?', a: 'Lotus', b: 'Kanikonna (Golden Shower)', c: 'Hibiscus', d: 'Jasmine' } },
      { category: 'Sports', question: 'കേരളത്തിലെ പ്രശസ്തമായ നെഹ്റു ട്രോഫി വള്ളംകളി നടക്കുന്ന കായൽ ഏതാണ്?', a: 'അഷ്ടമുടിക്കായൽ', b: 'പുന്നമടക്കായൽ', c: 'വേമ്പനാട്ടുകായൽ', d: 'ശാസ്താംകോട്ട കായൽ', correct: 'b',
        en: { category: 'Sports', question: 'On which backwater lake is Kerala’s famous Nehru Trophy Boat Race held?', a: 'Ashtamudi Lake', b: 'Punnamada Lake', c: 'Vembanad Lake', d: 'Sasthamkotta Lake' } },
      { category: 'Science', question: 'സാധാരണ താപനിലയിൽ ദ്രാവകാവസ്ഥയിൽ കാണപ്പെടുന്ന ലോഹം ഏത്?', a: 'ചെമ്പ്', b: 'മെർക്കുറി (രസം)', c: 'അലുമിനിയം', d: 'വെള്ളി', correct: 'b',
        en: { category: 'Science', question: 'Which metal exists in liquid form at room temperature?', a: 'Copper', b: 'Mercury', c: 'Aluminum', d: 'Silver' } },
      { category: 'Geography', question: 'കേരളത്തിലെ ഏറ്റവും വലിയ ശുദ്ധജല തടാകം ഏതാണ്?', a: 'പൂക്കോട് തടാകം', b: 'ശാസ്താംകോട്ട തടാകം', c: 'വെള്ളായണി തടാകം', d: 'മാനഞ്ചിറ', correct: 'b',
        en: { category: 'Geography', question: 'Which is the largest freshwater lake in Kerala?', a: 'Pookode Lake', b: 'Sasthamkotta Lake', c: 'Vellayani Lake', d: 'Mananchira' } },
      { category: 'Astronomy', question: 'സൗരയൂഥത്തിലെ ഏറ്റവും വലിയ ഗ്രഹം ഏതാണ്?', a: 'ശനി', b: 'വ്യാഴം', c: 'നെപ്റ്റ്യൂൺ', d: 'യുറാനസ്', correct: 'b',
        en: { category: 'Astronomy', question: 'Which is the largest planet in our solar system?', a: 'Saturn', b: 'Jupiter', c: 'Neptune', d: 'Uranus' } },
      { category: 'Literature', question: '"രണ്ടിടങ്ങഴി", "ചെമ്മീൻ" എന്നീ കൃതികളുടെ രചയിതാവ് ആരാണ്?', a: 'ബഷീർ', b: 'തകഴി ശിവശങ്കരപ്പിള്ള', c: 'എസ്.കെ. പൊറ്റെക്കാട്ട്', d: 'എം.ടി. വാസുദേവൻ നായർ', correct: 'b',
        en: { category: 'Literature', question: 'Who wrote the celebrated Malayalam novels "Randidangazhi" and "Chemmeen"?', a: 'Basheer', b: 'Thakazhi Sivasankara Pillai', c: 'S.K. Pottekkatt', d: 'M.T. Vasudevan Nair' } },
      { category: 'Science', question: 'മനുഷ്യശരീരത്തിലെ ഏറ്റവും നീളമുള്ള അസ്ഥി ഏതാണ്?', a: 'ഹ്യൂമറസ്', b: 'ഫീമർ (തുടയെല്ല്)', c: 'ടിബിയ', d: 'കോളർബോൺ', correct: 'b',
        en: { category: 'Science', question: 'Which is the longest bone in the human body?', a: 'Humerus', b: 'Femur (thighbone)', c: 'Tibia', d: 'Collarbone' } },
      { category: 'History', question: 'പശ്ചിമഘട്ടത്തിലെ "അറബിക്കടലിന്റെ റാണി" എന്നറിയപ്പെടുന്ന തുറമുഖ നഗരം ഏത്?', a: 'കണ്ണൂർ', b: 'കൊച്ചി', c: 'കൊല്ലം', d: 'ആലപ്പുഴ', correct: 'b',
        en: { category: 'History', question: 'Which historic port city is known as the "Queen of the Arabian Sea"?', a: 'Kannur', b: 'Kochi', c: 'Kollam', d: 'Alappuzha' } },
      { category: 'Geography', question: 'ലോകത്തിലെ ഏറ്റവും ആഴമേറിയ തടാകം ഏതാണ്?', a: 'വിക്ടോറിയ', b: 'ബൈക്കൽ', c: 'സുപ്പീരിയർ', d: 'ടാംഗനിക്ക', correct: 'b',
        en: { category: 'Geography', question: 'Which is the deepest lake in the world?', a: 'Lake Victoria', b: 'Lake Baikal', c: 'Lake Superior', d: 'Lake Tanganyika' } },
      { category: 'Technology', question: 'കമ്പ്യൂട്ടറിൽ ഒരു ബൈറ്റിൽ (Byte) എത്ര ബിറ്റുകൾ (bits) ഉണ്ട്?', a: '4', b: '8', c: '16', d: '32', correct: 'b',
        en: { category: 'Technology', question: 'How many bits are in one byte in computing?', a: '4', b: '8', c: '16', d: '32' } },
      { category: 'Film', question: 'ഓസ്കാർ അവാർഡ് നേടിയ "സ്ലംഡോഗ് മില്യണയർ" സിനിമയിൽ സൗണ്ട് മിക്സിംഗിന് പുരസ്കാരം നേടിയ മലയാളി?', a: 'റസൂൽ പൂക്കുട്ടി', b: 'എ.ആർ. റഹ്മാൻ', c: 'ഗുൽസാർ', d: 'ഇളയരാജ', correct: 'a',
        en: { category: 'Film', question: 'Which Keralite sound designer won an Oscar for "Slumdog Millionaire"?', a: 'Resul Pookutty', b: 'A.R. Rahman', c: 'Gulzar', d: 'Ilaiyaraaja' } },
      { category: 'Geography', question: 'ഇന്ത്യയിലെ "ദക്ഷിണേന്ത്യയുടെ എവറസ്റ്റ്" എന്നറിയപ്പെടുന്ന ഏറ്റവും ഉയരമുള്ള കൊടുമുടി ഏത്?', a: 'അഗസ്ത്യാർകൂടം', b: 'ആനമുടി', c: 'ദൊഡ്ഡബെട്ട', d: 'ചെമ്പ്ര കൊടുമുടി', correct: 'b',
        en: { category: 'Geography', question: 'Which is the highest peak in South India?', a: 'Agasthyarkoodam', b: 'Anamudi', c: 'Doddabetta', d: 'Chembra Peak' } },
      { category: 'Science', question: 'വൈദ്യുത പ്രതിരോധം (Electrical Resistance) അളക്കുന്ന SI യൂണിറ്റ് ഏത്?', a: 'വാട്ട്', b: 'ഓം (Ohm)', c: 'ആമ്പിയർ', d: 'ജൂൾ', correct: 'b',
        en: { category: 'Science', question: 'What is the SI unit of electrical resistance?', a: 'Watt', b: 'Ohm', c: 'Ampere', d: 'Joule' } }
    ],

    kn: [
      { category: 'Geography', question: 'ಭೂಮಿಯ ಮೇಲಿನ ಅತ್ಯಂತ ದೊಡ್ಡ ಮಹಾಸಾಗರ ಯಾವುದು?', a: 'ಅಟ್ಲಾಂಟಿಕ್', b: 'ಹಿಂದೂ', c: 'ಪೆಸಿಫಿಕ್', d: 'ಆರ್ಕ್ಟಿಕ್', correct: 'c',
        en: { category: 'Geography', question: 'Which is the largest ocean on Earth?', a: 'Atlantic', b: 'Indian', c: 'Pacific', d: 'Arctic' } },
      { category: 'General Knowledge', question: 'ಒಂದು ಅಧಿಕ ವರ್ಷದಲ್ಲಿ (Leap Year) ಎಷ್ಟು ದಿನಗಳಿರುತ್ತವೆ?', a: '364', b: '365', c: '366', d: '367', correct: 'c',
        en: { category: 'General Knowledge', question: 'How many days are in a leap year?', a: '364', b: '365', c: '366', d: '367' } },
      { category: 'Nature', question: 'ಕರ್ನಾಟಕದ ರಾಜ್ಯ ಪ್ರಾಣಿ ಯಾವುದು?', a: 'ಸಿಂಹ', b: 'ಆನೆ', c: 'ಹುಲಿ', d: 'ಜಿಂಕೆ', correct: 'b',
        en: { category: 'Nature', question: 'Which is the official state animal of Karnataka?', a: 'Lion', b: 'Elephant', c: 'Tiger', d: 'Deer' } },
      { category: 'Sports', question: 'ಒಂದು ಕ್ರಿಕೆಟ್ ತಂಡದಲ್ಲಿ ಮೈದಾನದಲ್ಲಿ ಆಡುವ ಆಟಗಾರರ ಸಂಖ್ಯೆ ಎಷ್ಟು?', a: '9', b: '10', c: '11', d: '12', correct: 'c',
        en: { category: 'Sports', question: 'How many players are on a cricket team?', a: '9', b: '10', c: '11', d: '12' } },
      { category: 'Science', question: 'ಸಾಮಾನ್ಯ ಉಷ್ಣಾಂಶದಲ್ಲಿ ದ್ರವ ರೂಪದಲ್ಲಿರುವ ಲೋಹ ಯಾವುದು?', a: 'ತಾಮ್ರ', b: 'ಪಾದರಸ', c: 'ಕಬ್ಬಿಣ', d: 'ಸತು', correct: 'b',
        en: { category: 'Science', question: 'Which metal stays liquid at room temperature?', a: 'Copper', b: 'Mercury', c: 'Iron', d: 'Zinc' } },
      { category: 'Geography', question: 'ಭಾರತದ "ಸಿಲಿಕಾನ್ ವ್ಯಾಲಿ" ಎಂದು ಯಾವ ನಗರವನ್ನು ಕರೆಯುತ್ತಾರೆ?', a: 'ಹೈದರಾಬಾದ್', b: 'ಬೆಂಗಳೂರು', c: 'ಪುಣೆ', d: 'ಚೆನ್ನೈ', correct: 'b',
        en: { category: 'Geography', question: 'Which city is called the "Silicon Valley of India"?', a: 'Hyderabad', b: 'Bengaluru', c: 'Pune', d: 'Chennai' } },
      { category: 'Astronomy', question: 'ಸೌರಮಂಡಲದ ಅತ್ಯಂತ ದೊಡ್ಡ ಗ್ರಹ ಯಾವುದು?', a: 'ಶನಿ', b: 'ಗುರು', c: 'ನೆಪ್ಚೂನ್', d: 'ಯುರೇನಸ್', correct: 'b',
        en: { category: 'Astronomy', question: 'Which is the largest planet in our solar system?', a: 'Saturn', b: 'Jupiter', c: 'Neptune', d: 'Uranus' } },
      { category: 'History', question: 'ವಿಜಯಪುರದ ಪ್ರಸಿದ್ಧ "ಗೋಲ್ ಗುಂಬಜ್" ಯಾವ ರಾಜವಂಶಕ್ಕೆ ಸೇರಿದ್ದು?', a: 'ಹೊಯ್ಸಳರು', b: 'ಆದಿಲ್ ಶಾಹಿ', c: 'ಚಾಲುಕ್ಯರು', d: 'ಮರಾಠರು', correct: 'b',
        en: { category: 'History', question: 'Which dynasty built the famous Gol Gumbaz in Vijayapura?', a: 'Hoysalas', b: 'Adil Shahi', c: 'Chalukyas', d: 'Marathas' } },
      { category: 'Science', question: 'ಮಾನವ ದೇಹದ ಅತ್ಯಂತ ಉದ್ದವಾದ ಮೂಳೆ ಯಾವುದು?', a: 'ಹ್ಯೂಮರಸ್', b: 'ಫೀಮರ್ (ತೊಡೆ ಮೂಳೆ)', c: 'ಟಿಬಿಯಾ', d: 'ಕಾಲರ್ ಬೋನ್', correct: 'b',
        en: { category: 'Science', question: 'Which is the longest bone in the human body?', a: 'Humerus', b: 'Femur (thighbone)', c: 'Tibia', d: 'Collarbone' } },
      { category: 'Geography', question: 'ಪ್ರಪಂಚದ ಅತ್ಯಂತ ಆಳವಾದ ಸರೋವರ ಯಾವುದು?', a: 'ವಿಕ್ಟೋರಿಯಾ', b: 'ಬೈಕಾಲ್', c: 'ಸುಪೀರಿಯರ್', d: 'ಟಾಂಗನ್ಯಿಕ', correct: 'b',
        en: { category: 'Geography', question: 'Which is the deepest lake in the world?', a: 'Lake Victoria', b: 'Lake Baikal', c: 'Lake Superior', d: 'Lake Tanganyika' } },
      { category: 'Literature', question: '"ಮಲೆಗಳಲ್ಲಿ ಮದುಮಗಳು" ಕಾದಂಬರಿಯನ್ನು ಬರೆದವರು ಯಾರು?', a: 'ಶಿವರಾಮ ಕಾರಂತ', b: 'ಕುವೆಂಪು', c: 'ಎಸ್.ಎಲ್. ಭೈರಪ್ಪ', d: 'ಯು.ಆರ್. ಅನಂತಮೂರ್ತಿ', correct: 'b',
        en: { category: 'Literature', question: 'Who wrote the celebrated Kannada novel "Malegalalli Madumagalu"?', a: 'Shivaram Karanth', b: 'Kuvempu', c: 'S.L. Bhyrappa', d: 'U.R. Ananthamurthy' } },
      { category: 'Technology', question: 'ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲಿ ಒಂದು ಬೈಟ್ (Byte) ಎಂದರೆ ಎಷ್ಟು ಬಿಟ್‌ಗಳು (bits)?', a: '4', b: '8', c: '16', d: '32', correct: 'b',
        en: { category: 'Technology', question: 'How many bits make up one byte in computing?', a: '4', b: '8', c: '16', d: '32' } },
      { category: 'Arts & Music', question: 'ಕರ್ನಾಟಕದ ಕರಾವಳಿಯ ಪ್ರಸಿದ್ಧ ಸಾಂಪ್ರದಾಯಿಕ ನೃತ್ಯ-ನಾಟಕ ಕಲೆ ಯಾವುದು?', a: 'ಕಥಕ್', b: 'ಯಕ್ಷಗಾನ', c: 'ಭರತನಾಟ್ಯ', d: 'ಒಡಿಸ್ಸಿ', correct: 'b',
        en: { category: 'Arts & Music', question: 'Which traditional dance-drama art form is famous in coastal Karnataka?', a: 'Kathak', b: 'Yakshagana', c: 'Bharatanatyam', d: 'Odissi' } },
      { category: 'History', question: 'ಪ್ರಸಿದ್ಧ ಮೈಸೂರು ಅರಮನೆಯನ್ನು ಮರುನಿರ್ಮಾಣ ಮಾಡಿದ ವಾಸ್ತುಶಿಲ್ಪಿ ಯಾರು?', a: 'ಎಡ್ವಿನ್ ಲುಟಿಯೆನ್ಸ್', b: 'ಹೆನ್ರಿ ಇರ್ವಿನ್', c: 'ಚಾರ್ಲ್ಸ್ ಕೊರಿಯಾ', d: 'ಲೆ ಕಾರ್ಬುಸಿಯರ್', correct: 'b',
        en: { category: 'History', question: 'Which British architect designed the rebuilt Mysore Palace?', a: 'Edwin Lutyens', b: 'Henry Irwin', c: 'Charles Correa', d: 'Le Corbusier' } },
      { category: 'Science', question: 'ವಿದ್ಯುತ್ ಪ್ರತಿರೋಧವನ್ನು (Electrical Resistance) ಅಳೆಯುವ SI ಘಟಕ ಯಾವುದು?', a: 'ವಾಟ್', b: 'ಓಮ್ (Ohm)', c: 'ಆಂಪಿಯರ್', d: 'ಜೌಲ್', correct: 'b',
        en: { category: 'Science', question: 'What is the SI unit for measuring electrical resistance?', a: 'Watt', b: 'Ohm', c: 'Ampere', d: 'Joule' } }
    ],

    ta: [
      { category: 'Geography', question: 'பூமியில் உள்ள மிகப்பெரிய பெருங்கடல் எது?', a: 'அட்லாண்டிக்', b: 'இந்திய', c: 'பசிபிக்', d: 'ஆர்டிக்', correct: 'c',
        en: { category: 'Geography', question: 'Which is the largest ocean on Earth?', a: 'Atlantic', b: 'Indian', c: 'Pacific', d: 'Arctic' } },
      { category: 'General Knowledge', question: 'ஒரு லீப் ஆண்டில் மொத்தம் எத்தனை நாட்கள் இருக்கும்?', a: '364', b: '365', c: '366', d: '367', correct: 'c',
        en: { category: 'General Knowledge', question: 'How many days are there in a leap year?', a: '364', b: '365', c: '366', d: '367' } },
      { category: 'Nature', question: 'தேன் உற்பத்தி செய்யும் பூச்சி எது?', a: 'எறும்பு', b: 'தேனீ', c: 'வண்ணத்துப்பூச்சி', d: 'வெட்டுக்கிளி', correct: 'b',
        en: { category: 'Nature', question: 'Which insect produces honey?', a: 'Ant', b: 'Honeybee', c: 'Butterfly', d: 'Grasshopper' } },
      { category: 'Sports', question: 'ஒரு கிரிக்கெட் அணியில் எத்தனை வீரர்கள் களத்தில் விளையாடுவர்?', a: '9', b: '10', c: '11', d: '12', correct: 'c',
        en: { category: 'Sports', question: 'How many players play on a cricket team?', a: '9', b: '10', c: '11', d: '12' } },
      { category: 'Science', question: 'அறை வெப்பநிலையில் திரவ நிலையில் இருக்கும் உலோகம் எது?', a: 'செம்பு', b: 'பாதரசம்', c: 'இரும்பு', d: 'வெள்ளி', correct: 'b',
        en: { category: 'Science', question: 'Which metal stays liquid at room temperature?', a: 'Copper', b: 'Mercury', c: 'Iron', d: 'Silver' } },
      { category: 'Arts & Music', question: 'தமிழ்நாட்டின் பாரம்பரிய செவ்வியல் நடன வடிவம் எது?', a: 'கதக்', b: 'பரதநாட்டியம்', c: 'ஒடிசி', d: 'மணிப்புரி', correct: 'b',
        en: { category: 'Arts & Music', question: 'Which is the traditional classical dance form of Tamil Nadu?', a: 'Kathak', b: 'Bharatanatyam', c: 'Odissi', d: 'Manipuri' } },
      { category: 'Astronomy', question: 'சூரிய குடும்பத்தில் மிகப்பெரிய கோள் எது?', a: 'சனி', b: 'வியாழன்', c: 'நெப்டியூன்', d: 'யுரேனஸ்', correct: 'b',
        en: { category: 'Astronomy', question: 'Which is the largest planet in our solar system?', a: 'Saturn', b: 'Jupiter', c: 'Neptune', d: 'Uranus' } },
      { category: 'History', question: 'மதுரையில் உள்ள உலகப் புகழ்பெற்ற கோவில் எது?', a: 'கபாலீஸ்வரர் கோவில்', b: 'மீனாட்சி அம்மன் கோவில்', c: 'ராமநாதசுவாமி கோவில்', d: 'நடராஜர் கோவில்', correct: 'b',
        en: { category: 'History', question: 'Which world-famous temple stands in the heart of Madurai?', a: 'Kapaleeshwarar Temple', b: 'Meenakshi Amman Temple', c: 'Ramanathaswamy Temple', d: 'Nataraja Temple' } },
      { category: 'Literature', question: 'நவீன தமிழ் கவிஞர் சுப்பிரமணிய பாரதி எங்கு பிறந்தார்?', a: 'தஞ்சாவூர்', b: 'எட்டயபுரம்', c: 'மதுரை', d: 'சேலம்', correct: 'b',
        en: { category: 'Literature', question: 'Where was the renowned Tamil poet Subramania Bharati born?', a: 'Thanjavur', b: 'Ettayapuram', c: 'Madurai', d: 'Salem' } },
      { category: 'Science', question: 'மனித உடலில் உள்ள மிக நீளமான எலும்பு எது?', a: 'ஹியூமரஸ்', b: 'ஃபீமர் (தொடை எலும்பு)', c: 'டிபியா', d: 'காரை எலும்பு', correct: 'b',
        en: { category: 'Science', question: 'Which is the longest bone in the human body?', a: 'Humerus', b: 'Femur (thighbone)', c: 'Tibia', d: 'Collarbone' } },
      { category: 'Geography', question: 'உலகின் மிக ஆழமான ஏரி எது?', a: 'விக்டோரியா', b: 'பைக்கால்', c: 'சுப்பீரியர்', d: 'டாங்கன்யிகா', correct: 'b',
        en: { category: 'Geography', question: 'Which is the deepest lake in the world?', a: 'Lake Victoria', b: 'Lake Baikal', c: 'Lake Superior', d: 'Lake Tanganyika' } },
      { category: 'Technology', question: 'கணினியில் ஒரு பைட் (Byte) என்பது எத்தனை பிட்கள் (bits)?', a: '4', b: '8', c: '16', d: '32', correct: 'b',
        en: { category: 'Technology', question: 'How many bits make up one byte in computing?', a: '4', b: '8', c: '16', d: '32' } },
      { category: 'Film', question: 'இரண்டு ஆஸ்கார் விருதுகளை வென்ற தமிழக இசையமைப்பாளர் யார்?', a: 'இளையராஜா', b: 'ஏ.ஆர். ரஹ்மான்', c: 'அனிருத்', d: 'யுவன் சங்கர் ராஜா', correct: 'b',
        en: { category: 'Film', question: 'Which composer from Tamil Nadu won two Academy Awards in 2009?', a: 'Ilaiyaraaja', b: 'A.R. Rahman', c: 'Anirudh', d: 'Yuvan Shankar Raja' } },
      { category: 'Science', question: 'எண் கணித மேதை ஸ்ரீனிவாச ராமானுஜன் எந்த ஆண்டு பிறந்தார்?', a: '1880', b: '1887', c: '1895', d: '1902', correct: 'b',
        en: { category: 'Science', question: 'In which year was mathematician Srinivasa Ramanujan born?', a: '1880', b: '1887', c: '1895', d: '1902' } },
      { category: 'Science', question: 'மின் தடையை (Electrical Resistance) அளக்கும் SI அலகு எது?', a: 'வாட்', b: 'ஓம் (Ohm)', c: 'ஆம்பியர்', d: 'ஜூல்', correct: 'b',
        en: { category: 'Science', question: 'What is the SI unit of electrical resistance?', a: 'Watt', b: 'Ohm', c: 'Ampere', d: 'Joule' } }
    ],

    bho: [
      { category: 'Geography', question: 'धरती पर सबसे बड़ महासागर कौन ह?', a: 'अटलांटिक', b: 'हिंद', c: 'प्रशांत', d: 'आर्कटिक', correct: 'c',
        en: { category: 'Geography', question: 'Which is the largest ocean on Earth?', a: 'Atlantic', b: 'Indian', c: 'Pacific', d: 'Arctic' } },
      { category: 'General Knowledge', question: 'लीप साल में कुल कतना दिन होला?', a: '364', b: '365', c: '366', d: '367', correct: 'c',
        en: { category: 'General Knowledge', question: 'How many days are there in a leap year?', a: '364', b: '365', c: '366', d: '367' } },
      { category: 'Nature', question: 'कवन कीड़ा फूल से मधु बनावेला?', a: 'चींटी', b: 'मधुमक्खी', c: 'तितली', d: 'टिड्डा', correct: 'b',
        en: { category: 'Nature', question: 'Which insect produces honey from flower nectar?', a: 'Ant', b: 'Honeybee', c: 'Butterfly', d: 'Grasshopper' } },
      { category: 'Sports', question: 'क्रिकेट के एक टीम में कतना खिलाड़ी रहेलें?', a: '9', b: '10', c: '11', d: '12', correct: 'c',
        en: { category: 'Sports', question: 'How many players are on a cricket team?', a: '9', b: '10', c: '11', d: '12' } },
      { category: 'Culture', question: 'छठ पूजा में मुख्य रूप से केकर पूजा कइल जाला?', a: 'सूर्य देव', b: 'चंद्र देव', c: 'इंद्र देव', d: 'वायु देव', correct: 'a',
        en: { category: 'Culture', question: 'Which deity is primarily worshipped during Chhath Puja?', a: 'Lord Surya (Sun God)', b: 'Moon God', c: 'Lord Indra', d: 'Wind God' } },
      { category: 'Science', question: 'कमरा के तापमान पर कौन धातु पानी जइसन तरल रहेला?', a: 'ताँबा', b: 'पारा', c: 'लोहा', d: 'चाँदी', correct: 'b',
        en: { category: 'Science', question: 'Which metal stays liquid at room temperature?', a: 'Copper', b: 'Mercury', c: 'Iron', d: 'Silver' } },
      { category: 'Astronomy', question: 'हमनी के सौरमंडल में सबसे बड़ ग्रह कौन ह?', a: 'शनि', b: 'बृहस्पति', c: 'मंगल', d: 'नेपच्यून', correct: 'b',
        en: { category: 'Astronomy', question: 'Which is the largest planet in our solar system?', a: 'Saturn', b: 'Jupiter', c: 'Mars', d: 'Neptune' } },
      { category: 'History', question: 'आगरा के मशहूर ताजमहल के बनवले रहलें?', a: 'अकबर', b: 'शाहजहाँ', c: 'बाबर', d: 'औरंगजेब', correct: 'b',
        en: { category: 'History', question: 'Who built the famous Taj Mahal in Agra?', a: 'Akbar', b: 'Shah Jahan', c: 'Babur', d: 'Aurangzeb' } },
      { category: 'Geography', question: 'बिहार के बोधगया में महात्मा बुद्ध के कवन पेड़ के नीचे ज्ञान मिलल रहे?', a: 'आम के पेड़', b: 'पीपल (बोधि वृक्ष)', c: 'बरगद', d: 'नीम', correct: 'b',
        en: { category: 'Geography', question: 'Under which tree did Gautama Buddha attain enlightenment in Bodh Gaya?', a: 'Mango tree', b: 'Peepal (Bodhi tree)', c: 'Banyan tree', d: 'Neem tree' } },
      { category: 'Science', question: 'आदमी के शरीर के सबसे लमहर हड्डी कौन ह?', a: 'बांह के हड्डी', b: 'जांघ के हड्डी (फीमर)', c: 'पसली', d: 'रीढ़', correct: 'b',
        en: { category: 'Science', question: 'Which is the longest bone in the human body?', a: 'Arm bone', b: 'Thighbone (Femur)', c: 'Rib', d: 'Spine' } },
      { category: 'Geography', question: 'दुनिया के सबसे गहिर झील कौन ह?', a: 'विक्टोरिया', b: 'बैकाल', c: 'सुपीरियर', d: 'डल', correct: 'b',
        en: { category: 'Geography', question: 'Which is the deepest lake in the world?', a: 'Lake Victoria', b: 'Lake Baikal', c: 'Lake Superior', d: 'Dal Lake' } },
      { category: 'Technology', question: 'कंप्यूटर में एक बाइट (Byte) में कतना बिट (bits) होला?', a: '4', b: '8', c: '16', d: '32', correct: 'b',
        en: { category: 'Technology', question: 'How many bits make up one byte in computing?', a: '4', b: '8', c: '16', d: '32' } },
      { category: 'Literature', question: 'प्रसिद्ध नाटक "बिदेसिया" के रचले रहलें?', a: 'कबीरदास', b: 'भिखारी ठाकुर', c: 'तुलसीदास', d: 'सूरदास', correct: 'b',
        en: { category: 'Literature', question: 'Who wrote the iconic Bhojpuri folk drama "Bidesiya"?', a: 'Kabirdas', b: 'Bhikhari Thakur', c: 'Tulsidas', d: 'Surdas' } },
      { category: 'History', question: 'प्राचीन पाटलिपुत्र के आज के नाम का ह?', a: 'गया', b: 'पटना', c: 'वाराणसी', d: 'बक्सर', correct: 'b',
        en: { category: 'History', question: 'What is the modern name of the ancient city Pataliputra?', a: 'Gaya', b: 'Patna', c: 'Varanasi', d: 'Buxar' } },
      { category: 'Science', question: 'बिजली के प्रतिरोध (Resistance) नापे के SI इकाई का ह?', a: 'वाट', b: 'ओम (Ohm)', c: 'एम्पियर', d: 'जूल', correct: 'b',
        en: { category: 'Science', question: 'What is the SI unit of electrical resistance?', a: 'Watt', b: 'Ohm', c: 'Ampere', d: 'Joule' } }
    ],

    mr: [
      { category: 'Geography', question: 'पृथ्वीवरील सर्वात मोठा महासागर कोणता आहे?', a: 'अटलांटिक', b: 'हिंदी', c: 'पॅसिफिक (प्रशांत)', d: 'आर्क्टिक', correct: 'c',
        en: { category: 'Geography', question: 'Which is the largest ocean on Earth?', a: 'Atlantic', b: 'Indian', c: 'Pacific', d: 'Arctic' } },
      { category: 'General Knowledge', question: 'लीप वर्षात एकूण किती दिवस असतात?', a: '364', b: '365', c: '366', d: '367', correct: 'c',
        en: { category: 'General Knowledge', question: 'How many days are there in a leap year?', a: '364', b: '365', c: '366', d: '367' } },
      { category: 'Nature', question: 'कोणता कीटक मध तयार करतो?', a: 'मुंगी', b: 'मधमाशी', c: 'फुलपाखरू', d: 'नाकतोडा', correct: 'b',
        en: { category: 'Nature', question: 'Which insect makes honey?', a: 'Ant', b: 'Honeybee', c: 'Butterfly', d: 'Grasshopper' } },
      { category: 'Sports', question: 'एका क्रिकेट संघात मैदानावर किती खेळाडू असतात?', a: '9', b: '10', c: '11', d: '12', correct: 'c',
        en: { category: 'Sports', question: 'How many players are on a cricket team?', a: '9', b: '10', c: '11', d: '12' } },
      { category: 'History', question: 'मुंबईतील प्रसिद्ध "गेटवे ऑफ इंडिया" कोणत्या वर्षी पूर्ण झाले?', a: '1911', b: '1924', c: '1935', d: '1947', correct: 'b',
        en: { category: 'History', question: 'In which year was the Gateway of India in Mumbai completed?', a: '1911', b: '1924', c: '1935', d: '1947' } },
      { category: 'Science', question: 'सामान्य तापमानात द्रव अवस्थेत असणारा धातू कोणता?', a: 'तांबे', b: 'पारा', c: 'लोखंड', d: 'चांदी', correct: 'b',
        en: { category: 'Science', question: 'Which metal stays liquid at room temperature?', a: 'Copper', b: 'Mercury', c: 'Iron', d: 'Silver' } },
      { category: 'Astronomy', question: 'सूर्यमालेतील सर्वात मोठा ग्रह कोणता आहे?', a: 'शनि', b: 'गुरू', c: 'नेपच्यून', d: 'युरेनस', correct: 'b',
        en: { category: 'Astronomy', question: 'Which is the largest planet in our solar system?', a: 'Saturn', b: 'Jupiter', c: 'Neptune', d: 'Uranus' } },
      { category: 'Geography', question: 'महाराष्ट्रातील सर्वात उंच शिखर कोणते आहे?', a: 'साल्हेर', b: 'कळसूबाई', c: 'महाबळेश्वर', d: 'हरिश्चंद्रगड', correct: 'b',
        en: { category: 'Geography', question: 'Which is the highest peak in Maharashtra?', a: 'Salher', b: 'Kalsubai', c: 'Mahabaleshwar', d: 'Harishchandragad' } },
      { category: 'Arts & Music', question: 'महाराष्ट्राचा प्रसिद्ध पारंपरिक लोकनृत्य प्रकार कोणता?', a: 'गरबा', b: 'लावणी', c: 'भांगडा', d: 'कथकली', correct: 'b',
        en: { category: 'Arts & Music', question: 'Which is a famous traditional folk dance of Maharashtra?', a: 'Garba', b: 'Lavani', c: 'Bhangra', d: 'Kathakali' } },
      { category: 'Science', question: 'मानवी शरीरातील सर्वात लांब हाड कोणते आहे?', a: 'ह्युमरस', b: 'फिमर (मांडीचे हाड)', c: 'टिबिया', d: 'बरगडी', correct: 'b',
        en: { category: 'Science', question: 'Which is the longest bone in the human body?', a: 'Humerus', b: 'Femur (thighbone)', c: 'Tibia', d: 'Rib' } },
      { category: 'Geography', question: 'जगातील सर्वात खोल सरोवर कोणते आहे?', a: 'व्हिक्टोरिया', b: 'बैकल', c: 'सुपिरियर', d: 'लोणार', correct: 'b',
        en: { category: 'Geography', question: 'Which is the deepest lake in the world?', a: 'Lake Victoria', b: 'Lake Baikal', c: 'Lake Superior', d: 'Lonar Lake' } },
      { category: 'Technology', question: 'संगणकात एका बाईटमध्ये (Byte) किती बिट्स (bits) असतात?', a: '4', b: '8', c: '16', d: '32', correct: 'b',
        en: { category: 'Technology', question: 'How many bits make up one byte in computing?', a: '4', b: '8', c: '16', d: '32' } },
      { category: 'Sports', question: 'ऑलिम्पिकमध्ये वैयक्तिक पदक जिंकणारे पहिले भारतीय खेळाडू (खाशाबा जाधव) कोणत्या खेळातील होते?', a: 'नेमबाजी', b: 'कुस्ती', c: 'हॉकी', d: 'मुष्टीयुद्ध', correct: 'b',
        en: { category: 'Sports', question: 'In which sport did Khashaba Jadhav win India’s first individual Olympic medal?', a: 'Shooting', b: 'Wrestling', c: 'Hockey', d: 'Boxing' } },
      { category: 'Literature', question: 'प्रसिद्ध मराठी कादंबरी "ययाती" चे लेखक कोण आहेत?', a: 'शिवाजी सावंत', b: 'वि.स. खांडेकर', c: 'पु.ल. देशपांडे', d: 'रणजित देसाई', correct: 'b',
        en: { category: 'Literature', question: 'Who wrote the classic Marathi novel "Yayati"?', a: 'Shivaji Sawant', b: 'V.S. Khandekar', c: 'P.L. Deshpande', d: 'Ranjit Desai' } },
      { category: 'Science', question: 'विद्युत रोध (Electrical Resistance) मोजण्याचे SI एकक कोणते?', a: 'वॅट', b: 'ओहम (Ohm)', c: 'अँपियर', d: 'ज्युल', correct: 'b',
        en: { category: 'Science', question: 'What is the SI unit for measuring electrical resistance?', a: 'Watt', b: 'Ohm', c: 'Ampere', d: 'Joule' } }
    ],

    bn: [
      { category: 'Geography', question: 'পৃথিবীর সবচেয়ে বড় মহাসাগর কোনটি?', a: 'আটলান্টিক', b: 'ভারত', c: 'প্রশান্ত', d: 'আর্কটিক', correct: 'c',
        en: { category: 'Geography', question: 'Which is the largest ocean on Earth?', a: 'Atlantic', b: 'Indian', c: 'Pacific', d: 'Arctic' } },
      { category: 'General Knowledge', question: 'একটি অধিবর্ষে (Leap Year) মোট কত দিন থাকে?', a: '৩৬৪', b: '৩৬৫', c: '৩৬৬', d: '৩৬৭', correct: 'c',
        en: { category: 'General Knowledge', question: 'How many days are there in a leap year?', a: '364', b: '365', c: '366', d: '367' } },
      { category: 'Nature', question: 'কোন পতঙ্গ ফুল থেকে মধু তৈরি করে?', a: 'পিঁপড়ে', b: 'মৌমাছি', c: 'প্রজাপতি', d: 'ফড়িং', correct: 'b',
        en: { category: 'Nature', question: 'Which insect produces honey from flowers?', a: 'Ant', b: 'Honeybee', c: 'Butterfly', d: 'Grasshopper' } },
      { category: 'Sports', question: 'একটি ক্রিকেট দলে কতজন খেলোয়াড় মাঠে খেলেন?', a: '৯', b: '১০', c: '১১', d: '১২', correct: 'c',
        en: { category: 'Sports', question: 'How many players play on a cricket team?', a: '9', b: '10', c: '11', d: '12' } },
      { category: 'Geography', question: 'পশ্চিমবঙ্গের রাজধানী শহর কোনটি?', a: 'শিলিগুড়ি', b: 'কলকাতা', c: 'দুর্গাপুর', d: 'হাওড়া', correct: 'b',
        en: { category: 'Geography', question: 'What is the capital city of West Bengal?', a: 'Siliguri', b: 'Kolkata', c: 'Durgapur', d: 'Howrah' } },
      { category: 'Science', question: 'সাধারণ তাপমাত্রায় কোন ধাতু তরল অবস্থায় থাকে?', a: 'তামা', b: 'পারদ', c: 'লোহা', d: 'রুপা', correct: 'b',
        en: { category: 'Science', question: 'Which metal remains liquid at room temperature?', a: 'Copper', b: 'Mercury', c: 'Iron', d: 'Silver' } },
      { category: 'Astronomy', question: 'সৌরজগতের সবচেয়ে বড় গ্রহ কোনটি?', a: 'শনি', b: 'বৃহস্পতি', c: 'মঙ্গল', d: 'নেপচুন', correct: 'b',
        en: { category: 'Astronomy', question: 'Which is the largest planet in our solar system?', a: 'Saturn', b: 'Jupiter', c: 'Mars', d: 'Neptune' } },
      { category: 'Literature', question: '"গীতাঞ্জলি" কাব্যগ্রন্থের জন্য রবীন্দ্রনাথ ঠাকুর কোন সালে নোবেল পুরস্কার পান?', a: '১৯০৫', b: '১৯১৩', c: '১৯২১', d: '১৯৩০', correct: 'b',
        en: { category: 'Literature', question: 'In which year did Rabindranath Tagore win the Nobel Prize for "Gitanjali"?', a: '1905', b: '1913', c: '1921', d: '1930' } },
      { category: 'Nature', question: 'বিশ্বের বৃহত্তম ম্যানগ্রোভ বন কোনটি?', a: 'আমাজন', b: 'সুন্দরবন', c: 'কঙ্গো', d: 'তাইগা', correct: 'b',
        en: { category: 'Nature', question: 'Which is the largest mangrove forest in the world?', a: 'Amazon', b: 'Sundarbans', c: 'Congo', d: 'Taiga' } },
      { category: 'Science', question: 'মানবদেহের সবচেয়ে দীর্ঘ হাড় কোনটি?', a: 'হিউমেরাস', b: 'ফিমার (উরুর হাড়)', c: 'টিবিয়া', d: 'পাঁজর', correct: 'b',
        en: { category: 'Science', question: 'Which is the longest bone in the human body?', a: 'Humerus', b: 'Femur (thighbone)', c: 'Tibia', d: 'Rib' } },
      { category: 'Geography', question: 'বিশ্বের সবচেয়ে গভীর হ্রদ কোনটি?', a: 'ভিক্টোরিয়া', b: 'বৈকাল', c: 'সুপিরিয়র', d: 'টাঙ্গানিকা', correct: 'b',
        en: { category: 'Geography', question: 'Which is the deepest lake in the world?', a: 'Lake Victoria', b: 'Lake Baikal', c: 'Lake Superior', d: 'Lake Tanganyika' } },
      { category: 'Technology', question: 'কম্পিউটারে এক বাইট (Byte) সমান কত বিট (bits)?', a: '৪', b: '৮', c: '১৬', d: '৩২', correct: 'b',
        en: { category: 'Technology', question: 'How many bits make up one byte in computing?', a: '4', b: '8', c: '16', d: '32' } },
      { category: 'Film', question: 'অস্কারজয়ী বিখ্যাত বাঙালি চলচ্চিত্র পরিচালক কে?', a: 'ঋত্বিক ঘটক', b: 'সত্যজিৎ রায়', c: 'মৃণাল সেন', d: 'উত্তম কুমার', correct: 'b',
        en: { category: 'Film', question: 'Who was the legendary Oscar-honored Bengali film director?', a: 'Ritwik Ghatak', b: 'Satyajit Ray', c: 'Mrinal Sen', d: 'Uttam Kumar' } },
      { category: 'History', question: 'কলকাতার ঐতিহাসিক হাওড়া ব্রিজ কোন নদীর ওপর নির্মিত?', a: 'দামোদর', b: 'হুগলি', c: 'তিস্তা', d: 'মহানন্দা', correct: 'b',
        en: { category: 'History', question: 'Over which river is Kolkata’s historic Howrah Bridge built?', a: 'Damodar', b: 'Hooghly', c: 'Teesta', d: 'Mahananda' } },
      { category: 'Science', question: 'বৈদ্যুতিক রোধ (Electrical Resistance) পরিমাপের SI একক কী?', a: 'ওয়াট', b: 'ওহম (Ohm)', c: 'অ্যাম্পিয়ার', d: 'জুল', correct: 'b',
        en: { category: 'Science', question: 'What is the SI unit of electrical resistance?', a: 'Watt', b: 'Ohm', c: 'Ampere', d: 'Joule' } }
    ]
  };

  // Merge external world banks if loaded beforehand
  if (window.WWTBAM_WORLD_BANKS) {
    Object.keys(window.WWTBAM_WORLD_BANKS).forEach(function (k) {
      QUESTION_BANKS[k] = window.WWTBAM_WORLD_BANKS[k];
    });
  }

  window.registerExternalQuestionBanks = function (ext) {
    if (!ext || typeof ext !== 'object') return;
    Object.keys(ext).forEach(function (k) {
      QUESTION_BANKS[k] = ext[k];
    });
  };

  var CATEGORY_TRANSLATIONS = {
    'general knowledge': { te: 'సాధారణ జ్ఞానం', hi: 'सामान्य ज्ञान', ml: 'പൊതുവിജ്ഞാനം', kn: 'ಸಾಮಾನ್ಯ ಜ್ಞಾನ', ta: 'பொது அறிவு', bho: 'सामान्य ज्ञान', mr: 'सामान्य ज्ञान', bn: 'সাধারণ জ্ঞান', gu: 'સામાન્ય જ્ઞાન', pa: 'ਆਮ ਗਿਆਨ', or: 'ସାଧାରଣ ଜ୍ଞାନ', ur: 'عام معلومات', fa: 'اطلاعات عمومی', th: 'ความรู้ทั่วไป', vi: 'Kiến thức chung', id: 'Pengetahuan Umum', tr: 'Genel Kültür', pl: 'Wiedza ogólna', it: 'Cultura Generale', sw: 'Maarifa ya Jumla', es: 'Cultura General', zh: '综合常识', fr: 'Culture Générale', ar: 'معلومات عامة', pt: 'Conhecimentos Gerais', ru: 'Общие знания', ja: '一般常識', de: 'Allgemeinwissen', ko: '일반 상식', af: 'Algemene Kennis', am: 'ጠቅላላ እውቀት', as: 'সাধাৰণ জ্ঞান', cs: 'Obecné znalosti', da: 'Almen viden', nl: 'Algemene kennis', tl: 'Pangkalahatang Kaalaman', fi: 'Yleistieto', el: 'Γενικές Γνώσεις', he: 'ידע כללי', hu: 'Általános műveltség', kk: 'Жалпы білім', ms: 'Pengetahuan Am', ne: 'सामान्य ज्ञान', no: 'Allmennkunnskap', ro: 'Cultură generală', si: 'සාමාන්‍ය දැනීම', sv: 'Allmänbildning', uk: 'Загальні знання', yo: 'Ìmọ̀ Gbogbogbò' },
    'geography':         { te: 'భూగోళశాస్త్రం', hi: 'भूगोल', ml: 'ഭൂമിശാസ്ത്രം', kn: 'ಭೂಗೋಳ', ta: 'புவியியல்', bho: 'भूगोल', mr: 'भूगोल', bn: 'ভূগোল', gu: 'ભૂગોળ', pa: 'ਭੂਗੋਲ', or: 'ଭୂଗୋଳ', ur: 'جغرافیہ', fa: 'جغرافیا', th: 'ภูมิศาสตร์', vi: 'Địa lý', id: 'Geografi', tr: 'Coğrafya', pl: 'Geografia', it: 'Geografia', sw: 'Jiografia', es: 'Geografía', zh: '地理', fr: 'Géographie', ar: 'الجغرافيا', pt: 'Geografia', ru: 'География', ja: '地理', de: 'Geografie', ko: '지리', af: 'Aardrykskunde', am: 'መልክዓ ምድር', as: 'ভূগোল', cs: 'Zeměpis', da: 'Geografi', nl: 'Aardrijkskunde', tl: 'Heograpiya', fi: 'Maantiede', el: 'Γεωγραφία', he: 'גאוגרפיה', hu: 'Földrajz', kk: 'География', ms: 'Geografi', ne: 'भूगोल', no: 'Geografi', ro: 'Geografie', si: 'භූගෝලය', sv: 'Geografi', uk: 'Географія', yo: 'Jọ́ọ́gíráfì' },
    'astronomy':         { te: 'ఖగోళశాస్త్రం', hi: 'खगोल विज्ञान', ml: 'ജ്യോതിശാസ്ത്രം', kn: 'ಖಗೋಳಶಾಸ್ತ್ರ', ta: 'வானியல்', bho: 'खगोल विज्ञान', mr: 'खगोलशास्त्र', bn: 'জ্যোতির্বিজ্ঞান', gu: 'ખગોળશાસ્ત્ર', pa: 'ਖਗੋਲ ਵਿਗਿਆਨ', or: 'ଜ୍ୟୋତିର୍ବିଜ୍ଞାନ', ur: 'فلکیات', fa: 'ستاره‌شناسی', th: 'ดาราศาสตร์', vi: 'Thiên văn học', id: 'Astronomi', tr: 'Astronomi', pl: 'Astronomia', it: 'Astronomia', sw: 'Astronomia', es: 'Astronomía', zh: '天文', fr: 'Astronomie', ar: 'علم الفلك', pt: 'Astronomia', ru: 'Астрономия', ja: '天文', de: 'Astronomie', ko: '천문', af: 'Sterrekunde', am: 'ሥነ ፈለክ', as: 'জ্যোতিৰ্বিজ্ঞান', cs: 'Astronomie', da: 'Astronomi', nl: 'Astronomie', tl: 'Astronomiya', fi: 'Tähtitiede', el: 'Αστρονομία', he: 'אסטרונומיה', hu: 'Csillagászat', kk: 'Астрономия', ms: 'Astronomi', ne: 'खगोल विज्ञान', no: 'Astronomi', ro: 'Astronomie', si: 'තාරකා විද්‍යාව', sv: 'Astronomi', uk: 'Астрономія', yo: 'Ìmọ̀ Ìràwọ̀' },
    'science':           { te: 'విజ్ఞాన శాస్త్రం', hi: 'विज्ञान', ml: 'ശാസ്ത്രം', kn: 'ವಿಜ್ಞಾನ', ta: 'அறிவியல்', bho: 'विज्ञान', mr: 'विज्ञान', bn: 'বিজ্ঞান', gu: 'વિજ્ઞાન', pa: 'ਵਿਗਿਆਨ', or: 'ବିଜ୍ଞାନ', ur: 'سائنس', fa: 'علوم', th: 'วิทยาศาสตร์', vi: 'Khoa học', id: 'Sains', tr: 'Bilim', pl: 'Nauka', it: 'Scienza', sw: 'Sayansi', es: 'Ciencia', zh: '科学', fr: 'Science', ar: 'العلوم', pt: 'Ciência', ru: 'Наука', ja: '科学', de: 'Wissenschaft', ko: '과학', af: 'Wetenskap', am: 'ሳይንስ', as: 'বিজ্ঞান', cs: 'Věda', da: 'Videnskab', nl: 'Wetenschap', tl: 'Agham', fi: 'Tiede', el: 'Επιστήμη', he: 'מדע', hu: 'Tudomány', kk: 'Ғылым', ms: 'Sains', ne: 'विज्ञान', no: 'Vitenskap', ro: 'Știință', si: 'විද්‍යාව', sv: 'Vetenskap', uk: 'Наука', yo: 'Sáyẹ́ǹsì' },
    'history':           { te: 'చరిత్ర', hi: 'इतिहास', ml: 'ചരിത്രം', kn: 'ಇತಿಹಾಸ', ta: 'வரலாறு', bho: 'इतिहास', mr: 'इतिहास', bn: 'ইতিহাস', gu: 'ઇતિહાસ', pa: 'ਇਤਿਹਾਸ', or: 'ଇତିହାସ', ur: 'تاریخ', fa: 'تاریخ', th: 'ประวัติศาสตร์', vi: 'Lịch sử', id: 'Sejarah', tr: 'Tarih', pl: 'Historia', it: 'Storia', sw: 'Historia', es: 'Historia', zh: '历史', fr: 'Histoire', ar: 'التاريخ', pt: 'História', ru: 'История', ja: '歴史', de: 'Geschichte', ko: '역사', af: 'Geskiedenis', am: 'ታሪክ', as: 'ইতিহাস', cs: 'Dějepis', da: 'Historie', nl: 'Geschiedenis', tl: 'Kasaysayan', fi: 'Historia', el: 'Ιστορία', he: 'היסטוריה', hu: 'Történelem', kk: 'Тарих', ms: 'Sejarah', ne: 'इतिहास', no: 'Historie', ro: 'Istorie', si: 'ඉතිහාසය', sv: 'Historia', uk: 'Історія', yo: 'Ìtàn' },
    'literature':        { te: 'సాహిత్యం', hi: 'साहित्य', ml: 'സാഹിത്യം', kn: 'ಸಾహిತ್ಯ', ta: 'இலக்கியம்', bho: 'साहित्य', mr: 'साहित्य', bn: 'সাহিত্য', gu: 'સાહિત્ય', pa: 'ਸਾਹਿਤ', or: 'ସାହିତ୍ୟ', ur: 'ادب', fa: 'ادبیات', th: 'วรรณกรรม', vi: 'Văn học', id: 'Sastra', tr: 'Edebiyat', pl: 'Literatura', it: 'Letteratura', sw: 'Fasihi', es: 'Literatura', zh: '文学', fr: 'Littérature', ar: 'الأدب', pt: 'Literatura', ru: 'Литература', ja: '文学', de: 'Literatur', ko: '문학', af: 'Letterkunde', am: 'ሥነ ጽሑፍ', as: 'সাহিত্য', cs: 'Literatura', da: 'Litteratur', nl: 'Literatuur', tl: 'Panitikan', fi: 'Kirjallisuus', el: 'Λογοτεχνία', he: 'ספרות', hu: 'Irodalom', kk: 'Әдебиет', ms: 'Kesusasteraan', ne: 'साहित्य', no: 'Litteratur', ro: 'Literatură', si: 'සාහිත්‍යය', sv: 'Litteratur', uk: 'Література', yo: 'Lítíréṣọ̀' },
    'sports':            { te: 'క్రీడలు', hi: 'खेल', ml: 'കായികം', kn: 'ಕ್ರೀಡೆ', ta: 'விளையாட்டு', bho: 'खेलकूद', mr: 'क्रीडा', bn: 'খেলাধুলা', gu: 'રમતગમત', pa: 'ਖੇਡਾਂ', or: 'କ୍ରୀଡ଼ା', ur: 'کھیل', fa: 'ورزش', th: 'กีฬา', vi: 'Thể thao', id: 'Olahraga', tr: 'Spor', pl: 'Sport', it: 'Sport', sw: 'Michezo', es: 'Deportes', zh: '体育', fr: 'Sports', ar: 'الرياضة', pt: 'Esportes', ru: 'Спорт', ja: 'スポーツ', de: 'Sport', ko: '스포츠', af: 'Sport', am: 'ስፖርት', as: 'খেল', cs: 'Sport', da: 'Sport', nl: 'Sport', tl: 'Palakasan', fi: 'Urheilu', el: 'Αθλητισμός', he: 'ספורט', hu: 'Sport', kk: 'Спорт', ms: 'Sukan', ne: 'खेलकुद', no: 'Sport', ro: 'Sport', si: 'ක්‍රීඩා', sv: 'Sport', uk: 'Спорт', yo: 'Eré Ìdárayá' },
    'technology':        { te: 'సాంకేతికత', hi: 'प्रौद्योगिकी', ml: 'സാങ്കേതികവിദ്യ', kn: 'ತಂತ್ರಜ್ಞಾನ', ta: 'தொழில்நுட்பம்', bho: 'तकनीक', mr: 'तंत्रज्ञान', bn: 'প্রযুক্তি', gu: 'ટેકનોલોજી', pa: 'ਤਕਨਾਲੋਜੀ', or: 'ପ୍ରଯୁକ୍ତିବିଦ୍ୟା', ur: 'ٹیکنالوجی', fa: 'فناوری', th: 'เทคโนโลยี', vi: 'Công nghệ', id: 'Teknologi', tr: 'Teknoloji', pl: 'Technologia', it: 'Tecnologia', sw: 'Teknolojia', es: 'Tecnología', zh: '科技', fr: 'Technologie', ar: 'التكنولوجيا', pt: 'Tecnologia', ru: 'Технологии', ja: 'テクノロジー', de: 'Technologie', ko: '기술', af: 'Tegnologie', am: 'ቴክኖሎጂ', as: 'প্ৰযুক্তি', cs: 'Technologie', da: 'Teknologi', nl: 'Technologie', tl: 'Teknolohiya', fi: 'Teknologia', el: 'Τεχνολογία', he: 'טכנולוגיה', hu: 'Technológia', kk: 'Технология', ms: 'Teknologi', ne: 'प्रविधि', no: 'Teknologi', ro: 'Tehnologie', si: 'තාක්ෂණය', sv: 'Teknologi', uk: 'Технології', yo: 'Ìmọ̀ Ẹ̀rọ' },
    'arts & music':      { te: 'కళలు & సంగీతం', hi: 'कला और संगीत', ml: 'കലയും സംഗീതവും', kn: 'ಕಲೆ ಮತ್ತು ಸಂಗೀತ', ta: 'கலை & இசை', bho: 'कला आ संगीत', mr: 'कला आणि संगीत', bn: 'শিল্প ও সংগীত', gu: 'કલા અને સંગીત', pa: 'ਕਲਾ ਅਤੇ ਸੰਗੀਤ', or: 'କଳା ଓ ସଙ୍ଗୀତ', ur: 'فنون اور موسیقی', fa: 'هنر و موسیقی', th: 'ศิลปะและดนตรี', vi: 'Nghệ thuật & Âm nhạc', id: 'Seni & Musik', tr: 'Sanat & Müzik', pl: 'Sztuka i muzyka', it: 'Arte e Musica', sw: 'Sanaa na Muziki', es: 'Arte y Música', zh: '艺术与音乐', fr: 'Art et Musique', ar: 'الفن والموسيقى', pt: 'Arte e Música', ru: 'Искусство', ja: '芸術と音楽', de: 'Kunst & Musik', ko: '예술과 음악', af: 'Kuns & Musiek', am: 'ኪነ ጥበብና ሙዚቃ', as: 'কলা আৰু সংগীত', cs: 'Umění a hudba', da: 'Kunst & Musik', nl: 'Kunst & Muziek', tl: 'Sining at Musika', fi: 'Taide ja musiikki', el: 'Τέχνη & Μουσική', he: 'אמנות ומוזיקה', hu: 'Művészet és zene', kk: 'Өнер және музыка', ms: 'Seni & Muzik', ne: 'कला र संगीत', no: 'Kunst og musikk', ro: 'Artă și muzică', si: 'කලාව හා සංගීතය', sv: 'Konst & Musik', uk: 'Мистецтво і музика', yo: 'Iṣẹ́ Ọnà àti Orin' },
    'culture':           { te: 'సంస్కృతి', hi: 'संस्कृति', ml: 'സംസ്കാരം', kn: 'ಸಂಸ್ಕೃತಿ', ta: 'கலாச்சாரம்', bho: 'संस्कृति', mr: 'संस्कृती', bn: 'সংস্কৃতি', gu: 'સંસ્કૃતિ', pa: 'ਸੱਭਿਆਚਾਰ', or: 'ସଂସ୍କୃତି', ur: 'ثقافت', fa: 'فرهنگ', th: 'วัฒนธรรม', vi: 'Văn hóa', id: 'Budaya', tr: 'Kültür', pl: 'Kultura', it: 'Cultura', sw: 'Utamaduni', es: 'Cultura', zh: '文化', fr: 'Culture', ar: 'الثقافة', pt: 'Cultura', ru: 'Культура', ja: '文化', de: 'Kultur', ko: '문화', af: 'Kultuur', am: 'ባህል', as: 'সংস্কৃতি', cs: 'Kultura', da: 'Kultur', nl: 'Cultuur', tl: 'Kultura', fi: 'Kulttuuri', el: 'Πολιτισμός', he: 'תרבות', hu: 'Kultúra', kk: 'Мәдениет', ms: 'Budaya', ne: 'संस्कृति', no: 'Kultur', ro: 'Cultură', si: 'සංස්කෘතිය', sv: 'Kultur', uk: 'Культура', yo: 'Àṣà' },
    'pop culture':       { te: 'పాప్ సంస్కృతి', hi: 'पॉप संस्कृति', ml: 'പോപ്പ് സംസ്കാരം', kn: 'ಪಾಪ್ ಸಂಸ್ಕೃತಿ', ta: 'பாப் கலாச்சாரம்', bho: 'पॉप संस्कृति', mr: 'पॉप संस्कृती', bn: 'পপ সংস্কৃতি', gu: 'પોપ સંસ્કૃતિ', pa: 'ਪੌਪ ਸੱਭਿਆਚਾਰ', or: 'ପପ୍ ସଂସ୍କୃତି', ur: 'پاپ کلچر', fa: 'فرهنگ عامه', th: 'ป๊อปคัลเจอร์', vi: 'Văn hóa đại chúng', id: 'Budaya Pop', tr: 'Popüler Kültür', pl: 'Popkultura', it: 'Cultura Pop', sw: 'Utamaduni wa Kisasa', es: 'Cultura Pop', zh: '流行文化', fr: 'Culture Pop', ar: 'ثقافة البوب', pt: 'Cultura Pop', ru: 'Поп-культура', ja: 'ポップカルチャー', de: 'Popkultur', ko: '대중문화', af: 'Popkultuur', am: 'ፖፕ ባህል', as: 'পপ সংস্কৃতি', cs: 'Popkultura', da: 'Popkultur', nl: 'Popcultuur', tl: 'Kulturang Pop', fi: 'Popkulttuuri', el: 'Ποπ Κουλτούρα', he: 'תרבות פופ', hu: 'Popkultúra', kk: 'Поп-мәдениет', ms: 'Budaya Pop', ne: 'पप संस्कृति', no: 'Popkultur', ro: 'Cultură pop', si: 'පොප් සංස්කෘතිය', sv: 'Popkultur', uk: 'Поп-культура', yo: 'Àṣà Òde Òní' },
    'music':             { te: 'సంగీతం', hi: 'संगीत', ml: 'സംഗീതം', kn: 'ಸಂಗೀತ', ta: 'இசை', bho: 'संगीत', mr: 'संगीत', bn: 'সংগীত', gu: 'સંગીત', pa: 'ਸੰਗੀਤ', or: 'ସଙ୍ଗୀତ', ur: 'موسیقی', fa: 'موسیقی', th: 'ดนตรี', vi: 'Âm nhạc', id: 'Musik', tr: 'Müzik', pl: 'Muzyka', it: 'Musica', sw: 'Muziki', es: 'Música', zh: '音乐', fr: 'Musique', ar: 'الموسيقى', pt: 'Música', ru: 'Музыка', ja: '音楽', de: 'Musik', ko: '음악', af: 'Musiek', am: 'ሙዚቃ', as: 'সংগীত', cs: 'Hudba', da: 'Musik', nl: 'Muziek', tl: 'Musika', fi: 'Musiikki', el: 'Μουσική', he: 'מוזיקה', hu: 'Zene', kk: 'Музыка', ms: 'Muzik', ne: 'संगीत', no: 'Musikk', ro: 'Muzică', si: 'සංගීතය', sv: 'Musik', uk: 'Музика', yo: 'Orin' },
    'film':              { te: 'సినిమా', hi: 'फ़िल्म', ml: 'സിനിമ', kn: 'ಚಿತ್ರರಂಗ', ta: 'திரைப்படம்', bho: 'सिनेमा', mr: 'चित्रपट', bn: 'চলচ্চিত্র', gu: 'સિનેમા', pa: 'ਫ਼ਿਲਮ', or: 'ଚଳଚ୍ଚିତ୍ର', ur: 'فلم', fa: 'سینما', th: 'ภาพยนตร์', vi: 'Điện ảnh', id: 'Film', tr: 'Sinema', pl: 'Film', it: 'Cinema', sw: 'Filamu', es: 'Cine', zh: '电影', fr: 'Cinéma', ar: 'السينما', pt: 'Cinema', ru: 'Кино', ja: '映画', de: 'Film', ko: '영화', af: 'Rolprent', am: 'ፊልም', as: 'চলচ্চিত্ৰ', cs: 'Film', da: 'Film', nl: 'Film', tl: 'Pelikula', fi: 'Elokuva', el: 'Κινηματογράφος', he: 'קולנוע', hu: 'Film', kk: 'Кино', ms: 'Filem', ne: 'चलचित्र', no: 'Film', ro: 'Film', si: 'සිනමාව', sv: 'Film', uk: 'Кіно', yo: 'Sinimá' },
    'nature':            { te: 'ప్రకృతి', hi: 'प्रकृति', ml: 'പ്രകൃതി', kn: 'ಪ್ರಕೃತಿ', ta: 'இயற்கை', bho: 'प्रकृति', mr: 'निसर्ग', bn: 'প্রকৃতি', gu: 'પ્રકૃતિ', pa: 'ਕੁਦਰਤ', or: 'ପ୍ରକୃତି', ur: 'قدرت', fa: 'طبیعت', th: 'ธรรมชาติ', vi: 'Thiên nhiên', id: 'Alam', tr: 'Doğa', pl: 'Przyroda', it: 'Natura', sw: 'Asili', es: 'Naturaleza', zh: '自然', fr: 'Nature', ar: 'الطبيعة', pt: 'Natureza', ru: 'Природа', ja: '自然', de: 'Natur', ko: '자연', af: 'Natuur', am: 'ተፈጥሮ', as: 'প্ৰকৃতি', cs: 'Příroda', da: 'Natur', nl: 'Natuur', tl: 'Kalikasan', fi: 'Luonto', el: 'Φύση', he: 'טבע', hu: 'Természet', kk: 'Табиғат', ms: 'Alam Semula Jadi', ne: 'प्रकृति', no: 'Natur', ro: 'Natură', si: 'සොබාදහම', sv: 'Natur', uk: 'Природа', yo: 'Ìṣẹ̀dá' },
    'mythology':         { te: 'పురాణాలు', hi: 'पुराण', ml: 'പുരാണങ്ങൾ', kn: 'ಪುರಾಣ', ta: 'புராணம்', bho: 'पुराण', mr: 'पुराण', bn: 'পুরাণ', gu: 'પુરાણ', pa: 'ਮਿਥਿਹਾਸ', or: 'ପୁରାଣ', ur: 'اساطیر', fa: 'اساطیر', th: 'ตำนาน', vi: 'Thần thoại', id: 'Mitologi', tr: 'Mitoloji', pl: 'Mitologia', it: 'Mitologia', sw: 'Hadithi za Kale', es: 'Mitología', zh: '神话', fr: 'Mythologie', ar: 'الأساطير', pt: 'Mitologia', ru: 'Мифология', ja: '神話', de: 'Mythologie', ko: '신화', af: 'Mitologie', am: 'አፈ ታሪክ', as: 'পুৰাণ', cs: 'Mytologie', da: 'Mytologi', nl: 'Mythologie', tl: 'Mitolohiya', fi: 'Mytologia', el: 'Μυθολογία', he: 'מיתולוגיה', hu: 'Mitológia', kk: 'Мифология', ms: 'Mitologi', ne: 'पौराणिक कथा', no: 'Mytologi', ro: 'Mitologie', si: 'මිථ්‍යා කථා', sv: 'Mytologi', uk: 'Міфологія', yo: 'Ìtàn Àtẹnudẹ́nu' },
    'mathematics':       { te: 'గణితం', hi: 'गणित', ml: 'ഗണിതം', kn: 'ಗಣಿತ', ta: 'கணிதம்', bho: 'गणित', mr: 'गणित', bn: 'গণিত', gu: 'ગણિત', pa: 'ਗਣਿਤ', or: 'ଗଣିତ', ur: 'ریاضی', fa: 'ریاضیات', th: 'คณิตศาสตร์', vi: 'Toán học', id: 'Matematika', tr: 'Matematik', pl: 'Matematyka', it: 'Matematica', sw: 'Hisabati', es: 'Matemáticas', zh: '数学', fr: 'Mathématiques', ar: 'الرياضيات', pt: 'Matemática', ru: 'Математика', ja: '数学', de: 'Mathematik', ko: '수학', af: 'Wiskunde', am: 'ሒሳብ', as: 'গণিত', cs: 'Matematika', da: 'Matematik', nl: 'Wiskunde', tl: 'Matematika', fi: 'Matematiikka', el: 'Μαθηματικά', he: 'מתמטיקה', hu: 'Matematika', kk: 'Математика', ms: 'Matematik', ne: 'गणित', no: 'Matematikk', ro: 'Matematică', si: 'ගණිතය', sv: 'Matematik', uk: 'Математика', yo: 'Ìṣirò' }
  };

  // In-place live translation state (never touches timer or alignment)
  var __activeQuestionSource = null;
  var __liveTranslationCache = {};
  var __liveTranslateSeq = 0;

  function stripTagsClean(val) {
    return String(val || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function detectTextScriptLang(text, fallbackCode) {
    var s = String(text || '');
    if (/[\u0C00-\u0C7F]/.test(s)) return 'te';
    if (/[\u0D00-\u0D7F]/.test(s)) return 'ml';
    if (/[\u0C80-\u0CFF]/.test(s)) return 'kn';
    if (/[\u0B80-\u0BFF]/.test(s)) return 'ta';
    if (/[\u0B00-\u0B7F]/.test(s)) return 'or';
    if (/[\u0A80-\u0AFF]/.test(s)) return 'gu';
    if (/[\u0A00-\u0A7F]/.test(s)) return 'pa';
    if (/[\u0D80-\u0DFF]/.test(s)) return 'si';
    if (/[\u0980-\u09FF]/.test(s)) return (fallbackCode === 'as' ? 'as' : 'bn');
    if (/[\u0E00-\u0E7F]/.test(s)) return 'th';
    if (/[\u1200-\u137F]/.test(s)) return 'am';
    if (/[\u0590-\u05FF]/.test(s)) return 'he';
    if (/[\u0370-\u03FF]/.test(s)) return 'el';
    if (/[\u0600-\u06FF]/.test(s)) {
      if (fallbackCode === 'ur' || fallbackCode === 'fa' || fallbackCode === 'ar') return fallbackCode;
      if (/[\u0679\u0688\u0691\u06BA\u06D2\u06BE]/.test(s)) return 'ur';
      if (/[\u067E\u0686\u0698\u06AF\u06CC\u06A9]/.test(s)) return 'fa';
      return 'ar';
    }
    if (/[\u3040-\u30FF]/.test(s)) return 'ja';
    if (/[\uAC00-\uD7AF\u1100-\u11FF]/.test(s)) return 'ko';
    if (/[\u4E00-\u9FFF]/.test(s)) return (fallbackCode === 'ja' ? 'ja' : 'zh');
    if (/[\u0400-\u04FF]/.test(s)) {
      if (fallbackCode === 'uk' || fallbackCode === 'kk' || fallbackCode === 'ru') return fallbackCode;
      if (/[\u0404\u0406\u0407\u0490\u0454\u0456\u0457\u0491]/.test(s)) return 'uk';
      if (/[\u04D8\u04D9\u04E8\u04E9\u04B0\u04B1\u04A2\u04A3\u0492\u0493\u049A\u049B\u04AE\u04AF\u04BA\u04BB]/.test(s)) return 'kk';
      return 'ru';
    }
    if (/[\u0900-\u097F]/.test(s)) {
      return (fallbackCode === 'hi' || fallbackCode === 'bho' || fallbackCode === 'mr' || fallbackCode === 'ne') ? fallbackCode : 'hi';
    }
    return fallbackCode && !isNonLatinLang(fallbackCode) ? fallbackCode : 'en';
  }

  function isNonLatinLang(code) {
    return ['te', 'hi', 'ml', 'kn', 'ta', 'bho', 'mr', 'ne', 'bn', 'as', 'gu', 'pa', 'or', 'si', 'zh', 'ar', 'fa', 'ur', 'he', 'el', 'am', 'th', 'ru', 'uk', 'kk', 'ja', 'ko'].indexOf(code) !== -1;
  }

  function shuffleArray(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function translateCategoryInstant(rawCat, targetCode) {
    var clean = stripTagsClean(rawCat);
    if (!clean) return clean;
    if (targetCode === 'en') {
      var lower = clean.toLowerCase();
      for (var enKey in CATEGORY_TRANSLATIONS) {
        if (!Object.prototype.hasOwnProperty.call(CATEGORY_TRANSLATIONS, enKey)) continue;
        var row = CATEGORY_TRANSLATIONS[enKey];
        for (var lc in row) {
          if (Object.prototype.hasOwnProperty.call(row, lc) && String(row[lc]).trim().toLowerCase() === lower) {
            return enKey.replace(/\b\w/g, function (m) { return m.toUpperCase(); });
          }
        }
      }
      return clean;
    }
    var dictRow = CATEGORY_TRANSLATIONS[clean.toLowerCase()];
    if (dictRow && dictRow[targetCode]) return dictRow[targetCode];
    return clean;
  }

  function lookupCuratedPair(src) {
    if (!src || !src.question) return null;
    var qNorm = stripTagsClean(src.question);
    var srcOptions = [
      stripTagsClean(src.a),
      stripTagsClean(src.b),
      stripTagsClean(src.c),
      stripTagsClean(src.d)
    ];
    for (var langCode in QUESTION_BANKS) {
      if (!Object.prototype.hasOwnProperty.call(QUESTION_BANKS, langCode)) continue;
      var bank = QUESTION_BANKS[langCode];
      for (var i = 0; i < bank.length; i++) {
        var entry = bank[i];
        if (!entry || !entry.en) continue;
        if (stripTagsClean(entry.question) === qNorm) {
          var nativeMap = {};
          nativeMap[stripTagsClean(entry.a)] = entry.en.a;
          nativeMap[stripTagsClean(entry.b)] = entry.en.b;
          nativeMap[stripTagsClean(entry.c)] = entry.en.c;
          nativeMap[stripTagsClean(entry.d)] = entry.en.d;
          if (srcOptions.every(function (opt) { return Object.prototype.hasOwnProperty.call(nativeMap, opt); })) {
            return {
              langCode: langCode,
              native: {
                question: qNorm,
                a: srcOptions[0],
                b: srcOptions[1],
                c: srcOptions[2],
                d: srcOptions[3],
                category: translateCategoryInstant(entry.category, langCode)
              },
              en: {
                question: entry.en.question,
                a: nativeMap[srcOptions[0]],
                b: nativeMap[srcOptions[1]],
                c: nativeMap[srcOptions[2]],
                d: nativeMap[srcOptions[3]],
                category: entry.en.category
              }
            };
          }
        }
      }
    }
    return null;
  }

  function cloneAndShuffleOptions(item, langCode) {
    var letters = ['a', 'b', 'c', 'd'];
    var corr = String(item.correct || 'a').toLowerCase();
    var paired = shuffleArray([
      { text: item.a, enText: item.en ? item.en.a : '', isCorrect: corr === 'a' },
      { text: item.b, enText: item.en ? item.en.b : '', isCorrect: corr === 'b' },
      { text: item.c, enText: item.en ? item.en.c : '', isCorrect: corr === 'c' },
      { text: item.d, enText: item.en ? item.en.d : '', isCorrect: corr === 'd' }
    ]);
    var out = {
      category: item.category || 'General Knowledge',
      question: item.question,
      a: paired[0].text,
      b: paired[1].text,
      c: paired[2].text,
      d: paired[3].text,
      correct: 'a',
      explanation: ''
    };
    for (var i = 0; i < paired.length; i++) {
      if (paired[i].isCorrect) {
        out.correct = letters[i];
        break;
      }
    }
    if (langCode && item.en && item.en.question) {
      var key = [
        stripTagsClean(out.question),
        stripTagsClean(out.a),
        stripTagsClean(out.b),
        stripTagsClean(out.c),
        stripTagsClean(out.d)
      ].join('||');
      if (!__liveTranslationCache[key]) __liveTranslationCache[key] = {};
      __liveTranslationCache[key][langCode] = {
        question: stripTagsClean(out.question),
        a: stripTagsClean(out.a),
        b: stripTagsClean(out.b),
        c: stripTagsClean(out.c),
        d: stripTagsClean(out.d),
        category: translateCategoryInstant(out.category, langCode)
      };
      __liveTranslationCache[key].en = {
        question: stripTagsClean(item.en.question),
        a: stripTagsClean(paired[0].enText),
        b: stripTagsClean(paired[1].enText),
        c: stripTagsClean(paired[2].enText),
        d: stripTagsClean(paired[3].enText),
        category: stripTagsClean(item.en.category || out.category)
      };
    }
    return out;
  }

  function getLanguageMeta(code) {
    var target = String(code || 'en').toLowerCase();
    for (var i = 0; i < LANGUAGES.length; i++) {
      if (LANGUAGES[i].code === target) return LANGUAGES[i];
    }
    for (var j = 0; j < LANGUAGES.length; j++) {
      if (LANGUAGES[j].code === 'en') return LANGUAGES[j];
    }
    return LANGUAGES[0];
  }

  function readPreferredNonEnglishLanguage() {
    try {
      var saved = window.localStorage && window.localStorage.getItem(PREFERRED_KEY);
      if (saved && saved !== 'en' && getLanguageMeta(saved).code === saved) return saved;
    } catch (e) {}
    return 'hi';
  }

  function writePreferredNonEnglishLanguage(code) {
    if (!code || code === 'en') return;
    try {
      if (window.localStorage) window.localStorage.setItem(PREFERRED_KEY, code);
    } catch (e) {}
  }

  function readStoredLanguage() {
    try {
      var saved = window.localStorage && window.localStorage.getItem(STORAGE_KEY);
      if (saved && getLanguageMeta(saved).code === saved) return saved;
    } catch (e) {}
    return 'en';
  }

  function writeStoredLanguage(code) {
    try {
      if (window.localStorage) window.localStorage.setItem(STORAGE_KEY, code);
    } catch (e) {}
  }

  function getPreGameSelectedLanguage() {
    if (window.GameVariables && window.GameVariables._preGameSelectedLang) {
      return window.GameVariables._preGameSelectedLang;
    }
    return readStoredLanguage();
  }

  function getTogglePairNonEnglishLanguage() {
    var preGame = getPreGameSelectedLanguage();
    if (preGame && preGame !== 'en' && getLanguageMeta(preGame).code === preGame) {
      return preGame;
    }
    return readPreferredNonEnglishLanguage();
  }

  function isOverlayCurrentlyVisible() {
    var overlay = document.getElementById('stageWelcomeOverlay');
    return !!(overlay && overlay.style.display !== 'none' && window.getComputedStyle(overlay).display !== 'none');
  }

  function getCurrencyConfig(code) {
    var c = String(code || (window.GameVariables && window.GameVariables.SelectedLanguage) || readStoredLanguage() || 'en').toLowerCase();
    return CURRENCY_CONFIG[c] || CURRENCY_CONFIG.en;
  }

  function formatMoneyForLanguage(amount, code, opts) {
    opts = opts || {};
    var cfg = getCurrencyConfig(code);
    var num = Math.max(0, Math.floor(Number(amount) || 0));
    if (opts.allowTopLabel && num >= 1000000) {
      return opts.compact ? cfg.shortMillion : cfg.millionText;
    }
    if (opts.compact) {
      var body = '';
      if (num >= 1000000) {
        return cfg.shortMillion;
      } else if (num >= 1000) {
        var kVal = num / 1000;
        body = (num % 1000 === 0 ? String(kVal) : kVal.toFixed(1).replace(/\.0$/, '')) + 'K';
      } else {
        body = String(num);
      }
      return cfg.prefix + body + cfg.suffix;
    }
    var formatted = '';
    try {
      formatted = new Intl.NumberFormat(cfg.locale || 'en-US', {
        style: 'decimal',
        numberingSystem: 'latn',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      }).format(num);
    } catch (e) {
      formatted = String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
    return cfg.prefix + formatted + cfg.suffix;
  }

  function applyCurrencyToGameVariables(code) {
    var cfg = getCurrencyConfig(code);
    var gv = window.GameVariables;
    if (gv) {
      gv.LocaleCode = cfg.locale;
      gv.FormatOptions = {
        style: 'decimal',
        numberingSystem: 'latn',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      };
      gv.NumberPrefix = cfg.prefix;
      gv.NumberSuffix = cfg.suffix;
      gv.ReplaceCharacterBefore = cfg.symbol;
      gv.ReplaceCharacterAfter = cfg.symbol;
      var topArr = ['One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen', cfg.millionText];
      if (!gv.IsTenQuestionFormat) {
        gv.TopPrizeText = topArr.slice();
        gv.TopPrizeLevelStrapText = topArr.slice();
      } else {
        var tenArr = ['One','Two','Three','Four','Five','Six','Seven','Eight','Nine', cfg.millionText];
        gv.TopPrizeText = tenArr.slice();
        gv.TopPrizeLevelStrapText = tenArr.slice();
      }
      gv.TopPrizeText[gv.TopPrizeText.length - 1] = cfg.millionText;
      gv.TopPrizeLevelStrapText[gv.TopPrizeLevelStrapText.length - 1] = cfg.millionText;
    }

    // Update Home / Roster / Topbar currency labels
    var noTimerBtn = document.getElementById('homeNoTimerBtn');
    if (noTimerBtn) noTimerBtn.textContent = 'No Timer Mode (' + cfg.rangeText + ')';
    var shuffleMeta = document.getElementById('homeShuffleMeta');
    if (shuffleMeta) shuffleMeta.innerHTML = '14 Questions &middot; Hidden Prizes &middot; ' + cfg.shortMillion + ' Finale';

    // Update all soundboard prize badges cleanly (preserving each row's original range/value)
    var bedPrizes = document.querySelectorAll('.bed-prize');
    for (var bp = 0; bp < bedPrizes.length; bp++) {
      var bpEl = bedPrizes[bp];
      var origPrize = bpEl.getAttribute('data-orig-prize');
      if (!origPrize) {
        origPrize = (bpEl.textContent || '').trim();
        bpEl.setAttribute('data-orig-prize', origPrize);
      }
      if (/^(?:\$|Pts\s*)1\s*MILLION$/i.test(origPrize)) {
        bpEl.textContent = cfg.millionText;
      } else {
        bpEl.textContent = origPrize
          .replace(/Pts\s*([0-9,]+)\s*[–-]\s*([0-9,]+)/gi, function (_, a, b) {
            var nA = parseInt(String(a).replace(/,/g, ''), 10);
            var nB = parseInt(String(b).replace(/,/g, ''), 10);
            return cfg.prefix + (isNaN(nA) ? a : formatMoneyForLanguage(nA, code).replace(cfg.prefix, '')) + '–' + (isNaN(nB) ? b : formatMoneyForLanguage(nB, code).replace(cfg.prefix, ''));
          })
          .replace(/(?:\$|Pts\s*)([0-9,]+)/gi, function (_, rawNum) {
            var n = parseInt(String(rawNum).replace(/,/g, ''), 10);
            return isNaN(n) ? (cfg.prefix + rawNum + cfg.suffix) : formatMoneyForLanguage(n, code);
          });
      }
    }

    var tourneyNext = document.getElementById('tourneyStageNextBtn');
    if (tourneyNext && /Finale/i.test(tourneyNext.textContent || '')) {
      tourneyNext.textContent = 'Enter ' + cfg.shortMillion + ' Finale →';
    }

    var zeroStr = formatMoneyForLanguage(0, code);
    var isZeroLike = function (txt) {
      var cleaned = String(txt || '').replace(/[^\d]/g, '');
      return cleaned === '0';
    };
    var tpmWon = document.querySelector('.totalPrizeMoneyWonDiv');
    if (tpmWon && isZeroLike(tpmWon.textContent)) tpmWon.textContent = zeroStr;
    var winP = document.querySelector('.winningsP');
    if (winP && isZeroLike(winP.textContent)) winP.textContent = zeroStr;
    var soloPrize = document.getElementById('soloEndPrizeValue');
    if (soloPrize && isZeroLike(soloPrize.textContent)) soloPrize.textContent = zeroStr;
    var soloBonus = document.getElementById('soloEndBonusStat');
    if (soloBonus && isZeroLike(soloBonus.textContent)) soloBonus.textContent = zeroStr;
    var shuffleSumPrize = document.getElementById('shuffleSumPrize');
    if (shuffleSumPrize && isZeroLike(shuffleSumPrize.textContent)) shuffleSumPrize.textContent = zeroStr;
    var careerBest = document.getElementById('careerStatBest');
    if (careerBest && isZeroLike(careerBest.textContent)) careerBest.textContent = zeroStr;

    // Refresh live Money Tree / Level Strap when in Classic Solo mode
    var inShuffle = !!(window.ShuffleEngine && window.ShuffleEngine.isActive);
    var inTourney = !!(window.TournamentEngine && window.TournamentEngine.isActive);
    var inRapid = !!(window.RapidFireEngine && window.RapidFireEngine.isActive);
    if (!inShuffle) {
      var shBank = document.getElementById('shuffleBannerBankText');
      if (shBank) shBank.textContent = 'BANK: ' + zeroStr;
      var shWalk = document.getElementById('shuffleBtnWalkAway');
      if (shWalk) shWalk.textContent = 'Walk Away (50%: ' + zeroStr + ')';
      var shSafe = document.getElementById('shuffleHudSafetyNote');
      if (shSafe) shSafe.textContent = 'Wrong: ' + formatMoneyForLanguage(1000, code, { compact: true }) + ' · Walk: 50%';
      var shHdr = document.getElementById('shuffleTreeHeaderBanner');
      if (shHdr) shHdr.textContent = 'SHUFFLE FORMAT · BANK: ' + zeroStr;
    }
    if (!inShuffle && !inTourney && !inRapid && gv) {
      if (typeof window.renderMoneyTreeTable === 'function') {
        try {
          window.renderMoneyTreeTable();
          if (typeof window.setLevelOnMoneyTree === 'function' && gv.QuestionLevel) {
            window.setLevelOnMoneyTree(Math.max(Number(gv.QuestionLevel) || 1, (Number(gv.LastWonQuestionLevel) || 0) + 1));
          }
        } catch (e) {}
      }
      var levelIdx = Math.max(0, (Number(gv.QuestionLevel) || 1) - 1);
      var amtArr = Array.isArray(gv.PrizeAmounts) ? gv.PrizeAmounts : [];
      if (amtArr[levelIdx] !== undefined) {
        var lvlEl = document.querySelector('.currentLevelStrapAmountDiv');
        if (lvlEl) {
          lvlEl.textContent = formatMoneyForLanguage(amtArr[levelIdx], code, { allowTopLabel: gv.UseTopPrizeLevelStrapText && (gv.QuestionLevel >= gv.TopPrizeLevelStrapQuestionNumber) });
        }
      }
    } else if (inShuffle && typeof window.ShuffleEngine.refreshCurrencyUI === 'function') {
      try { window.ShuffleEngine.refreshCurrencyUI(); } catch (e) {}
    }
    if (typeof window.refreshLocalCareerDisplay === 'function') {
      try { window.refreshLocalCareerDisplay(); } catch (e) {}
    }
    return cfg;
  }

  function populateLanguageSelect(selectEl, filterText) {
    if (!selectEl) return;
    var q = (typeof filterText === 'string' ? filterText : __langSearchQuery || '').trim().toLowerCase();
    var prevVal = selectEl.value || getPreGameSelectedLanguage();
    var matches = [];
    for (var i = 0; i < LANGUAGES.length; i++) {
      var lang = LANGUAGES[i];
      if (!q || lang.name.toLowerCase().indexOf(q) !== -1 || lang.native.toLowerCase().indexOf(q) !== -1 || lang.code.toLowerCase().indexOf(q) !== -1) {
        matches.push(lang);
      }
    }
    selectEl.innerHTML = '';
    if (matches.length === 0) {
      var emptyOpt = document.createElement('option');
      emptyOpt.value = '';
      emptyOpt.disabled = true;
      emptyOpt.textContent = 'No languages found';
      selectEl.appendChild(emptyOpt);
      return;
    }
    for (var m = 0; m < matches.length; m++) {
      var item = matches[m];
      var opt = document.createElement('option');
      opt.value = item.code;
      opt.textContent = item.code === 'en'
        ? 'English'
        : (item.name + ' — ' + item.native);
      selectEl.appendChild(opt);
    }
    var hasPrev = matches.some(function (x) { return x.code === prevVal; });
    selectEl.value = hasPrev ? prevVal : matches[0].code;
  }

  function applyDomLanguageAttributes(code) {
    var meta = getLanguageMeta(code);
    try {
      document.documentElement.setAttribute('data-game-lang', meta.code);
      document.documentElement.setAttribute('data-is-indic', meta.isIndic ? 'true' : 'false');
      document.documentElement.setAttribute('data-is-rtl', meta.isRtl ? 'true' : 'false');
      if (document.body) {
        document.body.setAttribute('data-game-lang', meta.code);
        document.body.setAttribute('data-is-indic', meta.isIndic ? 'true' : 'false');
        document.body.setAttribute('data-is-rtl', meta.isRtl ? 'true' : 'false');
      }
      var stage = document.querySelector('.stageContainerDiv');
      if (stage) {
        stage.setAttribute('lang', meta.code);
        stage.setAttribute('data-game-lang', meta.code);
        stage.setAttribute('data-is-indic', meta.isIndic ? 'true' : 'false');
        stage.setAttribute('data-is-rtl', meta.isRtl ? 'true' : 'false');
      }
    } catch (e) {}
  }

  function syncLanguageUI(code) {
    var meta = getLanguageMeta(code);
    var preGameCode = getPreGameSelectedLanguage();
    var pairMeta = getLanguageMeta(getTogglePairNonEnglishLanguage());
    var specCfg = getCurrencyConfig(preGameCode);
    applyDomLanguageAttributes(meta.code);

    var homeSel = document.getElementById('homeLangSelect');
    if (homeSel) {
      populateLanguageSelect(homeSel, __langSearchQuery);
      if (!__langSearchQuery && homeSel.value !== preGameCode) homeSel.value = preGameCode;
    }

    var deckSel = document.getElementById('deckLangSelect');
    if (deckSel) {
      populateLanguageSelect(deckSel, __langSearchQuery);
      if (!__langSearchQuery && deckSel.value !== preGameCode) deckSel.value = preGameCode;
    }

    var specsEl = document.getElementById('homeClassicSpecs');
    if (specsEl) {
      var specMeta = getLanguageMeta(preGameCode);
      if (specMeta.code !== 'en') {
        specsEl.innerHTML = '<span>15 Questions (' + specMeta.native + ')</span><span class="home-spec-sep" aria-hidden="true">&middot;</span><span>4 Lifelines</span><span class="home-spec-sep" aria-hidden="true">&middot;</span><span>' + specCfg.topPrizeSpec + ' Top Prize</span>';
      } else {
        specsEl.innerHTML = '<span>15 Questions</span><span class="home-spec-sep" aria-hidden="true">&middot;</span><span>4 Lifelines</span><span class="home-spec-sep" aria-hidden="true">&middot;</span><span>Pts 1,000,000 Top Prize</span>';
      }
    }

    var topLangBadge = document.getElementById('topbarLangIndicator');
    if (topLangBadge) {
      topLangBadge.textContent = meta.code === 'en' ? 'EN [K]' : (meta.native + ' [K]');
      topLangBadge.title = meta.code === 'en'
        ? ('Press K to switch to ' + pairMeta.native + ' (' + pairMeta.name + ')')
        : 'Press K to switch to English';
    }

    var deckActiveLbl = document.getElementById('deckLangActiveHint');
    if (deckActiveLbl) {
      deckActiveLbl.textContent = meta.code === 'en'
        ? ('Showing: English · K ⇄ ' + pairMeta.name)
        : ('Showing: ' + meta.name + ' · K ⇄ English');
    }

    var descEl = document.getElementById('homeClassicDesc');
    if (descEl) {
      var dMeta = getLanguageMeta(preGameCode);
      descEl.textContent = dMeta.code !== 'en'
        ? 'Play 15 fresh progressive trivia questions in ' + dMeta.name + ' (' + dMeta.native + ') with Pts prizes and all four lifelines.'
        : 'Climb the fifteen-step ladder with Ask the Audience, 50:50, Phone a Friend, and Switch the Question.';
    }

    applyCurrencyToGameVariables(meta.code);
  }

  function applyCategoryText(catText, langCode) {
    var catEl = document.querySelector('.currentCategoryStrapTextDiv');
    if (!catEl || !catText) return;
    var clean = stripTagsClean(catText);
    var nonLatin = isNonLatinLang(langCode || window.getGameLanguage());
    catEl.textContent = nonLatin ? clean : clean.toUpperCase();
  }

  function readDomQuestionSource() {
    var qEl = document.querySelector('.questionStrapDiv .questionTd');
    var aEl = document.querySelector('#answerA .answerP');
    var bEl = document.querySelector('#answerB .answerP');
    var cEl = document.querySelector('#answerC .answerP');
    var dEl = document.querySelector('#answerD .answerP');
    var catEl = document.querySelector('.currentCategoryStrapTextDiv');
    if (!qEl || !aEl || !bEl || !cEl || !dEl) return null;
    var q = stripTagsClean(qEl.innerHTML);
    var a = stripTagsClean(aEl.innerHTML);
    var b = stripTagsClean(bEl.innerHTML);
    var c = stripTagsClean(cEl.innerHTML);
    var d = stripTagsClean(dEl.innerHTML);
    var cat = catEl ? stripTagsClean(catEl.textContent) : '';
    if (!q || !a || !b || !c || !d) return null;
    var guessedLang = detectTextScriptLang(q, getTogglePairNonEnglishLanguage());
    return { question: q, a: a, b: b, c: c, d: d, category: cat, sourceLang: guessedLang };
  }

  function buildSourceKey(src) {
    return [src.question, src.a, src.b, src.c, src.d].join('||');
  }

  function writeLozengeTextsOnly(item, langCode) {
    if (!item) return;
    var code = langCode || window.getGameLanguage();
    var qEl = document.querySelector('.questionStrapDiv .questionTd');
    var aEl = document.querySelector('#answerA .answerP');
    var bEl = document.querySelector('#answerB .answerP');
    var cEl = document.querySelector('#answerC .answerP');
    var dEl = document.querySelector('#answerD .answerP');
    if (qEl) qEl.textContent = item.question;
    if (aEl) aEl.textContent = item.a;
    if (bEl) bEl.textContent = item.b;
    if (cEl) cEl.textContent = item.c;
    if (dEl) dEl.textContent = item.d;
    if (item.category) {
      applyCategoryText(item.category, code);
    }
    if (window.GameVariables) {
      window.GameVariables.SelectedLanguage = code;
    }
    syncLanguageUI(code);
    if (typeof window.fitLozengeTextForLanguage === 'function') {
      window.fitLozengeTextForLanguage();
    }
  }

  function matchesSourceCache(src, dom) {
    if (!src || !dom || !__liveTranslationCache[src.key]) return false;
    var entries = __liveTranslationCache[src.key];
    for (var k in entries) {
      if (Object.prototype.hasOwnProperty.call(entries, k)) {
        var e = entries[k];
        if (e && e.question === dom.question && e.a === dom.a && e.b === dom.b && e.c === dom.c && e.d === dom.d) {
          return true;
        }
      }
    }
    return false;
  }

  window.WWTBAM_LANGUAGES = LANGUAGES;
  window.WWTBAM_CURRENCIES = CURRENCY_CONFIG;
  window.getCurrencyConfig = getCurrencyConfig;
  window.formatMoneyForLanguage = formatMoneyForLanguage;
  window.applyCurrencyToGameVariables = applyCurrencyToGameVariables;

  window.filterLanguageDropdown = function (query, source) {
    __langSearchQuery = String(query || '');
    var homeInput = document.getElementById('homeLangSearch');
    var deckInput = document.getElementById('deckLangSearch');
    if (source !== 'home' && homeInput && homeInput.value !== __langSearchQuery) {
      homeInput.value = __langSearchQuery;
    }
    if (source !== 'deck' && deckInput && deckInput.value !== __langSearchQuery) {
      deckInput.value = __langSearchQuery;
    }
    var homeSel = document.getElementById('homeLangSelect');
    var deckSel = document.getElementById('deckLangSelect');
    if (homeSel) populateLanguageSelect(homeSel, __langSearchQuery);
    if (deckSel) populateLanguageSelect(deckSel, __langSearchQuery);
  };

  window.handleLanguageSearchKeydown = function (ev, source) {
    if (!ev) return;
    if (ev.key === 'Escape') {
      window.filterLanguageDropdown('', '');
      return;
    }
    if (ev.key === 'Enter') {
      ev.preventDefault();
      var sel = document.getElementById(source === 'deck' ? 'deckLangSelect' : 'homeLangSelect');
      if (sel && sel.value) {
        if (source === 'deck' && typeof window.setDeckLanguage === 'function') {
          window.setDeckLanguage(sel.value);
        } else if (typeof window.setGameLanguage === 'function') {
          window.setGameLanguage(sel.value);
        }
      }
    }
  };

  window.hasLocalizedQuestionBank = function (code) {
    var c = String(code || getPreGameSelectedLanguage()).toLowerCase();
    return Array.isArray(QUESTION_BANKS[c]) && QUESTION_BANKS[c].length >= 15;
  };

  window.getGameLanguage = function () {
    if (window.GameVariables && window.GameVariables.SelectedLanguage) {
      return window.GameVariables.SelectedLanguage;
    }
    return readStoredLanguage();
  };

  window.getPreGameLanguage = function () {
    return getPreGameSelectedLanguage();
  };

  window.getGameLanguageMeta = function (code) {
    return getLanguageMeta(code || window.getGameLanguage());
  };

  window.isIndicGameLanguage = function (code) {
    return !!getLanguageMeta(code || window.getGameLanguage()).isIndic;
  };

  window.getPreferredIndicLanguage = function () {
    return getTogglePairNonEnglishLanguage();
  };

  window.snapshotPreGameLanguage = function (code) {
    var chosen = code ? getLanguageMeta(code).code : getPreGameSelectedLanguage();
    if (window.GameVariables) {
      window.GameVariables._preGameSelectedLang = chosen;
      window.GameVariables.SelectedLanguage = chosen;
    }
    writeStoredLanguage(chosen);
    if (chosen !== 'en') {
      writePreferredNonEnglishLanguage(chosen);
    }
    syncLanguageUI(chosen);
    return getLanguageMeta(chosen);
  };

  window.setGameLanguage = function (code, opts) {
    opts = opts || {};
    var prevPreGame = getPreGameSelectedLanguage();
    var meta = getLanguageMeta(code);
    var overlayVisible = isOverlayCurrentlyVisible();
    var persistAsPreGame = (typeof opts.persistPreGame === 'boolean') ? opts.persistPreGame : overlayVisible;

    if (persistAsPreGame) {
      writeStoredLanguage(meta.code);
      if (meta.code !== 'en') {
        writePreferredNonEnglishLanguage(meta.code);
      }
      if (window.GameVariables) {
        window.GameVariables._preGameSelectedLang = meta.code;
        if (prevPreGame !== meta.code) {
          window.GameVariables._needsClassicSoloReset = true;
        }
      }
    }
    if (window.GameVariables) {
      window.GameVariables.SelectedLanguage = meta.code;
    }
    syncLanguageUI(meta.code);

    if (!opts.skipFontRefit && typeof window.fitLozengeTextForLanguage === 'function') {
      window.fitLozengeTextForLanguage();
    }

    return meta;
  };

  function getActiveModeLoadedLanguage() {
    if (window.ShuffleEngine && window.ShuffleEngine.isActive && window.ShuffleEngine._activeLangCode) {
      return window.ShuffleEngine._activeLangCode;
    }
    if (window.TournamentEngine && window.TournamentEngine.isActive && window.TournamentEngine._activeLangCode) {
      return window.TournamentEngine._activeLangCode;
    }
    if (window.RapidFireEngine && window.RapidFireEngine.isActive && window.RapidFireEngine._activeLangCode) {
      return window.RapidFireEngine._activeLangCode;
    }
    if (window.GameVariables && window.GameVariables._loadedQuestionLang) {
      return window.GameVariables._loadedQuestionLang;
    }
    return window.getGameLanguage();
  }

  // Called from the Broadcast Control Deck language dropdown
  window.setDeckLanguage = function (code) {
    var meta = getLanguageMeta(code);
    if (isOverlayCurrentlyVisible()) {
      return window.setGameLanguage(meta.code, { persistPreGame: true });
    }
    if (window.GameVariables && window.GameVariables.IsSuperQuestionOpen && typeof window.applySuperQuestionLanguage === 'function') {
      window.snapshotPreGameLanguage(meta.code);
      window.GameVariables.SelectedLanguage = meta.code;
      applyDomLanguageAttributes(meta.code);
      syncLanguageUI(meta.code);
      window.applySuperQuestionLanguage(meta.code, { silent: false });
      return meta;
    }
    var loadedLang = getActiveModeLoadedLanguage();
    window.snapshotPreGameLanguage(meta.code);
    if (window.GameVariables) {
      window.GameVariables._needsClassicSoloReset = (meta.code !== loadedLang);
    }
    if (meta.code !== loadedLang) {
      window.loadDeckLanguageGame(meta.code, { keepDeckOpen: true });
      return meta;
    }
    window.applyLiveLozengeLanguage(meta.code, { silent: true });
    syncLanguageUI(meta.code);
    return meta;
  };

  window.loadDeckLanguageGame = function (explicitCode, opts) {
    opts = opts || {};
    var deckSel = document.getElementById('deckLangSelect');
    var code = explicitCode || ((deckSel && deckSel.value) ? deckSel.value : getPreGameSelectedLanguage());
    window.snapshotPreGameLanguage(code);
    if (window.GameVariables) {
      window.GameVariables._needsClassicSoloReset = true;
    }
    if (!opts.keepDeckOpen && typeof window.setHostDeckOpen === 'function') {
      window.setHostDeckOpen(false);
    }
    if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
      window.ShuffleEngine.startShuffleGame();
    } else if (window.TournamentEngine && window.TournamentEngine.isActive) {
      window.TournamentEngine.startTournamentGame();
    } else if (window.RapidFireEngine && window.RapidFireEngine.isActive) {
      window.RapidFireEngine.startRapidFireGame();
    } else if (typeof window.switchToClassicSoloMode === 'function') {
      window.switchToClassicSoloMode({ forceRestart: true });
    } else if (typeof window.launchSoloGame === 'function') {
      window.launchSoloGame({ forceRestart: true });
    }
  };

  window.registerActiveQuestionText = function (info) {
    if (!info || !info.question) return;
    var q = stripTagsClean(info.question);
    var a = stripTagsClean(info.a);
    var b = stripTagsClean(info.b);
    var c = stripTagsClean(info.c);
    var d = stripTagsClean(info.d);
    var cat = stripTagsClean(info.category || '');
    if (!q || !a || !b || !c || !d) return;
    var srcLang = detectTextScriptLang(q, info.sourceLang || 'en');
    var key = [q, a, b, c, d].join('||');
    var srcObj = {
      question: q,
      a: a,
      b: b,
      c: c,
      d: d,
      category: cat,
      sourceLang: srcLang,
      key: key
    };
    __activeQuestionSource = srcObj;
    if (!__liveTranslationCache[key]) {
      __liveTranslationCache[key] = {};
    }
    __liveTranslationCache[key][srcLang] = {
      question: q,
      a: a,
      b: b,
      c: c,
      d: d,
      category: srcLang !== 'en' ? translateCategoryInstant(cat, srcLang) : cat
    };
    if (info.en && typeof info.en === 'object' && info.en.question && info.en.a && info.en.b && info.en.c && info.en.d) {
      var enClean = {
        question: stripTagsClean(info.en.question),
        a: stripTagsClean(info.en.a),
        b: stripTagsClean(info.en.b),
        c: stripTagsClean(info.en.c),
        d: stripTagsClean(info.en.d),
        category: stripTagsClean(info.en.category || cat || 'General Knowledge')
      };
      __liveTranslationCache[key].en = enClean;
      var enKey = buildSourceKey(enClean);
      if (!__liveTranslationCache[enKey]) __liveTranslationCache[enKey] = {};
      __liveTranslationCache[enKey].en = enClean;
      __liveTranslationCache[enKey][srcLang] = {
        question: q,
        a: a,
        b: b,
        c: c,
        d: d,
        category: srcLang !== 'en' ? translateCategoryInstant(cat, srcLang) : cat
      };
    }
    if (!__liveTranslationCache[key].en) {
      var found = lookupCuratedPair(srcObj);
      if (found) {
        __liveTranslationCache[key][found.langCode] = found.native;
        __liveTranslationCache[key].en = found.en;
      }
    }
    if (srcLang !== 'en' && cat && window.getGameLanguage() === srcLang) {
      applyCategoryText(translateCategoryInstant(cat, srcLang), srcLang);
    }
  };

  window.applyLiveLozengeLanguage = function (targetCode, opts) {
    opts = opts || {};
    var meta = getLanguageMeta(targetCode || window.getGameLanguage());
    if (window.GameVariables && window.GameVariables.IsSuperQuestionOpen && typeof window.applySuperQuestionLanguage === 'function') {
      if (window.GameVariables) window.GameVariables.SelectedLanguage = meta.code;
      applyDomLanguageAttributes(meta.code);
      syncLanguageUI(meta.code);
      return window.applySuperQuestionLanguage(meta.code, opts);
    }
    var domSrc = readDomQuestionSource();
    if (domSrc && (!__activeQuestionSource || !matchesSourceCache(__activeQuestionSource, domSrc))) {
      window.registerActiveQuestionText(domSrc);
    }
    if (!__activeQuestionSource) return false;

    var src = __activeQuestionSource;
    var key = src.key || buildSourceKey(src);
    if (!__liveTranslationCache[key]) __liveTranslationCache[key] = {};

    if (!__liveTranslationCache[key][meta.code]) {
      var curated = lookupCuratedPair(src);
      if (curated) {
        __liveTranslationCache[key][curated.langCode] = curated.native;
        __liveTranslationCache[key].en = curated.en;
      }
    }

    // Instant 0ms hit from cache (curated 1:1 pair or previously cached API translation)
    if (__liveTranslationCache[key][meta.code]) {
      __liveTranslateSeq++;
      writeLozengeTextsOnly(__liveTranslationCache[key][meta.code], meta.code);
      return true;
    }

    // Fallback: call server translation endpoint for custom/AI questions
    var mySeq = ++__liveTranslateSeq;
    fetch('/api/translate-question', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        question: src.question,
        a: src.a,
        b: src.b,
        c: src.c,
        d: src.d,
        category: src.category,
        targetLanguage: meta.code
      })
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (mySeq !== __liveTranslateSeq) return;
        if (!data || !data.success || !data.question || !data.a || !data.b || !data.c || !data.d) {
          if (!opts.silent && typeof window.showToastNotification === 'function') {
            window.showToastNotification('Live translation unavailable right now — try Load Set in the Deck.');
          }
          return;
        }
        var translated = {
          question: String(data.question).trim(),
          a: String(data.a).trim(),
          b: String(data.b).trim(),
          c: String(data.c).trim(),
          d: String(data.d).trim(),
          category: String(data.category || translateCategoryInstant(src.category, meta.code) || '').trim()
        };
        if (!__liveTranslationCache[key]) __liveTranslationCache[key] = {};
        __liveTranslationCache[key][meta.code] = translated;
        if (__activeQuestionSource && __activeQuestionSource.key === key) {
          writeLozengeTextsOnly(translated, meta.code);
        }
      })
      .catch(function () {
        if (mySeq !== __liveTranslateSeq) return;
        if (!opts.silent && typeof window.showToastNotification === 'function') {
          window.showToastNotification('Live translation unavailable right now — try Load Set in the Deck.');
        }
      });
    return false;
  };

  // K hotkey: strictly switch between the language selected before the game and English (and back).
  window.toggleSelectedAndEnglish = function () {
    var current = window.getGameLanguage();
    var pairNonEn = getTogglePairNonEnglishLanguage();
    var targetCode = (current === 'en') ? pairNonEn : 'en';
    var overlayVisible = isOverlayCurrentlyVisible();

    if (overlayVisible) {
      return window.setGameLanguage(targetCode, { persistPreGame: true });
    }
    window.applyLiveLozengeLanguage(targetCode, { silent: false });
    return getLanguageMeta(targetCode);
  };

  window.cycleGameLanguage = function (step) {
    var dir = (typeof step === 'number' && step < 0) ? -1 : 1;
    var overlayVisible = isOverlayCurrentlyVisible();
    var baseCode = getPreGameSelectedLanguage();
    var idx = 0;
    for (var i = 0; i < LANGUAGES.length; i++) {
      if (LANGUAGES[i].code === baseCode) {
        idx = i;
        break;
      }
    }
    var nextIdx = (idx + dir + LANGUAGES.length) % LANGUAGES.length;
    var nextLang = LANGUAGES[nextIdx];

    if (overlayVisible) {
      return window.setGameLanguage(nextLang.code, { persistPreGame: true });
    }
    return window.setDeckLanguage(nextLang.code);
  };

  window.getLocalizedQuestionBank = function (code) {
    var meta = getLanguageMeta(code || getPreGameSelectedLanguage());
    var bank = QUESTION_BANKS[meta.code];
    if (!Array.isArray(bank) || bank.length < 15) return null;
    return shuffleArray(bank).map(function (item) {
      return cloneAndShuffleOptions(item, meta.code);
    });
  };

  window.getLocalizedQuestionsForMode = function (code, count) {
    var meta = getLanguageMeta(code || getPreGameSelectedLanguage());
    var bank = QUESTION_BANKS[meta.code];
    if (!Array.isArray(bank) || bank.length === 0) return null;
    var need = Math.max(1, Number(count) || bank.length);
    var out = [];
    while (out.length < need) {
      var batch = shuffleArray(bank);
      for (var i = 0; i < batch.length && out.length < need; i++) {
        out.push(cloneAndShuffleOptions(batch[i], meta.code));
      }
    }
    return out;
  };

  window.getLocalizedShufflePack = function (code) {
    var meta = getLanguageMeta(code || getPreGameSelectedLanguage());
    var bank = QUESTION_BANKS[meta.code];
    if (!Array.isArray(bank) || bank.length < 15) return null;
    var r2Tiers = ['r2_100k', 'r2_250k', 'r2_500k', 'r2_1m'];
    // Shuffle the first 11 (easy-medium) for Round 1 unpredictability; reserve top 4 hardest for Round 2 milestones
    var r1Pool = shuffleArray(bank.slice(0, 11));
    var r1 = r1Pool.slice(0, 10).map(function (item) {
      var q = cloneAndShuffleOptions(item, meta.code);
      q.round = 1;
      q.difficulty = 'shuffled';
      return q;
    });
    var r2 = bank.slice(11, 15).map(function (item, idx) {
      var q = cloneAndShuffleOptions(item, meta.code);
      q.round = 2;
      q.difficulty = r2Tiers[idx] || 'r2_1m';
      return q;
    });
    var sw = shuffleArray([r1Pool[10]].concat(bank.slice(0, 8))).slice(0, 8).map(function (item) {
      var q = cloneAndShuffleOptions(item, meta.code);
      q.round = 0;
      q.difficulty = 'switch';
      return q;
    });
    return { questions: r1.concat(r2), switchQuestions: sw };
  };

  // Restore exact original WWTBAM lozenge font sizes (29pt question, 30pt options, 13.5–18px category), scaled by per-language user tweak if set.
  window.fitLozengeTextForLanguage = function () {
    var scale = (typeof window.getLanguageFontScale === 'function') ? window.getLanguageFontScale() : 1;
    var qTd = document.querySelector('.questionStrapDiv .questionTd');
    if (qTd) {
      if (Math.abs(scale - 1) > 0.005) {
        qTd.style.fontSize = (29 * scale).toFixed(1) + 'pt';
        qTd.style.lineHeight = scale > 1.05 ? '1.16' : '';
      } else {
        qTd.style.fontSize = '';
        qTd.style.lineHeight = '';
      }
    }
    var ansEls = document.querySelectorAll('.answerStrapDiv .answerP');
    for (var i = 0; i < ansEls.length; i++) {
      if (Math.abs(scale - 1) > 0.005) {
        ansEls[i].style.fontSize = (30 * scale).toFixed(1) + 'pt';
        ansEls[i].style.lineHeight = scale > 1.05 ? '1.12' : '';
      } else {
        ansEls[i].style.fontSize = '';
        ansEls[i].style.lineHeight = '';
      }
    }
    var catEl = document.querySelector('.currentCategoryStrapTextDiv');
    if (catEl) {
      var cTxt = (catEl.textContent || '').trim();
      var ePx = cTxt.length > 22 ? 13.5 : (cTxt.length > 17 ? 15.5 : 18);
      catEl.style.fontSize = ePx + 'px';
    }
    var sqEl = document.getElementById('sqQuestionText');
    if (sqEl && window.GameVariables && window.GameVariables.IsSuperQuestionOpen) {
      var sqTxt = (sqEl.textContent || '').trim();
      var sqBase = sqTxt.length > 105 ? 23 : (sqTxt.length > 78 ? 26 : 29);
      sqEl.style.fontSize = (sqBase * scale).toFixed(1) + 'pt';
      sqEl.style.lineHeight = scale > 1.05 ? '1.16' : '';
    }
  };

  var __optionRefreshHistory = {};
  var __optionRefreshInFlight = false;

  function getActiveQuestionRef() {
    if (window.ShuffleEngine && window.ShuffleEngine.isActive && Array.isArray(window.ShuffleEngine.questions)) {
      var sq = window.ShuffleEngine.questions[window.ShuffleEngine.qIndex];
      if (!sq) return null;
      return {
        mode: 'shuffle',
        obj: sq,
        question: sq.rawText || sq.q || '',
        a: sq.a, b: sq.b, c: sq.c, d: sq.d,
        correct: String(sq.correct || 'a').toLowerCase(),
        category: sq.category || 'General Knowledge',
        lang: window.ShuffleEngine._activeLangCode || window.getGameLanguage(),
        en: sq.en || null,
        apply: function (res) {
          sq.a = res.a; sq.b = res.b; sq.c = res.c; sq.d = res.d;
          sq.correct = res.correct;
          if (res.en) sq.en = res.en;
        }
      };
    }
    if (window.TournamentEngine && window.TournamentEngine.isActive && Array.isArray(window.TournamentEngine.activeQuestions)) {
      var tq = window.TournamentEngine.activeQuestions[window.TournamentEngine.currentQuestionIndex];
      if (!tq) return null;
      return {
        mode: 'tournament',
        obj: tq,
        question: tq.q || '',
        a: tq.a, b: tq.b, c: tq.c, d: tq.d,
        correct: String(tq.correct || 'a').toLowerCase(),
        category: tq.category || 'General Knowledge',
        lang: tq._langCode || window.getGameLanguage(),
        en: tq.en || null,
        apply: function (res) {
          tq.a = res.a; tq.b = res.b; tq.c = res.c; tq.d = res.d;
          tq.correct = res.correct;
          if (res.en) tq.en = res.en;
        }
      };
    }
    if (window.RapidFireEngine && window.RapidFireEngine.isActive && Array.isArray(window.RapidFireEngine.questions)) {
      var rq = window.RapidFireEngine.questions[window.RapidFireEngine.currentIndex];
      if (!rq) return null;
      return {
        mode: 'rapid_fire',
        obj: rq,
        question: rq.rawText || rq.q || '',
        a: rq.a, b: rq.b, c: rq.c, d: rq.d,
        correct: String(rq.correct || 'a').toLowerCase(),
        category: rq.category || 'General Knowledge',
        lang: rq._langCode || window.getGameLanguage(),
        en: rq.en || null,
        apply: function (res) {
          rq.a = res.a; rq.b = res.b; rq.c = res.c; rq.d = res.d;
          rq.correct = res.correct;
          if (res.en) rq.en = res.en;
        }
      };
    }
    if (window.GameVariables && Array.isArray(window.GameVariables.QuestionsAndAnswers)) {
      var idx = Math.max(0, (window.GameVariables.QuestionLevel || 1) - 1);
      var cq = window.GameVariables.IsUsingSwitchedQuestion
        ? (window.GameVariables.SwitchQuestionsAndAnswers || [])[idx]
        : window.GameVariables.QuestionsAndAnswers[idx];
      if (!cq) return null;
      return {
        mode: 'classic',
        obj: cq,
        question: cq.Question || '',
        a: cq.AnswerA, b: cq.AnswerB, c: cq.AnswerC, d: cq.AnswerD,
        correct: String(cq.CorrectAnswer || window.GameVariables.CurrentCorrectAnswer || 'a').toLowerCase(),
        category: cq.Category || 'General Knowledge',
        lang: window.GameVariables._loadedQuestionLang || window.getGameLanguage(),
        en: cq.EnglishPair || null,
        apply: function (res) {
          cq.AnswerA = res.a; cq.AnswerB = res.b; cq.AnswerC = res.c; cq.AnswerD = res.d;
          cq.CorrectAnswer = res.correct;
          window.GameVariables.CurrentCorrectAnswer = res.correct;
          if (res.en) cq.EnglishPair = res.en;
        }
      };
    }
    return null;
  }

  window.refreshCurrentOptionsWithAI = function () {
    if (__optionRefreshInFlight) return;
    var ref = getActiveQuestionRef();
    if (!ref || !ref.question) {
      if (typeof window.showToastNotification === 'function') {
        window.showToastNotification('Start a question first to generate new AI options.');
      }
      return;
    }
    if (window.GameVariables && window.GameVariables.FinalAnswerLocked) {
      if (typeof window.showToastNotification === 'function') {
        window.showToastNotification('Cannot change options after locking in an answer.');
      }
      return;
    }

    var btn = document.getElementById('btnDeckAiNewOptions');
    var prevBtnText = btn ? btn.textContent : 'AI New Options';
    __optionRefreshInFlight = true;
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Generating...';
    }

    var histKey = stripTagsClean(ref.question);
    if (!__optionRefreshHistory[histKey]) __optionRefreshHistory[histKey] = [];
    var prevList = __optionRefreshHistory[histKey].concat([ref.a, ref.b, ref.c, ref.d]);

    fetch('/api/generate-new-options', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        question: histKey,
        a: ref.a,
        b: ref.b,
        c: ref.c,
        d: ref.d,
        correct: ref.correct,
        category: ref.category,
        language: ref.lang,
        previousOptions: prevList.slice(-24),
        en: ref.en
      })
    })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res || !res.success || !res.a || !res.b || !res.c || !res.d) {
          if (typeof window.showToastNotification === 'function') {
            window.showToastNotification((res && res.error) || 'Could not generate new options right now.');
          }
          return;
        }
        var hist = __optionRefreshHistory[histKey];
        ['a', 'b', 'c', 'd'].forEach(function (k) {
          var val = String(ref[k] || '').trim();
          if (val && hist.indexOf(val) === -1) hist.push(val);
        });
        ref.apply(res);

        var aEl = document.querySelector('#answerA .answerP');
        var bEl = document.querySelector('#answerB .answerP');
        var cEl = document.querySelector('#answerC .answerP');
        var dEl = document.querySelector('#answerD .answerP');
        if (aEl) aEl.textContent = res.a;
        if (bEl) bEl.textContent = res.b;
        if (cEl) cEl.textContent = res.c;
        if (dEl) dEl.textContent = res.d;

        if (typeof window.registerActiveQuestionText === 'function') {
          window.registerActiveQuestionText({
            question: ref.question,
            a: res.a, b: res.b, c: res.c, d: res.d,
            category: ref.category,
            sourceLang: ref.lang,
            en: res.en || null
          });
        }
        var activeDisplayLang = window.getGameLanguage();
        if (activeDisplayLang !== ref.lang && typeof window.applyLiveLozengeLanguage === 'function') {
          window.applyLiveLozengeLanguage(activeDisplayLang, { silent: true });
        }
        if (typeof window.fitLozengeTextForLanguage === 'function') {
          window.fitLozengeTextForLanguage();
        }
        if (typeof window.showToastNotification === 'function') {
          window.showToastNotification('Fresh AI options loaded!');
        }
      })
      .catch(function () {
        if (typeof window.showToastNotification === 'function') {
          window.showToastNotification('Could not generate new options right now.');
        }
      })
      .finally(function () {
        __optionRefreshInFlight = false;
        if (btn) {
          btn.disabled = false;
          btn.textContent = prevBtnText;
        }
      });
  };

  // Loading overlay removed by user request; keep no-op stubs so any external reference stays safe
  window.showAiStageLoader = function () {};
  window.hideAiStageLoader = function () {};

  // =========================================================================
  // OPTION ALIGNMENT TOGGLE (Default Left, toggleable to Center via Y / Deck)
  // =========================================================================
  var OPTION_ALIGN_KEY = 'wwtbam_option_align';

  window.getOptionAlignment = function () {
    try {
      var v = localStorage.getItem(OPTION_ALIGN_KEY);
      return v === 'center' ? 'center' : 'left';
    } catch (_e) {
      return 'left';
    }
  };

  window.applyOptionAlignment = function (mode) {
    var clean = (mode === 'center') ? 'center' : 'left';
    document.documentElement.setAttribute('data-option-align', clean);
    try {
      localStorage.setItem(OPTION_ALIGN_KEY, clean);
    } catch (_e) {}
    var btn = document.getElementById('btnDeckAlignToggle');
    if (btn) {
      btn.textContent = clean === 'center' ? 'Align: Center [Y]' : 'Align: Left [Y]';
      btn.classList.toggle('is-active', clean === 'center');
    }
    return clean;
  };

  window.toggleOptionAlignment = function () {
    var next = window.getOptionAlignment() === 'center' ? 'left' : 'center';
    return window.applyOptionAlignment(next);
  };

  // =========================================================================
  // UNIVERSAL UNDO LOCK-IN (Classic / Shuffle / Tournament)
  // =========================================================================
  window.undoLockedAnswer = function () {
    // 1. Shuffle mode
    if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
      var sh = window.ShuffleEngine;
      if (sh.phase !== 'locked') return false;
      if (sh._lockTimerId) {
        clearInterval(sh._lockTimerId);
        sh._lockTimerId = null;
      }
      sh.phase = 'question';
      sh.lockedOption = null;
      if (typeof undoFinaledAnswer === 'function') {
        undoFinaledAnswer();
      } else {
        $('.finalImg').css('opacity', 0);
        $('.letterP').css({ 'color': '#d89b44', 'text-shadow': '' });
        $('.answerP').css({ 'color': '#ffffff', 'text-shadow': '' });
      }
      if (typeof stopLongActiveSound === 'function') stopLongActiveSound();
      if (typeof sh.startQuestionMusic === 'function') sh.startQuestionMusic();
      $('#shuffleStageNextBtn').text('Select A–D to Lock In');
      if (typeof sh.updateHUD === 'function') sh.updateHUD();
      if (typeof sh.syncLifelineButtons === 'function') sh.syncLifelineButtons();
      return true;
    }

    // 2. Tournament mode
    if (window.TournamentEngine && window.TournamentEngine.isActive) {
      var te = window.TournamentEngine;
      if (te.stageStep !== 'answered') return false;
      if (typeof window.clearAnswerLockAnimation === 'function') {
        window.clearAnswerLockAnimation(true);
      }
      if (te._undoSnapshot) {
        var snap = te._undoSnapshot;
        var user = (te.players || []).find(function (p) { return p.isUser; });
        if (user) {
          user.score = snap.userScore;
          user.lastTime = snap.userLastTime;
          user.totalTime = snap.userTotalTime;
          user.lastAnswerCorrect = snap.userLastCorrect;
        }
        if (Array.isArray(snap.aiStates)) {
          snap.aiStates.forEach(function (st) {
            var ap = te.players[st.idx];
            if (ap) {
              ap.score = st.score;
              ap.lastTime = st.lastTime;
              ap.totalTime = st.totalTime;
              ap.lastAnswerCorrect = st.lastAnswerCorrect;
            }
          });
        }
        te._undoSnapshot = null;
      }
      te.userAnswered = false;
      te.stageStep = 'options';
      te.pendingReveal = null;
      $('.finalImg').css('opacity', 0);
      $('.letterP').css({ 'color': '#d89b44', 'text-shadow': '' });
      $('.answerP').css({ 'color': '#ffffff', 'text-shadow': '' });
      $('#tourneyStageFeedback').html('<span style="color:#93c5fd;font-weight:700;">Pick A–D to lock in</span>');
      $('#tourneyStageNextBtn').hide();
      return true;
    }

    // 3. Classic Hot Seat mode
    if (window.GameVariables && (window.GameVariables.QuestionSequenceCounter == 7 || window.GameVariables.IsWalkingAway === true || window.GameVariables.FinalAnswerLocked)) {
      if (typeof undoFinaledAnswer === 'function') {
        undoFinaledAnswer();
      }
      window.GameVariables.LastWonQuestionLevel = 0;
      window.GameVariables.FinalAnswerLocked = false;
      if (typeof setLevelOnMoneyTree === 'function') {
        setLevelOnMoneyTree(window.GameVariables.QuestionLevel || 1);
      }
      if (typeof window.clearWrongAnswerLighting === 'function') {
        window.clearWrongAnswerLighting();
      }
      if (typeof window.setStudioLightsMilestonePulse === 'function') {
        window.setStudioLightsMilestonePulse(false);
      }
      if (typeof stopLongActiveSound === 'function') {
        setTimeout(stopLongActiveSound, 120);
      }
      clearTimeout(window._finalAnswerStopPassiveTimeout);
      window._finalAnswerStopPassiveTimeout = null;
      window.GameVariables.IsWalkingAway = false;
      window.GameVariables.walkAwaySequenceCounter = 0;
      window.GameVariables.QuestionSequenceCounter = -1;
      if (typeof window.setMusicDucking === 'function') {
        window.setMusicDucking(false);
      }
      if (window.GameVariables.QuestionInProgress && typeof playBackgroundSound === 'function') {
        playBackgroundSound();
      }
      return true;
    }
    return false;
  };

  // =========================================================================
  // INSTANT SKIP FOR STAGE TRANSITIONS & REVEALS
  // =========================================================================
  window.skipActiveTransition = function () {
    // If waiting on the 2-second question reveal audio lead-in, reveal immediately
    if (window._questionRevealPending && typeof window._flushPendingQuestionReveal === 'function') {
      window._flushPendingQuestionReveal();
      return true;
    }

    // Finish any in-flight jQuery transitions/animations immediately
    try {
      $('.questionStrapDiv, .answerGroupADiv, .answerGroupBDiv, .timerStrapDiv, #shuffleCenterCard, #shuffleExplanationStrip, #tourneyCutRevealBanner, .winStrapDiv').stop(true, true);
    } catch (_e) {}

    if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
      var sh = window.ShuffleEngine;
      if (sh.phase === 'locked') {
        if (sh._lockTimerId) {
          clearInterval(sh._lockTimerId);
          sh._lockTimerId = null;
        }
        sh.revealOutcome();
        return true;
      }
      if (typeof sh.advanceStep === 'function') {
        sh.advanceStep();
        return true;
      }
    }

    if (window.TournamentEngine && window.TournamentEngine.isActive) {
      var te = window.TournamentEngine;
      if (te.stageStep === 'answered' && te.pendingReveal && typeof te.revealStageAnswerResult === 'function') {
        var r = te.pendingReveal;
        te.revealStageAnswerResult(r.optUpper, r.isCorrect, r.q, r.elapsed);
        return true;
      }
      var tBtn = document.getElementById('tourneyStageNextBtn');
      if (tBtn && tBtn.offsetParent !== null) {
        tBtn.click();
        return true;
      }
    }

    // Classic mode: trigger Next Arrow step cleanly
    var ev = $.Event('keydown', { keyCode: 39, which: 39, key: 'ArrowRight', fromControlDeck: true });
    $(document).trigger(ev);
    return true;
  };

  window.scheduleBackgroundPrefetch = function () {};

  // =========================================================================
  // PACING SELECTOR (Slow / Normal / Fast)
  // =========================================================================
  var PACING_MODE_KEY = 'wwtbam_pacing_mode';
  var PACING_SCALES = { slow: 1.65, normal: 1.0, fast: 0.52 };

  window.getPacingMode = function () {
    try {
      var v = localStorage.getItem(PACING_MODE_KEY);
      return (v === 'slow' || v === 'fast' || v === 'normal') ? v : 'slow';
    } catch (_e) {
      return 'slow';
    }
  };

  window.getPacingScale = function () {
    var mode = window.getPacingMode();
    return PACING_SCALES[mode] || 1.65;
  };

  window.setPacingMode = function (mode, silent) {
    var clean = (mode === 'slow' || mode === 'fast' || mode === 'normal') ? mode : 'slow';
    try { localStorage.setItem(PACING_MODE_KEY, clean); } catch (_e) {}
    ['deckPacingSelect', 'toolsPacingSelect', 'hcsPacingSelect', 'chmPacingSelect'].forEach(function (id) {
      var sel = document.getElementById(id);
      if (sel && sel.value !== clean) sel.value = clean;
    });
    document.documentElement.setAttribute('data-pacing', clean);
    if (!silent && typeof window.showToastNotification === 'function') {
      var lbl = clean === 'slow' ? 'Authentic TV (Suspenseful)' : (clean === 'fast' ? 'Fast (Snappy)' : 'Classic (Balanced)');
      window.showToastNotification('Pacing set to ' + lbl + '.');
    }
    if (window.HostMonitor && typeof window.HostMonitor.broadcast === 'function') {
      try { window.HostMonitor.broadcast(); } catch (_e) {}
    }
    return clean;
  };

  // =========================================================================
  // PER-LANGUAGE FONT SIZE TWEAK (0.8x - 1.3x)
  // =========================================================================
  var LANG_FONT_SCALES_KEY = 'wwtbam_lang_font_scales';

  function readLangFontScales() {
    try {
      var raw = localStorage.getItem(LANG_FONT_SCALES_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (_e) {
      return {};
    }
  }

  window.getLanguageFontScale = function (langCode) {
    var code = langCode || (typeof window.getGameLanguage === 'function' ? window.getGameLanguage() : 'en');
    var map = readLangFontScales();
    var v = parseFloat(map[code]);
    if (!isFinite(v)) return 1.0;
    return Math.max(0.8, Math.min(1.3, Math.round(v * 20) / 20));
  };

  window.applyLanguageFontScale = function (langCode) {
    var scale = window.getLanguageFontScale(langCode);
    var lbl = document.getElementById('deckFontScaleVal');
    if (lbl) lbl.textContent = Math.round(scale * 100) + '%';
    if (typeof window.fitLozengeTextForLanguage === 'function') {
      window.fitLozengeTextForLanguage();
    }
    return scale;
  };

  window.adjustLanguageFontScale = function (delta) {
    var code = (typeof window.getGameLanguage === 'function' ? window.getGameLanguage() : 'en');
    var map = readLangFontScales();
    var cur = window.getLanguageFontScale(code);
    var next = delta === 0 ? 1.0 : Math.max(0.8, Math.min(1.3, Math.round((cur + delta) * 20) / 20));
    if (Math.abs(next - 1.0) < 0.005) {
      delete map[code];
    } else {
      map[code] = next;
    }
    try { localStorage.setItem(LANG_FONT_SCALES_KEY, JSON.stringify(map)); } catch (_e) {}
    window.applyLanguageFontScale(code);
    if (typeof window.showToastNotification === 'function') {
      window.showToastNotification('Text size for ' + code.toUpperCase() + ': ' + Math.round(next * 100) + '%');
    }
    return next;
  };

  // =========================================================================
  // IN-GAME SKIP / REPLACE QUESTION (Host tool — does NOT burn Switch lifeline)
  // =========================================================================
  var __replaceQInFlight = false;

  function applyReplacedClassicQuestion(newQ) {
    var gv = window.GameVariables;
    if (!gv || !newQ) return;
    var level = Math.max(1, gv.QuestionLevel || 1);
    var idx = level - 1;
    var normalized = {
      Question: newQ.Question || newQ.q || '',
      AnswerA: newQ.AnswerA || newQ.a || '',
      AnswerB: newQ.AnswerB || newQ.b || '',
      AnswerC: newQ.AnswerC || newQ.c || '',
      AnswerD: newQ.AnswerD || newQ.d || '',
      CorrectAnswer: String(newQ.CorrectAnswer || newQ.correct || 'a').toLowerCase(),
      Category: newQ.Category || newQ.category || 'General Knowledge',
      Explanation: newQ.Explanation || newQ.explanation || ''
    };
    if (gv.IsUsingSwitchedQuestion && Array.isArray(gv.SwitchQuestionsAndAnswers)) {
      gv.SwitchQuestionsAndAnswers[idx] = normalized;
    } else if (Array.isArray(gv.QuestionsAndAnswers)) {
      gv.QuestionsAndAnswers[idx] = normalized;
    }
    gv.AnswerAIsOut = false;
    gv.AnswerBIsOut = false;
    gv.AnswerCIsOut = false;
    gv.AnswerDIsOut = false;
    gv.CurrentTargetAnswer = '';
    gv.FinalAnswerLocked = false;
    gv.CannotLockInFinalAnswer = false;
    if (typeof window.setMusicDucking === 'function') window.setMusicDucking(false);
    if (typeof resetAnswerStraps === 'function') resetAnswerStraps();
    $('.finalImg').css('opacity', 0);
    $('.letterP').css({ color: '#d89b44', 'text-shadow': '' });
    $('.answerP').css({ color: '#ffffff', 'text-shadow': '' });
    $('#answerA, #answerB, #answerC, #answerD').css('opacity', 1).show();
    if (typeof setQuestion === 'function') setQuestion(false);
    if (typeof window.updateQuestionStrapCategory === 'function') {
      window.updateQuestionStrapCategory(normalized.Category);
    }
    if (typeof window.fitLozengeTextForLanguage === 'function') {
      window.fitLozengeTextForLanguage();
    }
    if (level < 11 && !gv.IsSuperpowerActiveOnQuestion && !gv.IsNoTimerMode && typeof initTierTimerForLevel === 'function') {
      initTierTimerForLevel(level);
      if (gv.QuestionSequenceCounter === -1 && typeof startTimer === 'function') startTimer();
    }
    if (typeof window.showToastNotification === 'function') {
      window.showToastNotification('Question replaced (Switch lifeline saved).');
    }
  }

  window.replaceCurrentQuestion = function () {
    if (__replaceQInFlight) return false;
    if ((window.ShuffleEngine && window.ShuffleEngine.isActive) ||
        (window.TournamentEngine && window.TournamentEngine.isActive) ||
        (window.RapidFireEngine && window.RapidFireEngine.isActive)) {
      if (typeof window.showToastNotification === 'function') {
        window.showToastNotification('Replace Q is available in Classic Hot Seat & No Timer modes.');
      }
      return false;
    }
    var gv = window.GameVariables;
    if (!gv || !gv.QuestionInProgress) {
      if (typeof window.showToastNotification === 'function') {
        window.showToastNotification('Reveal a question first to replace it.');
      }
      return false;
    }
    if (gv.FinalAnswerLocked || gv.QuestionSequenceCounter >= 7) {
      if (typeof window.showToastNotification === 'function') {
        window.showToastNotification('Undo the locked answer first before replacing this question.');
      }
      return false;
    }
    var curQText = ((gv.QuestionsAndAnswers && gv.QuestionsAndAnswers[Math.max(0, (gv.QuestionLevel || 1) - 1)]) || {}).Question || '';
    var btn = document.getElementById('btnDeckReplaceQ');
    var prevTxt = btn ? btn.textContent : 'Replace Q [R]';
    // Try unused backup from SwitchQuestionsAndAnswers first for instant swap
    var swList = Array.isArray(gv.SwitchQuestionsAndAnswers) ? gv.SwitchQuestionsAndAnswers : [];
    var idx = Math.max(0, (gv.QuestionLevel || 1) - 1);
    var pool = [];
    for (var i = 0; i < swList.length; i++) {
      var cand = swList[i];
      if (cand && cand.Question && cand.Question !== curQText && !cand._hostReplacedUsed) {
        pool.push(cand);
      }
    }
    if (pool.length > 0 && !gv.IsUsingSwitchedQuestion) {
      var pick = swList[idx] && swList[idx].Question !== curQText && !swList[idx]._hostReplacedUsed ? swList[idx] : pool[0];
      pick._hostReplacedUsed = true;
      applyReplacedClassicQuestion(pick);
      return true;
    }
    // Otherwise fetch a fresh replacement question from backend API
    __replaceQInFlight = true;
    if (btn) { btn.disabled = true; btn.textContent = 'Replacing...'; }
    var lang = typeof window.getGameLanguage === 'function' ? window.getGameLanguage() : 'en';
    var diff = (window.StudioSettings && window.StudioSettings.difficulty) || 'progressive';
    var topic = (window.StudioSettings && window.StudioSettings.topicFilter) || 'all';
    fetch('/api/generate-questions?t=' + Date.now(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        mode: 'solo',
        format: '15q',
        difficultyFilter: diff,
        topic: topic,
        language: lang,
        bypassPrefetch: true,
        roundId: Date.now() + '-' + Math.floor(Math.random() * 1e6)
      })
    })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        var list = (res && Array.isArray(res.questions)) ? res.questions : [];
        var pickIdx = Math.min(Math.max(0, (gv.QuestionLevel || 1) - 1), Math.max(0, list.length - 1));
        var cand = list.find(function (q) { return q && q.question && q.question !== curQText; }) || list[pickIdx];
        if (cand) {
          applyReplacedClassicQuestion(cand);
        } else if (typeof window.showToastNotification === 'function') {
          window.showToastNotification('Could not fetch a replacement question right now.');
        }
      })
      .catch(function () {
        if (typeof window.showToastNotification === 'function') {
          window.showToastNotification('Could not fetch a replacement question right now.');
        }
      })
      .finally(function () {
        __replaceQInFlight = false;
        if (btn) { btn.disabled = false; btn.textContent = prevTxt; }
      });
    return true;
  };

  // =========================================================================
  // COMPACT ON-SCREEN KEYBOARD LEGEND TOGGLE
  // =========================================================================
  var KEY_LEGEND_KEY = 'wwtbam_key_legend';

  window.toggleCompactKeyLegend = function (force) {
    var bar = document.getElementById('compactKeyLegendBar');
    if (!bar) return false;
    var currentlyOpen = bar.classList.contains('is-open');
    var nextOpen = (typeof force === 'boolean') ? force : !currentlyOpen;
    bar.classList.toggle('is-open', nextOpen);
    bar.setAttribute('aria-hidden', nextOpen ? 'false' : 'true');
    try { localStorage.setItem(KEY_LEGEND_KEY, nextOpen ? '1' : '0'); } catch (_e) {}
    var btn = document.getElementById('btnDeckKeyLegend');
    if (btn) {
      btn.classList.toggle('is-active', nextOpen);
      btn.setAttribute('aria-pressed', nextOpen ? 'true' : 'false');
    }
    return nextOpen;
  };

  // =========================================================================
  // SAVED CUSTOM TOPICS (Quick-Pick Buttons on Home, max 6)
  // =========================================================================
  var SAVED_TOPICS_KEY = 'wwtbam_saved_topics';

  window.getSavedCustomTopics = function () {
    try {
      var raw = localStorage.getItem(SAVED_TOPICS_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter(function (s) { return typeof s === 'string' && s.trim(); }).slice(0, 6) : [];
    } catch (_e) {
      return [];
    }
  };

  function writeSavedCustomTopics(list) {
    try { localStorage.setItem(SAVED_TOPICS_KEY, JSON.stringify((list || []).slice(0, 6))); } catch (_e) {}
  }

  window.saveCurrentCustomTopic = function () {
    var inp = document.getElementById('introCustomTopicInput');
    var val = inp ? String(inp.value || '').trim() : '';
    if (!val && window.StudioSettings && window.StudioSettings.topicFilter && window.StudioSettings.topicFilter !== 'all' && window.StudioSettings.topicFilter !== 'custom') {
      val = String(window.StudioSettings.topicFilter).trim();
    }
    if (!val) {
      if (typeof window.showToastNotification === 'function') {
        window.showToastNotification('Type a custom topic first to save it.');
      }
      return false;
    }
    val = val.slice(0, 40);
    var list = window.getSavedCustomTopics().filter(function (t) { return t.toLowerCase() !== val.toLowerCase(); });
    list.unshift(val);
    writeSavedCustomTopics(list);
    window.renderSavedCustomTopics();
    if (typeof window.showToastNotification === 'function') {
      window.showToastNotification('Saved topic quick-pick: ' + val);
    }
    return true;
  };

  window.removeSavedCustomTopic = function (topic) {
    var target = String(topic || '').toLowerCase();
    var list = window.getSavedCustomTopics().filter(function (t) { return t.toLowerCase() !== target; });
    writeSavedCustomTopics(list);
    window.renderSavedCustomTopics();
  };

  window.applySavedCustomTopic = function (topic) {
    var val = String(topic || '').trim();
    if (!val) return;
    var sel = document.getElementById('introTopicSelect');
    if (sel) sel.value = 'custom';
    var inp = document.getElementById('introCustomTopicInput');
    if (inp) {
      inp.style.display = 'inline-block';
      inp.value = val;
    }
    if (typeof window.updateStudioSetting === 'function') {
      window.updateStudioSetting('topicFilter', val);
    }
    window.renderSavedCustomTopics();
  };

  window.renderSavedCustomTopics = function () {
    var bar = document.getElementById('homeSavedTopicsBar');
    if (!bar) return;
    var list = window.getSavedCustomTopics();
    var active = String((window.StudioSettings && window.StudioSettings.topicFilter) || '').trim().toLowerCase();
    bar.innerHTML = '';
    if (!list.length) {
      bar.style.display = 'none';
      return;
    }
    bar.style.display = 'flex';
    list.forEach(function (topic) {
      var chip = document.createElement('div');
      chip.className = 'saved-topic-chip' + (active === topic.toLowerCase() ? ' is-active' : '');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'saved-topic-apply';
      btn.textContent = topic;
      btn.title = 'Use topic: ' + topic;
      btn.onclick = function () { window.applySavedCustomTopic(topic); };
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'saved-topic-remove';
      rm.textContent = '\u00d7';
      rm.title = 'Remove saved topic';
      rm.setAttribute('aria-label', 'Remove ' + topic);
      rm.onclick = function (ev) {
        ev.stopPropagation();
        window.removeSavedCustomTopic(topic);
      };
      chip.appendChild(btn);
      chip.appendChild(rm);
      bar.appendChild(chip);
    });
  };

  // Initialize on script load & DOMContentLoaded
  var initialCode = readStoredLanguage();
  if (window.GameVariables) {
    window.GameVariables._preGameSelectedLang = initialCode;
    window.GameVariables.SelectedLanguage = initialCode;
  }
  applyDomLanguageAttributes(initialCode);
  window.applyOptionAlignment(window.getOptionAlignment());

  function initPolishControls() {
    syncLanguageUI(window.getGameLanguage());
    window.applyOptionAlignment(window.getOptionAlignment());
    window.setPacingMode(window.getPacingMode(), true);
    window.applyLanguageFontScale(window.getGameLanguage());
    window.renderSavedCustomTopics();
    try {
      if (localStorage.getItem(KEY_LEGEND_KEY) === '1') {
        window.toggleCompactKeyLegend(true);
      }
    } catch (_e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPolishControls);
  } else {
    initPolishControls();
  }
})();
