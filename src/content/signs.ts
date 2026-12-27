import { tidy } from '../i18n/tidy';
import type { Level, SignId, Text3 } from '../engine/types';

export interface SignText {
  name: Text3;
  /** What the message does. It describes the message, never the person. */
  what: Text3;
  /** Why people use this tactic. */
  why: Text3;
  reply: Text3;
}

const stop: Text3 = {
  en: "I'm not comfortable with this. Please stop.",
  ne: 'मलाई यो कुरा ठीक लागेन। कृपया बन्द गर्नुहोस्।',
  rn: 'Malai yo kura thik lagena. Please banda gara.',
};

export const SIGNS: Record<SignId, SignText> = tidy({
  threat: {
    name: { en: 'Threat or blackmail', ne: 'धम्की वा ब्ल्याकमेल', rn: 'Dhamki wa blackmail' },
    what: {
      en: 'This message says something bad will happen unless you do what they want.',
      ne: 'यो सन्देशले उसले भनेको नमाने नराम्रो हुन्छ भनेर डर देखाउँछ।',
      rn: 'Yo message le usle bhaneko namane naramro huncha bhanera dar dekhaucha.',
    },
    why: {
      en: 'Threats work by making you panic and act alone. Paying or sending more usually leads to more demands. This is not your fault, and people can help you.',
      ne: 'धम्कीले हामीलाई आत्तिएर एक्लै निर्णय गर्न बाध्य पार्छ। पैसा वा थप फोटो दिँदा प्रायः माग झन् बढ्छ। यो तपाईंको गल्ती होइन, र सहयोग गर्ने मानिसहरू छन्।',
      rn: 'Dhamki le hamilai aattiyera eklai nirnaya garna badhya parcha. Paisa wa thap photo dida prayah maag jhan badhcha. Yo timro galti hoina, ra sahayog garne manche chan.',
    },
    reply: stop,
  },
  meeting: {
    name: { en: 'Asking to meet alone', ne: 'एक्लै भेट्न बोलाउने', rn: 'Eklai bhetna bolaune' },
    what: {
      en: 'This message asks you to meet alone, in secret, or in a private place.',
      ne: 'यो सन्देशले तपाईंलाई एक्लै, गोप्य रूपमा वा एकान्त ठाउँमा भेट्न बोलाउँछ।',
      rn: 'Yo message le timilai eklai, gopya rup ma wa ekanta thau ma bhetna bolaucha.',
    },
    why: {
      en: 'Someone who means well has no problem with a public place and with your family knowing. Asking you to come alone removes the people who could help.',
      ne: 'राम्रो नियत भएको मानिसलाई सार्वजनिक ठाउँ र परिवारलाई थाहा हुनुमा आपत्ति हुँदैन। एक्लै बोलाउँदा सहयोग गर्न सक्ने मानिस टाढा हुन्छन्।',
      rn: 'Ramro niyat bhayeko manche lai public thau ra pariwar lai thaha hunuma aapatti hudaina. Eklai bolauda sahayog garna sakne manche tadha hunchan.',
    },
    reply: {
      en: "No, I'm not going to meet you alone.",
      ne: 'हुँदैन, म एक्लै भेट्न आउँदिनँ।',
      rn: 'Hudaina, ma eklai bhetna aaudina.',
    },
  },
  sexual: {
    name: { en: 'Sexual talk or photo request', ne: 'यौनजन्य कुरा वा फोटो माग्ने', rn: 'Sexual kura wa photo magne' },
    what: {
      en: 'This message brings up sex or asks for a private photo or video.',
      ne: 'यो सन्देशले यौनसम्बन्धी कुरा गर्छ वा निजी फोटो वा भिडियो माग्छ।',
      rn: 'Yo message le sex ko kura garcha wa private photo wa video magcha.',
    },
    why: {
      en: 'Once a photo is sent, you cannot control where it goes, and it can be used to threaten you. You never owe anyone a photo, even someone you like.',
      ne: 'फोटो एकपटक पठाएपछि त्यो कहाँ पुग्छ भन्ने आफ्नो हातमा रहँदैन, र त्यसैले धम्की दिन सकिन्छ। मन पर्ने मानिसलाई पनि फोटो पठाउनैपर्छ भन्ने छैन।',
      rn: 'Photo ek choti pathaepachi tyo kaha pugcha bhanne aafno haat ma rahadaina, ra tyasaile dhamki dina sakincha. Man parne manche lai pani photo pathaunai parcha bhanne chaina.',
    },
    reply: {
      en: "No. I don't send photos like that. Don't ask me again.",
      ne: 'हुँदैन। म त्यस्तो फोटो पठाउँदिनँ। फेरि नमाग्नुहोस्।',
      rn: 'Hudaina. Ma tyasto photo pathaudina. Feri namaga.',
    },
  },
  secrecy: {
    name: { en: 'Asking for secrecy', ne: 'कुरा लुकाउन लगाउने', rn: 'Kura lukauna lagaune' },
    what: {
      en: 'This message asks you to hide the chat from people you trust.',
      ne: 'यो सन्देशले तपाईंले विश्वास गर्ने मानिसबाट कुरा लुकाउन भन्छ।',
      rn: 'Yo message le timile biswas garne manche bata kura lukauna bhancha.',
    },
    why: {
      en: 'A surprise party is a secret for a few days, and everyone is happy after. A secret that must stay hidden forever protects the person asking, not you.',
      ne: 'जन्मदिनको सरप्राइज केही दिनको गोप्य कुरा हो, पछि सबै खुसी हुन्छन्। सधैँ लुकाउनुपर्ने कुराले भन्ने मानिसलाई जोगाउँछ, तपाईंलाई होइन।',
      rn: 'Birthday ko surprise kehi din ko secret ho, pachi sabai khusi hunchan. Sadhai lukaunu parne kura le bhanne manche lai jogaucha, timilai hoina.',
    },
    reply: {
      en: "I don't keep this kind of secret from people I trust.",
      ne: 'म विश्वास गर्ने मानिसबाट यस्तो कुरा लुकाउँदिनँ।',
      rn: 'Ma biswas garne manche bata yasto kura lukaudina.',
    },
  },
  isolation: {
    name: { en: 'Turning you against others', ne: 'आफ्नाबाट टाढा बनाउने', rn: 'Aafnabata tadha banaune' },
    what: {
      en: 'This message says your family or friends do not understand or care about you.',
      ne: 'यो सन्देशले परिवार वा साथीले तपाईंलाई बुझ्दैनन् वा माया गर्दैनन् भन्छ।',
      rn: 'Yo message le pariwar wa sathi le timilai bujhdainan wa maya gardainan bhancha.',
    },
    why: {
      en: 'If you feel this person is the only one on your side, it gets harder to ask anyone else for help. A good friend is glad that you have other people.',
      ne: 'यही मानिस मात्र आफ्नो पक्षमा छ जस्तो लागेपछि अरूसँग सहयोग माग्न गाह्रो हुन्छ। असल साथी तपाईंका अरू आफन्त र साथी भएकोमा खुसी हुन्छ।',
      rn: 'Yehi manche matra mero pakshya ma cha jasto lagepachi aru sanga help magna garo huncha. Asal sathi timro aru sathi ra pariwar bhayekoma khusi huncha.',
    },
    reply: {
      en: "Please don't talk about my family or friends like that.",
      ne: 'मेरो परिवार र साथीबारे यस्तो नभन्नुहोस्।',
      rn: 'Mero pariwar ra sathi ko barema yasto nabhana.',
    },
  },
  pressure: {
    name: { en: 'Pressure or guilt', ne: 'दबाब वा दोषी महसुस गराउने', rn: 'Dabab wa guilt' },
    what: {
      en: 'This message tries to make you feel guilty or rushed so that you say yes.',
      ne: 'यो सन्देशले तपाईंलाई दोषी वा हतार महसुस गराएर मनाउन खोज्छ।',
      rn: 'Yo message le timilai guilty wa hatar mahasus garayera manauna khojcha.',
    },
    why: {
      en: '"If you loved me, you would" turns your no into something you have to defend. You do not need a reason to say no.',
      ne: '“माया गर्थ्यौ भने गर्थ्यौ” भन्ने कुराले तपाईंको “हुँदैन” लाई गल्ती जस्तो बनाउँछ। “हुँदैन” भन्न कारण दिनु पर्दैन।',
      rn: '"Maya garthyau bhane garthyau" bhanne kura le timro "hudaina" lai galti jasto banaucha. "Hudaina" bhanna karan dinu pardaina.',
    },
    reply: {
      en: 'I said no. If you respect me, please accept that.',
      ne: 'मैले हुँदैन भनेँ। मलाई सम्मान गर्नुहुन्छ भने यो मान्नुहोस्।',
      rn: 'Maile hudaina bhane. Malai respect garchau bhane yo mana.',
    },
  },
  money_codes: {
    name: { en: 'Money, gifts or codes', ne: 'पैसा, उपहार वा कोड', rn: 'Paisa, gift wa code' },
    what: {
      en: 'This message asks for or offers money, a gift, a password or a code.',
      ne: 'यो सन्देशले पैसा, उपहार, पासवर्ड वा कोड माग्छ वा दिन्छु भन्छ।',
      rn: 'Yo message le paisa, gift, password wa code magcha wa dinchu bhancha.',
    },
    why: {
      en: 'An OTP code opens your account, so nobody honest needs it. Gifts from someone you have not met can be used later to say that you owe them.',
      ne: 'OTP कोडले तपाईंको खाता खोल्छ, त्यसैले इमानदार मानिसलाई यो चाहिँदैन। नभेटेको मानिसले दिएको उपहारलाई पछि गुन तिर्नुपर्छ भन्न प्रयोग गर्न सकिन्छ।',
      rn: 'OTP code le timro account kholcha, tyasaile imandar manche lai yo chahidaina. Nabheteko manche le diyeko gift lai pachi gun tirnu parcha bhanna prayog garna sakincha.',
    },
    reply: {
      en: "I don't share codes or send money to anyone online.",
      ne: 'म अनलाइनमा कसैलाई कोड वा पैसा पठाउँदिनँ।',
      rn: 'Ma online ma kasailai code wa paisa pathaudina.',
    },
  },
  humiliation: {
    name: { en: 'Insults or humiliation', ne: 'अपमान वा हेपाइ', rn: 'Apaman wa hepai' },
    what: {
      en: 'This message insults you, leaves you out or tells you to hurt yourself.',
      ne: 'यो सन्देशले तपाईंको अपमान गर्छ, एक्ल्याउँछ वा आफूलाई चोट पुर्‍याउन भन्छ।',
      rn: 'Yo message le timro apaman garcha, eklyaucha wa aafulai chot puryauna bhancha.',
    },
    why: {
      en: 'Repeated insults wear a person down, and a group makes it feel as if everyone agrees. They are wrong, and what they wrote says nothing about your worth.',
      ne: 'बारम्बारको अपमानले मानिसलाई कमजोर बनाउँछ, र समूहले गर्दा सबैको राय त्यही हो जस्तो लाग्छ। त्यो सही होइन, र उनीहरूले लेखेको कुराले तपाईंको मूल्य घट्दैन।',
      rn: 'Barambar ko apaman le manche lai kamjor banaucha, ra group le garda sabai ko raya tyahi ho jasto lagcha. Tyo sahi hoina, ra uniharu le lekheko kura le timro mulya ghatdaina.',
    },
    reply: {
      en: 'Stop sending me messages like this. I am saving them.',
      ne: 'मलाई यस्ता सन्देश पठाउन बन्द गर्नुहोस्। म यी सुरक्षित राख्दैछु।',
      rn: 'Malai yasto message pathauna banda gara. Ma yo save gardai chu.',
    },
  },
  private_app: {
    name: { en: 'Moving to a private app', ne: 'अर्को निजी एपमा बोलाउने', rn: 'Private app ma bolaune' },
    what: {
      en: 'This message asks you to continue the chat somewhere else.',
      ne: 'यो सन्देशले कुराकानी अर्को ठाउँमा सार्न भन्छ।',
      rn: 'Yo message le kurakani arko thau ma sarna bhancha.',
    },
    why: {
      en: 'Changing apps is often harmless. It is also a way to leave a place where others can see the chat, or where messages can be reported.',
      ne: 'एप फेर्नु प्रायः सामान्य कुरा हो। तर अरूले देख्ने वा रिपोर्ट गर्न मिल्ने ठाउँबाट टाढा जान पनि यसो गरिन्छ।',
      rn: 'App fernu prayah samanya kura ho. Tara aru le dekhne wa report garna milne thau bata tadha jana pani yaso garincha.',
    },
    reply: { en: "I'd rather keep talking here.", ne: 'म यहीँ कुरा गर्न चाहन्छु।', rn: 'Ma yahi kura garna chahanchu.' },
  },
  checking_adults: {
    name: { en: 'Checking if you are alone', ne: 'एक्लै छौ कि भनी बुझ्ने', rn: 'Eklai chau ki bhanera bujhne' },
    what: {
      en: 'This message asks who is with you or when adults are away.',
      ne: 'यो सन्देशले तपाईंसँग को छ वा ठूला मानिस कहिले हुँदैनन् भनी सोध्छ।',
      rn: 'Yo message le timi sanga ko cha wa thulo manche kahile hudainan bhanera sodhcha.',
    },
    why: {
      en: 'A friend may ask this for ordinary reasons. From someone you do not know well, it can be a way to find out if anyone would notice.',
      ne: 'साथीले सामान्य रूपमा पनि सोध्न सक्छ। तर राम्ररी नचिनेको मानिसले सोध्दा कसैले थाहा पाउँछ कि पाउँदैन भनी बुझ्न खोजेको हुन सक्छ।',
      rn: 'Sathi le samanya rup ma pani sodhna sakcha. Tara ramrari nachineko manche le sodhda kasaile thaha paucha ki paudaina bhanera bujhna khojeko huna sakcha.',
    },
    reply: { en: "I don't share who is at home.", ne: 'घरमा को छ भन्ने कुरा म भन्दिनँ।', rn: 'Ghar ma ko cha bhanne kura ma bhandina.' },
  },
  personal_details: {
    name: { en: 'Asking for personal details', ne: 'निजी विवरण सोध्ने', rn: 'Personal details sodhne' },
    what: {
      en: 'This message asks where you study, where you live, your age or your number.',
      ne: 'यो सन्देशले तपाईं कहाँ पढ्नुहुन्छ, कहाँ बस्नुहुन्छ, उमेर वा नम्बर सोध्छ।',
      rn: 'Yo message le timi kaha padhchau, kaha baschau, umer wa number sodhcha.',
    },
    why: {
      en: 'Each answer seems small, but together they can show someone where to find you. New online friends can wait for these answers.',
      ne: 'हरेक जवाफ सानो लाग्छ, तर सबै जोड्दा तपाईंलाई कहाँ भेट्ने भन्ने थाहा हुन्छ। नयाँ अनलाइन साथीलाई यी कुरा तुरुन्तै भन्नु पर्दैन।',
      rn: 'Harek jawaf sano lagcha, tara sabai jodda timilai kaha bhetne bhanne thaha huncha. Naya online sathi lai yi kura turuntai bhannu pardaina.',
    },
    reply: { en: "I don't share that online.", ne: 'म यो कुरा अनलाइनमा भन्दिनँ।', rn: 'Ma yo kura online ma bhandina.' },
  },
  flattery: {
    name: { en: 'Flattery about being mature', ne: '“परिपक्व छौ” भन्ने प्रशंसा', rn: '"Mature chau" bhanne prasamsa' },
    what: {
      en: 'This message praises you as more mature or special than others your age.',
      ne: 'यो सन्देशले तपाईंलाई आफ्नो उमेरका अरूभन्दा परिपक्व वा विशेष भनी प्रशंसा गर्छ।',
      rn: 'Yo message le timilai aafno umer ka aru bhanda mature wa special bhanera prasamsa garcha.',
    },
    why: {
      en: 'A compliment is usually just kind. When it comes early and is followed by secrets or requests, it may be used to build trust quickly.',
      ne: 'प्रशंसा प्रायः राम्रै मनले गरिन्छ। तर सुरुमै आएर पछि गोप्य कुरा वा माग सुरु भयो भने, छिट्टै विश्वास जित्न गरिएको हुन सक्छ।',
      rn: 'Prasamsa prayah ramrai man le garincha. Tara surumai aayera pachi secret wa maag suru bhayo bhane, chittai biswas jitna gareko huna sakcha.',
    },
    reply: stop,
  },
});

