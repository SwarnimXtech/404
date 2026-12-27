import type { SignId, Text, Text3 } from '../engine/types';
import { tidy } from '../i18n/tidy';

const x = (en: string, ne: string): Text => ({ en, ne });
const y = (en: string, ne: string, rn: string): Text3 => ({ en, ne, rn });

/** What a person can be writing about. The order does not matter: the model carries its own list. */
export type Topic =
  | 'photo_ask' | 'photo_sent' | 'blackmail' | 'meet' | 'secret' | 'stranger' | 'fake' | 'hacked' | 'code' | 'scam' | 'bully' | 'hurt' | 'known'
  | 'tell' | 'report' | 'friend' | 'love' | 'parent' | 'night' | 'deepfake' | 'proof' | 'afraid' | 'sad' | 'exam'
  /** Found by rules in engine/ask.ts, not by the model, which never learned them. */
  | 'locked' | 'agreed'
  | 'hi' | 'thanks' | 'bye' | 'how' | 'who' | 'can' | 'private' | 'yes' | 'no' | 'rude' | 'bored' | 'good' | 'other';

export interface Answer {
  /** The first answer. */
  say: Text3;
  /** What to do, in order. */
  steps?: Text3[];
  /** Said when the person asks to hear more. */
  more?: Text3;
  /** Pages of this site that do the next step. */
  go?: ('help' | 'evidence' | 'links' | 'profile' | 'check' | 'connect' | 'account' | 'private' | 'locked')[];
  /** Shows the people to phone. */
  call?: ('child' | 'police' | 'suicide' | 'cyber')[];
  /** Offers to write the message to a trusted adult. */
  tell?: string;
  /** Things the person may want to say next. */
  next?: Topic[];
}

