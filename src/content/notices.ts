import type { Stage } from '../engine/pattern';
import type { SignId, Text } from '../engine/types';
import type { Band } from './family';
import { tidy } from '../i18n/tidy';

const x = (en: string, ne: string): Text => ({ en, ne });

export const NOTICES = tidy({
  title: x('Notices', 'सूचनापाटी'),
  open: x('Notices, {n} new', 'सूचनापाटी, {n} नयाँ'),
  none: x('Nothing here yet.', 'अहिले केही छैन।'),
  close: x('Close', 'बन्द गर्नुहोस्'),
  ask: x('Any suspicious chats today?', 'आज कुनै शंकास्पद च्याट?'),
  safety: x('We are here for safety.', 'हामी सुरक्षाका लागि यहाँ छौँ।'),
  today: {
    parent0: x('Nothing stood out in the chats today. A good evening to ask how the day was.', 'आजका च्याटमा केही खट्किएन। दिन कस्तो रह्यो भनेर सोध्ने राम्रो साँझ।'),
    parent1: x('One chat today had warning signs. Open Home to see what to do.', 'आज एउटा च्याटमा चेतावनी संकेत थियो। के गर्ने हेर्न गृहपृष्ठ खोल्नुहोस्।'),
    parentN: x('{n} chats today had warning signs. Open Home to see what to do.', 'आज {n} वटा च्याटमा चेतावनी संकेत थियो। के गर्ने हेर्न गृहपृष्ठ खोल्नुहोस्।'),
    child0: x('We noticed nothing. If something felt wrong to you, that counts more than our check.', 'हामीले केही देखेनौँ। तपाईंलाई केही ठीक लागेन भने त्यो हाम्रो जाँचभन्दा ठूलो कुरा हो।'),
    childN: x('Something looked worrying today. You do not have to handle it alone.', 'आज केही चिन्ताजनक देखियो। तपाईंले एक्लै सम्हाल्नुपर्दैन।'),
  },
  yes: x('You can still say no', 'अझै पनि हुँदैन भन्न सकिन्छ'),
  yesBody: {
    sexual: x('You said yes to a private photo or something sexual. A yes can be taken back at any moment, even after you sent something. Nobody was told.', 'तपाईंले निजी फोटो वा यौनसम्बन्धी कुरामा हुन्छ भन्नुभयो। पठाइसकेपछि पनि जुनसुकै बेला "हुँदैन" भन्न सकिन्छ। कसैलाई भनिएको छैन।'),
    meeting: x('You agreed to meet someone alone. You can cancel without a reason, or bring an adult to a public place. Nobody was told.', 'तपाईंले कसैलाई एक्लै भेट्ने कुरा मान्नुभयो। कारण नदिई रद्द गर्न सकिन्छ, वा ठूलो मानिस लिएर खुला ठाउँमा जान सकिन्छ। कसैलाई भनिएको छैन।'),
    money_codes: x('You agreed to send money or a code. Wait one day and ask someone first. Nobody was told.', 'तपाईंले पैसा वा कोड पठाउने कुरा मान्नुभयो। एक दिन पर्खेर पहिले कसैलाई सोध्नुहोस्। कसैलाई भनिएको छैन।'),
    other: x('You agreed to keep a secret or to move where nobody can see. A promise like that does not have to be kept. Nobody was told.', 'तपाईंले कुरा लुकाउने वा कसैले नदेख्ने ठाउँमा जाने कुरा मान्नुभयो। यस्तो वाचा निभाउनुपर्दैन। कसैलाई भनिएको छैन।'),
  } satisfies Partial<Record<SignId | 'other', Text>>,
  yesHow: x('How to take it back', 'कसरी फिर्ता लिने'),
  word: x('A family word came up', 'परिवारको शब्द आयो'),
  wordBody: x('It was in one of {name}\'s chats with someone outside the family. It may be harmless. Ask, and do not accuse.', '{name} को परिवारबाहिरको एउटा च्याटमा आएको हो। सामान्य कुरा पनि हुन सक्छ। सोध्नुहोस्, दोष नदिनुहोस्।'),
  wordMine: x('One of your family\'s words came up in a chat. Think twice before you share where you live or study. Your guardians were told that it came up, not what was written.', 'एउटा च्याटमा परिवारले राखेको शब्द आयो। कहाँ बस्नुहुन्छ वा पढ्नुहुन्छ भन्नुअघि दुईपटक सोच्नुहोस्। शब्द आयो भन्ने अभिभावकलाई भनिएको छ, के लेखियो भन्ने होइन।'),
  signin: x('New sign-in: {name}', 'नयाँ साइन इन: {name}'),
  signinBody: x('{device}. If nobody in the family did this, sign that device out in Settings.', '{device}। परिवारको कसैले गरेको होइन भने सेटिङबाट त्यो फोन साइन आउट गर्नुहोस्।'),
  unanswered: x('Nobody has opened an urgent alert about {name}', '{name} बारे गम्भीर सूचना कसैले खोलेको छैन'),
  unansweredBody: x('It has been waiting for more than ten minutes. Please open it now.', 'दस मिनेटभन्दा बढी भइसक्यो। कृपया अहिले खोल्नुहोस्।'),
  taken: x('{name} is looking after an alert', '{name} ले एउटा सूचना हेर्दै हुनुहुन्छ'),
  takenBody: x('You can still add a note or help.', 'तपाईंले पनि टिपोट थप्न वा सहयोग गर्न सक्नुहुन्छ।'),
  takenMine: x('Someone who cares about you has seen it and is helping.', 'तपाईंको ख्याल राख्ने मानिसले देखिसक्नुभयो र सहयोग गर्दै हुनुहुन्छ।'),
  sorted: x('{name} marked an alert as sorted out', '{name} ले एउटा सूचना समाधान भएको जनाउनुभयो'),
  aware: x('Good to know', 'थाहा पाइराखौँ'),
  fine: x('No, all fine', 'छैन, सबै ठीक'),
  something: x('Yes, something', 'छ, केही छ'),
  thanks: x('Good. We will ask again tomorrow.', 'राम्रो। भोलि फेरि सोध्नेछौँ।'),
  settings: x('Notices', 'सूचनापाटी'),
  daily: x('Ask me every evening', 'हरेक साँझ सोध्नुहोस्'),
  at: x('Time', 'समय'),
  browser: x('Show notices on this device too', 'यो फोनमा पनि सूचना देखाउनुहोस्'),
  browserBody: x('They appear while Sajag is open. They never show a name or a message.', 'सजग खुला हुँदा देखिन्छ। नाम वा सन्देश कहिल्यै देखाइँदैन।'),
  browserPush: x('They also arrive when Sajag is closed. They never show a name or a message.', 'सजग बन्द हुँदा पनि आउँछ। नाम वा सन्देश कहिल्यै देखाइँदैन।'),
  browserNo: x('This browser does not allow notices here. You still see them inside Sajag.', 'यो ब्राउजरले यहाँ सूचना देखाउन दिँदैन। सजगभित्र भने देखिन्छ।'),
  generic: x('There is something new to look at.', 'हेर्नुपर्ने नयाँ कुरा छ।'),
  oneToday: x('1 message today, nothing worrying', 'आज १ सन्देश, चिन्ताको कुरा छैन'),
  chatsToday: x('Messages today: {n}. Chats with warning signs: {s}', 'आज {n} सन्देश। चेतावनी संकेत भएका च्याट: {s}'),
  quietToday: x('{n} messages today, nothing worrying', 'आज {n} सन्देश, चिन्ताको कुरा छैन'),
  noneToday: x('No messages yet today', 'आज अहिलेसम्म सन्देश छैन'),
});

