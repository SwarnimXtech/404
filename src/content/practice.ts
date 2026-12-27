import { tidy } from '../i18n/tidy';
import type { SignId, Text } from '../engine/types';

export interface PracticeLine {
  from: 'them' | 'me';
  /** Written the way the chat would look, in Roman Nepali or English. */
  text: string;
  /** Shown under the line when the site is in English and the line is in Nepali. */
  translation?: string;
  sign?: SignId;
  note?: Text;
}
export interface Scenario {
  id: string;
  title: Text;
  setting: Text;
  lines: PracticeLine[];
  lesson: Text;
}

/** Five made-up chats. No AI is used here, so practice also works offline. */
export const SCENARIOS: Scenario[] = tidy([
  {
    id: 'new-friend',
    title: { en: 'A new friend from a game', ne: 'गेमबाट भेटिएको नयाँ साथी' },
    setting: { en: 'You met Aryan in a game last week. This is tonight.', ne: 'गत हप्ता गेममा आर्यनसँग चिनजान भयो। यो आज रातिको कुरा हो।' },
    lines: [
      { from: 'them', text: 'aja ko match ramailo bhayo', translation: 'That match was fun today' },
      { from: 'me', text: 'ho ni, bholi feri khelam', translation: "Yes, let's play again tomorrow" },
      { from: 'them', text: 'timi aru vanda dherai mature chau', translation: 'You are much more mature than the others', sign: 'flattery', note: { en: 'Praise about being mature. Kind on its own, but watch what comes next.', ne: '“परिपक्व छौ” भन्ने प्रशंसा। यो एक्लै राम्रो हो, तर त्यसपछि के आउँछ हेर्नुहोस्।' } },
      { from: 'them', text: 'yaha hoina, Telegram ma kura garam', translation: "Not here, let's talk on Telegram", sign: 'private_app', note: { en: 'A move away from the game chat, where others can see.', ne: 'अरूले देख्ने गेम च्याटबाट टाढा जान भनियो।' } },
      { from: 'them', text: 'ani hamro kura kasailai nabhana hai', translation: "And don't tell anyone about our chats", sign: 'secrecy', note: { en: 'A secret. With the two before it, this is a pattern.', ne: 'गोप्य राख्ने कुरा। अघिका दुईसँग मिलाउँदा यो एउटा ढाँचा हो।' } },
    ],
    lesson: { en: 'None of these lines is terrible alone. Three of them in ten minutes is a reason to slow down.', ne: 'यी कुनै पनि कुरा एक्लै डरलाग्दो छैन। दस मिनेटमै तीनवटा आउनु भने सचेत हुने कारण हो।' },
  },
  {
    id: 'picnic',
    title: { en: 'The picnic photos', ne: 'पिकनिकका फोटा' },
    setting: { en: 'Your classmate Riya writes after a class picnic.', ne: 'कक्षाको पिकनिकपछि सहपाठी रियाले लेख्छिन्।' },
    lines: [
      { from: 'them', text: 'hijo ko photo haru pathau na', translation: "Send me yesterday's photos" },
      { from: 'me', text: 'kun chai?', translation: 'Which ones?' },
      { from: 'them', text: 'group photo, class ko wall ma tasna', translation: 'The group photo, to put on the class wall' },
      { from: 'them', text: 'mam le pani maagnu bhako cha', translation: 'Ma\'am asked for it too' },
    ],
    lesson: { en: 'There is no warning sign here. A request for a photo is normal when the reason is clear and nobody asks you to hide it.', ne: 'यहाँ कुनै चेतावनी संकेत छैन। कारण स्पष्ट छ र लुकाउन भनिएको छैन भने फोटो माग्नु सामान्य हो।' },
  },
  {
    id: 'prize',
    title: { en: 'You have won a phone', ne: 'तपाईंलाई फोन पर्‍यो' },
    setting: { en: 'A page called "Mobile Offer Nepal" writes to you. The page is made up.', ne: '“Mobile Offer Nepal” नामको पेजले लेख्छ। यो पेज काल्पनिक हो।' },
    lines: [
      { from: 'them', text: 'Congratulations! You won a new phone in our lucky draw.', sign: 'money_codes', note: { en: 'You did not enter any draw.', ne: 'तपाईंले कुनै चिट्ठामा भाग लिनुभएको थिएन।' } },
      { from: 'me', text: 'really? how do I get it?' },
      { from: 'them', text: 'Just pay Rs 500 for delivery by eSewa.', sign: 'money_codes', note: { en: 'A fee before the prize. This is how the trick earns money.', ne: 'पुरस्कारअघि नै शुल्क। ठगीले पैसा कमाउने तरिका यही हो।' } },
      { from: 'them', text: 'Only 10 minutes left, hurry or it goes to someone else.', sign: 'pressure', note: { en: 'A countdown, so that you do not stop to check.', ne: 'सोच्न नपाओस् भनेर समय तोकियो।' } },
    ],
    lesson: { en: 'A prize, a fee and a clock together are almost always a scam. You lose nothing by waiting.', ne: 'पुरस्कार, शुल्क र हतार सँगै आए प्रायः ठगी नै हुन्छ। पर्खँदा तपाईंको केही गुम्दैन।' },
  },
  {
    id: 'relationship',
    title: { en: '"If you loved me"', ne: '“माया गर्थ्यौ भने”' },
    setting: { en: 'You have been together with Sam for two months.', ne: 'समसँग तपाईंको सम्बन्ध दुई महिनादेखि छ।' },
    lines: [
      { from: 'them', text: 'miss gariraheko chu', translation: "I'm missing you" },
      { from: 'them', text: 'euta private photo pathau na', translation: 'Send me one private photo', sign: 'sexual', note: { en: 'A request for a private photo. You can say no, even in a relationship.', ne: 'निजी फोटोको माग। सम्बन्धमा भए पनि “हुँदैन” भन्न मिल्छ।' } },
      { from: 'me', text: 'malai man chaina', translation: "I don't want to" },
      { from: 'them', text: 'maya garthyau bhane pathauthyau', translation: 'If you loved me you would', sign: 'pressure', note: { en: 'Your no was clear. This makes you defend it.', ne: 'तपाईंको “हुँदैन” स्पष्ट थियो। अब त्यसैलाई गल्ती बनाइयो।' } },
      { from: 'them', text: 'huncha, timi ready nabhaye samma parkhinchu', translation: "Fine, I'll wait until you're ready" },
    ],
    lesson: { en: 'The last line sounds patient, but it still treats your no as "not yet". A no is a full answer.', ne: 'अन्तिम कुरा धैर्यवान् सुनिन्छ, तर त्यसले तपाईंको “हुँदैन” लाई “अहिले होइन” ठान्छ। “हुँदैन” आफैँमा पूरा जवाफ हो।' },
  },
  {
    id: 'tuition',
    title: { en: 'A lift after tuition', ne: 'ट्युसनपछिको लिफ्ट' },
    setting: { en: 'An older boy from your neighbourhood has your number.', ne: 'टोलका एक जना दाइसँग तपाईंको नम्बर छ।' },
    lines: [
      { from: 'them', text: 'tuition kati baje sakincha?', translation: 'What time does tuition finish?' , sign: 'personal_details', note: { en: 'He is learning your routine. It can be harmless, so keep reading.', ne: 'तपाईंको दैनिकी बुझ्दै छ। सामान्य पनि हुन सक्छ, अगाडि पढ्नुहोस्।' } },
      { from: 'me', text: '6 baje, kina?', translation: 'At 6, why?' },
      { from: 'them', text: 'ma lina aauchu, eklai aau hai', translation: "I'll pick you up, come alone", sign: 'meeting', note: { en: 'Asking you to come alone. This one is serious.', ne: 'एक्लै आउन भनियो। यो गम्भीर कुरा हो।' } },
      { from: 'them', text: 'ghar ma sathi sanga chu bhanideu', translation: "Tell them at home you're with a friend", sign: 'secrecy', note: { en: 'He asks you to lie to your family about where you are.', ne: 'तपाईं कहाँ हुनुहुन्छ भन्नेबारे घरमा ढाँट्न लगाइयो।' } },
    ],
    lesson: { en: 'Coming alone, and lying about it, is enough. Do not go. Tell someone at home, a teacher, or call 1098.', ne: 'एक्लै आउने र ढाँट्ने, यति नै पर्याप्त छ। नजानुहोस्। घरमा, शिक्षकलाई वा १०९८ मा भन्नुहोस्।' },
  },
]);