/** Used when nothing was found, or no single sign leads. */
export const GENERAL_REPLY: Text3 = {
  en: "I'd rather not talk about this.",
  ne: 'म यसबारे कुरा गर्न चाहन्नँ।',
  rn: 'Ma yo barema kura garna chahanna.',
};

/** Order in which signs are shown and in which the suggested reply is chosen. */
export const PRIORITY: SignId[] = [
  'threat', 'meeting', 'sexual', 'money_codes', 'humiliation', 'pressure',
  'secrecy', 'isolation', 'checking_adults', 'private_app', 'personal_details', 'flattery',
];

export const LEVELS: Record<Level, { name: Text3; lead: Text3 }> = tidy({
  few: {
    name: { en: 'Few warning signs', ne: 'थोरै चेतावनी संकेत', rn: 'Thorai warning sign' },
    lead: {
      en: 'We did not find many signs, but we can miss things. If it feels wrong, talk to someone.',
      ne: 'हामीले धेरै संकेत भेटेनौँ, तर हामीबाट छुट्न सक्छ। ठीक लागेको छैन भने कसैसँग कुरा गर्नुहोस्।',
      rn: 'Hamile dherai sign bhetenau, tara hamibata chutna sakcha. Thik lageko chaina bhane kasai sanga kura gara.',
    },
  },
  some: {
    name: { en: 'Some warning signs', ne: 'केही चेतावनी संकेत', rn: 'Kehi warning sign' },
    lead: {
      en: 'Parts of this chat are worth slowing down for. You can take your time before you answer.',
      ne: 'यस च्याटका केही कुरामा ध्यान दिनु राम्रो हुन्छ। जवाफ दिनुअघि समय लिन सक्नुहुन्छ।',
      rn: 'Yo chat ka kehi kura ma dhyan dinu ramro huncha. Jawaf dinu aghi time lina sakchau.',
    },
  },
  many: {
    name: { en: 'Many warning signs', ne: 'धेरै चेतावनी संकेत', rn: 'Dherai warning sign' },
    lead: {
      en: 'Several things here often appear together when someone is being manipulated. Please show this to a person you trust.',
      ne: 'कसैलाई फकाउन वा दबाब दिन खोज्दा प्रायः सँगै देखिने धेरै कुरा यहाँ छन्। कृपया विश्वासिलो मानिसलाई देखाउनुहोस्।',
      rn: 'Kasailai fakauna wa dabab dina khojda prayah sangai dekhine dherai kura yaha chan. Please biswasilo manche lai dekhau.',
    },
  },
  urgent: {
    name: { en: 'Please get help now', ne: 'कृपया अहिले नै सहयोग लिनुहोस्', rn: 'Please ahile nai help leu' },
    lead: {
      en: 'This chat has something you should not handle alone. You have not done anything wrong, and help is available.',
      ne: 'यस च्याटमा एक्लै सामना गर्न नहुने कुरा छ। तपाईंले केही गल्ती गर्नुभएको छैन, र सहयोग उपलब्ध छ।',
      rn: 'Yo chat ma eklai samna garna nahune kura cha. Timile kehi galti gareko chainau, ra help uplabdha cha.',
    },
  },
});

