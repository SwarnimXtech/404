import type { Text } from '../engine/types';
import type { Heavy, Outcome, QuestionId } from '../engine/consent';
import { tidy } from '../i18n/tidy';

const x = (en: string, ne: string): Text => ({ en, ne });

/** The check that needs no chat: for a chat that is locked, gone, or too private to show. */
export const PRIVATE = tidy({
  title: x('Check without showing the chat', 'च्याट नदेखाई जाँच्नुहोस्'),
  short: x('I cannot show the chat', 'म च्याट देखाउन सक्दिनँ'),
  shortBody: x('Answer a few private questions instead', 'बरु केही निजी प्रश्नको उत्तर दिनुहोस्'),
  intro: x('Nobody sees your answers. They are not saved or sent, and they are gone when you close this page.', 'तपाईंको उत्तर कसैले देख्दैन। राखिँदैन, पठाइँदैन, र यो पृष्ठ बन्द गरेपछि हराउँछ।'),
  me: x('How old are you?', 'तपाईं कति वर्षको हुनुहुन्छ?'),
  mine: { under: x('Under 18', '१८ मुनि'), over: x('18 or over', '१८ वा माथि') },
  them: x('And the other person?', 'अनि अर्को मानिस?'),
  theirs: {
    close: x('About my age', 'मेरै उमेरको'),
    older: x('3 or more years older', '३ वर्ष वा बढी जेठो'),
    adult: x('An adult', '१८ नाघेको'),
    unknown: x('I am not sure', 'थाहा छैन'),
  },
  yes: x('Yes', 'हो'), no: x('No', 'होइन'), unsure: x('Not sure', 'थाहा छैन'),
  of: x('{a} of {b}', '{b} मध्ये {a}'),
  back: x('Back', 'पछाडि'),
  again: x('Start again', 'फेरि सुरु'),
  questions: [
    { id: 'threat' as QuestionId, ask: x('Have they threatened you, or said they will share something about you?', 'उनले धम्की दिएका छन्, वा तपाईंको केही कुरा फैलाउँछु भनेका छन्?') },
    { id: 'stops' as QuestionId, ask: x('When you say no, do they stop?', 'तपाईंले "हुँदैन" भन्दा उनी रोकिन्छन्?') },
    { id: 'push' as QuestionId, ask: x('Do you ever say yes because you feel guilty, scared, or that you owe them?', 'दोषी महसुस भएर, डरले, वा गुन तिर्न कहिल्यै "हुन्छ" भन्नुहुन्छ?') },
    { id: 'photo' as QuestionId, ask: x('Has there been talk of sex, or of photos you would not show your family?', 'यौनको कुरा, वा परिवारलाई देखाउन नमिल्ने फोटोको कुरा भएको छ?') },
    { id: 'secret' as QuestionId, ask: x('Did they ask you to lock, hide or delete the chat, or to tell nobody?', 'च्याट लक गर्न, लुकाउन, मेट्न वा कसैलाई नभन्न उनले भनेका हुन्?') },
    { id: 'meet' as QuestionId, ask: x('Do they want to meet you alone, or without anyone knowing?', 'उनी तपाईंलाई एक्लै, वा कसैलाई थाहा नदिई भेट्न चाहन्छन्?') },
    { id: 'power' as QuestionId, ask: x('Do they have power over you, like a teacher, coach, relative or boss?', 'शिक्षक, कोच, नातेदार वा हाकिमजस्तै तपाईंमाथि उनको अधिकार चल्छ?') },
  ],
  why: {
    threat: x('A threat means it stopped being a choice.', 'धम्की आएपछि त्यो छनोट रहँदैन।'),
    stops: x('They do not stop when you say no.', '"हुँदैन" भन्दा उनी रोकिँदैनन्।'),
    push: x('You say yes out of fear or guilt.', 'डर वा दोषी भावनाले "हुन्छ" भन्नुपरेको छ।'),
    photo: x('There is talk of sex or private photos.', 'यौन वा निजी फोटोको कुरा भएको छ।'),
    secret: x('The secret was their idea, not yours.', 'लुकाउने कुरा तपाईंको होइन, उनको थियो।'),
    meet: x('They want to be alone with you without anyone knowing.', 'कसैलाई थाहा नदिई तपाईंसँग एक्लै हुन चाहन्छन्।'),
    power: x('They have power over you, which makes it hard to say no.', 'तपाईंमाथि उनको अधिकार चल्छ, त्यसैले "हुँदैन" भन्न गाह्रो हुन्छ।'),
    adult: x('You are under 18 and they are not.', 'तपाईं १८ मुनि हुनुहुन्छ, उनी होइनन्।'),
    older: x('They are several years older than you.', 'उनी तपाईंभन्दा धेरै वर्ष जेठा छन्।'),
    unknown: x('You do not know how old they really are.', 'उनको साँचो उमेर तपाईंलाई थाहा छैन।'),
  } satisfies Record<Heavy, Text>,
  results: {
    now: {
      title: x('Please do not handle this alone', 'यो एक्लै नसम्हाल्नुहोस्'),
      body: x('It is not your fault, even if you said yes at the start or sent something. Threats get weaker once someone else knows.', 'सुरुमा "हुन्छ" भनेको वा केही पठाएको भए पनि यो तपाईंको गल्ती होइन। अरू कसैलाई थाहा भएपछि धम्की कमजोर हुन्छ।'),
      steps: [x('Do not pay and do not send anything more.', 'पैसा नदिनुहोस्, अरू केही नपठाउनुहोस्।'), x('Keep the chat. Take a screenshot before it disappears.', 'च्याट राख्नुहोस्। हराउनुअघि स्क्रिनसट लिनुहोस्।'), x('Tell one adult today, or call.', 'आजै एक जना ठूलो मानिसलाई भन्नुहोस्, वा फोन गर्नुहोस्।')],
    },
    age: {
      title: x('Your yes does not make this okay for them', 'तपाईंको "हुन्छ" ले उनको काम ठीक हुँदैन'),
      body: x('Someone older is responsible for stopping, whatever you said or felt. You are not in trouble, and you can change your mind at any time.', 'तपाईंले जे भने वा जे महसुस गरे पनि, रोकिने जिम्मा जेठो मानिसको हो। तपाईंले गल्ती गर्नुभएको होइन, र जहिले पनि मन फेर्न सक्नुहुन्छ।'),
      steps: [x('Do not send photos and do not meet alone.', 'फोटो नपठाउनुहोस् र एक्लै नभेट्नुहोस्।'), x('Keep the chat, even if you were asked to delete it.', 'मेट्न भनिए पनि च्याट राख्नुहोस्।'), x('Tell one adult who will listen first.', 'पहिले सुन्ने एक जना ठूलो मानिसलाई भन्नुहोस्।')],
    },
    forced: {
      title: x('A yes under pressure is not a real yes', 'दबाबमा भनेको "हुन्छ" साँचो "हुन्छ" होइन'),
      body: x('If no is not accepted, you never had a free choice. That is about how they act, not about you.', '"हुँदैन" नमानिने ठाउँमा छनोट नै थिएन। यो उनको व्यवहारको कुरा हो, तपाईंको होइन।'),
      steps: [x('Say no once. You do not have to explain it.', 'एकपटक "हुँदैन" भन्नुहोस्। कारण दिनुपर्दैन।'), x('See what they do. Anger or guilt is your answer.', 'उनी के गर्छन् हेर्नुहोस्। रिसाए वा दोषी बनाए उत्तर त्यही हो।'), x('Talk to someone who is not part of it.', 'यसमा नपरेको कसैसँग कुरा गर्नुहोस्।')],
    },
    care: {
      title: x('Slow this down', 'यसलाई अलि बिस्तारै लैजानुहोस्'),
      body: x('Something here deserves a second look. That does not mean the person is bad.', 'यहाँ फेरि सोच्नुपर्ने कुरा छ। यसको अर्थ मानिस नराम्रो हो भन्ने होइन।'),
      steps: [x('Do not send anything you could not take back.', 'फिर्ता लिन नसकिने कुरा नपठाउनुहोस्।'), x('Tell one friend or adult that you are talking to this person.', 'यो मानिससँग कुरा हुन्छ भनेर एक जना साथी वा ठूलो मानिसलाई भन्नुहोस्।'), x('Say no to something small and see how they take it.', 'सानो कुरामा "हुँदैन" भन्नुहोस् र कस्तो मान्छन् हेर्नुहोस्।')],
    },
    fine: {
      title: x('Nothing in your answers stands out', 'तपाईंको उत्तरमा खट्किने कुरा छैन'),
      body: x('Wanting privacy is normal, and a locked chat is not a problem by itself. If your feeling changes, trust it and come back.', 'गोपनीयता चाहनु सामान्य हो, र लक गरिएको च्याट आफैँमा समस्या होइन। मनमा खट्किए त्यसलाई मान्नुहोस् र फेरि आउनुहोस्।'),
      steps: [],
    },
  } satisfies Record<Outcome, { title: Text; body: Text; steps: Text[] }>,
  because: x('Why', 'किन'),
  photoNote: x('Private photos are risky even between two people who both want them. Once sent, neither of you controls them, and Nepali law treats sexual pictures of anyone under 18 as a crime to share or keep.', 'दुवैले चाहे पनि निजी फोटो जोखिम हो। पठाएपछि दुवैको हातमा रहँदैन, र १८ मुनिको यौनजन्य फोटो राख्नु वा फैलाउनु नेपालको कानुनमा अपराध मानिन्छ।'),
  note: x('This is a guide from your own answers, not a judgement and not legal advice.', 'यो तपाईंकै उत्तरबाट आएको मार्गदर्शन हो, फैसला वा कानुनी सल्लाह होइन।'),
  but: x('But we both said yes', 'तर हामी दुवैले "हुन्छ" भनेका हौँ'),
  faq: [
    { q: x('I agreed. Is it my fault?', 'मैले मानेको हुँ। मेरो गल्ती हो?'), a: x('No. People who groom work hard to get a yes: praise first, then small favours, then a secret. Many who were groomed believed it was a real relationship. You can stop at any point, also after months.', 'होइन। फसाउने मानिसले "हुन्छ" भनाउनै मेहनत गर्छन्: पहिले प्रशंसा, अनि साना कुरा, अनि गोप्यता। फसेका धेरैले त्यसलाई साँचो सम्बन्ध ठानेका थिए। महिनौँपछि पनि जुनसुकै बेला रोक्न सकिन्छ।') },
    { q: x('We are the same age and we like each other', 'हामी एउटै उमेरका हौँ र मन पराउँछौँ'), a: x('Liking someone your age is normal, and Sajag does not treat it as danger. What it looks for is pressure, threats and secrets that one side demands.', 'आफ्नै उमेरको मानिस मन पराउनु सामान्य हो, र सजगले त्यसलाई खतरा मान्दैन। सजगले दबाब, धम्की र एउटा पक्षले थोपरेको गोप्यता हेर्छ।') },
    { q: x('What does the law say?', 'कानुनले के भन्छ?'), a: x('In Nepal, agreement from anyone under 18 does not count as legal consent, and sex with a girl under 18 is treated as rape even if she agreed. A softer rule for teenagers close in age was being drafted in November 2026 and was not law then. The law may have changed since.', 'नेपालमा १८ मुनिको सहमति कानुनी सहमति मानिँदैन, र १८ मुनिकी बालिकासँगको यौन सम्पर्क उनी सहमत भए पनि बलात्कार मानिन्छ। नजिकको उमेरका किशोरकिशोरीका लागि नरम नियमको मस्यौदा २०२६ नोभेम्बरमा बन्दै थियो, त्यति बेला कानुन बनेको थिएन। त्यसपछि कानुन फेरिएको हुन सक्छ।'),
      links: [['Global Child Exploitation Policy: Nepal', 'https://globalchildexploitationpolicy.org/legal-summaries/nepal'], ['Kathmandu Post, 17 Nov 2026', 'https://kathmandupost.com/national/2026/11/17/advocates-seek-sweeping-changes-to-nepal-s-sexual-violence-laws']] as [string, string][] },
  ],
  tell: x('Write a message to an adult for me', 'ठूलो मानिसलाई पठाउने सन्देश लेखिदिनुहोस्'),
  parent: x('I am a parent', 'म अभिभावक हुँ'),
});