export const ANSWERS: Record<Topic, Answer> = tidy({
  locked: {
    say: y('You do not have to break into it. A lock is usually about privacy, and forcing it open mostly ends in a second phone. What matters is whether somebody told them to hide it.', 'लक तोड्नु पर्दैन। लक प्रायः गोपनीयताका लागि हुन्छ, र जबर्जस्ती खोल्दा बच्चाले अर्को फोन लुकाउँछ। लुकाउन कसैले भनेको हो कि होइन, मुख्य कुरा त्यो हो।', 'Lock todna pardaina. Lock prayah privacy ko lagi huncha, ra jabarjasti kholda baccha le arko phone lukaucha. Lukauna kasaile bhaneko ho ki hoina, mukhya kura tyo ho.'),
    steps: [
      y('Say: "You can have private chats. Did somebody ask you to hide this one?"', 'भन्नुहोस्: "निजी च्याट राख्न पाउँछौ। यो लुकाउन कसैले भनेको हो?"', 'Bhannus: "Private chat rakhna pauchau. Yo lukauna kasaile bhaneko ho?"'),
      y('Look for changes you can see without the chat: gifts, fear after using the phone, a much older friend.', 'च्याटबिनै देखिने परिवर्तन हेर्नुहोस्: उपहार, फोनपछि डर, धेरै जेठो साथी।', 'Chat bina nai dekhine parivartan hernus: gift, phone pachi dar, dherai jetho sathi.'),
      y('Show them the private check. It needs no chat, and the answers stay with them.', 'निजी जाँच देखाइदिनुहोस्। त्यसमा च्याट चाहिँदैन, र उत्तर उनीसँगै रहन्छ।', 'Private check dekhaidinus. Tyasma chat chahidaina, ra answer uni sangai rahancha.'),
    ],
    more: y('No website can open a locked WhatsApp chat, and we would not build one that does. If you see a threat, a photo demand or a plan to meet, do not wait for the chat: call {child} or {police}.', 'WhatsApp को लक गरिएको च्याट कुनै वेबसाइटले खोल्न सक्दैन, र हामी त्यस्तो बनाउँदैनौँ। धम्की, फोटोको माग वा भेट्ने योजना देखिए च्याट नपर्खी {child} वा {police} मा फोन गर्नुहोस्।', 'WhatsApp ko lock gareko chat kunai website le kholna sakdaina, ra hami tyasto banaudainau. Dhamki, photo ko maag wa bhetne plan dekhiye chat naparkhi {child} wa {police} ma phone garnus.'),
    go: ['locked', 'private'], next: ['parent', 'night'],
  },
  agreed: {
    say: y('A yes only counts when you could also have said no. If the other person is much older, or got the yes with fear, guilt or a secret, it is not on you, and you can stop now.', '"हुन्छ" को अर्थ तब मात्र हुन्छ जब "हुँदैन" पनि भन्न सकिन्थ्यो। अर्को मानिस धेरै जेठो छ, वा डर, दोष वा गोप्य कुराले "हुन्छ" भनाएको हो भने त्यो तपाईंको गल्ती होइन, र अहिले पनि रोक्न सकिन्छ।', '"Huncha" ko artha taba matra huncha jaba "hudaina" pani bhanna sakinthyo. Arko manche dherai jetho cha, wa dar, dosh wa secret le "huncha" bhanayeko ho bhane tyo timro galti hoina, ra ahile pani rokna sakincha.'),
    steps: [
      y('Say no to one small thing. Someone who respects you will stop.', 'एउटा सानो कुरामा "हुँदैन" भन्नुहोस्। आदर गर्ने मानिस रोकिन्छ।', 'Euta sano kura ma "hudaina" bhana. Respect garne manche rokincha.'),
      y('Do not send private photos, also when you both want to.', 'दुवैलाई मन भए पनि निजी फोटो नपठाउनुहोस्।', 'Dubai lai man bhaye pani private photo napathau.'),
      y('Try the private check. Nobody sees your answers.', 'निजी जाँच गर्नुहोस्। उत्तर कसैले देख्दैन।', 'Private check gara. Answer kasaile dekhdaina.'),
    ],
    more: y('Liking someone your own age is normal and nothing to hide. In Nepal, a yes from someone under 18 does not count as legal consent, so an adult who asks for it is the one doing wrong. You can call {child} and just ask a question.', 'आफ्नै उमेरको मानिस मन पराउनु सामान्य हो। नेपालमा १८ मुनिको "हुन्छ" कानुनी सहमति मानिँदैन, त्यसैले त्यो माग्ने वयस्क नै गलत हो। {child} मा कुरा गर्न सक्नुहुन्छ।', 'Aafnai umer ko manche man paraunu normal ho. Nepal ma 18 muni ko "huncha" kanuni consent manidaina, tyasaile tyo magne adult nai galat ho. {child} ma kura garna sakchau.'),
    go: ['private'], tell: 'uneasy', next: ['love', 'photo_ask', 'tell'],
  },
  photo_ask: {
    say: y("You don't have to send anything, whoever is asking. Someone who cares about you accepts a no the first time.", 'जसले मागे पनि तपाईंले केही पठाउनैपर्दैन। माया गर्ने मानिसले पहिलो पटकको "हुँदैन" नै मान्छ।', 'Jasle mage pani timile kehi pathaunai pardaina. Maya garne manche le pahilo patak ko "hudaina" nai mancha.'),
    steps: [
      y('Say it once and clearly: "I don\'t send photos like that."', 'एकपटक प्रस्ट भन्नुहोस्: "म त्यस्तो फोटो पठाउँदिनँ।"', 'Ek choti prasta bhana: "Ma tyasto photo pathaudina."'),
      y('If they ask again, stop answering and block them.', 'फेरि मागे जवाफ नदिई ब्लक गर्नुहोस्।', 'Feri mage jawaf nadii block gara.'),
      y('Keep the messages, and show them to someone you trust.', 'सन्देश नमेट्नुहोस्, भरोसाको मानिसलाई देखाउनुहोस्।', 'Message nameta, bharosa ko manche lai dekhau.'),
    ],
    more: y('Once a photo is sent, nobody can promise where it goes, even if it is set to disappear, because the other phone can take a screenshot. If you like this person, you can still say no and see how they take it. Getting angry about a no tells you a lot.', 'फोटो पठाएपछि त्यो कहाँ पुग्छ कसैले भन्न सक्दैन। हराउने फोटोको पनि स्क्रिनसट लिन सकिन्छ। मन परेको मानिसलाई पनि "हुँदैन" भन्न सकिन्छ। त्यसमा रिसाउनुले धेरै कुरा बताउँछ।', 'Photo pathaepachi tyo kaha pugcha kasaile bhanna sakdaina. Haraune photo ko pani screenshot lina sakincha. Man pareko manche lai pani "hudaina" bhanna milcha. Tyasma risaunu le dherai kura batauncha.'),
    next: ['photo_sent', 'blackmail', 'report'],
  },
  photo_sent: {
    say: y('You are not the first person this has happened to, and it is not the end of everything. What matters now is the next step, not blame.', 'यस्तो हुने तपाईं पहिलो मानिस होइन, र यसले सबै सकिँदैन। अहिले दोष होइन, अर्को कदम महत्त्वपूर्ण छ।', 'Yasto hune timi pahilo manche hoinau, ra yesle sabai sakidaina. Ahile dosh hoina, arko kadam important cha.'),
    steps: [
      y('Send nothing more, whatever they say.', 'जे भने पनि अरू केही नपठाउनुहोस्।', 'Je bhane pani aru kehi napathau.'),
      y('Keep the chat and their username. Do not delete it yet.', 'च्याट र युजरनेम राख्नुहोस्। अहिले नमेट्नुहोस्।', 'Chat ra username rakha. Ahile nameta.'),
      y('Tell one adult you trust today. You can also use Take It Down, a free service that helps remove such photos of people under 18.', 'आजै भरोसाको एक जना ठूलो मानिसलाई भन्नुहोस्। १८ वर्षमुनिकाको यस्तो फोटो हटाउन सघाउने निःशुल्क सेवा Take It Down पनि छ।', 'Aajai bharosa ko ek jana thulo manche lai bhana. 18 muni ko yasto photo hatauna sahayog garne free service Take It Down pani cha.'),
    ],
    more: y('Take It Down makes a kind of fingerprint of the photo on your own phone, so the photo itself is not uploaded. Some big apps then look for that fingerprint and remove copies. You find the link under Get help. If they start to threaten you, tell me and we do that part together.', 'Take It Down ले तपाईंकै फोनमा फोटोको एक किसिमको औँठाछाप बनाउँछ, फोटो अपलोड हुँदैन। अनि केही ठूला एपले त्यही छाप खोजेर फोटो हटाउँछन्। लिङ्क "सहयोग" मा छ। धम्की आयो भने मलाई भन्नुहोस्, त्यो पनि मिलेर हेरौँला।', 'Take It Down le timro phone mai photo ko ek kisim ko fingerprint banaucha, photo upload hudaina. Ani kehi thula app le tyahi khojera photo hatauchan. Link "Help" ma cha. Dhamki aayo bhane malai bhana, tyo pani milera heraula.'),
    go: ['help', 'evidence'], call: ['child'], tell: 'sent', next: ['blackmail', 'tell', 'proof'],
  },
  blackmail: {
    say: y('This is blackmail, and it is not your fault. Do not pay and do not send anything else, because that usually makes them ask for more.', 'यो ब्ल्याकमेल हो, र यसमा तपाईंको गल्ती छैन। पैसा नदिनुहोस्, अरू केही नपठाउनुहोस्, किनभने त्यसपछि प्रायः झन् धेरै माग्छन्।', 'Yo blackmail ho, ra yesma timro galti chaina. Paisa nadeu, aru kehi napathau, kinabhane tyaspachi prayah jhan dherai magchan.'),
    steps: [
      y('Take screenshots of the threats and their profile, with the date.', 'धम्की र उनको प्रोफाइलको मितिसहित स्क्रिनसट लिनुहोस्।', 'Dhamki ra usko profile ko screenshot leu, date dekhine gari.'),
      y('Stop answering. Block them after you have saved the proof.', 'जवाफ दिन रोक्नुहोस्। प्रमाण राखेपछि ब्लक गर्नुहोस्।', 'Jawaf dina roka. Proof rakhepachi block gara.'),
      y('Tell an adult now, and call the police on {police} or the child helpline on {child}.', 'अहिले नै ठूलो मानिसलाई भन्नुहोस्, र प्रहरी {police} वा बाल हेल्पलाइन {child} मा फोन गर्नुहोस्।', 'Ahile nai thulo manche lai bhana, ra police {police} wa child helpline {child} ma phone gara.'),
    ],
    more: y('People who do this write to many others at once and want fast money. Silence plus proof is what works against them. The Cyber Bureau takes complaints about blackmail with photos. If you are under 18, a parent or another adult can go with you.', 'यस्तो गर्नेहरूले एकैचोटि धेरैलाई लेख्छन् र छिटो पैसा चाहन्छन्। जवाफ नदिनु र प्रमाण राख्नु नै राम्रो उपाय हो। साइबर ब्यूरोले फोटोको ब्ल्याकमेलको उजुरी लिन्छ। १८ वर्षमुनि भए अभिभावक वा अर्को ठूलो मानिस सँगै जान सक्छन्।', 'Yasto garne le ekaichoti dherai lai lekhchan ra chito paisa chahanchan. Jawaf nadinu ra proof rakhnu nai ramro upaya ho. Cyber Bureau le photo ko blackmail ko ujuri lincha. 18 muni bhaye guardian wa arko thulo manche sangai jana sakchan.'),
    go: ['evidence', 'help'], call: ['police', 'child', 'cyber'], tell: 'threat', next: ['proof', 'tell', 'report'],
  },
  meet: {
    say: y('Please do not go alone, and do not go in secret. A person you only know online may not be who they say.', 'एक्लै नजानुहोस्, लुकेर पनि नजानुहोस्। अनलाइनमा मात्र चिनेको मानिस उसले भनेजस्तो नहुन सक्छ।', 'Eklai najau, lukera pani najau. Online ma matra chineko manche usle bhaneko jasto nahuna sakcha.'),
    steps: [
      y('Ask for a video call first. Making excuses every time is a warning.', 'पहिले भिडियो कल माग्नुहोस्। हरेक पटक बहाना गर्नु चेतावनी हो।', 'Pahila video call maga. Har patak bahana garnu warning ho.'),
      y('Tell a parent or another adult who it is, where and when.', 'को हो, कहाँ र कति बजे, अभिभावक वा अर्को ठूलो मानिसलाई भन्नुहोस्।', 'Ko ho, kaha ra kati baje, guardian wa arko thulo manche lai bhana.'),
      y('If you still meet, choose a busy place in the daytime and take someone with you.', 'भेट्नै परे दिउँसो, भीड हुने ठाउँमा, कसैलाई साथ लिएर भेट्नुहोस्।', 'Bhetnai pare diuso, bhid hune thau ma, kasailai sath liyera bheta.'),
    ],
    more: y('A home, a room, a hotel or a ride with them is never a first meeting. Say "my brother is coming too" and watch the answer. Someone who means well says "great". Someone who gets angry, or wants it kept secret, has given you the answer.', 'घर, कोठा, होटल वा उनकै गाडी पहिलो भेट्ने ठाउँ होइन। "दाइ पनि आउनुहुन्छ" भनेर हेर्नुहोस्। राम्रो नियत भए "हुन्छ" भन्छ। रिसायो वा गोप्य राख भन्यो भने जवाफ त्यही हो।', 'Ghar, kotha, hotel wa usko gadi pahilo bhetne thau hoina. "Dai pani aaunu huncha" bhanera hera. Ramro niyat bhaye "huncha" bhancha. Risayo wa secret rakha bhanyo bhane jawaf tyahi ho.'),
    tell: 'uneasy', next: ['fake', 'secret', 'tell'],
  },
  secret: {
    say: y('Be careful here. Asking you to hide a chat, delete it or move to another app keeps away the people who could help you.', 'यहाँ होस् गर्नुहोस्। च्याट लुकाउन, मेटाउन वा अर्को एपमा जान भन्दा सहयोग गर्न सक्ने मानिस टाढा हुन्छन्।', 'Yaha hos gara. Chat lukauna, metauna wa arko app ma jana bhanda help garna sakne manche tadha hunchan.'),
    steps: [
      y('Stay in this app and keep the messages.', 'यही एपमा बस्नुहोस् र सन्देश राख्नुहोस्।', 'Yahi app ma basa ra message rakha.'),
      y('Say: "I don\'t keep secrets from my family."', 'भन्नुहोस्: "म परिवारसँग कुरा लुकाउँदिनँ।"', 'Bhana: "Ma pariwar sanga kura lukaudina."'),
      y('Tell one person you trust that you were asked to keep it secret.', 'गोप्य राख्न भनिएको कुरा भरोसाको एक जनालाई भन्नुहोस्।', 'Secret rakhna bhaneko kura bharosa ko ek jana lai bhana.'),
    ],
    more: y('A birthday surprise is a secret with an end, and everyone is happy when it comes out. A secret that must never come out, or that makes your stomach hurt, is a different kind. You are allowed to break that one.', 'जन्मदिनको सरप्राइज एक दिन खुल्छ र सबै खुसी हुन्छन्। कहिल्यै भन्न नहुने वा मन पोल्ने गोप्य कुरा अर्कै हो। त्यस्तो कुरा भन्न पाइन्छ।', 'Birthday ko surprise ek din khulcha ra sabai khusi hunchan. Kahilyai bhanna nahune wa man polne secret arkai ho. Tyasto kura bhanna paincha.'),
    tell: 'uneasy', next: ['stranger', 'meet', 'tell'],
  },
  stranger: {
    say: y('You do not owe a stranger an answer, even if they write many times. Leaving them unread is fine.', 'अपरिचितले जति पटक लेखे पनि जवाफ दिनैपर्छ भन्ने छैन। नहेरी छोड्दा पनि हुन्छ।', 'Stranger le jati patak lekhe pani jawaf dinai parcha bhanne chaina. Nahereko nai chodda huncha.'),
    steps: [
      y('Do not give your school, address, phone number, or say who is at home.', 'विद्यालय, ठेगाना, फोन नम्बर वा घरमा को छ भन्ने नभन्नुहोस्।', 'School, address, phone number wa ghar ma ko cha bhanne nabhana.'),
      y('Look at the profile first. My profile check can help.', 'पहिले प्रोफाइल हेर्नुहोस्। प्रोफाइल जाँचले सघाउँछ।', 'Pahila profile hera. Profile check le help garcha.'),
      y('If it feels strange, block. You need no reason.', 'अनौठो लागे ब्लक गर्नुहोस्। कारण चाहिँदैन।', 'Anautho lage block gara. Karan chahidaina.'),
    ],
    more: y('Gifts such as game diamonds are often the start: first something free, then a favour. You can paste what they wrote here and I will read it with you.', 'गेमका डाइमन्डजस्ता उपहार प्रायः सुरुवात हुन्: पहिले सित्तैमा, पछि कुनै माग। उनले लेखेको कुरा यहाँ राख्नुहोस्, सँगै पढौँला।', 'Game ko diamond jasto gift prayah suruwat ho: pahila free, pachi kei maag. Usle lekheko kura yaha paste gara, sangai padhaula.'),
    go: ['profile'], next: ['fake', 'photo_ask', 'meet'],
  },
  fake: {
    say: y('There are ways to find out, and a way to have a fake one removed.', 'थाहा पाउने उपाय छन्, र नक्कली खाता हटाउने बाटो पनि छ।', 'Thaha paune upaya chan, ra fake account hataune bato pani cha.'),
    steps: [
      y('Search one of their photos with Google Lens. The same face under another name is a strong sign.', 'उनको फोटो Google Lens मा खोज्नुहोस्। उही अनुहार अर्कै नाममा भेटिनु बलियो संकेत हो।', 'Usko photo Google Lens ma khoja. Uhi anuhar arkai naam ma bhetinu baliyo sanket ho.'),
      y('If it uses your name or your friend\'s, open the profile, tap the three dots, then Report, then "Pretending to be someone".', 'तपाईं वा साथीको नाम प्रयोग गरेको भए प्रोफाइलका तीन थोप्ला, Report, अनि "Pretending to be someone" थिच्नुहोस्।', 'Timro wa sathi ko naam use gareko bhaye profile ko tin dot, Report, ani "Pretending to be someone" thicha.'),
      y('Ask friends to report it too, and warn them not to answer it.', 'साथीहरूलाई पनि रिपोर्ट गर्न र जवाफ नदिन भन्नुहोस्।', 'Sathi haru lai pani report garna ra reply nadina bhana.'),
    ],
    more: y('Other common signs are a new account, few posts, only perfect photos, and never having time for a video call. None of these is proof alone. The profile check adds them up for you.', 'नयाँ खाता, थोरै पोस्ट, अति राम्रा फोटो मात्र, र भिडियो कलका लागि कहिल्यै समय नहुनु अरू संकेत हुन्। एउटाले मात्र प्रमाणित गर्दैन। प्रोफाइल जाँचले सबै जोडेर हेर्छ।', 'Naya account, thorai post, ati ramro photo matra, ra video call ko lagi kahilyai time nahunu aru sanket hun. Euta le matra proof hudaina. Profile check le sabai jodera hercha.'),
    go: ['profile'], next: ['stranger', 'report', 'proof'],
  },
  hacked: {
    say: y('Act fast, and you have a good chance of getting it back.', 'छिटो गरे खाता फिर्ता पाउने सम्भावना राम्रो हुन्छ।', 'Chito gare account firta paune chance ramro huncha.'),
    steps: [
      y('On your own phone, open facebook.com/hacked or instagram.com/hacked and follow it. For other apps, use "Forgot password".', 'आफ्नै फोनमा facebook.com/hacked वा instagram.com/hacked खोल्नुहोस्। अरू एपमा "Forgot password" थिच्नुहोस्।', 'Aafnai phone ma facebook.com/hacked wa instagram.com/hacked khola. Aru app ma "Forgot password" thicha.'),
      y('Change the password of your email too, and turn on two-step verification.', 'इमेलको पासवर्ड पनि फेर्नुहोस्, र दुई चरणको प्रमाणीकरण खोल्नुहोस्।', 'Email ko password pani change gara, ra two-step verification on gara.'),
      y('Tell your friends not to send money or codes to that account.', 'त्यो खातालाई पैसा वा कोड नपठाउनू भनी साथीहरूलाई भन्नुहोस्।', 'Tyo account lai paisa wa code napathaunu bhanera sathi haru lai bhana.'),
    ],
    more: y('People who offer to "hack it back" for money are usually a second scam. If the account is used to threaten or cheat others, report it to the Cyber Bureau.', 'पैसा लिएर "फिर्ता ह्याक गरिदिन्छु" भन्ने प्रायः अर्को ठगी हो। त्यो खाताबाट धम्की वा ठगी भए साइबर ब्यूरोमा उजुरी गर्नुहोस्।', 'Paisa liyera "firta hack gardinchu" bhanne prayah arko thagi ho. Tyo account bata dhamki wa thagi bhaye Cyber Bureau ma ujuri gara.'),
    call: ['cyber'], next: ['code', 'scam', 'report'],
  },
  code: {
    say: y('Never give that code, PIN or password to anyone. No real bank, eSewa, Khalti or phone company asks for it.', 'त्यो कोड, पिन वा पासवर्ड कसैलाई नदिनुहोस्। साँचो बैंक, eSewa, Khalti वा फोन कम्पनीले यो माग्दैन।', 'Tyo code, PIN wa password kasailai nadeu. Sacho bank, eSewa, Khalti wa phone company le yo magdaina.'),
    steps: [
      y('If you have not given it: hang up or block.', 'दिनुभएको छैन भने: फोन काट्नुहोस् वा ब्लक गर्नुहोस्।', 'Diyeko chaina bhane: phone kata wa block gara.'),
      y('If you have: change the password now and log out all other devices.', 'दिइसकेको भए: अहिले नै पासवर्ड फेर्नुहोस् र अरू सबै फोनबाट लग आउट गर्नुहोस्।', 'Diisakeko bhaye: ahile nai password change gara ra aru sabai device bata log out gara.'),
      y('If it was a wallet or bank, call them on the number in their own app and ask them to stop payments.', 'वालेट वा बैंकको भए उनीहरूकै एपको नम्बरमा फोन गरी भुक्तानी रोक्न भन्नुहोस्।', 'Wallet wa bank ko bhaye uniharu kai app ko number ma phone gara ra payment rokna bhana.'),
    ],
    more: y('A code sent to your phone is the key to your account. A friend who asks for one has often been hacked, so call them and check. The same goes for a boyfriend or girlfriend: sharing a password is not a test of love.', 'फोनमा आएको कोड तपाईंको खाताको साँचो हो। कोड माग्ने साथीको खाता प्रायः ह्याक भएको हुन्छ, त्यसैले फोन गरेर सोध्नुहोस्। प्रेमी वा प्रेमिकालाई पनि पासवर्ड दिनु मायाको परीक्षा होइन।', 'Phone ma aayeko code timro account ko sacho ho. Code magne sathi ko account prayah hack bhayeko huncha, tyasaile phone garera sodha. BF wa GF lai pani password dinu maya ko test hoina.'),
    next: ['hacked', 'scam', 'report'],
  },
  scam: {
    say: y('It sounds like a scam. A real prize, job or shop does not ask you to pay first or to hurry.', 'यो ठगीजस्तो देखिन्छ। साँचो पुरस्कार, काम वा पसलले पहिले पैसा माग्दैन र हतार गराउँदैन।', 'Yo thagi jasto dekhincha. Sacho prize, kaam wa pasal le pahila paisa magdaina ra hatar garaudaina.'),
    steps: [
      y('Do not pay or fill in anything more.', 'थप पैसा नदिनुहोस्, केही नभर्नुहोस्।', 'Aru paisa nadeu, kehi nabhara.'),
      y('If money is gone, call your wallet or bank now, then the Cyber Bureau on {cyber}.', 'पैसा गइसकेको भए अहिले नै वालेट वा बैंक, अनि साइबर ब्यूरो {cyber} मा फोन गर्नुहोस्।', 'Paisa gaisakeko bhaye ahile nai wallet wa bank, ani Cyber Bureau {cyber} ma phone gara.'),
      y('Keep the messages and the payment receipt.', 'सन्देश र भुक्तानीको रसिद राख्नुहोस्।', 'Message ra payment ko receipt rakha.'),
    ],
    more: y('You can paste the message or the link here and I will tell you what looks wrong with it, without opening it. And please do not feel stupid: adults fall for the same tricks every day.', 'सन्देश वा लिङ्क यहाँ राख्नुहोस्, नखोली के खट्कियो भन्छु। लाज मान्नु पर्दैन, ठूला मानिस पनि दिनहुँ यही चालमा पर्छन्।', 'Message wa link yaha paste gara, nakholi ke khatkiyo bhanchu. Laaj manna pardaina, thula manche pani dinahu yahi chaal ma parchan.'),
    go: ['links', 'evidence'], call: ['cyber'], tell: 'money', next: ['code', 'report', 'tell'],
  },
  bully: {
    say: y('I am sorry they are doing this. It says something about them, not about you, and you do not have to put up with it.', 'उनीहरूले यस्तो गरेको सुन्दा नराम्रो लाग्यो। यसले उनीहरूको बारेमा बताउँछ, तपाईंको होइन। सहेर बस्नु पर्दैन।', 'Uniharu le yasto gareko sunda naramro lagyo. Yesle uniharu ko barema bataucha, timro hoina. Sahera basnu pardaina.'),
    steps: [
      y('Do not answer back in the group. That is what they are waiting for.', 'ग्रुपमा जवाफ नफर्काउनुहोस्। उनीहरू त्यही पर्खिरहेका हुन्छन्।', 'Group ma jawaf nafarkau. Uniharu tyahi parkhiraheka hunchan.'),
      y('Save screenshots, then mute or block.', 'स्क्रिनसट राखेर म्युट वा ब्लक गर्नुहोस्।', 'Screenshot rakhera mute wa block gara.'),
      y('Show them to a teacher or an adult you trust. Ask a friend to go with you.', 'शिक्षक वा भरोसाको ठूलो मानिसलाई देखाउनुहोस्। साथीलाई सँगै लैजानुहोस्।', 'Teacher wa bharosa ko thulo manche lai dekhau. Sathi lai sangai laija.'),
    ],
    more: y('One friend who writes "stop it" in the group often changes more than ten answers of your own. If it goes on for weeks, write down the dates. A school can act on a list. And if it ever makes you want to hurt yourself, tell me or call {suicide}.', 'ग्रुपमा एक जना साथीले "नगर" लेख्दा तपाईंका दस जवाफभन्दा धेरै फरक पर्छ। हप्तौँ चल्यो भने मिति टिप्नुहोस्, त्यो सूचीले विद्यालयलाई कदम चाल्न सजिलो हुन्छ। आफूलाई चोट पुर्‍याउन मन लागे मलाई भन्नुहोस् वा {suicide} मा फोन गर्नुहोस्।', 'Group ma ek jana sathi le "nagara" lekhda timro das jawaf bhanda dherai farak parcha. Hapta au chalyo bhane date tipa, tyo list le school lai action lina sajilo huncha. Aafulai chot puryauna man lage malai bhana wa {suicide} ma phone gara.'),
    go: ['evidence'], call: ['child'], tell: 'bully', next: ['tell', 'sad', 'proof'],
  },
  hurt: {
    say: y('Thank you for telling me. I am really glad you wrote it. You matter, and you should not be alone with this right now.', 'भन्नुभएकोमा धन्यवाद। लेख्नुभयो, राम्रो गर्नुभयो। तपाईं महत्त्वपूर्ण हुनुहुन्छ, र अहिले यो कुरासँग एक्लै बस्नु हुँदैन।', 'Bhanekoma dhanyabad. Lekhyau, ramro garyau. Timi important chau, ra ahile yo kura sanga eklai basnu hudaina.'),
    steps: [
      y('Call {suicide} now. It is open day and night.', 'अहिले नै {suicide} मा फोन गर्नुहोस्। दिनरात खुला छ।', 'Ahile nai {suicide} ma phone gara. Din raat khulla cha.'),
      y('Go to someone near you, or phone one person, and say: "I need you with me."', 'नजिकको कसैकहाँ जानुहोस् वा एक जनालाई फोन गरेर भन्नुहोस्: "मसँग बस न।"', 'Najik ko kasai kaha jau wa ek jana lai phone garera bhana: "Ma sanga basa na."'),
      y('If you are already hurt or about to be, call the police on {police}.', 'चोट लागिसकेको वा लाग्न लागेको भए प्रहरी {police} मा फोन गर्नुहोस्।', 'Chot lagisakeko wa lagna lageko bhaye police {police} ma phone gara.'),
    ],
    more: y('You do not need the right words. "I am not okay" is enough for a first sentence. These thoughts can feel endless and still pass, and it helps most to let a real person sit with you.', 'सही शब्द चाहिँदैन। "मलाई ठीक छैन" भने पुग्छ। यस्तो सोच कहिल्यै नसकिनेजस्तो लाग्छ, तर जान्छ। साँचो मानिस सँगै बस्दा सबैभन्दा धेरै सजिलो हुन्छ।', 'Sahi shabda chahidaina. "Malai thik chaina" bhane pugcha. Yasto soch kahilyai nasakine jasto lagcha, tara jancha. Sacho manche sangai basda sabai bhanda sajilo huncha.'),
    call: ['suicide', 'child', 'police'],
  },
  known: {
    say: y('What you describe is not okay, also when it is a relative, a teacher or someone everybody respects. You did nothing wrong by telling.', 'तपाईंले भनेको कुरा ठीक होइन, आफन्त, शिक्षक वा सबैले मान्ने मानिस भए पनि। भनेर तपाईंले केही गल्ती गर्नुभएको छैन।', 'Timile bhaneko kura thik hoina, aafanta, teacher wa sabaile manne manche bhaye pani. Bhanera timile kehi galti gareko chainau.'),
    steps: [
      y('Do not stay alone with this person. Leave the room, or keep someone with you.', 'त्यो मानिससँग एक्लै नबस्नुहोस्। कोठाबाट निस्कनुहोस् वा कसैलाई साथमा राख्नुहोस्।', 'Tyo manche sanga eklai nabasa. Kotha bata niska wa kasailai sath ma rakha.'),
      y('Tell an adult who is not close to them. If the first one does not believe you, tell another.', 'उनको नजिकको नभएको ठूलो मानिसलाई भन्नुहोस्। पहिलोले नपत्याए अर्कोलाई भन्नुहोस्।', 'Usko najik ko nabhayeko thulo manche lai bhana. Pahilo le napatyaye arko lai bhana.'),
      y('The child helpline on {child} is free. If you are in danger now, call {police}.', 'बाल हेल्पलाइन {child} निःशुल्क छ। अहिले नै खतरा भए {police} मा फोन गर्नुहोस्।', 'Child helpline {child} free cha. Ahile nai khatara bhaye {police} ma phone gara.'),
    ],
    more: y('"This is our secret" and "nobody will believe you" are what people say when they know it is wrong. You do not need proof to ask for help. If there are messages, keep them.', '"यो हाम्रो गोप्य कुरा हो" र "तिमीलाई कसैले पत्याउँदैन" गलत हो भन्ने थाहा पाउनेले नै भन्छ। सहयोग माग्न प्रमाण चाहिँदैन। सन्देश छ भने राख्नुहोस्।', '"Yo hamro secret ho" ra "timilai kasaile patyaudaina" galat ho bhanne thaha paune le nai bhancha. Help magna proof chahidaina. Message cha bhane rakha.'),
    call: ['child', 'police'], tell: 'uneasy', next: ['tell', 'report', 'afraid'],
  },
  tell: {
    say: y('That is the hardest part, and you do not have to find the words alone. I can write the message for you.', 'सबैभन्दा गाह्रो यही हो, र शब्द एक्लै खोज्नु पर्दैन। सन्देश म लेखिदिन सक्छु।', 'Sabai bhanda garo yahi ho, ra shabda eklai khojnu pardaina. Message ma lekhidina sakchu.'),
    steps: [
      y('Pick the person who gets angry the slowest. An aunt, a sister or a teacher is fine too.', 'सबैभन्दा कम रिसाउने मानिस छान्नुहोस्। दिदी, काकी वा शिक्षक पनि हुन्छ।', 'Sabai bhanda kam risaune manche chhana. Didi, kaki wa teacher pani huncha.'),
      y('Start with what you need: "Please listen to all of it first."', 'के चाहिन्छ भन्नेबाट सुरु गर्नुहोस्: "पहिले सबै सुन्नुहोस् न।"', 'Ke chahincha bata suru gara: "Pahila sabai sunnu na."'),
      y('A message on the phone counts too. You can send it and then come home.', 'फोनमा सन्देश पठाए पनि हुन्छ। पठाएर घर जान सकिन्छ।', 'Phone ma message pathaye pani huncha. Pathayera ghar jana sakincha.'),
    ],
    more: y('Many parents are shocked for a minute and then help. If yours might hurt you, do not start with them: tell another adult, or call {child}. The call is free.', 'धेरै अभिभावक एकछिन आत्तिन्छन्, अनि सघाउँछन्। उहाँहरूले कुट्ने डर छ भने पहिले अर्को ठूलो मानिसलाई भन्नुहोस् वा {child} मा फोन गर्नुहोस्। फोन निःशुल्क छ।', 'Dherai guardian ek chin aattinchan, ani help garchan. Kutne dar cha bhane pahila arko thulo manche lai bhana wa {child} ma phone gara. Phone free cha.'),
    call: ['child'], tell: 'uneasy', next: ['afraid', 'report'],
  },
  report: {
    say: y('You can do both: block them in the app, and make a complaint outside it.', 'दुवै गर्न सकिन्छ: एपमा ब्लक, र बाहिर उजुरी।', 'Duitai garna sakincha: app ma block, ra bahira ujuri.'),
    steps: [
      y('Save screenshots first, because blocking can hide the chat.', 'पहिले स्क्रिनसट राख्नुहोस्, किनभने ब्लक गर्दा च्याट लुक्न सक्छ।', 'Pahila screenshot rakha, kinabhane block garda chat lukna sakcha.'),
      y('Block and report: open their profile, tap the three dots or their name, then Block and Report.', 'ब्लक र रिपोर्ट: प्रोफाइल खोल्नुहोस्, तीन थोप्ला वा नाम थिच्नुहोस्, अनि Block र Report।', 'Block ra report: profile khola, tin dot wa naam thicha, ani Block ra Report.'),
      y('To complain in Nepal: call {police} for danger, or the Cyber Bureau on {cyber}. Under 18: {child}.', 'नेपालमा उजुरी: खतरा भए {police}, नभए साइबर ब्यूरो {cyber}। १८ वर्षमुनि: {child}।', 'Nepal ma ujuri: khatara bhaye {police}, nabhaye Cyber Bureau {cyber}. 18 muni: {child}.'),
    ],
    more: y('The Cyber Bureau has forms for different cases and asks for an identity document. For someone under 18 that can be a birth registration, and an adult should come along. Bring the screenshots, the profile link and the dates.', 'साइबर ब्यूरोमा फरक फरक अवस्थाका फारम छन् र परिचय कागज चाहिन्छ। १८ वर्षमुनिकाले जन्मदर्ता दिन सक्छन्, र ठूलो मानिस सँगै जानु राम्रो। स्क्रिनसट, प्रोफाइल लिङ्क र मिति लैजानुहोस्।', 'Cyber Bureau ma farak farak case ko form chan ra ID chahincha. 18 muni le janma darta dina sakchan, ra thulo manche sangai janu ramro. Screenshot, profile link ra date laijau.'),
    go: ['evidence', 'help'], call: ['police', 'cyber', 'child'], next: ['proof', 'tell'],
  },
  friend: {
    say: y('Your friend is lucky to have you. You do not have to fix it alone, and telling an adult is not betraying them.', 'तपाईंजस्तो साथी हुनु राम्रो कुरा हो। एक्लै समाधान गर्नु पर्दैन, र ठूलो मानिसलाई भन्नु धोका होइन।', 'Timi jasto sathi hunu ramro kura ho. Eklai solve garnu pardaina, ra thulo manche lai bhannu dhoka hoina.'),
    steps: [
      y('Listen first, and say: "I believe you. It is not your fault."', 'पहिले सुन्नुहोस्, र भन्नुहोस्: "म पत्याउँछु। तिम्रो गल्ती होइन।"', 'Pahila suna, ra bhana: "Ma patyauchu. Timro galti hoina."'),
      y('Help them save the messages, and ask them to send nothing more.', 'सन्देश राख्न सघाउनुहोस्, र अरू केही नपठाऊ भन्नुहोस्।', 'Message rakhna help gara, ra aru kehi napathau bhana.'),
      y('Go to an adult together. If they talk about dying or are in danger, tell someone now, even if they asked you not to.', 'सँगै ठूलो मानिसकहाँ जानुहोस्। मर्ने कुरा वा खतरा भए, नभन भने पनि अहिले नै कसैलाई भन्नुहोस्।', 'Sangai thulo manche kaha jau. Marne kura wa khatara bhaye, nabhana bhane pani ahile nai kasailai bhana.'),
    ],
    more: y('Never forward the photo or the chat to others, not even to help. If you tell me what is happening to your friend, I can give you the exact steps.', 'सघाउन भनेर पनि फोटो वा च्याट अरूलाई नपठाउनुहोस्। साथीलाई के भइरहेको छ भन्नुहोस्, ठ्याक्कै के गर्ने भन्छु।', 'Help garna bhanera pani photo wa chat aru lai forward nagara. Sathi lai ke bhairaheko cha bhana, thyakkai ke garne bhanchu.'),
    call: ['child'], next: ['blackmail', 'photo_sent', 'report'],
  },
  love: {
    say: y('Feelings are real, also online. Love does not need your password, your photos or your friends to disappear.', 'अनलाइनमा भए पनि मनको भावना साँचो हुन्छ। तर मायालाई पासवर्ड, फोटो वा साथी छोड्नु पर्दैन।', 'Online ma bhaye pani man ko feeling sacho huncha. Tara maya lai password, photo wa sathi chodnu pardaina.'),
    steps: [
      y('Notice how you feel after talking to them: lighter, or afraid of a mistake?', 'कुरा गरेपछि मन हलुका हुन्छ कि गल्ती होला भन्ने डर लाग्छ, याद गर्नुहोस्।', 'Kura garepachi man haluka huncha ki galti hola bhanne dar lagcha, yaad gara.'),
      y('Say no to one small thing and watch what happens.', 'एउटा सानो कुरामा "हुँदैन" भनेर हेर्नुहोस्।', 'Euta sano kura ma "hudaina" bhanera hera.'),
      y('Keep your friends close, and talk to one of them today.', 'साथीहरूलाई नछोड्नुहोस्, आज एक जनासँग कुरा गर्नुहोस्।', 'Sathi haru lai nachoda, aaja ek jana sanga kura gara.'),
    ],
    more: y('"If you loved me, you would" is pressure, not love. After a breakup it hurts for a while, and that is normal. Do not send old photos or angry messages at night. Wait until morning.', '"माया भए गर्थ्यौ" भन्नु दबाब हो, माया होइन। छुट्टिएपछि केही समय दुख्छ, त्यो सामान्य हो। राति पुराना फोटो वा रिसका सन्देश नपठाउनुहोस्। बिहानसम्म पर्खनुहोस्।', '"Maya bhaye garthyau" bhannu pressure ho, maya hoina. Breakup pachi kehi samaya dukhcha, tyo normal ho. Raati purano photo wa ris ko message napathau. Bihana samma parkha.'),
    next: ['photo_ask', 'sad', 'code'],
  },
  parent: {
    say: y('It is good that you are paying attention. Start with a question, not with the phone, because children who fear losing it stop telling.', 'तपाईंले ध्यान दिनु राम्रो कुरा हो। फोनबाट होइन, प्रश्नबाट सुरु गर्नुहोस्, किनभने फोन खोसिने डर भए बच्चाले भन्न छोड्छ।', 'Tapai le dhyan dinu ramro kura ho. Phone bata hoina, prashna bata suru garnus, kinabhane phone khosine dar bhaye baccha le bhanna chodcha.'),
    steps: [
      y('Say: "You are not in trouble. Has anyone online made you uncomfortable?"', 'भन्नुहोस्: "तिमीलाई गाली हुँदैन। अनलाइनमा कसैले असहज बनाएको छ?"', 'Bhannus: "Timilai gali hudaina. Online ma kasaile asahaj banayeko cha?"'),
      y('Look at the settings together, and agree where the phone sleeps at night.', 'सेटिङ सँगै हेर्नुहोस्, र राति फोन कहाँ राख्ने मिलेर टुङ्ग्याउनुहोस्।', 'Setting sangai hernus, ra raati phone kaha rakhne milera tungyaunus.'),
      y('With a free Sajag family account you get an alert when a chat turns worrying, without reading it.', 'सजगको निःशुल्क पारिवारिक खाताले च्याट चिन्ताजनक भए नपढीकनै सूचना दिन्छ।', 'Sajag ko free family account le chat chinta janak bhaye napadhikanai alert dincha.'),
    ],
    more: y('Reading a teenager\'s messages in secret usually ends in a second phone. If a photo or a threat is already involved, stay calm, do not pay, save the messages, and call {police} or {child}. Tell me what happened and I can be more exact.', 'लुकेर सन्देश पढ्दा प्रायः बच्चाले अर्को फोन लुकाउँछ। फोटो वा धम्कीको कुरा भइसकेको भए शान्त रहनुहोस्, पैसा नदिनुहोस्, सन्देश राख्नुहोस् र {police} वा {child} मा फोन गर्नुहोस्। के भयो भन्नुहोस्, अझ प्रस्ट भन्छु।', 'Lukera message padhda prayah baccha le arko phone lukaucha. Photo wa dhamki ko kura bhaisakeko bhaye shanta rahanus, paisa nadinus, message rakhnus ra {police} wa {child} ma phone garnus. Ke bhayo bhannus, ajha prasta bhanchu.'),
    go: ['locked', 'account'], call: ['child', 'police'], next: ['locked', 'blackmail', 'bully'],
  },
  night: {
    say: y('You are not weak. These apps are built so that stopping is hard. Small changes work better than a big promise.', 'तपाईं कमजोर हुनुहुन्न। यी एप छोड्न गाह्रो हुने गरी बनाइएका हुन्। ठूलो वाचाभन्दा साना परिवर्तन काम लाग्छन्।', 'Timi kamjor hoinau. Yi app chodna garo hune gari banayeko ho. Thulo wacha bhanda sana change le kaam garcha.'),
    steps: [
      y('Charge the phone outside your bedroom, starting tonight.', 'आजैदेखि फोन सुत्ने कोठाबाहिर चार्ज गर्नुहोस्।', 'Aajai dekhi phone sutne kotha bahira charge gara.'),
      y('Turn off notifications for the one app that takes most of your time.', 'सबैभन्दा धेरै समय खाने एउटा एपको नोटिफिकेसन बन्द गर्नुहोस्।', 'Sabai bhanda dherai time khane euta app ko notification off gara.'),
      y('Set a daily limit in the phone settings, and ask a friend to do it with you.', 'फोनको सेटिङमा दैनिक सीमा राख्नुहोस्, साथीलाई पनि सँगै गर्न भन्नुहोस्।', 'Phone ko setting ma daily limit rakha, sathi lai pani sangai garna bhana.'),
    ],
    more: y('If one person expects you to answer at night, that is worth talking about too. Good friends can wait until morning.', 'राति जवाफ खोज्ने कोही छ भने त्यो पनि कुरा गर्नुपर्ने विषय हो। राम्रा साथी बिहानसम्म पर्खन सक्छन्।', 'Raati jawaf khojne kohi cha bhane tyo pani kura garnu parne bisaya ho. Ramro sathi bihana samma parkhina sakchan.'),
    next: ['exam', 'sad', 'stranger'],
  },
  deepfake: {
    say: y('Making a fake nude of you is abuse, even though the picture is not real. You did nothing wrong.', 'तपाईंको नक्कली नाङ्गो फोटो बनाउनु दुर्व्यवहार हो, फोटो साँचो नभए पनि। तपाईंको केही गल्ती छैन।', 'Timro fake nangai photo banaunu abuse ho, photo sacho nabhaye pani. Timro kei galti chaina.'),
    steps: [
      y('Save where you saw it: the link, the account and the date. Do not forward the picture.', 'कहाँ देख्नुभयो राख्नुहोस्: लिङ्क, खाता र मिति। फोटो अरूलाई नपठाउनुहोस्।', 'Kaha dekhyau rakha: link, account ra date. Photo aru lai forward nagara.'),
      y('Report it in the app as a nude or sexual image of you.', 'एपमा आफ्नो नग्न वा यौनजन्य फोटो भनेर रिपोर्ट गर्नुहोस्।', 'App ma aafno nude wa sexual photo bhanera report gara.'),
      y('Tell an adult, and call the Cyber Bureau on {cyber}. Under 18, Take It Down also helps with fakes.', 'ठूलो मानिसलाई भन्नुहोस्, र साइबर ब्यूरो {cyber} मा फोन गर्नुहोस्। १८ वर्षमुनि भए Take It Down ले नक्कलीमा पनि सघाउँछ।', 'Thulo manche lai bhana, ra Cyber Bureau {cyber} ma phone gara. 18 muni bhaye Take It Down le fake ma pani help garcha.'),
    ],
    more: y('You can say it in one sentence: "It is a fake made with an app, and I have reported it." If someone at school made it, the school has to act, so show the head teacher.', 'एकै वाक्यमा भन्न सकिन्छ: "यो एपले बनाएको नक्कली हो, मैले रिपोर्ट गरिसकेँ।" विद्यालयकै कसैले बनाएको भए प्रधानाध्यापकलाई देखाउनुहोस्।', 'Ekai sentence ma bhanna sakincha: "Yo app le banayeko fake ho, maile report garisake." School kai kasaile banayeko bhaye head sir lai dekhau.'),
    go: ['help', 'evidence'], call: ['cyber', 'child'], tell: 'bully', next: ['blackmail', 'report', 'tell'],
  },
  proof: {
    say: y('Keep it. Screenshots help you get taken seriously later, by the app, the school or the police.', 'राख्नुहोस्। पछि एप, विद्यालय वा प्रहरीले पत्याउन स्क्रिनसटले सघाउँछ।', 'Rakha. Pachi app, school wa police le patyauna screenshot le help garcha.'),
    steps: [
      y('Take pictures of the whole chat with the name, date and profile showing.', 'नाम, मिति र प्रोफाइल देखिने गरी पूरै च्याटको स्क्रिनसट लिनुहोस्।', 'Naam, date ra profile dekhine gari purai chat ko screenshot leu.'),
      y('Copy the profile link too. A name can be changed, the link usually stays.', 'प्रोफाइल लिङ्क पनि कपी गर्नुहोस्। नाम फेरिन्छ, लिङ्क प्रायः रहन्छ।', 'Profile link pani copy gara. Naam ferincha, link prayah rahancha.'),
      y('Then block. "Keep proof" puts it all in one PDF on your phone.', 'अनि ब्लक गर्नुहोस्। "प्रमाण राख्नुहोस्" ले सबै एउटै PDF मा राख्छ।', 'Ani block gara. "Keep proof" le sabai eutai PDF ma rakhcha.'),
    ],
    more: y('Already deleted it? The other side may still be there, a friend may have seen it, and a backup may have it. You can still ask for help without proof. One exception: do not copy or send on nude pictures of anyone under 18. Note the link and let the police look.', 'मेटिसकेको भए? ब्याकअपमा हुन सक्छ, वा साथीले देखेको हुन सक्छ। प्रमाण नभए पनि सहयोग माग्न सकिन्छ। एउटा अपवाद: १८ वर्षमुनिका कसैको नग्न फोटो कपी नगर्नुहोस्, नपठाउनुहोस्। लिङ्क टिपेर प्रहरीलाई हेर्न दिनुहोस्।', 'Metisakyo? Backup ma huna sakcha, wa sathi le dekheko huna sakcha. Proof nabhaye pani help magna sakincha. Euta kura: 18 muni ko kasaiko nangai photo copy nagara, forward nagara. Link tipera police lai herna deu.'),
    go: ['evidence'], next: ['report', 'blackmail'],
  },
  afraid: {
    say: y('I am here. Take one slow breath. Are you in danger right now, or is it about messages?', 'म यहीँ छु। एकपटक लामो सास लिनुहोस्। अहिले नै खतरा छ, कि सन्देशको कुरा हो?', 'Ma yahi chu. Ek choti lamo saas leu. Ahile nai khatara cha, ki message ko kura ho?'),
    steps: [
      y('In danger now: call {police}, or go where other people are.', 'अहिले नै खतरा भए: {police} मा फोन गर्नुहोस्, वा मानिस भएको ठाउँमा जानुहोस्।', 'Ahile nai khatara bhaye: {police} ma phone gara, wa manche bhayeko thau ma jau.'),
      y('If it is about messages: tell me in one sentence what happened, or paste what they wrote.', 'सन्देशको कुरा भए: के भयो एक वाक्यमा भन्नुहोस्, वा उनले लेखेको यहाँ राख्नुहोस्।', 'Message ko kura bhaye: ke bhayo ek sentence ma bhana, wa usle lekheko yaha paste gara.'),
    ],
    more: y('You can write it badly, in any language, with mistakes. "Someone has my photo" or "he will not stop" is enough to start.', 'जुनसुकै भाषामा, गल्ती भए पनि लेख्नुहोस्। "कसैसँग मेरो फोटो छ" वा "उसले छोड्दैन" भने पुग्छ।', 'Junsukai bhasa ma, galti bhaye pani lekha. "Kasai sanga mero photo cha" wa "usle chodaina" bhane pugcha.'),
    call: ['police', 'child'], next: ['blackmail', 'photo_sent', 'known', 'bully'],
  },
  sad: {
    say: y('That sounds heavy. Thank you for saying it. Did something happen today, or has it been like this for a while?', 'मन गह्रौँ भएको सुनेँ। भन्नुभएकोमा धन्यवाद। आज केही भयो, कि केही समयदेखि यस्तै छ?', 'Man garo bhayeko sune. Bhanekoma dhanyabad. Aaja kei bhayo, ki kehi samaya dekhi yestai cha?'),
    steps: [
      y('Write to one person: "Can you talk for five minutes?" You need no reason.', 'एक जनालाई लेख्नुहोस्: "पाँच मिनेट कुरा गर्न मिल्छ?" कारण चाहिँदैन।', 'Ek jana lai lekha: "Paanch minute kura garna milcha?" Karan chahidaina.'),
      y('Put the phone away for a bit: water, food, a short walk.', 'केहीबेर फोन छोडेर पानी, खाना वा छोटो हिँडाइ।', 'Kehi ber phone chodera pani, khana wa sano walk.'),
      y('If it does not lift for two weeks, or you think about hurting yourself, call {suicide}.', 'दुई हप्तासम्म हलुका नभए, वा आफूलाई चोट पुर्‍याउने सोच आए {suicide} मा फोन गर्नुहोस्।', 'Dui hapta samma haluka nabhaye, wa aafulai chot puryaune soch aaye {suicide} ma phone gara.'),
    ],
    more: y('Being lonely does not mean something is wrong with you. It often feels strongest at night after scrolling. If someone caused it, tell me what they did.', 'एक्लो लाग्नुको अर्थ तपाईंमा केही खराबी छ भन्ने होइन। राति फोन चलाएपछि यो झन् धेरै लाग्छ। कसैले गर्दा हो भने उसले के गर्‍यो भन्नुहोस्।', 'Eklo lagnu ko matlab timi ma kei kharabi cha bhanne hoina. Raati phone chalaepachi yo jhan dherai lagcha. Kasaile garda ho bhane usle ke garyo bhana.'),
    call: ['suicide'], next: ['bully', 'love', 'tell'],
  },
  exam: {
    say: y('Exams feel huge right now, but one result does not decide your life. Let us make today smaller.', 'अहिले परीक्षा ठूलो लाग्छ, तर एउटा नतिजाले जीवन टुङ्गिँदैन। आजको दिन सानो बनाऔँ।', 'Ahile exam thulo lagcha, tara euta result le jindagi tungidaina. Aaja ko din sano banau.'),
    steps: [
      y('Pick one topic and study it for 25 minutes, phone in another room.', 'एउटा पाठ छानेर २५ मिनेट पढ्नुहोस्, फोन अर्को कोठामा।', 'Euta topic chhanera 25 minute padha, phone arko kotha ma.'),
      y('Rest five minutes, then do one more round.', 'पाँच मिनेट आराम, अनि अर्को एक चोटि।', 'Paanch minute aaram, ani arko ek round.'),
      y('Sleep. A rested head remembers more than a tired one.', 'सुत्नुहोस्। थाकेको भन्दा आराम गरेको दिमागले धेरै सम्झन्छ।', 'Suta. Thakeko bhanda aaram gareko dimag le dherai samjhincha.'),
    ],
    more: y('If the fear is about what happens at home after the result, talk to one adult before the day comes, not after. And if it ever feels too dark, {suicide} is open day and night.', 'नतिजापछि घरमा के होला भन्ने डर हो भने, त्यो दिन आउनुअघि नै एक जना ठूलो मानिससँग कुरा गर्नुहोस्। धेरै अँध्यारो लागे {suicide} दिनरात खुला छ।', 'Result pachi ghar ma ke hola bhanne dar ho bhane, tyo din aaunu aghi nai ek jana thulo manche sanga kura gara. Dherai adhyaro lage {suicide} din raat khulla cha.'),
    next: ['sad', 'night', 'tell'],
  },
  hi: { say: y('Hi, I am Sajag. Tell me what is going on, or paste a message you are unsure about.', 'नमस्ते, म सजग हुँ। के भइरहेको छ भन्नुहोस्, वा शंका लागेको सन्देश यहाँ राख्नुहोस्।', 'Namaste, ma Sajag hu. Ke bhairaheko cha bhana, wa shanka lageko message yaha paste gara.'), next: ['stranger', 'photo_ask', 'fake', 'scam'] },
  thanks: { say: y('Any time. Come back whenever something feels off.', 'स्वागत छ। केही खट्किए जहिले पनि आउनुहोस्।', 'Swagat cha. Kei khatkiye jahile pani aau.') },
  bye: { say: y('Take care. Close this page if someone else uses the phone. Nothing here is saved.', 'ख्याल राख्नुहोस्। अरूले पनि फोन चलाउँछन् भने यो पृष्ठ बन्द गर्नुहोस्। यहाँको कुरा राखिँदैन।', 'Khyal rakha. Aru le pani phone chalauchan bhane yo page banda gara. Yaha ko kura save hudaina.') },
  how: { say: y('I am fine, thanks for asking. How about you? Is anything online bothering you?', 'म ठीक छु, सोध्नुभएकोमा धन्यवाद। तपाईंलाई कस्तो छ? अनलाइनमा केहीले सताएको छ?', 'Ma thik chu, sodheko ma dhanyabad. Timilai kasto cha? Online ma kei le satayeko cha?'), next: ['good', 'sad', 'afraid'] },
  who: { say: y('I am Sajag, a computer program and not a person. I read messages for signs of danger and tell you what you can do next.', 'म सजग हुँ, मानिस होइन, कम्प्युटर प्रोग्राम। सन्देशमा खतराका संकेत हेर्छु र अब के गर्न सकिन्छ भन्छु।', 'Ma Sajag hu, manche hoina, computer program. Message ma khatara ko sanket herchu ra aba ke garna sakincha bhanchu.'), next: ['can', 'private'] },
  can: { say: y('You can ask me anything about chats, strangers, photos, blackmail, fake accounts, scams or bullying. You can also paste a message, a whole chat or a link, and I will read it with you.', 'च्याट, अपरिचित, फोटो, ब्ल्याकमेल, नक्कली खाता, ठगी वा सताउने कुराबारे सोध्नुहोस्। सन्देश, पूरै च्याट वा लिङ्क राखे सँगै पढ्छु।', 'Chat, stranger, photo, blackmail, fake account, scam wa bully ko barema sodha. Message, purai chat wa link paste gare sangai padhchu.'), next: ['stranger', 'photo_ask', 'blackmail', 'scam'] },
  private: { say: y('Nothing you write here is saved, and nobody is told: not your parents, not the police, not the other person. The line under the box shows where your words are read.', 'यहाँ लेखेको केही राखिँदैन, र कसैलाई भनिँदैन: अभिभावकलाई, प्रहरीलाई वा अर्को मानिसलाई पनि। शब्द कहाँ पढिन्छ भन्ने बाकसमुनि लेखिएको छ।', 'Yaha lekheko kehi save hudaina, ra kasailai bhaninna: guardian lai, police lai wa arko manche lai pani. Shabda kaha padhincha bhanne box muni lekheko cha.'), next: ['tell', 'can'] },
  yes: { say: y('Good. Tell me a little more: what did they write or do?', 'हुन्छ। अलि बढी भन्नुहोस्: उनले के लेखे वा के गरे?', 'Huncha. Ali badhi bhana: usle ke lekhyo wa ke garyo?'), next: ['photo_ask', 'blackmail', 'bully', 'scam'] },
  no: { say: y('Okay, no problem. What would help you most right now?', 'ठीक छ, केही छैन। अहिले के भए सबैभन्दा सजिलो हुन्थ्यो?', 'Thik cha, kei chaina. Ahile ke bhaye sabai bhanda sajilo hunthyo?'), next: ['tell', 'report', 'afraid'] },
  rude: { say: y('Fair enough, I get things wrong. Tell me in other words what you need, and I will try again.', 'ठीकै हो, म पनि गल्ती गर्छु। के चाहिएको हो अर्को तरिकाले भन्नुहोस्, फेरि प्रयास गर्छु।', 'Thikai ho, ma pani galti garchu. Ke chahiyeko ho arko tarika le bhana, feri try garchu.'), next: ['afraid', 'can'] },
  bored: { say: y('Here is one: why did the scammer fail the exam? He kept asking everyone for the code. Want something useful? Try spotting the danger in a practice chat under Learn.', 'एउटा सुन्नुहोस्: ठग परीक्षामा किन फेल भयो? सबैसँग कोड मागिरह्यो। काम लाग्ने कुरा चाहिए "सिक्नुहोस्" मा अभ्यास च्याट खेल्नुहोस्।', 'Euta suna: thag exam ma kina fail bhayo? Sabai sanga code magirahyo. Kaam lagne kura chahiye "Learn" ma practice chat khela.'), next: ['can', 'sad'] },
  good: { say: y('I am glad to hear that. If a message ever feels strange, bring it here.', 'सुनेर खुसी लाग्यो। कुनै सन्देश अनौठो लागे यहाँ ल्याउनुहोस्।', 'Sunera khusi lagyo. Kunai message anautho lage yaha lyau.'), next: ['can'] },
  other: { say: y('I only know about staying safe online, so I would be guessing. Ask me about a chat, a person, a photo, a link or money.', 'म अनलाइन सुरक्षाबारे मात्र जान्दछु, यसमा त अनुमान मात्र हुन्छ। च्याट, मानिस, फोटो, लिङ्क वा पैसाबारे सोध्नुहोस्।', 'Ma online safety ko barema matra jandachu, yesma ta anuman matra huncha. Chat, manche, photo, link wa paisa ko barema sodha.'), next: ['stranger', 'photo_ask', 'scam', 'bully'] },
});

