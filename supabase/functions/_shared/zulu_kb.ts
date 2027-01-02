// ZULU's answer book: ~100 topics, each with the ways real JD players ask it (English, romanized Nepali with
// their spellings like "xa", "hunxa", "kasri", "hlo", and Devanagari) and a checked answer in English (en)
// and romanized Nepali (ne). Used three ways (owner, 9 Nov 2026):
//  1. small talk ("hlo", "thanks", "ok") is answered at once, no AI, so a greeting never gets a hand-off;
//  2. the best matching topics go into the AI prompt as checked answers, so the AI says the JD rule;
//  3. when every AI model fails, the best match is sent instead of "a moderator will reply".
// Keep answers in line with _shared/zulu.ts. Live things (times, seats, your points) stay with the AI.

export interface KBEntry { id: string; q: string; en: string | string[]; ne: string | string[]; dv?: string | string[]; small?: boolean; flag?: boolean }

const K: KBEntry[] = [
  // ── small talk ──
  { id: 'greet', small: true,
    q: 'hi|hello|hlo|helo|hlw|hey|hii|hiii|hy|hlo sir|hello sir|hi sir|hello dai|hlo dai|hi bro|hello bro|hi jd team|hello jd|hi zulu|hello zulu|namaste|namaskar|oi|uo|yo|sup|sir|dai|bro|good morning|good evening|good afternoon|gm|ge|k cha|k xa|के छ|नमस्ते|नमस्कार|हेलो|हाई',
    en: ['Hey! 👋 What do you need: tournaments, a free card, points or something else?', 'Hi! I\'m ZULU from JD Arena. Ask me anything about events, free cards, points or Free Fire.', 'Hello! 👋 How can I help? Tournaments, wallet, free card, challenges, just ask.'],
    ne: ['Namaste! 👋 K help chahiyo: tournament, free card, points ki aru kei?', 'Hello! Ma ZULU, JD Arena ko AI. Tournament, free card, points jun kura sodhnus.', 'Hi bro! 👋 K garna paryo? Tournament, wallet, free card, challenge, jei sodha.'],
    dv: ['नमस्ते! 👋 के मद्दत चाहियो: tournament, free card, points कि अरू केही?'] },
  { id: 'howareyou', small: true,
    q: 'how are you|how r u|hru|how are u|kasto cha|kasto xa|sanchai|sanchai cha|k gardai|k gardai xau|timi kasto xau|tapai lai kasto cha|whats up|wassup|k cha khabar|tapailai kasto chha|कस्तो छ|सन्चै',
    en: ['All good here, ready for some Booyah! 😄 How about you? Playing tonight?', 'Doing great! Just keeping an eye on tonight\'s rooms. What\'s up with you?'],
    ne: ['Ekdam thik cha bro! 😄 Timi kasto? Aaja khelne ho?', 'Sanchai! Aaja ko match ko tayari ma. Tapai lai k help chahiyo?'],
    dv: ['सन्चै छ! 😄 तपाईंलाई कस्तो छ? आज खेल्ने हो?'] },
  { id: 'thanks', small: true,
    q: 'thanks|thank you|thank u|thx|tq|ty|tysm|thanks sir|thank you sir|thanks dai|ok thanks|ok thank you|dhanyabad|dhanyawad|dhanybad|thanks bro|thank you zulu|धन्यवाद|धन्यबाद',
    en: ['Anytime! 🙌 Good luck in your next match.', 'No problem! Ping me if you need anything else.'],
    ne: ['Kei chaina bro! 🙌 Match ma all the best.', 'Hunxa! Aru kei chahiyo bhane sodhnus.'],
    dv: ['केही छैन! 🙌 म्याचमा शुभकामना।'] },
  { id: 'ok', small: true,
    q: 'ok|okay|okk|okey|oky|ok sir|ok dai|ok bro|k|kk|huss|hus|hass|has|hunxa|huncha|hunchha|thik cha|thik xa|la|la thik cha|done|alright|fine|got it|👍|👌|🙏|hmm|hm|oh|ohh|acha|achha|ठिक छ|हुन्छ|हस्',
    en: ['👍 Anything else, just ask.', 'Cool 👍 I\'m here if you need anything.'],
    ne: ['👍 Aru kei bhaye sodhnus hai.', 'Huss 👍 Kei chahiyo bhane ma yahi chu.'],
    dv: ['👍 अरू केही भए सोध्नुहोस्।'] },
  { id: 'bye', small: true,
    q: 'bye|bye bye|gn|good night|gud night|see you later|see ya later|cya|pachi kura garaula|pachi bolaula|jaanchu|ma gaye|tata|शुभ रात्री|बाइ|शुभ रात्रि|फेरि भेटौँला',
    en: ['Bye! 👋 See you in the room.', 'Good night! Rest well and come back for Booyah. 😄'],
    ne: ['Bye bye! 👋 Room ma bhetaula.', 'Good night bro! Bholi Booyah garaula. 😄'],
    dv: ['बाइ बाइ! 👋 Room मा भेटौँला।', 'शुभ रात्रि! भोलि Booyah गरौँला। 😄'] },
  { id: 'overview', q: 'what should i know|what you know|what do you know|tell me about it|tell me about jd|what is jd arena|what is this app|what is this|how it works|how does it work|explain jd|k ho yo|yo k ho|jd arena k ho|ke ke cha|ke garna sakincha|bujhaideu|bujhau|sabai bhana|k k jannu parcha|new player guide|यहाँ के के हुन्छ|सबै कुरा बताउनुहोस्|के के सुविधा छ',
    en: 'JD Arena in short:\n1) Free Fire tournaments every evening (Nepal time): squad, duo and solo. Check the event card for prizes and format.\n2) Join a free event with a free card or 15 points.\n3) Clash Squad challenges any time: 1v1 to 4v4 for points.\n4) Your wallet holds points: load with eSewa, withdraw your wins.\n5) Room ID and password come in notifications about 5 min before the match.\nWhat do you want to start with? /events/',
    ne: 'JD Arena chhito ma:\n1) Har beluka Free Fire tournament: squad, duo, solo. Prize ra format event card ma hera.\n2) Free event ma free card wa 15 points le join.\n3) Jun bela pani Clash Squad challenge: 1v1 dekhi 4v4, points ko lagi.\n4) Wallet ma points: eSewa le load, jiteko withdraw.\n5) Room ID ra password match bhanda 5 min agadi notification ma aaucha.\nKe bata suru garne? /events/',
    dv: 'JD Arena छोटोमा:\n1) हरेक बेलुका Free Fire tournament: squad, duo, solo। Prize र format event card मा हेर्नुहोस्।\n2) Free event मा free card वा 15 पोइन्टले join।\n3) जुनसुकै बेला Clash Squad challenge: 1v1 देखि 4v4, पोइन्टका लागि।\n4) Wallet मा पोइन्ट: eSewa बाट load, जितेको withdraw।\n5) Room ID र password match भन्दा 5 मिनेट अघि notification मा आउँछ।\nकेबाट सुरु गर्ने? /events/' },
  { id: 'whoareyou', small: true,
    q: 'who are you|who r u|are you bot|are you a bot|are you ai|are you human|are you real|real person|is this a bot|bot ho|timi ko ho|tapai ko hunuhuncha|manxe ho|manche ho|manxe ho ki|manxe ho ki kei aru ho|robot ho|zulu ko ho|zulu k ho|what is zulu|ai ho|तिमी को हो|तपाईं को हो',
    en: 'I\'m ZULU, JD Arena\'s AI assistant 🤖 I answer questions about tournaments, free cards, points, challenges and Free Fire 24/7, and I bring in a real JD team member when something needs a person (payments, prizes, disputes).',
    ne: 'Ma ZULU, JD Arena ko AI assistant ho 🤖 Tournament, free card, points, challenge ra Free Fire ko kura 24 ghanta answer garchu. Payment, prize, dispute jasto kura ma JD team ko manxe bolauchu.',
    dv: 'म ZULU, JD Arena को AI assistant हुँ 🤖 Tournament, free card, points र Free Fire का कुरा २४ घण्टा जवाफ दिन्छु। Payment, prize जस्ता कुरामा JD team को मान्छे बोलाउँछु।' },
  { id: 'whomade', q: 'who made you|who built you|who created you|who made zulu|timi lai kasle banayo|kasle banayo|jd ko owner ko ho|owner ko ho|jd ko malik ko ho|who is the owner|who is prabin|ayer fire ko ho|who runs jd|admin ko ho|कसले बनाएको|तिमीलाई कसले बनायो|मालिक को हो',
    en: 'JD Esports Arena is run by Prabin Ayer (@jdesportsarena on TikTok), and he built me, ZULU, to help players any time of day.',
    ne: 'JD Esports Arena Prabin Ayer (TikTok ma @jdesportsarena) le chalaunu hunchha, ra mailai ZULU pani unai le banaunu bhako ho, players lai 24 ghanta help garna.',
    dv: 'JD Esports Arena Prabin Ayer (TikTok मा @jdesportsarena) ले चलाउनुहुन्छ। मलाई, ZULU लाई, पनि उहाँले नै players लाई 24 घण्टा मद्दत गर्न बनाउनुभएको हो।' },
  { id: 'nepali', small: true, q: 'can you speak nepali|nepali ma bola|nepali ma bolnus|nepali aauxa|nepali aaucha|nepali bujhchau|nepali ma kura garau|nepali ma kura gara|nplai ma kura garau|speak nepali|nepali bolna aaucha|nepali ma bolnu|nepali ma bol|नेपाली आउँछ|नेपाली बोल्छौ|नेपालीमा बोल',
    en: 'Yes! I speak Nepali too. Write to me however you like: English, Nepali or romanized Nepali.',
    ne: 'Aaucha ni! 😄 Nepali, English, jasari lekhe pani bujhchu. K sodhne ho, bhannus.',
    dv: 'आउँछ नि! 😄 नेपाली, English, जसरी लेखे पनि बुझ्छु। के सोध्ने हो, भन्नुहोस्।' },
  { id: 'joke', q: 'tell me a joke|joke sunau|joke bhana|euta joke|make me laugh|hasau|funny kura|जोक भन|जोक सुनाउ|हँसाउ',
    en: ['Why did the squad bring a ladder to the match? To reach the top of the leaderboard. 😄', 'My favourite exercise? Running from the zone. 🏃‍♂️'],
    ne: ['Zone le pani hamro team lai jasto chito daudauna sakdaina. 😄', 'Gloo wall jasto strong friendship chahiyo bro, 1 second ma pani tutdaina. 😄'],
    dv: ['Zone ले पनि हाम्रो team लाई जस्तो छिटो दौडाउन सक्दैन। 😄', 'Gloo wall जस्तो बलियो साथी चाहियो, 1 सेकेन्डमा पनि नटुट्ने। 😄'] },
  { id: 'bored', q: 'bored|i am bored|boring|kei garna chaina|time pass|bore bhayo|bore lagyo|k garu|बोर लाग्यो|के गरौँ बोर भयो',
    en: 'Bored? Try a Clash Squad challenge: 1v1 up to 4v4 for points, it\'s the quickest way to play and win. /challenges/',
    ne: 'Bore lagyo? Clash Squad challenge khela: 1v1 dekhi 4v4 samma points ko lagi, sabai bhanda chito khelne ra jitne tarika. /challenges/',
    dv: 'बोर लाग्यो? Clash Squad challenge खेल्नुहोस्: 1v1 देखि 4v4 सम्म, पोइन्टका लागि। सबैभन्दा छिटो खेल्ने तरिका यही हो। /challenges/' },

  // ── the app and getting started ──
  { id: 'whatisjd', q: 'what is jd|what is jd arena|what is jd esports|jd esports k ho|jd arena k ho|yo app k ho|what is this app|what is this site|yo k ho|yo site k ho|jd k ho|how does jd work|jd kasari chalcha|जेडी एरिना के हो|यो साइट के हो|यो एप के हो',
    en: 'JD Esports Arena is a Free Fire tournament platform in Nepal: join BR tournaments (free with a card or 15 points, or paid), play Clash Squad challenges for points, and prizes go straight into your JD wallet. Start at /events/',
    ne: 'JD Esports Arena Nepal ko Free Fire tournament platform ho: BR tournament join gara (free card wa 15 points, ki paid), Clash Squad challenge khela, prize sidhai JD wallet ma aaucha. /events/',
    dv: 'JD Esports Arena नेपालको Free Fire tournament platform हो: BR tournament मा join गर्नुहोस् (free card वा 15 पोइन्ट, वा paid), Clash Squad challenge खेल्नुहोस्, prize सिधै JD wallet मा आउँछ। /events/' },
  { id: 'newplayer', q: 'i am new|new player|new user|naya ho|ma naya hu|first time|how to start|kaha bata suru garne|suru kasari garne|start garne kasari|help me start|guide me|k garnu parcha|naya player|मैले कसरी सुरु गर्ने|म नयाँ हुँ|नयाँ खेलाडी|कसरी सुरु गर्ने',
    en: 'Welcome! 1) Install the app from /download/ (Android) or use jdesport.co.uk on iPhone. 2) Sign up. 3) Add your Free Fire UID and name in your profile (new players get 1 welcome free card). 4) Open /events/, tap Join, enter your squad. 5) Tap "Confirm you\'re playing" before the event. The room ID arrives in notifications about 5 minutes before the match.',
    ne: 'Swagat cha! 1) Android ma /download/ bata app install gara (iPhone ma jdesport.co.uk). 2) Sign up gara. 3) Profile ma Free Fire UID ra name hala (naya player le 1 welcome free card paucha). 4) /events/ ma Join thichera squad hala. 5) Event agadi "Confirm you\'re playing" thich. Room ID match bhanda 5 min agadi notification ma aaucha.',
    dv: 'स्वागत छ! 1) Android मा /download/ बाट app install गर्नुहोस् (iPhone मा jdesport.co.uk)। 2) Sign up गर्नुहोस्। 3) Profile मा Free Fire UID र नाम राख्नुहोस्। 4) /events/ मा Join थिचेर squad राख्नुहोस्। 5) Event अघि "Confirm you\'re playing" थिच्नुहोस्। Room ID match भन्दा 5 मिनेट अघि notification मा आउँछ।' },
  { id: 'download', q: 'download app|download|apk|app kaha paine|app kaha cha|app link|how to download|app download kasari|install app|play store|play store ma cha|jd app|app chahiyo|apk link|app download garne|update app|app update|latest app|एप कहाँ|एप कसरी डाउनलोड गर्ने|एप डाउनलोड|डाउनलोड लिंक',
    en: 'Android: download the JD Arena app from jdesport.co.uk/download/ (it isn\'t on the Play Store; allow "install unknown apps" once). iPhone: just use jdesport.co.uk in Safari. /download/',
    ne: 'Android ko lagi jdesport.co.uk/download/ bata JD Arena app download gara (Play Store ma chaina, "install unknown apps" ek choti allow gara). iPhone ma Safari ma jdesport.co.uk nai chalau. /download/',
    dv: 'Android का लागि jdesport.co.uk/download/ बाट JD Arena app download गर्नुहोस् (Play Store मा छैन, "install unknown apps" एक पटक allow गर्नुहोस्)। iPhone मा Safari मा jdesport.co.uk नै चलाउनुहोस्। /download/' },
  { id: 'iphone', q: 'iphone|ios|apple|iphone ma app|iphone ma kasari|ipad|iphone app chaina|safari|आइफोनमा चल्छ|आइफोन एप|आइफोन',
    en: 'On iPhone and iPad you don\'t need an app: open jdesport.co.uk in Safari, sign in and everything works there.',
    ne: 'iPhone/iPad ma app chahidaina: Safari ma jdesport.co.uk khol, sign in gara, sabai tyahi chalcha.',
    dv: 'iPhone/iPad मा app चाहिँदैन: Safari मा jdesport.co.uk खोलेर sign in गर्नुहोस्, सबै त्यहीँ चल्छ।' },
  { id: 'signup', q: 'create account|sign up|signup|account kasari banaune|account banaune|register account|login kasari|login|log in|how to login|gmail le login|google login|account chaina|account kholne|खाता कसरी खोल्ने|अकाउन्ट कसरी बनाउने|अकाउन्ट बनाउने',
    en: 'Tap Sign in on jdesport.co.uk or in the app and use Google or email + password. Then add your Free Fire UID and in-game name in your profile.',
    ne: 'jdesport.co.uk wa app ma Sign in thich, Google wa email + password le account bana. Ani profile ma Free Fire UID ra in-game name hala.',
    dv: 'jdesport.co.uk वा app मा Sign in थिचेर Google वा email + password ले account बनाउनुहोस्। अनि profile मा Free Fire UID र in-game name राख्नुहोस्।' },
  { id: 'loginerror', q: 'google login not working|google login bhayena|google login hudaina|google sign in not working|google bata login bhayena|login hudaina|login vayena|login bhayena|403|disallowed useragent|sign in problem|cant login|cannot login|login error|login garna mildaina|account khuldaina|लगइन भएन|लगइन हुँदैन|गुगल लगइन भएन',
    en: 'If Google sign-in fails (403 disallowed_useragent), you opened the site inside TikTok/Facebook/Messenger. Open jdesport.co.uk in Chrome (⋮ menu > Open in browser), use the JD app, or log in with email and password.',
    ne: 'Google login bhayena (403) bhane TikTok/Facebook bhitra site kholeko ho. Chrome ma jdesport.co.uk khol (⋮ > Open in browser), JD app chalau, wa email + password le login gara.',
    dv: 'Google login भएन (403) भने TikTok/Facebook भित्रै site खोल्नुभएको हो। Chrome मा jdesport.co.uk खोल्नुहोस् (⋮ > Open in browser), JD app चलाउनुहोस्, वा email + password ले login गर्नुहोस्।' },
  { id: 'forgotpw', q: 'forgot password|password birsiye|password birse|reset password|password change|password bhulye|password k thiyo|पासवर्ड बिर्सिएँ|पासवर्ड बिर्से|पासवर्ड रिसेट',
    en: 'Tap Sign in > Forgot password and we email you a reset link. If you signed up with Google, just use Continue with Google.',
    ne: 'Sign in > Forgot password thich, email ma reset link aaucha. Google le account banako bhaye Continue with Google thiche hunchha.',
    dv: 'Sign in > Forgot password थिच्नुहोस्, email मा reset link आउँछ। Google ले account बनाएको भए Continue with Google थिचे हुन्छ।' },
  { id: 'uid', q: 'game uid|add uid|uid kaha halne|uid change|in game name|ign change|ign|name change|uid halne|ff uid|free fire id|id halne|mero uid|युआइडी कहाँ राख्ने|युआइडी कसरी बदल्ने|युआइडी',
    en: 'Open Profile: the Free Fire ID card is at the top. Type your Free Fire UID and in-game name and tap Save. Hosts check it in the room. /profile/',
    ne: 'Profile kholnu: mathi Free Fire ID card cha. Free Fire UID ra in-game name lekhera Save thich. Host le room ma tyo check garcha. /profile/',
    dv: 'Profile खोल्नुहोस्: माथि Free Fire ID card छ। Free Fire UID र in-game name लेखेर Save थिच्नुहोस्। Host ले room मा त्यही जाँच्छ। /profile/' },
  { id: 'blackscreen', q: 'black screen|app open hudaina|app wont open|app not opening|app black|black screen aayo|app khulena|app khuldaina|app crash|white screen|loading matra|app not working|app chaldaina|app hang|app bigriyo|blank screen|kei dekhindaina|एप कालो देखिन्छ|एप खुलेन|कालो स्क्रिन',
    en: 'Update the app from /download/ (remove the old one first if it still shows black), then open it and sign in again. If it\'s still blank, use jdesport.co.uk in Chrome meanwhile.',
    ne: '/download/ bata latest app download gara (black nai dekhaye purano delete garera install gara), ani pheri sign in gara. Ajhai blank bhaye Chrome ma jdesport.co.uk chalau.',
    dv: '/download/ बाट latest app download गर्नुहोस् (अझै कालो देखिए पुरानो delete गरेर install गर्नुहोस्), अनि फेरि sign in गर्नुहोस्। अझै खाली देखिए Chrome मा jdesport.co.uk चलाउनुहोस्।' },
  { id: 'notif', q: 'notification aayena|no notification|notification audaina|alerts not coming|room id notification|notification off|notification kasari|no alerts|alert aayena|sound aayena|नोटिफिकेसन आएन|नोटिफिकेसन आउँदैन|अलर्ट आएन',
    en: 'Update the app from /download/, sign in inside the app and tap Allow. Then check phone Settings > Apps > JD Arena > Notifications is on (Xiaomi/Oppo/Vivo/Realme: allow Autostart and set Battery to No restrictions).',
    ne: '/download/ bata app update gara, app bhitra sign in garera Allow thich. Phone Settings > Apps > JD Arena > Notifications on cha ki hera (Xiaomi/Oppo/Vivo: Autostart allow, Battery "No restrictions").',
    dv: '/download/ बाट app update गर्नुहोस्, app भित्र sign in गरेर Allow थिच्नुहोस्। Phone Settings > Apps > JD Arena > Notifications on छ कि हेर्नुहोस् (Xiaomi/Oppo/Vivo: Autostart allow, Battery "No restrictions")।' },
  { id: 'friend', q: 'add friend|friend kasari add|squad banaune|team banaune|team kasari banaune|squad kasari banaune|friend add garne|squad ma add|teammate add|add teammate|squad banaun lai add friend|how to make squad|साथी कसरी थप्ने|साथी थप्ने|टिममेट चाहियो',
    en: 'Use the Add friend option in Messages to add players and make your squad, or share the app with your Free Fire friends. In a tournament the captain joins and puts all 4 players in "Verify your squad".',
    ne: 'Messages ma Add friend option bata friend add garera squad bana, wa Free Fire ka saathi lai app share gara. Tournament ma captain le join garera "Verify your squad" ma 4 jana ko name/UID halcha.',
    dv: 'Messages मा Add friend बाट साथी थपेर squad बनाउनुहोस्, वा Free Fire का साथीलाई app share गर्नुहोस्। Tournament मा captain ले join गरेर "Verify your squad" मा 4 जनाको name/UID राख्छ।' },
  { id: 'solo', q: 'i am alone|squad chaina|team chaina|solo khelna|ekla khelne|ma eklai chu|ekla|no squad|no team|friend chaina|solo khelna milcha|eutai chu|म एक्लै छु|स्क्वाड छैन|एक्लै खेल्न मिल्छ',
    en: 'No squad yet? Look for Solo events on /events/, or play 1v1 Clash Squad challenges for points on your own. /challenges/',
    ne: 'Squad chaina? /events/ ma Solo event hera, natra 1v1 Clash Squad challenge khelera points jitna sakchau. /challenges/',
    dv: 'Squad छैन? /events/ मा Solo event हेर्नुहोस्, नत्र 1v1 Clash Squad challenge खेलेर पोइन्ट जित्न सक्नुहुन्छ। /challenges/' },
  { id: 'logo', q: 'logo change|logo update|logo dekhena|logo change vayena|logo kasari halne|squad logo|team logo|logo milaidinu|logo bigriyo|लोगो कसरी बदल्ने|लोगो परिवर्तन|लोगो',
    en: 'Your saved squad logo is used from your next event; an event you already joined keeps the old one. Change it when you join (tap Change).',
    ne: 'Naya logo next event dekhi aaucha; already join gareko event ma purano nai rahancha. Join garda Change thichera logo change gara.',
    dv: 'नयाँ logo अर्को event देखि देखिन्छ; पहिल्यै join गरेको event मा पुरानै रहन्छ। Join गर्दा Change थिचेर logo बदल्नुहोस्।' },
  { id: 'squadname', q: 'squad name change|team name change|name change garne|squad ko name|team ko naam|naam change|स्क्वाडको नाम बदल्ने|टिमको नाम बदल्ने',
    en: 'You can change your squad name and line-up in "Verify your squad" on your ticket until the room details are sent.',
    ne: 'Ticket ko "Verify your squad" ma room details nao aaunjel squad name ra line-up change garna milcha.',
    dv: 'Ticket को "Verify your squad" मा room details नआउन्जेल squad name र line-up बदल्न मिल्छ।' },

  // ── tournaments ──
  { id: 'join', q: 'how to join|join kasari|join kasari garne|tournament ma kasari|tournament join|register kasari|entry kasari|kasari khelne|how to play|how to register|tournament kasari khelne|join garne|khelna kasari|मैले कसरी join गर्ने|कसरी जोइन गर्ने|टुर्नामेन्ट कसरी खेल्ने|जोइन गर्ने|इभेन्टमा कसरी जोइन',
    en: 'Open /events/, tap Join on an event, enter your squad name, device and WhatsApp once, pick a free card or 15 points (free events), tick the rules and tap Confirm & join. Then tap "Confirm you\'re playing" 48h to 24h before the start.',
    ne: '/events/ khol, event ma Join thich, squad name, device ra WhatsApp hal, free card wa 15 points chhan (free event), rules tick garera Confirm & join. Ani start bhanda 48h dekhi 24h agadi "Confirm you\'re playing" thich.',
    dv: '/events/ खोल्नुहोस्, event मा Join थिच्नुहोस्, squad name, device र WhatsApp राख्नुहोस्, free card वा 15 पोइन्ट छान्नुहोस् (free event), rules tick गरेर Confirm & join थिच्नुहोस्। अनि start भन्दा 48 देखि 24 घण्टा अघि "Confirm you\'re playing" थिच्नुहोस्।' },
  { id: 'free', q: 'free tournament|free ma khelna|i want to play free|free entry|free event|free match|paisa bina|without money|free ma join|free scrim|free ma khelne|free hunxa|फ्री टुर्नामेन्ट|फ्री इभेन्ट|सित्तैमा खेल्न मिल्छ',
    en: 'Free events need a free card or 15 points (you pick when joining) and pay a Rs 175 prize (50/30/20: Rs 88 / 52 / 35). You can earn a card at /wallet/#promo.',
    ne: 'Free event ma free card wa 15 points lagcha (join garda chhannu) ra prize Rs 175 (50/30/20: Rs 88 / 52 / 35). Card /wallet/#promo bata kamauna sakincha.',
    dv: 'Free event मा free card वा 15 पोइन्ट लाग्छ (join गर्दा छान्नुहोस्) र prize Rs 175 (50/30/20: Rs 88 / 52 / 35)। Card /wallet/#promo बाट कमाउन सकिन्छ।' },
  { id: 'freecard', q: 'free card|free card kasari|free card kasari paune|card kasari paune|ticket kasari paune|free ticket|free card chahiyo|card dinu|free card dinu|voucher|free entry card|card kaha bata|फ्री कार्ड कसरी पाउने|फ्री कार्ड|कार्ड कसरी कमाउने',
    en: 'Your first free card: follow @jdesportsarena on TikTok, comment on and repost 3 of our videos with your JD username in each comment, then send it in Wallet > Free entry. After that, each card needs your own video about JD Arena showing how to download it. A mod checks and adds the card. /wallet/#promo',
    ne: 'Pahilo free card: TikTok ma @jdesportsarena follow gara, 3 ota video ma JD username lekhera comment ra repost gara, ani Wallet > Free entry ma pathau. Tyespachi har card ko lagi JD Arena ko download garne tarika dekhaune aafno video chahincha. Mod le check garera card dincha. /wallet/#promo',
    dv: 'पहिलो free card: TikTok मा @jdesportsarena follow गर्नुहोस्, 3 वटा video मा JD username लेखेर comment र repost गर्नुहोस्, अनि Wallet > Free entry मा पठाउनुहोस्। त्यसपछि हरेक card का लागि JD Arena download गर्ने तरिका देखाउने आफ्नै video चाहिन्छ। Mod ले जाँचेर card दिन्छ। /wallet/#promo' },
  { id: 'freecardmissing', q: 'free card not received|card aayena|ticket aayena|free card aayena|maile follow gare|follow like comment repost gareko|card pako chaina|ticket aaile samma aayena|card kina aayena|repost gare tara|follow gareko xu|फ्री कार्ड आएन|कार्ड आएन|कार्ड पाइन',
    en: 'Did you send it in Wallet > Free entry (/wallet/#promo)? A mod checks each claim by hand, so it can take a while. The follow card is only once per player; later cards need a video about JD Arena.',
    ne: 'Wallet > Free entry (/wallet/#promo) ma pathayau? Mod le haat le check garcha, ali time lagna sakcha. Follow wala card ek choti matra paincha; tyespachi video chahincha.',
    dv: 'Wallet > Free entry (/wallet/#promo) मा पठाउनुभयो? Mod ले हातैले जाँच्छ, अलि समय लाग्न सक्छ। Follow को card एक पटक मात्र पाइन्छ; त्यसपछि video चाहिन्छ।' },
  { id: 'welcomecard', q: 'welcome card|welcome gift|naya player card|new player card|first card free|welcome bonus|signup bonus|वेलकम कार्ड|पहिलो गेम फ्री',
    en: 'The welcome card and free first game have ended. New players pay the entry points shown on the event. Free cards for free events can be earned at /wallet/#promo.',
    ne: 'Welcome card ra pahilo free game aba banda bhayo. Naya player le pani event ma dekhaeko entry points tirnu parcha. Free event ko card /wallet/#promo bata kamauna sakincha.',
    dv: 'Welcome card र पहिलो free game अहिले बन्द भयो। नयाँ player ले पनि event मा देखाइएको entry पोइन्ट तिर्नुपर्छ। Free event को card /wallet/#promo बाट कमाउन सकिन्छ।' },
  { id: 'fifteen', q: '15 points|15 point|15 point kina|15 points katyo|why 15 points|points le join|points bata join|15 ma join|किन १५ पोइन्ट|१५ पोइन्ट लाग्छ|पन्ध्र पोइन्ट',
    en: 'Free events ask for a free card or 15 points, your choice when joining. If the event is cancelled or you withdraw 24h+ before, the 15 come back.',
    ne: 'Free event ma free card wa 15 points, join garda aafai chhannu. Event cancel bhaye wa 24h agadi withdraw garda 15 points pharkancha.',
    dv: 'Free event मा free card वा 15 पोइन्ट, join गर्दा आफैँ छान्नुहोस्। Event cancel भए वा 24 घण्टा अघि withdraw गरे 15 पोइन्ट फर्कन्छ।' },
  { id: 'slotplease', flag: false, q: 'slot dinu|slot dinu na|slot dinus|join gardinu|join gardinu na|mero team lai haldinu|entry dinu|entry gardinu|malai slot|slot chahiyo|give me slot|add my team|team halidinu|add garidinu|ma lai ni haldinu|ticket dinu|slot milaidinu|entry gardinna|haldinu|team haldinu|mero team lai ni haldinu|hamro team lai entry|स्लट दिनुहोस्|स्लट चाहियो|मेरो टिम राखिदिनुहोस्',
    en: 'Mods can\'t add squads by hand: join yourself from /events/ with a free card or 15 points. If it\'s full, join the waitlist and tap "Pay 20 points for a place" on your ticket.',
    ne: 'Mod le haat le team haldina mildaina: /events/ bata aafai join gara (free card wa 15 points). Full bhaye waitlist ma basera ticket ma "Pay 20 points for a place" thich.',
    dv: 'Mod ले हातैले team राखिदिन मिल्दैन: /events/ बाट आफैँ join गर्नुहोस् (free card वा 15 पोइन्ट)। Full भए waitlist मा बसेर ticket मा "Pay 20 points for a place" थिच्नुहोस्।' },
  { id: 'full', q: 'full|event full|slot full|seat full|waitlist|waiting list|line ma|waitlist ma|full bhayo|slot khali cha|slot khali xa|khali slot|space cha|seat left|इभेन्ट भरियो|स्लट भरियो|वेटलिस्ट',
    en: 'When an event is full you go on the waitlist. In free events the waitlist doesn\'t move up for free: tap "Pay 20 points for a place" on your ticket (closes 30 min before). Paid events move up automatically.',
    ne: 'Event full bhaye waitlist ma parcha. Free event ma free ma mathi aaudaina: ticket ma "Pay 20 points for a place" thich (30 min agadi band). Paid event ma aafai mathi aaucha.',
    dv: 'Event full भए waitlist मा परिन्छ। Free event मा सित्तैमा माथि आइँदैन: ticket मा "Pay 20 points for a place" थिच्नुहोस् (30 मिनेट अघि बन्द)। Paid event मा आफैँ माथि आइन्छ।' },
  { id: 'confirm', q: 'confirm|confirm playing|confirm garne|confirm kasari|ready|squad ready|we are ready|ready cha|confirm you re playing|confirm garnu parcha|confirm kina|कन्फर्म कसरी गर्ने|कन्फर्म गर्ने|कन्फर्म',
    en: 'Tap "Confirm you\'re playing" on your ticket (home page event card). It opens 48h before start and must be done by 24h before, or the seat goes to the waitlist.',
    ne: 'Ticket ma (home page event card) "Confirm you\'re playing" thich. Start bhanda 48h agadi khulcha, 24h agadi samma garena bhane seat waitlist lai jancha.',
    dv: 'Ticket मा (home page को event card) "Confirm you\'re playing" थिच्नुहोस्। Start भन्दा 48 घण्टा अघि खुल्छ, 24 घण्टा अघिसम्म नगरे seat waitlist लाई जान्छ।' },
  { id: 'removed', q: 'removed|mero team hatayo|squad removed|kina hatayo|why removed|nikaliyo|event bata hatayo|ticket gayo|slot gayo|मेरो टिम हटायो|टिम किन हट्यो|स्लटबाट हटायो',
    en: 'Squads are removed when they don\'t tap "Confirm you\'re playing" by 24h before the start, and their entry comes back. Check your Alerts and /wallet/ history for the exact reason and refund.',
    ne: 'Start bhanda 24h agadi samma "Confirm you\'re playing" nathiche team hatcha, entry pharkancha. Exact karan ra refund Alerts ra /wallet/ history ma hera.',
    dv: 'Start भन्दा 24 घण्टा अघिसम्म "Confirm you\'re playing" नथिचे team हट्छ, entry फर्कन्छ। खास कारण र refund Alerts र /wallet/ history मा हेर्नुहोस्।' },
  { id: 'roomid', q: 'room id|room id kaha|password kaha|room code|room id kaha aaucha|how to see room id|id pass|id password|room kaile aaucha|room id aayena|room pass|id pass kaha|room code kasari paune|password kaile|where password|where is the password|password shown|password kaha dekhincha|id pass kaha aaucha|रुम आइडी कहिले आउँछ|रुम आइडी|रुम पासवर्ड|रुम आइडी आएन',
    en: 'The Room ID and password come about 5 minutes before the match: in a notification, in Alerts (Messages) and on your ticket. Keep the app open and alerts on.',
    ne: 'Room ID ra password match bhanda 5 min agadi aaucha: notification, Messages ko Alerts ra ticket ma. App kholera alert on rakha.',
    dv: 'Room ID र password match भन्दा 5 मिनेट अघि आउँछ: notification, Messages को Alerts र ticket मा। App खोलेर alert on राख्नुहोस्।' },
  { id: 'slotnum', q: 'slot number|which slot|kun slot|mero slot|slot kaha|seat number|kun seat|slot kati|position number|मेरो स्लट नम्बर|स्लट नम्बर कति',
    en: 'Your slot number is on your ticket and in the room notification. Sit in the seat that matches it in the custom room.',
    ne: 'Slot number ticket ra room notification ma huncha. Custom room ma tyahi number ko seat ma basa.',
    dv: 'Slot number ticket र room notification मा हुन्छ। Custom room मा त्यही number को seat मा बस्नुहोस्।' },
  { id: 'enter10', q: 'late|room ma late|kati time samma|10 minute|room ma kaile basne|late bhaye|late join|रुममा कहिले पस्ने|रुममा कति समयमा पस्ने',
    en: 'Enter the room within 10 minutes of the Room ID being shared, with your full squad together, in your slot\'s seat.',
    ne: 'Room ID aaye pachi 10 min bhitra pura squad sangai room ma basa, aafno slot ko seat ma.',
    dv: 'Room ID आएपछि 10 मिनेटभित्र पूरै squad सँगै room मा बस्नुहोस्, आफ्नो slot को seat मा।' },
  { id: 'csrules', q: 'clash squad rules|clash squad rule|cs rules|cs rule|challenge rules|challenge rule|1 hp room|one hp|emulator challenge|challenge emulator|laptop challenge|challenge note rule|rule broken challenge|fine points rule|oscar allowed|च्यालेन्ज नियम|क्ल्यास स्क्वाड नियम|च्यालेन्जको नियम के हो',
    en: 'Clash Squad challenge rules:\n1) Mobile only: no laptop, PC or emulator.\n2) The room must match the challenge. Everything else stays on default, so no 1 HP rooms. The room maker sends a screenshot of the room settings in the chat before round 1.\n3) The challenge note is a rule ("no Oscar" means no Oscar).\n4) Orion, Sonia, Dimitri and Ryden are banned.\n5) Only the real players on their own Free Fire UID.\n6) Leaving the match = you lose. No glitches, no side deals.\nBroke a rule? Tap "They broke the rule" with proof. A mod can refund both, fine the rule breaker up to 20 points (paid to you), or lock or ban them.\nAll rules: /rules/#clash-squad',
    ne: 'Clash Squad challenge rules:\n1) Mobile matra: laptop, PC, emulator chaldaina.\n2) Room challenge ko setting jastai hunu parcha. Aru sabai default, 1 HP room chaldaina. Room banaune le round 1 agadi chat ma room setting ko screenshot pathaunu.\n3) Challenge note pani rule ho ("no Oscar" bhane Oscar chaldaina).\n4) Orion, Sonia, Dimitri ra Ryden ban.\n5) Aafnai Free Fire UID bata aafai khelnu.\n6) Match chhodera gaye = haar. Glitch ra bahira ko deal chaldaina.\nRule todyo? Proof sanga "They broke the rule" thichnus. Mod le dubai refund, rule todne lai 20 points samma fine (tapai lai aaucha), lock wa ban garna sakcha.\nSabai rules: /rules/#clash-squad',
    dv: 'Clash Squad challenge का नियम:\n1) Mobile मात्र: laptop, PC, emulator चल्दैन।\n2) Room challenge को setting जस्तै हुनुपर्छ। अरू सबै default, 1 HP room चल्दैन। Room बनाउनेले round 1 अघि chat मा room setting को screenshot पठाउने।\n3) Challenge note पनि नियम हो ("no Oscar" भने Oscar चल्दैन)।\n4) Orion, Sonia, Dimitri र Ryden ban।\n5) आफ्नै Free Fire UID बाट आफैँ खेल्ने।\n6) Match छोडेर गए हार। Glitch र बाहिरको deal चल्दैन।\nनियम तोड्यो? Proof सहित "They broke the rule" थिच्नुहोस्। Mod ले दुवैलाई refund, नियम तोड्नेलाई 20 पोइन्टसम्म जरिवाना (तपाईंलाई आउँछ), lock वा ban गर्न सक्छ।\nसबै नियम: /rules/#clash-squad' },
  { id: 'teaming', q: 'teaming|team up|teaming garyo|alliance|room id share|share room id|glitch|under map|bug abuse|disconnect restart|restart match|sub player|substitute|emulator allowed|emulator tournament|अर्को टिमसँग मिलेर खेल्ने|टिमिङ गर्यो|ग्लिच गर्यो',
    en: 'More tournament rules:\n- No teaming with other squads: both squads disqualified and banned.\n- Keep the Room ID private: sharing it = disqualified.\n- No glitches (under the map, inside walls): you lose that match\'s points.\n- Emulators are allowed in tournaments (not in challenges). No hacks or macros.\n- No restart for one squad\'s disconnect.\n- Ties: more placement points, then more Booyahs, then more kills, then better place in the last match.\n- Subs: change your line-up in the app before the room opens.\nAll rules: /rules/',
    ne: 'Aru tournament rules:\n- Arko squad sanga teaming: dubai squad disqualify ra ban.\n- Room ID kasai lai nadinu: share gare disqualify.\n- Glitch (map muni, wall bhitra) chaldaina: tyo match ko point jancha.\n- Tournament ma emulator chalcha (challenge ma chaldaina). Hack, macro chaldaina.\n- Eutai squad disconnect bhayo bhane match restart hudaina.\n- Barabar point: dherai placement point, ani dherai Booyah, ani dherai kill, ani last match ko ramro position.\n- Sub: room khulnu agadi app ma line-up change gara.\nSabai rules: /rules/',
    dv: 'अरू tournament नियम:\n- अर्को squad सँग teaming: दुवै squad disqualify र ban।\n- Room ID कसैलाई नदिनुहोस्: share गरे disqualify।\n- Glitch (map मुनि, wall भित्र) चल्दैन: त्यो match को पोइन्ट जान्छ।\n- Tournament मा emulator चल्छ (challenge मा चल्दैन)। Hack, macro चल्दैन।\n- एउटै squad disconnect भए match restart हुँदैन।\n- बराबर पोइन्ट: धेरै placement पोइन्ट, अनि Booyah, अनि kill, अनि अन्तिम match को राम्रो position।\n- Sub: room खुल्नुअघि app मा line-up बदल्नुहोस्।\nसबै नियम: /rules/' },
  { id: 'rules', q: 'tournament rules|rules|rule|niyam|banned character|ban character|kun character ban|which character banned|character ban cha|skill ban|banned skill|orion ban|sonia|dimitri|ryden|ban list character|नियम के के छन्|नियम|टुर्नामेन्ट नियम',
    en: 'The main tournament rules:\n1) Full squad enters the room together, within 10 min of the Room ID, and sits in its slot number.\n2) Banned skills: Orion, Sonia, Dimitri and Ryden.\n3) No two players in a squad with the same active skill.\n4) No zone pushing, no hacks, no rude language.\n5) Join only if you will play: 3 no-shows = 1 month ban.\n6) Standard squad Best of 3 uses placement + kills across 3 matches. JD Solo BR 28 pays Rs 28 per verified kill.\nAll rules with pictures: /rules/',
    ne: 'Main rules:\n1) Pura squad sangai room ma, Room ID aayeko 10 min bhitra, aafno slot number ma basnu parcha.\n2) Ban skill: Orion, Sonia, Dimitri ra Ryden.\n3) Eutai squad ma 2 jana le same active skill chalauna paudaina.\n4) Zone push, hack ra gali ban.\n5) Khelne bhaye matra join: 3 choti nakhele 1 mahina ban.\n6) Squad Best of 3 ma 3 ota match ko placement + kill jodincha. JD Solo BR 28 ma harek verified kill ko Rs 28.\nSabai rules photo sanga: /rules/',
    dv: 'मुख्य नियम:\n1) पूरै squad सँगै room मा, Room ID आएको 10 मिनेटभित्र, आफ्नो slot number मा बस्नुपर्छ।\n2) Ban skill: Orion, Sonia, Dimitri र Ryden।\n3) एउटै squad मा 2 जनाले एउटै active skill चलाउन पाइँदैन।\n4) Zone push, hack र गाली ban।\n5) खेल्ने भए मात्र join: 3 पटक नखेले 1 महिना ban।\n6) Squad Best of 3 मा 3 वटा match को placement + kill जोडिन्छ। JD Solo BR 28 मा हरेक verified kill को Rs 28।\nसबै नियम photo सहित: /rules/' },
  { id: 'roomset', q: 'gun attribute|gun attributes|skill on|character skill|room setting|room settings|custom room setting|zone kasto|full map|रुम सेटिङ के हुन्छ|रुम सेटिङ',
    en: 'Tournament rooms: gun attributes OFF, character skills ON, full map with the normal zone, every match.',
    ne: 'Tournament room: gun attributes OFF, character skill ON, full map normal zone, har match.',
    dv: 'Tournament room: gun attributes OFF, character skill ON, full map normal zone, हरेक match मा।' },
  { id: 'map', q: 'which map|kun map|map kun ho|bermuda|purgatory|kalahari|nexterra|solara|alpine|map kati ota|कुन म्याप हुन्छ|म्याप कुन हो|म्याप',
    en: 'Each event card shows its map. The BR map pool now is Bermuda, Purgatory, Kalahari, NeXTerra and Solara (Alpine was removed).',
    ne: 'Har event card ma map lekheko huncha. Ahile BR map: Bermuda, Purgatory, Kalahari, NeXTerra ra Solara (Alpine hatiyo).',
    dv: 'हरेक event card मा map लेखिएको हुन्छ। अहिलेका BR map: Bermuda, Purgatory, Kalahari, NeXTerra र Solara (Alpine हटाइयो)।' },
  { id: 'noshow', q: 'no show|join gare tara khelena|didnt play|nakhele ke huncha|khelna sakina|absent|miss bhayo|match miss|ban kina|one month ban|जोइन गरेर नखेले के हुन्छ|खेल्न आइन भने के हुन्छ',
    en: 'A squad that joins and doesn\'t play gets a warning and is removed from its other upcoming events; 3 no-shows = banned from JD tournaments for 1 month. Only join if you\'ll play.',
    ne: 'Join garera nakhele warning aaucha ra aru event bata pani hatcha; 3 choti bhaye 1 mahina ban. Khelne bhaye matra join gara.',
    dv: 'Join गरेर नखेले warning आउँछ र अरू event बाट पनि हटिन्छ; 3 पटक भए 1 महिना ban। खेल्ने भए मात्र join गर्नुहोस्।' },
  { id: 'verify', q: 'verify squad|verify|line up|lineup|player name halne|uid halne squad|verify kasari|sub player|substitute|verify garna mildaina|name accept bhayena|स्क्वाड भेरिफाई कसरी गर्ने|स्क्वाड भेरिफाई',
    en: 'Tap "🛡️ Verify your squad" on your ticket: real squad name plus the 4 players (and up to 2 subs) with exact in-game names and UIDs, captain included. Editable until room details go out.',
    ne: 'Ticket ma "🛡️ Verify your squad" thich: squad ko real name ra 4 jana (2 sub samma) ko exact in-game name ra UID, captain pani. Room details naaaunjel edit milcha.',
    dv: 'Ticket मा "🛡️ Verify your squad" थिच्नुहोस्: squad को नाम र 4 जना (2 sub सम्म) को exact in-game name र UID, captain को पनि। Room details नआउन्जेल edit मिल्छ।' },
  { id: 'modes', q: 'solo duo squad|solo event|duo event|squad event|mode|kun mode|4 jana|2 jana|kati jana chahincha|how many players|team ma kati jana|solo or squad|squad or solo|solo ho ki squad|squad ho ki solo|solo ho|squad ho|duo ho|is it solo|is it squad|is it duo|solo match|duo match|solo ma|ekla khelne event|सोलो डुओ कि स्क्वाड|कुन मोड हो|कति जना चाहिन्छ',
    en: 'Each event card shows its mode: Squad (4 players), Duo (2) or Solo (just you, no squad, no line-up to verify). One room holds 12 squads, 24 duos or 48 solo players. Tell me the event name and I will say its mode.',
    ne: 'Event card ma mode lekheko huncha: Squad (4 jana), Duo (2 jana) wa Solo (timi eklai, squad ra verify chahindaina). Eutai room ma 12 squad, 24 duo wa 48 solo. Event ko naam bhana, mode bhanchu.',
    dv: 'Event card मा mode लेखिएको हुन्छ: Squad (4 जना), Duo (2 जना) वा Solo (तपाईं एक्लै, squad र verify चाहिँदैन)। एउटै room मा 12 squad, 24 duo वा 48 solo। Event को नाम भन्नुहोस्, mode भन्छु।' },
  { id: 'groups', q: 'group|groups|semi final|semifinal|grand final|final|stage|group stage|draw|ग्रुप कसरी बन्छ|ग्रुप|सेमी फाइनल|फाइनल कसरी हुन्छ',
    en: 'If more join than one room holds, JD draws random groups 2 hours before the start. Then groups, semi-finals (4+ groups) and a Grand Final where the whole prize is played for. Nobody pays again.',
    ne: 'Eutai room bhanda badi join bhaye start bhanda 2 ghanta agadi random group banchha. Group, semi-final (4+ group) ra Grand Final, prize Grand Final ma. Pheri paisa tirnu pardaina.',
    dv: 'एउटा room भन्दा बढी join भए start भन्दा 2 घण्टा अघि random group बन्छ। Group, semi-final (4+ group) र Grand Final; prize Grand Final मा। फेरि पैसा तिर्नु पर्दैन।' },
  { id: 'scoring', q: 'points system|point system|how points|kati point|point kasari|kill point|placement point|booyah point|1st kati point|scoring|point table|kasari point dincha|kill ko point|पोइन्ट कसरी गणना हुन्छ|एक किलको कति पोइन्ट|पोइन्ट सिस्टम',
    en: 'BR scoring every match: placement points (1st 12, 2nd 9, 3rd 8, 4th 7, 5th 6, 6th 5, 7th 4, 8th 3, 9th 2, 10th 1) plus 1 point per kill. All matches add up; the highest total wins.',
    ne: 'BR ma har match: position point (1st 12, 2nd 9, 3rd 8, 4th 7, 5th 6, 6th 5, 7th 4, 8th 3, 9th 2, 10th 1) + har kill 1 point. Sabai match jodincha, sabai bhanda dherai point wala jitcha.',
    dv: 'BR मा हरेक match: position पोइन्ट (1st 12, 2nd 9, 3rd 8, 4th 7, 5th 6, 6th 5, 7th 4, 8th 3, 9th 2, 10th 1) + हरेक kill 1 पोइन्ट। सबै match जोडिन्छ, सबैभन्दा धेरै पोइन्ट भएको जित्छ।' },
  { id: 'bo3', q: 'best of 3|bo3|best of three|2 jitne jitcha|win 2|2 ota jityo bhane|3 ota match|3 match khelnu parcha|if 3 squad win each one|each win one|sabai le euta jityo|win garyo bhane khatam|who wins 2|2 match jitepachi|बेस्ट अफ थ्री के हो|बेस्ट अफ थ्री',
    en: 'In BR "Best of 3" all 3 matches are always played. It\'s on points, not "first to win 2": placement + kill points from every match add up and the highest total wins. So if 3 squads each win one match, the total points decide. (In Clash Squad, best of 3 means first to win 2.)',
    ne: 'BR ko "Best of 3" ma 3 ota match sabai khelincha. Yo point basis ho, "2 jitne jitcha" haina: har match ko position + kill point jodincha, total dherai wala jitcha. 3 team le euta-euta jite pani total point le decide garcha. (Clash Squad ma chai best of 3 = 2 jitne jitcha.)',
    dv: 'BR को "Best of 3" मा 3 वटै match खेलिन्छ। यो पोइन्टको हिसाब हो, "2 जितेपछि जित" होइन: हरेक match को position + kill पोइन्ट जोडिन्छ, total धेरै हुनेले जित्छ। 3 team ले एक-एक जिते पनि total पोइन्टले decide गर्छ। (Clash Squad मा चाहिँ best of 3 = 2 जित्नेले जित्छ।)' },
  { id: 'matches', q: 'kati ota match|how many matches|kati match|match kati ota|how many games|kati game|kati round|कति म्याच हुन्छ|कति वटा म्याच',
    en: 'The event card shows how many matches (e.g. "BR · Best of 3" = 3 matches). All of them are played and the points add up.',
    ne: 'Event card ma kati match lekheko huncha (jastai "BR · Best of 3" = 3 match). Sabai khelincha ra point jodincha.',
    dv: 'Event card मा कति match लेखिएको हुन्छ (जस्तै "BR · Best of 3" = 3 match)। सबै खेलिन्छ र पोइन्ट जोडिन्छ।' },
  { id: 'tie', q: 'same point|equal point|tie|tie break|tiebreak|draw|barabar point|point same bhaye|tie bhaye|पोइन्ट बराबर भए|बराबर पोइन्ट भए को जित्छ',
    en: 'Equal points? The tie is broken in this order: 1) more placement points (from finishing positions, not kills; from 22 Nov 2026), 2) more Booyahs (1st places), 3) more kills, 4) better place in the last match. If you think your result is wrong, send a screenshot in the JD Esports chat (Messages) within 1 hour. /rules/#ties',
    ne: 'Point barabar bhaye: 1) dherai placement point (position ko point, kill haina; 22 Nov 2026 dekhi), 2) dherai Booyah, 3) dherai kill, 4) last match ma ramro position bhayeko squad mathi. Result galat lagyo bhane 1 ghanta bhitra JD Esports chat (Messages) ma screenshot pathau. /rules/#ties',
    dv: 'पोइन्ट बराबर भए: 1) धेरै placement पोइन्ट (position को, kill होइन), 2) धेरै Booyah, 3) धेरै kill, 4) अन्तिम match मा राम्रो position भएको squad माथि। Result गलत लागे 1 घण्टाभित्र JD Esports chat (Messages) मा screenshot पठाउनुहोस्। /rules/#ties' },
  { id: 'prize', q: 'prize|prize kati|prize money|1st prize|2nd prize|3rd prize|prize distribution|prize kasari bandcha|prize split|reward|reward kati|kati paincha|winner lai kati|prize pool|पुरस्कार कति छ|पुरस्कार|इनाम कति',
    en: 'JD Solo BR 28 pays Rs 28 per verified kill. Standard JD placement prizes split 50% / 30% / 20% for 1st, 2nd and 3rd. Free events pay Rs 175: Rs 88, Rs 52 and Rs 35. Partner-host events are paid by that host.',
    ne: 'JD Solo BR 28 ma harek verified kill ko Rs 28. JD ko placement prize 1st 50%, 2nd 30%, 3rd 20%. Free event ko Rs 175: Rs 88, Rs 52 ra Rs 35. Partner host ko event ko prize tyo host le nai dincha.',
    dv: 'JD Solo BR 28 मा हरेक verified kill को Rs 28। JD को placement prize 1st 50%, 2nd 30%, 3rd 20%। Free event को Rs 175: Rs 88, Rs 52 र Rs 35। Partner host को event को prize त्यही host ले दिन्छ।' },
  { id: 'prizewhere', q: 'i won but no prize|prize not received|won but prize not received|prize kaha aaucha|prize aayena|prize kaile|prize kasari paune|prize money kaha|jiteko paisa|prize pako chaina|winner prize|prize wallet|how will i get the prize|how will i get prize pool|how can we get prize pool|how to get prize|send qr for prize|qr code for prize|prize pool kasari paune|पुरस्कार कहिले आउँछ|इनाम आएन|पुरस्कार आएन',
    en: 'JD prizes are paid automatically into your points wallet when results are published; check /wallet/ history. Then withdraw to eSewa from the wallet. If it\'s missing, write in the JD Esports chat (Messages) with the event name and a screenshot.',
    ne: 'Result publish huna sath JD prize aafai points wallet ma aaucha; /wallet/ history hera. Ani wallet bata eSewa ma withdraw gara. Aayena bhane JD Esports chat (Messages) ma event ko naam ra screenshot pathau.',
    dv: 'Result publish हुनेबित्तिकै JD prize आफैँ पोइन्टमा wallet मा आउँछ; /wallet/ history हेर्नुहोस्। अनि wallet बाट eSewa मा withdraw गर्नुहोस्। आएन भने JD Esports chat (Messages) मा event को नाम र screenshot पठाउनुहोस्।', flag: true },
  { id: 'results', q: 'result|results|result kaha|who won|ko jityo|winner ko|standings|result aayo|result kaile|point table kaha|result kati time|result kati time lagcha|result kati bela|when result|when will result come|result time|result kaile aaucha|result kahile aaucha|नतिजा कहाँ हेर्ने|नतिजा|कसले जित्यो',
    en: 'Results go up on the home page and in your Alerts after each event; the season table is at /leaderboard.html',
    ne: 'Har event pachi result home page ra Alerts ma aaucha; season table /leaderboard.html ma.',
    dv: 'हरेक event पछि result home page र Alerts मा आउँछ; season table /leaderboard.html मा।' },
  { id: 'leaderboard', q: 'leaderboard|rank|ranking|top team|season ranking|mero rank|लिडरबोर्ड कहाँ छ|मेरो र्‍याङ्क|लिडरबोर्ड',
    en: 'The season leaderboard (squad events only) is at /leaderboard.html. Your own rank and stats are on /profile/.',
    ne: 'Season leaderboard (squad event matra) /leaderboard.html ma. Aafno rank ra stats /profile/ ma.',
    dv: 'Season leaderboard (squad event मात्र) /leaderboard.html मा। आफ्नो rank र stats /profile/ मा।' },
  { id: 'adminplay', q: 'jd esports team|jd esports ko team|jd ko count|jd esports le prize|admin khelcha|admin plays|owner plays|admin le khelyo|ancient ogs|admin ko team|admin cheat|admin le prize|is it fair admin|एडमिन किन खेल्छ|मालिक पनि खेल्छ',
    en: 'The owner sometimes plays just for fun with the same rules and never takes a prize: if his squad places, that prize goes to the next squad and everyone below moves up. From 16 Nov 2026 to 3 Jan 2027 he is not playing: JD ESPORTS is his teammates on mobile and is paid like any other squad.',
    ne: 'Owner kahile kahi ramailo ko lagi same rule ma khelnu huncha, tara prize kahile lidainan: unko team top ma aaye prize arko team lai jancha, tala ka sabai ek step mathi.',
    dv: 'Owner कहिलेकाहीँ रमाइलोका लागि उही नियममा खेल्नुहुन्छ, तर prize कहिल्यै लिनुहुन्न: उहाँको team top मा आए prize अर्को team लाई जान्छ, तलका सबै एक step माथि।' },
  { id: 'host', q: 'host|hosted by|host ko event|partner host|host event|bs gaming|host le prize|host ko prize|scrim host|host ko scrim|पार्टनर होस्ट के हो|होस्ट को हो',
    en: 'Events marked "Hosted by @name" are run by a partner scrim host on JD Arena. You join like a free event (card or 15 points), and that host runs the room and pays the prize directly, not JD.',
    ne: '"Hosted by @name" bhayeko event partner scrim host le chalaucha. Free event jastai join huncha (card wa 15 points), room ra prize tyo host le nai handle garcha, JD le haina.',
    dv: '"Hosted by @name" भएको event partner scrim host ले चलाउँछ। Free event जस्तै join हुन्छ (card वा 15 पोइन्ट), room र prize त्यही host ले हेर्छ, JD ले होइन।' },
  { id: 'becomehost', q: 'become host|host banna|host banaidinu|host hunu|i want to host|scrim host banna|host kasari banne|host role|होस्ट कसरी बन्ने|म होस्ट बन्न चाहन्छु',
    en: 'JD invites scrim hosts to run events here. Send your TikTok ID and the email on your JD account, and the JD team will look at it (no promise).',
    ne: 'JD le scrim host lai invite garcha. Aafno TikTok ID ra JD account ko email pathau, JD team le herchha (pakka bhanna sakdina).',
    dv: 'JD ले scrim host लाई invite गर्छ। आफ्नो TikTok ID र JD account को email पठाउनुहोस्, JD team ले हेर्छ (पक्का भन्न सक्दिनँ)।', flag: true },
  { id: 'becomemod', q: 'become mod|mod banna|mod banaidinu|moderator|mod kasari|mod chahiyo|mod hunu|मोड कसरी बन्ने|मलाई मोड बनाउनुहोस्',
    en: 'JD picks mods from its best promoters (players who make videos about JD Arena). It\'s never guaranteed; the owner decides.',
    ne: 'JD ko best promoter (JD ko video banaune) haru madhye bata mod chhaniyo. Pakka hudaina, owner le decide garnu huncha.',
    dv: 'JD का राम्रा promoter (JD को video बनाउने) मध्येबाट mod छानिन्छ। पक्का हुँदैन, owner ले decide गर्नुहुन्छ।' },
  { id: 'cancelled', q: 'cancel|cancelled|event cancel|match cancel|tournament cancel|cancel bhayo|cancel kina|refund cancel|game cancel|इभेन्ट रद्द भयो|म्याच रद्द भयो|टुर्नामेन्ट रद्द',
    en: 'When an event is cancelled, the entry points come back to your JD wallet automatically (you\'ll see a "Refund" line in /wallet/ history).',
    ne: 'Event cancel bhaye entry points aafai JD wallet ma pharkancha (/wallet/ history ma "Refund" line).',
    dv: 'Event cancel भए entry पोइन्ट आफैँ JD wallet मा फर्कन्छ (/wallet/ history मा "Refund" line)।' },
  { id: 'nighttime', q: 'day time|afternoon|din ma|diuso|morning tournament|always night|rati matra|time change|early time|din ma scrim|किन राति खेल हुन्छ|दिउँसो खेल राख्नुहोस्|दिउँसो किन हुँदैन',
    en: 'Most events run in the evening (Nepal time) because that\'s when hosts and most squads are free. Want daytime or earlier games? Vote in the 📊 survey in this chat: the schedule follows the votes. New times show up on /events/ and in your alerts.',
    ne: 'Dherai jaso event belukā/rati huncha kina bhane host ra dherai team tyo bela free hunchan. Diuso wa chado game chahiyo bhane yo chat ko 📊 survey ma vote gara, vote anusar schedule banchha. Naya time /events/ ra alert ma aaucha.',
    dv: 'धेरैजसो event बेलुका/राति हुन्छ किनभने host र धेरै team त्यतिबेला free हुन्छन्। दिउँसो वा चाँडो game चाहिए यो chat को 📊 survey मा vote गर्नुहोस्, vote अनुसार schedule बन्छ। नयाँ समय /events/ र alert मा आउँछ।' },
  { id: 'nexttour', q: 'next tournament|next match|aaja match cha|aaja ko tournament|aaja tournament|when is tournament|tournament kaile|match kaile|kati baje|time kati|next scrim|bholi match|tonight|अर्को टुर्नामेन्ट कहिले|अर्को म्याच कहिले|आज कुन टुर्नामेन्ट छ',
    en: 'All upcoming events with times and open seats are on /events/.',
    ne: 'Aaune sabai event, time ra khali seat /events/ ma cha.',
    dv: 'आउने सबै event, समय र खाली seat /events/ मा छ।' },
  { id: 'platform', q: 'emulator|pc ma khelna|laptop|pc player|mobile only|emulator allowed|bluestacks|pc milcha|पिसीमा खेल्न मिल्छ|मोबाइल मात्र हो|इमुलेटर चल्छ',
    en: 'Each event card says if it\'s mobile only; otherwise mixed is allowed. On PC, the JD Frag Engine can boost your emulator FPS. /optimizer/',
    ne: 'Event card ma "mobile only" lekheko bhaye mobile matra; natra mixed milcha. PC ma JD Frag Engine le emulator FPS badhaucha. /optimizer/',
    dv: 'Event card मा "mobile only" लेखिएको भए mobile मात्र; नत्र mixed मिल्छ। PC मा JD Frag Engine ले emulator को FPS बढाउँछ। /optimizer/' },
  { id: 'mega', q: 'mega|mega event|big tournament|thulo tournament|big prize|dherai prize|मेगा इभेन्ट|ठूलो पुरस्कार',
    en: 'Bigger prizes are in the paid and MEGA events on /events/. If a MEGA event doesn\'t reach its minimum squads, everyone gets their entry back.',
    ne: 'Thulo prize paid ra MEGA event ma huncha (/events/). MEGA ma minimum team pugena bhane sabai ko entry pharkancha.',
    dv: 'ठूलो prize paid र MEGA event मा हुन्छ (/events/)। MEGA मा minimum team नपुगे सबैको entry फर्कन्छ।' },

  // ── wallet and points ──
  { id: 'load', q: 'load points|points load|points kasari load|load kasari|load garne|esewa|topup|top up|recharge|point kinne|points kasari halne|buy points|paisa halne|qr|esewa qr|esewa bata|qr points|qr 20 points|qr for points|पोइन्ट कसरी हाल्ने|पोइन्ट कसरी किन्ने|पोइन्ट लोड|पैसा कसरी हाल्ने',
    en: 'Wallet > Load: pay the eSewa QR, then type the eSewa Transaction Code (like 1VDLJI9) and the name on your eSewa account, and upload the payment screenshot. When it matches our eSewa alert, the points come within a minute. 1 point = Rs 1. /wallet/#load',
    ne: 'Wallet > Load: eSewa QR ma paisa pathau, ani Transaction Code (jastai 1VDLJI9) ra eSewa account ko name lekha, payment screenshot upload gara. Hamro eSewa alert sanga milyo bhane 1 minute mai points aaucha. 1 point = Rs 1. /wallet/#load',
    dv: 'Wallet > Load: eSewa QR मा पैसा पठाउनुहोस्, अनि Transaction Code (जस्तै 1VDLJI9) र eSewa account को नाम लेखेर payment screenshot upload गर्नुहोस्। हाम्रो eSewa alert सँग मिले 1 मिनेटमै पोइन्ट आउँछ। 1 पोइन्ट = Rs 1। /wallet/#load' },
  { id: 'loadpending', q: 'money sent but no points|paid but no points|payment done points not received|points aayena|load aayena|load pending|plz fast load|fast load|load bhayena|paisa pathaye tara|points add bhayena|screenshot pathaye|load kaile|point aako chaina|load check|पोइन्ट आएन|पैसा पठाएँ पोइन्ट आएन|लोड भएन',
    en: 'Points come at once when your eSewa Transaction Code, name and amount match our eSewa alert, otherwise after the admin checks the screenshot (usually under an hour). Check you typed the right code and eSewa name. Still missing after that? A JD team member will check.',
    ne: 'Transaction Code, name ra amount hamro eSewa alert sanga milyo bhane turuntai points aaucha, natra admin le screenshot check garepachi (prayah 1 ghanta bhitra). Code ra eSewa name thik lekheu? Tyespachi pani aayena bhane JD team le check garcha.',
    dv: 'Transaction Code, नाम र amount हाम्रो eSewa alert सँग मिले तुरुन्तै पोइन्ट आउँछ, नत्र admin ले screenshot जाँचेपछि (प्रायः 1 घण्टाभित्र)। Code र eSewa नाम ठीक लेख्नुभयो? त्यसपछि पनि आएन भने JD team ले जाँच्छ।', flag: true },
  { id: 'withdraw', q: 'withdraw|withdraw kasari|paisa kasari nikalne|paisa nikalne|cash out|esewa ma pathaune|withdrawal|withdraw garne|withdraw kasari garne|paisa kasari nikalne|points kasari nikalne|paisa linu|points to money|kati points withdraw|how much can i withdraw|minimum withdraw|withdraw limit|withdraw fee|gift points withdraw|पैसा कसरी निकाल्ने|पोइन्ट कसरी निकाल्ने|कति पोइन्ट निकाल्न मिल्छ|विथड्र कसरी गर्ने',
    en: 'How to withdraw:\n1) Open /wallet/ and tap Withdraw.\n2) Type the points: minimum 100, up to all you have, except World Chat gift points.\n3) Type your own eSewa ID and the name on that account.\n4) Tap Request withdrawal and enter your 6-number PIN.\nFee is 1% (100 points sends Rs 99). It\'s sent by hand, usually within a day.',
    ne: 'Withdraw kasari garne:\n1) /wallet/ khola ani Withdraw thicha.\n2) Points lekha: kam se kam 100, badhi ma bhayeko sabai (World Chat ko gift points bahek).\n3) Aafno eSewa ID ra eSewa account ko naam lekha.\n4) Request withdrawal thichera 6 number ko PIN hala.\nFee 1% (100 points = Rs 99). Haat le pathaincha, prayah 1 din bhitra.',
    dv: 'पैसा कसरी निकाल्ने:\n1) /wallet/ खोलेर Withdraw थिच्नुहोस्।\n2) पोइन्ट लेख्नुहोस्: कम्तीमा 100, बढीमा भएको सबै (World Chat को gift पोइन्टबाहेक)।\n3) आफ्नो eSewa ID र eSewa खाताको नाम लेख्नुहोस्।\n4) Request withdrawal थिचेर 6 अंकको PIN हाल्नुहोस्।\nशुल्क 1% (100 पोइन्टमा Rs 99)। हातैले पठाइन्छ, प्रायः एक दिनभित्र।' },
  { id: 'withdrawpending', q: 'withdrawal not received|my withdrawal is not received|withdraw aayena|withdraw pending|paisa aayena esewa|withdraw kaile aaucha|withdraw bhayena|esewa ma aayena|withdraw reject|पैसा आएन|निकालेको पैसा आएन|विथड्र आएन',
    en: 'Withdrawals are sent by hand, usually within a day. A rejected withdrawal puts the points back in your wallet. If it\'s been longer, a JD team member will check.',
    ne: 'Withdraw haat le pathaincha, prayah 1 din bhitra. Reject bhaye points wallet mai pharkancha. Dherai bhayo bhane JD team le check garcha.',
    dv: 'Withdraw हातैले पठाइन्छ, प्रायः 1 दिनभित्र। Reject भए पोइन्ट wallet मै फर्कन्छ। धेरै समय भयो भने JD team ले जाँच्छ।', flag: true },
  { id: 'pin', q: 'wallet pin|pin|pin kasari|pin banaune|create pin|6 digit|pin change|pin chahiyo|वालेट पिन के हो|पिन कसरी बनाउने|पिन',
    en: 'You need a 6-number wallet PIN to load or withdraw (not to join events). The wallet page asks you to create it; change it there with your current PIN. Never share it with anyone, not even JD.',
    ne: 'Load wa withdraw garna 6 number ko wallet PIN chahincha (event join garna haina). Wallet page le banauna bhancha; current PIN halera change garna milcha. Kasailai pani nabhana, JD lai pani.',
    dv: 'Load वा withdraw गर्न 6 अंकको wallet PIN चाहिन्छ (event join गर्न होइन)। Wallet page ले बनाउन भन्छ; अहिलेको PIN हालेर बदल्न मिल्छ। कसैलाई नभन्नुहोस्, JD लाई पनि।' },
  { id: 'forgotpin', q: 'forgot wallet pin|i forgot wallet pin|forgot pin|pin birse|pin birsiye|pin locked|pin lock|wrong pin|pin bhulye|reset pin|पिन बिर्सिएँ|पिन बिर्से|पिन रिसेट',
    en: 'Tap "Forgot PIN?" on the PIN screen and verify with your account\'s Google sign-in or a Gmail link, then set a new PIN. Withdrawals pause for 24h after a reset. 5 wrong tries lock it for 30 minutes.',
    ne: 'PIN screen ma "Forgot PIN?" thichera account ko Google wa Gmail link le verify gara, naya PIN rakha. Reset pachi 24h withdraw band huncha. 5 choti galat = 30 min lock.',
    dv: 'PIN screen मा "Forgot PIN?" थिचेर account को Google वा Gmail link ले verify गर्नुहोस्, नयाँ PIN राख्नुहोस्। Reset पछि 24 घण्टा withdraw बन्द हुन्छ। 5 पटक गलत = 30 मिनेट lock।' },
  { id: 'refundrules', q: 'refund|refund kaile|refund kasari|refund milcha|withdraw from event|event chhodne|leave event|unregister|cancel my entry|entry firta|paisa firta|रिफन्ड नियम|रिफन्ड कसरी पाउने|इन्ट्री फिर्ता हुन्छ',
    en: 'Daily events (20 and 50 points): full entry back until 2 hours before the start. Other events: postponed or not full = full entry back any time before the start; full = full entry back until 24h before, then 10%; nothing once the room details are out. Cancelled events and removed squads get their entry back automatically. Refunds are points in your JD wallet.',
    ne: 'Daily event (20 ra 50 points): start bhanda 2 ghanta agadi samma pura firta. Aru event: event sareko wa nabhariyeko bhaye start agadi jahile pani pura firta; bhariyeko bhaye 24h agadi samma pura, antim 24h ma 10% matra; room details aaye pachi kei pani hudaina. Cancel bhayeko event ra hatayeko team ko entry aafai firta. Refund JD wallet ma points ma aaucha.',
    dv: 'Daily event (20 र 50 पोइन्ट): start भन्दा 2 घण्टा अघिसम्म पूरै फिर्ता। अरू event: event सरेको वा नभरिएको भए start अघि जहिले पनि पूरै फिर्ता; भरिएको भए 24 घण्टा अघिसम्म पूरै, अन्तिम 24 घण्टामा 10% मात्र; room details आएपछि केही पनि हुँदैन। Cancel भएको event र हटाइएको team को entry आफैँ फिर्ता। Refund JD wallet मा पोइन्टमा आउँछ।' },
  { id: 'tenpercent', q: 'withdraw garda 1 point|withdraw garako 1 point|15 point withdraw|leave garda 1 point|1 point matra|1point matra|10%|10 percent|kina 1 point|thorai matra aayo|full refund aayena|15 points firta|hamro 15 points|refund kam aayo|last moment withdraw|१० प्रतिशत मात्र आयो|किन कम रिफन्ड आयो|१ पोइन्ट मात्र आयो',
    en: 'Withdrawing from a full event in the last 24 hours before the start returns only 10% of the entry (e.g. 15 → 1). Leaving earlier, or from an event that was postponed or is not full, gives the full entry back. Daily events: full entry until 2 hours before the start. If the event was then cancelled, a JD team member will check it.',
    ne: 'Bhariyeko event ma antim 24h ma withdraw garda entry ko 10% matra aaucha (15 bata 1). 24h agadi, wa event sareko / nabhariyeko bhaye pura firta. Daily event: 2 ghanta agadi samma pura firta. Pachhi event cancel bhayeko bhaye JD team le check garcha.',
    dv: 'भरिएको event मा अन्तिम 24 घण्टामा withdraw गर्दा entry को 10% मात्र आउँछ (15 बाट 1)। 24 घण्टा अघि, वा event सरेको / नभरिएको भए पूरै फिर्ता। Daily event: 2 घण्टा अघिसम्म पूरै फिर्ता। पछि event cancel भएको भए JD team ले जाँच्छ।', flag: true },
  { id: 'refundmissing', q: 'refund did not come|refund not received|refund aayena|refund missing|refund pako chaina|refund kaha|refund bhayena|refund kina aayena|रिफन्ड आएन|इन्ट्री फिर्ता आएन',
    en: 'Open /wallet/ and look for a "Refund" line in the history first. If it isn\'t there, a JD team member will check: send your username, the event and a screenshot.',
    ne: 'Pahile /wallet/ history ma "Refund" line hera. Chaina bhane JD team le check garcha: username, kun event ra screenshot pathau.',
    dv: 'पहिले /wallet/ history मा "Refund" line हेर्नुहोस्। छैन भने JD team ले जाँच्छ: username, कुन event र screenshot पठाउनुहोस्।', flag: true },
  { id: 'balance', q: 'mero point kati|how many points|points kati cha|balance|my points|mero balance|kati point cha|wallet balance|point check|मेरो कति पोइन्ट छ|ब्यालेन्स कहाँ हेर्ने|ब्यालेन्स',
    en: 'Your points balance is at the top of /wallet/ (tap the coin), with the full history below it.',
    ne: 'Points balance /wallet/ ko mathi (coin thich) ma cha, tala pura history.',
    dv: 'पोइन्ट balance /wallet/ को माथि (coin थिच्नुहोस्) छ, तल पूरा history।' },
  { id: 'deducted', q: 'point katyo|points deduct|kina katyo|why deducted|points ghatyo|point kam bhayo|deduct bhayo|पोइन्ट किन घट्यो|पोइन्ट काटियो|पोइन्ट हरायो',
    en: 'Every change is listed in /wallet/ history with the reason (entry, challenge stake, waitlist place, effect, withdrawal). If one looks wrong, send a screenshot in the JD Esports chat (Messages).',
    ne: '/wallet/ history ma har point ko karan cha (entry, challenge, waitlist, effect, withdraw). Galat lagyo bhane JD Esports chat (Messages) ma screenshot pathau.',
    dv: '/wallet/ history मा हरेक पोइन्टको कारण छ (entry, challenge, waitlist, effect, withdraw)। गलत लागे JD Esports chat (Messages) मा screenshot पठाउनुहोस्।' },
  { id: 'effects', q: 'effect|effects|squad effect|top slot|top slots|effect kinne|effect kati|glow|effect le k huncha|स्क्वाड इफेक्ट के हो|इफेक्ट कसरी किन्ने|इफेक्ट',
    en: 'Squad effects are a look for your squad and also give you the top slots in your events: Rs 2 one match, Rs 5 lite week, Rs 10 pro week, Rs 30 pro month. Bought with points from your ticket.',
    ne: 'Squad effect le team lai ramro dekhauchha ra event ma top slot pani dincha: Rs 2 ek match, Rs 5 lite week, Rs 10 pro week, Rs 30 pro month. Ticket bata points le kinna milcha.',
    dv: 'Squad effect ले team लाई राम्रो देखाउँछ र event मा top slot पनि दिन्छ: Rs 2 एक match, Rs 5 lite week, Rs 10 pro week, Rs 30 pro month। Ticket बाट पोइन्टले किन्न मिल्छ।' },
  { id: 'pass', q: 'weekly pass|pass|weekly pro|pass kinne|pass kati|विकली पास|पास कसरी किन्ने',
    en: 'The Weekly Pass and Weekly Pro are switched off for now, so you don\'t need one. Free events take a free card or 15 points.',
    ne: 'Weekly Pass ra Weekly Pro ahile band cha, chahidaina. Free event ma free card wa 15 points.',
    dv: 'Weekly Pass र Weekly Pro अहिले बन्द छ, चाहिँदैन। Free event मा free card वा 15 पोइन्ट।' },
  { id: 'ads', q: 'ads|ad herne|watch ads|ad|advertisement|विज्ञापन हेर्नु पर्छ|विज्ञापन',
    en: 'Ads are off: there are no ads to watch for anything on JD Arena right now.',
    ne: 'Ads band cha: ahile JD Arena ma kei ko lagi pani ad hernu pardaina.',
    dv: 'Ads बन्द छ: अहिले JD Arena मा केहीका लागि पनि ad हेर्नु पर्दैन।' },

  // ── challenges ──
  { id: 'challenge', q: 'challenge|challenges|clash squad|cs|1v1|2v2|4v4|challenge k ho|cs khelne|cs challenge|custom cs|1v1 khelne|च्यालेन्ज|च्यालेन्ज के हो|क्ल्यास स्क्वाड',
    en: 'Challenges are 1v1 to 4v4 Clash Squad matches for JD points (18+). Both sides put in the same stake and the winner gets both minus a 1-point fee per player (20 each → 38). Accept one in the Lobby or tap Create to make your own: /challenges/',
    ne: 'Challenge bhaneko 1v1 dekhi 4v4 Clash Squad match JD points ko lagi (18+). Dubai le same points halcha, jitne le dubai paucha, player pichhe 1 point fee (20-20 → 38). Lobby bata accept gara wa Create thichera aafnai banau: /challenges/',
    dv: 'Challenge भनेको JD पोइन्टका लागि 1v1 देखि 4v4 सम्मको Clash Squad match हो (18+)। दुवै पक्षले बराबर पोइन्ट राख्छन्, जित्नेले दुवै पाउँछ, प्रति पक्ष १ पोइन्ट शुल्क (20-20 → 38)। Lobby बाट accept गर्नुहोस् वा Create थिचेर आफ्नै बनाउनुहोस्: /challenges/' },
  { id: 'chresult', q: 'opponent not reporting the result|opponent did not report|challenge result|we won|we lost|challenge screenshot|victory screenshot|cs result|result kasari halne|jiteko proof|haryo bhane|challenge ma jityo|opponent le jityo bhanyo|challenge locked|challenge lock|5 points unlock|false result|challenge haryo|lost challenge|lose challenge|challenge loss|garyo vne k hunx|challenge jityo|challenge ma k huncha|haryo vane|च्यालेन्ज जित्यो|च्यालेन्ज हार्यो|च्यालेन्ज नतिजा',
    en: 'Won? Tap "We won + photo" and send the Victory screenshot. Lost? Just tap "We lost", no photo. The other side has 10 minutes to answer, or the reported win stands. A false "we won" = a warning and 2 days without challenges (or pay 5 points to play now). Save your FF UID and in-game name first.',
    ne: 'Jityo bhane "We won + photo" thichera Victory screenshot pathau. Haryo bhane "We lost" matra thich, photo chahindaina. Arko side le 10 minute bhitra answer garnuparcha, natra jiteko result manincha. Jhuto "we won" bhanyo bhane warning ra 2 din challenge band (5 points tirera turuntai khelna milcha). Pahila FF UID ra in-game name save gara.',
    dv: 'जितेमा "We won + photo" थिचेर Victory screenshot पठाउनुहोस्। हारेमा "We lost" मात्र थिच्नुहोस्, photo चाहिँदैन। अर्को पक्षले 10 मिनेटभित्र जवाफ नदिए report गरिएको जित मानिन्छ। झुटो "we won" भने warning र 2 दिन challenge बन्द (5 पोइन्ट तिरे तुरुन्त खेल्न मिल्छ)।' },
  { id: 'chcreate', q: 'challenge kasari|create challenge|challenge banaune|challenge kasari khelne|challenge accept|challenge garne|how to play challenge|challenge kasari garne|first challenge|च्यालेन्ज कसरी खेल्ने|च्यालेन्ज कसरी बनाउने|च्यालेन्ज कसरी गर्ने',
    en: 'How to play a challenge:\n1) Save your Free Fire UID and in-game name in your profile.\n2) Open /challenges/. Accept one in the Lobby, or tap Create and pick the size, stake (10 to 500 points) and room settings.\n3) Once accepted, the creator makes the room and sends the room settings screenshot, Room ID and password in the match chat.\n4) Start within 15 minutes.\n5) Won? Tap "We won + photo". Lost? Tap "We lost".\nYou can cancel for a full refund before anyone accepts.',
    ne: 'Challenge kasari khelne:\n1) Profile ma Free Fire UID ra in-game name save gara.\n2) /challenges/ khola. Lobby bata accept gara, wa Create thichera size, stake (10 dekhi 500 points) ra room setting chhana.\n3) Accept bhayepachi creator le room banayera match chat ma setting ko screenshot, Room ID ra password pathaucha.\n4) 15 minute bhitra suru gara.\n5) Jityo? "We won + photo" thicha. Haryo? "We lost" thicha.\nKasaile accept garnu agadi cancel garda pura firta.',
    dv: 'Challenge कसरी खेल्ने:\n1) Profile मा Free Fire UID र in-game name save गर्नुहोस्।\n2) /challenges/ खोल्नुहोस्। Lobby बाट accept गर्नुहोस्, वा Create थिचेर size, stake (10 देखि 500 पोइन्ट) र room setting छान्नुहोस्।\n3) Accept भएपछि creator ले room बनाएर match chat मा setting को screenshot, Room ID र password पठाउँछ।\n4) 15 मिनेटभित्र सुरु गर्नुहोस्।\n5) जितेमा "We won + photo", हारेमा "We lost" थिच्नुहोस्।\nकसैले accept गर्नुअघि cancel गरे पूरै stake फिर्ता आउँछ।' },
  { id: 'chtimes', q: 'challenge expire|nobody accepted challenge|challenge kati time|challenge time limit|kasaile accept garena|nobody accepted|challenge accept bhayena|challenge points firta|challenge refund|opponent aayena challenge|opponent not coming challenge|result report garena|challenge pending|how long does a challenge stay open|च्यालेन्ज कसैले स्वीकार गरेन|च्यालेन्ज कति समय|च्यालेन्ज रिफन्ड|च्यालेन्ज पोइन्ट फिर्ता',
    en: 'Challenge times: nobody accepts within 2 hours = your stake comes back. Start within 15 minutes of accepting. Nobody reports within 3 hours of accepting = both stakes come back. After a reported win the other side has 10 minutes to answer. Refunds have no fee.',
    ne: 'Challenge ko time: 2 ghanta bhitra kasaile accept garena bhane stake firta. Accept pachi 15 minute bhitra suru garne. Accept gareko 3 ghanta bhitra kasaile result halena bhane dubai ko stake firta. Win report pachi arko side lai 10 minute huncha. Refund ma fee kattidaina.',
    dv: 'Challenge को समय: 2 घण्टाभित्र कसैले accept नगरे stake फिर्ता। Accept गरेको 15 मिनेटभित्र सुरु गर्ने। Accept गरेको 3 घण्टाभित्र कसैले result नराखे दुवैको stake फिर्ता। जित report भएपछि अर्को पक्षलाई 10 मिनेट हुन्छ। Refund मा शुल्क काटिँदैन।' },
  { id: 'chcancel', q: 'challenge cancel|accept gareko challenge cancel|challenge match cancel|cancel challenge|challenge decline|challenge hataune|accept gare tara khelna mildaina|accepted but cant play|challenge chhodne|च्यालेन्ज रद्द|च्यालेन्ज क्यान्सल|च्यालेन्ज कसरी रद्द गर्ने',
    en: 'Before anyone accepts: tap Cancel challenge and your full stake comes back. After accepting: tap Cancel match, and when the other side agrees both stakes come back. Invited but don\'t want it? Tap Decline. Leaving during the match counts as a loss.',
    ne: 'Accept hunu agadi: Cancel challenge thicha, pura stake firta. Accept pachi: Cancel match thicha, arko side le agree garepachi dubai ko stake firta. Invite aayo tara nakhelne? Decline thicha. Match ko bich ma chhodeko haar manincha.',
    dv: 'Accept हुनुअघि: Cancel challenge थिच्नुहोस्, पूरै stake फिर्ता। Accept भएपछि: Cancel match थिच्नुहोस्, अर्को पक्ष सहमत भएपछि दुवैको stake फिर्ता। Invite आयो तर नखेल्ने? Decline थिच्नुहोस्। Match बीचमा छोडे हार मानिन्छ।' },
  { id: 'chwin', q: 'challenge kati paincha|challenge fee|challenge win amount|challenge jitda kati|stake kati|minimum stake|maximum stake|challenge stake|100 points challenge|50 points challenge|च्यालेन्ज जितेमा कति पाइन्छ|च्यालेन्ज शुल्क|च्यालेन्ज कति पोइन्ट',
    en: 'The stake is 10 to 500 points from each side. The winner gets both stakes minus 1 point per side: 10 each → 18, 20 → 38, 50 → 98, 100 → 198, 500 → 998. World Chat gift points can\'t be used as a stake. /challenges/',
    ne: 'Dubai side le 10 dekhi 500 points halcha. Jitne le dubai stake paucha, side pichhe 1 point fee katera: 10-10 → 18, 20 → 38, 50 → 98, 100 → 198, 500 → 998. World Chat ko gift points stake ma halna mildaina. /challenges/',
    dv: 'दुवै पक्षले 10 देखि 500 पोइन्ट राख्छन्। जित्नेले दुवै stake पाउँछ, प्रति पक्ष 1 पोइन्ट शुल्क काटेर: 10-10 → 18, 20 → 38, 50 → 98, 100 → 198, 500 → 998। World Chat को gift पोइन्ट stake मा राख्न मिल्दैन। /challenges/' },
  { id: 'chinvite', q: 'friend lai challenge|sathi challenge|challenge a friend|challenge specific player|sathi sanga challenge|invite player challenge|private challenge|challenge link|साथीलाई च्यालेन्ज|साथीसँग च्यालेन्ज|साथीलाई च्यालेन्ज कसरी गर्ने',
    en: 'To challenge a friend: /challenges/ > Create > A specific player, then type their JD username or tag. They can accept or decline. For an open challenge, use Share link to send it to anyone.',
    ne: 'Sathi lai challenge garna: /challenges/ > Create > A specific player, ani usko JD username wa tag lekha. Usle accept wa decline garna sakcha. Open challenge ho bhane Share link le jaslai pani pathau.',
    dv: 'साथीलाई challenge गर्न: /challenges/ > Create > A specific player, अनि उसको JD username वा tag लेख्नुहोस्। उसले accept वा decline गर्न सक्छ। खुला challenge भए Share link ले जसलाई पनि पठाउनुहोस्।' },
  { id: 'chrulebreak', q: 'opponent cheated challenge|opponent le rule todyo|they broke the rule|challenge report|emulator bata khelyo|banned character challenge|oscar chalayo|1 hp challenge|challenge ma hack|challenge cheat|च्यालेन्ज नियम तोड्यो|च्यालेन्जमा चिट गर्यो|विपक्षीले नियम तोड्यो',
    en: 'If they broke a rule, open the match and tap "They broke the note rule" (before the result or up to 2 hours after it), then send your proof with 📷 in the match chat. The winnings are held while a JD mod checks. If the mod agrees, both stakes come back, and the rule breaker can be fined up to 20 points, paid to you. False reports can lock your challenges.',
    ne: 'Rule todeko bhaye match khola ani "They broke the note rule" thicha (result agadi wa result ko 2 ghanta bhitra), ani match chat ma 📷 bata proof pathau. Mod le check garunjel jiteko points hold huncha. Mod le mane dubai ko stake firta, ani rule todne lai 20 points samma fine huna sakcha (tapai lai aaucha). Jhuto report le challenge lock huna sakcha.',
    dv: 'नियम तोडेको भए match खोलेर "They broke the note rule" थिच्नुहोस् (result अघि वा result को 2 घण्टाभित्र), अनि match chat मा 📷 बाट proof पठाउनुहोस्। Mod ले जाँचुन्जेल जितेको पोइन्ट रोकिन्छ। Mod सहमत भए दुवैको stake फिर्ता, र नियम तोड्नेलाई 20 पोइन्टसम्म जरिवाना हुन सक्छ (तपाईंलाई आउँछ)। झुटो report ले challenge lock हुन सक्छ।', flag: true },
  { id: 'lonewolf', q: 'lone wolf|lonewolf|lone wolf challenge|iron cage|lone wolf kasari|लोन वुल्फ|लोन वुल्फ कसरी खेल्ने',
    en: 'Lone Wolf is solo (1v1) or duo (2v2) on the Iron Cage map, and the first side to win 5 rounds wins. Stakes, results and reports work the same as Clash Squad challenges. /challenges/',
    ne: 'Lone Wolf solo (1v1) wa duo (2v2) ho, Iron Cage map ma, pahila 5 round jitne jitcha. Stake, result ra report Clash Squad challenge jastai ho. /challenges/',
    dv: 'Lone Wolf solo (1v1) वा duo (2v2) हो, Iron Cage map मा। पहिले 5 round जित्नेले जित्छ। Stake, result र report Clash Squad challenge जस्तै हुन्छ। /challenges/' },
  { id: 'chdispute', q: 'both claim|dubai le jitye bhanyo|challenge dispute|opponent cheat challenge|challenge ma jhagada|wrong claim|challenge screenshot|दुवैले जित्यो भने|च्यालेन्जमा झगडा|झुटो जित भन्यो',
    en: 'If both sides claim the win, send your result screenshot in the challenge chat with the 📷 button and a JD mod decides. No decision in 24 hours = both stakes refunded.',
    ne: 'Dubai le jityo bhane challenge chat ma 📷 thichera result screenshot pathau, JD mod le decide garcha. 24 ghanta bhitra decide bhayena bhane dubai ko points firta.',
    dv: 'दुवैले जित्यो भने challenge chat मा 📷 थिचेर result screenshot पठाउनुहोस्, JD mod ले decide गर्छ। 24 घण्टाभित्र decide नभए दुवैको पोइन्ट फिर्ता।', flag: true },
  { id: 'cs_bo3', q: 'cs best of 3|clash squad best of 3|cs ma kati round|cs round|cs ma 2 jitne|cs win 2|क्ल्यास स्क्वाडमा कति राउन्ड|च्यालेन्जमा कति राउन्ड',
    en: 'In Clash Squad "best of 3" the first side to win 2 wins. In challenges the creator sets the number of rounds. (BR tournaments are different: all matches are played on points.)',
    ne: 'Clash Squad ko "best of 3" ma pahile 2 jitne jitcha. Challenge ma round creator le rakhcha. (BR tournament farak ho: sabai match khelincha, point basis.)',
    dv: 'Clash Squad को "best of 3" मा पहिले 2 जित्नेले जित्छ। Challenge मा round creator ले राख्छ। (BR tournament फरक हो: सबै match खेलिन्छ, पोइन्टको हिसाब।)' },
  { id: 'under18', q: 'under 18|i am 15|i am 16|i am 17|age|umar|18 bhanda sano|minor|१८ वर्ष मुनि|मेरो उमेर पुगेन|कति उमेर चाहिन्छ|१६ वर्ष च्यालेन्ज|१५ वर्षको|१६ वर्षको|१७ वर्षको',
    en: 'Challenges are 18+ only. Under 18 you can still play tournaments, but not challenges.',
    ne: 'Challenge 18+ matra ho. 18 muni ko le tournament khelna milcha, challenge mildaina.',
    dv: 'Challenge 18+ मात्र हो। 18 मुनिकाले tournament खेल्न मिल्छ, challenge मिल्दैन।' },

  // ── trust, safety and support ──
  { id: 'diamonds', q: 'free diamond|diamond|dia dinu|redeem code|redeem|free dj|diamond chahiyo|dimond|dract diamond|top up diamond|elite pass|free bundle|diamond milcha|diamond paincha|डाइमन्ड दिनुहोस्|डाइमन्ड|रिडिम कोड',
    en: 'JD Arena doesn\'t give diamonds or redeem codes. You win JD points (prizes and challenges) that you can withdraw to eSewa.',
    ne: 'JD Arena le diamond wa redeem code dinna. Prize ra challenge bata JD points jitincha, jun eSewa ma withdraw garna milcha.',
    dv: 'JD Arena ले diamond वा redeem code दिँदैन। Prize र challenge बाट JD पोइन्ट जितिन्छ, जुन eSewa मा withdraw गर्न मिल्छ।' },
  { id: 'hack', q: 'hack|hacker|mod menu|panel|aimbot|headshot hack|cheat|hack dinu|hack kaha|auto headshot|injector|regedit|ह्याक दिनुहोस्|ह्याक कसरी गर्ने|ह्याक',
    en: 'No hacks, panels or mod menus here: cheating gets a ban on the public Ban List. Play clean and win for real. 💪',
    ne: 'Hack, panel, mod menu ko kura nagara: cheat garne ban hunchha, Ban List ma naam aaucha. Clean khela, sachai jita. 💪',
    dv: 'Hack, panel, mod menu को कुरा नगरौँ: cheat गर्ने ban हुन्छ, Ban List मा नाम आउँछ। Clean खेल्नुहोस्, साँच्चै जित्नुहोस्। 💪' },
  { id: 'report', q: 'someone is hacking|someone is hacking in match|hacker in my match|report|hacker report|cheater|cheat garyo|report garne|report kasari|teaming|someone cheated|zone pusher|rule todyo|ह्याकर रिपोर्ट|खेलाडी रिपोर्ट कसरी गर्ने|रिपोर्ट',
    en: 'Report it from the site with evidence (video or screenshots) and an admin reviews every report. Cheaters end up on the public Ban List.',
    ne: 'Site bata evidence (video wa screenshot) sanga report gara, admin le har report herchha. Cheater Ban List ma jancha.',
    dv: 'Site बाट evidence (video वा screenshot) सहित report गर्नुहोस्, admin ले हरेक report हेर्छ। Cheater Ban List मा जान्छ।', flag: true },
  { id: 'banned', q: 'my account got banned|account got banned|banned|mero account ban|why banned|ban kina|unban|ban hatau|ban appeal|ban bhayo|मलाई किन ब्यान गर्यो|ब्यान भयो|ब्यान हटाउनुहोस्',
    en: 'Bans are decided by the JD admin. A JD team member will look at your case: send your username and what happened.',
    ne: 'Ban JD admin le decide garcha. JD team le timro kura herchha: username ra k bhayo pathau.',
    dv: 'Ban JD admin ले decide गर्छ। JD team ले तपाईंको कुरा हेर्छ: username र के भयो पठाउनुहोस्।', flag: true },
  { id: 'scam', q: 'scam|fake|fraud|froud|jhut|thag|rigged|admin cheat|paisa khancha|fake app|real ho|trusted|bharosa|यो साँचो हो|ठगी हो|विश्वास गर्न सकिन्छ',
    en: 'JD Arena is real: prizes are posted before you join and paid automatically into the wallet, results come from the official room, refunds show in your wallet history and cheaters go on the public Ban List.',
    ne: 'JD Arena real ho: prize join agadi nai lekheko huncha ra aafai wallet ma aaucha, result official room bata, refund wallet history ma dekhincha, cheater Ban List ma.',
    dv: 'JD Arena real हो: prize join अघि नै लेखिएको हुन्छ र आफैँ wallet मा आउँछ, result official room बाट, refund wallet history मा देखिन्छ, cheater Ban List मा।' },
  { id: 'invite', q: 'invite|referral|refer|invite code|ref code|friend invite|invite garne|invite link|share code|साथी बोलाए कति पाइन्छ|इन्भाइट कोड|रेफरल',
    en: 'Your invite code is your JD tag (profile > Invite friends). When a friend you invited saves their own Free Fire UID and has played 3 tournaments (joined with their own points, not a free card) and 2 challenges (1v1, 2v2, 3v3 or 4v4, against 2 different players, not you or another friend you invited) within 30 days of using your code, you get 10 points. Each opponent needs a saved Free Fire UID and counts for only one of your friends. JD checks once every 24 hours. No limit on friends.',
    ne: 'Timro invite code timro JD tag ho (profile > Invite friends). Timle invite gareko saathi le aafno Free Fire UID save garera 3 ota tournament (aafnai points le join gareko, free card le hudaina) ra 2 ota challenge (1v1, 2v2, 3v3 wa 4v4, 2 jana farak player sanga, timi wa timle invite gareko arko saathi sanga hoina) code haleko 30 din bhitra khelepachi timi 10 points pauchau. Opponent ko Free Fire UID save bhako hunuparcha, ra euta opponent timro euta saathi ko lagi matra ganincha. JD le 24 ghanta ma ek choti check garcha. Jati saathi pani bolauna milcha.',
    dv: 'तपाईंको invite code तपाईंको JD tag हो (profile > Invite friends)। तपाईंले invite गरेको साथीले आफ्नो Free Fire UID save गरेर code हालेको 30 दिनभित्र 3 वटा tournament (आफ्नै पोइन्टले join गरेको, free card ले हुँदैन) र 2 वटा challenge (2 जना फरक player सँग, तपाईं वा तपाईंले invite गरेको अर्को साथीसँग होइन) खेलेपछि तपाईं 10 पोइन्ट पाउनुहुन्छ। Opponent को Free Fire UID save भएको हुनुपर्छ, र एउटा opponent तपाईंको एउटै साथीका लागि मात्र गनिन्छ। JD ले 24 घण्टामा एक पटक जाँच्छ। जति साथी पनि बोलाउन मिल्छ।' },
  { id: 'support', q: 'owner ko number|owner number|prabin ko number|admin ko number|number deu|support|contact|whatsapp number|phone number|helpline|customer care|number dinu|talk to admin|admin sanga kura|human|real person sanga|person sanga kura|mod sanga kura|call|सम्पर्क नम्बर|सपोर्ट नम्बर|मद्दत चाहियो',
    en: 'Tell me the problem here and I\'ll help right away. Signed in? Write in Messages > JD Esports: I answer in seconds and pass it to the JD team when it needs a person. Can\'t sign in? Discord: discord.gg/dgvQTbNvVu',
    ne: 'K samasya ho yahi lekha, ma turuntai help garchu. Sign in cha? Messages > JD Esports ma lekha: ma second mai jawaf dinchu, manche chahine kura JD team lai dinchu. Sign in bhayena? Discord: discord.gg/dgvQTbNvVu',
    dv: 'के समस्या हो यहीँ लेख्नुहोस्, म तुरुन्तै मद्दत गर्छु। Sign in छ? Messages > JD Esports मा लेख्नुहोस्: म सेकेन्डमै जवाफ दिन्छु, मान्छे चाहिने कुरा JD team लाई दिन्छु। Sign in भएन? Discord: discord.gg/dgvQTbNvVu' },
  { id: 'live', q: 'live|live stream|tiktok live|youtube live|live kaha|stream|live herne|live kaile|yt ma|लाइभ कहाँ हेर्ने|लाइभ स्ट्रिम|लाइभ',
    en: 'Live streams are announced on TikTok (@jdesportsarena) and in your alerts. Not every event is streamed.',
    ne: 'Live stream TikTok (@jdesportsarena) ra alert ma announce huncha. Sabai event live hudaina.',
    dv: 'Live stream TikTok (@jdesportsarena) र alert मा announce हुन्छ। सबै event live हुँदैन।' },
  { id: 'rude', q: 'gaali|muji|randi|machikne|bhalu|fuck|bitch|idiot|stupid|bakwas|chor|chutiya|मुर्ख|बेकार',
    en: 'Let\'s keep it respectful 🙏 Tell me what went wrong and I\'ll help you sort it out.',
    ne: 'Ramro sanga kura garau na 🙏 K bigriyo bhana, ma help garchu.',
    dv: 'राम्रोसँग कुरा गरौँ न 🙏 के बिग्रियो भन्नुहोस्, म मद्दत गर्छु।' },
  { id: 'abouttiktok', q: 'tiktok|tiktok id|ayer fire|ayer_fire|jd ko tiktok|follow kaslai|facebook|fb page|टिकटक आइडी|टिकटक',
    en: 'Follow JD on TikTok: @jdesportsarena. New events, results and live streams are posted there.',
    ne: 'JD ko TikTok: @jdesportsarena follow gara. Naya event, result ra live tyahi aaucha.',
    dv: 'JD को TikTok: @jdesportsarena follow गर्नुहोस्। नयाँ event, result र live त्यहीँ आउँछ।' },

  // ── Free Fire and esports ──
  { id: 'improve', q: 'how to improve|pro kasari banne|tips|tips dinu|aim tips|headshot tips|kasari ramro khelne|skill badhaune|gameplay tips|how to win|booyah kasari|jitne tarika|pro banna|राम्रो कसरी खेल्ने|गेम कसरी सुधार्ने',
    en: 'Quick tips: lock a sensitivity and drill it in training, play close-range fights with gloo walls, rotate early with the zone instead of fighting late, and talk with one shot-caller in your squad. Practise in Clash Squad challenges. /challenges/',
    ne: 'Tips: eutai sensitivity rakhera training ma practice gara, close fight ma gloo wall chalau, zone sanga chado rotate gara, squad ma eutai IGL le call garos. Clash Squad challenge ma practice gara. /challenges/',
    dv: 'Tips: एउटै sensitivity राखेर training मा practice गर्नुहोस्, नजिकको fight मा gloo wall चलाउनुहोस्, zone सँग चाँडो rotate गर्नुहोस्, squad मा एउटै IGL ले call गरोस्। Clash Squad challenge मा practice गर्नुहोस्। /challenges/' },
  { id: 'brstrategy', q: 'br strategy|rush or camp|camping|rush|rotation|zone strategy|landing|kaha land garne|drop|hot drop|tournament strategy|बिआर कसरी जित्ने|रणनीति',
    en: 'In points-based BR, survival matters as much as kills: land somewhere safe enough to loot, take fights you can win, rotate early with the zone and keep the squad alive for placement points. Top 3 placements with a few kills beat one early-kill frenzy.',
    ne: 'Point basis BR ma bachnu ra kill dubai jaruri: loot garna milne safe thau ma land, jitne fight matra lina, zone sanga chado rotate, squad lai bachaera placement point lina. Thorai kill sanga top 3 bhaye ekdam ramro.',
    dv: 'पोइन्ट हुने BR मा बाँच्नु र kill दुवै जरुरी: loot गर्न मिल्ने सुरक्षित ठाउँमा land, जित्ने fight मात्र लिने, zone सँग चाँडो rotate, squad बचाएर placement पोइन्ट लिने। थोरै kill सहित top 3 भए एकदम राम्रो।' },
  { id: 'sensi', q: 'sensitivity|sensi|best sensitivity|sensi setting|hud|control setting|dpi|graphics setting|राम्रो सेन्सिटिभिटी|सेन्सिटिभिटी',
    en: 'There\'s no single best sensitivity: start around the default, raise General until you can turn 180° in one swipe, then fine-tune Red Dot/2x in training until your drag lands on the head. Stick with it for a week.',
    ne: 'Eutai best sensi hudaina: default bata suru, General badhau jaba samma ek swipe ma 180° ghumcha, ani training ma Red Dot/2x milau jaba drag head ma pugcha. Ek hapta tyahi rakha.',
    dv: 'सबैका लागि एउटै best sensi हुँदैन: default बाट सुरु गर्नुहोस्, एक swipe मा 180° नघुमुन्जेल General बढाउनुहोस्, अनि training मा drag head मा नपुगुन्जेल Red Dot/2x मिलाउनुहोस्। एक हप्ता त्यही राख्नुहोस्।' },
  { id: 'character', q: 'best character|character combo|skill combo|best combo|kun character|which character|character list|ray|alok|chrono|kelly|best skill|राम्रो क्यारेक्टर कुन|क्यारेक्टर कम्बो|क्यारेक्टर',
    en: 'Combos change every update, so check the FF Guide for current characters and skills: jdesport.co.uk/ff/. Remember Orion, Sonia, Dimitri and Ryden are banned in JD tournaments.',
    ne: 'Har update ma combo pherincha, FF Guide ma hera: jdesport.co.uk/ff/. JD tournament ma Orion, Sonia, Dimitri ra Ryden ban cha.',
    dv: 'हरेक update मा combo फेरिन्छ, FF Guide मा हेर्नुहोस्: jdesport.co.uk/ff/। JD tournament मा Orion, Sonia, Dimitri र Ryden ban छ।' },
  { id: 'gun', q: 'best gun|kun gun|which gun|gun combo|m1887|mp40|ump|ak|scar|best weapon|gun damage|sniper|राम्रो गन कुन|कुन बन्दुक राम्रो',
    en: 'Gun stats change each update, so check the in-game Armory or the FF Guide (jdesport.co.uk/ff/). In JD rooms gun attributes are OFF, so skins don\'t add stats.',
    ne: 'Gun ko stats update ma pherincha, in-game Armory wa FF Guide (jdesport.co.uk/ff/) hera. JD room ma gun attributes OFF huncha, skin le stats thapdaina.',
    dv: 'Gun को stats update मा फेरिन्छ, in-game Armory वा FF Guide (jdesport.co.uk/ff/) हेर्नुहोस्। JD room मा gun attributes OFF हुन्छ, skin ले stats थप्दैन।' },
  { id: 'phonelag', q: 'my phone is lagging|phone lagging|lag|lag huncha|phone lag|ping high|high ping|fps drop|game hang|network problem|lag kasari hataune|ping|game slow|फोन ल्याग हुन्छ|ल्याग कसरी घटाउने|ल्याग',
    en: 'For phone lag: close background apps, turn battery saver off and performance mode on, lower graphics to Smooth with high FPS, and use stable Wi-Fi. On PC/emulator, the JD Frag Engine helps. /optimizer/',
    ne: 'Phone lag: background app band gara, performance mode on, graphics Smooth + high FPS, stable Wi-Fi chalau. PC/emulator ma JD Frag Engine le help garcha. /optimizer/',
    dv: 'Phone lag: background app बन्द गर्नुहोस्, performance mode on, graphics Smooth + high FPS, stable Wi-Fi चलाउनुहोस्। PC/emulator मा JD Frag Engine ले मद्दत गर्छ। /optimizer/' },
  { id: 'optimizer', q: 'optimizer|frag engine|jd optimizer|pc boost|fps boost|emulator lag|pc lag|bluestacks lag|msi app player|अप्टिमाइजर के हो|इमुलेटर एफपिएस',
    en: 'JD Frag Engine is a Windows app that boosts FPS and cuts lag for Free Fire on emulators (MSI App Player, BlueStacks). It\'s account-safe and doesn\'t touch the game. /optimizer/',
    ne: 'JD Frag Engine Windows app ho jasle emulator (MSI, BlueStacks) ma Free Fire ko FPS badhaucha ra lag ghataucha. Account safe, game chhudaina. /optimizer/',
    dv: 'JD Frag Engine Windows app हो जसले emulator (MSI, BlueStacks) मा Free Fire को FPS बढाउँछ र lag घटाउँछ। Account safe, game छुँदैन। /optimizer/' },
  { id: 'esports', q: 'ffws|free fire world series|esports|free fire esports|pro league|nepal esports|ffnc|ff esports|professional team|tournament nepal|इस्पोर्ट्स कसरी हुन्छ|प्रो टुर्नामेन्ट',
    en: 'Pro Free Fire esports (like Garena\'s Free Fire World Series) uses the same idea as JD: placement + kill points over several matches, highest total wins. JD scrims are a good place to practise that format.',
    ne: 'Pro Free Fire esports (Garena ko Free Fire World Series jasto) ma pani JD jastai: dherai match ko placement + kill point, total dherai wala jitcha. JD scrim tyo format practice garna ramro thau ho.',
    dv: 'Pro Free Fire esports (Garena को Free Fire World Series जस्तो) मा पनि JD जस्तै: धेरै match को placement + kill पोइन्ट, total धेरै हुनेले जित्छ। JD scrim त्यो format practice गर्न राम्रो ठाउँ हो।' },
  { id: 'igl', q: 'igl|in game leader|shot caller|team role|rusher|sniper role|support role|role kasari|स्क्वाडमा कसको के काम|आइजिएल के हो',
    en: 'A classic squad: one IGL (calls rotations), one or two rushers for close fights, a support with gloo walls and revives, and a sniper/anchor who covers. Agree roles before the match.',
    ne: 'Ramro squad: eutai IGL (rotation call), 1-2 rusher, gloo wall ra revive garne support, ra cover garne sniper. Match agadi role tai gara.',
    dv: 'राम्रो squad: एउटै IGL (rotation call), 1-2 rusher, gloo wall र revive गर्ने support, र cover गर्ने sniper। Match अघि role तय गर्नुहोस्।' },
  { id: 'esewaremark', q: 'remark|remarks|esewa remark|remark ma k lekhne|remark ma username|remark not taking|remark accept bhayena|remark mildaina|remark halena|remark birse|forgot remark|forget to put remark|underscore|player_ not taking|_ not taking|remark ma player|इसेवा रिमार्क के लेख्ने|रिमार्क के लेख्ने',
    en: 'The eSewa remark isn\'t what adds your points: on Wallet > Load you type the eSewa Transaction Code (like 1VDLJI9) and the name on your eSewa account, and upload the payment screenshot. If eSewa won\'t accept the "_" in a username like player_1234abcd, just write it without the "_" (player1234abcd). You can also leave the remark empty. /wallet/#load',
    ne: 'eSewa remark le points haldaina: Wallet > Load ma eSewa Transaction Code (jastai 1VDLJI9) ra eSewa account ko name lekha, payment screenshot upload gara. eSewa le player_1234abcd ko "_" linna bhane "_" bina lekha (player1234abcd), natra remark khali chhoda pani huncha. /wallet/#load',
    dv: 'eSewa remark ले पोइन्ट हाल्दैन: Wallet > Load मा eSewa Transaction Code (जस्तै 1VDLJI9) र eSewa account को नाम लेखेर payment screenshot upload गर्नुहोस्। eSewa ले player_1234abcd को "_" नलिए "_" बिना लेख्नुहोस् (player1234abcd), नत्र remark खाली छोडे पनि हुन्छ। /wallet/#load' },
  { id: 'resultlate', flag: true, q: 'wrong result|wrong result diyo|result galat cha|result aayena|result kina aayena|result aaile samma aayena|hijo ko result|result late|result publish bhayena|result kaile aauxa|result kena|point table kaile|table kaile aauxa|leaderboard update bhayena|results not out|result 1 din|result kati khera|नतिजा किन आएन|नतिजा कहिले आउँछ',
    en: 'Results are published by the event\'s host or mod after they check the official room result: usually the same night, at most within 24 hours, because our mods are students and check everything by hand. When it\'s out you get an Alert, it shows on the home page, M1/M2/M3 points are on /leaderboard.html and prize points go to the wallet. Not up yet: a JD moderator will check this chat. /leaderboard.html',
    ne: 'Result event ko host wa mod le official room result check garera publish garcha: prayah usai rati, dherai ma 24 ghanta bhitra, kina bhane hamro mod haru student hun ra haath le check garchhan. Aayepachi Alert aaucha, home page ma dekhincha, M1/M2/M3 point /leaderboard.html ma, prize points wallet ma. Ajhai aayena bhane JD mod le yo chat herchha. /leaderboard.html',
    dv: 'Result event को host वा mod ले official room result जाँचेर publish गर्छ: प्रायः त्यही राति, धेरैमा 24 घण्टाभित्र, किनभने हाम्रा mod student हुन् र हातैले जाँच्छन्। आएपछि Alert आउँछ, home page मा देखिन्छ, M1/M2/M3 पोइन्ट /leaderboard.html मा, prize पोइन्ट wallet मा। अझै आएन भने JD mod ले यो chat हेर्छ। /leaderboard.html' },
  { id: 'schedule', q: 'daily tournament|daily match|din ma kati game|5 6 ota game|dherai game|more matches|more tournament|euta matra game|1 day wait|2 pm lobby|1 pm|2 pm|8 pm|8 baje|9 baje|7 8 baje|9 00 pm|duasa|diuso|din ma|afternoon|day time|early match|time change|9 30 ma sakdaina|late huncha|abroad|scrim jasto|lobby|खेल कति बजे हुन्छ|कति बजे सुरु हुन्छ|समय तालिका',
    en: 'Right now JD runs one main event every night at 9:30 PM Nepal time (exact list on /events/), because hosts and most squads are free then. Daytime or earlier lobbies (2 PM, 8 PM) and more games a day aren\'t on the schedule yet. JD is asking every player which times and modes they want: answer the 📊 survey in this chat and the schedule follows the votes. Want to play now? Clash Squad challenges run any time. /events/',
    ne: 'Ahile JD ko main event har rati 9:30 baje (Nepal time) huncha (/events/ ma hera), kina bhane host ra dherai team tyo bela free hunchan. Diuso wa chado lobby (2 PM, 8 PM) ra din ma dherai game ahile schedule ma chaina. JD le sabai player lai kun time ra mode chahincha bhanera sodhdai cha: yo chat ko 📊 survey ma reply gara, vote anusar schedule banchha. Ahile nai khelna man cha bhane Clash Squad challenge jun bela pani. /events/',
    dv: 'अहिले JD को main event हरेक राति 9:30 बजे (Nepal time) हुन्छ (/events/ मा हेर्नुहोस्), किनभने host र धेरै team त्यतिबेला free हुन्छन्। दिउँसो वा चाँडो lobby (2 PM, 8 PM) र दिनमा धेरै game अहिले schedule मा छैन। कुन समय र mode चाहिन्छ, यो chat को 📊 survey मा भन्नुहोस्, vote अनुसार schedule बन्छ। अहिले नै खेल्न मन छ भने Clash Squad challenge जुनसुकै बेला। /events/' },
  { id: 'solowhen', q: 'solo tournament|solo hunxa|solo xaina|solo kaile|solo hudaina|solo match|duo xaina|duo kaile|duo tournament|duo hunxa|single player|only one player|one player only|सोलो कहिले हुन्छ|डुओ कहिले हुन्छ',
    en: 'Check /events/ for Solo and Duo games. Solo is one player, Duo is two. For JD Solo BR 28, use the date and time on the card, since underfilled games move to the next day.',
    ne: 'Solo ra Duo game /events/ ma hera. Solo eklai, Duo dui jana. JD Solo BR 28 ma player napuge arko din sarcha, tesaile card ko miti ra samaya hera.',
    dv: 'Solo र Duo game /events/ मा हेर्नुहोस्। Solo एक्लै, Duo दुई जना। JD Solo BR 28 मा player नपुगे अर्को दिन सर्छ, त्यसैले card को मिति र समय हेर्नुहोस्।' },
  { id: 'prizehalf', q: 'first prize 200|200 thiyo 100 matra|100 matra aayo|half matra aayo|prize half|prize money half|only 100|i won 200|200 jitye|1 2 3 lai|1st 2nd 3rd ko kati|full prize aayena|पुरस्कार किन कम आयो|इनाम आधा मात्र आयो',
    en: 'JD Solo BR 28 pays Rs 28 per verified kill. For standard placement events, the prize on the card is the whole pool for the top 3, not 1st place alone: 1st gets 50%, 2nd 30%, 3rd 20%. So Rs 175 pays Rs 88 / 52 / 35 and Rs 500 pays Rs 250 / 150 / 100. Your /wallet/ history shows the exact prize line.',
    ne: 'JD Solo BR 28 ma harek verified kill ko Rs 28. Placement event ko card ma lekheko prize top 3 ko total pool ho, 1st ko matra haina: 1st 50%, 2nd 30%, 3rd 20%. Rs 175 = Rs 88 / 52 / 35, Rs 500 = Rs 250 / 150 / 100. /wallet/ history ma exact prize line hera.',
    dv: 'JD Solo BR 28 मा हरेक verified kill को Rs 28। Placement event को card मा लेखिएको prize top 3 को total pool हो, 1st को मात्र होइन: 1st 50%, 2nd 30%, 3rd 20%। Rs 175 = Rs 88 / 52 / 35, Rs 500 = Rs 250 / 150 / 100। /wallet/ history मा exact prize line हेर्नुहोस्।' },
  { id: 'slotmoved', q: 'slot change bhayo|slot sariyo|mero slot kina change|slot shift|slot moved|slot 5 dekhako|confirm gareko thiye tara hatayo|confirm garda pani hatayo|out of slot|waiting list ma gayo|kina kick|why kick|kicked after confirm|slot 12 ma sariyo|मेरो स्लट किन सर्यो|स्लट बदलियो',
    en: 'Slots can move until room details go out: squads with an effect take the top slots and the rest move down (you get an alert). In a full free event, a waitlist squad that pays 20 points takes a seat: an unconfirmed squad loses its place first, otherwise the newest one, and its card or 15 points come back. The slot on your ticket when the Room ID arrives is final. Your Alerts and /wallet/ show what happened to yours.',
    ne: 'Room details naaaunjel slot sarna sakcha: effect bhayeko squad le top slot lincha, aru tala sarchan (alert aaucha). Full free event ma waitlist ko squad le 20 points tiryo bhane: pahile unconfirmed squad, natra sabai bhanda naya squad hatcha, ra tyasko card wa 15 points pharkancha. Room ID aauda ticket ma bhayeko slot final. Alerts ra /wallet/ ma k bhayo hera.',
    dv: 'Room details नआउन्जेल slot सर्न सक्छ: effect भएको squad ले top slot लिन्छ, अरू तल सर्छन् (alert आउँछ)। Full free event मा waitlist को squad ले 20 पोइन्ट तिर्यो भने: पहिले unconfirmed squad, नत्र सबैभन्दा नयाँ squad हट्छ, र उसको card वा 15 पोइन्ट फर्कन्छ। Room ID आउँदा ticket मा भएको slot final। Alerts र /wallet/ मा के भयो हेर्नुहोस्।' },
  { id: 'jdfull', q: 'jd fullform|jd full form|jd ko full form|jd meaning|jd bhaneko k ho|what does jd stand for|jd stands for|jd ko matlab|जेडी को पूरा रूप|जेडी भनेको के हो',
    en: 'JD is our brand name: JD Esports Arena, a Free Fire tournament site made in Nepal by Prabin Ayer. It is not short for anything else.', ne: 'JD hamro brand ko name ho: JD Esports Arena, Prabin Ayer le banako Nepal ko Free Fire tournament site. Aru kunai full form chaina.',
    dv: 'JD हाम्रो brand को नाम हो: JD Esports Arena, Prabin Ayer ले बनाएको नेपालको Free Fire tournament site। अरू कुनै full form छैन।' },
  { id: 'random', q: 'random|random player|random lai|random bolau|arko manxe|5th player|jolai ni khelau|line up bahira ko|kick random|sathi lai khelau|बाहिरको खेलाडी ल्याउन मिल्छ|र्‍यान्डम खेलाडी',
    en: 'Only players in your "Verify your squad" line-up (4 + up to 2 subs) can enter the room. Bringing in someone who isn\'t on it (a "random") gets the squad kicked or disqualified from that match. Add subs on your ticket before the room details go out.',
    ne: '"Verify your squad" ma bhayeko player (4 jana + 2 sub samma) matra room ma aauna paincha. Line-up bahira ko "random" lyayo bhane team kick wa disqualify huncha. Sub ticket ma room details aaunu agadi nai hala.',
    dv: '"Verify your squad" मा भएका player (4 जना + 2 sub सम्म) मात्र room मा आउन पाउँछन्। Line-up बाहिरको "random" ल्याए team kick वा disqualify हुन्छ। Sub ticket मा room details आउनुअघि नै राख्नुहोस्।' },
  { id: 'cashback', q: 'esewa ma refund|esewa ma paisa firta|money back|give my money back|paisa firta deu|refund in esewa|cash refund|withdraw mildaina|100 bhanda kam|cant withdraw|paisa nikalna mildaina|रिफन्ड नगदमा आउँछ|रिफन्ड इसेवामा',
    en: 'Refunds and loads stay as points in your JD wallet. To get cash, withdraw to your eSewa from /wallet/ once you have at least 100 points (1% fee, so 100 sends Rs 99). Under 100, use the points to join events or challenges.',
    ne: 'Refund ra load JD wallet mai points ma rahancha. Cash chahiye /wallet/ bata eSewa ma withdraw gara, kam se kam 100 points (1% fee, 100 = Rs 99). 100 bhanda kam bhaye event wa challenge ma use gara.',
    dv: 'Refund र load JD wallet मै पोइन्टमा रहन्छ। Cash चाहिए /wallet/ बाट eSewa मा withdraw गर्नुहोस्, कम्तीमा 100 पोइन्ट (1% शुल्क, 100 = Rs 99)। 100 भन्दा कम भए event वा challenge मा चलाउनुहोस्।' },
  { id: 'khalti', flag: true, q: 'khalti|khalti bata|paid with khalti|khalti payment|ime pay|imepay|fonepay|bank transfer|mobile banking|connect ips|खल्तीबाट तिर्न मिल्छ|खल्ती|खल्तीबाट पोइन्ट हाल्न',
    en: 'Points load only through the eSewa QR on Wallet > Load. Paid with Khalti or another app by mistake? Don\'t pay again: send the screenshot and your username in the JD Esports chat (Messages) and the JD team checks it by hand.',
    ne: 'Points eSewa QR (Wallet > Load) bata matra load huncha. Khalti wa aru app bata galti le pathayau? Pheri natira, JD Esports chat (Messages) ma screenshot pathau, JD team le haath le check garcha.',
    dv: 'पोइन्ट eSewa QR (Wallet > Load) बाट मात्र load हुन्छ। Khalti वा अरू app बाट गल्तीले पठाउनुभयो? फेरि नतिर्नुहोस्, JD Esports chat (Messages) मा screenshot पठाउनुहोस्, JD team ले हातैले जाँच्छ।' },
  { id: 'uploadfail', flag: true, q: 'screenshot pathauna mildaina|screen shot pathau na mildaina|photo pathauna milena|photo upload hudaina|photo upload bhayena|cant upload screenshot|ss upload hudaina|screenshot upload bhayena|photo janna|image upload|फोटो अपलोड भएन|स्क्रिनसट अपलोड भएन',
    en: 'Try: update the app from /download/, allow Photos/Files for JD Arena (Settings > Apps > JD Arena > Permissions) and pick the image from your gallery. Still failing? Say so in the JD Esports chat (Messages).',
    ne: '/download/ bata app update gara, JD Arena lai Photos/Files permission deu (Settings > Apps > JD Arena > Permissions), gallery bata photo chhan. Ajhai bhayena bhane JD Esports chat (Messages) ma bhana.',
    dv: '/download/ बाट app update गर्नुहोस्, JD Arena लाई Photos/Files permission दिनुहोस् (Settings > Apps > JD Arena > Permissions), gallery बाट photo छान्नुहोस्। अझै भएन भने JD Esports chat (Messages) मा भन्नुहोस्।' },
  { id: 'qrname', q: 'qr ma name|qr kasko|pr ayer|qr name|whose qr|qr ma kun name|qr kasko ho|esewa name kasko|क्युआरमा कसको नाम छ|क्युआर नाम',
    en: 'Yes, the JD eSewa QR is in the owner\'s name, Prabin Ayer. Only pay the QR shown on Wallet > Load. /wallet/#load',
    ne: 'Ho, JD ko eSewa QR owner Prabin Ayer ko name ma cha. Wallet > Load ma dekhaeko QR ma matra pay gara. /wallet/#load',
    dv: 'हो, JD को eSewa QR owner Prabin Ayer को नाममा छ। Wallet > Load मा देखाइएको QR मा मात्र pay गर्नुहोस्। /wallet/#load' },
  { id: 'fewteams', q: 'room full navaye|room full na vayeni|kam team aaye|5 team matra|team kam bhaye|team jati vayeni|prize change huncha|not enough teams|kina cancel bhayo|टिम पुगेन भने के हुन्छ|थोरै टिम मात्र भए',
    en: 'In the daily squad events the prize is 95% of the points squads paid, so it grows with every paid squad up to the maximum on the card. If fewer than 7 squads are in two hours before the start, its squads are joined into the next day\'s event for free (unless a JD admin decides to play it anyway). If that one is full or you are already in it, your entry comes back. You can also withdraw up to 2 hours before the start and get all your points back. Other events keep their posted prize.',
    ne: 'Daily squad event ma prize bhaneko squad le tireko points ko 95% ho, tyesaile paid squad badhda prize pani badhcha (card ma lekheko maximum samma). Start bhanda 2 ghanta agadi 7 squad pugena bhane timro squad bholi ko event ma free ma jodincha (JD admin le khelaune nirnaya gare bahek). Tyo full bhaye ya timi pahile nai tyaha bhaye entry firta. Start bhanda 2 ghanta agadi samma withdraw gare sabai points firta. Aru event ko lekheko prize ghatdaina.',
    dv: 'Daily squad event मा prize भनेको squad हरूले तिरेको पोइन्टको 95% हो, त्यसैले paid squad बढेसँगै prize पनि बढ्छ (card मा लेखिएको maximum सम्म)। Start भन्दा 2 घण्टा अघि 7 squad नपुगे तपाईंको squad भोलिको event मा सित्तैमा जोडिन्छ (JD admin ले खेलाउने निर्णय गरेमा बाहेक)। त्यो full भए वा तपाईं पहिल्यै त्यहाँ भए entry फिर्ता। Start भन्दा 2 घण्टा अघिसम्म withdraw गरे सबै पोइन्ट फिर्ता। अरू event को लेखिएको prize घट्दैन।' },
];