/** One a day, in order. Short, true for everyone, and never a scare story. */
export const AWARE: Record<Band | 'parent', Text[]> = tidy({
  child: [
    x('A good secret is a birthday surprise. A secret that makes your tummy feel bad is one to tell.', 'जन्मदिनको सरप्राइज राम्रो गोप्य कुरा हो। मन पोल्ने गोप्य कुरा चाहिँ भन्नुपर्छ।'),
    x('If someone online asks for a photo of you, show a grown-up first.', 'अनलाइनमा कसैले तिम्रो फोटो माग्यो भने पहिले ठूलो मानिसलाई देखाऊ।'),
    x('You can leave a chat at any time. It is not rude.', 'च्याट जुनसुकै बेला छोड्न सकिन्छ। त्यो नराम्रो बानी होइन।'),
    x('A game friend you never met is still a stranger.', 'कहिल्यै नभेटेको गेमको साथी अझै अपरिचित हो।'),
    x('A gift that must be paid back with a secret is not a gift.', 'गोप्य कुरा राखेर तिर्नुपर्ने उपहार, उपहार होइन।'),
  ],
  early: [
    x('Saying yes once does not mean yes tomorrow. You can change your mind at any point.', 'एकपटक हुन्छ भन्नुको अर्थ भोलि पनि हुन्छ होइन। जुनसुकै बेला मन फेर्न सकिन्छ।'),
    x('Someone who likes you will wait. Someone who hurries you wants something.', 'मन पराउने मानिसले पर्खन्छ। हतार गराउनेलाई केही चाहिएको हुन्छ।'),
    x('"You are so mature" often comes just before "don\'t tell anyone".', '"तिमी कति परिपक्व" पछि प्रायः "कसैलाई नभन" आउँछ।'),
    x('A sent photo cannot be called back. Asking someone under 18 for a private one is against the law, whatever was agreed.', 'पठाएको फोटो फर्काउन सकिँदैन। १८ मुनिकासँग निजी फोटो माग्नु कानुनविपरीत हो, जसले जे माने पनि।'),
    x('If they say your friends are jealous of you two, they may want you alone.', 'साथीहरू डाहा गर्छन् भन्ने मानिसले तपाईंलाई एक्लो बनाउन खोजेको हुन सक्छ।'),
    x('Blackmail stops working when one other person knows. Telling is the way out.', 'अर्को एक जनालाई थाहा भएपछि ब्ल्याकमेल चल्दैन। भन्नु नै निस्कने बाटो हो।'),
  ],
  late: [
    x('Real consent is free, informed and can be taken back. A yes under pressure is not a yes.', 'साँचो सहमति स्वतन्त्र हुन्छ र फिर्ता लिन सकिन्छ। दबाबमा दिएको हुन्छ, हुन्छ होइन।'),
    x('Under 18, the law protects you even if you agreed. You will not be the one in trouble for telling.', '१८ मुनि तपाईंले माने पनि कानुनले तपाईंलाई बचाउँछ। भन्दा दोष तपाईंलाई लाग्दैन।'),
    x('Before you meet: a live video call, a public place, and one person who knows where you are.', 'भेट्नुअघि: प्रत्यक्ष भिडियो कल, खुला ठाउँ, र कहाँ छु भनेर थाहा हुने एक जना।'),
    x('Checking your phone or location all the time is control, not love.', 'सधैँ फोन वा लोकेसन जाँच्नु नियन्त्रण हो, माया होइन।'),
    x('If a private photo is out, do not pay. Save the proof and tell someone today.', 'निजी फोटो बाहिरियो भने पैसा नदिनुहोस्। प्रमाण राखेर आजै कसैलाई भन्नुहोस्।'),
    x('A friend acting differently since a new contact? Ask them, just the two of you.', 'नयाँ मान्छे चिनेपछि साथी फरक भएको छ? दुई जना मात्र भएर सोध्नुहोस्।'),
  ],
  adult: [
    x('Nobody real needs the code from your phone. Not the bank, not a friend.', 'तपाईंको फोनमा आएको कोड साँचो मानिसलाई चाहिँदैन। न बैंकलाई, न साथीलाई।'),
    x('A yes can be taken back at any time, in any relationship.', 'जुनसुकै सम्बन्धमा, जुनसुकै बेला "हुन्छ" फिर्ता लिन सकिन्छ।'),
    x('When someone hurries you, wait a day. Real offers survive a day.', 'कसैले हतार गराए एक दिन पर्खनुहोस्। साँचो प्रस्ताव एक दिनमा हराउँदैन।'),
  ],
  parent: [
    x('Nobody can switch off a child\'s yes. What helps is that they know they can take it back and tell you.', 'बच्चाको "हुन्छ" कसैले रोक्न सक्दैन। फिर्ता लिन र तपाईंलाई भन्न सकिन्छ भन्ने थाहा हुनु नै सहयोग हो।'),
    x('Say it before you need it: "If something online goes wrong, you will not lose your phone for telling me."', 'चाहिनुअघि नै भन्नुहोस्: "अनलाइनमा केही बिग्रियो र मलाई भन्यौ भने फोन खोसिँदैन।"'),
    x('Most of it starts friendly. Ask who is new in their games and chats, with interest and not as a test.', 'प्रायः मिठो कुराबाट सुरु हुन्छ। गेम र च्याटमा नयाँ को छ, जाँचेझैँ होइन, चासोले सोध्नुहोस्।'),
    x('If they locked a chat, start with "you can keep it private, but not a danger".', 'च्याट लक गरेका छन् भने "निजी राख्न सक्छौ, खतरा चाहिँ नलुकाऊ" भनेर सुरु गर्नुहोस्।'),
    x('If a photo is already out, your first words matter most: "It is not your fault. We will fix it together."', 'फोटो बाहिरिसकेको छ भने पहिलो शब्द सबैभन्दा ठूलो हुन्छ: "तिम्रो गल्ती होइन। हामी मिलेर मिलाउँछौँ।"'),
    x('Pick one other adult your child may go to. Some things are easier to tell an aunt or a teacher.', 'बच्चाले भन्न मिल्ने अर्को एक जना ठूलो मानिस छान्नुहोस्। केही कुरा काकी वा शिक्षकलाई भन्न सजिलो हुन्छ।'),
    x('Under 18, consent to sexual contact or private photos does not count in Nepali law. The child is never the one to blame.', '१८ मुनि यौन सम्पर्क वा निजी फोटोमा दिएको सहमति नेपालको कानुनमा मान्य हुँदैन। दोष बच्चाको कहिल्यै होइन।'),
  ],
});