/** A short sentence for each sign, for reading a pasted message back in the person's own language. */
export const NOTICED: Record<SignId, Text3> = tidy({
  flattery: y('praises you to get close fast', 'छिट्टै नजिक हुन प्रशंसा गर्छ', 'chittai najik huna prasamsa garcha'),
  personal_details: y('asks for details about you', 'तपाईंको विवरण सोध्छ', 'timro details sodhcha'),
  checking_adults: y('checks whether you are alone', 'तपाईं एक्लै हुनुहुन्छ कि भनी सोध्छ', 'timi eklai chau ki bhanera sodhcha'),
  private_app: y('wants to move to a more private app', 'अर्को गोप्य एपमा लैजान खोज्छ', 'arko private app ma laijana khojcha'),
  secrecy: y('wants it kept secret', 'कुरा गोप्य राख्न भन्छ', 'kura secret rakhna bhancha'),
  isolation: y('turns you against people close to you', 'नजिकका मानिसबाट टाढा पार्न खोज्छ', 'najik ko manche bata tadha parna khojcha'),
  pressure: y('puts pressure on you', 'दबाब दिन्छ', 'pressure dincha'),
  money_codes: y('is after money, a code or a password', 'पैसा, कोड वा पासवर्ड खोज्छ', 'paisa, code wa password khojcha'),
  humiliation: y('insults you', 'अपमान गर्छ', 'apaman garcha'),
  sexual: y('brings up sex or asks for a private photo', 'यौनको कुरा गर्छ वा निजी फोटो माग्छ', 'sex ko kura garcha wa private photo magcha'),
  meeting: y('wants to meet you alone or in secret', 'एक्लै वा लुकेर भेट्न खोज्छ', 'eklai wa lukera bhetna khojcha'),
  threat: y('threatens you', 'धम्की दिन्छ', 'dhamki dincha'),
});

