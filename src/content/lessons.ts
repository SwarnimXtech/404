import { tidy } from '../i18n/tidy';
import type { SignId, Text } from '../engine/types';

export interface Lesson {
  id: string;
  title: Text;
  summary: Text;
  minutes: number;
  /** Signs from the checker that this lesson explains. */
  signs: SignId[];
  sections: { heading: Text; body: Text }[];
  /** One line shown as a message, with a note, the way the checker marks a chat. */
  example: { line: string; translation: string; note: Text };
  check: { question: Text; options: { text: Text; right: boolean; note: Text }[] };
}

export const LESSONS: Lesson[] = tidy([
  {
    id: 'patterns',
    title: { en: 'When trust is rushed', ne: 'हतारमा जितिएको विश्वास' },
    summary: {
      en: 'Why one kind message means little, and several together can mean a lot.',
      ne: 'एउटा मीठो सन्देशले खासै केही भन्दैन, तर धेरै मिल्दा किन अर्थ फेरिन्छ।',
    },
    minutes: 3,
    signs: ['flattery', 'private_app', 'secrecy'],
    sections: [
      {
        heading: { en: 'It usually starts nicely', ne: 'सुरुवात प्रायः राम्रै हुन्छ' },
        body: {
          en: 'People who want to use someone rarely begin with a demand. They begin with attention: good morning messages, praise, long talks at night. It feels good, and enjoying it is not a mistake.',
          ne: 'कसैको फाइदा उठाउन चाहने मानिसले सुरुमै माग गर्दैन। पहिले ध्यान दिन्छ: बिहानको शुभकामना, प्रशंसा, राति लामो कुरा। यो राम्रो लाग्छ, र राम्रो लाग्नु गल्ती होइन।',
        },
      },
      {
        heading: { en: 'Look at the order of things', ne: 'कुराको क्रम हेर्नुहोस्' },
        body: {
          en: 'Praise, then a move to another app, then a small secret, then a request. Each step looks small because the last one was fine. Researchers who studied real cases found these tactics overlap and do not follow one fixed order.',
          ne: 'प्रशंसा, अनि अर्को एप, अनि सानो गोप्य कुरा, अनि माग। अघिल्लो कुरा ठीकै लागेकाले हरेक नयाँ कुरा सानो देखिन्छ। वास्तविक घटनाको अध्ययनमा यी तरिका एकैसाथ आउने र निश्चित क्रम नहुने देखिएको छ।',
        },
      },
      {
        heading: { en: 'A simple test', ne: 'सजिलो जाँच' },
        body: {
          en: 'Say no to something small, such as moving to another app. A person who respects you will accept it. Someone in a hurry will push, sulk or make you feel guilty.',
          ne: 'सानो कुरामा “हुँदैन” भनी हेर्नुहोस्, जस्तै अर्को एपमा जान। सम्मान गर्ने मानिसले मान्छ। हतारमा भएको मानिसले दबाब दिन्छ, रिसाउँछ वा दोषी महसुस गराउँछ।',
        },
      },
    ],
    example: {
      line: 'timi aru vanda mature chau. Telegram ma aau na',
      translation: 'You are more mature than others. Come to Telegram.',
      note: { en: 'Praise and a move to a private app, in one breath.', ne: 'एकै सासमा प्रशंसा र निजी एपको निम्तो।' },
    },
    check: {
      question: {
        en: 'You say you would rather stay on this app. Which answer should make you slow down?',
        ne: 'तपाईंले यही एपमा बस्न चाहन्छु भन्नुभयो। कुन जवाफले तपाईंलाई सचेत गराउनुपर्छ?',
      },
      options: [
        {
          text: { en: '"No problem, here is fine."', ne: '“केही छैन, यहीँ ठीक छ।”' },
          right: false,
          note: { en: 'This person accepted your answer. That is what respect looks like.', ne: 'यो मानिसले तपाईंको कुरा मान्यो। सम्मान यस्तै हुन्छ।' },
        },
        {
          text: { en: '"So you don\'t trust me? Forget it then."', ne: '“मलाई विश्वास छैन? भैगो त्यसो भए।”' },
          right: true,
          note: { en: 'Right. A small no was turned into guilt. That is pressure.', ne: 'ठीक। सानो “हुँदैन” लाई दोषमा बदलियो। यो दबाब हो।' },
        },
        {
          text: { en: '"Ok, talk tomorrow, I have class."', ne: '“हुन्छ, भोलि कुरा गरौँला, मेरो कक्षा छ।”' },
          right: false,
          note: { en: 'Nothing wrong here. They moved on without pushing.', ne: 'यहाँ केही गलत छैन। दबाब नदिई कुरा सकियो।' },
        },
      ],
    },
  },
  {
    id: 'secrets',
    title: { en: 'Surprises and secrets', ne: 'सरप्राइज र गोप्य कुरा' },
    summary: { en: 'How to tell a happy surprise from a secret that hurts.', ne: 'रमाइलो सरप्राइज र हानि गर्ने गोप्य कुरा कसरी छुट्याउने।' },
    minutes: 2,
    signs: ['secrecy', 'isolation'],
    sections: [
      {
        heading: { en: 'A surprise has an end', ne: 'सरप्राइजको अन्त्य हुन्छ' },
        body: {
          en: 'A birthday surprise is hidden for a few days and then everyone enjoys it. A harmful secret has no end date, and you are told that something bad will happen if anyone finds out.',
          ne: 'जन्मदिनको सरप्राइज केही दिन लुकाइन्छ, पछि सबै रमाउँछन्। हानि गर्ने गोप्य कुराको अन्त्य हुँदैन, र कसैले थाहा पाए नराम्रो हुन्छ भनिन्छ।',
        },
      },
      {
        heading: { en: 'Who does the secret protect?', ne: 'यो गोप्यताले कसलाई जोगाउँछ?' },
        body: {
          en: 'Ask yourself who would be in trouble if it came out. If the answer is the person who asked you to stay quiet, the secret is there for them.',
          ne: 'यो कुरा बाहिर आयो भने कसलाई समस्या हुन्छ, आफैँलाई सोध्नुहोस्। चुप बस भन्ने मानिसलाई नै हुन्छ भने, गोप्यता उसैका लागि हो।',
        },
      },
      {
        heading: { en: 'You can break a promise like this', ne: 'यस्तो वाचा तोड्न मिल्छ' },
        body: {
          en: 'Even if you promised, telling a trusted adult is allowed. You are not betraying a friend. You are asking for a second opinion.',
          ne: 'वाचा गरिसक्नुभएको भए पनि विश्वासिलो ठूलो मानिसलाई भन्न मिल्छ। यो साथीलाई धोका होइन, अर्को राय लिएको हो।',
        },
      },
    ],
    example: {
      line: 'yo kura kasailai nabhana hai, timro mummy le bujhdaina',
      translation: "Don't tell anyone about this. Your mum won't understand.",
      note: { en: 'A secret, and a reason not to trust your mother.', ne: 'गोप्य राख्न भनियो, र आमामाथि अविश्वास पनि।' },
    },
    check: {
      question: { en: 'Which of these is a secret worth telling someone about?', ne: 'यीमध्ये कुन गोप्य कुरा अरूलाई भन्नु राम्रो हो?' },
      options: [
        {
          text: { en: "Your class is planning a farewell for a teacher.", ne: 'कक्षाले शिक्षकको बिदाइ कार्यक्रम गोप्य रूपमा बनाउँदै छ।' },
          right: false,
          note: { en: 'This is a surprise. It ends on the day, and nobody is hurt.', ne: 'यो सरप्राइज हो। त्यही दिन सकिन्छ, कसैलाई हानि हुँदैन।' },
        },
        {
          text: { en: 'An older friend says your chats must never be seen by your parents.', ne: 'उमेरमा ठूलो साथीले हाम्रो च्याट आमाबुबाले कहिल्यै देख्नु हुँदैन भन्छ।' },
          right: true,
          note: { en: 'Right. It has no end, and it protects them, not you.', ne: 'ठीक। यसको अन्त्य छैन, र यसले उसलाई जोगाउँछ, तपाईंलाई होइन।' },
        },
        {
          text: { en: 'A friend got you a small birthday gift.', ne: 'साथीले तपाईंका लागि जन्मदिनको सानो उपहार ल्याएको छ।' },
          right: false,
          note: { en: 'Harmless. You will find out soon and smile.', ne: 'यसमा हानि छैन। छिट्टै थाहा पाएर खुसी हुनुहुनेछ।' },
        },
      ],
    },
  },
  {
    id: 'photos',
    title: { en: 'When someone asks for a photo', ne: 'कसैले फोटो माग्यो भने' },
    summary: { en: 'Ways to say no, and what to do if you already sent one.', ne: '“हुँदैन” भन्ने तरिका, र पठाइसकेको भए के गर्ने।' },
    minutes: 3,
    signs: ['sexual', 'pressure'],
    sections: [
      {
        heading: { en: 'You can say no to anyone', ne: 'जोसुकैलाई “हुँदैन” भन्न मिल्छ' },
        body: {
          en: 'That includes a boyfriend, a girlfriend, or someone you have talked to for months. "Everyone does it" is not true, and "prove that you love me" is pressure.',
          ne: 'प्रेमी, प्रेमिका वा महिनौँदेखि कुरा गरेको मानिसलाई पनि। “सबैले पठाउँछन्” भन्ने कुरा साँचो होइन, र “माया प्रमाणित गर” भन्नु दबाब हो।',
        },
      },
      {
        heading: { en: 'Short answers work best', ne: 'छोटो जवाफ नै राम्रो' },
        body: {
          en: '"No, I don\'t send photos like that." You do not need to explain or apologise. If they ask again, you can stop answering or block them.',
          ne: '“हुँदैन, म त्यस्तो फोटो पठाउँदिनँ।” कारण दिनु वा माफी माग्नु पर्दैन। फेरि मागे जवाफ नदिन वा ब्लक गर्न सक्नुहुन्छ।',
        },
      },
      {
        heading: { en: 'If you already sent one', ne: 'पठाइसक्नुभएको छ भने' },
        body: {
          en: 'You are not in trouble, and it can still get better. Do not send another. Tell an adult you trust or call 1098. If you were under 18 in the photo, the free Take It Down service can help stop it from spreading, and the photo stays on your device.',
          ne: 'तपाईं दोषी हुनुहुन्न, र अझै पनि सुधार गर्न सकिन्छ। अर्को नपठाउनुहोस्। विश्वासिलो ठूलो मानिसलाई भन्नुहोस् वा १०९८ मा फोन गर्नुहोस्। फोटो १८ वर्षमुनि हुँदाको हो भने निःशुल्क Take It Down सेवाले फैलिनबाट रोक्न मद्दत गर्छ, र फोटो तपाईंकै फोनमा रहन्छ।',
        },
      },
    ],
    example: {
      line: 'maya garthyo bhane euta photo ta pathauthyo ni',
      translation: "If you loved me you'd at least send one photo.",
      note: { en: 'Love is used as a price. That is pressure.', ne: 'मायालाई मोल बनाइयो। यो दबाब हो।' },
    },
    check: {
      question: { en: 'Someone you like keeps asking for a private photo. What is a good next step?', ne: 'मन पर्ने मानिसले निजी फोटो मागिरहन्छ। अब के गर्दा राम्रो हुन्छ?' },
      options: [
        {
          text: { en: 'Send one so they stop asking.', ne: 'माग्न छोडोस् भनेर एउटा पठाइदिने।' },
          right: false,
          note: { en: 'Requests usually grow after the first photo. You do not owe them one.', ne: 'पहिलो फोटोपछि माग प्रायः झन् बढ्छ। पठाउनैपर्छ भन्ने छैन।' },
        },
        {
          text: { en: 'Say no once, then stop answering if they push.', ne: 'एकपटक “हुँदैन” भन्ने, दबाब दिए जवाफ नदिने।' },
          right: true,
          note: { en: 'Right. One clear no is enough.', ne: 'ठीक। एउटा स्पष्ट “हुँदैन” पर्याप्त छ।' },
        },
        {
          text: { en: 'Send one with your face hidden.', ne: 'अनुहार लुकाएर पठाउने।' },
          right: false,
          note: { en: 'Rooms, clothes and marks can still show who it is, and it can still be used to threaten you.', ne: 'कोठा, लुगा वा दागबाट पनि चिनिन सक्छ, र त्यसैले धम्की दिन सकिन्छ।' },
        },
      ],
    },
  },
  {
    id: 'blackmail',
    title: { en: 'If someone threatens to share', ne: 'फैलाइदिन्छु भनी धम्की दिए' },
    summary: { en: 'The first hour matters. What to do, in order.', ne: 'पहिलो एक घण्टा महत्त्वपूर्ण हुन्छ। क्रमैसँग के गर्ने।' },
    minutes: 3,
    signs: ['threat', 'money_codes'],
    sections: [
      {
        heading: { en: 'The threat depends on your panic', ne: 'धम्की तपाईंको डरमा टिकेको हुन्छ' },
        body: {
          en: 'Messages come fast, with countdowns, so that you do not stop to think or ask anyone. Put the phone down for five minutes. The deadline is theirs, not yours.',
          ne: 'सोच्न वा कसैलाई सोध्न नपाओस् भनेर समय तोकेर धमाधम सन्देश पठाइन्छ। पाँच मिनेट फोन राख्नुहोस्। त्यो समयसीमा उनीहरूको हो, तपाईंको होइन।',
        },
      },
      {
        heading: { en: "Don't pay and don't send more", ne: 'पैसा नदिनुहोस्, थप केही नपठाउनुहोस्' },
        body: {
          en: 'Paying tells them that threats work on you, and they often come back for more. Stop answering, but do not delete the chat.',
          ne: 'पैसा दिँदा धम्कीले काम गर्छ भन्ने उनीहरूले बुझ्छन् र प्रायः फेरि माग्छन्। जवाफ दिन रोक्नुहोस्, तर च्याट नमेटाउनुहोस्।',
        },
      },
      {
        heading: { en: 'Save, then tell', ne: 'सुरक्षित राख्नुहोस्, अनि भन्नुहोस्' },
        body: {
          en: 'Screenshot the messages, the profile and its link. Then tell one adult, or call 1098. Blackmail is a crime, and the police can act even if you sent something first.',
          ne: 'सन्देश, प्रोफाइल र त्यसको लिङ्कको स्क्रिनसट लिनुहोस्। अनि एक जना ठूलो मानिसलाई भन्नुहोस् वा १०९८ मा फोन गर्नुहोस्। ब्ल्याकमेल अपराध हो, र पहिले तपाईंले केही पठाउनुभएको भए पनि प्रहरीले सहयोग गर्न सक्छ।',
        },
      },
    ],
    example: {
      line: '5000 pathau natra timro photo viral gardinchu',
      translation: 'Send 5000 or I will make your photo go viral.',
      note: { en: 'A demand and a threat together. Get help now.', ne: 'माग र धम्की सँगै। अहिले नै सहयोग लिनुहोस्।' },
    },
    check: {
      question: { en: 'What should you do before you block the person?', ne: 'त्यो मानिसलाई ब्लक गर्नुअघि के गर्ने?' },
      options: [
        {
          text: { en: 'Delete the chat so nobody sees it.', ne: 'कसैले नदेखोस् भनेर च्याट मेटाउने।' },
          right: false,
          note: { en: 'The chat is your evidence. Keep it, even if it feels embarrassing.', ne: 'च्याट नै प्रमाण हो। लाज लागे पनि राख्नुहोस्।' },
        },
        {
          text: { en: 'Pay a small amount to buy time.', ne: 'समय पाउन थोरै पैसा दिने।' },
          right: false,
          note: { en: 'Even a small payment often brings a bigger demand.', ne: 'थोरै पैसाले पनि प्रायः ठूलो माग निम्त्याउँछ।' },
        },
        {
          text: { en: 'Screenshot the messages and the profile.', ne: 'सन्देश र प्रोफाइलको स्क्रिनसट लिने।' },
          right: true,
          note: { en: 'Right. After blocking, the profile may be harder to find.', ne: 'ठीक। ब्लक गरेपछि प्रोफाइल भेट्न गाह्रो हुन सक्छ।' },
        },
      ],
    },
  },
  {
    id: 'codes',
    title: { en: 'Prizes, codes and free diamonds', ne: 'पुरस्कार, कोड र सित्तैको डायमन्ड' },
    summary: { en: 'How accounts and money are taken, one small favour at a time.', ne: 'सानो सहयोग मागेरै खाता र पैसा कसरी लगिन्छ।' },
    minutes: 2,
    signs: ['money_codes'],
    sections: [
      {
        heading: { en: 'An OTP is a key', ne: 'OTP भनेको साँचो हो' },
        body: {
          en: 'The code sent to your phone opens your account. Nobody from eSewa, Khalti, Facebook, a bank or a game needs you to read it out. If a friend asks for a code, call them first, because their account may be taken.',
          ne: 'फोनमा आएको कोडले तपाईंको खाता खोल्छ। eSewa, Khalti, Facebook, बैंक वा गेमको कसैलाई त्यो भन्नु पर्दैन। साथीले कोड मागे पहिले फोन गरेर बुझ्नुहोस्, उसको खाता ह्याक भएको हुन सक्छ।',
        },
      },
      {
        heading: { en: "You can't win what you didn't enter", ne: 'भाग नलिएको चिट्ठा पर्दैन' },
        body: {
          en: 'A fee to release a prize, a parcel or a job is the trick itself. Real prizes do not ask winners to pay first.',
          ne: 'पुरस्कार, पार्सल वा जागिर पाउन पहिले शुल्क तिर भन्नु नै ठगी हो। साँचो पुरस्कार पाउन पहिले पैसा तिर्नु पर्दैन।',
        },
      },
      {
        heading: { en: 'If it already happened', ne: 'भइसकेको छ भने' },
        body: {
          en: 'Change the password, log out of other devices, and contact the wallet or bank straight away. Keep the messages and tell an adult. Many people are tricked this way, including adults.',
          ne: 'पासवर्ड फेर्नुहोस्, अरू उपकरणबाट लगआउट गर्नुहोस्, र वालेट वा बैंकलाई तुरुन्त खबर गर्नुहोस्। सन्देश राख्नुहोस् र ठूलो मानिसलाई भन्नुहोस्। ठूला मानिस पनि यसरी ठगिन्छन्।',
        },
      },
    ],
    example: {
      line: 'free diamond chaiyo bhane id ra password deu',
      translation: 'If you want free diamonds, give me your ID and password.',
      note: { en: 'The gift costs you your account.', ne: 'यो उपहारको मोल तपाईंको खाता हो।' },
    },
    check: {
      question: { en: 'A friend messages: "I sent a code to your phone by mistake, tell me quickly." What now?', ne: 'साथीले लेख्छ: “गल्तीले तिम्रो फोनमा कोड गयो, छिटो भन।” अब के गर्ने?' },
      options: [
        {
          text: { en: 'Call the friend and keep the code to yourself.', ne: 'साथीलाई फोन गर्ने, कोड नभन्ने।' },
          right: true,
          note: { en: 'Right. The message may not be from your friend at all.', ne: 'ठीक। सन्देश साथीले नपठाएको पनि हुन सक्छ।' },
        },
        {
          text: { en: 'Send it, because it is a friend.', ne: 'साथी नै हो, पठाइदिने।' },
          right: false,
          note: { en: 'The code is for your account. Whoever has it can get in.', ne: 'त्यो कोड तपाईंकै खाताको हो। जसले पाउँछ, उसले खोल्न सक्छ।' },
        },
        {
          text: { en: 'Send only half of it.', ne: 'आधा मात्र पठाउने।' },
          right: false,
          note: { en: 'Any part of the code helps them. Share none of it.', ne: 'कोडको कुनै भाग पनि दिनु हुँदैन।' },
        },
      ],
    },
  },
  {
    id: 'groups',
    title: { en: 'When a group turns on someone', ne: 'समूहले कसैलाई निसाना बनाउँदा' },
    summary: { en: 'If it is you, and if it is someone else.', ne: 'आफूमाथि हुँदा, र अरूमाथि हुँदा।' },
    minutes: 2,
    signs: ['humiliation'],
    sections: [
      {
        heading: { en: 'Teasing stops when you ask', ne: 'जिस्काइ रोक भन्दा रोकिन्छ' },
        body: {
          en: 'Friends tease each other and laugh together. It is bullying when it repeats, when one person is always the target, or when it goes on after someone says stop.',
          ne: 'साथीहरू जिस्किन्छन् र सँगै हाँस्छन्। तर बारम्बार हुँदा, सधैँ एकै जना निसाना हुँदा, वा रोक भन्दा पनि नरोकिँदा त्यो हेपाइ हो।',
        },
      },
      {
        heading: { en: 'If it is you', ne: 'आफूमाथि भइरहेको छ भने' },
        body: {
          en: 'You do not have to answer in the group. Save the messages, mute or leave, and tell a teacher or someone at home. If you have thoughts of hurting yourself, call 1166 or 1098, or go to an adult now.',
          ne: 'समूहमा जवाफ दिनैपर्छ भन्ने छैन। सन्देश सुरक्षित राख्नुहोस्, म्युट गर्नुहोस् वा छोड्नुहोस्, र शिक्षक वा घरको कसैलाई भन्नुहोस्। आफूलाई चोट पुर्‍याउने सोच आए ११६६ वा १०९८ मा फोन गर्नुहोस्, वा अहिले नै ठूलो मानिसकहाँ जानुहोस्।',
        },
      },
      {
        heading: { en: 'If it is someone else', ne: 'अरूमाथि भइरहेको छ भने' },
        body: {
          en: 'You do not need to fight the group. A private message such as "that was not okay, are you alright?" helps more than people expect. Do not forward the insults, even to show others.',
          ne: 'समूहसँग झगडा गर्नु पर्दैन। “त्यो ठीक भएन, तिमी ठीक छौ?” भन्ने एउटा निजी सन्देशले पनि धेरै मद्दत गर्छ। अरूलाई देखाउन भनेर पनि अपमानका सन्देश नपठाउनुहोस्।',
        },
      },
    ],
    example: {
      line: 'school naaija, sabai le ghrina garcha timilai',
      translation: "Don't come to school, everyone hates you.",
      note: { en: 'It claims to speak for everyone. It does not.', ne: 'सबैको तर्फबाट बोलेको जस्तो गर्छ, तर त्यो साँचो होइन।' },
    },
    check: {
      question: { en: 'Your classmate is being insulted in a group chat. What helps most?', ne: 'समूह च्याटमा सहपाठीको अपमान भइरहेको छ। केले बढी मद्दत गर्छ?' },
      options: [
        {
          text: { en: 'Insult the bullies back.', ne: 'हेप्नेलाई उल्टै गाली गर्ने।' },
          right: false,
          note: { en: 'It often makes things louder, and your classmate is still alone.', ne: 'यसले झगडा बढाउँछ, र सहपाठी एक्लै नै रहन्छ।' },
        },
        {
          text: { en: 'Message your classmate privately and tell a teacher.', ne: 'सहपाठीलाई निजी सन्देश पठाउने र शिक्षकलाई भन्ने।' },
          right: true,
          note: { en: 'Right. They know someone is with them, and an adult can act.', ne: 'ठीक। साथ दिने कोही छ भन्ने थाहा हुन्छ, र ठूलो मानिसले कदम चाल्न सक्छ।' },
        },
        {
          text: { en: 'Stay quiet, it will pass.', ne: 'चुप बस्ने, आफैँ सकिन्छ।' },
          right: false,
          note: { en: 'Silence can look like agreement. One kind message changes that.', ne: 'मौन बस्दा सहमति जस्तो देखिन्छ। एउटा राम्रो सन्देशले फरक पार्छ।' },
        },
      ],
    },
  },
]);