export const STAGE = tidy({
  title: x('How far this has gone', 'कुरा कहाँसम्म पुग्यो'),
  names: { trust: x('Gets close', 'नजिकिने'), secret: x('Makes it secret', 'गोप्य बनाउने'), demand: x('Asks for something', 'केही माग्ने'), threat: x('Threatens', 'धम्की दिने') } satisfies Record<Stage, Text>,
  early: x('An early sign', 'सुरुको संकेत'),
  first: x('It can be harmless. Notice what they ask for next.', 'सामान्य पनि हुन सक्छ। अब के माग्छन् ध्यान दिनुहोस्।'),
  link: x('The link in this message looks dangerous. Do not open it.', 'यो सन्देशको लिङ्क खतरनाक देखिन्छ। नखोल्नुहोस्।'),
  alike: x('Careful: this looks like {name}, whom you already know, but it is another account. Ask them in person or by phone first.', 'सावधान: यो तपाईंले चिनेको {name} जस्तै देखिन्छ, तर अर्कै खाता हो। पहिले भेटेर वा फोनमा सोध्नुहोस्।'),
  alikeChild: x('Careful: this looks like {name}, whom {child} already knows, but it is another account.', 'सावधान: यो {child} ले चिनेको {name} जस्तै देखिन्छ, तर अर्कै खाता हो।'),
});