/** One tap for help, with nothing explained. */
export const SIGNAL = tidy({
  title: x('Ask for help without explaining', 'कारण नभनी सहयोग माग्नुहोस्'),
  body: x('They see that you asked, and nothing about any chat.', 'तपाईंले सहयोग माग्नुभयो भन्ने मात्र देखिन्छ, च्याटबारे केही देखिँदैन।'),
  open: x('Ask for help', 'सहयोग माग्नुहोस्'),
  who: x('Who should know?', 'कसलाई भन्ने?'),
  talk: x('I want to talk today', 'आज कुरा गर्न मन छ'),
  now: x('I need help now', 'अहिले नै सहयोग चाहियो'),
  sent: x('{name} has been asked. When it is read, you will see it under My safety.', '{name} लाई खबर गयो। पढेपछि "मेरो सुरक्षा" मा देखिन्छ।'),
  other: x('Not safe to tell them? Call the child helpline.', 'उहाँलाई भन्न सुरक्षित छैन? बाल हेल्पलाइनमा फोन गर्नुहोस्।'),
  close: x('Close', 'बन्द'),
  // What the adult sees
  alertNow: x('{name} is asking for help now', '{name} ले अहिले नै सहयोग मागेको छ'),
  alertTalk: x('{name} wants to talk to you today', '{name} आज तपाईंसँग कुरा गर्न चाहन्छ'),
  steps: [
    x('Go to {name}, or call. Say: "Thank you for telling me. You are not in trouble."', '{name} कहाँ जानुहोस् वा फोन गर्नुहोस्। भन्नुहोस्: "भनेकोमा धन्यवाद। म रिसाउँदिनँ।"'),
    x('Do not ask to see the phone. Ask what would help.', 'फोन देखाऊ नभन्नुहोस्। के गर्दा सजिलो हुन्छ सोध्नुहोस्।'),
    x('Listen to the end before you decide anything.', 'केही निर्णय गर्नुअघि अन्तिमसम्म सुन्नुहोस्।'),
  ],
  noReason: x('No reason was given, and Sajag does not know one. It was hard to press this button.', 'कारण दिइएको छैन, र सजगलाई पनि थाहा छैन। यो बटन थिच्न सजिलो थिएन।'),
  mine: x('You asked {name} for help', 'तपाईंले {name} सँग सहयोग माग्नुभयो'),
});