type Step = { title: Text3; body: Text3 };
const tell: Step = {
  title: { en: 'Tell one person you trust', ne: 'विश्वासिलो एक जनालाई भन्नुहोस्', rn: 'Biswasilo ek jana lai bhana' },
  body: {
    en: 'A parent, teacher, older cousin or school counsellor. If home is not safe, call 1098.',
    ne: 'आमाबुबा, शिक्षक, दाइदिदी वा विद्यालयको परामर्शदाता। घर सुरक्षित छैन भने १०९८ मा फोन गर्नुहोस्।',
    rn: 'Aama buwa, teacher, dai didi wa school ko counsellor. Ghar safe chaina bhane 1098 ma phone gara.',
  },
};
const save: Step = {
  title: { en: 'Keep the messages', ne: 'सन्देशहरू सुरक्षित राख्नुहोस्', rn: 'Message haru save gara' },
  body: {
    en: 'Take screenshots that show the account name, date and time. Do this before you block or delete.',
    ne: 'खाताको नाम, मिति र समय देखिने गरी स्क्रिनसट लिनुहोस्। ब्लक वा डिलिट गर्नुअघि नै यो गर्नुहोस्।',
    rn: 'Account ko naam, date ra time dekhine gari screenshot leu. Block wa delete garnu aghi nai yo gara.',
  },
};
const pause: Step = {
  title: { en: "Don't answer yet", ne: 'अहिले जवाफ नदिनुहोस्', rn: 'Ahile jawaf nadeu' },
  body: {
    en: 'You do not owe anyone a quick reply, a photo or a reason.',
    ne: 'कसैलाई तुरुन्त जवाफ, फोटो वा कारण दिनैपर्छ भन्ने छैन।',
    rn: 'Kasailai turuntai jawaf, photo wa karan dinai parcha bhanne chaina.',
  },
};