export const SECURITY = tidy({
  title: x('Security', 'सुरक्षा'),
  part: x('Two-step sign-in, signed-in devices and copycat warnings are the security add-on.', 'दुई चरणको साइन इन, साइन इन भएका फोन र नक्कली सम्पर्कको चेतावनी सुरक्षा थपमा पर्छन्।'),
  add: x('Add security', 'सुरक्षा थप्नुहोस्'),
  two: x('Two-step sign-in', 'दुई चरणको साइन इन'),
  twoBody: x('After your password, you type six digits from an authenticator app such as Google Authenticator.', 'पासवर्डपछि Google Authenticator जस्तो एपको ६ अंक लेख्नुहुन्छ।'),
  start: x('Set it up', 'मिलाउनुहोस्'),
  key: x('1. In the app, choose "Enter a setup key" and type this key. Account: Sajag. Type: time-based.', '१. एपमा "Enter a setup key" छानेर यो कुञ्जी लेख्नुहोस्। खाता: Sajag। प्रकार: time-based।'),
  digits: x('2. Six digits from the app', '२. एपमा देखिएको ६ अंक'),
  digitsIn: x('Six digits from your authenticator app', 'अथेन्टिकेटर एपको ६ अंक'),
  digitsLost: x('Lost the phone with the app? Use "Forgot password" and your recovery code.', 'एप भएको फोन हरायो? "पासवर्ड बिर्सनुभयो" मा गएर रिकभरी कोड चलाउनुहोस्।'),
  turnOn: x('Turn on', 'खोल्नुहोस्'),
  isOn: x('Two-step sign-in is on.', 'दुई चरणको साइन इन खुला छ।'),
  turnOff: x('Turn off', 'बन्द गर्नुहोस्'),
  devices: x('Signed-in devices', 'साइन इन भएका फोन'),
  here: x('This device', 'यही फोन'),
  since: x('Signed in {day}', '{day} मा साइन इन'),
  out: x('Sign out', 'साइन आउट'),
  outAll: x('Sign out everywhere', 'सबैतिरबाट साइन आउट'),
  erase: x('Erase everything and start again', 'सबै मेटेर फेरि सुरु गर्नुहोस्'),
  eraseBody: x('This deletes every account, child, chat, alert and report that this copy of Sajag keeps for you. It cannot be undone.', 'सजगको यो प्रतिमा तपाईंका लागि राखिएका सबै खाता, बच्चा, च्याट, सूचना र रिपोर्ट मेटिन्छन्। फर्काउन सकिँदैन।'),
  eraseYes: x('Erase everything', 'सबै मेट्नुहोस्'),
  cancel: x('Cancel', 'रद्द'),
});