/** Which answer goes with the gravest sign in a pasted message. */
export const TOPIC_OF: Record<SignId, Topic> = {
  threat: 'blackmail', sexual: 'photo_ask', meeting: 'meet', money_codes: 'scam', secrecy: 'secret', private_app: 'secret', isolation: 'secret',
  humiliation: 'bully', checking_adults: 'stranger', personal_details: 'stranger', pressure: 'love', flattery: 'stranger',
};

export const READ = tidy({
  found: y('I read it. The writer {list}.', 'पढेँ। लेख्नेले {list}।', 'Padhe. Lekhne le {list}.'),
  and: y(' and ', ' र ', ' ra '),
  urgent: y('This one is serious.', 'यो गम्भीर कुरा हो।', 'Yo gambhir kura ho.'),
  friends: y('Some words stand out, but as a whole it reads like friends joking. If it does not feel like a joke to you, trust that.', 'केही शब्द खट्किन्छन्, तर पूरै पढ्दा साथीको ठट्टाजस्तो लाग्छ। तपाईंलाई ठट्टा लाग्दैन भने आफ्नो मन पत्याउनुहोस्।', 'Kei shabda khatkinchan, tara purai padhda sathi ko joke jasto lagcha. Timilai joke lagdaina bhane aafno man patyau.'),
  calm: y('I read it and nothing worrying stands out. I can miss things, so tell me if something about it bothers you.', 'पढेँ, चिन्ता लाग्ने कुरा देखिएन। मबाट छुट्न पनि सक्छ, केही खट्किए भन्नुहोस्।', 'Padhe, chinta lagne kura dekhiyena. Ma bata chutna pani sakcha, kei khatkiye bhana.'),
  unsure: y('I am not sure I understood. Is it one of these? You can also say it in other words.', 'राम्ररी बुझिनँ। यीमध्ये कुनै हो? अर्को तरिकाले पनि लेख्न सक्नुहुन्छ।', 'Ramrari bujhina. Yi madhye kunai ho? Arko tarika le pani lekhna sakchau.'),
  end: y('That is all I know about this one. The people below can say more, and you can ask me something else.', 'यसबारे मलाई यति नै थाहा छ। तल दिइएका मानिसले थप भन्न सक्छन्, अरू कुरा पनि सोध्नुहोस्।', 'Yes ko barema malai yetti nai thaha cha. Tala ko manche le aru bhanna sakchan, aru kura pani sodha.'),
});