export const STEPS: Record<Level, Step[]> = tidy({
  few: [
    {
      title: { en: 'Trust how it feels', ne: 'आफ्नो मनको कुरा सुन्नुहोस्', rn: 'Aafno man ko kura suna' },
      body: {
        en: 'A chat can feel wrong without any of the signs we know. That feeling is enough reason to step back.',
        ne: 'हामीले चिन्ने संकेत नभए पनि कुराकानी ठीक नलाग्न सक्छ। त्यति नै पछि हट्न पर्याप्त कारण हो।',
        rn: 'Hamile chinne sign nabhaye pani chat thik nalagna sakcha. Tyati nai pachi hatna paryapta karan ho.',
      },
    },
    {
      title: { en: 'Keep personal details private', ne: 'निजी विवरण आफैँसँग राख्नुहोस्', rn: 'Personal details aafai sanga rakha' },
      body: {
        en: 'School, address, phone number and codes can wait until you know someone in real life.',
        ne: 'विद्यालय, ठेगाना, फोन नम्बर र कोड वास्तविक जीवनमा चिनेपछि मात्र भन्दा हुन्छ।',
        rn: 'School, thegana, phone number ra code real life ma chinepachi matra bhanda huncha.',
      },
    },
    {
      title: { en: 'Check again if it changes', ne: 'कुरा फेरिए फेरि जाँच्नुहोस्', rn: 'Kura feriye feri check gara' },
      body: {
        en: 'Come back if they ask for a secret, a photo, money or a meeting.',
        ne: 'गोप्य राख्न, फोटो, पैसा वा भेट मागे फेरि यहाँ आउनुहोस्।',
        rn: 'Secret rakhna, photo, paisa wa bhet mage feri yaha aau.',
      },
    },
  ],
  some: [pause, save, tell],
  many: [
    {
      title: { en: 'Stop here, and send nothing', ne: 'यहीँ रोकिनुहोस्, केही नपठाउनुहोस्', rn: 'Yahi roka, kehi napathau' },
      body: {
        en: 'No photo, money, code or address. It is fine to stop answering, even if you answered before.',
        ne: 'फोटो, पैसा, कोड वा ठेगाना केही नपठाउनुहोस्। पहिले जवाफ दिएको भए पनि अब रोक्दा हुन्छ।',
        rn: 'Photo, paisa, code wa thegana kehi napathau. Pahila jawaf diyeko bhaye pani aba rokda huncha.',
      },
    },
    save,
    tell,
  ],
  urgent: [
    {
      title: { en: "Don't pay, don't send, don't go", ne: 'पैसा नदिनुहोस्, केही नपठाउनुहोस्, भेट्न नजानुहोस्', rn: 'Paisa nadeu, kehi napathau, bhetna naja' },
      body: {
        en: 'Doing what they ask rarely ends it. You can stop answering right now.',
        ne: 'उनीहरूले भनेको माने पनि प्रायः समस्या सकिँदैन। अहिले नै जवाफ दिन रोक्न सक्नुहुन्छ।',
        rn: 'Uniharu le bhaneko mane pani prayah samasya sakidaina. Ahile nai jawaf dina rokna sakchau.',
      },
    },
    {
      title: { en: 'Go to someone you trust, today', ne: 'आजै विश्वासिलो मानिसकहाँ जानुहोस्', rn: 'Aajai biswasilo manche kaha jau' },
      body: {
        en: 'Say it in one sentence: "Someone online is scaring me and I need help." If home is not safe, call 1098. In danger now, call 100.',
        ne: 'एउटै वाक्यमा भन्नुहोस्: “अनलाइनमा कसैले मलाई डराइरहेको छ, मलाई सहयोग चाहियो।” घर सुरक्षित छैन भने १०९८, अहिले नै खतरा छ भने १०० मा फोन गर्नुहोस्।',
        rn: 'Eutai bakya ma bhana: "Online ma kasaile malai daraairaheko cha, malai help chahiyo." Ghar safe chaina bhane 1098, ahile nai khatara cha bhane 100 ma phone gara.',
      },
    },
    save,
  ],
});