/** The lock on a chat in our own messenger. */
export const LOCK = tidy({
  lock: x('Lock this chat', 'यो च्याट लक गर्नुहोस्'),
  unlock: x('Remove the lock', 'लक हटाउनुहोस्'),
  body: x('Anyone who picks up your phone sees only “Locked chat”: no name and no words.', 'फोन जसले उठाए पनि “लक गरिएको च्याट” मात्र देख्छ: नाम वा शब्द देखिँदैन।'),
  still: x('Sajag keeps checking it on its own. If it turns dangerous, {name} gets the same alert as always, without the words.', 'सजगले आफैँ जाँचिरहन्छ। खतरनाक भए {name} लाई सधैँजस्तै सूचना जान्छ, शब्द भने जाँदैन।'),
  stillNone: x('Sajag keeps checking it on its own, and warns you when you open it.', 'सजगले आफैँ जाँचिरहन्छ, र खोल्दा तपाईंलाई चेतावनी दिन्छ।'),
  choose: x('Choose a code of 4 to 8 numbers', '४ देखि ८ अङ्कको कोड छान्नुहोस्'),
  code: x('Your code', 'तपाईंको कोड'),
  open: x('Open', 'खोल्नुहोस्'),
  chat: x('Locked chat', 'लक गरिएको च्याट'),
  tap: x('Tap and type your code', 'थिचेर कोड लेख्नुहोस्'),
  title: x('This chat is locked', 'यो च्याट लक गरिएको छ'),
  shut: x('Close locked chats', 'लक गरिएका च्याट बन्द गर्नुहोस्'),
  forgot: x('I forgot the code', 'कोड बिर्सेँ'),
  forgotBody: x('The code will end on {date}. Nobody can open the chat before that, and messages from today are deleted by then. If you remember it earlier, type it here.', 'कोड {date} मा हट्छ। त्यसअघि कसैले खोल्न सक्दैन, र आजका सन्देश त्यतिन्जेल मेटिन्छन्। पहिल्यै सम्झिए यहीँ लेख्नुहोस्।'),
  cancel: x('Cancel', 'रद्द'),
});