/** What a person can tap instead of typing. */
export const CHIPS: Record<Topic, Text3> = tidy({
  locked: y('The chat is locked or hidden', 'च्याट लक वा लुकाइएको छ', 'Chat lock wa hide gareko cha'),
  agreed: y('We both said yes', 'हामी दुवैले हुन्छ भन्यौँ', 'Hami dubai le huncha bhanyau'),
  photo_ask: y('Someone wants a photo', 'कसैले फोटो माग्यो', 'Kasaile photo magyo'),
  photo_sent: y('I already sent a photo', 'मैले फोटो पठाइसकेँ', 'Maile photo pathaisake'),
  blackmail: y('Someone is threatening me', 'कसैले धम्क्याउँदै छ', 'Kasaile dhamkaudai cha'),
  meet: y('Someone wants to meet', 'कसैले भेट्न बोलायो', 'Kasaile bhetna bolayo'),
  secret: y('I was told to keep it secret', 'गोप्य राख्न भनियो', 'Secret rakhna bhanyo'),
  stranger: y('A stranger is writing to me', 'अपरिचितले लेख्दै छ', 'Nachineko manche le lekhdai cha'),
  fake: y('Is this account fake?', 'यो खाता नक्कली हो?', 'Yo account fake ho?'),
  hacked: y('My account was hacked', 'मेरो खाता ह्याक भयो', 'Mero account hack bhayo'),
  code: y('Someone asked for a code', 'कसैले कोड माग्यो', 'Kasaile code magyo'),
  scam: y('Is this a scam?', 'यो ठगी हो?', 'Yo scam ho?'),
  bully: y('People are mean to me', 'मलाई सताउँछन्', 'Malai satauchan'),
  hurt: y('I want to hurt myself', 'आफूलाई चोट पुर्‍याउन मन लाग्छ', 'Aafulai chot puryauna man lagcha'),
  known: y('It is someone I know', 'चिनेकै मानिस हो', 'Chineko manche ho'),
  tell: y('How do I tell my parents?', 'घरमा कसरी भनूँ?', 'Ghar ma kasari bhanu?'),
  report: y('How do I block or report?', 'ब्लक वा रिपोर्ट कसरी?', 'Block wa report kasari garne?'),
  friend: y('It is about a friend', 'साथीको कुरा हो', 'Sathi ko kura ho'),
  love: y('It is about my relationship', 'प्रेमको कुरा हो', 'Love ko kura ho'),
  parent: y('I am a parent', 'म अभिभावक हुँ', 'Ma guardian hu'),
  night: y('I cannot stop using my phone', 'फोन छोड्न सक्दिनँ', 'Phone chodna sakdina'),
  deepfake: y('Someone made a fake photo of me', 'मेरो नक्कली फोटो बनाए', 'Mero fake photo banayo'),
  proof: y('How do I keep proof?', 'प्रमाण कसरी राख्ने?', 'Proof kasari rakhne?'),
  afraid: y('I am scared', 'मलाई डर लाग्यो', 'Malai dar lagyo'),
  sad: y('I feel sad', 'मन दुखेको छ', 'Man dukheko cha'),
  exam: y('I am stressed about exams', 'परीक्षाको तनाव छ', 'Exam ko tension cha'),
  hi: y('Hello', 'नमस्ते', 'Namaste'), thanks: y('Thank you', 'धन्यवाद', 'Dhanyabad'), bye: y('Bye', 'बाई', 'Bye'),
  how: y('How are you?', 'कस्तो छ?', 'Kasto cha?'), who: y('Who are you?', 'तिमी को हौ?', 'Timi ko hau?'),
  can: y('What can you do?', 'के गर्न सक्छौ?', 'Timi le ke garna sakchau?'), private: y('Is this private?', 'यो गोप्य हुन्छ?', 'Yo gopya huncha?'),
  yes: y('Tell me more', 'अझै भन्नुहोस्', 'Aru bhana'), no: y('No', 'होइन', 'Hoina'), rude: y('That is wrong', 'त्यो गलत हो', 'Tyo galat ho'),
  bored: y('Tell me a joke', 'जोक सुनाऊ', 'Joke suna'), good: y('I am fine', 'म ठीक छु', 'Ma thik chu'), other: y('Something else', 'अरू कुरा', 'Aru kura'),
});

