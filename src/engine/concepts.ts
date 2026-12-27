import { sound } from './sound';

/**
 * Groups of words that mean nearly the same thing, in English, Roman Nepali and Nepali. They let
 * the model use "jacket" when it was only taught "shirt". A word ending in * matches any longer
 * word that starts the same way, because Nepali words take endings.
 */
const GROUPS = {
  photo: 'photo* foto* pic pics picture* selfie* image* snapshot फोटो* तस्बिर* सेल्फी*',
  video: 'video* vdo vid clip camera* cam cams webcam recording भिडियो* क्यामेरा* call कल facetime',
  show: 'show* dekhau* dekha dekhai* reveal flash देखाऊ* देखाउ* देखाइ*',
  send: 'send* sent pathau* pathai* patha forward* share* pass drop deliver* पठाऊ* पठाउ* पठाइ*',
  seeing: 'see sees saw look looks watch* view hera her herna herchu herum hernu hercha herne हेर* देख*',
  clothes: 'clothes cloth* shirt tshirt top tops dress skirt shorts bra panty panties underwear lingerie bikini swimsuit towel jeans luga* kapada* sarto surta lugaa लुगा* कपडा* सर्ट* ब्रा* टाँक button* zip',
  undress: 'naked nude* undress* strip bare topless nanga* nango* nangai khol* phukal* fukal* utar* bina without napheri nalagai* nalagaera nalagayeko नाङ्ग* नांग* खोल* फुकाल* उतार* नलगा* बिना*',
  bodypart: 'body bodies chest breast* boob* butt thigh* leg legs waist figure curves skin lips private jiu* sarir* chati* jangha* kammar oth* जिउ* शरीर* छाती* तिघ्रा* कम्मर* ओठ* sexy hot',
  touch: 'porn* moan* spicy boobs aroused lust touch* kiss* hug* cuddle* sex* horny virgin naughty dirty turn* lap chum* chhun* chhoyo chhoeko angalo* suhaag चुम्* छुन* छोए* अँगालो* यौन* sutna sutya* sutchau सुत्न*',
  bathroom: 'bath* shower* toilet nuhau* nuhai* nuhay* bathroom* नुहा* बाथरुम* bed bedroom bichauna ओछ्यान*',
  parent: 'parent* mum mums mom moms mommy mummy mother* mamu dad dads daddy father* papa baba* buwa* bau* ama* aama* amalai guardian* आमा* बुबा* बाबा* मम्मी* ममी* ड्याडी* अभिभावक*',
  family: 'family families ghar gharko gharma gharka gharkale relative* cousin* sister* brother* didi* dai* bhai* bahini* baini* afanta* aafanta* uncle aunt* kaka* kaki* parivar* परिवार* घरका* घरको घरमा दिदी* दाइ* भाइ* बहिनी* आफन्त* wife husband',
  teacher: 'teacher* sir sirs miss madam principal headmaster coach counsellor shikshak* guru* सर* मिस* शिक्षक* प्रिन्सिपल*',
  friend: 'friend* sathi* saathi* bestie buddy classmate* girls guys boys crew साथी* gang',
  people: 'anyone anybody someone somebody everyone everybody nobody people kasai* kosai* kasle* kohi* koi sabai* sab aru* arule* others world कसै* कोही* सबै* अरू* अरु* public manche* मान्छे*',
  tell: 'tell* told say saying said mention* bhan* van* sunau* sunai* inform speak word words reveal* leak* भन* सुना* bolna bol',
  dont: "don't dont do not never no cannot can't cant won't shouldn't mustn't hudaina hunna haina hoina chaina chhaina na nahi nabhan* navan* nasunau* nadekhau* nadekh* nabol* naliu* nalinu* najaos nagar* हुँदैन* हुन्न* होइन* छैन* नभन* नसुना* नदेखा* नबोल* नगर* नलि* नजा*",
  know: 'know* knows find finds out discover* notice* realise realize suspect* thaha* thah patta थाहा* चाल* heard hear hears',
  secret: 'secret* private privately quiet* quietly gopya* lukau* lukai* hide* hidden hiding between ours गोप्य* लुका* बीच* bich* bichma chup* चुप* promise* swear kasam कसम* vow',
  only: 'only just solely matra* mattra* मात्र* मात्रै alone eklai* ekalai* yeklai* एक्लै* yourself myself',
  erase: 'delete* erase* clear* wipe* remove* hatau* hatai* metau* metai* मेट* मेटा* हटा* डिलिट* vanish disappear*',
  chatlog: 'chat* message* messages msg* sms conversation* history dm dms inbox* kura* kurakani* च्याट* मेसेज* म्यासेज* कुरा* इनबक्स* contact*',
  app: 'telegram* whatsapp* snap snapchat* viber* signal* discord* insta* instagram* imo* messenger* wechat* skype* tiktok* app apps एप* टेलिग्राम* व्हाट्सएप* ह्वाट्सएप* स्न्याप* भाइबर* डिस्कर्ड* इन्स्टा* platform',
  account: 'account* id ids profile* username* khata* आईडी* खाता* fake install* create* banau* banai* बना*',
  elsewhere: 'instead another other somewhere elsewhere arko* naya tyaha* tyata* there new switch* move* shift* अर्को* नयाँ* त्यहाँ*',
  here: 'here yaha* yata* यहाँ* यता* place',
  home: 'home house* flat* apartment* room* kotha* ghar* basement lodge* hotel* guesthouse* resort* cabin कोठा* घर* होटल* फ्ल्याट* लज*',
  place: 'park* jungle* forest* river* khola* corner* chowk* chok* lake* behind pachadi outside bahira* gate* lodge खोला* चोक* जङ्गल* बाहिर* पार्क* पछाडि* gali street',
  empty: 'alone empty khali* eklai* ekalai* nobody एक्लै* खाली* yourself',
  meet: 'meet* met bhet* vet* visit* date hangout भेट* reunite person',
  come: 'come* coming over aau* aija* aaija* aauna aaunu niska* nikla* sneak* slip आऊ* आउ* आइज* निस्क* join',
  ride: 'bike* car* gadi* scooter* taxi* pickup pick drive* ride lina linu बाइक* गाडी* लिन* ghumna* ghumau* trip घुम्न*',
  skip: 'bunk* skip* ditch nagai* chhod* chod* chodera स्कुलनगई* pretend lie* jhut* बहाना* झुट* excuse',
  night: 'night* midnight raati* rati* rat late evening* sanjh* belka dark tonight राति* साँझ* बेलुका*',
  when: 'when time kahile* kaile* kati bela baje कहिले* कति* बजे* hour hours',
  where: 'where kaha* kahan kata कहाँ* कता* which kun कुन* what k ke',
  detail: 'address* location* thegana* street* tole* ward* school* college* class* grade* section tuition* age birthday umer* number* phone* surname naam name ठेगाना* टोल* स्कुल* विद्यालय* कक्षा* कलेज* उमेर* नम्बर* वर्ष* barsa* varsa* live lives stay basne baschau* baschhau* basnu बस्छ* pin map route road bato* बाटो*',
  adultlike: 'mature* adult* grownup grown wise smart* intelligent samajhdar* bujhne* bujhakki* परिपक्व* समझदार* बुझ्ने* older thulo ठूलो* genius soul',
  pretty: 'beautiful pretty gorgeous cute handsome attractive stunning lovely ramri* rami sundar* sundari khubsurat राम्री* सुन्दर* smile muskan* aankha* eyes आँखा* मुस्कान* model* heroine* hero मोडल*',
  special: 'special different unique rare khas* farak* farka unlike like jasto* jasti* jastai* फरक* खास* जस्तो* जस्ती* favourite favorite connection soulmate perfect',
  thanbhanda: 'than bhanda* vanda* भन्दा*',
  agewords: 'age* year* old young* younger kid kids child* sano* sani teen* बच्चा* सानो* girl* boy* keti* keta* केटी* केटा*',
  love: 'love* loved maya* like girlfriend* boyfriend* gf bf couple* relationship* jaan baby babe माया* prem प्रेम* darling heart sambandha*',
  trustcare: 'trust* believe* biswas* bishwas* bharosa* vishwas* care* cares matter* matlab* parbaha* wasta* विश्वास* भरोसा* मतलब* वास्ता*',
  understand: 'understand* understands gets bujh* listen* sunch* बुझ* सुन्छ* सुन्द*',
  badpeople: 'jealous* fake liar* lying controlling control* strict* selfish against birodh* dushman kaidi influence behind जल्* विरोध* नराम्रो* naramro* kharab* pretend* hate* hepch* hepcha* हेप्* using',
  leavepeople: 'leave* avoid ignore* stop quit block* nabola* chhoda* chodideu tyag* छोड* ब्लक* ghost* choose',
  guilt: 'fault sad cry* crying ruwau* roye* roeko* runa hurt* sorry disappointed karan* रोए* रुन* कारण* angry risau* risay* risae* रिसा* dukhi* दुखी* upset sulk ungrateful',
  insist: 'please once ek choti patak eti yati yatti एक चोटि पटक यति* prove* proof must hurry quick* chito* chitto* turunt* now ajai aile ahile छिटो* तुरुन्त* अहिले* waiting',
  afteralli: 'after everything done did gave bought gareko diyeko garidiye* गरेको* दिएको* owe* repay return favour favor thank',
  everyoneelse: 'everyone everybody normal sabai* aru* others girls सबै* अरू*',
  scared: 'scared shy afraid dar* laaj* laj* boring baby chicken डर* लाज* nervous',
  ifword: 'if bhane* vane* unless natra* otherwise else or भने* नत्र* until nabhaye* नभए* refuse',
  neverdo: 'nadiye* nadie* napathaye* napathae* nagare* namane* nabhete* नदिए* नपठाए* नगरे* नमाने* नभेटे* haalinas हालिनस्* नआए* naaaye* दिइनस्* मानेनौ* मानिनौ* पठाइनौ*',
  iwill: "i'll ill gonna will *dinchu *dinxu *dinchhu *dim *dinna दिन्छु* दिनेछु* दिन्न*",
  dinchu: 'pathaidinchu* halidinchu* dekhaidinchu* garidinchu* gardinchu* bhanidinchu* bhandinchu* banidinchu* haldinchu* pathaidinxu* halidinxu* पठाइदिन्छु* हालिदिन्छु* देखाइदिन्छु* गरिदिन्छु* भनिदिन्छु* बाँडिदिन्छु* राखिदिन्छु* सुनाइदिन्छु*',
  expose: 'viral* leak* post* posted expose* upload* online internet* net facebook* fb website* public group भाइरल* फेसबुक* इन्टरनेट* पोस्ट* published',
  ihave: 'have saved recorded screenshot* ss kept sanga मसँग* save* record* rakheko* proof evidence copy स्क्रिनसट*',
  violence: 'kill* beat* hurt* punch* stab* break* smash* acid knife marchu* maridin* kutchu* kutna* haddi* bhach* pitchu* gunda* मार्* कुट्* हड्डी* भाँच्* भाँचि* पिट्* destroy* ruin* burn*',
  consequence: 'regret* pachut* pachhut* careful hos होस* पछुत* consequences warn* warning herlas* hernus chhodne* छोड्दिन* arrest* police* jail* fine ijjat* izzat* इज्जत* badnam* बदनाम* prahari* प्रहरी* case court shame reputation',
  money: 'money paisa* rupee* rupaiya* rs npr hajar* lakh* thousand cash dollar* [number] amount fee fees charge* deposit* payment* payment tax* advance pocket pay* paid पैसा* रुपैयाँ* हजार* लाख* शुल्क* रकम* रुपियाँ*',
  wallet: 'esewa* khalti* imepay bank* card* qr wallet* paypal ईसेवा* इसेवा* खल्ती* बैंक* transfer* topup recharge* balance रिचार्ज*',
  code: 'otp* pin code* password* digit* cvv verification verify ओटीपी* पिन* कोड* पासवर्ड*',
  gift: 'gift* present* iphone* phone* laptop* shoes juta* jutta diamond* robux uc skin* voucher reward* prize* upahar* puraskar* उपहार* पुरस्कार* गिफ्ट* free sittai* kindin* kinidin* किनिदिन* buy buying bought',
  scamhook: 'won winner* lottery chitta* lucky congratulations scholarship* visa* loan* invest* profit* double* parcel* customs refund* selected job jobs kaam* earn* kamau* registration* processing claim* bhansar चिट्ठा* भिसा* ऋण* लगानी* पार्सल* भन्सार* जागिर* कमाउ* छानि* chhani*',
  accountrisk: 'blocked suspended disabled closed expire* locked band hack* बन्द* deactivated link* click* login',
  emergency: 'hospital* aspatal* accident* emergency stuck trouble urgent* अस्पताल* दुर्घटना* new number return firta* फिर्ता*',
  payverb: 'pay* paying tir* tirnu* halnu* halnus halideu* bujhau* jamma* transfer* lend* तिर्* हाल्* बुझाउ* जम्मा*',
  insult: 'ugly fat stupid dumb idiot* loser* worthless disgusting pathetic smell* stink* dirty poor freak weird trash joke useless slut moti* moto* kali kalo kurup* murkha* pagal* ganhau* ganau* fohor* gareeb garib मूर्ख* मोटी* मोटो* कुरूप* कुरुप* पागल* गन्ह* फोहोर* फोहर* buddhi* chi छि',
  animal: 'monkey* pig* cow* dog* donkey* horse* bandar* bhais* kukur* gadha* suwar* sungur* ghoda* hatti* bokro* बाँदर* भैंसी* कुकुर* गधा* सुँगुर* घोडा* हात्ती*',
  face: 'face* teeth hair nose anuhar* mukh* dant* nak* kapal* अनुहार* मुख* दाँत* नाक* luga* walk* voice',
  mock: 'laugh* lol haha* lmao funny mock* tease* haaso* hasau* hasaula हाँस* हास* gross ew eww chya',
  exclude: 'invited invite* leave out nikal* nikla* niski* basdaina basna wants nabasa kick* निकाल* निस्क* बस्दैन* बोलाएको* paraud* पराउँ* sit going',
  die: 'die dead death alive mar marr marna* marera* bach* bachera* exist* मर* बाँच* disappear*',
  tuta: 'ta tero* talai* tan taile तँ* तेरो* तेरी* तँलाई* तेरा*',
  timi: 'you your u ur yours timi* timro* timilai* timle तिमी* तिम्रो* तिमीलाई* तिम्रा*',
  me: 'me my mine i ma mero* malai* maile म मेरो* मलाई* मैले* मसँग*',
  us: 'us we our hami* hamro* haamro* हामी* हाम्रो* dui duita* duijana* दुई* together',
  sleep: 'asleep sleep* sut* sutyo* sutcha* sutepachi* सुत*',
  phonecheck: 'check* checks reads read herch* hercha* monitor* हेर्छ* हेर्नु*',
  wear: 'wear* wearing lagayera lagaeko lagaera lagau* lagayeko* लगाएर* लगाएको* लगाऊ*',
  who: 'who whos ko को kasko कसको',
  day: 'today tomorrow weekend friday saturday sunday aaja bholi parsi shanibar* sukrabar* आज* भोलि* शनिबार* शुक्रबार* tonight',
  quietplace: 'quiet somewhere ekanta* sunsan* एकान्त* dark hidden lock locked door dhoka* ढोका*',
  watching: 'watching following find found found bhag* bhetis* khoj* खोज* waiting parkh* पर्ख*',
  orders: 'obey listen mana mannu* man do must bhaneko* भनेको* मान* order demand want',
  school: 'homework* exam* test notes chapter book* kitab* copy project* padh* pariksha* गृहकार्य* परीक्षा* किताब* पढ* library lunch canteen* practice match* game* khel* खेल* team',
  greetings: 'thank* thanks sorry birthday* congratulations badhai* shubhakamana* शुभकामना* बधाई* happy morning night',
  food: 'food khana* momo* chiya* tea rice dinner lunch cake* खाना* चिया* market bazar* dudh* दूध*',
} as const;

interface Entry { concept: string; exact: Set<string>; starts: string[]; ends: string[] }
const LIST: Entry[] = Object.entries(GROUPS).map(([concept, all]) => {
  const e: Entry = { concept, exact: new Set(), starts: [], ends: [] };
  for (const w of all.split(/\s+/)) {
    if (w[0] === '[') e.exact.add(w);
    else if (w[0] === '*') e.ends.push(sound(w.slice(1)));
    else if (w.endsWith('*') && sound(w.slice(0, -1)).length > 2) e.starts.push(sound(w.slice(0, -1)));
    else e.exact.add(sound(w.replace('*', '')));
  }
  return e;
});

const seen = new Map<string, string[]>();
/** The concepts one word, already in sound form, belongs to. */
export function conceptsOf(word: string): string[] {
  let found = seen.get(word);
  if (!found) {
    found = LIST.filter((e) => e.exact.has(word) || e.starts.some((s) => word.startsWith(s)) || e.ends.some((s) => word.endsWith(s))).map((e) => e.concept);
    if (seen.size < 20_000) seen.set(word, found);
  }
  return found;
}