type Case = { id: string; name: Text; means: Text; first: Text; then: Text[]; avoid: Text };
/** For a parent who cannot see the chat. */
export const LOCKED = tidy({
  title: x('When you cannot see the chat', 'च्याट देख्न नसक्दा'),
  shortBody: x('Locked, hidden or disappearing. What to do without opening it.', 'लक, लुकाइएको वा हराउने। नखोली के गर्ने।'),
  intro: x('A lock is usually about privacy, not danger. You can still notice when something is wrong, and make it easy for your child to tell you.', 'लक प्रायः गोपनीयताका लागि हुन्छ, खतराका लागि होइन। तैपनि केही बिग्रिएको याद गर्न सकिन्छ, र बच्चालाई भन्न सजिलो बनाउन सकिन्छ।'),
  what: x('What is happening?', 'के भइरहेको छ?'),
  means: x('What it can mean', 'यसको अर्थ'),
  first: x('Say this first', 'पहिले यो भन्नुहोस्'),
  then: x('Then', 'अनि'),
  avoid: x('Do not', 'यो नगर्नुहोस्'),
  cases: [
    { id: 'locked', name: x('A chat is locked or hidden', 'च्याट लक वा लुकाइएको छ'),
      means: x('WhatsApp can lock a chat behind a separate code and hide it from the list. Teenagers use this for crushes, jokes and friends in trouble. It matters when someone else told them to do it.', 'WhatsApp मा छुट्टै कोडले च्याट लक गरेर सूचीबाट लुकाउन मिल्छ। किशोरकिशोरीले मन परेको मानिस, ठट्टा वा साथीको समस्याका लागि यो चलाउँछन्। अरू कसैले गर्न लगाएको हो भने चाहिँ ध्यान दिनुपर्छ।'),
      first: x('"You can have private chats. I only want to know one thing: did somebody ask you to hide this one?"', '"निजी च्याट राख्न पाउँछौ। एउटै कुरा सोध्छु: यो लुकाउन कसैले भनेको हो?"'),
      then: [x('Show them "Check without showing the chat". The answers stay with them.', '"च्याट नदेखाई जाँच्नुहोस्" देखाइदिनुहोस्। उत्तर उनीसँगै रहन्छ।'), x('Agree what would make them tell you: a threat, a photo, or a plan to meet.', 'कस्तो बेला भन्ने मिलेर तय गर्नुहोस्: धम्की, फोटो वा भेट्ने योजना।')],
      avoid: x('Guess the code or look while they sleep. They will move to a place you know nothing about.', 'कोड अनुमान गर्ने वा निदाएको बेला हेर्ने। उनी तपाईंलाई थाहै नहुने ठाउँमा सर्छन्।') },
    { id: 'gone', name: x('Messages disappear', 'सन्देश आफैँ हराउँछन्'),
      means: x('Disappearing messages are a normal setting in many apps. They also remove the proof if somebody threatens your child.', 'सन्देश आफैँ हराउने सेटिङ धेरै एपमा सामान्य हो। तर कसैले धम्क्याए प्रमाण पनि हराउँछ।'),
      first: x('"If anyone ever scares you in a chat, take a screenshot before it goes. You can show me later, or never."', '"च्याटमा कसैले डराउन खोज्यो भने हराउनुअघि स्क्रिनसट लेऊ। पछि देखाऊ, नदेखाए पनि हुन्छ।"'),
      then: [x('Practise it once together with "Keep proof".', '"प्रमाण राख्नुहोस्" मा एकपटक सँगै अभ्यास गर्नुहोस्।'), x('Ask who switched it on. If it was the other person, ask why.', 'कसले खुला गरेको सोध्नुहोस्। अर्को मानिसले हो भने किन, सोध्नुहोस्।')],
      avoid: x('Treat a missing message as proof of guilt.', 'सन्देश नहुनुलाई गल्तीको प्रमाण मान्ने।') },
    { id: 'refuse', name: x('My child will not show me', 'बच्चाले देखाउन मान्दैन'),
      means: x('Most often shame, or fear of losing the phone. In an Australian survey, children who told nobody said it did not bother them enough, they were embarrassed, or they feared blame.', 'प्रायः लाज, वा फोन खोसिने डर। अस्ट्रेलियाको एउटा सर्वेक्षणमा कसैलाई नभनेका बच्चाले खासै नलागेको, लाज लागेको वा दोष लाग्ने डर भएको बताएका थिए।'),
      first: x('"You do not have to show me. I will not take the phone. Is there one thing you want me to know?"', '"देखाउनै पर्दैन। फोन पनि खोस्दिनँ। मलाई भन्न मन लागेको एउटा कुरा छ?"'),
      then: [x('Offer another adult they like: an aunt, a brother, a teacher.', 'उनलाई मन पर्ने अर्को मानिस सुझाउनुहोस्: फुपू, दाइ, शिक्षक।'), x('Set up "Ask for help" in the child portal, which sends no reason.', 'बच्चाको पोर्टलको "सहयोग माग्नुहोस्" देखाइदिनुहोस्। त्यसमा कारण जाँदैन।')],
      avoid: x('Take the phone away. It cuts them off from help and teaches them to hide better.', 'फोन खोस्ने। त्यसले सहयोगबाट टाढा पुर्‍याउँछ र अझ राम्ररी लुकाउन सिकाउँछ।') },
    { id: 'second', name: x('There is a second account or phone', 'अर्को खाता वा फोन रहेछ'),
      means: x('Many teenagers keep a second account for close friends. A phone or SIM card you did not buy is different: ask who gave it.', 'धेरै किशोरकिशोरी नजिकका साथीका लागि अर्को खाता राख्छन्। तपाईंले नकिनेको फोन वा सिम भने फरक कुरा हो: कसले दियो सोध्नुहोस्।'),
      first: x('"I saw there is another phone. I am not angry. Who gave it to you?"', '"अर्को फोन देखेँ। रिसाएको छैन। कसले दिएको?"'),
      then: [x('If someone gave it as a gift, treat that as a warning sign and call 1098 for advice.', 'कसैले उपहार दिएको हो भने चेतावनी संकेत मान्नुहोस् र १०९८ मा सल्लाह लिनुहोस्।'), x('Keep the phone switched on and unchanged. It may hold the proof.', 'फोन जस्ताको तस्तै राख्नुहोस्। प्रमाण त्यसैमा हुन सक्छ।')],
      avoid: x('Write to the person who gave it. They would be warned and delete everything.', 'दिने मानिसलाई लेख्ने। उसले थाहा पाएर सबै मेटाउँछ।') },
    { id: 'agreed', name: x('They say they both agreed', 'दुवै राजी थियौँ भन्छन्'),
      means: x('Children who are groomed often believe it is love, and defend the person. If the other person is an adult, a yes from your child does not make it all right, and Nepali law does not accept it either.', 'फसाइएका बच्चाले प्रायः त्यसलाई माया ठान्छन् र त्यो मानिसको बचाउ गर्छन्। अर्को मानिस वयस्क हो भने बच्चाको "हुन्छ" ले ठीक हुँदैन, नेपालको कानुनले पनि मान्दैन।'),
      first: x('"I believe you that it felt real. What happens when you tell them no?"', '"तिमीलाई साँचो लागेको कुरा म मान्छु। हुँदैन भन्दा के हुन्छ?"'),
      then: [x('Ask about age, secrets and photos, one at a time, over some days.', 'उमेर, गोप्य कुरा र फोटोबारे केही दिन लगाएर एक-एक गरी सोध्नुहोस्।'), x('If an adult is involved, call 1098 or the police on 100 before you confront anyone.', 'वयस्क मानिस छ भने कसैलाई सामना गर्नुअघि १०९८ वा प्रहरी १०० मा फोन गर्नुहोस्।')],
      avoid: x('Insult the person. Your child will feel they must choose, and may not choose you.', 'त्यो मानिसलाई गाली गर्ने। बच्चालाई एक जना रोज्नुपर्ने लाग्छ, र तपाईंलाई नरोज्न सक्छ।') },
  ] as Case[],
  signs: x('Signs you can notice without reading anything', 'केही नपढी याद गर्न सकिने संकेत'),
  signsHow: x('Tick what is new in the last few weeks. One of these alone can be ordinary teenage life.', 'पछिल्ला केही हप्तामा नयाँ देखिएको छान्नुहोस्। एउटा मात्र भए सामान्य किशोरावस्था पनि हुन सक्छ।'),
  list: [
    { id: 'harm', now: true, name: x('Talks about hurting themselves or having no way out', 'आफूलाई चोट पुर्‍याउने वा उपाय नभएको कुरा गर्छ') },
    { id: 'missing', now: true, name: x('Has been away from home or school without saying where', 'नभनी घर वा विद्यालयबाट हराउँछ') },
    { id: 'gifts', name: x('Has money, gifts or a phone they cannot explain', 'कहाँबाट आयो भन्न नसक्ने पैसा, उपहार वा फोन छ') },
    { id: 'older', name: x('Spends time with a much older friend', 'धेरै जेठो साथीसँग समय बिताउँछ') },
    { id: 'words', name: x('Uses sexual words that do not fit their age', 'उमेर नसुहाउने यौनका शब्द चलाउँछ') },
    { id: 'upset', name: x('Is upset or scared after using the phone', 'फोन चलाएपछि दुखी वा डराएको देखिन्छ') },
    { id: 'hides', name: x('Suddenly hides the screen or changes every password', 'अचानक स्क्रिन लुकाउँछ वा सबै पासवर्ड फेर्छ') },
    { id: 'alone', name: x('Has pulled away from friends and family', 'साथी र परिवारबाट टाढिएको छ') },
    { id: 'night', name: x('Is online much more, or late at night', 'पहिलेभन्दा धेरै वा राति अबेरसम्म अनलाइन हुन्छ') },
  ] as { id: string; now?: true; name: Text }[],
  results: {
    none: x('Nothing ticked. Keep talking about ordinary things, so that a hard one is easier to say.', 'केही छानिएको छैन। सामान्य कुरा गरिरहनुहोस्, ताकि गाह्रो कुरा भन्न सजिलो होस्।'),
    watch: x('One change can be ordinary. Ask an open question this week and listen.', 'एउटा परिवर्तन सामान्य हुन सक्छ। यो हप्ता खुला प्रश्न सोधेर सुन्नुहोस्।'),
    talk: x('Several changes together deserve a calm talk today. You do not need to see the chat first.', 'धेरै परिवर्तन एकैसाथ देखिए आजै शान्त भएर कुरा गर्नुहोस्। त्यसका लागि पहिले च्याट हेर्नुपर्दैन।'),
    now: x('Do not wait for proof. Stay with your child and call for advice now.', 'प्रमाण नकुर्नुहोस्। बच्चाको साथमा बस्नुहोस् र अहिले नै सल्लाह लिनुहोस्।'),
  },
  signsFrom: x('Based on the signs listed by the NSPCC, a British child protection charity.', 'बेलायती बाल संरक्षण संस्था NSPCC ले बताएका संकेतमा आधारित।'),
  sees: x('What Sajag can and cannot see', 'सजगले के देख्छ, के देख्दैन'),
  rows: [
    [x('A locked chat in Sajag\'s own messenger', 'सजगकै मेसेन्जरको लक गरिएको च्याट'), x('Still checked. You get the alert, without the words.', 'जाँच चलिरहन्छ। शब्दबिनाको सूचना आउँछ।')],
    [x('A locked WhatsApp chat on a phone', 'फोनको WhatsApp मा लक गरिएको च्याट'), x('Not seen, by us or any website. Your child can use the private check.', 'हामीले वा कुनै वेबसाइटले देख्दैन। बच्चाले निजी जाँच चलाउन सक्छ।')],
    [x('WhatsApp or Messenger on a computer with the background guard', 'पृष्ठभूमि सुरक्षा भएको कम्प्युटरको WhatsApp वा Messenger'), x('Only the chat that is open on the screen, and only its owner is warned.', 'स्क्रिनमा खुलेको च्याट मात्र, र त्यसको मालिकलाई मात्र चेतावनी जान्छ।')],
    [x('Messages that already disappeared', 'हराइसकेका सन्देश'), x('Gone for us too. A screenshot taken in time can be checked.', 'हामीले पनि देख्दैनौँ। समयमै लिएको स्क्रिनसट जाँच्न सकिन्छ।')],
  ] as [Text, Text][],
});