// ── matching ──
const SPELL: Record<string, string> = {
  xa: 'cha', chha: 'cha', 6: 'cha', xan: 'chan', hunxa: 'huncha', hunchha: 'huncha', hunx: 'huncha', vayo: 'bhayo', vako: 'bhako', vane: 'bhane', vne: 'bhane',
  vanxa: 'bhancha', kasri: 'kasari', ksri: 'kasari', ksari: 'kasari', hlo: 'hello', helo: 'hello', hlw: 'hello', hloo: 'hello', hellow: 'hello', hii: 'hi', hiii: 'hi', hy: 'hi',
  plz: 'please', pls: 'please', plzz: 'please', u: 'you', r: 'are', ur: 'your', tw: 'ta', ni: 'pani', nai: 'nai', aayena: 'aayena', aaena: 'aayena', ayena: 'aayena', aayana: 'aayena',
  kaile: 'kaile', kahile: 'kaile', kaha: 'kaha', kata: 'kaha', dinu: 'dinu', dinus: 'dinu', dinuna: 'dinu', dinun: 'dinu', garidinu: 'gardinu', gardinus: 'gardinu', tornament: 'tournament',
  turnament: 'tournament', tourament: 'tournament', tournment: 'tournament', tourney: 'tournament', reffund: 'refund', refun: 'refund', widraw: 'withdraw', withdrow: 'withdraw', withdrawl: 'withdraw',
  pasword: 'password', passward: 'password', dimond: 'diamond', diomand: 'diamond', daimand: 'diamond', daimond: 'diamond', points: 'point', pts: 'point', matches: 'match', cards: 'card', khelna: 'khelne', khelnu: 'khelne',
  thanku: 'thanks', thnx: 'thanks', thx: 'thanks', okk: 'ok', okey: 'ok', okay: 'ok', oky: 'ok', 'नमस्ते': 'namaste', nbr: 'number', num: 'number', cancle: 'cancel', cancl: 'cancel', duasa: 'diuso', diusa: 'diuso', kaila: 'kaile', voli: 'bholi',
};
const STOP = new Set(['sir', 'dai', 'bro', 'vai', 'bhai', 'please', 'the', 'a', 'an', 'is', 'i', 'me', 'my', 'to', 'of', 'in', 'on', 'for', 'and', 'it', 'ma', 'ko', 'lai', 'le', 'ta', 'ni', 'pani', 'hai', 'na', 'n', 'ra', 'ki', 'yo', 'tyo', 'jd', 'zulu', 'hajur', 'mero', 'malai', 'can', 'do', 'what', 'how', 'why', 'k', 'ke', 'aba', 'ani', 'ho', 'hola', 'that', 'this', 'you', 'are', 'we', 'our', 'your', 'मेरो', 'मलाई', 'म', 'दाइ', 'भाइ', 'हो', 'छ', 'के', 'अब', 'यो', 'अझै', 'को']);
const norm = (s: string) => String(s || '').toLowerCase().normalize('NFKC').replace(/[’']/g, '').replace(/[^\p{L}\p{N}\p{Extended_Pictographic}ऀ-ॿ]+/gu, ' ')
  .trim().split(/\s+/).filter(Boolean).map((w) => SPELL[w] || w);
const tokens = (s: string) => { const all = [...new Set(norm(s))]; const t = all.filter((w) => !STOP.has(w)); return t.length ? t : all; };

interface Phrase { e: KBEntry; t: string[]; joined: string }
const PHRASES: Phrase[] = K.flatMap((e) => e.q.split('|').map((p) => { const t = tokens(p); return { e, t, joined: t.join(' ') }; }));
export const KB_SIZE = { topics: K.length, phrasings: PHRASES.length };

// typos (13 Nov 2026: "Can u tell me all the rukes" got a hand-off instead of the rules): a player word of 4+ letters
// that isn't in the answer book is read as the one answer-book word it is a single letter away from
const VOCAB = new Set(PHRASES.flatMap((p) => p.t).filter((w) => w.length >= 4));
function oneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}
function fixTypo(w: string): string {
  if (w.length < 4 || VOCAB.has(w) || !/^[a-z]+$/.test(w)) return w;
  let found = '';
  for (const v of VOCAB) {
    if (v !== w && oneEdit(w, v)) { if (found) return w; found = v; }   // two candidates: too unsure, keep the word
  }
  return found || w;
}

export interface KBHit { entry: KBEntry; score: number }
/** Topics that match a player message best, best first. score 1 = an exact known phrasing. */
export function kbMatch(message: string, limit = 3): KBHit[] {
  const q = [...new Set(tokens(message).map(fixTypo))];
  if (!q.length) return [];
  const qs = new Set(q), joined = q.join(' ');
  const best = new Map<string, KBHit>();
  for (const p of PHRASES) {
    if (!p.t.length) continue;
    let score: number;
    if (p.joined === joined) score = 1;
    else {
      const hit = p.t.filter((w) => qs.has(w) || (w.length >= 5 && q.some((x) => x.length >= 5 && (x.startsWith(w) || w.startsWith(x))))).length;
      if (!hit) continue;
      score = 0.6 * (hit / p.t.length) + 0.4 * (hit / q.length);
      if (p.t.length === 1 && q.length > 3) score *= 0.6;   // one shared word in a long message is weak evidence
    }
    const prev = best.get(p.e.id);
    if (!prev || score > prev.score) best.set(p.e.id, { entry: p.e, score });
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, limit);
}

/** 'dv' Devanagari, 'ne' romanized Nepali, 'en' English: from the player's own words. */
export function kbLang(text: string): 'dv' | 'ne' | 'en' {
  if (/[ऀ-ॿ]/.test(text)) return 'dv';
  return /\b(cha|chha|xa|xaina|chaina|huncha|hunxa|hunchha|kasari|kasri|ksri|kaile|kahile|kaha|kati|garne|garnu|gardinu|dinu|bhayo|vayo|bhayena|vayena|aayena|ayena|mero|malai|hamro|tapai|timi|hajur|ho|haina|bro|dai|vai|bhane|vane|paincha|milcha|khelne|khelna|sakchu|parcha|garyo|ramro|ani|ta|ni|pani|aayo|aako|matra|maile|maila|garako|gareko|hunna|hudaina|kina|aauxa|auxa|hijo|aaja|bholi|voli|parxa|xa|na|deu|bolnu|kena)\b/i.test(text) ? 'ne' : 'en';
}

/**
 * The language for this reply, from the player's own messages (newest first): one short English
 * word like "rules" follows the language they were already using, never the app setting.
 * Returns a line for the system prompt.
 */
export function kbReplyLang(playerMsgs: string[], fallback: 'ne' | 'en'): string {
  const name = { dv: 'Nepali in Devanagari script', ne: 'romanized Nepali (Latin letters, like "kasari join garne")', en: 'English' };
  let guess: 'dv' | 'ne' | 'en' | null = null;
  for (const m of [...playerMsgs].reverse()) {
    const t = String(m || '').trim();
    if (!/\p{L}/u.test(t)) continue;
    const l = kbLang(t);
    if (l !== 'en' || t.split(/\s+/).length >= 3) { guess = l; break; }
    guess = guess || 'en';
  }
  return `\n\nLANGUAGE FOR THIS REPLY: ${name[guess || (fallback === 'ne' ? 'dv' : 'en')]}. Use it even if earlier replies used another language.`;
}

const pick = (v: string | string[] | undefined) => !v ? '' : Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : v;
export function kbAnswer(e: KBEntry, lang: 'dv' | 'ne' | 'en'): string {
  return pick(lang === 'dv' ? (e.dv || e.ne) : lang === 'ne' ? e.ne : e.en);
}

/** An instant reply for pure small talk ("hlo", "thanks", "ok 👍"), or null when the message needs a real answer. */
export function kbSmallTalk(message: string): string | null {
  const q = tokens(message);
  if (q.length > 4) return null;
  const [top] = kbMatch(message, 1);
  if (!top || !top.entry.small || top.score < 0.85) return null;
  return kbAnswer(top.entry, kbLang(message));
}

/** Checked answers for the AI prompt: the topics this message is about, in English (the AI writes the reply language). */
export function kbPrompt(message: string): string {
  const hits = kbMatch(message, 3).filter((h) => h.score >= 0.4 && !h.entry.small);
  if (!hits.length) return '';
  return '\n\nJD ANSWER BOOK, checked answers to the topic of the player\'s LAST message (use the facts, write it in your own words and in the player\'s language; the live data and the account note win for times, seats and their own points):\n' +
    hits.map((h) => `- ${h.entry.id}: ${pick(h.entry.en)}`).join('\n');
}

// Answers that depend on today's events or on the player's own account: the AI, which sees the live data, writes those.
const LIVE = new Set(['nexttour', 'schedule', 'solowhen', 'results', 'resultlate', 'map', 'mega', 'full', 'free', 'matches', 'modes', 'platform', 'groups', 'prize', 'prizehalf', 'prizewhere',
  'balance', 'deducted', 'removed', 'slotnum', 'slotmoved', 'confirm', 'cancelled', 'loadpending', 'withdrawpending', 'refundmissing', 'tenpercent', 'freecardmissing', 'chtimes', 'live', 'rude', 'host', 'adminplay']);
// Something on the phone or the account doesn't work: the checked steps go out first, also on a looser match.
const FIX = new Set(['loginerror', 'forgotpw', 'forgotpin', 'blackscreen', 'notif', 'uploadfail', 'phonelag']);
/** A clear, known question with a fixed answer: sent at once, no AI, no quota. null = let the AI answer.
 *  inChat: a conversation is going on, so one word ("withdraw", "rules") may be a follow-up and goes to the AI. */
export function kbInstant(message: string, recent: string[] = [], inChat = false, said: string[] = []): string | null {
  const q = tokens(message);
  if (!q.length || q.length > 9 || (inChat && q.length < 2) || /\n|\d{3}/.test(message.trim())) return null;
  const [top, next] = kbMatch(message, 2);
  if (!top || (next && top.score - next.score < 0.1)) return null;
  const fix = FIX.has(top.entry.id);
  if (top.score < (fix ? 0.65 : 0.9) || top.entry.small || (top.entry.flag && !fix) || LIVE.has(top.entry.id)) return null;
  const own = kbLang(message);   // a short English word from a player who writes Nepali gets Nepali
  const lang = own !== 'en' || q.length >= 3 ? own : ([...recent].reverse().map(kbLang).find((l) => l !== 'en') || 'en');
  // the same steps twice help nobody: the second time the AI looks further
  const all = [top.entry.en, top.entry.ne, top.entry.dv].flat().filter(Boolean).map((a) => String(a).slice(0, 60));
  if (said.some((s) => all.some((a) => s.startsWith(a)))) return null;
  return kbAnswer(top.entry, lang);
}
/** The checked facts about one message, for the AI. */
export const kbFacts = (message: string) => kbMatch(message, 2).filter((h) => h.score >= 0.5 && !h.entry.small).map((h) => pick(h.entry.en));
/** A problem only a person can settle (payment missing, ban, dispute...), by the answer book. */
export const kbNeedsPerson = (message: string) => { const [t] = kbMatch(message, 1); return !!t && !!t.entry.flag && t.score >= 0.6; };

/** When every AI model failed: the best checked answer, or null when nothing matches well enough. */
export function kbFallback(message: string): { text: string; flag: boolean } | null {
  const [top] = kbMatch(message, 1);
  if (!top || top.score < 0.45) return null;
  return { text: kbAnswer(top.entry, kbLang(message)), flag: !!top.entry.flag };
}