export const ASK = tidy({
  title: x('Ask Sajag', 'सजगलाई सोध्नुहोस्'),
  intro: x('Write the way you talk: English, नेपाली or Roman Nepali. The answer comes in the same language.', 'जसरी बोल्नुहुन्छ त्यसरी लेख्नुहोस्: नेपाली, Roman Nepali वा English। जवाफ त्यही भाषामा आउँछ।'),
  box: x('Write what happened, or paste a message', 'के भयो लेख्नुहोस्, वा सन्देश राख्नुहोस्'),
  hint: x('Write here…', 'यहाँ लेख्नुहोस्…'),
  send: x('Send', 'पठाउनुहोस्'),
  thinking: x('Sajag is writing…', 'सजगले लेख्दै छ…'),
  again: x('Start again', 'फेरि सुरु'),
  start: x('Write below, or start with one of these', 'तल लेख्नुहोस्, वा यीमध्ये एउटाबाट सुरु गर्नुहोस्'),
  onDevice: x('Answered on this device by our own small model. Nothing is sent or saved.', 'हाम्रै सानो मोडेलले यही फोनमा जवाफ दिन्छ। केही पठाइँदैन, राखिँदैन।'),
  withAi: x('Answered by {name}. Numbers, links and names after "Name:" are hidden before sending. Nothing is saved here.', '{name} ले जवाफ दिन्छ। पठाउनुअघि नम्बर, लिङ्क र "नाम:" मा लेखिएका नाम लुकाइन्छ। यहाँ केही राखिँदैन।'),
  names: { claude: x('Claude, on your own account', 'तपाईंकै खाताको Claude'), server: x('Gemma, on our server', 'हाम्रो सर्भरको Gemma') },
  useDevice: x('Stay on this device', 'यही फोनमा मात्र'),
  useAi: x('Use AI', 'AI चलाउनुहोस्'),
  fell: x('The AI did not answer, so our own model did.', 'AI ले जवाफ दिएन, त्यसैले हाम्रै मोडेलले दियो।'),
  full: x('See every sign in this chat', 'यो च्याटका सबै संकेत हेर्नुहोस्'),
  write: x('Write the message for me', 'सन्देश लेखिदिनुहोस्'),
  go: {
    help: x('Get help', 'सहयोग'), evidence: x('Keep proof', 'प्रमाण राख्नुहोस्'), links: x('Check a link', 'लिङ्क जाँच्नुहोस्'), profile: x('Check the profile', 'प्रोफाइल जाँच्नुहोस्'),
    check: x('Check a chat', 'च्याट जाँच्नुहोस्'), connect: x('Background guard', 'पृष्ठभूमि सुरक्षा'), account: x('Family account', 'पारिवारिक खाता'),
    private: x('Check without showing the chat', 'च्याट नदेखाई जाँच्नुहोस्'), locked: x('When you cannot see the chat', 'च्याट देख्न नसक्दा'),
  },
});