/** The problem, the likely outcomes, and how this differs from what the big apps already do. */
export const WHY = tidy({
  title: x('Why Sajag', 'किन सजग'),
  statement: x('The most dangerous chat is the one nobody else can see.', 'सबैभन्दा खतरनाक च्याट अरू कसैले देख्न नसक्ने च्याट हो।'),
  problem: [
    x('In Nepal, reported cyber abuse of children rose from 176 to 706 cases in three years. The first messages are kind. The harm comes later, and it is hidden: in a locked chat, behind a promise, by a child who believes they agreed.', 'नेपालमा बालबालिकामाथिको साइबर दुर्व्यवहारका उजुरी तीन वर्षमा १७६ बाट ७०६ पुगे। सुरुका सन्देश मीठा हुन्छन्। हानि पछि हुन्छ, र लुकेको हुन्छ: लक गरिएको च्याटमा, वाचाको पछाडि, आफू राजी भएँ भन्ठानेको बच्चासँग।'),
    x('Today a parent can read everything and lose the child\'s trust, or read nothing and find out last. Sajag is a third way: the danger is told, the chat is not.', 'आज अभिभावकसँग दुई बाटो छन्: सबै पढेर विश्वास गुमाउने, वा केही नपढी सबैभन्दा पछि थाहा पाउने। सजग तेस्रो बाटो हो: खतरा भनिन्छ, च्याट देखाइँदैन।'),
  ],
  facts: [
    [x('176 to 706', '१७६ बाट ७०६'), x('child cyber abuse cases at Nepal Police, from 2022/23 to June 2025', 'नेपाल प्रहरीमा बालबालिकाविरुद्धका साइबर घटना, २०२२/२३ देखि जुन २०२५ सम्म'), 'Kathmandu Post', 'https://kathmandupost.com/national/2025/06/28/cyber-abuse-cases-targeting-children-jump-from-176-to-706-in-three-years'],
    [x('85%', '८५%'), x('of 900 Nepali parents had never talked about online abuse with their child', '९०० नेपाली अभिभावकले बच्चासँग अनलाइन दुर्व्यवहारको कुरा कहिल्यै गरेका थिएनन्'), 'Kathmandu Post', 'https://kathmandupost.com/national/2025/07/06/nepali-parents-lag-behind-in-online-safety-conversation'],
    [x('1 in 5', '५ मध्ये १'), x('young people with an online sexual interaction told nobody (United States)', 'अनलाइनमा यौनजन्य कुरा भोगेका किशोरकिशोरीले कसैलाई भनेनन् (अमेरिका)'), 'Thorn, 2025', 'https://www.thorn.org/research/library/2025-youth-perspectives-on-online-safety'],
  ] as [Text, Text, string, string][],
  outcomes: x('What if we cannot see the chat?', 'च्याट नै देखिएन भने?'),
  outcomesBody: x('We do not break locks. No website can, and a tool that did would be spyware. Sajag is built to help without the chat.', 'हामी लक तोड्दैनौँ। कुनै वेबसाइटले सक्दैन, र त्यसो गर्ने साधन जासुसी एप हो। सजग च्याटबिनै सघाउने गरी बनेको छ।'),
  cases: [
    { q: x('The chat is locked or hidden in WhatsApp', 'WhatsApp मा च्याट लक वा लुकाइएको छ'), a: x('The child can still get an answer in a few taps, without showing or saving anything. The parent gets signs to notice and words to start with.', 'केही नदेखाई, केही नराखी, बच्चाले केही थिचाइमै जवाफ पाउँछ। अभिभावकले याद गर्ने संकेत र कुरा सुरु गर्ने शब्द पाउँछन्।'), to: 'private' },
    { q: x('The child locks a chat in our own messenger', 'हाम्रै मेसेन्जरमा च्याट लक गरियो'), a: x('The lock hides the name and the words from anyone holding the phone. The check goes on behind it, and an alert still goes out without the words. Our tests cover this.', 'लकले फोन समात्नेबाट नाम र शब्द लुकाउँछ। पछाडि जाँच चलिरहन्छ, र शब्दबिनाको सूचना जान्छ। यो हाम्रा परीक्षणमा जाँचिएको छ।'), to: 'demo' },
    { q: x('Both people say yes', 'दुवैले "हुन्छ" भने'), a: x('A yes never lowers a warning, because grooming works by getting one. The private check asks about age, pressure and secrets. Two people of the same age who like each other are not treated as danger.', '"हुन्छ" ले चेतावनी घटाउँदैन, किनभने फसाउने तरिका नै "हुन्छ" भनाउनु हो। निजी जाँचले उमेर, दबाब र गोप्यताबारे सोध्छ। एउटै उमेरका दुई जनाले मन पराउनुलाई खतरा मानिँदैन।'), to: 'private' },
    { q: x('The child refuses to give access', 'बच्चाले पहुँच दिँदैन'), a: x('Then nothing is read. The child keeps a button that asks one adult for help without a reason, and every tool works without an account.', 'त्यसो भए केही पढिँदैन। कारण नभनी एक जना ठूलो मानिससँग सहयोग माग्ने बटन बच्चासँग रहन्छ, र सबै साधन खाताबिनै चल्छन्।'), to: 'locked' },
    { q: x('The messages disappear', 'सन्देश हराउँछन्'), a: x('"Keep proof" puts screenshots, links and dates in one file while they are still there.', '"प्रमाण राख्नुहोस्" ले सन्देश हराउनुअघि नै स्क्रिनसट, लिङ्क र मिति एउटै फाइलमा राख्छ।'), to: 'evidence' },
    { q: x('The danger is at home', 'खतरा घरभित्रै छ'), a: x('A chat with the parent who runs the account never alerts that parent. The help page works without an account, and shows the child helpline.', 'खाता चलाउने अभिभावकसँगको च्याटले तिनै अभिभावकलाई सूचना पठाउँदैन। सहयोग पृष्ठ खाताबिनै चल्छ र बाल हेल्पलाइन देखाउँछ।'), to: 'help' },
  ] as { q: Text; a: Text; to: string }[],
  differs: x('Do the big apps not do this already?', 'ठूला एपले यो पहिल्यै गर्दैनन् र?'),
  differsBody: x('They do part of it, each inside its own app. This is what they published by December 2026.', 'केही गर्छन्, आ-आफ्नो एपभित्र मात्र। डिसेम्बर २०२६ सम्म उनीहरूले सार्वजनिक गरेको यति हो।'),
  does: x('Does', 'गर्छ'), stops: x('Leaves open', 'बाँकी रहन्छ'),
  others: [
    { name: 'WhatsApp', does: x('Accounts for pre-teens where a parent decides who can write. Messages stay encrypted.', 'साना किशोरकिशोरीको खातामा कसले लेख्न पाउने अभिभावकले तय गर्छन्। सन्देश इन्क्रिप्टेड नै रहन्छ।'), stops: x('An approved contact who turns harmful, and any older teenager.', 'अनुमति पाएको मानिस नै हानिकारक भए, र ठूला किशोरकिशोरी।'), url: 'https://blog.whatsapp.com/introducing-parent-managed-accounts-on-whatsapp' },
    { name: 'Instagram', does: x('Parents see who a teenager messaged in the last week, not the words. Alerts for repeated searches about suicide.', 'किशोरकिशोरीले हप्ताभर कसलाई लेखे अभिभावकले देख्छन्, शब्द देख्दैनन्। आत्महत्याबारे बारम्बार खोजे सूचना जान्छ।'), stops: x('A name in a list does not say what that person is doing.', 'सूचीको नामले त्यो मानिसले के गर्दैछ भन्दैन।'), url: 'https://about.fb.com/news/2024/09/instagram-teen-accounts/' },
    { name: 'Apple', does: x('Blurs nude pictures on the device and warns the child.', 'नग्न फोटो फोनमै धमिलो पारेर बच्चालाई सचेत गराउँछ।'), stops: x('The weeks of words that come before the picture.', 'फोटोअघिका हप्तौँका कुराकानी।'), url: 'https://support.apple.com/en-us/105069' },
    { name: 'Bark', does: x('Reads a child\'s messages in many apps and alerts the parent.', 'धेरै एपका सन्देश पढेर अभिभावकलाई सूचना दिन्छ।'), stops: x('The child is watched. By its own guide, a child can switch disappearing messages back on.', 'बच्चा निगरानीमा रहन्छ। उसकै गाइडअनुसार हराउने सन्देश बच्चाले फेरि खुला गर्न सक्छ।'), url: 'https://www.bark.us/blog/whatsapp-safe/' },
  ] as { name: string; does: Text; stops: Text; url: string }[],
  unique: x('What only Sajag puts together', 'सजगले मात्र जोडेको कुरा'),
  uniqueNote: x('Among the four services above, as far as we could find.', 'माथिका चार सेवामध्ये, हामीले भेटेसम्म।'),
  points: [
    x('It helps when it cannot see the chat.', 'च्याट नदेखे पनि सघाउँछ।'),
    x('A lock keeps people out, not the safety check.', 'लकले मानिसलाई रोक्छ, सुरक्षा जाँचलाई होइन।'),
    x('The child is warned first, and sees every alert that goes out.', 'पहिले बच्चालाई भनिन्छ, र पठाइएका सबै सूचना उसले देख्छ।'),
    x('It reads the whole pattern, in Nepali, Roman Nepali and English, on the device.', 'पूरै ढाँचा हेर्छ, नेपाली, रोमन नेपाली र अङ्ग्रेजीमा, यही फोनमै।'),
    x('It shows how often it is wrong.', 'आफू कति पटक गलत हुन्छ, देखाउँछ।'),
  ],
  open: x('Open', 'खोल्नुहोस्'),
});
